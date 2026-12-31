'use strict';

const STACK_WIDTH=480, STACK_HEIGHT=560, STACK_BASE=514, STACK_GOAL=205, STACK_CHANCES=4;
const STACK_COLORS=['#7fbd9c','#eab56e','#8eb5e0','#efa69b','#c1a5d7','#b5c77e'];
const STACK_STEP=1000/60;
let atlasStack;

function stackPlaces(scope,packCode,topic){
 const admin=adminPacks.find(pack=>pack.code===packCode);
 if(admin)return admin.units.filter(unit=>topic!=='capitals'||unit.quizCapital).map(unit=>({
  id:unit.id,name:unit.name,capital:unit.capital,center:unit.point,geometry:unit.geometry
 }));
 const geometry=new Map(features.filter(feature=>feature.c).map(feature=>[feature.c.code,feature.geometry]));
 return countries.filter(country=>countryInScope(country,scope)&&geometry.has(country.code)
  &&(topic!=='capitals'||!CAPITAL_EXCLUDE.has(country.code))).map(country=>({
  id:country.code,name:flashCountryName(country),capital:country.capital[0],
  center:[country.latlng[1],country.latlng[0]],geometry:geometry.get(country.code)
 }));
}

function stackOutline(place){
 const rings=(place.geometry.type==='Polygon'?[place.geometry.coordinates]:place.geometry.coordinates).map(polygon=>polygon[0]);
 const project=d3.geoAzimuthalEqualArea().rotate(place.center.map(value=>-value)).scale(1).translate([0,0]);
 const polygons=rings.map(ring=>ring.slice(0,-1).map(project).filter(point=>point.every(Number.isFinite)));
 polygons.sort((a,b)=>Math.abs(d3.polygonArea(b))-Math.abs(d3.polygonArea(a)));
 const polygon=polygons[0];
 const [x0,x1]=d3.extent(polygon,point=>point[0]),[y0,y1]=d3.extent(polygon,point=>point[1]);
 const size=118/Math.max(x1-x0,y1-y0);
 const points=polygon.map(([x,y])=>({x:(x-x0)*size,y:(y-y0)*size}));
 // Drop near-collinear vertices while preserving points along the outline.
 const simplified=points.filter((point,index)=>{
  const prev=points[(index+points.length-1)%points.length],next=points[(index+1)%points.length];
  const area=Math.abs((point.x-prev.x)*(next.y-prev.y)-(point.y-prev.y)*(next.x-prev.x));
  return area/Math.max(1,Math.hypot(next.x-prev.x,next.y-prev.y))>.28;
 });
 const usable=simplified.length>=3?simplified:points;
 const stride=Math.max(1,Math.ceil(usable.length/56));
 return usable.filter((_,index)=>index%stride===0);
}

function openAtlasStack(){
 if(page==='stack')return;
 if((session&&!session.finished||adminState?.quiz&&!adminState.quiz.finished)
    &&!confirm('Leave this round and open Atlas Stack? Your answers are saved.'))return;
 const pack=adminState?.pack.code;
 if(adminState)exitAdmin();
 if(recallState){saveRecallBoard();recallState=null}
 stopAtlasAudio();session=null;currentQuestion=null;
 page='stack';
 document.body.classList.add('stack-open');
 for(const id of ['workspace','flashcardsPage','namingPage','reviewPage','passportPage'])$('#'+id).hidden=true;
 $('#stackPage').hidden=false;
 $$('[data-page]').forEach(button=>button.classList.toggle('active',button.dataset.page==='stack'));
 if(!atlasStack)initializeAtlasStack(pack);
 if(atlasStack)startStackAnimation(atlasStack);
}

function leaveAtlasStack(){
 $('#stackPage').hidden=true;
 document.body.classList.remove('stack-open');
 if(location.hash==='#stack')history.replaceState(history.state,'',location.pathname+location.search);
 if(!atlasStack)return;
 cancelAnimationFrame(atlasStack.frame);
 atlasStack.frame=null;
 atlasStack.previousTime=null;
}

