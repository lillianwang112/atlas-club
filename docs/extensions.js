'use strict';
let countryStatistics={};
const compactNumber=v=>new Intl.NumberFormat('en-US',{notation:'compact',compactDisplay:'long',maximumSignificantDigits:2}).format(v);
function statFor(c,type){return countryStatistics[c.code]?.[type==='population'?'population':'landArea']}
function makeStatisticsQuestion(c,type,reviewKey=null,variant=null,stable=false){
 const metric=type==='compare'?(variant||(stable?([...(c.code)].reduce((sum,letter)=>sum+letter.charCodeAt(0),0)%2===0?'population':'landarea'):(Math.random()<.5?'population':'landarea'))):type;const record=statFor(c,metric);if(!record)return makeQuestion(c,'flag');
 const q={c,type,key:reviewKey||`${c.code}:${type}`,choices:[],correct:'',hint:'',prompt:'',explanation:''};
 if(type==='compare'){
  const eligible=countries.filter(x=>x.code!==c.code&&statFor(x,metric)&&statFor(x,metric).year===record.year);
  const offset=countries.indexOf(c)%eligible.length;
  const others=stable?eligible.slice(offset).concat(eligible.slice(0,offset)):shuffle(eligible);let candidates=[c];
  for(const x of others){const v=statFor(x,metric).value;if(candidates.every(y=>Math.max(v,statFor(y,metric).value)/Math.min(v,statFor(y,metric).value)>1.15))candidates.push(x);if(candidates.length===4)break}
  if(candidates.length<4)return makeStatisticsQuestion(c,metric,reviewKey);
  const winner=[...candidates].sort((a,b)=>statFor(b,metric).value-statFor(a,metric).value)[0];q.c=winner;q.correct=winner.name;q.choices=shuffle(candidates.map(x=>x.name));q.prompt=`Which country had the largest ${metric==='population'?'population':'land area'} in ${record.year}?`;q.hint='Think about relative scale. The options differ by at least 15%.';q.explanation=candidates.sort((a,b)=>statFor(b,metric).value-statFor(a,metric).value).map(x=>`${x.name}: about ${compactNumber(statFor(x,metric).value)}${metric==='population'?' people':' km²'}`).join(' · ')+`. Source: World Bank WDI, ${record.year}.`;q.key=reviewKey||`${winner.code}:compare:${metric}`;q.variant=metric;
 }else{
  const unit=metric==='population'?' people':' km²';q.correct=compactNumber(record.value)+unit;const options=[q.correct,...[.25,.5,2,4].map(f=>compactNumber(record.value*f)+unit)];q.choices=shuffle([...new Set(options)].slice(0,4));q.prompt=metric==='population'?`About how many people lived in ${c.name} in ${record.year}?`:`About how much land area did ${c.name} have in ${record.year}?`;q.hint=metric==='population'?'Estimate the order of magnitude; figures are rounded to two significant digits.':'Land area excludes inland water bodies. Think in square kilometers, not total area.';q.explanation=`${c.name}: about ${q.correct} (${record.value.toLocaleString('en-US')} ${metric==='population'?'people':'km²'} in the source). World Bank WDI, ${record.year}. ${metric==='population'?'Population is a dated estimate, not a live count.':'Land area is different from total area, which includes inland water.'}`;
 }
 return q;
}
function countryStatsHTML(c){const p=statFor(c,'population'),a=statFor(c,'landarea');return `<div class="fact-row"><small>POPULATION · ${p?.year||'NO DATA'}</small><strong>${p?'About '+compactNumber(p.value):'Not available in this snapshot'}</strong></div><div class="fact-row"><small>LAND AREA · ${a?.year||'NO DATA'}</small><strong>${a?compactNumber(a.value)+' km² · excludes inland water':'Not available in this snapshot'}</strong></div><p class="stats-source">World Bank WDI · dated estimates. The reference total area below includes water.</p>`}
function searchAnywhere(query){const n=normalizeUnitName(query);if(n.length<2)return [];let rows=[];const add=(kind,id,title,subtitle,aliases=[])=>{const names=[title,...aliases].filter(Boolean).map(normalizeUnitName);const scores=names.map(x=>x===n?0:x.startsWith(n)?1:x.includes(n)?2:99);const score=Math.min(...scores);if(score<99)rows.push({kind,id,title,subtitle,score})};
 for(const f of geoFeatures)add('feature',f.id,f.name,f.type);
 for(const c of countries)add('country',c.code,c.name,'Country · '+c.group,c.aliases);
 for(const p of adminPacks)for(const u of p.units)add('division',u.id,u.name,p.name+' · '+u.type+' · '+u.capital,[...u.aliases,u.capital,...u.capitalAliases]);
 return rows.sort((a,b)=>a.score-b.score||a.title.localeCompare(b.title)).slice(0,12);
}
function initializeAtlasTools(){
 const search=$('#atlasSearch'),results=$('#atlasSearchResults');
 const close=()=>{results.hidden=true;search.setAttribute('aria-expanded','false')};
 function render(){const matches=searchAnywhere(search.value);results.hidden=search.value.trim().length<2;search.setAttribute('aria-expanded',!results.hidden);results.innerHTML=matches.length?matches.map((r,i)=>`<button type="button" role="option" class="global-result" data-search-kind="${r.kind}" data-search-id="${r.id}" aria-selected="false"><span class="global-result-icon">${r.kind==='feature'?'≈':r.kind==='division'?'▦':'◎'}</span><span><b>${esc(r.title)}</b><small>${esc(r.subtitle)}</small></span><span>↗</span></button>`).join(''):'<p class="search-no-results">No match. Try a feature name, country, state or province.</p>';$$('[data-search-kind]').forEach(b=>b.onclick=()=>openGlobalResult(b.dataset.searchKind,b.dataset.searchId,close));}
 search.oninput=render;search.onfocus=()=>{if(search.value.trim().length>=2)render()};search.onkeydown=e=>{if(e.key==='Escape'){close();return}if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('button')?.focus()}if(e.key==='Enter'){e.preventDefault();const b=results.querySelector('button');if(b)b.click()}};
 results.onkeydown=e=>{const bs=[...results.querySelectorAll('button')],i=bs.indexOf(document.activeElement);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();bs[(i+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length]?.focus()}if(e.key==='Escape'){close();search.focus()}};
 document.addEventListener('click',e=>{if(!e.target.closest('.global-search'))close()});
 $('#detailRange').oninput=()=>setAtlasDetail(+$('#detailRange').value);
 $('#adminCountry').innerHTML=adminPacks.map(p=>`<option value="${p.code}">${esc(p.name)} · ${p.units.length} divisions</option>`).join('');$('#adminCountry').value=progress.adminCountry||'USA';$('#adminCountry').onchange=()=>activateAdmin($('#adminCountry').value,+$('#detailRange').value||1);
}
function openGlobalResult(kind,id,close=()=>{}){
 if(page==='flashcards')setPage('learn');
 if(session&&!session.finished){setPage('learn');if(session&&!session.finished)return}
 if(adminState?.quiz&&!adminState.quiz.finished){finishAdminQuiz()}
 if(recallState){saveRecallBoard();recallState=null}
 if(kind==='division'){const pack=adminPacks.find(p=>p.units.some(u=>u.id===id));if(pack){activateAdmin(pack.code,Math.max(1,+$('#detailRange').value));selectAdminUnit(id)}}
 else{if(adminState)exitAdmin();setPage('learn');if(kind==='feature')openFeature(id);else{const c=byCode[id];if(!pool().some(x=>x.code===id)){region='World';$('#regionSelect').value=region;renderLearn()}selectCountry(id)}}
 close();$('#atlasSearch').value='';$('#workspace').scrollIntoView({behavior:'smooth',block:'start'});
}

