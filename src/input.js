// CTL and MOB: physical keyboard codes and per-pointer tracking
let lastShiftRelease=-Infinity;
let held=new Set(),fingers=new Map(),rDown=null,dragX=null,dirtySettings=false;
const keyHeld=k=>held.size&&opts.keys[k]?.split(' ').some(key=>held.has(key));
function down(k){
 if(keyHeld(k))return true;
 for(let o of fingers.values())if(o.key==k)return true;
 return false
}
function clearInput(){
 lastShiftRelease=-Infinity;held.clear();deferSource=null;
 for(let o of fingers.values()){o.el.classList.remove('pressed');if(o.key=='stick')zeroStick(o)}
 fingers.clear();rDown=null;dragX=null;clearPadDrive();
 if(race)race.me.inp=emptyInput()
}
function driveInput(){
 let b=race.me,i=b.inp,boost=down('deep'),base=boost?1:opts.base;
 let axis=padDrive.steer,gas=padDrive.gas,brake=padDrive.brake;
 for(let o of fingers.values()){
  if(o.key=='stick'){gas=max(gas,o.gas);brake=max(brake,o.brake);axis=o.axis}
  if(o.key=='gas')gas=max(gas,o.depth);
  if(o.key=='brake')brake=max(brake,o.depth)
 }
 // The two pedals have separate analog travel, including during a DCT launch.
 i.gas=max(gas,keyHeld('gas')?base:0);
 i.brake=max(brake,keyHeld('brake')?base:0);
 i.full=boost||i.gas===1;
 let left=down('left'),right=down('right');
 i.steer=left||right?Number(right)-Number(left):axis;
 i.clutch=b.q.mt&&(padDrive.clutch||down('clutch'))?1:0;
 i.nos=padDrive.nos||down('nos')?1:0;
 i.hand=padDrive.hand||down('hand')?1:0
}
function touching(k,skip){
 for(let p of fingers.values())if(p!==skip&&p.key==k)return true;
 return false
}
function resetAction(long){
 if(!race||race.me.pitting)return;let b=race.me;
 if(long){respawn(b,race.road);race.penalty+=3;warn(b,'车辆已复位 · +3 秒')}
 else{
  if(b.stall){b.stall=false;b.stallT=0;b.rpm=b.q.e.idle;b.n=0;b.mode='N';b.gearT=0;warn(b,'重新点火 · 空挡')}
  else if(b.q.ev)warn(b,'电驱系统就绪');
  else {b.rpm=max(b.rpm,b.q.e.idle);warn(b,'引擎运行中')}
  updateLesson('reset')
 }
}
function press(k,code=""){
 if(k=='pause'){pause(!paused);return}
 if(page!='drive'||!race)return;
 let b=race.me;driveInput();
 if(k=='pit')return togglePit();
 if(k=='cam'){opts.camera=(opts.camera+1)%3;dirtySettings=true;updateLesson('cam')}
 else if(k=='tel'){opts.tel=!opts.tel;dirtySettings=true}
 else if(k=='map'){opts.map=(opts.map+1)%3;dirtySettings=true}
 else if(k=='reset')rDown=performance.now();
 else if(['up','down','N','R','P','D','S','M'].includes(k)||/^[1-8]$/.test(k)){
  // Windows can synthesize a Shift release immediately before a keypad digit.
  let synthetic=b.q.mt&&!b.a.autoClutch&&!b.inp.clutch&&/^Numpad[0-8]$/.test(code)&&performance.now()-lastShiftRelease<32;
  if(synthetic)b.inp.clutch=1;
  selectGear(b,k);if(synthetic)b.inp.clutch=0;
  updateLesson('gear')
 }
}
function releaseKey(k){
 if(k=='reset'&&rDown!=null){resetAction(performance.now()-rDown>=650);rDown=null}
}
const findKey=code=>Object.keys(opts.keys).find(k=>opts.keys[k].split(' ').includes(code));
function physicalKey(e){
 if(e.code&&e.code!='Unidentified')return e.code;
 let k=e.key;
 if(e.location==3){
  let nav=['Insert','End','ArrowDown','PageDown','ArrowLeft','Clear','ArrowRight','Home','ArrowUp','PageUp'];
  if(nav.includes(k))return 'Numpad'+nav.indexOf(k)
 }
 if(/^[0-9]$/.test(k))return (e.location==3?'Numpad':'Digit')+k;
 if(k=='Shift')return e.location==2?'ShiftRight':'ShiftLeft';
 return ''
}
function keyEvent(e){
 const code=physicalKey(e);
 if(e.type=='keydown'&&(e.isComposing||e.key=='Process'||e.keyCode==229))return;
 if(e.type=='keydown'&&(code||e.key&&e.key!='Unidentified'))useSource('keys');
 if(modal.open||testing)return;
 // Leave F11 to the browser so its native window mode still works in embedded views.
 if(e.type=='keydown'&&!assignment&&e.altKey&&code=='Enter'&&!e.repeat&&e.target?.tagName!='INPUT'&&supportsFull()){
  e.preventDefault();toggleFull();return
 }
 if(e.type=='keydown'&&code!='F11')dropPadFocus();
 if(assignment&&e.type=='keydown'){
  if(!code||e.repeat)return;e.preventDefault();
  let [k,i]=assignment.split(','),list=opts.keys[k].split(' '),from=findKey(code),old=list[i];
  if(from==k)list[list.indexOf(code)]=old;else if(from)opts.keys[from]=opts.keys[from].split(' ').map(key=>key==code?old:key).join(' ');
  list[i]=code;opts.keys[k]=list.join(' ');assignment=null;persist();renderUI(true);toast('键位已更新');return
 }
 if(e.target?.matches?.('input,select,textarea,[contenteditable=true]')){if(code=='Escape')e.target.blur();return}
 const k=findKey(code);
 if(page=='drive'||page=='pause'&&k=='pause'){
  if(!k)return;e.preventDefault();
  if(e.type=='keydown'){
   if(e.repeat||held.has(code))return;held.add(code);press(k,code)
  }else{
    if(k=='clutch'&&code.startsWith('Shift')&&held.has(code))lastShiftRelease=performance.now();
    held.delete(code);releaseKey(k)
   }
  return
 }
 if(e.type=='keydown'&&!e.repeat){
  if(code=='Escape'&&dataPages[page]&&page!='home'){e.preventDefault();action('back')}
  if(code=='Enter'&&page=='home'&&document.activeElement==document.body){e.preventDefault();go('track')}
 }
}
window.addEventListener('keydown',keyEvent);window.addEventListener('keyup',keyEvent);
window.addEventListener('wheel',e=>{
 if(page=='drive'&&(down('gas')||down('brake'))){e.preventDefault();opts.base=sat(round(opts.base*10-sign(e.deltaY))/10,.1,1);dirtySettings=true;warn(race.me,'踏板深度 '+round(opts.base*100)+'%')}
},{passive:false});
function loseFocus(){suspendPad();clearInput();if(page=='drive')pause(true);if(dirtySettings){persist();dirtySettings=false}}
window.addEventListener('blur',loseFocus);document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus()});
window.addEventListener('pagehide',()=>{if(race&&!race.practice&&!race.over)commitDamage();if(dirtySettings)persist()});
let touchSafe=0,mapZone=null;
function deckHeight(){
 if(isTouch()&&!opts.buttons)return round(min(sat((H||innerHeight)*.315,99,199),(W||innerWidth)*.215));
 return round(sat((H||innerHeight)*.21,70,158))
}
function deckBottom(){return round(sat((H||innerHeight)*.032,10,30))}
function touchControls(){
 const key=(k,label,c='')=>`<button type="button" data-key="${k}" aria-label="${tr(keyNames[k]||k)}" class="${c}">${label}</button>`;
 let b=race.me,mt=b.q.mt,on=isTouch(),gear=mt?'RN':b.q.fixed?'PRNDS':'PRNDSM';
 let selector=gear.split('').map(k=>key(k,k)).join('');
 let change=!b.q.fixed?key('down','−','paddle')+key('up','＋','paddle'):'';
 let pedal=(k,label)=>key(k,`<i></i><span>${label}</span><small>↑</small>`,'pedal '+k);
 let stick=`<div class="touchSet driveStick"><button type="button" data-key="stick" aria-label="${L('驾驶摇杆','Drive stick')}"><span class="stickY">${L('油门','GAS')}</span><span class="stickY low">${L('刹车','BRAKE')}</span><span class="stickX">‹</span><span class="stickX end">›</span><i></i></button></div>
 <div class="touchSet stickAux"><div>${mt?key('clutch',L('离合','CLUTCH'),'clutchPad'):''}${b.q.nos?key('nos','N₂O','nosPad'):''}</div>${key('hand','<b>Ⓟ</b>'+L('手刹','DRIFT'),'driftPad')}</div>`;
 let drive=on?(opts.buttons?`<div class="touchSet left">
 <div class="grips">${b.q.nos?key('nos','N₂O','nosPad'):''}${mt?key('clutch',L('离合','CLUTCH'),'clutchPad'):''}${key('hand',L('手刹','DRIFT'),'driftPad')}</div>
 <div class="arrows">${key('left',controlIcon('left'),'arrowside') }${key('right',controlIcon('right'),'arrowside')}</div></div>
 <div class="touchSet right">${pedal('brake',L('刹车','BRAKE'))}${pedal('gas',L('油门','GAS'))}</div>`:stick)+`
 <div class="touchSet shifter gears${gear.length+(change?2:0)}">${selector}${change}</div>`:'';
 return drive+`<div class="touchSet camera">
 ${on&&race.road.stint?key('pit','PIT','pitPad'):''}
 ${on?key('reset',controlIcon('reset'),'reset'):''}
 ${deckButton(true)}${key('cam',icon('cam'))}${fullButton()}${key('pause',controlIcon('pause'))}</div>`
}
function drawControls(){
 const on=page=='drive'&&race;
 touch.innerHTML=on?tr(touchControls()):'';
 touch.className=on?(isTouch()?'deck ':'')+(race.mode=='school'?'training':''):'';
 document.documentElement.classList?.toggle('driving',!!on);
 sizeControls()
}
function sizeControls(){
 const root=document.documentElement.style;
 if(typeof getComputedStyle=='function')touchSafe=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bottomGap'))||0;
 root.setProperty('--stickD',deckHeight()+'px');root.setProperty('--deckH',deckHeight()+'px');root.setProperty('--deckB',deckBottom()+'px')
}
function updateDeck(){
 const b=race.me;
 for(let k of touch.querySelectorAll('.shifter button'))k.classList.toggle('lit',k.dataset.key==b.mode);
 const pit=touch.querySelector('.pitPad');if(pit){pit.classList.toggle('lit',!!race.pitCall);pit.disabled=b.lap+1>=race.road.laps||!!b.pitting}
 const hand=touch.querySelector('[data-key="hand"]');if(hand)hand.classList.toggle('pressed',!!b.inp.hand)
}
function pedalTravel(o,y){
 o.depth=sat(opts.base+(o.y-y)/max(56,deckHeight()*.50));
 if(o.depth>=.975)o.depth=1;
 o.el.style?.setProperty('--pressure',round(o.depth*100)+'%')
}
function zeroStick(o){
 for(let k of ['--stickX','--stickY','--trail'])o.el.style?.removeProperty(k)
}
function moveStick(o,e){
 let dx=(e.clientX-o.cx)/o.r,dy=(e.clientY-o.cy)/o.r;
 let axis=(v,d)=>sign(v)*sat((abs(v)-d)/(.94-d));
 let s=axis(dx,.12);o.axis=s*(.54+.46*abs(s));
 let power=axis(-dy,.09);o.gas=max(0,power);o.brake=max(0,-power);
 let len=max(1,hypot(dx,dy));
 o.el.style?.setProperty('--stickX',dx/len*o.r+'px');
 o.el.style?.setProperty('--stickY',dy/len*o.r+'px');
 o.el.style?.setProperty('--trail',power<0?'#ff8156':'#71fbe0')
}
function controlDown(e){
 let el=e.target.closest?.('[data-key]');if(!el||page!='drive'||!race||e.button>0)return;
 e.preventDefault();
 if(fingers.has(e.pointerId))releaseTouch(e,true);
 let k=el.dataset.key;
 if(k!='pause'&&!el.closest?.('.camera'))useSource('touch');
 let o={key:k,y:e.clientY,el,depth:opts.base};
 if(k=='stick'){
  if(touching('stick'))return;
  let rect=el.getBoundingClientRect();o.cx=rect.left+rect.width/2;o.cy=rect.top+rect.height/2;o.r=max(1,min(rect.width,rect.height)*.345);moveStick(o,e)
 }
 if(k=='left'||k=='right'){
  let rail=el.parentNode;
  if(rail){let box=rail.getBoundingClientRect();o.middle=box.left+box.width*.5;o.sides=rail.children}
 }
 if(k=='gas'||k=='brake')pedalTravel(o,e.clientY);
 try{el.setPointerCapture?.(e.pointerId)}catch{}
 let duplicate=touching(k);el.classList.add('pressed');fingers.set(e.pointerId,o);
 if(!duplicate)press(k)
}
function controlMove(e){
 let o=fingers.get(e.pointerId);if(!o)return;
 if(o.key=='gas'||o.key=='brake')pedalTravel(o,e.clientY);
 if(o.key=='stick')moveStick(o,e);
 if(o.sides){
  // Cross the seam to countersteer without pulling the handbrake.
  let right=o.key=='right';
  if(right?e.clientX<o.middle-3:e.clientX>o.middle+3){
   if(!touching(o.key,o))o.el.classList.remove('pressed');
   o.key=right?'left':'right';o.el=o.sides[+!right];o.el.classList.add('pressed')
  }

 }
}
function releaseTouch(e,cancel=e.type!='pointerup'){
 let o=fingers.get(e.pointerId);if(!o)return;
 fingers.delete(e.pointerId);if(o.key=='stick')zeroStick(o);
 if(touching(o.key))return;
 o.el.classList.remove('pressed');o.el.style?.removeProperty('--pressure');
 if(!cancel)releaseKey(o.key);
 else if(o.key=='reset')rDown=null;
 finishSourceChange()
}
touch.addEventListener('pointerdown',controlDown);
touch.addEventListener('pointermove',controlMove);
for(let event of ['pointerup','pointercancel','lostpointercapture'])touch.addEventListener(event,e=>releaseTouch(e,event!='pointerup'));
// Keep release events even if an embedded browser declined pointer capture.
for(let event of ['pointerup','pointercancel'])window.addEventListener(event,e=>releaseTouch(e));
if(!window.PointerEvent){
 for(let evt of ['touchstart','touchmove','touchend','touchcancel'])touch.addEventListener(evt,e=>{
  for(let t of e.changedTouches){
   const p={target:t.target,pointerId:t.identifier,pointerType:'touch',clientX:t.clientX,clientY:t.clientY,preventDefault:()=>e.preventDefault()};
   if(evt=='touchstart')controlDown(p);else if(evt=='touchmove')controlMove(p);else releaseTouch(p,evt=='touchcancel')
  }
 },{passive:false})
}
touch.oncontextmenu=e=>e.preventDefault();
glCanvas.onpointerdown=e=>{
 if(['garage','home'].includes(page)){dragX=e.clientX;glCanvas.setPointerCapture?.(e.pointerId);return}
 if(page=='drive'&&isTouch()&&race){
  if(mapZone&&hypot(e.clientX-mapZone.x,e.clientY-mapZone.y)<mapZone.radius)press('map');
  else if(e.clientX<206*hudScale&&e.clientY<128*hudScale)press('tel')
 }
};
glCanvas.onpointermove=e=>{if(dragX!=null){showAngle+=(e.clientX-dragX)*.01;dragX=e.clientX;dirty=true}};
glCanvas.onlostpointercapture=()=>dragX=null;
