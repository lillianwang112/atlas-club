'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const sample=a=>a[Math.floor(Math.random()*a.length)];
const MODES={mixed:['✳','Mixed adventure','A little of everything'],map:['◎','Find on the map','Put places in their place'],capital:['⌂','Capital cities','Beyond the big cities'],flag:['⚑','Flag detective','Connect colors to countries'],border:['⌘','Good neighbors','Learn who borders whom'],language:['〰','Languages','Listen to the world'],region:['◷','World regions','See the bigger picture'],trivia:['✦','Trivia night','Currencies & geography']};
MODES.currency=['¤','Currency quiz','Names & three-letter codes'];MODES.naming=['A→Z','Name countries','By letter, region or both'];
MODES.recall=['✎','Free recall','Fill a blank map from memory'];
MODES.population=['♟','Population','Learn the scale of countries'];MODES.landarea=['▱','Land area','Estimate size in km²'];MODES.compare=['⇅','Which is bigger?','Compare population & land'];
const CORE=['map','capital','flag','border','language','region'];
const CAPITAL_EXCLUDE=new Set(['PSE','ISR','ZAF','BOL','NLD','LKA','SWZ','NRU','CHE','IDN']);
const TRIVIA={"JOR":["Which ancient rock-cut city is in Jordan?","Petra",["Pompeii","Angkor","Machu Picchu"]],"EGY":["Which ancient monument complex is in Egypt?","The Pyramids of Giza",["Stonehenge","The Colosseum","The Acropolis"]],"IRN":["Which ancient ceremonial city is in Iran?","Persepolis",["Petra","Pompeii","Troy"]],"IRQ":["Which ancient city stood in present-day Iraq?","Babylon",["Carthage","Athens","Memphis"]],"LBN":["Which tree appears on Lebanon’s flag?","Cedar",["Maple","Oak","Palm"]],"ARE":["Which city is home to the Burj Khalifa?","Dubai",["Abu Dhabi","Doha","Riyadh"]],"SAU":["Which holy city is in Saudi Arabia?","Mecca",["Amman","Muscat","Cairo"]],"QAT":["Which city is home to Qatar’s Museum of Islamic Art?","Doha",["Kuwait City","Manama","Muscat"]],"TUR":["Which city straddles Europe and Asia across the Bosporus?","Istanbul",["Ankara","Athens","Beirut"]],"OMN":["Which sea borders Oman?","Arabian Sea",["Baltic Sea","Caribbean Sea","North Sea"]],"BHR":["Bahrain’s name refers to which geographic idea in Arabic?","Two seas",["Seven hills","Golden desert","Great mountain"]],"KWT":["Which landmark is in Kuwait City?","Kuwait Towers",["Burj Khalifa","Petronas Towers","CN Tower"]],"SYR":["Which of these is an ancient city in Syria?","Aleppo",["Luxor","Isfahan","Bursa"]],"YEM":["Which strait lies between Yemen and the Horn of Africa?","Bab el-Mandeb",["Strait of Gibraltar","Strait of Malacca","Strait of Dover"]],"CYP":["Which sea surrounds Cyprus?","Mediterranean Sea",["Red Sea","Arabian Sea","Black Sea"]],"FRA":["Which landmark is in France?","Eiffel Tower",["Leaning Tower of Pisa","Brandenburg Gate","Big Ben"]],"ITA":["Which ancient landmark is in Rome?","The Colosseum",["The Parthenon","Stonehenge","Petra"]],"GRC":["Which ancient landmark overlooks Athens?","The Acropolis",["The Colosseum","Machu Picchu","Angkor Wat"]],"CHN":["Which landmark is in China?","The Great Wall",["Angkor Wat","Taj Mahal","Himeji Castle"]],"IND":["Which landmark is in India?","Taj Mahal",["Borobudur","Angkor Wat","Forbidden City"]],"JPN":["Which mountain is a famous symbol of Japan?","Mount Fuji",["Mount Kilimanjaro","Mount Elbrus","Mount Ararat"]],"NPL":["What is distinctive about Nepal’s national flag?","It has two triangular pennants",["It is entirely blue","It is a circle","It has a maple leaf"]],"AUS":["Which natural feature is off Australia’s northeast coast?","Great Barrier Reef",["Galápagos Islands","Maldives","Bermuda"]],"NZL":["New Zealand’s Māori name is commonly written as…","Aotearoa",["Suomi","Nippon","Hellas"]],"BRA":["Which city is home to Christ the Redeemer?","Rio de Janeiro",["São Paulo","Brasília","Salvador"]],"PER":["Which archaeological site is in Peru?","Machu Picchu",["Chichén Itzá","Tikal","Easter Island"]],"MEX":["Which archaeological site is in Mexico?","Chichén Itzá",["Machu Picchu","Angkor Wat","Petra"]],"USA":["Which natural landmark is in the United States?","Grand Canyon",["Victoria Falls","Mount Fuji","Table Mountain"]],"CAN":["Which leaf appears on Canada’s national flag?","Maple",["Olive","Oak","Cedar"]],"ARG":["Which mountain range runs along Argentina’s western border?","Andes",["Alps","Himalayas","Atlas"]],"CHE":["Which mountain range is strongly associated with Switzerland?","Alps",["Andes","Atlas","Urals"]],"TZA":["Which famous mountain is in Tanzania?","Mount Kilimanjaro",["Mount Kenya","Mount Fuji","Mount Everest"]],"ZAF":["Which flat-topped mountain overlooks Cape Town?","Table Mountain",["Mount Elgon","Mount Sinai","Mount Etna"]],"MAR":["Which mountain range crosses Morocco?","Atlas Mountains",["Alps","Andes","Caucasus"]],"ISL":["Which feature is Iceland particularly known for?","Geysers and volcanoes",["Tropical coral atolls","Sahara sand dunes","Equatorial rainforest"]],"GBR":["Which river flows through London?","Thames",["Seine","Danube","Tiber"]],"ESP":["Which city is home to the Sagrada Família?","Barcelona",["Madrid","Seville","Valencia"]],"PRT":["Which ocean borders mainland Portugal to the west?","Atlantic Ocean",["Pacific Ocean","Indian Ocean","Arctic Ocean"]],"RUS":["Which mountain range traditionally helps divide Europe and Asia?","Ural Mountains",["Andes","Pyrenees","Atlas Mountains"]],"KEN":["Which major circle of latitude crosses Kenya?","Equator",["Arctic Circle","Antarctic Circle","Tropic of Capricorn"]],"MDG":["Madagascar lies in which ocean?","Indian Ocean",["Atlantic Ocean","Pacific Ocean","Arctic Ocean"]],"IDN":["Which country is home to the island of Java?","Indonesia",["Philippines","Malaysia","Japan"]],"THA":["Which city is Thailand’s capital, also known as Krung Thep?","Bangkok",["Hanoi","Vientiane","Phnom Penh"]]};
const VERSION=1, STORE='atlas-club-v1';
function emptyProgress(scope='Middle East'){
 return {version:VERSION,xp:0,answered:0,correct:0,visited:[],skills:{},reviews:{},days:[],region:scope};
}
function readGuestProgress(){
 try{
  const saved=JSON.parse(localStorage.getItem(STORE));
  if(saved?.version===VERSION)return {...emptyProgress(),...saved};
 }catch(e){}
 return emptyProgress();
}
let progress=readGuestProgress(),progressSync,progressAccountOpen=false;
let countries=[],byCode={},byID={},features=[],projection,path,mapLayer,labelLayer,dotLayer,zoom,svg,currentTransform=d3.zoomIdentity;
let practiceView='quiz',quizFormat='choice',learnFormat='adaptive';
let page='learn',region=progress.region||'Middle East',selected=null,mode='mixed',roundLength=10,session=null,showLabels=true,mapReady=false,currentQuestion=null,quizAnswered=false,hinted=false,answerCode=null,passportFilter='all';
const flag=c=>`flags/${c.iso.toLowerCase()}.svg`;
const today=()=>new Date().toLocaleDateString('en-CA');
const skill=(c,t)=>progress.skills[c]?.[t]||0;
const applicableCore=c=>CORE.filter(t=>t!=='capital'||!CAPITAL_EXCLUDE.has(c));
const isConfident=c=>applicableCore(c).every(t=>skill(c,t)>=2);
const names=a=>a.map(k=>byCode[k]?.name).filter(Boolean).join(', ');
const pool=()=>countries.filter(c=>countryInScope(c,region));
const regionNames=()=>availableStudyRegions();
const reviewEntries=()=>Object.values(progress.reviews);
function persist(){if(progressSync?.saveAccountProgress(progress))return;try{localStorage.setItem(STORE,JSON.stringify(progress))}catch(e){toast('Browser storage is full or unavailable; keep this tab open to retain progress.')}}
function applyAtlasProgress(data,{switchAccount=false,loadRegion=false,signedIn=true}={}){
 if(switchAccount){
  progressAccountOpen=signedIn;
  if(!['race','stack'].includes(page)){
   session=null;currentQuestion=null;recallState=null;flashState=null;namingState=null;
   if(adminState)exitAdmin(false);
  }
 }
 const previous=progress;
 progress=structuredClone(data);
 if(switchAccount||loadRegion&&(page==='race'||page==='learn'&&!adminState&&!selected)){
  const scope=regionNames().includes(progress.region)?progress.region:'Middle East';
  if(recallState?.race)recallState.race.previousRegion=scope;
  else if(scope!==region){region=scope;$('#regionSelect').value=scope;loadRegion=true}
 }
 updateStats();
 if(switchAccount&&!['race','stack'].includes(page)){
  setPage(page==='passport'?'passport':'learn');
 }else if(page==='passport'){
  if(previous.answered!==progress.answered||previous.correct!==progress.correct
     ||JSON.stringify(previous.visited)!==JSON.stringify(progress.visited)
     ||JSON.stringify(previous.skills)!==JSON.stringify(progress.skills)){
   const search=$('#passportSearch');
   const query=search?.value||'';
   const focused=search&&document.activeElement===search;
   renderPassport();
   $('#passportSearch').value=query;
   if(query)renderPassportGrid();
   if(focused)$('#passportSearch').focus({preventScroll:true});
  }
 }else if(page==='review'&&JSON.stringify(previous.reviews)!==JSON.stringify(progress.reviews)){
  renderReview();
 }else if(loadRegion&&page==='learn'&&!adminState&&!selected){
  renderLearn();paintMap();focusRegion();
 }
 restoreSyncedBoards();
}
function restoreSyncedBoards(){
 if(recallState&&!recallState.race){
  const board={found:[],assisted:[],...progress.recallBoards?.[recallState.region]};
  if(JSON.stringify([recallState.found,recallState.assisted])!==JSON.stringify([board.found,board.assisted])){
   const draft=$('#recallInput')?.value;
   recallState.found=[...board.found];recallState.assisted=[...board.assisted];
   if(recallState.found.includes(recallState.target))recallState.target=null;
   renderRecallPanel();paintMap();
   if(draft&&!$('#recallInput').disabled)$('#recallInput').value=draft;
  }
 }
 if(adminState?.recall){
  const recall=adminState.recall;
  const board={found:[],helped:[],...progress.adminRecall?.[recall.key]};
  if(JSON.stringify([recall.found,recall.helped])!==JSON.stringify([board.found,board.helped])){
   const draft=$('#adminRecallInput')?.value;
   recall.found=[...board.found];recall.helped=[...board.helped];
   if(recall.found.includes(recall.target))recall.target=null;
   renderAdminRecallPanel();renderAdminMap();
   if(draft&&!$('#adminRecallInput').disabled)$('#adminRecallInput').value=draft;
  }
 }
 if(page==='naming'&&namingState){
  const board={found:[],...progress.naming?.boards?.[namingBoardKey(namingState)]};
  if(JSON.stringify(namingState.found)!==JSON.stringify(board.found)){
   const draft=$('#namingInput')?.value;
   namingState.found=[...board.found];namingState.finished=namingState.found.length===namingState.targets.length;
   renderNamingBoard();
   if(draft&&$('#namingInput')&&!$('#namingInput').disabled)$('#namingInput').value=draft;
  }
 }
}
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('show'),3200)}
function markDay(){if(!progress.days.includes(today()))progress.days.push(today())}
function streak(){let n=0,d=new Date();if(!progress.days.includes(today()))d.setDate(d.getDate()-1);while(progress.days.includes(d.toLocaleDateString('en-CA'))){n++;d.setDate(d.getDate()-1)}return n}
function updateStats(){const n=countries.filter(c=>isConfident(c.code)).length;$('#learnedCount').textContent=n;$('#xp').textContent=`${progress.xp.toLocaleString()} XP`;$('#streak').textContent=`✦ ${streak()} day streak`;$('#reviewCount').textContent=reviewEntries().length;$('#railCount').textContent=reviewEntries().length||'';$('#progressCaption').textContent=progress.visited.length?`${progress.visited.length} explored · ${n} confident. Keep going.`:'Every country starts with a little curiosity.'}
function setPage(p, invite=null){
 if(page==='stack'&&p!=='stack')leaveAtlasStack();
 if(p==='study'){
  setPage('play', {spaced: true});
  return;
 }
 if(p==='race'){
  if(recallState?.race&&!invite)return;
  if(activeMapRace()){
   if(!confirm('Leave this race? Your current attempt will be discarded.'))return;
   clearInterval(recallState.race.clock);
   recallState.race.startedAt=null;
  }
  if((session&&!session.finished||adminState?.quiz&&!adminState.quiz.finished)&&!confirm('Leave this round and open Map Race?'))return;
  $('#workspace').classList.remove('quiz-answers-first');
  openMapRace(invite);
  return;
 }
 if(recallState?.race){
  if(activeMapRace()&&!confirm('Leave this race? Your current attempt will be discarded.'))return;
  leaveMapRace();
 }
 if(p==='stack'){openAtlasStack();return}
 if(p==='naming'){openNaming();return}stopAtlasAudio();$('#namingPage').hidden=true;
 if(p==='flashcards'){openFlashcards();return}$('#flashcardsPage').hidden=true;
 if(adminState&&handleAdminPage(p, invite?.spaced===true))return;
 if(recallState){saveRecallBoard();recallState=null}selectedFeature=null;
 if(session&&!session.finished&&(p!==page||p==='play')){if(!confirm('Leave this round? Answers and review items are already saved.'))return;session=null;currentQuestion=null;quizAnswered=false;showLabels=true}
 $('#workspace').classList.remove('quiz-answers-first');
 if(p==='recall'){startRecall();return}
 $('#regionSelect').disabled=false;page=p;$$('[data-page]').forEach(el=>el.classList.toggle('active',el.dataset.page===p));$('#workspace').hidden=['review','passport'].includes(p);$('#passportPage').hidden=p!=='passport';$('#reviewPage').hidden=p!=='review';
 if(p==='learn'){session=null;currentQuestion=null;showLabels=true;renderLearn();paintMap();setLabels();focusRegion()}
 if(p==='play'){practiceView=invite?.spaced?'learn':'quiz';session=null;currentQuestion=null;selected=null;showLabels=true;renderSetup();paintMap();setLabels();focusRegion()}
 if(p==='review')renderReview();if(p==='passport')renderPassport();
 updateStats();
}
function renderLearn(){
 $('#sectionTitle').textContent=CONTINENT_PACKS.includes(region)?'All of '+region:region==='Middle East'?'A good place to start':`Your next little discovery`;
 $('#sectionSubtitle').textContent=CONTINENT_PACKS.includes(region)?pool().length+' countries · Explore, quiz, recall or study flashcards for the whole continent.':region==='Middle East'?'Start with the Middle East. Then let your curiosity take you further.':'Click a country to meet its capital, languages, flag and neighbors.';
 $('#mapTitle').textContent='THE INTERACTIVE ATLAS';$('#legendText').textContent=region==='World'?'Countries in your deck':region;
 selected?renderCountry(byCode[selected]):renderPack();renderBelow();
}
function renderPack(){stopAtlasAudio();const p=pool();$('#sidePanel').innerHTML=`<div class="pack-art"><div class="globe-doodle"><span>✦</span></div><span class="sparkle">✧</span><span class="art-label">YOUR NEXT ADVENTURE</span></div><div class="panel-content"><span class="tag">${region==='Middle East'?'START HERE':'PICK A PLACE. GET CURIOUS.'}</span><h2>${esc(region==='World'?'Hello, world.':region)}</h2><p>${region==='Middle East'?'More than a name on the news. Get to know the countries, cultures and connections of this fascinating region.':'From first impressions to familiar places. Explore a country, then put your new knowledge to the test.'}</p><div class="pack-stats"><div><strong>${p.length}</strong><small>COUNTRIES</small></div><div><strong>${Object.keys(MODES).length}</strong><small>WAYS TO PLAY</small></div><div><strong>${p.filter(c=>progress.visited.includes(c.code)).length}</strong><small>EXPLORED</small></div></div><button class="primary" id="startPack">Let’s explore ${esc(region==='World'?'the world':region)} <span class="arrow">↗</span></button><p class="panel-foot">No timer. No pressure. Just discovery.</p></div>`;$('#startPack').onclick=()=>{setPage('play')};}
function renderCountry(c){
 const cur=Object.entries(c.currencies).map(([k,v])=>`${v.name} (${k})`).join(' · ');
 $('#sidePanel').innerHTML=`<div class="panel-content"><button class="back-link" id="backPack">← Back to ${esc(region)}</button><div class="country-heading"><img src="${flag(c)}" alt="Flag of ${esc(c.name)}"><div><h2>${esc(c.name)} ${audioButton(c.name)}</h2><small>${esc(c.group)} · ${esc(c.region)}</small></div></div>${countryOutlineHTML(c)}<div class="fact-row"><small>CAPITAL${c.capital.length>1?'S':''}</small><strong>${c.capital.length?spokenList(c.capital):'No designated capital'}</strong></div><div class="fact-row"><small>LISTED LANGUAGES</small><strong>${spokenList(c.languages)}</strong></div><div class="fact-row"><small>STUDY REGION / GEOGRAPHIC SUBREGION</small><strong>${esc(c.group)}${c.group!==c.subregion?' / '+esc(c.subregion):''}</strong></div><div class="fact-row"><small>LISTED LAND NEIGHBORS · ${c.borders.length}</small>${c.borders.length?`<div class="neighbor-chips">${c.borders.map(code=>`<button data-neighbor="${code}">${esc(byCode[code].name)} ↗</button>`).join('')}</div>`:'<strong>No listed land borders in this deck</strong>'}</div><div class="fact-row"><small>CURRENCY</small><strong>${Object.entries(c.currencies).map(([code,v])=>`<span class="spoken-term"><span>${esc(v.name)} <small>(${esc(code)})</small></span>${audioButton(v.name)}</span>`).join('<span class="term-divider"> · </span>')||'See local currency arrangements'}</strong></div>${countryStatsHTML(c)}<div class="fact-row"><small>TOTAL AREA (REFERENCE) & COASTLINE</small><strong>${c.area.toLocaleString()} km² · ${c.landlocked?'Landlocked':'Has a coastline'}</strong></div>${c.note?`<p class="country-note">${esc(c.note)}</p>`:''}<div class="country-actions"><button class="primary" id="quizCountry">Quiz me on ${esc(c.name)} <span>↗</span></button></div><p class="panel-foot">${applicableCore(c.code).filter(t=>skill(c.code,t)>=2).length}/${applicableCore(c.code).length} core skills confident · Click a neighbor to explore</p></div>`;
 $('#backPack').onclick=()=>{selected=null;renderPack();paintMap();focusRegion()};$('#quizCountry').onclick=()=>startRound('mixed',[c],10);
 $$('[data-neighbor]').forEach(b=>b.onclick=()=>selectCountry(b.dataset.neighbor,true));bindCountryOutlineCard(c);autoplayCountry(c);
}
function selectCountry(code,focus=true){if(!byCode[code])return;stopAtlasAudio();if(adminState)exitAdmin();selectedFeature=null;if(recallState){selectRecallTarget(code);return}if(session&&!session.finished){if(currentQuestion?.type==='map'&&session.questionFormat==='map'&&!quizAnswered)answer(code);return}
 if(page!=='learn')setPage('learn');selected=code;if(!progress.visited.includes(code)){progress.visited.push(code);markDay();persist();updateStats()};renderCountry(byCode[code]);paintMap();renderTiles();if(focus)focusCountry(code);}