function initializeAtlasStack(pack){
 const page=$('#stackPage');
 page.innerHTML=`<header class="stack-heading"><div><h1>Atlas Stack</h1><p>Earn geography pieces. Build a steady tower to the beacon.</p></div><button type="button" class="secondary" id="stackRestart" hidden>New tower</button></header>
 <div class="stack-layout"><div class="stack-board">
  <div class="stack-stats"><span>Height <strong id="stackHeight">0 / ${STACK_GOAL}</strong></span><span>Pieces <strong id="stackPieces">0</strong></span><span>Chances <strong id="stackChances">${STACK_CHANCES}</strong></span></div>
  <canvas id="stackCanvas" width="480" height="560" role="img" aria-label="Atlas Stack tower and landing platform"></canvas>
 </div><section class="stack-panel" aria-label="Atlas Stack controls">
  <form id="stackSetup">
   <h2>Choose your pack</h2>
   <label for="stackPack">Geography</label><select id="stackPack"><option value="countries">Countries</option><optgroup label="States, provinces and divisions">${adminPacks.map(pack=>`<option value="${esc(pack.code)}">${esc(pack.name)} · ${pack.units.length} divisions</option>`).join('')}</optgroup></select>
   <div id="stackScopeRow"><label for="stackScope">Country region</label><select id="stackScope">${studyScopeOptions()}</select></div>
   <label for="stackTopic">Questions</label><select id="stackTopic"><option value="outlines">Identify outlines</option><option value="capitals">Match capitals</option></select>
   <button type="submit" class="primary">Start stacking</button>
  </form>
  <div id="stackTurn" hidden></div><p id="stackStatus" role="status" aria-live="polite"></p>
 </section></div>`;
 const canvas=$('#stackCanvas');
 const engine=Matter.Engine.create({enableSleeping:true,positionIterations:8});
 Matter.Common.setDecomp(window.decomp);
 const base=Matter.Bodies.rectangle(240,STACK_BASE+12,208,24,{isStatic:true,friction:1,label:'platform'});
 Matter.Composite.add(engine.world,base);
 const state={engine,base,canvas,context:canvas.getContext('2d'),phase:'setup',bodies:[],chance:STACK_CHANCES,frame:null,camera:0,score:0};
 atlasStack=state;
 $('#stackScope').value=region;
 $('#stackPack').onchange=()=>{$('#stackScopeRow').hidden=$('#stackPack').value!=='countries'};
 if(pack){$('#stackPack').value=pack;$('#stackPack').onchange()}
 $('#stackSetup').onsubmit=event=>{
  event.preventDefault();
  const scope=$('#stackScope').value,pack=$('#stackPack').value,topic=$('#stackTopic').value;
  const places=stackPlaces(scope,pack,topic);
  if(places.length<2){$('#stackStatus').textContent='Choose a pack with at least two places for these questions.';return}
  beginStack(state,places,topic,pack==='countries'?scope:adminPacks.find(item=>item.code===pack).name);
 };
 $('#stackRestart').onclick=()=>resetStack(state);
 const aim=event=>{
  const rect=canvas.getBoundingClientRect();
  moveStackGhost(state,(event.clientX-rect.left)*STACK_WIDTH/rect.width);
 };
 canvas.addEventListener('pointerdown',event=>{if(state.phase==='aim'){aim(event);canvas.setPointerCapture?.(event.pointerId)}});
 canvas.addEventListener('pointermove',event=>{if(state.phase==='aim'&&canvas.hasPointerCapture?.(event.pointerId))aim(event)});
}

function resetStack(state){
 for(const piece of state.bodies)Matter.Composite.remove(state.engine.world,piece.body);
 state.bodies=[];state.chance=STACK_CHANCES;state.phase='setup';state.camera=0;state.height=null;state.score=0;state.active=null;
 $('#stackSetup').hidden=false;$('#stackTurn').hidden=true;$('#stackRestart').hidden=true;
 $('#stackStatus').textContent='';
 updateStackStats(state);
}

