'use strict';
let flashState=null;
const FLASH_DECKS={flags:{label:'Flags → countries',icon:'⚑',hint:'Name the country that flies this flag.'},capitals:{label:'Countries → capitals',icon:'⌂',hint:'Name a listed capital or government seat.'},reverseCapitals:{label:'Capitals → countries',icon:'↔',hint:'Name the country with this capital.'},regions:{label:'Countries → regions',icon:'◷',hint:'Name the country’s listed regional group in this atlas.'},languages:{label:'Countries → languages',icon:'〰',hint:'Name one of the country’s listed languages.'},neighbors:{label:'Countries → neighbors',icon:'⌘',hint:'Name one listed land neighbor, or “none.”'},currencies:{label:'Countries → currencies',icon:'¤',hint:'Name a currency or its three-letter code.'},regionalCapitals:{label:'States / provinces → capitals',icon:'▦',hint:'Name a listed regional capital or government seat.'},terms:{label:'Geography terminology',icon:'≈',hint:'Name the geography term that fits the definition.'}};
const flashCountryName=c=>c.code==='COG'?'Republic of the Congo':c.name;
function flashStore(){if(!progress.flashcards)progress.flashcards={preferences:{},cards:{}};progress.flashcards.preferences=progress.flashcards.preferences||{};progress.flashcards.cards=progress.flashcards.cards||{};return progress.flashcards}
function flashCapitalData(c){const display=[...c.capital],answers=[...c.capital,...c.capital.map(s=>s.replace(/\s*\([^)]*\)/g,'').trim())];const additions={BOL:[['La Paz (government seat)','La Paz']],NLD:[['The Hague (government seat)','The Hague']],LKA:[['Colombo (executive/judicial center)','Colombo']],PSE:[['Ramallah (administrative center)','Ramallah']]};for(const [label,name] of additions[c.code]||[]){display.push(label);answers.push(name)}const aliases={Kyiv:['Kiev'],Beijing:['Peking'],'New Delhi':['Delhi'],'Washington, D.C.':['Washington DC','Washington'],Ulaanbaatar:['Ulan Bator'],Naypyidaw:['Nay Pyi Taw'],Dili:['Díli'],Thimphu:['Thimbu'],Hanoi:['Ha Noi']};for(const a of [...answers])answers.push(...aliases[a]||[]);return {answer:display.join(' · '),answers}}
function flashCountryPool(scope){return countries.filter(c=>countryInScope(c,scope))}
function buildFlashCards(deck,scope='World',adminScope='USA'){
 const rows=[];const add=(id,fields)=>rows.push({key:deck+':'+id,deck,...fields});
 if(deck==='terms'){for(const [term,definition] of Object.entries(GEO_TYPES)){const example=geoFeatures.find(f=>f.type===term);add(term,{title:definition,prompt:'What geography term is this?',answer:term,answers:[term,...(term==='Mountain range'?['mountain chain','range']:[])],note:example?'Example: '+example.name+'. '+example.description:'',sourceName:'Geography terminology'})}return rows}
 if(deck==='regionalCapitals'){const pack=adminPacks.find(p=>p.code===adminScope);if(!pack)return [];for(const u of pack.units)add(u.id,{title:u.name,prompt:'Name a capital or government seat.',answer:u.capital,answers:[u.capital,...u.capital.split(' / '),...u.capitalAliases],note:[u.note,pack.note].filter(Boolean).join(' '),country:pack.code,sourceName:pack.name+' · '+u.type});return rows}
 for(const c of flashCountryPool(scope)){
 const common={country:c.code,sourceName:flashCountryName(c)+' · '+c.group,note:c.note||''};
 if(deck==='flags')add(c.code,{...common,title:'Which country flies this flag?',prompt:'Name the country.',answer:flashCountryName(c),answers:[c.name,c.official,...c.aliases],image:flag(c),countryAnswer:true,detail:c.capital.join(' / ')+' · '+c.group});
 if(deck==='capitals'){const data=flashCapitalData(c);add(c.code,{...common,title:flashCountryName(c),prompt:c.code==='NRU'?'Name the listed government district.':'Name a listed capital or government seat.',...data})}
 if(deck==='reverseCapitals'&&!CAPITAL_EXCLUDE.has(c.code))add(c.code,{...common,title:c.capital.join(' / '),prompt:'Which country has this capital?',answer:flashCountryName(c),answers:[c.name,c.official,...c.aliases],countryAnswer:true});
 if(deck==='regions')add(c.code,{...common,title:flashCountryName(c),prompt:'Which regional group is listed for this country?',answer:listedStudyGroup(c),answers:[listedStudyGroup(c),c.group,...(c.group.startsWith('Eastern ')?[c.group.replace('Eastern ','East ')]:c.group.startsWith('Western ')?[c.group.replace('Western ','West ')]:c.group.startsWith('Northern ')?[c.group.replace('Northern ','North ')]:c.group.startsWith('Southern ')?[c.group.replace('Southern ','South ')]:[])],detail:'Geographic subregion: '+c.subregion,note:(c.group==='Middle East'?'This atlas uses a broad 17-country Middle East pack. Regional definitions vary. ':'')+(c.note||'')});
 if(deck==='languages'){const aliases={Chinese:['Mandarin','Mandarin Chinese'],Spanish:['Español','Espanol'],French:['Français','Francais'],German:['Deutsch'],Portuguese:['Português','Portugues'],Dutch:['Nederlands']};add(c.code,{...common,title:flashCountryName(c),prompt:'Name one listed language.',answer:c.languages.join(' · '),answers:c.languages.flatMap(l=>[l,...aliases[l]||[]]),detail:'Listed national, official or widely used languages; not every language spoken.'})}
 if(deck==='neighbors')add(c.code,{...common,title:flashCountryName(c),prompt:c.borders.length?'Name one listed land neighbor.':'Does this country have any listed land borders?',answer:c.borders.length?c.borders.map(k=>flashCountryName(byCode[k])).join(', '):'No listed land borders',answers:c.borders.length?c.borders.flatMap(code=>[byCode[code].name,byCode[code].official,...byCode[code].aliases]):['none','no','0','zero','no borders','no land borders','no land neighbors','no listed land borders'],neighborCodes:c.borders,detail:'Neighbors are restricted to the 195-country deck. Listed overseas land borders can count.'});
 if(deck==='currencies'){const entries=Object.entries(c.currencies);if(entries.length)add(c.code,{...common,title:flashCountryName(c),prompt:'Name a currency or its three-letter code.',answer:entries.map(([code,v])=>v.name+' ('+code+')').join(' · '),answers:entries.flatMap(([code,v])=>[code,v.name,...(code==='USD'?['US dollar','U.S. dollar']:[])])})}
 }
 return rows;
}
function flashAnswerMatch(card,value){const n=normalizeUnitName(value);if(!n)return false;
 if(card.countryAnswer){const ids=[...(recallIndex.get(normalizeCountryName(value))||[])];if(ids.length>1)return false;return ids.includes(card.country)}
 if(card.deck==='neighbors'&&card.neighborCodes?.length){const ids=[...(recallIndex.get(normalizeCountryName(value))||[])];if(ids.length>1)return false;return ids.length===1&&card.neighborCodes.includes(ids[0])}
 return card.answers.some(s=>normalizeUnitName(s)===n);
}
function filteredFlashCards(cards,filter){const saved=flashStore().cards;if(filter==='practice')return cards.filter(c=>saved[c.key]?.status==='again');if(filter==='saved')return cards.filter(c=>saved[c.key]?.saved);return cards}
function openFlashcards(){
 stopAtlasAudio();$('#namingPage').hidden=true;
 if(session&&!session.finished){if(!confirm('Leave this round and open flashcards? Your completed answers are already saved.'))return;session=null;currentQuestion=null}
 const fromAdmin=adminState?.pack.code;if(adminState)exitAdmin();if(recallState){saveRecallBoard();recallState=null}
 const prefs=flashStore().preferences;
 if(!flashState){flashState={deck:FLASH_DECKS[prefs.deck]?prefs.deck:'flags',scope:regionNames().includes(prefs.scope)?prefs.scope:region,adminScope:fromAdmin||prefs.adminScope||progress.adminCountry||'USA',style:prefs.style==='type'?'type':'flip',filter:'all',cards:[],index:0,results:{},face:{flipped:false,revealed:false,attempts:0,checked:false},finished:false};startFlashDeck(false)}
 page='flashcards';$('#workspace').hidden=true;$('#reviewPage').hidden=true;$('#passportPage').hidden=true;$('#flashcardsPage').hidden=false;$$('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page==='flashcards'));renderFlashPage();
}
function rememberFlashPreferences(){const s=flashState;flashStore().preferences={deck:s.deck,scope:s.scope,adminScope:s.adminScope,style:s.style};persist()}
function startFlashDeck(mix=true){const s=flashState;if(!s)return;const all=filteredFlashCards(buildFlashCards(s.deck,s.scope,s.adminScope),s.filter);s.cards=mix?shuffle(all):all;s.swipeRetries=new Set();s.history=[];s.index=0;s.results={};s.finished=false;s.face={flipped:false,revealed:false,attempts:0,checked:false};rememberFlashPreferences()}
function flashCurrent(){return flashState?.cards[flashState.index]}
function renderFlashPage(){const s=flashState;if(!s)return;const spec=FLASH_DECKS[s.deck],scopeOptions=s.deck==='regionalCapitals'?adminPacks.map(p=>`<option value="${p.code}">${esc(p.name)} · ${p.units.length} divisions</option>`).join(''):s.deck==='terms'?'<option value="World">All geography terms</option>':studyScopeOptions();
 $('#flashcardsPage').innerHTML=`<div class="flash-heading"><div><div class="eyebrow">A LITTLE PRACTICE. A LASTING CONNECTION.</div><h2>Flip your way around the world.</h2><p>Your own pace. One flag, capital or connection at a time.</p></div><span class="flash-badge">${spec.icon} ${esc(spec.label)}</span></div><div class="flash-settings"><label>YOUR DECK<select id="flashDeck" aria-label="Flashcard deck">${Object.entries(FLASH_DECKS).map(([key,v])=>`<option value="${key}">${esc(v.label)}</option>`).join('')}</select></label><label>${s.deck==='regionalCapitals'?'STUDY COUNTRY':s.deck==='terms'?'SCOPE':'STUDY REGION'}<select id="flashScope" aria-label="Flashcard study scope" ${s.deck==='terms'?'disabled':''}>${scopeOptions}</select></label><div class="flash-style"><span>ANSWER STYLE</span><div role="group" aria-label="Flashcard answer style"><button id="flashFlipStyle" class="${s.style==='flip'?'active':''}" aria-pressed="${s.style==='flip'}">Flip in my head</button><button id="flashTypeStyle" class="${s.style==='type'?'active':''}" aria-pressed="${s.style==='type'}">Type my answer</button></div></div></div><div class="flash-toolbar"><label>SHOW <select id="flashFilter" aria-label="Flashcard filter"><option value="all">All cards</option><option value="practice">Needs practice</option><option value="saved">Saved cards</option></select></label><span id="flashDeckStats"></span><button class="secondary" id="flashUndo" disabled>Undo rating</button><button class="secondary" id="flashShuffle">Shuffle & restart ⇄</button></div><div id="flashStage"></div><p class="flash-footnote">Flashcard ratings save separately from quiz mastery. “Got it” is your own assessment in flip mode; typed answers are checked. No timer, and no penalty for trying again.</p>`;
 $('#flashDeck').value=s.deck;$('#flashScope').value=s.deck==='regionalCapitals'?s.adminScope:s.deck==='terms'?'World':s.scope;$('#flashFilter').value=s.filter;
 $('#flashDeck').onchange=()=>{s.deck=$('#flashDeck').value;s.filter='all';startFlashDeck(false);renderFlashPage()};$('#flashScope').onchange=()=>{if(s.deck==='regionalCapitals')s.adminScope=$('#flashScope').value;else s.scope=$('#flashScope').value;startFlashDeck(false);renderFlashPage()};$('#flashFilter').onchange=()=>{s.filter=$('#flashFilter').value;startFlashDeck(false);renderFlashPage()};$('#flashUndo').onclick=undoFlashRating;$('#flashShuffle').onclick=()=>{startFlashDeck(true);renderFlashPage()};$('#flashFlipStyle').onclick=()=>setFlashStyle('flip');$('#flashTypeStyle').onclick=()=>setFlashStyle('type');renderFlashStage();
}
function setFlashStyle(style){if(!flashState||flashState.style===style)return;const s=flashState;s.style=style;s.face.flipped=false;s.face.checked=false;s.face.feedback='';rememberFlashPreferences();renderFlashPage();if(style==='type')$('#flashAnswerInput')?.focus({preventScroll:true})}
function flashCaption(card){return card.deck==='flags'?'VISUAL RECALL · NO MULTIPLE CHOICE':card.deck==='regionalCapitals'?card.sourceName:FLASH_DECKS[card.deck].label.toUpperCase()}
function flashCardVisual(card,back){
 const country=byCode[card.country];
 if(card.deck==='flags')return `<img class="flash-flag ${back?'small':''}" src="${card.image}" alt="${back?'Flag of '+esc(card.answer):'Flag to identify'}" draggable="false">`;
 if(back&&card.countryAnswer&&country)return `<img class="flash-flag small" src="${flag(country)}" alt="Flag of ${esc(country.name)}" draggable="false">`;
 if(!back&&country&&card.deck!=='regionalCapitals'&&card.deck!=='reverseCapitals')return `<img class="flash-country-thumb" src="${flag(country)}" alt="" draggable="false">`;
 return `<span class="flash-card-symbol">${FLASH_DECKS[card.deck].icon}</span>`;
}

function flashCardFace(card,side,hidden){
 const back=side==='back';
 const content=back
  ?`<h3 class="flash-answer">${esc(card.answer)}</h3>${card.detail?`<p class="flash-card-detail">${esc(card.detail)}</p>`:''}${card.note?`<p class="flash-card-note">${esc(card.note)}</p>`:''}`
  :`${card.deck!=='flags'?`<h3 class="flash-prompt-title ${card.deck==='terms'?'definition':''}">${esc(card.title)}</h3>`:''}<p class="flash-prompt">${esc(card.prompt)}</p>`;
 return `<div class="flash-face flash-face-${side}" aria-hidden="${hidden}"><span class="flash-card-side">${back?'ANSWER':'QUESTION'}</span><span class="flash-card-caption">${esc(back?card.sourceName:flashCaption(card))}</span>${flashCardVisual(card,back)}${content}
 <span class="flash-gesture-cue">${flashState.style==='flip'?'Left to practice again · Right for got it':'Tap to flip · Swipe to continue'}</span><span class="flash-flip-cue">${back?'Tap to show the question':'Tap or press Space to flip'}</span></div>`;
}

function updateFlashFace(){
 stopAtlasAudio();
 const card=flashCurrent(),view=$('#flashCard'),back=flashState.face.flipped;
 if(!card||!view)return;
 view.classList.toggle('is-back',back);
 view.setAttribute('aria-label',back?'Flip back to the question':'Flip card to reveal the answer');
 view.querySelector('.flash-face-front').setAttribute('aria-hidden',String(back));
 view.querySelector('.flash-face-back').setAttribute('aria-hidden',String(!back));
 const audio=$('.flash-audio');
 audio.innerHTML=`${audioButton(flashAudioText(card,back),back?'flashcard answer':'flashcard question')}<span>${back?'Hear the answer':'Hear the question'}</span>`;
 renderFlashAnswerArea();
}

function updateFlashUndo(){
 const undo=$('#flashUndo');
 if(undo)undo.disabled=!flashState.history?.length;
}

function renderFlashStage(){
 stopAtlasAudio();
 const s=flashState;
 if(!s)return;
 const store=flashStore().cards;
 const all=buildFlashCards(s.deck,s.scope,s.adminScope);
 const known=all.filter(c=>store[c.key]?.status==='known').length,practice=all.filter(c=>store[c.key]?.status==='again').length;
 $('#flashDeckStats').textContent=`${known} got it · ${practice} need practice · ${all.length} in deck`;
 updateFlashUndo();
 if(!s.cards.length){
  $('#flashStage').innerHTML=`<div class="empty-state flash-empty"><h2>${s.filter==='practice'?'Nothing queued for practice yet.':s.filter==='saved'?'No saved cards yet.':'No cards in this selection.'}</h2><button class="primary" id="flashShowAll">Show all cards</button></div>`;
  $('#flashShowAll').onclick=()=>{s.filter='all';startFlashDeck(false);renderFlashPage()};
  return;
 }
 if(s.finished||s.index>=s.cards.length){renderFlashSummary();return}
 const card=flashCurrent(),saved=!!store[card.key]?.saved,back=s.face.flipped;
 $('#flashStage').innerHTML=`<div class="flash-round-meta"><span>Card ${s.index+1} of ${s.cards.length}</span><span>${Object.keys(s.results).length} reviewed</span><button id="flashSave" class="flash-star ${saved?'saved':''}" aria-pressed="${saved}" aria-label="${saved?'Unsave this flashcard':'Save this flashcard'}">${saved?'★':'☆'}</button></div>
 <div class="flash-progress-track"><span style="width:${(s.index+1)/s.cards.length*100}%"></span></div><div class="flash-study-layout"><div class="flash-main">
 <div class="flash-card ${back?'is-back':''}" id="flashCard" role="button" tabindex="0"><div class="flash-turner">${flashCardFace(card,'front',back)}${flashCardFace(card,'back',!back)}</div></div>
 <div class="flash-audio"></div><div id="flashAnswerArea"></div><div class="flash-navigation"><button class="secondary" id="flashPrevious" ${s.index===0?'disabled':''}>Previous</button><span>${s.style==='type'?'Enter checks your answer':'Space flips · 1 practice · 2 got it'}</span><button class="secondary" id="flashNext">${s.index+1===s.cards.length?'Finish round':'Next card'}</button></div>
 </div><aside class="flash-companion"><h3>Deck progress</h3><div class="flash-companion-stat"><strong>${known}</strong><span>GOT IT</span></div><div class="flash-companion-stat"><strong>${practice}</strong><span>NEED PRACTICE</span></div></aside></div>`;
 $('#flashSave').onclick=()=>{
  const entry=store[card.key]||{};
  store[card.key]={...entry,saved:!entry.saved};persist();
  if(s.filter==='saved'&&!store[card.key].saved){startFlashDeck(false);renderFlashPage()}else renderFlashStage();
 };
 const view=$('#flashCard');
 view.onclick=flipFlashCard;bindFlashcardSwipe(view);
 view.onkeydown=event=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();flipFlashCard()}};
 $('#flashPrevious').onclick=()=>moveFlashCard(-1);
 $('#flashNext').onclick=()=>moveFlashCard(1);
 updateFlashFace();
}

