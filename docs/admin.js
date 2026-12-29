'use strict';
let adminPacks=[],adminState=null,adminRoot=null,adminLayer=null,adminProjection=null,adminPath=null;
const normalizeUnitName=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,'and').replace(/[^\p{L}\p{N}]/gu,'');
const adminUnit=id=>adminState?.pack.units.find(u=>u.id===id);
function saveAdminProgress(){progress.adminCountry=adminState?.pack.code||progress.adminCountry;persist();updateStats()}
function setAtlasDetail(level){
 if(level===0){exitAdmin();return}
 if(session&&!session.finished){setPage('learn');if(session&&!session.finished){$('#detailRange').value=0;return}}
 if(recallState){saveRecallBoard();recallState=null}
 if(adminState){adminState.detail=level;progress.atlasDetail=level;$('#detailRange').value=level;updateDetailCaption();renderAdminMap();saveAdminProgress();return}
 activateAdmin($('#adminCountry').value||'USA',level);
}
function updateDetailCaption(){const n=adminState?.detail||0;$('#detailValue').textContent=['Countries','States & provinces','Regional capitals'][n];$('#detailRange').value=n;$('#adminCountryWrap').hidden=n===0;$('#regionSelect').disabled=n>0;$('#regionSelect').closest('label').hidden=n>0;$('#detailHint').textContent=n?'Explore, quiz or freely recall divisions and capitals in this pack.':'Move right to study states, provinces, territories and prefectures.'}
function activateAdmin(code,detail=1){stopAtlasAudio();$('#namingPage').hidden=true;$('#flashcardsPage').hidden=true;const pack=adminPacks.find(p=>p.code===code);if(!pack)return;if(session&&!session.finished){setPage('learn');if(session&&!session.finished)return}session=null;currentQuestion=null;if(recallState){saveRecallBoard();recallState=null}selected=null;selectedFeature=null;
 currentCloseup=null;$('#countryContextBack').hidden=true;adminState={pack,detail,selected:null,quiz:null,recall:null};page='learn';showLabels=true;progress.adminCountry=code;progress.atlasDetail=detail;$('#adminCountry').value=code;$('#workspace').hidden=false;$('#passportPage').hidden=true;$('#reviewPage').hidden=true;$$('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page==='learn'));updateDetailCaption();
 if(!adminRoot){adminRoot=svg.append('g').attr('clip-path','url(#mapClip)');adminLayer=adminRoot.append('g')}
 mapLayer.style('display','none');adminRoot.style('display','');const fc={type:'FeatureCollection',features:pack.units.map(u=>({type:'Feature',geometry:u.geometry,properties:{id:u.id}}))};adminProjection=code==='USA'?d3.geoAlbersUsa():d3.geoMercator();adminProjection.fitExtent([[55,35],[945,545]],fc);adminPath=d3.geoPath(adminProjection);applyTransform(d3.zoomIdentity);
 $('#sectionTitle').textContent=pack.name+' · Inside the borders';$('#sectionSubtitle').textContent=pack.units.length+' divisions. Meet their names, shapes and government seats.';$('#mapTitle').textContent=pack.name.toUpperCase()+' · FIRST-LEVEL DIVISIONS';$('#legendText').textContent='States / provinces / equivalents';$('#layersBtn').disabled=true;$('#layersBtn').title='Physical geography layers are available at country level';$('#layerMenu').hidden=true;$('#labelsBtn').disabled=false;$('#labelsBtn').textContent='Names on';renderAdminMap();renderAdminHome();renderAdminList();saveAdminProgress();
}
function exitAdmin(save=true){if(!adminState){$('#detailRange').value=0;updateDetailCaption();return}if(save)saveAdminProgress();adminState=null;adminRoot?.style('display','none');mapLayer.style('display','');progress.atlasDetail=0;page='learn';showLabels=true;updateDetailCaption();$('#regionSelect').disabled=false;renderLearn();setLabels();paintMap();focusRegion();if(save)persist();$$('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page==='learn'))}
function handleAdminPage(p,spaced=false){if(!adminState||!['learn','play','recall'].includes(p))return false;
 $('#workspace').classList.remove('quiz-answers-first');
 if(p==='learn'){adminState.quiz=null;adminState.recall=null;page='learn';renderAdminHome();renderAdminList();showLabels=true;renderAdminMap()}
 if(p==='play'){adminState.recall=null;adminState.quiz=null;page='play';renderAdminSetup(spaced);renderAdminList();showLabels=true;renderAdminMap()}
 if(p==='recall'){adminState.quiz=null;page='recall';startAdminRecall()}
 $$('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===(spaced&&p==='play'?'study':p)));$('#workspace').hidden=false;$('#passportPage').hidden=true;$('#reviewPage').hidden=true;$('#regionSelect').disabled=true;return true;
}
function renderAdminZoom(){if(!adminState||!adminLayer)return;adminLayer.attr('transform',currentTransform);adminLayer.selectAll('.admin-name,.admin-capital').style('font-size',14*mapLabelScale/currentTransform.k+'px').style('stroke-width',2*mapLabelScale/currentTransform.k+'px');adminLayer.selectAll('.admin-dot').attr('r',3.5/Math.sqrt(currentTransform.k)).style('stroke-width',1/currentTransform.k+'px')}
function adminPoint(u,capital=false){const p=capital&&u.capitalPoint?adminProjection(u.capitalPoint):adminProjection(u.point);if(p&&p.every(Number.isFinite))return p;const c=adminPath.centroid({type:'Feature',geometry:u.geometry});return c.every(Number.isFinite)?c:[500,290]}
function renderAdminMap(){if(!adminState||!adminLayer)return;refreshContinentPicker();const s=adminState,q=s.quiz?.questions[s.quiz.index],activeQuiz=!!(s.quiz&&!s.quiz.finished),r=s.recall,k=currentTransform.k;
 function cls(u){let c='admin-land';if(s.selected===u.id&&!activeQuiz&&!r)c+=' selected';if(activeQuiz){if((q.type==='capital'||s.quiz.questionFormat!=='map')&&!q.answered&&q.u.id===u.id)c+=' target';if(q.answered&&q.u.id===u.id)c+=' correct';if(q.answered&&q.given===u.id&&q.given!==q.u.id)c+=' wrong'}if(r){if(r.found.includes(u.id))c+=r.helped.includes(u.id)?' assisted':' correct';if(r.target===u.id)c+=' target'}return c}
 adminLayer.selectAll('path.admin-land').data(s.pack.units,u=>u.id).join('path').attr('data-admin-id',u=>u.id).attr('class',cls).attr('d',u=>adminPath({type:'Feature',geometry:u.geometry})).on('click',(e,u)=>{e.stopPropagation();adminMapClick(u.id)}).on('pointermove',(e,u)=>{if(r||activeQuiz&&!q.answered){hideTooltip();return}const b=$('#mapCanvas').getBoundingClientRect(),t=$('#tooltip');t.textContent=u.name;t.style.display='block';t.style.left=Math.max(5,Math.min(e.clientX-b.left+12,b.width-170))+'px';t.style.top=Math.max(4,e.clientY-b.top-30)+'px'}).on('pointerleave',hideTooltip);
 const small=s.pack.units.filter(u=>{const b=adminPath.bounds({type:'Feature',geometry:u.geometry});return (b[1][0]-b[0][0])*(b[1][1]-b[0][1])<200||['USA-DC','CHN-HK','CHN-MO','AUS-ACT'].includes(u.id)});
 adminLayer.selectAll('circle.admin-dot').data(small,u=>u.id).join('circle').attr('class',u=>cls(u).replace('admin-land','admin-dot')).attr('data-admin-dot',u=>u.id).attr('cx',u=>adminPoint(u)[0]).attr('cy',u=>adminPoint(u)[1]).on('click',(e,u)=>{e.stopPropagation();adminMapClick(u.id)});
 let labels=showLabels?s.pack.units:[];if(activeQuiz)labels=q.answered?[q.u]:[];if(r)labels=s.pack.units.filter(u=>r.found.includes(u.id));
 const occupied=[];const candidates=labels.map(u=>({u,p:adminPoint(u,r?r.kind==='capital':s.detail===2),text:r?(r.kind==='capital'?u.capital:u.name):(s.detail===2?u.capital:u.name)})).filter(d=>{const w=d.text.length*7*mapLabelScale/k,h=9*mapLabelScale/k,box=[d.p[0]-w/2,d.p[1]-h,d.p[0]+w/2,d.p[1]+h];if(occupied.some(b=>box[0]<b[2]+4&&box[2]>b[0]-4&&box[1]<b[3]+3&&box[3]>b[1]-3))return false;occupied.push(box);return true});
 adminLayer.selectAll('text.admin-name').data(candidates,d=>d.u.id).join('text').attr('class','admin-name').attr('x',d=>d.p[0]).attr('y',d=>d.p[1]).attr('text-anchor','middle').text(d=>d.text);
 const caps=s.detail===2&&!activeQuiz&&!r?s.pack.units.filter(u=>u.capitalPoint):[];adminLayer.selectAll('circle.capital-dot').data(caps,u=>u.id).join('circle').attr('class','capital-dot').attr('cx',u=>adminPoint(u,true)[0]).attr('cy',u=>adminPoint(u,true)[1]).attr('r',2.5/k).on('click',(e,u)=>{e.stopPropagation();selectAdminUnit(u.id)});
 $('#labelsBtn').disabled=!!r||activeQuiz;$('#labelsBtn').textContent=showLabels&&!r&&!activeQuiz?'Names on':'Names off';renderAdminZoom();
}
function adminMapClick(id){if(adminState.recall){const r=adminState.recall;if(r.found.includes(id)){setAdminRecallFeedback(adminUnit(id).name+' is already filled.');return}r.target=id;renderAdminRecallPanel();renderAdminMap();return}const q=adminState.quiz;if(q&&!q.finished){if(!q.questions[q.index].answered&&q.questions[q.index].type==='map'&&q.questionFormat==='map')answerAdminQuiz(id);return}selectAdminUnit(id)}
function renderAdminHome(){const p=adminState.pack;$('#sidePanel').innerHTML=`<div class="panel-content"><span class="tag">▦ ${esc(p.name.toUpperCase())}</span><h2>A closer look<br>at the map.</h2><p>${esc(p.note)}</p><div class="pack-stats"><div><strong>${p.units.length}</strong><small>DIVISIONS</small></div><div><strong>${p.units.filter(u=>u.quizCapital).length}</strong><small>CAPITAL QUIZZES</small></div></div><button class="primary" id="adminQuiz">Names, locations & capitals <span>↗</span></button><button class="secondary" id="adminLearn" style="width:100%;margin-top:10px">Learn this pack</button><button class="secondary" id="adminRecall" style="width:100%;margin-top:10px">Free recall · blank regional map</button><p class="panel-foot">Click any outline or list entry to explore.</p></div>`;$('#adminQuiz').onclick=()=>handleAdminPage('play');$('#adminLearn').onclick=()=>handleAdminPage('play',true);$('#adminRecall').onclick=()=>handleAdminPage('recall')}
function selectAdminUnit(id){stopAtlasAudio();if(!adminState)return;const u=adminUnit(id);if(!u)return;adminState.selected=id;adminState.quiz=null;adminState.recall=null;showLabels=true;
 $('#sidePanel').innerHTML=`<div class="panel-content"><button class="back-link" id="backAdmin">← Back to ${esc(adminState.pack.name)}</button><span class="tag">${esc(u.type.toUpperCase())}</span><h2>${esc(u.name)} ${audioButton(u.name)}</h2><div class="fact-row"><small>CAPITAL / GOVERNMENT SEAT</small><strong>${esc(u.capital)} ${audioButton(u.capital)}</strong></div>${u.note?`<p class="country-note">${esc(u.note)}</p>`:''}<p>${esc(adminState.pack.note)}</p><div class="country-actions"><button class="primary" id="quizAdminUnit">Practice this division <span>↗</span></button></div><p class="panel-foot">${progress.adminSkills?.[u.id]?.map||0} correct location answers · ${progress.adminSkills?.[u.id]?.capital||0} correct capital answers</p><a class="text-btn" href="${esc(adminState.pack.source)}" target="_blank" rel="noopener">Pack reference ↗</a></div>`;
 autoplayPlace(u.name+'. Capital: '+u.capital);$('#backAdmin').onclick=renderAdminHome;$('#quizAdminUnit').onclick=()=>startAdminQuiz('mixed',[u],5);renderAdminMap();const p=adminPoint(u);applyTransform(d3.zoomIdentity.translate(500-2*p[0],290-2*p[1]).scale(2));
}
function renderAdminList(){const p=adminState.pack;$('#belowMap').innerHTML=`<div class="country-toolbar"><h3>${esc(p.name)} · ${p.units.length} divisions</h3><input type="search" class="search" id="adminListSearch" placeholder="Find a division or capital…" aria-label="Search divisions and capitals"></div><div class="admin-grid" id="adminGrid"></div><p class="region-note">${esc(p.note)} Natural Earth boundaries and representative label locations. Capital locations come from Natural Earth populated places with editorial updates. Tiny divisions have selectable dots.</p>`;$('#adminListSearch').oninput=renderAdminTiles;renderAdminTiles()}
function renderAdminTiles(){const n=normalizeUnitName($('#adminListSearch')?.value||'');$('#adminGrid').innerHTML=adminState.pack.units.filter(u=>normalizeUnitName(u.name+' '+u.capital+' '+u.aliases.join(' ')).includes(n)).map(u=>`<button class="admin-tile" data-admin-card="${u.id}"><b>${esc(u.name)}</b><small>${esc(u.capital)}</small></button>`).join('');$$('[data-admin-card]').forEach(b=>b.onclick=()=>{selectAdminUnit(b.dataset.adminCard);$('#workspace').scrollIntoView({behavior:'smooth',block:'start'})})}
function adminStudyItems(units,mode,spaced){
 return units.flatMap((unit,index)=>{
  const types=mode==='mixed'?(unit.quizCapital?['map','capital']:['map']):mode==='capital'&&!unit.quizCapital?[]:[mode];
  const chosen=!spaced&&mode==='mixed'?[types[index%types.length]]:types;
  return chosen.map(type=>({unit,type,studyKey:`admin:${unit.id}:${type}`}));
 });
}
function renderAdminSetup(spaced=false){
 const p=adminState.pack;
 const misses=Object.values(progress.adminMistakes||{}).filter(m=>m.pack===p.code);
 $('#sectionTitle').textContent=`${spaced?'Learn':'Quiz'} · ${p.name}`;
 $('#sectionSubtitle').textContent=spaced?'Study divisions and capitals on a spaced schedule.':'Practice divisional names, locations and capitals.';
 $('#sidePanel').innerHTML=`<div class="panel-content practice-setup">
 <label class="setup-label" for="adminMode">Topic</label><select class="setup-select" id="adminMode"><option value="mixed">Mixed</option><option value="map">Divisions and locations</option><option value="capital">Capitals and seats</option></select>
 <label class="setup-label" for="adminRoundLength">Round length</label><select class="setup-select" id="adminRoundLength"><option>5</option><option selected>10</option><option>20</option><option value="all">All</option></select>
 <label class="setup-label" for="adminFormat">Answer format</label><select class="setup-select" id="adminFormat"></select>
 <p id="adminCoverage"></p><button class="primary" id="adminBegin">${spaced?'Start Learn session':'Start quiz'}</button>
 <button class="secondary" id="adminSwitchStudy">${spaced?'Build a quiz':'Learn this pack'}</button>
 <button class="secondary" id="adminRecallSetup">Free recall</button>${misses.length?`<button class="secondary" id="adminMissed">Practice missed questions · ${misses.length}</button>`:''}</div>`;
 const topic=$('#adminMode'),format=$('#adminFormat'),length=$('#adminRoundLength');
 topic.onchange=()=>{
  const previous=format.value;
  format.innerHTML=answerFormatOptions(spaced,topic.value!=='capital');
  if([...format.options].some(option=>option.value===previous))format.value=previous;
  const items=adminStudyItems(p.units,topic.value,spaced),count=spaced?sortedStudyItems(items).length:items.length;
  length.options[3].textContent='All · '+count;
  $('#adminCoverage').textContent=spaced?`${count} due or new · ${items.length-count} scheduled for later`:`${count} eligible divisions`;
  $('#adminBegin').disabled=!count;
 };
 topic.onchange();
 $('#adminBegin').onclick=()=>startAdminQuiz(topic.value,p.units,length.value,{spaced,format:format.value});
 $('#adminRecallSetup').onclick=()=>handleAdminPage('recall');
 $('#adminSwitchStudy').onclick=()=>handleAdminPage('play',!spaced);
 if($('#adminMissed'))$('#adminMissed').onclick=()=>startAdminQuiz('review',misses,Math.min(10,misses.length));
}
function makeAdminQuestion(u,type,units){
 if(type==='capital'&&!u.quizCapital)type='map';
 const correct=type==='map'?u.id:u.capital;
 const options=[{value:correct,label:type==='map'?u.name:correct}];
 const wrong=shuffle(units.filter(x=>x.id!==u.id&&x.capital!==correct));
 const labels=new Set([options[0].label]);
 for(const x of wrong){
  const label=type==='map'?x.name:x.capital;
  if(!label||labels.has(label))continue;
  labels.add(label);options.push({value:type==='map'?x.id:x.capital,label});
  if(options.length===4)break;
 }
 const shuffled=shuffle(options);
 return {u,type,correct,options:shuffled,choices:type==='capital'?shuffled.map(x=>x.value):[],answered:false,given:null};
}
function startAdminQuiz(mode,eligible,n,options={}){
 const p=adminState.pack,spaced=Boolean(options.spaced);
 const all=mode==='review'
  ?eligible.map(m=>({unit:p.units.find(u=>u.id===m.id),type:m.type}))
  :adminStudyItems(shuffle(eligible),mode,spaced);
 const items=spaced?sortedStudyItems(all):all;
 const questions=items.slice(0,n==='all'?items.length:Number(n)).map(item=>({
  ...makeAdminQuestion(item.unit,item.type,p.units),studyKey:item.studyKey
 }));
 if(!questions.length)return;
 adminState.quiz={questions,index:0,correct:0,finished:false,xp:0,spaced,format:options.format||'map',retried:new Set()};
 adminState.recall=null;adminState.selected=null;page='play';showLabels=false;
 $('#sectionTitle').textContent=`${spaced?'Learn':'Quiz'} · ${p.name}`;
 $('#sectionSubtitle').textContent=spaced?'Missed answers return in this session and stay due for review.':'Find locations and recall regional capitals.';
 $('#belowMap').replaceChildren();applyTransform(d3.zoomIdentity);renderAdminQuestion();
 if(innerWidth<721)$('#workspace').scrollIntoView({behavior:'smooth',block:'start'});
}
function renderAdminQuestion(){
 const quiz=adminState.quiz;
 if(quiz.index>=quiz.questions.length){finishAdminQuiz();return}
 const q=quiz.questions[quiz.index];
 const format=chosenAnswerFormat(quiz,q);
 quiz.questionFormat=format;
 $('#workspace').classList.toggle('quiz-answers-first',q.type==='capital');
 const prompt=q.type==='capital'?'What is the capital or government seat of '+q.u.name+'?':format==='map'?'Where is '+q.u.name+'?':'Which division is highlighted on the map?';
 const input=format==='typed'?typedAnswerForm('adminTyped'):format==='map'
  ?`<details class="admin-answer-list"><summary>Use the division list</summary><div>${adminState.pack.units.map(u=>`<button class="secondary" data-admin-answer="${u.id}">${esc(u.name)}</button>`).join('')}</div></details>`
  :`<div class="answers">${q.options.map(({label},i)=>`<button class="answer" data-admin-option="${i}"><kbd>${i+1}</kbd>${esc(label)}</button>`).join('')}</div>`;
 $('#sidePanel').innerHTML=`<div class="panel-content"><div class="quiz-kicker"><span>Question ${quiz.index+1} of ${quiz.questions.length}</span><span>${quiz.xp} XP</span></div><div class="quiz-track"><span style="width:${quiz.index/quiz.questions.length*100}%"></span></div><h2 class="quiz-heading">${esc(prompt)}</h2>${format==='map'?'<p>Tap the outline or the location dot.</p>':''}${input}
 <button class="secondary" id="adminTeach">Show answer</button><div id="adminFeedback" aria-live="polite"></div><button class="back-link" id="adminEnd">End round</button></div>`;
 $$('[data-admin-answer]').forEach(b=>b.onclick=()=>answerAdminQuiz(b.dataset.adminAnswer));
 $$('[data-admin-option]').forEach(b=>b.onclick=()=>answerAdminQuiz(q.options[+b.dataset.adminOption].value));
 if(format==='typed')$('#adminTypedForm').onsubmit=e=>{
  e.preventDefault();const value=normalizeUnitName($('#adminTyped').value);
  const accepted=q.type==='map'?[q.u.name,...q.u.aliases]:[q.u.capital,...q.u.capital.split(' / '),...q.u.capitalAliases];
  if(value)answerAdminQuiz(accepted.some(name=>normalizeUnitName(name)===value)?q.correct:'');
 };
 $('#adminTeach').onclick=()=>answerAdminQuiz(null);
 $('#adminEnd').onclick=finishAdminQuiz;
 renderAdminMap();
}
function answerAdminQuiz(value){const quiz=adminState?.quiz;if(!quiz||quiz.finished)return;const q=quiz.questions[quiz.index];if(q.answered)return;q.answered=true;q.given=value;const correct=value===q.correct;quiz.correct+=+correct;quiz.xp+=correct?10:0;progress.xp+=correct?10:0;progress.answered++;progress.correct+=+correct;markDay();progress.adminSkills=progress.adminSkills||{};progress.adminSkills[q.u.id]=progress.adminSkills[q.u.id]||{};if(correct)progress.adminSkills[q.u.id][q.type]=(progress.adminSkills[q.u.id][q.type]||0)+1;progress.adminMistakes=progress.adminMistakes||{};const key=q.u.id+':'+q.type;if(correct)delete progress.adminMistakes[key];else progress.adminMistakes[key]={pack:adminState.pack.code,id:q.u.id,type:q.type};recordStudyResult(quiz,{...q,answered:false,given:null},correct);saveAdminProgress();if($('#adminTyped'))$('#adminTyped').disabled=true;$$('[data-admin-answer],[data-admin-option]').forEach(b=>b.disabled=true);$('#adminTeach').disabled=true;$('#adminFeedback').innerHTML=`<div class="feedback ${correct?'':'bad'}"><b>${correct?'A new connection. +10 XP':'Now you know.'}</b><p>${esc(q.u.name)} → ${esc(q.u.capital)}${q.u.note?'. '+esc(q.u.note):''}</p><button class="primary" id="adminNext">${quiz.index+1===quiz.questions.length?'See results':'Next question'} <span>→</span></button></div>`;$('#adminNext').onclick=()=>{quiz.index++;renderAdminQuestion()};renderAdminMap()}
function finishAdminQuiz(){const q=adminState?.quiz;if(!q)return;q.finished=true;showLabels=true;const answered=q.questions.filter(x=>x.answered).length;$('#sidePanel').innerHTML=`<div class="panel-content"><span class="tag">A CLOSER WORLD · ROUND COMPLETE</span><h2>Another layer,<br>unlocked.</h2><div class="result-score">${q.correct}<small> / ${answered}</small></div><p>${q.xp} XP earned. Missed questions are saved for this country’s practice deck.</p><button class="primary" id="adminAgain">Another round <span>↗</span></button><button class="secondary" id="adminExploreAgain" style="width:100%;margin-top:10px">Explore divisions & capitals</button></div>`;$('#adminAgain').onclick=()=>handleAdminPage('play',q.spaced);$('#adminExploreAgain').onclick=()=>handleAdminPage('learn');renderAdminMap()}
function startAdminRecall(kind='name'){adminState.quiz=null;const key=adminState.pack.code+':'+kind;progress.adminRecall=progress.adminRecall||{};const saved=progress.adminRecall[key]||{found:[],helped:[]};adminState.recall={kind,key,found:[...saved.found],helped:[...saved.helped],target:null};showLabels=false;page='recall';$('#sectionTitle').textContent=adminState.pack.name+' · Free recall';$('#sectionSubtitle').textContent='Fill this blank map with division names or their capitals.';$('#belowMap').innerHTML='<div class="inline-note">Name divisions in any order, or click a blank outline first. Switch to capital recall to type each government seat. Shared capitals need an outline selected first. Boards save independently for names and capitals.</div>';applyTransform(d3.zoomIdentity);renderAdminRecallPanel();renderAdminMap()}
function classifyAdminRecall(text){const r=adminState.recall,n=normalizeUnitName(text);if(!n)return {kind:'empty'};const units=adminState.pack.units;let exact=units.filter(u=>(r.kind==='name'?[u.name,...u.aliases]:[u.capital,...u.capitalAliases,...u.capital.split(' / ')]).some(s=>normalizeUnitName(s)===n));if(r.target){const target=exact.find(u=>u.id===r.target);if(target)exact=[target];else if(exact.length)return {kind:'wrong',text:'That answer does not match the selected gold outline.'}}if(exact.length>1)return {kind:'ambiguous',text:'This name matches more than one division. Click the outline you mean first.'};if(exact.length===1){const u=exact[0];return r.found.includes(u.id)?{kind:'duplicate',text:u.name+' is already filled.'}:{kind:'valid',u,text:'✓ '+(r.kind==='name'?u.name:u.capital)+' recognized. Press Enter to place it.'}}return {kind:'unknown',text:'Keep typing, or press Enter to check your answer.'}}
function saveAdminRecall(){const r=adminState.recall;progress.adminRecall[r.key]={found:r.found,helped:r.helped};saveAdminProgress()}
function setAdminRecallFeedback(text,good=false){if($('#adminRecallFeedback')){$('#adminRecallFeedback').textContent=text;$('#adminRecallFeedback').className='recall-feedback '+(good?'good':'')}}
function renderAdminRecallPanel(){const r=adminState.recall,p=adminState.pack,done=r.found.length===p.units.length;$('#sidePanel').innerHTML=`<div class="panel-content"><span class="tag">FREE RECALL · A CLOSER WORLD</span><h2>${done?'A whole new<br>layer of knowledge.':'What can you<br>remember?'}</h2><div class="recall-counter"><strong>${r.found.length}</strong><span>/ ${p.units.length} placed</span></div><label class="setup-label" for="adminRecallKind">WHAT TO RECALL</label><select id="adminRecallKind" class="setup-select"><option value="name">Division names</option><option value="capital">Capitals / government seats</option></select>${r.target?'<div class="recall-target-note">Name the gold outline'+(r.kind==='capital'?'’s capital.':'.')+'<button id="adminClearTarget">Name any division instead</button></div>':''}<form id="adminRecallForm" autocomplete="off"><label class="setup-label" for="adminRecallInput">${r.kind==='name'?'DIVISION NAME':'CAPITAL NAME'}</label><div class="recall-input-row"><input id="adminRecallInput" class="recall-input" spellcheck="false" placeholder="Type your answer…" ${done?'disabled':''}><button class="primary" ${done?'disabled':''}>Add ↵</button></div></form><div id="adminRecallFeedback" class="recall-feedback" role="status" aria-live="polite">${done?'Your board is complete and saved.':'Accents, local names and common alternatives are accepted.'}</div><button class="secondary" id="adminRecallReveal" ${done?'disabled':''}>Reveal one · mark as helped</button><div class="recall-found">${r.found.map(id=>`<span class="found-admin ${r.helped.includes(id)?'assisted':''}">${esc(adminUnit(id).name)}${r.kind==='capital'?' → '+esc(adminUnit(id).capital):''}</span>`).join('')}</div><button class="primary" id="adminRecallReset">New blank map <span>↺</span></button><p class="panel-foot">${r.found.length-r.helped.length} recalled · ${r.helped.length} revealed · board saved</p></div>`;$('#adminRecallKind').value=r.kind;$('#adminRecallKind').onchange=()=>startAdminRecall($('#adminRecallKind').value);$('#adminRecallInput').oninput=()=>{const c=classifyAdminRecall($('#adminRecallInput').value);setAdminRecallFeedback(c.text||'Keep typing…',c.kind==='valid')};$('#adminRecallForm').onsubmit=e=>{e.preventDefault();const c=classifyAdminRecall($('#adminRecallInput').value);if(c.kind==='valid')acceptAdminRecall(c.u.id);else setAdminRecallFeedback(c.kind==='unknown'?'Not recognized. Check the spelling and try again.':c.text||'Type an answer first.')};$('#adminRecallReveal').onclick=()=>{const id=r.target||sample(p.units.filter(u=>!r.found.includes(u.id)))?.id;if(id)acceptAdminRecall(id,true)};$('#adminRecallReset').onclick=()=>{progress.adminRecall[r.key]={found:[],helped:[]};startAdminRecall(r.kind)};if($('#adminClearTarget'))$('#adminClearTarget').onclick=()=>{r.target=null;renderAdminRecallPanel();renderAdminMap()};if(!done)$('#adminRecallInput').focus({preventScroll:true})}
function acceptAdminRecall(id,helped=false){const r=adminState.recall;if(r.found.includes(id))return;r.found.push(id);if(helped)r.helped.push(id);else{progress.xp+=3;markDay()}r.target=null;saveAdminRecall();renderAdminRecallPanel();renderAdminMap();setAdminRecallFeedback((helped?'Shown with help: ':'✓ Added: ')+adminUnit(id).name+' → '+adminUnit(id).capital,!helped)}