function beginStack(state,places,topic,label){
 resetStack(state);
 state.places=places;state.topic=topic;state.label=label;state.queue=[];
 $('#stackSetup').hidden=true;$('#stackTurn').hidden=false;$('#stackRestart').hidden=false;
 nextStackQuestion(state);
}

function nextStackQuestion(state){
 if(!state.queue.length)state.queue=shuffle(state.places);
 const answer=state.queue.pop();
 state.answer=answer;state.outline=stackOutline(answer);state.color=STACK_COLORS[state.score%STACK_COLORS.length];state.phase='quiz';
 const options=shuffle([answer,...shuffle(state.places.filter(place=>place.id!==answer.id)).slice(0,3)]);
 $('#stackTurn').innerHTML=`<p class="stack-pack-name">${esc(state.label)}</p><h2>${state.topic==='capitals'?esc('Where is '+answer.capital+' the capital or government seat?'):'Which place matches this outline?'}</h2><div class="stack-options">${options.map((place,index)=>`<button type="button" class="secondary" data-stack-option="${index}">${esc(place.name)}</button>`).join('')}</div>`;
 $('#stackStatus').textContent='';
 $$('[data-stack-option]').forEach(button=>button.onclick=()=>answerStackQuestion(state,options[+button.dataset.stackOption]));
}

function answerStackQuestion(state,choice){
 if(state.phase!=='quiz')return;
 if(choice.id!==state.answer.id){
  state.chance--;
  updateStackStats(state);
  if(state.chance<=0){finishStack(state,false,`The answer was ${state.answer.name}.`);return}
  state.phase='feedback';
  $('#stackTurn').innerHTML=`<h2>${esc(state.answer.name)}</h2><p>That was the correct answer. You have ${state.chance} ${state.chance===1?'chance':'chances'} left.</p><button class="primary" id="stackContinue">Next question</button>`;
  $('#stackContinue').onclick=()=>nextStackQuestion(state);
  $('#stackContinue').focus();
  return;
 }
 const center=Matter.Vertices.centre(state.outline);
 state.localOutline=state.outline.map(point=>({x:point.x-center.x,y:point.y-center.y}));
 state.phase='aim';state.x=240;state.degrees=0;
 $('#stackTurn').innerHTML=`<p class="stack-pack-name">${esc(state.label)}</p><h2>Place ${esc(choice.name)}</h2><p>Slide to aim, rotate the piece, then let it fall.</p>
 <label for="stackAim">Position</label><input id="stackAim" type="range" min="62" max="418" value="240">
 <label for="stackAngle">Rotation <output id="stackAngleValue">0°</output></label><div class="stack-turn-controls">
 <button type="button" class="secondary" id="stackLeft" aria-label="Rotate left 15 degrees">↶</button><input id="stackAngle" type="range" min="-180" max="180" step="5" value="0"><button type="button" class="secondary" id="stackRight" aria-label="Rotate right 15 degrees">↷</button></div>
 <button type="button" class="primary" id="stackDrop">Drop piece</button>`;
 $('#stackAim').oninput=event=>moveStackGhost(state,Number(event.target.value));
 $('#stackAngle').oninput=event=>rotateStackGhost(state,Number(event.target.value));
 $('#stackLeft').onclick=()=>rotateStackGhost(state,state.degrees-15);
 $('#stackRight').onclick=()=>rotateStackGhost(state,state.degrees+15);
 $('#stackDrop').onclick=()=>dropStackPiece(state);
 $('#stackStatus').textContent='Correct. Your piece is ready.';
 $('#stackAim').focus({preventScroll:true});
}

function moveStackGhost(state,x){
 state.x=Math.max(62,Math.min(418,Math.round(x)));
 $('#stackAim').value=state.x;
}

function rotateStackGhost(state,degrees){
 state.degrees=degrees>180?degrees-360:degrees< -180?degrees+360:degrees;
 $('#stackAngleValue').textContent=state.degrees+'°';
 $('#stackAngle').value=state.degrees;
}