function commitFlashRating(grade){
 const state=flashState,card=flashCurrent();
 if(!state||!card||state.finished)return;
 const entry=flashStore().cards[card.key];
 state.history??=[];
 state.history.push({key:card.key,index:state.index,cards:state.cards.slice(),face:{...state.face},
  entry:entry?{...entry}:null,result:state.results[card.key],retried:new Set(state.swipeRetries)});
 if(state.history.length>30)state.history.shift();
 gradeFlashCard(grade,state.style==='type');
 if(grade==='again'&&!state.swipeRetries.has(card.key)){
  state.swipeRetries.add(card.key);
  state.cards.splice(state.index+4,0,card);
 }
 moveFlashCard(1);
}

function undoFlashRating(){
 const state=flashState,last=state?.history?.pop();
 if(!last)return;
 const cards=flashStore().cards;
 const saved=cards[last.key]?.saved;
 if(last.entry||saved!==undefined)cards[last.key]={...last.entry,...(saved===undefined?{}:{saved})};
 else delete cards[last.key];
 if(last.result)state.results[last.key]=last.result;
 else delete state.results[last.key];
 state.cards=last.cards;state.index=last.index;state.face=last.face;state.swipeRetries=last.retried;state.finished=false;
 persist();renderFlashStage();
 $('#flashCard')?.focus({preventScroll:true});
 toast('Last flashcard rating undone.');
}

