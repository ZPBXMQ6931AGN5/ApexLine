// Input tests use physical-style snapshots, including simultaneous presses.
test('Tablet and hybrid touch discovery, manual override, v1.4 saves',()=>{
 reset();inputSource='';sawTouch=false;
 const old=copy(save);for(let f of ['padDead','padLayout','buzz','hideTouch'])delete old.settings[f];
 assert.equal(migrate(old).settings.padDead,12);
 old.settings.touch=true;assert.equal(migrate(old).settings.touch,true);
 for(let dims of [[1366,1024],[2560,1600],[1024,1366],[1792,828],[3840,2160]]){
  [W,H]=dims;navigator.maxTouchPoints=10;assert(isTouch());
  navigator.maxTouchPoints=1;assert(isTouch());navigator.maxTouchPoints=0;assert(!isTouch());
 }
 const m=matchMedia;
 matchMedia=x=>({matches:x=='(any-pointer: coarse)'});assert(isTouch());matchMedia=m;
 W=1500;H=940;page='drive';race=raceCreate(car(),0,'practice',1);renderUI();
 assert(!touch.innerHTML.includes('data-key="stick"'));assert(touch.innerHTML.includes('data-act="deck"'));
 observeTouch({pointerType:'touch',target:glCanvas});
 assert(isTouch());assert(touch.innerHTML.includes('data-key="stick"'));
 chooseTouch(2);assert(!isTouch());assert(!touch.innerHTML.includes('data-key="stick"'));
 chooseTouch(1);assert(isTouch());chooseTouch(0);assert(isTouch());
 useSource('keys');assert(!isTouch());observeTouch({type:'touchstart',target:glCanvas});assert(isTouch());
 clearInput();sawTouch=false;inputSource='';reset()
});
test('1.5.1 Auto hides on desktop hybrid, attaches live and restores touch after mouse removal',()=>{
 reset();W=1366;H=1024;inputSource='';quickDeck=null;finePointer=false;sawTouch=false;
 navigator.maxTouchPoints=10;
 page='drive';race=raceCreate(car(),0,'school',1);lesson=0;lessonStep=0;renderUI();
 let visible=()=>touch.innerHTML.includes('data-key="stick"');
 assert(isTouch()&&visible());
 let attach=f=>{mouseMedia[2].matches=mouseMedia[3].matches=f;refreshMouse()};
 let tap=()=>observeTouch({pointerType:'touch',target:glCanvas});
 let mouse=(type,extra={})=>observeMouse({pointerType:'mouse',target:glCanvas,type,...extra});
 attach(true);assert(!visible()&&!isTouch());
 tap();assert(visible());mouse('pointerdown',{sourceCapabilities:{firesTouchEvents:true}});assert(visible());
 mouse('pointermove',{movementX:0,movementY:0});assert(visible());
 observeMouse({type:'mousemove',movementX:6,target:glCanvas});assert(visible());mouse('pointermove',{movementX:6});assert(!visible());
 tap();mouse('wheel');assert(!visible());tap();mouse('pointerdown');assert(!visible());
 attach(false);assert(visible());assert(ui.innerHTML.includes('摇杆'));
 keyEvent({type:'keydown',code:'Tab',preventDefault(){}});assert(!visible());tap();assert(visible());
 keyEvent({type:'keydown',code:'KeyV',isComposing:true,preventDefault(){}});assert(visible());keyEvent({type:'keyup',code:'KeyV',preventDefault(){}});
 tap();let gas={dataset:{key:'gas'},classList:{add(){},remove(){}},setPointerCapture(){}};
 controlDown({target:{closest:()=>gas},pointerId:19,clientY:311,preventDefault(){}});
 attach(true);assert(visible());driveInput();assert.equal(race.me.inp.gas,.5);
 releaseTouch({pointerId:19,type:'pointerup'});driveInput();assert(!visible());assert.equal(race.me.inp.gas,0);
 chooseTouch(1);mouse('pointerdown');assert(visible());
 chooseTouch(2);tap();assert(!visible());chooseTouch(0);assert(visible());
 mouse('pointerdown');assert(!visible());flipDeck();assert(visible()&&!opts.touch);
 mouse('pointerdown');assert(!visible());attach(false);assert(visible());
 reset();tap();assert(isTouch());keyEvent({type:'keydown',code:'KeyJ',preventDefault(){}});assert(!isTouch());
 navigator.maxTouchPoints=0;inputSource='';sawTouch=false;quickDeck=null;lastTouchAt=-Infinity;reset()
});
function simulatedPad(id,axes=4,buttons=17,standard=true,index=0){
 return {id,index,connected:true,mapping:standard?'standard':'',axes:Array(axes).fill(0),buttons:Array.from({length:buttons},()=>({value:0,pressed:false}))}
}
test('1.5.1 Xbox, Sony, Nintendo, third party, raw axes, four-way and eight-way hats',()=>{
 reset();padCache.clear();
 const xb=simulatedPad('Xbox Series Controller'),ps=simulatedPad('Wireless Controller (Vendor: 054c Product: 0ce6)'),sw=simulatedPad('Switch Pro Controller (Vendor: 057e)'),eight=simulatedPad('8BitDo Pro 2'),gs=simulatedPad('GameSir X2');
 for(let [g,name,kind,power,accept] of [[xb,'Xbox','xbox','RT',0],[ps,'PlayStation','ps','R2',0],[sw,'Nintendo Switch','switch','ZR',1],[eight,'8BitDo','other','RT',0],[gs,'GameSir','other','RT',0]]){
  bindPad(g);assert.equal(padName(),name);assert.equal(padState.profile.family,kind);assert.equal(padKey('gas'),power);assert.equal(padConfirm(),accept);
  assert.equal(padKey('a'),kind=='ps'?'×':'A');assert.equal(padKey('b'),kind=='ps'?'○':'B');
  g.buttons[7].value=.73;let input=padSample(g);assert(input.gas>.7&&input.gas<.8);assert.equal(input.brake,0);
  if(kind=='switch'){assert.equal(padKey('hand'),'B');assert.equal(padKey('up'),'A')}
 }
 let usb=simulatedPad('DualShock 4',10,14,false);
 usb.axes[3]=usb.axes[4]=-1;usb.axes[9]=3.28;
 assert.equal(padSample(usb).gas,0);assert.equal(padSample(usb).mask,0);
 usb.buttons[1].pressed=true;usb.axes[4]=1;usb.axes[3]=0;
 let s=padSample(usb);assert.equal(s.gas,1);assert(s.brake>.48&&s.brake<.52);assert(s.mask&1);assert.equal(s.scroll,0);
 for(let [k,expect] of [1,9,8,10,2,6,4,5].entries()){
  usb.axes[9]=k/3.5-1;assert.equal(padSample(usb).mask>>12,expect)
 }
 const stock=simulatedPad('DualSense',10,16,true);stock.axes[3]=stock.axes[4]=-1;
 assert.equal(padSample(stock).brake,0);stock.buttons[6].value=1;assert.equal(padSample(stock).brake,1);
 let linux=simulatedPad('Xbox 360',8,11,false);linux.axes[2]=linux.axes[5]=-1;
 let raw=padSample(linux);assert.equal(raw.brake+raw.gas,0);linux.axes[2]=1;linux.axes[5]=.42;linux.axes[6]=-1;
 raw=padSample(linux);assert.equal(raw.brake,1);assert(raw.gas>.68&&raw.gas<.78);assert(raw.mask&(1<<14));
 let digital=simulatedPad('Retro USB',0,16,false);
 digital.buttons[14].pressed=true;digital.buttons[7].pressed=true;
 assert.equal(padSample(digital).steer,-1);assert.equal(padSample(digital).gas,1);assert(!(padSample(digital).mask&(1<<14)));
 let logi=simulatedPad('Logitech F310',10,12,false);
 logi.buttons[0].value=1;assert.equal(padSample(logi).mask,4);
 let generic=simulatedPad('USB joystick',6,10,false);
 assert.equal(padSample(generic).gas,0);assert.equal(padSample(generic).brake,0);
 generic.axes[0]=NaN;assert.equal(padSample(generic).steer,0);
 detachPad(0);reset()
});
test('1.5.1 Teach, inversion, shared trigger axis, duplicate swaps and safe per-device recall',()=>{
 let g=simulatedPad('USB pedals',5,24,false),p=makeProfile(g);
 const axis=(slot,idx,base,end)=>{
  g.axes[idx]=base;let state={start:1,quiet:0};learnFrame(g,state,10);assert.equal(learnFrame(g,state,247),'ready');
  g.axes[idx]=end;assert.equal(learnFrame(g,state,400),'release');
  g.axes[idx]=base;assert.equal(learnFrame(g,state,567),'bound');
  mapSlot(p,slot,state.peak)
 };
 axis(7,2,0,-1);axis(6,2,0,1);axis(16,4,0,1);axis(17,4,0,-1);
 g.axes[2]=-.65;g.axes[4]=1;
 let s=padSample(g,p);assert(s.gas>.6&&s.gas<.7);assert.equal(s.brake,0);assert.equal(s.steer,-1);
 g.axes[2]=1;g.axes[4]=-1;s=padSample(g,p);assert.equal(s.gas,0);assert.equal(s.brake,1);assert.equal(s.steer,1);
 g.axes[2]=g.axes[4]=0;
 axis(7,3,1,-1);assert.equal(padSample(g,p).gas,0);g.axes[3]=-1;assert.equal(padSample(g,p).gas,1);g.axes[3]=1;
 mapSlot(p,1,asBtn(2));assert.equal(p.paths[2][1],1);
 let state={start:1,quiet:0};learnFrame(g,state,30);learnFrame(g,state,300);
 g.buttons[22].value=1;learnFrame(g,state,511);g.buttons[22].value=0;
 assert.equal(learnFrame(g,state,658),'bound');mapSlot(p,0,state.peak);
 assert.equal(capName(p,0),'B23');assert.equal(learnFrame(g,{start:10},18000),'timeout');
 p.style=3;saveProfile(p);let next=migrate(copy(save));assert.equal(next.settings.padLinks.length,1);
 save=next;opts=save.settings;g.index=2;let restored=profileFor(g);
 assert.equal(restored.primary,1);assert.equal(restored.paths[0][1],22);
 assert(!makeProfile(simulatedPad('Other controller',5,24,false)).custom);
 const old=copy(save);delete old.settings.padLinks;assert.equal(migrate(old).settings.padLinks.length,0);
 const corrupt=copy(save);corrupt.settings.padLinks[0].paths[0]=['a',8,0,0];assert.equal(migrate(corrupt).settings.padLinks.length,0);
 reset()
});
test('1.5.1 Controller takeover, no stale inputs on disconnect and pulse fallback',()=>{
 reset();resumePad();let now=0;
 const a=simulatedPad('Xbox'),b=simulatedPad('Nintendo Switch',4,16,true,3);
 let rumble=0;b.hapticActuators=[{pulse(){rumble++}}];
 navigator.webkitGetGamepads=()=>[a,null,null,b];
 race=raceCreate(car(),0,'practice',1);page='drive';renderUI();pollPad(now+=16);
 a.buttons[7].value=1;pollPad(now+=16);driveInput();assert.equal(padState.index,0);assert.equal(race.me.inp.gas,1);
 b.axes[0]=1;pollPad(now+=16);assert.equal(padState.index,0);
 a.buttons[7].value=0;b.axes[0]=0;pollPad(now+=16);
 b.axes[0]=-.75;race.me.impact=7;pollPad(now+=16);driveInput();
 assert.equal(padState.index,3);assert.equal(race.me.inp.gas,0);assert(race.me.inp.steer<-.3);assert.equal(rumble,1);
 b.connected=false;pollPad(now+=16);assert.equal(page,'pause');assert.equal(race.me.inp.steer,0);
 delete navigator.webkitGetGamepads;reset()
});
test('Touch steering, drift, independent pedals, clutch, shift, cancel and pause',()=>{
 W=1366;H=768;opts.touch=true;opts.buttons=true;
 let c=makeCar(0,'e0','g1');page='drive';race=raceCreate(c,0,'practice',1,false,{...assists,autoClutch:false});renderUI();
 let b=race.me,i=b.inp;
 let k=n=>({classList:{add(){},remove(){}},dataset:{key:n},setPointerCapture(){}});
 let left=k('left'),right=k('right');
 left.parentNode=right.parentNode={children:[left,right],getBoundingClientRect:()=>({left:20,width:240})};
 function fire(el,pointerId,x,y,type='pointerdown'){
  let e={type,pointerId,target:{closest:()=>el},clientX:x,clientY:y,preventDefault(){}};
  binds[type](e);driveInput()
 }
 fire(k('clutch'),1,50,550);fire(k('up'),2,700,680);assert.equal(b.n,1);
 fire(k('up'),2,700,680,'pointerup');fire(k('clutch'),1,50,550,'pointerup');
 fire(k('gas'),3,1190,680);fire(left,4,48,692);assert.equal(i.gas,.5);assert.equal(i.steer,-1);
 fire(null,3,1190,659,'pointermove');assert(i.gas>.55&&i.gas<1);
 fire(null,3,1190,594,'pointermove');assert.equal(i.gas,1);assert(i.full);
 fire(null,4,48,631,'pointermove');assert.equal(i.hand,0);
 fire(null,4,224,682,'pointermove');assert.equal(i.steer,1);assert.equal(i.hand,0);
 fire(k('brake'),5,1050,676);assert.equal(i.brake,.5);assert.equal(i.gas,1);
 fire(null,3,1190,605,'pointercancel');assert.equal(i.gas,0);assert.equal(i.brake,.5);
 fire(null,4,224,682,'lostpointercapture');assert.equal(i.steer,0);
 fire(k('reset'),6,1110,16);rDown=-9876;fire(null,6,1110,12,'pointercancel');assert.equal(race.penalty,0);
 fire(k('gas'),7,1190,660);pause(true);assert.equal(page,'pause');assert.equal(fingers.size,0);assert.equal(b.inp.gas,0);
 pause(false);driveInput();assert.equal(b.inp.brake,0);reset();inputSource=''
});
test('Standard pad, keyboard coexistence, analog travel, modes, vibration, disconnect',()=>{
 let p={id:'Xbox Wireless Controller',mapping:'standard',index:2,axes:[0,0,0,0],buttons:Array(17).fill(0).map(()=>({pressed:false,value:0})),connected:true};
 let slot=[null,null,p],now=0,feedback=0;
 p.vibrationActuator={playEffect:()=>{feedback++}};
 resumePad();navigator.getGamepads=()=>slot;
 let pressButtons=(...buttons)=>{
  for(let i=0;i<17;i++)p.buttons[i]={value:+buttons.includes(i),pressed:buttons.includes(i)};
  pollPad(now+=17);if(page=='drive')driveInput()
 };
 let click=j=>{pressButtons(j);pressButtons()};
 reset();race=raceCreate(car(),0,'practice',1);page='drive';renderUI();
 let b=race.me,i=b.inp;pressButtons();p.axes[0]=.115;pressButtons();assert.equal(i.steer,0);
 p.axes[0]=-.72;pressButtons(0,7);assert(i.steer<-.4&&i.steer>-.72);assert.equal(i.hand,1);assert.equal(i.gas,1);
 pressButtons();p.axes[0]=1;p.buttons[7]={value:.43,pressed:false};p.buttons[6]={value:.02,pressed:false};pollPad(now+=17);driveInput();
 assert.equal(i.steer,1);assert(i.gas>.4&&i.gas<.44);assert.equal(i.brake,0);
 p.axes[0]=0;pressButtons(6,7);assert.equal(i.gas,1);assert.equal(i.brake,1);step(b);assert.equal(b.gas,0);assert.equal(b.brake,1);
 pressButtons();click(15);assert.equal(b.mode,'S');click(15);assert.equal(b.mode,'M');
 pressButtons(1);assert.equal(b.n,2);pressButtons(1);assert.equal(b.n,2);pressButtons();click(2);assert.equal(b.n,1);
 click(8);assert.equal(b.mode,'R');click(8);assert.equal(b.mode,'D');
 click(5);assert(opts.camera);click(13);assert(opts.tel);click(12);assert.equal(opts.map,1);
 b.impact=6;pressButtons();assert.equal(feedback,1);b.impact=0;pressButtons(3);rDown=-700;pressButtons();assert.equal(race.penalty,3);
 opts.padLayout=1;click(1);assert.equal(opts.camera,2);click(1);assert(!opts.camera);
 pressButtons(7);slot=[];pollPad(now+=17);assert.equal(page,'pause');assert.equal(b.inp.gas,0);assert.equal(padState.index,-1);
 pause(false);slot=[p];p.id='DualSense Wireless Controller';pressButtons();pressButtons(7);assert.equal(padKey('gas'),'R2');assert.equal(padKey('up'),'R1');
 pressButtons();keyEvent({type:'keydown',code:'KeyW',preventDefault(){}});driveInput();assert.equal(b.inp.gas,.5);
 keyEvent({type:'keyup',code:'KeyW',preventDefault(){}});driveInput();assert.equal(b.inp.gas,0);
 let c=makeCar(0,'e0','g1');race=raceCreate(c,0,'practice',1,false,{...assists,autoClutch:false});b=race.me;
 pressButtons(2,5);assert.equal(b.n,1);pressButtons(2);pressButtons(2,5);assert.equal(b.n,2);pressButtons();assert.equal(b.damage.box??0,0);
 opts.lang=1;for(let l of [0,1,2,3,6])for(let j=0;j<[4,7,6,7,0,0,3][l];j++){lesson=l;lessonStep=j;show(lessonBox())}
 show(deviceSettings());show(home());show(touchControls());assert(!cn.size,[...cn].join('\n'));
 reset();detachPad(2);navigator.getGamepads=()=>{throw Error('unavailable')};assert.equal(padDevices().length,0);delete navigator.getGamepads;inputSource=''
});
test('Native fullscreen and prefixed fullscreen enter & exit',()=>{
 let root=document.documentElement;
 for(let keys of [['requestFullscreen','exitFullscreen','fullscreenElement'],['webkitRequestFullscreen','webkitExitFullscreen','webkitFullscreenElement']]){
  let [on,off,prop]=keys;
  root[on]=()=>document[prop]=root;document[off]=()=>document[prop]=null;
  assert(supportsFull());toggleFull();assert(inFull());assert(fullButton().includes('aria-pressed="true"'));
  toggleFull();assert(!inFull());delete root[on];delete document[off];delete document[prop]
 }
 assert(!supportsFull());toggleFull();assert(!inFull())
});