function dropStackPiece(state){
 if(state.phase!=='aim')return;
 const angle=state.degrees*Math.PI/180;
 let body;
 try{
  body=Matter.Bodies.fromVertices(state.x,stackSpawnY(state),[state.localOutline.map(point=>({...point}))],
   {friction:.88,frictionStatic:1.1,restitution:.05,density:.002,sleepThreshold:60},true,.03,1,.02);
 }catch {
  const hull=Matter.Vertices.hull(state.localOutline);
  body=Matter.Bodies.fromVertices(state.x,stackSpawnY(state),[hull],{friction:.88,restitution:.05});
 }
 Matter.Body.setAngle(body,angle);
 Matter.Composite.add(state.engine.world,body);
 const piece={body,outline:state.localOutline,color:state.color,name:state.answer.name};
 state.bodies.push(piece);state.active=piece;state.phase='falling';state.elapsed=0;state.still=0;
 $('#stackTurn').innerHTML='<h2>Landing…</h2><p>Wait for the tower to settle.</p>';
 $('#stackStatus').textContent='';
}

function stackTop(state){
 return Math.min(STACK_BASE,...state.bodies.filter(piece=>piece!==state.active&&piece.body.position.y<STACK_BASE+40).map(piece=>piece.body.bounds.min.y));
}

function stackSpawnY(state){
 return Math.min(86,stackTop(state)-99);
}

function updateStackStats(state){
 const height=Math.max(0,Math.round(STACK_BASE-stackTop(state)));
 if(state.height!==height){state.height=height;$('#stackHeight').textContent=height+' / '+STACK_GOAL}
 $('#stackChances').textContent=state.chance;
 $('#stackPieces').textContent=state.bodies.filter(piece=>piece!==state.active).length;
}

function advanceStack(state){
 if(state.phase!=='falling')return;
 Matter.Engine.update(state.engine,STACK_STEP);
 state.elapsed+=STACK_STEP;
 let lost=false;
 state.bodies=state.bodies.filter(piece=>{
  if(piece.body.bounds.min.y<STACK_HEIGHT+34&&piece.body.position.x> -150&&piece.body.position.x<STACK_WIDTH+150)return true;
  Matter.Composite.remove(state.engine.world,piece.body);
  if(piece===state.active)lost=true;
  return false;
 });
 if(lost){
  state.chance--;updateStackStats(state);
  state.active=null;
  if(!state.chance){finishStack(state,false,'The piece missed the platform.');return}
  state.phase='cleanup';state.elapsed=0;
  $('#stackStatus').textContent='The piece missed the platform.';
  return;
 }
 if(state.elapsed>=12000){
  Matter.Composite.remove(state.engine.world,state.active.body);
  state.bodies=state.bodies.filter(piece=>piece!==state.active);
  state.active=null;state.chance--;
  updateStackStats(state);
  if(!state.chance){finishStack(state,false,'The tower couldn’t settle.');return}
  state.phase='cleanup';state.elapsed=0;
  $('#stackStatus').textContent='The tower couldn’t settle.';
  return;
 }
 const slow=state.bodies.every(({body})=>body.isSleeping||body.speed<.16&&Math.abs(body.angularSpeed)<.012);
 state.still=slow?state.still+1:0;
 if(state.still>=32||state.elapsed>=9500&&state.active.body.speed<.28){
  state.score++;state.active=null;
  updateStackStats(state);
  if(state.height>=STACK_GOAL&&state.bodies.length>=4){finishStack(state,true);return}
  nextStackQuestion(state);
 }
}

function finishStack(state,won,message=''){
 state.phase='finished';
 $('#stackStatus').textContent='';
 const result=won?'Beacon reached!':'Tower run complete';
 $('#stackTurn').innerHTML=`<h2>${result}</h2>${message?`<p>${esc(message)}</p>`:''}<p>Final height ${state.height||0} · ${state.bodies.length} pieces on the tower.</p><button class="primary" id="stackAgain">Play again</button>`;
 $('#stackAgain').onclick=()=>beginStack(state,state.places,state.topic,state.label);
 $('#stackAgain').focus();
}