function makeCurrencyQuestion(c,reviewKey=null,variant=null){
 const entries=Object.entries(c.currencies);if(!entries.length)return makeQuestion(c,'flag');
 const [code,currency]=sample(entries),codeQuestion=(variant|| (Math.random()<.4?'code':'name'))==='code';
 const validCodes=new Set(entries.map(([key])=>key)),validNames=new Set(entries.map(([,v])=>v.name));
 const otherEntries=countries.flatMap(x=>Object.entries(x.currencies)).filter(([key,v])=>!validCodes.has(key)&&!validNames.has(v.name));
 const correct=codeQuestion?code:currency.name,wrong=[...new Set(otherEntries.map(([key,v])=>codeQuestion?key:v.name))].filter(v=>v!==correct);
 return {c,type:'currency',key:reviewKey||`${c.code}:currency:${codeQuestion?'code':'name'}`,variant:codeQuestion?'code':'name',correct,choices:shuffle([correct,...shuffle(wrong).slice(0,3)]),prompt:codeQuestion?`Which three-letter code identifies the ${currency.name} listed for ${c.name}?`:`Which currency is listed as used in ${c.name}?`,hint:codeQuestion?'Currency codes have three letters. This is a code question, not an exchange-rate question.':`The code for the answer is ${code}.`,explanation:`${c.name}: ${entries.map(([key,v])=>v.name+' ('+key+')').join(' · ')}. ${entries.length>1?'Several currencies are listed; each other option in this question is outside that list.':'This atlas lists the currency name and ISO code.'}`};
}
