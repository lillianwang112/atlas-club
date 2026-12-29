'use strict';

const QUIZ_TOPICS = ['map','capital','flag','border','language','region','currency','trivia','population','landarea','compare'];
const STUDY_INTERVALS = [10 * 60000, 86400000, 3 * 86400000, 7 * 86400000, 14 * 86400000, 30 * 86400000];

function eligibleQuizTopic(country, topic) {
 if (topic === 'capital') return !CAPITAL_EXCLUDE.has(country.code);
 if (topic === 'population' || topic === 'landarea') return Boolean(statFor(country, topic));
 if (topic === 'compare') return Boolean(statFor(country, 'population') || statFor(country, 'landarea'));
 return true;
}

function quizItems(countries, topic, spaced=false) {
 return countries.flatMap((country, index) => {
  const topics = topic === 'mixed' ? QUIZ_TOPICS.filter(t => eligibleQuizTopic(country,t)) : [topic].filter(t => eligibleQuizTopic(country,t));
  const selected = topic === 'mixed' && !spaced ? [topics[index % topics.length]] : topics;
  return selected.map(type => ({country, type, studyKey: `${type}:${country.code}`}));
 });
}

function sortedStudyItems(items, now=Date.now()) {
 const records = progress.study || {};
 const priority = item => records[item.studyKey] ? 0 : 1;
 return items.filter(item => !records[item.studyKey] || records[item.studyKey].due <= now)
  .sort((a,b) => priority(a) - priority(b) || (records[a.studyKey]?.due ?? 0) - (records[b.studyKey]?.due ?? 0));
}

function recordStudyResult(round, question, correct, now=Date.now()) {
 if (!round.spaced) return;
 const key = question.studyKey;
 const records = progress.study ??= {};
 const stage = correct ? Math.min((records[key]?.stage || 0)+1, STUDY_INTERVALS.length) : 0;
 records[key] = {stage, due: now + (correct ? STUDY_INTERVALS[stage - 1] : 0)};
 if (!correct && !round.retried.has(key)) {
  round.retried.add(key);
  round.questions.splice(round.index+3,0,question);
 }
}

function chosenAnswerFormat(round, question) {
 if (round.format === 'adaptive') return progress.study?.[question.studyKey]?.stage > 0 || round.retried.has(question.studyKey) ? 'typed' : 'choice';
 if (round.format === 'map' && question.type !== 'map') return 'choice';
 return round.format;
}

function parseQuizEstimate(text) {
 const value = String(text).trim().toLowerCase().replace(/,/g,'');
 const match = /^(\d+(?:\.\d+)?)\s*(k|thousand|m|mn|million|b|bn|billion)?\s*(?:people|km[²2]|sq\.? km|square kilometers|square kilometres)?$/.exec(value);
 if (!match) return NaN;
 const units = {k:1e3,thousand:1e3,m:1e6,mn:1e6,million:1e6,b:1e9,bn:1e9,billion:1e9};
 return Number(match[1]) * (units[match[2]] || 1);
}

function countryAnswer(value, codes) {
 const ids = [...(recallIndex.get(normalizeCountryName(value)) || [])];
 return ids.length === 1 && codes.includes(ids[0]);
}

function typedQuizAnswer(q, value) {
 const normalized = normalizeUnitName(value);
 if (!normalized) return false;
 const c = q.c;
 const matches = values => values.some(answer => normalizeUnitName(answer) === normalized);
 switch (q.type) {
  case 'map':
  case 'flag':
  case 'compare': return countryAnswer(value, [c.code]);
  case 'capital': return matches(flashCapitalData(c).answers);
  case 'border': return c.borders.length ? countryAnswer(value,c.borders) : matches(['none','no','0','no borders','no land borders','no listed land borders','no land neighbors']);
  case 'language': {
   const aliases = {Chinese:['Mandarin','Mandarin Chinese'],Spanish:['Español'],French:['Français'],German:['Deutsch'],Portuguese:['Português'],Dutch:['Nederlands']};
   return matches(c.languages.flatMap(name => [name,...aliases[name] || []]));
  }
  case 'region': return matches([q.correct,q.correct.replace(/^(East|West|North|South)ern /,'$1 '),...(c.group==='North America'?['North America']:[])]);
  case 'currency': return matches(Object.entries(c.currencies).flatMap(([code,currency]) => [code,currency.name]));
  case 'population':
  case 'landarea': {
   const expected = statFor(c,q.type).value;
   return Math.abs(parseQuizEstimate(value)-expected) <= expected*.10;
  }
  case 'trivia':
   if (q.variant === 'currency' && Object.keys(c.currencies).length) {
    return matches(Object.entries(c.currencies).flatMap(([code,currency]) => [code,currency.name]));
   }
   if (q.correct === 'It is landlocked') return matches([q.correct,'landlocked','no coast','no coastline']);
   if (q.correct === 'It has a coastline') return matches([q.correct,'coast','coastline','coastal','has a coast','has a coastline']);
   return matches([q.correct,q.correct.replace(/^the /i,'')]);
  default: return matches([q.correct]);
 }
}

function quizPrompt(q, format) {
 if (q.type==='map' && format!=='map') return 'Which country is highlighted on the map?';
 if (format==='typed' && q.type==='border') return q.c.borders.length ? 'Name one listed land neighbor of '+q.c.name+'.' : 'Name a listed land neighbor of '+q.c.name+', or type “none”.';
 if (format==='typed' && q.type==='currency') return 'Name a currency or three-letter currency code used in '+q.c.name+'.';
 return q.prompt;
}

function quizOptions(q) {
 if (q.type!=='map') return q.choices.map(value => ({value,label:value}));
 const regional = shuffle(pool().filter(c=>c.code!==q.c.code));
 const inScope = new Set(regional.map(c=>c.code));
 const alternatives = regional.concat(shuffle(countries.filter(c=>c.code!==q.c.code&&!inScope.has(c.code))));
 return shuffle([q.c,...alternatives.slice(0,3)]).map(c=>({value:c.code,label:c.name}));
}

function answerFormatOptions(spaced, allowMap) {
 return (spaced ? '<option value="adaptive">Adaptive · choice, then free response</option>' : '')
  + '<option value="choice">Multiple choice</option><option value="typed">Free response</option>'
  + (allowMap ? '<option value="map">Click the map for location questions</option>' : '');
}

function typedAnswerForm(inputId) {
 return `<form id="${inputId}Form" class="quiz-enter" autocomplete="off"><label for="${inputId}">Your answer</label><div class="recall-input-row"><input class="recall-input" id="${inputId}" spellcheck="false" required><button class="primary" type="submit">Check</button></div></form>`;
}