function drawStackPiece(context,outline,x,y,angle,color,ghost=false){
 context.save();context.translate(x,y);context.rotate(angle);
 context.beginPath();
 outline.forEach((point,index)=>index?context.lineTo(point.x,point.y):context.moveTo(point.x,point.y));
 context.closePath();context.fillStyle=color;context.globalAlpha=ghost ? .56 : 1;context.fill();
 context.lineJoin='round';context.lineWidth=ghost?2:1.2;context.strokeStyle='#0c372d';if(ghost)context.setLineDash([5,4]);context.stroke();context.restore();
}

function drawAtlasStack(state){
 const c=state.context;
 const targetCamera=Math.max(0,78-stackSpawnY(state));
 state.camera+= (targetCamera-state.camera)*.13;
 c.clearRect(0,0,STACK_WIDTH,STACK_HEIGHT);
 c.save();c.translate(0,state.camera);
 c.strokeStyle='#d0e5d430';c.lineWidth=1;
 for(let x=0;x<STACK_WIDTH;x+=30){c.beginPath();c.moveTo(x,-state.camera);c.lineTo(x,STACK_HEIGHT);c.stroke()}
 for(let y=-Math.ceil(state.camera/30)*30;y<STACK_HEIGHT;y+=30){c.beginPath();c.moveTo(0,y);c.lineTo(STACK_WIDTH,y);c.stroke()}
 c.setLineDash([7,7]);c.strokeStyle='#efc476';c.beginPath();c.moveTo(0,STACK_BASE-STACK_GOAL);c.lineTo(STACK_WIDTH,STACK_BASE-STACK_GOAL);c.stroke();c.setLineDash([]);
 c.font='600 14px system-ui';c.fillStyle='#ffdb9a';c.fillText('BEACON',14,STACK_BASE-STACK_GOAL-12);
 c.fillStyle='#d5b080';c.fillRect(136,STACK_BASE,208,24);
 c.fillStyle='#71573a';c.fillRect(136,STACK_BASE+7,208,17);
 for(const piece of state.bodies)drawStackPiece(c,piece.outline,piece.body.position.x,piece.body.position.y,piece.body.angle,piece.color);
 if(state.phase==='aim'){
  c.strokeStyle='#d7e7d77a';c.setLineDash([4,5]);c.beginPath();c.moveTo(state.x,stackSpawnY(state));c.lineTo(state.x,STACK_BASE);c.stroke();c.setLineDash([]);
  drawStackPiece(c,state.localOutline,state.x,stackSpawnY(state),state.degrees*Math.PI/180,state.color,true);
 }
 c.restore();
 if(state.phase==='quiz'&&state.topic==='outlines'){
  const center=Matter.Vertices.centre(state.outline);
  c.fillStyle='#122d28';c.beginPath();c.roundRect(158,13,164,113,12);c.fill();
  c.save();c.translate(240,69);c.scale(.76,.76);drawStackPiece(c,state.outline,-center.x,-center.y,0,state.color);c.restore();
 }
}

function startStackAnimation(state){
 if(state.frame!==null)return;
 function frame(time){
  if(page!=='stack'){state.frame=null;return}
  if(state.previousTime===null||state.previousTime===undefined)state.previousTime=time;
  const gap=Math.min(50,time-state.previousTime);
  state.previousTime=time;
  state.accumulator=(state.accumulator||0)+gap;
  while(state.accumulator>=STACK_STEP){
   if(state.phase==='cleanup'){
    Matter.Engine.update(state.engine,STACK_STEP);
    state.elapsed+=STACK_STEP;
    if(state.elapsed>=700){const notice=$('#stackStatus').textContent;nextStackQuestion(state);$('#stackStatus').textContent=notice}
   }else advanceStack(state);
   state.accumulator-=STACK_STEP;
  }
  drawAtlasStack(state);
  state.frame=requestAnimationFrame(frame);
 }
 state.frame=requestAnimationFrame(frame);
}