function renderBelow(){
 $('#belowMap').innerHTML=`<div class="below-heading"><div><h3>How will you see the world today?</h3><p>Small rounds. Big “oh, that’s where it is” moments.</p></div></div><div class="skill-grid">${['map','capital','flag','border','currency','naming'].map(t=>`<button class="skill-card" data-start-mode="${t}"><span class="skill-icon">${MODES[t][0]}</span><span><b>${MODES[t][1]}</b><small>${MODES[t][2]} ↗</small></span></button>`).join('')}</div><div class="recall-callout"><span>✎</span><div><b>How many can you name from memory?</b><p>Fill a blank ${esc(region)} map. Immediate feedback, one country at a time.</p></div><button class="primary" id="freeRecallCTA">Try free recall <span>↗</span></button></div><section id="featureLibrary"></section><div class="country-toolbar"><h3>${esc(region)} <span style="color:#8e9982;font-weight:400">/ ${pool().length} countries</span></h3><input class="search" id="countrySearch" type="search" placeholder="Search countries, capitals, languages…" aria-label="Search countries, capitals, languages"></div><div class="country-grid" id="countryGrid"></div><p class="region-note">${region==='Middle East'?'This pack uses a broad 17-country definition, including Egypt, Türkiye and Cyprus. Regional definitions vary.':'Your deck covers 193 UN member states plus Vatican City and Palestine. Other territories are shown for map context.'} Tiny-country dots are location aids at overview scale; zoom in to see their outlines. <button class="text-btn about-trigger">About this atlas ↗</button></p>`;
 $$('[data-start-mode]').forEach(b=>b.onclick=()=>startRound(b.dataset.startMode,pool(),10));$('#countrySearch').oninput=renderTiles;$('.about-trigger').onclick=openInfo;$('#freeRecallCTA').onclick=()=>setPage('recall');renderFeatureLibrary();renderTiles();
}
function renderTiles(){const grid=$('#countryGrid');if(!grid)return;const query=($('#countrySearch')?.value||'').toLowerCase();const p=pool().filter(c=>[c.name,c.iso,...c.capital,...c.languages,...c.aliases].join(' ').toLowerCase().includes(query));grid.innerHTML=p.length?p.map(c=>`<button class="country-tile ${selected===c.code?'active':''}" data-country="${c.code}"><img src="${flag(c)}" alt=""><span>${esc(c.name)}</span>${progress.visited.includes(c.code)?'<small class="seen">✓</small>':''}</button>`).join(''):'<p class="region-note">No matching countries in this region. Try selecting World.</p>';grid.querySelectorAll('[data-country]').forEach(b=>b.onclick=()=>selectCountry(b.dataset.country));}
function renderSetup(){
 const spaced=practiceView==='learn';
 $('#sectionTitle').textContent=spaced?'Learn with spaced repetition':'Build a quiz';
 $('#sectionSubtitle').textContent=spaced?'Study a topic, recall what you know, and revisit it when it’s due.':'Choose a topic, how to answer, and how many questions to try.';
 $('#mapTitle').textContent='YOUR STUDY MAP';
 $('#legendText').textContent=region==='World'?'All countries':region;
 const topics=Object.entries(MODES).filter(([key])=>!spaced||QUIZ_TOPICS.includes(key)||key==='mixed');
 if(!topics.some(([key])=>key===mode))mode='mixed';
 $$('[data-page]').forEach(el=>el.classList.toggle('active',el.dataset.page===(spaced?'study':'play')));
 $('#sidePanel').innerHTML=`<div class="panel-content practice-setup">
  <label class="setup-label" for="quizTopic">Topic</label>
  <select id="quizTopic" class="setup-select">${topics.map(([key,m])=>`<option value="${key}">${esc(m[1])}</option>`).join('')}</select>
  <div id="quizPreferences" class="quiz-preferences">
   <label class="setup-label" for="roundLength">Round length</label>
   <select id="roundLength" class="setup-select"><option value="5">5 questions</option><option value="10">10 questions</option><option value="20">20 questions</option><option value="all">All</option></select>
   <label class="setup-label" for="quizFormat">Answer format</label>
   <select id="quizFormat" class="setup-select"></select>
  </div>
  <p id="quizCoverage"></p>
  <button class="primary" id="beginRound">${spaced?'Start Learn session':'Start quiz'}</button>
 </div>`;
 const input=$('#quizTopic'), length=$('#roundLength'), format=$('#quizFormat'), begin=$('#beginRound');
 input.value=mode;
 length.value=roundLength;
 const refresh=()=>{
  const board=['recall','naming'].includes(mode);
  const prepared=board?[]:quizItems(pool(),mode,spaced);
  const due=spaced?sortedStudyItems(prepared).length:prepared.length;
  $('#quizPreferences').hidden=board;
  format.innerHTML=answerFormatOptions(spaced,['map','mixed'].includes(mode));
  format.value=spaced?learnFormat:quizFormat;
  if(!format.value)format.selectedIndex=0;
  length.options[3].textContent=spaced?'All available · '+due:'All · '+due;
  $('#quizCoverage').textContent=board?'Name countries in any order.':spaced?`${due} due or new · ${prepared.length-due} scheduled for later`:`${due} ${due===1?'item':'items'} in this selection`;
  begin.disabled=!board&&!due;
 };
 input.onchange=()=>{mode=input.value;refresh()};
 length.onchange=()=>{roundLength=length.value};
 format.onchange=()=>{if(spaced)learnFormat=format.value;else quizFormat=format.value};
 begin.onclick=()=>startRound(mode,pool(),length.value,false,{spaced,format:format.value});
 refresh();renderBelow();
}
function startRound(type,eligible,n=10,reviewOnly=false,options={}){
 if(adminState)exitAdmin();
 stopAtlasAudio();if(type==='naming'){openNaming();return}
 if(type==='recall'){startRecall();return}recallState=null;selectedFeature=null;
 const spaced=Boolean(options.spaced);
 let questions;
 if(reviewOnly){
  questions=shuffle(eligible).slice(0,n==='all'?eligible.length:Number(n)).map(r=>makeQuestion(byCode[r.code],r.type,r.key,r.variant));
 }else{
  const order=shuffle(eligible);
  const confidence=c=>CORE.reduce((total,t)=>total+skill(c.code,t),0)+(progress.visited.includes(c.code)?.5:0);
  if(!spaced)order.sort((a,b)=>confidence(a)-confidence(b));
  const all=quizItems(order,type,spaced);
  const candidates=spaced?sortedStudyItems(all):all;
  const count=n==='all'?candidates.length:Math.min(Number(n),spaced?candidates.length:Infinity);
  questions=candidates.length?Array.from({length:count},(_,i)=>{
   const item=candidates[i%candidates.length];
   const variant=spaced&&item.type==='trivia'?(TRIVIA[item.country.code]?'landmark':'currency'):null;
   const q=makeQuestion(item.country,item.type,null,variant,spaced);
   return {...q,studyKey:item.studyKey};
  }):[];
 }
 if(!questions.length){toast(spaced?'You’re caught up for this topic.':'There are no eligible questions for this selection.');return}
 if(reviewOnly){region='World'}else if(eligible.length===1&&eligible[0].group){region=eligible[0].group}
 $('#regionSelect').value=region;page='play';
 $$('[data-page]').forEach(el=>el.classList.toggle('active',el.dataset.page===(spaced?'study':'play')));
 $('#workspace').hidden=false;$('#reviewPage').hidden=true;$('#passportPage').hidden=true;selected=null;showLabels=false;
 session={questions,index:0,correct:0,xp:0,misses:[],finished:false,type,reviewOnly,spaced,format:options.format||'map',retried:new Set()};
 $('#sectionTitle').textContent=reviewOnly?'Review deck':`${spaced?'Learn':'Quiz'} · ${MODES[type][1]}`;
 $('#sectionSubtitle').textContent=spaced?'Missed answers return in this session and stay due for review.':'Progress saves as you answer.';
 $('#belowMap').replaceChildren();$('#regionSelect').disabled=true;
 focusRegion();renderQuestion();if(innerWidth<721)$('#workspace').scrollIntoView({behavior:'smooth',block:'start'});
}
function makeQuestion(c,type,reviewKey=null,variant=null,stable=false){
 const q={c,type,key:reviewKey||`${c.code}:${type}`,hint:'',choices:[],correct:'',prompt:'',explanation:''};
 if(type==='currency')return makeCurrencyQuestion(c,reviewKey,variant);
 if(['population','landarea','compare'].includes(type))return makeStatisticsQuestion(c,type,reviewKey,variant,stable);
 const alternatives=countries.filter(x=>x.code!==c.code);let wrong=[];
 if(type==='map'){q.prompt=`Where is ${c.name}?`;q.correct=c.code;q.hint=`Look in ${c.group}, ${c.region}. Its listed capital is ${c.capital.join(' / ')}.`;q.explanation=`${c.name} is in ${c.subregion}. ${c.borders.length?'Its listed land neighbors are '+names(c.borders)+'.':'It has no listed land borders in this deck.'}`}
 if(type==='flag'){q.prompt='Whose flag is this?';q.correct=c.name;wrong=shuffle(alternatives.filter(x=>x.region===c.region)).slice(0,3).map(x=>x.name);q.hint=`This country is in ${c.group}.`;q.explanation=`The flag belongs to ${c.name}. Its listed capital is ${c.capital.join(' / ')}.`}
 if(type==='capital'){q.prompt=`What is the capital of ${c.name}?`;q.correct=c.capital.join(' / ');wrong=shuffle(alternatives.filter(x=>!CAPITAL_EXCLUDE.has(x.code))).slice(0,10).map(x=>x.capital.join(' / '));q.hint=`It starts with “${q.correct.slice(0,1)}”. ${c.name} is in ${c.subregion}.`;q.explanation=`${q.correct} is the capital of ${c.name}.`}
 if(type==='border'){
  q.prompt=`Which country shares a listed land border with ${c.name}?`;
  if(c.borders.length){q.correct=byCode[sample(c.borders)].name;wrong=shuffle(alternatives.filter(x=>!c.borders.includes(x.code))).slice(0,6).map(x=>x.name)}
  else{q.prompt=`What is true about ${c.name}’s land borders?`;q.correct='No listed land borders';wrong=['It borders exactly one country','It borders exactly two countries','It borders at least three countries']}
  q.hint=`${c.name} has ${c.borders.length} listed land neighbor${c.borders.length===1?'':'s'} in this deck.`;q.explanation=c.borders.length?`All ${c.borders.length} listed neighbors: ${names(c.borders)}.`:`${c.name} has no listed land borders in the 195-country deck.`;
 }
 if(type==='language'){q.prompt=`Which language is listed for ${c.name}?`;q.correct=sample(c.languages);const incorrect=[...new Set(alternatives.flatMap(x=>x.languages))].filter(l=>!c.languages.includes(l));wrong=shuffle(incorrect).slice(0,5);q.hint=`It starts with “${q.correct[0]}”. Language lists can include official, national or widely used languages.`;q.explanation=`Listed languages for ${c.name}: ${c.languages.join(', ')}. This is a selection, not every language spoken.`}
 if(type==='region'){q.prompt=`Which regional group is listed for ${c.name}?`;q.correct=listedStudyGroup(c);wrong=shuffle([...new Set(countries.map(listedStudyGroup))].filter(x=>x!==listedStudyGroup(c))).slice(0,4);q.hint=`Its broader region is ${c.region}.`;q.explanation=`In this atlas, ${c.name} is in ${c.group}. Geographic subregion: ${c.subregion}. ${c.group==='Middle East'?'“Middle East” definitions vary; this pack uses a broad 17-country grouping.':''}`}
 if(type==='trivia'){
 if(TRIVIA[c.code]&&(variant==='landmark'||(!variant&&Math.random()<.65))){const [prompt,correct,others]=TRIVIA[c.code];q.prompt=prompt;q.correct=correct;wrong=others;q.variant='landmark';q.hint='Think of '+c.group+' and the geography or culture of '+c.name+'.';q.explanation=correct+' — a connection to remember for '+c.name+'.'}else{
 q.variant='currency';const curr=Object.values(c.currencies).map(x=>x.name).join(' / ');
 if(curr){q.prompt=`Which currency is used in ${c.name}?`;q.correct=curr;wrong=shuffle(alternatives.filter(x=>!Object.keys(x.currencies).some(k=>k in c.currencies))).map(x=>Object.values(x.currencies).map(v=>v.name).join(' / '));q.hint=`Its currency code${Object.keys(c.currencies).length>1?'s are':' is'} ${Object.keys(c.currencies).join(', ')}.`;q.explanation=`${c.name} uses ${curr} (${Object.keys(c.currencies).join(', ')}).`}
 else{q.prompt=`Which geographic fact fits ${c.name}?`;q.correct=c.landlocked?'It is landlocked':'It has a coastline';wrong=[c.landlocked?'It has a coastline':'It is landlocked'];q.hint=`Think about its neighbors and nearby seas.`;q.explanation=`${c.name} ${c.landlocked?'is landlocked':'has a coastline'}.`}
 }}
 if(type==='trivia'&&!reviewKey)q.key=`${c.code}:trivia:${q.variant}`;
 if(type!=='map'){let opts=[q.correct,...wrong.filter(x=>x&&x!==q.correct)];if(type==='flag'&&opts.length<4)opts.push(...shuffle(alternatives).map(x=>x.name));q.choices=shuffle([...new Set(opts)].slice(0,4))}
 return q;
}
function renderQuestion(){
 stopAtlasAudio();if(!session)return;if(session.index>=session.questions.length){finishRound();return}
 currentQuestion=session.questions[session.index];quizAnswered=false;hinted=false;answerCode=null;showLabels=false;
 const q=currentQuestion,format=chosenAnswerFormat(session,q);
 session.questionFormat=format;
 const prompt=quizPrompt(q,format);
 const options=format==='choice'?quizOptions(q):[];
 session.answerOptions=options;
 const instruction=format==='map'?'Tap the country on the map.':format==='typed'&&['population','landarea'].includes(q.type)?'Enter an estimate within 10%. You can use “million” or “m”.':'';
 $('#workspace').classList.toggle('quiz-answers-first',q.type!=='map');
 $('#mapTitle').textContent=q.type==='map'?'FIND THE COUNTRY':'STUDY MAP';
 $('#legendText').textContent=region==='World'?'Countries in your deck':region;
 const input=format==='typed'?typedAnswerForm('quizTyped'):format==='choice'
  ?`<div class="answers">${options.map(({label},i)=>`<button class="answer" data-answer="${i}"><kbd>${i+1}</kbd><span>${esc(label)}</span></button>`).join('')}</div>`
  :'<button class="secondary" id="mapListBtn">Use the country list</button><div id="mapListArea" hidden><input type="search" class="search" id="mapAnswerSearch" placeholder="Filter country names…" aria-label="Filter countries"><div id="mapAnswerList"></div></div>';
 $('#sidePanel').innerHTML=`<div class="panel-content"><div class="quiz-kicker"><span>Question ${session.index+1} of ${session.questions.length}</span><span>${session.xp} XP</span></div>
 <div class="quiz-track"><span style="width:${session.index/session.questions.length*100}%"></span></div><h2 class="quiz-heading">${esc(prompt)} ${audioButton(prompt,'question')}</h2>
 ${q.type==='flag'?`<img class="quiz-flag" src="${flag(q.c)}" alt="Flag to identify">`:''}
 ${q.type==='compare'&&format==='typed'?`<p class="quiz-instruction">Compare ${esc(q.choices.join(' · '))}</p>`:''}
 ${instruction?`<p class="quiz-instruction">${esc(instruction)}</p>`:''}
 <div id="answerArea">${input}</div><div class="quiz-tools"><button class="secondary" id="hintBtn">Hint</button><button class="secondary" id="skipBtn">Show answer</button></div>
 <div id="hintArea"></div><div id="feedback" aria-live="polite"></div><button class="back-link" id="endRound">End round</button></div>`;
 $$('[data-answer]').forEach(b=>b.onclick=()=>answer(options[+b.dataset.answer].value));
 if(format==='typed')$('#quizTypedForm').onsubmit=e=>{e.preventDefault();const value=$('#quizTyped').value.trim();if(value)answer(value,typedQuizAnswer(q,value))};
 if(format==='map'){
  $('#mapListBtn').onclick=()=>{const a=$('#mapListArea');a.hidden=!a.hidden;if(!a.hidden){renderMapAnswers();$('#mapAnswerSearch').focus()}};
  $('#mapAnswerSearch').oninput=renderMapAnswers;
 }
 $('#hintBtn').onclick=showHint;$('#skipBtn').onclick=()=>answer(null);$('#endRound').onclick=finishRound;
 setLabels();paintMap();
 if(q.type==='map'&&format!=='map')focusCountry(q.c.code,5,null,false);
 else focusRegion();
}
function renderMapAnswers(){const s=($('#mapAnswerSearch')?.value||'').toLowerCase();$('#mapAnswerList').innerHTML=countries.filter(c=>c.name.toLowerCase().includes(s)).map(c=>`<button class="answer" style="width:100%;padding:8px;margin-bottom:4px" data-map-answer="${c.code}">${esc(c.name)}</button>`).join('');$$('[data-map-answer]').forEach(b=>b.onclick=()=>answer(b.dataset.mapAnswer))}
function showHint(){if(quizAnswered||hinted)return;hinted=true;$('#hintArea').innerHTML=`<div class="hint-box">✦ ${esc(currentQuestion.hint)}</div>`;$('#hintBtn').disabled=true;if(currentQuestion.type==='map'&&session.questionFormat==='map')focusCountry(currentQuestion.c.code,2.4,null,false);}
function answer(value,typedCorrect){
 if(!currentQuestion||quizAnswered)return;stopAtlasAudio();quizAnswered=true;const q=currentQuestion;const correct=typedCorrect??value===q.correct;answerCode=q.type==='map'&&session.questionFormat!=='typed'?value:null;
 const pts=correct?(hinted?5:10):0;session.correct+=correct?1:0;session.xp+=pts;progress.xp+=pts;progress.answered++;progress.correct+=correct?1:0;markDay();
 if(!progress.visited.includes(q.c.code))progress.visited.push(q.c.code);
 if(!progress.skills[q.c.code])progress.skills[q.c.code]={};
 if(correct&&!hinted){progress.skills[q.c.code][q.type]=Math.min(2,skill(q.c.code,q.type)+1)}else if(!correct){progress.skills[q.c.code][q.type]=Math.max(0,skill(q.c.code,q.type)-1)}
 const existing=progress.reviews[q.key];
 if(!correct||hinted){progress.reviews[q.key]={key:q.key,code:q.c.code,type:q.type,variant:q.variant||null,stage:0,due:Date.now()};session.misses.push(q)}
 else if(existing){const stage=existing.stage+1;if(stage>=4){delete progress.reviews[q.key]}else{progress.reviews[q.key]={...existing,stage,due:Date.now()+[1,3,7][stage-1]*86400000}}}
 recordStudyResult(session,q,correct&&!hinted);persist();updateStats();
 $$('[data-answer]').forEach(b=>{const a=session.answerOptions[+b.dataset.answer].value;b.disabled=true;b.classList.toggle('correct',a===q.correct);b.classList.toggle('wrong',!correct&&a===value)});
 if(session.questionFormat==='typed')$('#quizTyped').disabled=true;
 if(session.questionFormat==='map')$('#answerArea').innerHTML=`<p class="quiz-instruction">${value?'You chose '+esc(byCode[value]?.name||value)+'.':'Let’s learn this one together.'}</p>`;
 $('#hintBtn').disabled=true;$('#skipBtn').disabled=true;
 $('#feedback').innerHTML=`<div class="feedback ${correct?'':'bad'}"><b>${correct?(hinted?'Got it—with a little help.':'A new connection. Nice!'):(value===null?'Now you know.':'Close the loop. Here’s the answer.')}${pts?` +${pts} XP`:''}</b>${!correct?`<strong style="font-size:13px">${esc(q.type==='map'?q.c.name:q.correct)}</strong>`:''}<p>${esc(q.explanation)} ${audioButton(q.type==='map'?q.c.name:q.correct,'answer')}</p>${q.c.note?`<p>${esc(q.c.note)}</p>`:''}<button class="primary" id="nextQuestion">${session.index+1===session.questions.length?'See your discoveries':'Next question'} <span>→</span></button></div>`;
 $('#nextQuestion').onclick=()=>{session.index++;renderQuestion()};paintMap();focusCountry(q.c.code,q.type==='map'?4:3,null,false);
}
function finishRound(){
 if(!session)return;session.finished=true;currentQuestion=null;showLabels=true;setLabels();$('#regionSelect').disabled=false;const answered=Math.min(session.index+(quizAnswered?1:0),session.questions.length);$('#mapTitle').textContent='A LITTLE MORE OF THE WORLD, UNLOCKED';
 $('#sidePanel').innerHTML=`<div class="panel-content"><span class="tag">ROUND COMPLETE · KEEP THE CURIOSITY</span><h2>Look how far<br>you’ve traveled.</h2><div class="result-score">${session.correct}<small> / ${answered}</small></div><div class="result-label">correct answers · ${session.xp} XP earned</div><p>${answered===0?'A new adventure is waiting whenever you’re ready.':session.correct/answered>=.8?'Your mental map just got a little sharper. Ready for another corner of the world?':'The questions you miss are the ones worth revisiting. They’re waiting in your review deck.'}</p>${session.misses.length?`<div class="session-misses">${session.misses.map(q=>`<button data-result-country="${q.c.code}"><span>${esc(q.c.name)}</span><span>${esc(MODES[q.type][1])} ↗</span></button>`).join('')}</div>`:''}<button class="primary" id="playAgain">Another little adventure <span>↗</span></button><button class="secondary" id="reviewNow" style="width:100%;margin-top:10px">Open your review deck · ${reviewEntries().length}</button><p class="panel-foot">Progress saved.</p></div>`;
 $('#playAgain').onclick=()=>{const next=session.spaced?'study':'play';session=null;setPage(next)};$('#reviewNow').onclick=()=>{session=null;setPage('review')};$$('[data-result-country]').forEach(b=>b.onclick=()=>{session=null;selectCountry(b.dataset.resultCountry)});paintMap();focusRegion();
}
function renderReview(){const entries=reviewEntries().sort((a,b)=>a.due-b.due),due=entries.filter(r=>r.due<=Date.now());
 $('#reviewPage').innerHTML=`<div class="review-head"><div><h2>A second look makes it stick.</h2><p>${entries.length} connections to revisit · ${due.length} ready now. Review uses countries from every region.</p></div>${entries.length?`<div class="review-options"><label>Round length<select id="reviewLength" class="setup-select"><option>5</option><option selected>10</option><option>20</option><option value="all">All · ${(due.length?due:entries).length}</option></select></label><label>Answer format<select id="reviewFormat" class="setup-select">${answerFormatOptions(false,true)}</select></label><button class="primary" id="startReview">Review ${due.length?'due cards':'all cards'}</button></div>`:''}</div>${!entries.length?'<div class="empty-state"><span class="empty-icon">✧</span><h2>A clean slate. A whole world.</h2><p>Play a round. Anything you miss—or answer with a hint—<br>comes here for a little more practice.</p><button class="primary" id="emptyPlay">Start a round <span>↗</span></button></div>':`<div class="inline-note">A correct unaided review schedules the card for tomorrow, then three days later, then seven days later. A fourth successful review clears it. You can practice early anytime.</div><div class="review-list">${entries.map(r=>{const c=byCode[r.code];return `<div class="review-item"><img src="${flag(c)}" alt=""><div><b>${esc(c.name)} · ${MODES[r.type][1]}</b><small>${r.due<=Date.now()?'Ready to revisit':'Next review '+new Date(r.due).toLocaleDateString(undefined,{month:'short',day:'numeric'})} · ${r.stage}/4 successful reviews</small></div><button class="secondary" data-single-review="${r.key}">Practice ↗</button></div>`}).join('')}</div>`}`;
 if($('#startReview'))$('#startReview').onclick=()=>startRound('mixed',due.length?due:entries,$('#reviewLength').value,true,{format:$('#reviewFormat').value});if($('#emptyPlay'))$('#emptyPlay').onclick=()=>setPage('play');$$('[data-single-review]').forEach(b=>b.onclick=()=>startRound('mixed',[progress.reviews[b.dataset.singleReview]],1,true,{format:$('#reviewFormat')?.value||'map'}));
}
function renderPassport(){
 const confident=countries.filter(c=>isConfident(c.code)).length;
 $('#passportPage').innerHTML=`<div class="passport-head"><div><h2>Your passport to knowing the world.</h2><p>No stamps needed. Just one little discovery at a time.</p></div><select id="passportFilter" aria-label="Filter passport"><option value="all">All 195 countries</option><option value="explored">Explored countries</option><option value="unexplored">Still to discover</option><option value="confident">Confident countries</option></select></div><div class="passport-stats"><div class="stat-card"><strong>${progress.visited.length}</strong><small>COUNTRIES EXPLORED</small></div><div class="stat-card"><strong>${confident}</strong><small>COUNTRIES CONFIDENT</small></div><div class="stat-card"><strong>${progress.answered?Math.round(progress.correct/progress.answered*100):0}%</strong><small>LIFETIME ACCURACY</small></div><div class="stat-card"><strong>${progress.answered}</strong><small>QUESTIONS ANSWERED</small></div></div><div class="inline-note">Six bars, six connections: location · capital · flag · borders · language · region. Two unaided correct answers make each skill confident. Complex capitals are studied in country cards and do not block a country’s confidence.</div><div class="country-toolbar"><h3>Your growing mental map</h3><input class="search" id="passportSearch" type="search" placeholder="Find a country…" aria-label="Search passport"></div><div class="passport-grid" id="passportGrid"></div><button class="reset-progress" id="resetProgress">${progressAccountOpen?'Reset account progress':'Reset this browser’s progress'}</button>`;
 $('#passportFilter').value=passportFilter;$('#passportFilter').onchange=()=>{passportFilter=$('#passportFilter').value;renderPassportGrid()};$('#passportSearch').oninput=renderPassportGrid;$('#resetProgress').onclick=()=>{if(confirm(progressAccountOpen?'Permanently reset your Atlas Club learning progress on all signed-in devices?':'Permanently reset Atlas Club learning progress saved in this browser?')){progress=emptyProgress(region);if(!progressSync?.resetAccountProgress(progress))persist();updateStats();renderPassport();toast('A fresh page in your atlas.')}};renderPassportGrid();
}
function renderPassportGrid(){const query=($('#passportSearch').value||'').toLowerCase();let filtered=countries.filter(c=>c.name.toLowerCase().includes(query));if(passportFilter==='explored')filtered=filtered.filter(c=>progress.visited.includes(c.code));if(passportFilter==='unexplored')filtered=filtered.filter(c=>!progress.visited.includes(c.code));if(passportFilter==='confident')filtered=filtered.filter(c=>isConfident(c.code));$('#passportGrid').innerHTML=filtered.length?filtered.map(c=>`<button class="passport-country ${progress.visited.includes(c.code)?'explored':''} ${isConfident(c.code)?'confident':''}" data-passport-country="${c.code}"><img src="${flag(c)}" alt=""><b>${esc(c.name)}</b><small>${esc(c.group)}</small><div class="skill-dots">${CORE.map(t=>`<span class="${t==='capital'&&CAPITAL_EXCLUDE.has(c.code)?'waived':skill(c.code,t)>=2?'done':skill(c.code,t)?'some':''}" title="${MODES[t][1]}: ${t==='capital'&&CAPITAL_EXCLUDE.has(c.code)?'See country note':skill(c.code,t)+'/2'}"></span>`).join('')}</div></button>`).join(''):'<p class="region-note">No countries here yet. A short round is a good start.</p>';$$('[data-passport-country]').forEach(b=>b.onclick=()=>selectCountry(b.dataset.passportCountry));}
function setupMap(world){
 features=topojson.feature(world,world.objects.countries).features;features.forEach(f=>f.c=byID[String(+f.id)]);const replaced=new Set();features=features.map(f=>{if(f.c&&detailedCountries.has(f.c.code)){replaced.add(f.c.code);return {...detailedCountries.get(f.c.code),c:f.c}}return f});for(const [code,f] of detailedCountries)if(!replaced.has(code))features.push({...f,c:byCode[code]});features.sort((a,b)=>d3.geoArea(b)-d3.geoArea(a));
 svg=d3.select('#worldMap');projection=d3.geoNaturalEarth1().fitExtent([[30,20],[970,550]],{type:'Sphere'});path=d3.geoPath(projection).digits(6);
 svg.append('defs').append('clipPath').attr('id','mapClip').append('rect').attr('width',1000).attr('height',580);installMapPalette();
 const clipped=svg.append('g').attr('clip-path','url(#mapClip)');mapLayer=clipped.append('g');
 mapLayer.append('path').datum(d3.geoGraticule10()).attr('class','graticule').attr('d',path);
 mapLayer.selectAll('.land').data(features).join('path').attr('class','land').attr('data-code',f=>f.c?.code||'').attr('d',path).on('click',(event,f)=>{if(f.c){event.stopPropagation();mapCountryClick(f.c.code)}}).on('pointermove',(event,f)=>{if(f.c)showTooltip(event,f.c)}).on('pointerleave',hideTooltip);
 const represented=new Set(features.filter(f=>f.c).map(f=>f.c.code));
 const dots=countries.filter(c=>!represented.has(c.code)||c.area<3000);
 dotLayer=mapLayer.append('g');dotLayer.selectAll('circle').data(dots).join('circle').attr('class','country-dot').attr('data-code',c=>c.code).attr('cx',c=>countryLocatorPoint(c)[0]).attr('cy',c=>countryLocatorPoint(c)[1]).attr('r',3.4).on('click',(event,c)=>{event.stopPropagation();mapCountryClick(c.code)}).on('pointermove',(event,c)=>showTooltip(event,c)).on('pointerleave',hideTooltip);
 labelLayer=mapLayer.append('g');
 zoom=d3.zoom().scaleExtent([1,MAX_COUNTRY_ZOOM]).extent([[0,0],[1000,580]]).on('zoom',event=>{currentTransform=event.transform;mapLayer.attr('transform',event.transform);updateCountryLocators();renderLabels();renderGeography();renderAdminZoom()});
 svg.call(zoom).on('dblclick.zoom',null);mapReady=true;$('#mapLoading').hidden=true;paintMap();focusRegion();
}
function mapCountryClick(code){if(recallState){selectRecallTarget(code);return}if(session&&!session.finished){if(currentQuestion?.type==='map'&&session.questionFormat==='map'&&!quizAnswered)answer(code);return}selectCountry(code,detailedCountries.has(code))}
function showTooltip(event,c){if(recallState){hideTooltip();return}if(session&&!session.finished&&!quizAnswered){if(currentQuestion?.type==='map'){hideTooltip();return}if(currentQuestion?.type==='flag'||currentQuestion?.type==='region'){hideTooltip();return}}const box=$('#mapCanvas').getBoundingClientRect();const t=$('#tooltip');t.textContent=c.name;t.style.display='block';t.style.left=Math.min(event.clientX-box.left+12,box.width-145)+'px';t.style.top=Math.max(5,event.clientY-box.top-35)+'px'}
function hideTooltip(){$('#tooltip').style.display='none'}
function paintMap(){if(!mapReady)return;refreshContinentPicker();if(adminState){renderAdminMap();return}const codes=new Set(pool().map(c=>c.code));const q=currentQuestion;
 function cls(c){let s=c?'':' outside';if(c&&codes.has(c.code))s+=' in-region';if(c&&selected===c.code)s+=' selected';if(recallState&&c){if(codes.has(c.code)&&!recallState.found.includes(c.code)&&recallState.target!==c.code)s+=' recall-hidden';if(recallState.found.includes(c.code))s+=recallState.assisted.includes(c.code)?' reveal':' recalled';if(recallState.target===c.code)s+=' recall-target'}if(q&&c){if(quizAnswered&&c.code===q.c.code)s+=' correct';if(quizAnswered&&c.code===answerCode&&answerCode!==q.correct)s+=' wrong';if(!quizAnswered&&(q.type==='border'||q.type==='map'&&session?.questionFormat!=='map')&&c.code===q.c.code)s+=' target'}return s}
 mapLayer.selectAll('.land').attr('class',f=>'land'+cls(f.c));dotLayer.selectAll('circle').attr('class',c=>'country-dot'+cls(c));renderLabels();renderGeography();}
