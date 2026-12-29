'use strict';

let mapLabelScale=1;

function initializeMapControls(){
 const panel=$('.map-panel'),fullscreen=$('#mapFullscreen'),dialog=$('#mapFullscreenDialog');
 const anchor=document.createComment('Map panel');
 panel.before(anchor);
 const textSize=$('#mapTextSize');
 try {
  const saved=localStorage.getItem('atlas-map-label-size');
  if(['1','1.25','1.55','1.85'].includes(saved))textSize.value=saved;
 } catch {}
 function resizeLabels(){
  const bounds=$('#worldMap').getBoundingClientRect();
  if(!bounds.width||!bounds.height)return;
  const screenScale=Math.min(bounds.width/1000,bounds.height/580);
  const value=Number(textSize.value)*Math.max(1,.80/screenScale);
  if(value===mapLabelScale)return;
  mapLabelScale=value;
  paintMap();
 }
 textSize.onchange=()=>{
  try {localStorage.setItem('atlas-map-label-size',textSize.value)} catch {}
  resizeLabels();
 };
 if('ResizeObserver' in window)new ResizeObserver(resizeLabels).observe($('#worldMap'));
 resizeLabels();

 function syncFullscreen(){
  const expanded=document.fullscreenElement===panel||dialog.open;
  fullscreen.textContent=expanded?'Exit full screen':'Full screen';
  fullscreen.setAttribute('aria-pressed',String(expanded));
 }
 fullscreen.onclick=async()=>{
  if(dialog.open){dialog.close();return}
  if(document.fullscreenElement===panel){await document.exitFullscreen();return}
  if(panel.requestFullscreen&&document.fullscreenEnabled){
   try{await panel.requestFullscreen();return}catch{}
  }
  dialog.append(panel);
  dialog.showModal();
  fullscreen.focus();
  syncFullscreen();
 };
 dialog.addEventListener('close',()=>{
  anchor.after(panel);syncFullscreen();fullscreen.focus();
 });
 document.addEventListener('fullscreenchange',syncFullscreen);
}

function bindFlashcardSwipe(card){
 let start;
 let cancelClick=false;
 const reset=()=>{
  start=undefined;
  card.style.removeProperty('--card-drag');
  card.classList.remove('dragging');
 };
 card.addEventListener('pointerdown',event=>{
  if(event.pointerType==='mouse'||!event.isPrimary)return;
  start={x:event.clientX,y:event.clientY};
  cancelClick=false;
 });
 card.addEventListener('pointermove',event=>{
  if(!start)return;
  const dx=event.clientX-start.x,dy=event.clientY-start.y;
  if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy))return;
  card.classList.add('dragging');
  card.style.setProperty('--card-drag',`${dx*.65}px`);
 });
 card.addEventListener('pointercancel',reset);
 card.addEventListener('pointerup',event=>{
  if(!start)return;
  const dx=event.clientX-start.x,dy=event.clientY-start.y;
  const didSwipe=Math.abs(dx)>=50&&Math.abs(dx)>Math.abs(dy)*1.3;
  reset();
  if(!didSwipe)return;
  cancelClick=true;
  rateFlashSwipe(dx>0?'known':'again');
 });
 card.addEventListener('click',event=>{
  if(!cancelClick)return;
  event.stopImmediatePropagation();
  cancelClick=false;
 },true);
}

function rateFlashSwipe(grade){
 const state=flashState,card=flashCurrent();
 if(!state||!card||state.finished)return;
 if(state.style==='type'&&grade==='known'&&!state.face.checked){
  if(!state.face.flipped){state.face.revealed=true;state.face.flipped=true;renderFlashStage();return}
  grade='again';
 }
 state.swipeRetries??=new Set();
 gradeFlashCard(grade,false);
 if(grade==='again'&&!state.swipeRetries.has(card.key)){
  state.swipeRetries.add(card.key);
  state.cards.splice(state.index+4,0,card);
 }
 moveFlashCard(1);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  $('#flashCard')?.animate([{opacity:.3,transform:`translateX(${grade==='known'?-26:26}px)`},{opacity:1,transform:'translateX(0)'}],{duration:180,easing:'ease-out'});
 }
}
