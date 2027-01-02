// Presentation and device selection. Never infer touch controls from viewport width.
function controlIcon(name){
 const paths={
  expand:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  collapse:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
  touch:'M4 9a5.5 5.5 0 1 1 10-4M9.5 14V6a1.6 1.6 0 0 1 3.2 0v4l6.2 1.5q1.8.5 1.5 2.3L19 21H10l-5-6q-1-3 1.6-2.8z',
  left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',
  reset:'M5 5v5h5M5 10a7.5 7.5 0 1 1 .8 6',pause:'M8 5v14M16 5v14',
  pad:'M6 6q6 1 12 0c3 0 4 8 4 11 0 4-4 1-6-2H8c-2 3-6 6-6 2C2 14 3 6 6 6ZM6 11h4m-2-2v4m7-1h.1m2.4-2h.1'
 };
 return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${name=='pause'?3:name=='touch'?1.6:2}"><path d="${paths[name]}"/></svg>`
}
const inFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement||document.webkitIsFullScreen);
function supportsFull(){
 const root=document.documentElement;
 return !!(root.requestFullscreen&&document.fullscreenEnabled!==false||root.webkitRequestFullscreen&&document.webkitFullscreenEnabled!==false)
}
const fullLabel=()=>inFull()?L('退出全屏','Exit fullscreen'):L('全屏','Fullscreen');
function fullButton(label=false){
 return `<button type="button" class="fullToggle ${label?'worded':'tool'}" data-act="fullscreen" title="${fullLabel()}" aria-label="${fullLabel()}" aria-pressed="${inFull()}">${controlIcon(inFull()?'collapse':'expand')}${label?'<span>'+fullLabel()+'</span>':''}</button>`
}
function syncScreen(){
 for(let b of document.querySelectorAll?.('[data-act="fullscreen"]')||[]){
  b.title=fullLabel();b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',inFull());
  b.innerHTML=controlIcon(inFull()?'collapse':'expand')+(b.classList.contains('worded')?'<span>'+b.title+'</span>':'')
 }
 if(gl&&!lost)requestAnimationFrame(()=>{if(!lost)resize()})
}
function fullUnavailable(){
 if(usingPad()&&!navigator.userActivation?.isActive){
  toast(L('浏览器要求直接点按全屏按钮，也可以在浏览器菜单中选择全屏。','Tap the fullscreen button directly or use the browser menu.'));
  return
 }
 toast(isTouch()?L('此窗口限制全屏。请用独立浏览器打开，或从浏览器菜单选择全屏。','Fullscreen restricted. Open in a standalone browser or use its fullscreen menu.'):L('此窗口限制全屏。可按 F11 或使用浏览器菜单中的全屏选项。','Fullscreen restricted. Try F11 or the fullscreen option in the browser menu.'))
}
async function toggleFull(){
 const root=document.documentElement;
 try{
  if(inFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else if(!supportsFull())return fullUnavailable();
  else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
  syncScreen()
 }catch{fullUnavailable()}
}
for(let ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,syncScreen);
for(let ev of ['fullscreenerror','webkitfullscreenerror'])document.addEventListener(ev,fullUnavailable);
function deckButton(compact=false){
 const label=isTouch()?L('隐藏触控','Hide controls'):L('显示触控','Show controls');
 return `<button data-act="deck" class="deckToggle ${compact?'tool':'worded'}" title="${label}" aria-label="${label}" aria-pressed="${isTouch()}">${controlIcon('touch')}${compact?'':'<span>'+label+'</span>'}</button>`
}
function sourceHelp(){
 if(usingPad())return `<span>${controlIcon('pad')} ${L('手柄','Gamepad')}</span><span><kbd>${padKey('a')}</kbd> ${L('确定','Select')}</span><span><kbd>${padKey('b')}</kbd> ${L('返回','Back')}</span>`;
 return `<span><kbd>↔</kbd> 拖动查看车辆</span>`+(isTouch()?`<span>${controlIcon('touch')} ${L('触控驾驶','Touch driving')}</span>`:'<span><kbd>Enter</kbd> 选择赛事</span>')
}
function syncDeckLabel(){
 for(let b of document.querySelectorAll?.('.deckToggle')||[]){
  b.title=isTouch()?L('隐藏触控','Hide controls'):L('显示触控','Show controls');
  b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',isTouch());
  if(b.querySelector('span'))b.querySelector('span').textContent=b.title
 }
}
// A mouse can be secondary to a touch screen. Observe live capabilities as
// well as events, because convertible devices change roles without reloading.
const mouseMedia=['(pointer: fine)','(hover: hover)','(any-pointer: fine)','(any-hover: hover)'].map(q=>matchMedia(q));
function mousePresent(){
 return (mouseMedia[0].matches||mouseMedia[2].matches)&&(mouseMedia[1].matches||mouseMedia[3].matches)
}
let finePointer=mousePresent(),lastTouchAt=-Infinity,deferSource=null,quickDeck=null;
function refreshSource(before){
 syncDeckLabel();
 if(page=='drive'&&race){
  if(before!==isTouch()&&!fingers.size)drawControls();
  if(race.mode=='school')ui.innerHTML=tr(lessonBox())
 }
 if(page=='home'&&$('sourceHelp'))$('sourceHelp').innerHTML=tr(sourceHelp())
}
function useSource(source,before=isTouch()){
 if(source=='touch')deferSource=null;
 if(page=='drive'&&source!='touch'&&fingers.size){
  if(source=='keys'||source=='mouse'||source=='')deferSource=source;
  return
 }
 if(source!='touch'&&source!='')quickDeck=null;
 if(inputSource==source&&before==isTouch())return;
 if(usingPad())rDown=null;
 inputSource=source;
 if(source!='pad'){dropPadFocus();clearPadDrive()}
 else if(!audioCtx&&window.AudioContext)startAudio();
 refreshSource(before)
}
function finishSourceChange(){
 if(fingers.size||deferSource===null)return;
 let source=deferSource;deferSource=null;useSource(source)
}
function refreshMouse(){
 let now=mousePresent();if(now==finePointer)return;
 let before=isTouch();finePointer=now;
 if(usingPad())return;
 quickDeck=null;
 if(now)useSource('mouse',before);
 else if(!held.size)useSource('',before)
}
for(let m of mouseMedia){
 if(m.addEventListener)m.addEventListener('change',refreshMouse);
 else m.addListener?.(refreshMouse)
}
window.addEventListener('focus',refreshMouse);
function observeMouse(e){
 if(e.pointerType&&e.pointerType!='mouse'||e.sourceCapabilities?.firesTouchEvents)return;
 const moving=e.type=='pointermove'||e.type=='mousemove';
 if(moving&&e.movementX===0&&e.movementY===0)return;
 if(!e.pointerType&&performance.now()-lastTouchAt<750&&e.type!='wheel')return;
 if(e.target?.closest?.('.deckToggle,#touch')&&e.type!='wheel')return;
 // A stray mouse movement must not cut the throttle of a live controller.
 if(usingPad()&&(moving||page=='drive'))return;
 if(moving&&fingers.size)return;
 useSource('mouse')
}
function observeTouch(e){
 let real=e.pointerType=='touch'||e.pointerType=='pen'||e.type=='touchstart';
 if(!real)return observeMouse(e);
 lastTouchAt=performance.now();dropPadFocus();
 if(e.target?.closest?.('.deckToggle')||page=='drive'&&e.target?.closest?.('.camera'))return;
 const old=isTouch();sawTouch=true;
 if(quickDeck===false&&page=='drive'&&e.target===glCanvas)quickDeck=null;
 useSource('touch',old)
}
const trackInput={capture:true,passive:true};
window.addEventListener('pointerdown',observeTouch,trackInput);
window.addEventListener('touchstart',observeTouch,trackInput);
for(let ev of ['touchend','touchcancel'])window.addEventListener(ev,()=>{lastTouchAt=performance.now()},trackInput);
window.addEventListener('pointermove',observeMouse,trackInput);
window.addEventListener('wheel',observeMouse,trackInput);
for(let ev of ['mousemove','mousedown'])window.addEventListener(ev,observeMouse,trackInput);
function flipDeck(){
 if(opts.touch||opts.hideTouch)return chooseTouch(isTouch()?2:1);
 let before=isTouch();if(page=='drive')clearInput();
 quickDeck=!before;refreshSource(before)
}
function chooseTouch(j){
 if(page=='drive')clearInput();
 quickDeck=null;deferSource=null;
 opts.touch=j==1;opts.hideTouch=j==2;
 persist();
 if(page=='drive'){drawControls();if(race.mode=='school')ui.innerHTML=tr(lessonBox())}
 else renderUI(true)
}

// Standard Gamepad mapping. Consume live values every frame, even in menus.
// Store indices and copies of values only. Some browsers mutate Gamepad objects in place.
const padDrive=emptyInput(),padState={
 index:-1,id:'',profile:null,blocked:false,prev:0,ready:false,blurred:false,rumbleAt:0,
 repeat:'',repeatAt:0,focus:null,seenPage:'',focusKey:'',latched:false,ignore:0
};
function clearPadDrive(){Object.assign(padDrive,emptyInput())}
const usingPad=()=>padState.index>=0&&inputSource=='pad';
const padMap=()=>opts.padLayout?{hand:0,cam:1,clutch:2,reset:3,down:4,up:5}:{hand:0,up:1,down:2,reset:3,clutch:4,cam:5};
const padLetters=()=>Array.from({length:16},(_,j)=>capName(padState.profile,j));
const padConfirm=()=>padState.profile?.primary||0;
function padKey(k){
 let index=({a:padConfirm(),b:1-padConfirm(),brake:6,gas:7,pit:10,nos:11,reverse:8,pause:9,map:12,tel:13,left:16,right:17,...padMap()})[k];
 return index==null?'← / →':capName(padState.profile,index)
}
function padName(){
 let p=padState.profile;
 return p?.brand||({ps:'PlayStation',switch:'Nintendo Switch',xbox:'Xbox'})[p?.family]||L('通用手柄','Gamepad')
}
function padStatus(g){
 if(!g)return !padReader()||padState.blocked?L('此窗口无法读取手柄','Gamepad unavailable here'):L('等待连接 · 请按手柄按键','Waiting · Press a button');
 let p=padState.profile;
 let kind=p.custom?L('自定义','Custom'):({standard:L('标准映射','Standard'),direct:L('直接输入','Raw input'),digital:L('数字方向键','Digital steering'),analog:L('模拟扳机','Analog triggers')})[p.kind];
 return padName()+'  ·  '+kind
}
const padReader=()=>navigator.getGamepads||navigator.webkitGetGamepads;
function padDevices(){
 let reader=padReader();if(!reader||padState.blocked)return [];
 try{
  let all=reader.call(navigator);
  return Array.from(all||[]).filter(p=>p&&p.connected!==false&&p.buttons?.length>=4)
 }catch{padState.blocked=true;return []}
}
function buttonDepth(g,j){
 let b=g.buttons[j];
 if(!b)return 0;
 let val=typeof b=='number'?b:b.value;
 return Number.isFinite(val)&&val>0?sat(val):b.pressed?1:0
}
function stickAxis(v,dz){
 if(!Number.isFinite(v)||abs(v)<=dz)return 0;
 const u=sat((abs(v)-dz)/(1-dz));return sign(v)*u*(.63+.37*u)
}
function trigger(v){return v<=.04?0:v>=.97?1:(v-.04)/.93}
function suspendPad(){
 padState.blurred=true;padState.ready=false;padState.repeat='';clearPadDrive()
}
function resumePad(){padState.blurred=false;padState.ready=false;padState.blocked=false}
window.addEventListener('gamepadconnected',()=>{padState.blocked=false});
window.addEventListener('focus',resumePad);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.hasFocus?.())resumePad()});
function detachPad(idx){
 padCache.delete(idx);
 if(padState.index<0||padState.index!==idx)return;
 let active=usingPad();
 if(padEdit){cancelEdit();modal.close()}
 Object.assign(padState,{index:-1,id:'',profile:null,ready:false,prev:0,repeat:'',latched:false,ignore:0});
 clearPadDrive();dropPadFocus();syncPadUI();
 if(active){
  inputSource='';rDown=null;syncDeckLabel();
  if(page=='drive')pause(true);
  if(page=='home'&&$('sourceHelp'))$('sourceHelp').innerHTML=tr(sourceHelp());
  toast(L('手柄已断开','Controller disconnected'))
 }
}
window.addEventListener('gamepaddisconnected',e=>detachPad(e.gamepad.index));
function bindPad(g,p=profileFor(g)){
 clearPadDrive();if(usingPad())rDown=null;
 Object.assign(padState,{index:g.index,id:g.id,profile:p,ready:false,prev:0,rumbleAt:0,latched:false,repeat:'',ignore:0});
 syncPadUI();
 toast(padName()+L(' 已连接 · 按任意键使用',' connected · Press a button'))
}
function padShift(dir){
 let b=race.me;
 let keys=b.q.mt?['R','N','1']:b.q.fixed?[...'PRNDS']:[...'PRNDSM'];
 let pos=keys.indexOf(b.mode=='MT'?'1':b.mode);
 let next=keys[pos+dir];
 if(next)press(next)
}
function padDriveFrame(g,s,hit,up,now){
 let layout=padMap(),b=race.me;
 if(hit(9)){press('pause');return}
 Object.assign(padDrive,{gas:s.gas,nos:+!!(s.mask&~padState.ignore&(1<<11)),brake:s.brake,steer:s.steer,hand:+!!(s.mask&~padState.ignore&1),clutch:+!!(s.mask&(1<<layout.clutch))});
 if(hit(14))padShift(-1);
 else if(hit(15))padShift(1);
 if(hit(8))press(b.mode=='R'?(b.q.mt?'1':'D'):'R');
 if(hit(10))press('pit');
 if(hit(12))press('map');
 if(hit(13))press('tel');
 for(let k of ['down','up','reset','cam']){
  if(page!='drive'||!race)return;
  if(hit(layout[k]))press(k)
 }
 if(up(layout.reset))releaseKey('reset');
 if(page!='drive'||!opts.buzz||now<padState.rumbleAt)return;
 let a=g.vibrationActuator||g.hapticActuators?.[0];
 if(!a?.playEffect&&!a?.pulse)return;
 let impact=sat((b.impact-1.8)/11),slip=b.slide.live?sat(abs(b.slide.angle)/46)*.36:0;
 if(impact||slip>.05){
  padState.rumbleAt=now+(impact?265:112);
  const duration=impact?130:82;
  try{
   const feedback=a.playEffect?a.playEffect('dual-rumble',{duration,startDelay:0,strongMagnitude:impact*.8,weakMagnitude:max(slip,impact*.65)}):a.pulse(max(slip,impact*.8),duration);
   feedback?.catch?.(()=>{})
  }catch{}
 }
}
// Focus the original HTML controls so all menu paths use the same validation.
function dropPadFocus(){
 padState.focus?.classList.remove('padFocus');
 padState.focus=null;padState.focusKey='';padState.seenPage=''
}
function padMenuKey(el){
 return el.dataset.act||el.dataset.slide||el.dataset.num||el.id
}
function markPad(el){
 if(!el)return;
 if(padState.focus!==el)padState.focus?.classList.remove('padFocus');
 padState.focusKey=padMenuKey(el);padState.focus=el;
 el.classList.add('padFocus');
 el.scrollIntoView({block:'nearest',inline:'nearest'});
 if(el.matches('button,summary'))el.focus({preventScroll:true})
}
function padOptions(){
 let root=modal.open?modal:ui;
 return [...root.querySelectorAll('button:not(:disabled),input[type=range],input[type=number],summary')].filter(el=>el.getClientRects().length&&!el.dataset.act?.startsWith('bind:'))
}
function padDefault(list){
 let keys=modal.open?(padEdit?['teach:16']:['cancel']):page=='home'?['track']:page=='track'?[mode=='pass'?'stageRun:'+save.stage:'route:'+save.track,'mode:2']:page=='pause'?['resume']:[];
 for(let k of keys){
  let el=list.find(x=>x.dataset.act===k&&!x.closest('header'));if(el)return el
 }
 return list.find(x=>!x.closest('header')&&x.classList.contains('primary'))||list.find(x=>!x.closest('header')&&x.dataset.act!='back')||list[0]
}
function currentPadItem(list){
 let area=modal.open?'dialog':page;
 if(padState.seenPage!==area){dropPadFocus();padState.seenPage=area}
 if(!list.includes(padState.focus)){
  markPad(padState.focusKey&&list.find(e=>padMenuKey(e)===padState.focusKey)||padDefault(list))
 }
 return padState.focus
}
function navigatePad(list,el,dir){
 if(dir=='prev'||dir=='next')return markPad(list[wrap(list.indexOf(el)+(dir=='next'?1:-1),list.length)]);
 let horizontal=dir=='left'||dir=='right',delta=dir=='left'||dir=='up'?-1:1;
 if(horizontal&&el.matches('input')){
  if(delta>0)el.stepUp();else el.stepDown();
  el.dispatchEvent(new Event(el.type=='range'?'input':'change',{bubbles:true}));return
 }
 let r=el.getBoundingClientRect(),cost=Infinity,pick=null;
 for(let other of list){
  if(other===el)continue;
  let t=other.getBoundingClientRect(),dx=t.left+t.width/2-r.left-r.width/2,dy=t.top+t.height/2-r.top-r.height/2;
  let forward=delta*(horizontal?dx:dy),across=abs(horizontal?dy:dx);
  if(forward<5)continue;
  let overlap=horizontal?max(t.top,r.top)<min(t.bottom,r.bottom):max(t.left,r.left)<min(t.right,r.right);
  let d=forward+across*(overlap?.38:2.45)+(overlap?0:60);
  if(d<cost){cost=d;pick=other}
 }
 if(pick)markPad(pick)
}
function padBack(){
 if(modal.open)return action('cancel');
 if(page=='pause')return pause(false);
 if(page=='results')return action('finishTrack');
 if(page=='lessonEnd')return action('school');
 if(dataPages[page]&&page!='home')action('back')
}
function padCheck(){
 question=null;
 let letters=padLetters();
 modal.innerHTML=`<div id="padCheck" class="stack">
 <div class="eyebrow">${L('手柄检测','Input monitor')}</div>
 <div class="spread"><h2 id="checkName">${padName()}</h2><span id="checkReady"></span></div>
 <div class="padMeters">${['steer','brake','gas'].map((k,j)=>`<div class="readout ${k}"><span>${[L('转向','Steer'),L('刹车','Brake'),L('油门','Gas')][j]}</span><b id="live${k}">0%</b></div>`).join('')}</div>
 <div class="testKeys">${letters.map((k,i)=>`<div data-check="${i}">${k}</div>`).join('')}</div>
 <small>${L('测试期间不会操作菜单。按 '+padKey('pause')+' 退出测试。','Menu input is suspended. Press '+padKey('pause')+' to exit.')}</small>
 ${btn(L('结束测试','End test'),'cancel','primary')}</div>`;
 modal.showModal()
}
function checkPadLive(g,s){
 if(!modal.open||!modal.querySelector('#padCheck'))return false;
 let status=$('checkReady');
 let msg=g?L('已连接','Connected'):L('等待连接','Waiting');
 if(status.textContent!=msg)status.textContent=msg;
 let labels=padLetters();
 for(let b of modal.querySelectorAll('[data-check]')){
  let n=+b.dataset.check;
  if(labels[n]!=b.textContent)b.textContent=labels[n];
  b.classList.toggle('live',!!(s?.mask&(1<<n)))
 }
 updateMeters('live',s);
 return true
}
function updateMeters(prefix,s){
 for(let k of ['steer','brake','gas']){
  let value=round((s?.[k]||0)*100),el=$(prefix+k);
  if(el&&el.textContent!=value+'%'){el.textContent=value+'%';el.parentElement.style.setProperty('--read',value+'%')}
 }
}
function padMenuFrame(g,s,hit,now){
 if(page=='loading'||testing)return;
 const pressed=j=>s.mask&(1<<j),confirm=padConfirm(),back=1-confirm;
 let direction=pressed(4)?'prev':pressed(5)?'next':pressed(12)?'up':pressed(13)?'down':pressed(14)?'left':pressed(15)?'right':abs(s.x)>.58&&abs(s.x)>abs(s.y)?s.x<0?'left':'right':abs(s.y)>.58?s.y<0?'up':'down':'';
 let move=direction&&(direction!=padState.repeat||now>=padState.repeatAt);
 if(move)padState.repeatAt=now+(direction==padState.repeat?132:390);
 padState.repeat=direction;
 if(hit(back)||hit(9)&&page=='pause'){padBack();return}
 if(hit(9)&&!modal.open&&page=='track'){
  let start=ui.querySelector('button[data-act^="start:"]');if(start)return start.click()
 }
 if(abs(s.scroll)>.32){
  let area=modal.open?modal:ui.querySelector('.screen,.pop');if(area)area.scrollTop+=s.scroll*18
 }
 if(!move&&!hit(confirm)&&!hit(9)&&padState.focus?.isConnected&&padState.seenPage==(modal.open?'dialog':page))return;
 let list=padOptions(),el=currentPadItem(list);
 if(!el)return;
 if(hit(confirm)||hit(9))el.click();
 else if(move)navigatePad(list,el,direction)
}
function pollPad(now){
 if(padState.blurred||document.hidden||testing)return;
 const pads=padDevices();
 let g=pads.find(x=>x.index==padState.index);
 if(padState.index>=0&&(!g||g.id!==padState.id)){
  detachPad(padState.index);return
 }
 if(!pads.length){padMonitor(null);checkPadLive(null);return}
 const readings=pads.map(o=>{
  let p=profileFor(o),s=padSample(o,p),moving=abs(s.steer)>.18||s.gas>.1||s.brake>.1||page!='drive'&&abs(s.y)>.56;
  let activity=!!(s.mask||moving),newUse=activity&&!p.inUse;
  p.inUse=activity;
  return {g:o,p,s,moving,newUse}
 });
 let entry=readings.find(e=>e.g===g);
 // A newly moved stick or trigger can take over from an idle device. Never
 // let a held button on an unattended controller steal a driver's controls.
 if(!entry)entry=readings.find(e=>e.newUse)||readings.find(e=>e.g.mapping=='standard')||readings[0];
 else if(!padEdit&&!entry.p.inUse)entry=readings.find(e=>e.newUse)||entry;
 let {g:device,p,s,moving}=entry;g=device;
 if(padEdit&&padEdit.key!==p.key){cancelEdit();modal.close()}
 if(g.index!==padState.index)bindPad(g,p);
 else if(padState.profile!==p){
  padState.profile=p;padState.ready=false;clearPadDrive();syncPadUI()
 }
 padMonitor(g,s);
 if(capturePad(g,now))return;
 let prev=padState.ready?padState.prev:s.mask;
 const hit=j=>s.mask&(1<<j)&&!(prev&(1<<j)),up=j=>prev&(1<<j)&&!(s.mask&(1<<j));
 const wake=s.mask&~prev||moving&&!padState.latched||!padState.ready&&s.mask;
 padState.latched=moving;padState.ready=true;padState.prev=s.mask;
 if(wake&&!usingPad()&&!assignment)useSource('pad');
 if(checkPadLive(g,s)){if(hit(9))action('cancel');return}
 if(!usingPad()||assignment)return;
 if(page!='drive')padState.ignore=s.mask;else padState.ignore&=s.mask;
 if(page=='drive'&&race&&!race.over)padDriveFrame(g,s,hit,up,now);
 else{clearPadDrive();padMenuFrame(g,s,hit,now)}
}
function padHint(){
 let a=padKey('a'),b=padKey('b'),start=padKey('pause');
 return L('方向键或左摇杆移动，'+a+' 确认，'+b+' 返回。肩键依次选择，左右调整滑块，赛事页按 '+start+' 发车。','Navigate with the D-pad or left stick. '+a+' selects, '+b+' goes back. Use bumpers to cycle items, left/right for sliders and '+start+' to start an event.')
}
function syncPadUI(){
 if(page=='home'&&$('sourceHelp'))$('sourceHelp').innerHTML=tr(sourceHelp());
 if(page=='drive'&&race?.mode=='school')ui.innerHTML=tr(lessonBox());
 if(page!='settings'||section!=5)return;
 let legend=$('padLegend');if(legend)legend.innerHTML=tr(padLegend());
 let hint=$('padHint');if(hint)hint.textContent=padHint();
 if(modal.open&&modal.querySelector('#padCheck'))$('checkName').textContent=padName()
}
function padMonitor(g,s){
 if(page!='settings'||section!=5)return;
 let name=$('padName'),test=$('padTest');
 if(!name||!test)return;
 let label=padStatus(g);
 if(name.textContent!=label){name.textContent=label;name.classList.toggle('good',!!g)}
 let output=g?padLetters().filter((n,i)=>s.mask&(1<<i)).join('  ')||'—':'—';
 if(test.textContent!=output)test.textContent=output;
 updateMeters('axis',s);
}
const steerKeys=()=>padKey('left')+' / '+padKey('right');
const modeKeys=()=>capName(padState.profile,14)+' / '+capName(padState.profile,15);
function padLegend(){
 let p=padKey;
 return [
  [L('预约进站','Pit request'),p('pit')],[L('氮气加速','Nitrous'),p('nos')],[L('转向','Steer'),steerKeys()],['油门 / 刹车',p('gas')+' / '+p('brake')],
  ['手刹 / 离合',p('hand')+' / '+p('clutch')],['降挡 / 升挡',p('down')+' / '+p('up')],
  [L('切换挡位模式','Gear selector'),modeKeys()],[L('停车后切换倒挡','Reverse at rest'),p('reverse')],
  ['切换视角',p('cam')],['重启 / 复位',p('reset')],[L('地图 / 遥测','Map / Telemetry'),p('map')+' / '+p('tel')],['暂停',p('pause')]
 ].map(([name,key])=>line(name,key)).join('')
}
function deviceSettings(){
 const text=opts.buttons?L('踏板上滑加深、下滑减轻，横滑方向键可反打。手刹需单独按下。','Slide up for more pedal pressure, down for less. Slide across to countersteer. Press the handbrake separately.'):L('左手上推加速、下拉刹车，左右转向。斜推可同时转向和控制踏板，松手回中。右手按独立手刹。','Push up for gas, pull down for brakes and move sideways to steer. Combine axes diagonally. Release to centre. Use the separate handbrake on the right.');
 return `<div class="split peripherals">${panel(`<h3>${L('屏幕与触控','Screen & touch')}</h3>
 <div class="spread">${fullButton(true)}${deckButton()}</div>
 ${line(L('触控布局','Touch layout'),tabs([L('摇杆','Stick'),L('分体按键','Buttons')],+opts.buttons,'touchLayout'))}
 ${tabs([L('自动','Auto'),L('常显','Always on'),L('隐藏','Hidden')],opts.touch?1:opts.hideTouch?2:0,'touchPref')}
 <small class="sourceNote">${L('自动模式下，使用键鼠或手柄会收起触控，直接触摸画面即可唤回。','Auto hides touch controls for a keyboard, mouse or controller. Touch the screen to bring them back.')}</small>
 <p>${text}</p><small>${L('驾驶时点右上角手指图标可切换触控。轻点复位键重新点火，按住 0.65 秒复位车辆。','Tap the finger icon during a drive to switch controls. Tap Reset to restart the engine or hold for 0.65 s to reset the car.')}</small>
 <h3>${L('手柄检测','Input monitor')}</h3><b id="padName">${L('检测中…','Checking…')}</b>
 <div class="padMeters">${['steer','brake','gas'].map((k,j)=>`<div class="readout ${k}"><span>${[L('转向','Steer'),'刹车','油门'][j]}</span><b id="axis${k}">0%</b></div>`).join('')}</div>
 <div class="spread"><small>${L('当前按键','Buttons')}</small><b id="padTest">—</b></div>
 <div class="row padTools">${btn(L('测试按键','Test buttons'),'padCheck')}${btn(L('手柄校准','Controller setup'),'padSetup')}</div>
 <small>${L('连接手柄后按任意键。如果没有响应，尝试直接在支持手柄的浏览器中打开游戏。','Press a controller button after connecting. If nothing happens, open the game directly in a browser with gamepad support.')}</small>`)}
 ${panel(`<h3>${L('手柄设置','Controller')}</h3>
 ${tabs([L('按键换挡','Face buttons'),L('肩键换挡','Bumpers')],opts.padLayout,'padLayout')}
 ${slide('o.padDead',opts.padDead,0,35,1,L('摇杆死区','Stick dead zone'),'%')}
 ${line(L('碰撞与漂移振动','Impact & drift vibration'),toggle('buzz',opts.buzz))}
 <div id="padLegend">${padLegend()}</div>
 <small id="padHint">${padHint()}</small>`)}</div>`
}