function renderLabels(){
 if(!mapReady||adminState)return;
 const k=currentTransform.k;
 let labels=[];
 if(recallState)labels=recallState.found.map(code=>byCode[code]);
 else if(currentQuestion&&quizAnswered){
  labels=[currentQuestion.c,...(currentQuestion.type==='border'?currentQuestion.c.borders.map(code=>byCode[code]):[])];
 }else if(showLabels&&!currentQuestion){
  const occupied=[];
  const candidates=pool().filter(c=>c.code!==selected&&c.area>Math.max(120,(region==='World'?500000:18000)/k**2)).sort((a,b)=>b.area-a.area);
  if(selected)labels.push(byCode[selected]);
  for(const country of [...labels,...candidates]){
   const [cx,cy]=currentTransform.apply(countryLocatorPoint(country));
   const w=country.name.length*7.1*mapLabelScale,h=16*mapLabelScale;
   const box=[cx-w/2,cy-h,cx+w/2,cy+h/3];
   if(country.code!==selected&&(box[0]<0||box[2]>1000||box[1]<0||box[3]>580||
     occupied.some(other=>box[0]<other[2]+4&&box[2]>other[0]-4&&box[1]<other[3]+4&&box[3]>other[1]-4)))continue;
   occupied.push(box);
   if(country.code!==selected)labels.push(country);
  }
 }else if(selected)labels=[byCode[selected]];
 labelLayer.selectAll('text').data(labels,c=>c.code).join('text').attr('class','country-label')
  .attr('x',c=>countryLocatorPoint(c)[0]).attr('y',c=>countryLocatorPoint(c)[1]-4*mapLabelScale/k)
  .style('font-size',`${14*mapLabelScale/k}px`).style('stroke-width',`${1.5*mapLabelScale/k}px`).text(c=>c.name);
}
function setLabels(){$('#labelsBtn').textContent=showLabels?'Names on':'Names off';$('#labelsBtn').setAttribute('aria-pressed',showLabels);$('#labelsBtn').disabled=!!(session&&!session.finished)||!!recallState;renderLabels()}
function focusRegion(){if(!mapReady)return;currentCloseup=null;$('#countryContextBack').hidden=true;if(page==='learn'&&!selectedFeature)$('#mapTitle').textContent='THE INTERACTIVE ATLAS';if(adminState){applyTransform(d3.zoomIdentity);return}const wholeContinent=continentViewTransform(region);if(wholeContinent){applyTransform(wholeContinent);return}const p=pool();let fs=features.filter(f=>f.c&&p.some(c=>c.code===f.c.code));if(region==='World'||['Oceania','Polynesia','Micronesia','Melanesia','Asia','Eastern Asia','North America'].includes(region)||!fs.length){applyTransform(d3.zoomIdentity);return}const bounds=path.bounds({type:'FeatureCollection',features:fs});const [[x0,y0],[x1,y1]]=bounds;const k=Math.min(8,.85/Math.max((x1-x0)/1000,(y1-y0)/580));applyTransform(d3.zoomIdentity.translate(500-k*(x0+x1)/2,290-k*(y0+y1)/2).scale(Math.max(1,k)))}
function focusCountry(code,maxScale=6,outlineMode=null,closeup=true){if(!mapReady)return;if(closeup&&detailedCountries.has(code)&&zoomDetailedCountry(code,outlineMode))return;currentCloseup=null;$('#countryContextBack').hidden=true;const c=byCode[code];const f=features.find(f=>f.c?.code===code);const center=projection([c.latlng[1],c.latlng[0]]);let k=maxScale;if(f){const [[x0,y0],[x1,y1]]=path.bounds(f);k=Math.min(maxScale,.65/Math.max((x1-x0)/1000,(y1-y0)/580));k=Math.max(1,k)}applyTransform(d3.zoomIdentity.translate(500-k*center[0],290-k*center[1]).scale(k))}
function applyTransform(t){svg.call(zoom.transform,t);hideTooltip()}
function openInfo(){$('#infoDialog').showModal()}
async function init(){try{
 const [c,w,g,a,stats,outlines]=await Promise.all([fetch('countries.json').then(r=>{if(!r.ok)throw Error('Country data unavailable');return r.json()}),fetch('world.json').then(r=>{if(!r.ok)throw Error('Map data unavailable');return r.json()}),fetch('geography.json').then(r=>{if(!r.ok)throw Error('Geography data unavailable');return r.json()}),fetch('admin.json').then(r=>{if(!r.ok)throw Error('Regional data unavailable');return r.json()}),fetch('statistics.json').then(r=>{if(!r.ok)throw Error('Statistics unavailable');return r.json()}),fetch('country-outlines.json').then(r=>{if(!r.ok)throw Error('Country outline data unavailable');return r.json()})]);adminPacks=a;countryStatistics=stats.countries;countries=c.sort((a,b)=>a.name.localeCompare(b.name));byCode=Object.fromEntries(c.map(c=>[c.code,c]));byID=Object.fromEntries(c.map(c=>[String(+c.id),c]));if(!regionNames().includes(region))region='Middle East';
 // Multiple/disputed capitals are learned in cards rather than ambiguous quizzes.
 // Capital exceptions use five core skills; no progress is granted automatically.
 $('#regionSelect').innerHTML=studyScopeOptions();$('#regionSelect').value=region;$('#regionSelect').onchange=()=>{if(recallState?.race){const {previousRegion}=recallState.race;region=$('#regionSelect').value;clearMapRaceLink();prepareMapRace(previousRegion,null);return}if(recallState)saveRecallBoard();region=$('#regionSelect').value;progress.region=region;selected=null;selectedFeature=null;persist();if(page==='recall'){startRecall();return}if(page==='play')renderSetup();else renderLearn();paintMap();focusRegion()};
 buildRecallIndex();initializeCountryOutlines(outlines);setupMap(w);initializeGeography(g);initializeAtlasTools();initializeFlashcards();initializeAppearance();initializePronunciation();initializeMapControls();refreshContinentPicker();renderLearn();updateStats();
 $$('[data-page]').forEach(b=>b.onclick=e=>{e.preventDefault();$('#mobileMore').open=false;setPage(b.dataset.page);
  if(b.closest('.mobile-nav')&&page===(b.dataset.page==='study'?'play':b.dataset.page)){
   const destination=['flashcards','review','passport','naming','stack'].includes(page)?$('#'+page+'Page'):$('#workspace');
   destination.scrollIntoView({block:'start'});
  }});$('.brand').onclick=e=>{e.preventDefault();setPage('learn')};$('.wordmark').onclick=e=>{e.preventDefault();setPage('learn')};$('#helpBtn').onclick=openInfo;$('#sourcesBtn').onclick=openInfo;$('.dialog-close').onclick=()=>$('#infoDialog').close();$('#infoDialog').onclick=e=>{if(e.target===$('#infoDialog')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close()}};
 $('#countryContextBack').onclick=focusRegion;$('#labelsBtn').onclick=()=>{showLabels=!showLabels;setLabels()};$('#zoomIn').onclick=()=>svg.call(zoom.scaleBy,1.6);$('#zoomOut').onclick=()=>svg.call(zoom.scaleBy,.625);$('#resetMap').onclick=()=>{if(adminState){focusRegion();return}if(selectedFeature){focusFeature(geoFeatures.find(f=>f.id===selectedFeature));return}if(recallState){focusRegion();return}if(currentQuestion&&!quizAnswered)focusRegion();else selected?focusCountry(selected):focusRegion()};
 document.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA','BUTTON'].includes(e.target.tagName)||$('#infoDialog').open)return;if(!session||session.finished)return;if(e.key==='Enter'&&quizAnswered){e.preventDefault();$('#nextQuestion')?.click()}if(!quizAnswered&&/^[1-4]$/.test(e.key)&&session.questionFormat==='choice'){const a=session.answerOptions[+e.key-1];if(a)answer(a.value)}if(e.key.toLowerCase()==='h'&&!quizAnswered)showHint()});
 $('#atlasAccount').onclick=()=>$('#accountDialog').showModal();
 $('#accountDialog [data-close-account]').onclick=()=>$('#accountDialog').close();
 import('./progress-sync.js').then(sync=>{progressSync=sync;sync.connectProgressSync()}).catch(()=>{
  $('#accountSyncStatus').textContent='Account sync is unavailable. Guest progress is still saved on this browser.';
 });
 const openLinkedActivity=()=>{if(location.hash==='#stack')setPage('stack');else openLinkedMapRace()};
 window.addEventListener('hashchange',openLinkedActivity);openLinkedActivity();
 if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./service-worker.js').catch(()=>{});
}catch(err){console.error(err);$('#mapLoading').textContent='The atlas couldn’t load. Please refresh to try again.';$('#sidePanel').innerHTML='<div class="panel-content"><h2>A small detour.</h2><p>The country data could not be loaded. Refresh the page to try again.</p><button class="primary" onclick="location.reload()">Try again ↻</button></div>'}}
init();