function renderFlashAnswerArea(){const s=flashState,card=flashCurrent(),face=s.face;if(!card)return;const area=$('#flashAnswerArea');const record=s.results[card.key];
 if(s.style==='type'&&!face.flipped){area.innerHTML=`<form id="flashAnswerForm" class="flash-answer-form" autocomplete="off"><label for="flashAnswerInput">YOUR ANSWER</label><div><input type="text" id="flashAnswerInput" class="recall-input" placeholder="${card.countryAnswer?'Type a country…':card.deck==='capitals'||card.deck==='regionalCapitals'?'Type a capital…':'Type your answer…'}" aria-describedby="flashAnswerFeedback" spellcheck="false" value="${esc(face.draft||'')}"><button type="submit" class="primary">Check ↵</button></div></form><div class="flash-answer-feedback ${face.feedbackKind||''}" id="flashAnswerFeedback" role="status" aria-live="polite">${esc(face.feedback||'Case, accents and punctuation don’t matter.')}</div><button class="text-btn flash-reveal" id="flashRevealAnswer">Show answer instead ↻</button>`;$('#flashAnswerInput').oninput=()=>{face.draft=$('#flashAnswerInput').value;const exact=flashAnswerMatch(card,face.draft);face.feedback=exact?'✓ Recognized. Press Enter to check.':'Keep typing, then press Enter to check.';face.feedbackKind=exact?'good':'';$('#flashAnswerFeedback').textContent=face.feedback;$('#flashAnswerFeedback').className='flash-answer-feedback '+face.feedbackKind};$('#flashAnswerForm').onsubmit=e=>{e.preventDefault();checkFlashAnswer()};$('#flashRevealAnswer').onclick=()=>{face.revealed=true;face.flipped=true;updateFlashFace();$('#flashCard').focus({preventScroll:true})};return}
 if(!face.flipped){area.innerHTML='<button class="primary flash-flip-button" id="flashFlipAnswer">Flip card · show answer <span>↻</span></button>';$('#flashFlipAnswer').onclick=flipFlashCard;return}
 if(s.style==='type'&&face.checked){area.innerHTML=`<div class="flash-answer-feedback ${record?.grade==='known'?'good':''}" role="status">${record?.grade==='known'?'✓ Correct. A new connection.':'✓ Correct after a retry or reveal. Saved for more practice.'}</div><div class="flash-rate"><button class="secondary" id="flashMarkAgain">Practice this again</button><button class="primary" id="flashContinue">${s.index+1===s.cards.length?'Finish round':'Next card'} <span>→</span></button></div>`;$('#flashMarkAgain').onclick=()=>commitFlashRating('again');$('#flashContinue').onclick=()=>moveFlashCard(1);return}
 area.innerHTML=`<div class="flash-answer-feedback" role="status">${s.style==='type'?'Answer revealed. Keep this card in the practice pile.':'Did you make the connection before flipping?'}</div><div class="flash-rate"><button class="secondary" id="flashAgain">↺ Practice again <kbd>1</kbd></button><button class="primary" id="flashGotIt">${s.style==='type'?'Next card →':'Got it <kbd>2</kbd>'}</button></div>`;$('#flashAgain').onclick=()=>commitFlashRating('again');$('#flashGotIt').onclick=()=>commitFlashRating(s.style==='type'?'again':'known');
}
function flipFlashCard(){if(!flashState||flashState.finished||!flashCurrent())return;flashState.face.flipped=!flashState.face.flipped;if(flashState.face.flipped)flashState.face.revealed=true;updateFlashFace();$('#flashCard').focus({preventScroll:true})}
function checkFlashAnswer(){const s=flashState,card=flashCurrent();if(!s||!card)return;const face=s.face;const value=$('#flashAnswerInput').value;face.draft=value;if(!value.trim()){face.feedback='Type an answer first.';face.feedbackKind='';renderFlashAnswerArea();$('#flashAnswerInput').focus();return}
 if(flashAnswerMatch(card,value)){face.checked=true;face.flipped=true;gradeFlashCard(face.attempts||face.revealed?'again':'known',true);updateFlashFace();$('#flashContinue').focus({preventScroll:true});return}
 face.attempts++;face.feedback='Not quite. Check the spelling or try another answer. You can correct it here.';face.feedbackKind='bad';gradeFlashCard('again',true);renderFlashAnswerArea();$('#flashAnswerInput').focus();$('#flashAnswerInput').select();
}
function gradeFlashCard(grade,typed=false){const s=flashState,card=flashCurrent();if(!s||!card)return;const store=flashStore(),old=store.cards[card.key]||{},first=!s.results[card.key];store.cards[card.key]={...old,status:grade,lastStyle:typed?'type':'flip',seen:(old.seen||0)+(first?1:0),lastReviewed:Date.now()};s.results[card.key]={grade,style:typed?'type':'flip'};markDay();persist();updateStats()}
function moveFlashCard(step){const s=flashState;if(!s||!s.cards.length)return;if(step<0&&s.index===0)return;s.index+=step;s.face={flipped:false,revealed:false,attempts:0,checked:false};if(s.index>=s.cards.length)s.finished=true;renderFlashStage();if(s.style==='type'&&!s.finished)$('#flashAnswerInput')?.focus({preventScroll:true})}
function renderFlashSummary(){const s=flashState;s.finished=true;const ratings=Object.values(s.results),known=ratings.filter(r=>r.grade==='known').length,again=ratings.filter(r=>r.grade==='again').length,skipped=new Set(s.cards.map(card=>card.key)).size-ratings.length;$('#flashStage').innerHTML=`<div class="flash-summary"><span class="tag">FLASHCARDS · ROUND COMPLETE</span><h2>A few more connections,<br>a more familiar world.</h2><div class="flash-summary-stats"><div><strong>${known}</strong><span>GOT IT</span></div><div><strong>${again}</strong><span>PRACTICE AGAIN</span></div><div><strong>${skipped}</strong><span>UNRATED</span></div></div><p>Your card ratings are saved. A short second look helps the difficult ones stick.</p><div class="flash-rate"><button class="secondary" id="flashReviewRound" ${again?'':'disabled'}>Practice missed cards · ${again}</button><button class="primary" id="flashNewRound">Study this deck again <span>↗</span></button></div></div>`;$('#flashReviewRound').onclick=()=>{s.cards=shuffle([...new Map(s.cards.filter(c=>s.results[c.key]?.grade==='again').map(card=>[card.key,card])).values()]);s.history=[];s.swipeRetries=new Set();s.index=0;s.results={};s.face={flipped:false,revealed:false,attempts:0,checked:false};s.finished=false;renderFlashPage()};$('#flashNewRound').onclick=()=>{startFlashDeck(true);renderFlashPage()}}
function initializeFlashcards(){
 document.addEventListener('keydown',event=>{
  if(page!=='flashcards'||!flashState||$('dialog[open]')||['INPUT','SELECT','TEXTAREA'].includes(event.target.tagName))return;
  if(event.key.toLowerCase()==='z'&&!event.metaKey&&!event.ctrlKey){event.preventDefault();undoFlashRating();return}
  if(event.target.tagName==='BUTTON'&&[' ','Enter'].includes(event.key))return;
  if(event.key===' '&&!event.defaultPrevented){event.preventDefault();flipFlashCard()}
  if(event.key==='Enter'&&flashState.style==='type'&&flashState.face.flipped){event.preventDefault();moveFlashCard(1)}
  if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
   event.preventDefault();moveFlashCard(event.key==='ArrowRight'?1:-1);
  }
  if(flashState.style==='flip'&&(event.key==='1'||event.key==='2')){
   event.preventDefault();commitFlashRating(event.key==='1'?'again':'known');
  }
 });
}
