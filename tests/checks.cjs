const test=(name,fn)=>{try{fn();console.log('PASS',name)}catch(e){console.log('FAIL',name);throw e}};
const reset=()=>{save=fresh();opts=save.settings;race=null;page='home';section=0;clearInput()};
const run=(b,n)=>{for(let j=0;j<n;j++)step(b)};
gl={viewport(){}};
test('PWR-01..07 GAR-01..06 ECO-02 GBX-01..03',()=>{
 assert.equal(Object.values(parts).filter(p=>p.slot=='eng').length,12);
 for(let p of Object.values(parts).filter(p=>p.slot=='eng')){
  let c=makeCar(1,p.id,p.ev?'g7':'g5');if(p.ev){fit(c,'b1');fit(c,'u1')}
  let q=config(c);assert(!needed(c));for(let n=0;n<=p.red;n+=50){let t=torque(q,n);assert(t>=0&&t<=p.cap&&t*n/9550<p.kw+.001)}
  let s=estimate(c);assert(s.top>120&&s.time>0);console.log(p.name,s.kw,s.nm,s.time,s.top)
 }
 assert(compatible(frames[0],parts.e6));assert(compatible(frames[0],parts.b1));assert(reason(car(),parts.g7));
 assert(!validRatios([1,1]));assert(!validRatios([0]));assert(validRatios([3,2,1]));
});
test('GBX-04..09 & CTL-04 MT N/R/1-5/6, EV modes, automatic shift protection',()=>{
 for(let n=0;n<10;n++){
  let c=makeCar(0,n==7?'m0':'e0','g'+n);if(n==7){fit(c,'b0');fit(c,'u0')}
  let b=driver(c);
  if(!b.q.mt){
   for(let k of 'PRNDS'){selectGear(b,k);assert.equal(b.mode,k)}
   selectGear(b,'M');assert.equal(b.mode,n==7?'S':'M');
   if(n!=7){for(let k=1;k<=b.q.g.n;k++){selectGear(b,''+k);assert.equal(b.n,k)}}
   selectGear(b,'D');b.v=12;for(let k of 'PRN'){selectGear(b,k);assert.equal(b.mode,'D')}
   b=driver(c);b.inp.gas=1;run(b,1100);assert(b.v>23);
   if(n==7){assert(b.soc<1);let soc=b.soc;b.inp.gas=0;b.inp.brake=.5;run(b,60);assert(b.soc>soc);assert.equal(b.cl,0)}
  }else{
   b.a.autoClutch=false;selectGear(b,'1');assert.equal(b.n,0);assert(b.damage.box>0);
   b.inp.clutch=1;selectGear(b,'R');assert.equal(b.n,-1);selectGear(b,'N');assert.equal(b.n,0);
   for(let k=1;k<=b.q.g.n;k++){selectGear(b,''+k);assert.equal(b.n,k)}
   selectGear(b,'1');b.inp.clutch=0;run(b,90);assert(b.stall)
  }
 }
});
test('PHY-01..05 fixed tick 30/60/144 Hz; DMG-01..06',()=>{
 function simulate(fps){let b=driver(car());let sum=0;for(let f=0;f<fps*9;f++){sum+=1/fps;while(sum>=DT-1e-10){b.inp.gas=1;step(b);sum-=DT}}return [b.v,b.s,b.rpm,b.temp]}
 assert.deepEqual(simulate(30),simulate(60));assert.deepEqual(simulate(144),simulate(60));
 let b=driver(car());for(let j=0;j<4;j++)hit(b,32);step(b);assert(!b.alive&&faults(b).length>0);
 b=driver(car());b.damage.brk=90;b.damage.sus=90;assert(faults(b).length==2);assert(b.wheels.length==4)
});
test('GAR-04 / SAV migration, inventory transfer, recovery, backups',()=>{
 let c=car(),d=makeCar(1);d.refs={};d.gear={};save.cars.push(d);
 c.damage.eng=39;assert(!install(d,1));detach(c,'eng');assert(install(d,1));assert.equal(d.damage.eng,39);
 save.cars.pop();install(c,1);assert.equal(c.damage.eng,39);let v=copy(save);v.version=1;delete v.settings.tel;assert.equal(migrate(v).settings.tel,false);persist();save.points++;persist();store[persistKey]='bad';restore();assert.equal(save.points,500);assert.throws(()=>migrate({version:8}));reset()
});
test('UI-01..08 and CTL keyboard/touch integration',()=>{
 for(let p in dataPages){if(p=='brief')lesson=4;go(p);assert(ui.innerHTML.length>200);if(page=='tune'||page=='settings')for(let j=0;j<(page=='tune'?3:5);j++){action('section:'+j);assert(!ui.innerHTML.includes('undefined'))}}
 for(let i=0;i<5;i++){go('store');action('group:'+i);assert(ui.innerHTML.includes('改装'))}
 reset();race=raceCreate(car(),0,'single',0);page='drive';let b=race.me;
 const key=(code,type='keydown')=>keyEvent({code,type,preventDefault(){}});
 key('Space');driveInput();assert.equal(b.inp.gas,0);key('Space','keyup');key('KeyW');driveInput();run(b,10);assert.equal(b.gas,.5);key('Space');driveInput();step(b);assert.equal(b.gas,1);key('KeyS');driveInput();step(b);assert.equal(b.gas,0);assert.equal(b.brake,1);clearInput();key('KeyC');assert.equal(opts.camera,1);key('KeyC','keyup');key('NumpadMultiply');assert.equal(b.mode,'M');key('Numpad2');assert.equal(b.n,2);
 let el={classList:{add(){},remove(){}},dataset:{key:'gas'},setPointerCapture(){}};
 let e={target:{closest:()=>el},clientY:180,pointerId:4,preventDefault(){}};
 binds.pointerdown(e);driveInput();assert.equal(b.inp.gas,.5);e.clientY=126;binds.pointermove(e);driveInput();assert.equal(b.inp.gas,1);binds.pointerup(e);driveInput();assert.equal(b.inp.gas,0);
 opts.touch=true;for(let id=0;id<10;id++){save.track=id;assert(trackPage().length>500);race=raceCreate(car(),id,'single',1,true);assert(touchControls().includes('data-key="D"'));W=900;H=450;hudDraw(race)}
 loseFocus();assert(paused&&!held.size);reset()
});
test('TUT-01..04 school transitions',()=>{
 for(let l=0;l<4;l++){
  lessonStart(l);page='drive';let b=race.me;
  function advance(){step(b);updateLesson()}
  if(l==0){b.inp.gas=.5;for(let j=0;j<8;j++)advance();b.inp.full=1;b.inp.gas=1;advance();b.inp.brake=1;for(let i=0;i<25;i++)advance();updateLesson('cam')}
  if(l==1||l==3){for(let key of courseKeys[l].slice(0,l==1?7:5)){selectGear(b,key);updateLesson()}
   if(l==3){b.inp.gas=1;for(let j=0;j<300;j++)advance();b.inp.brake=1;advance()}}
  if(l==2){b.inp.clutch=1;selectGear(b,'up');updateLesson();b.inp.clutch=0;for(let i=0;i<110;i++)advance();assert(b.stall);resetAction(false);b.inp.clutch=1;selectGear(b,'up');updateLesson();b.inp.gas=.5;b.inp.clutch=0;for(let i=0;i<350&&lessonStep===4;i++)advance();b.inp.clutch=1;selectGear(b,'up');updateLesson()}
  assert.equal(page,'lessonEnd',l+' step '+lessonStep)
 }
 for(let j of [4,5]){lessonStart(j);action('nextBrief');action('nextBrief')}
 assert.equal(save.school,63);reset()
});
test('ECO-01..07 / QDS / RAC-01..07 / SAV-01..04',()=>{
 let totalCost=frames.reduce((n,p)=>n+p.price,0)+Object.values(parts).filter(p=>p.slot!='wing'&&p.slot!='nos').reduce((n,p)=>n+p.price,0);
 assert.equal(parts.wing1.price+parts.nos1.price,8800);
 let total=0;for(let i=0;i<60;i++){let [,v]=payout(1+i%6,i%5,i%3==0,i%6==0,i<10,1);total+=v}
 let games=Math.ceil((totalCost-500)/(total/60));console.log('economy',totalCost,round(total/60),games);assert(games>=50&&games<=70);
 for(let i=0;i<4;i++){let r=raceCreate(car(),1,'single',i);assert(r.all.length>=8);assert.equal(r.me.q.mass,1303);assert.equal(r.diff,i)}
 for(let i=0;i<6;i++){opts.quality=i;resize();assert(glCanvas.width>0)}
 for(let i=0;i<5;i++){begin(tour[i],'cup');race.countdown=0;race.me.s=race.road.finish+.1;race.me.lap=race.road.laps-1;race.me.cp=race.road.nCP*race.road.laps;tick(race);assert.equal(race.over,'finish');finish();assert(page=='results');let pts=save.points;finish();assert.equal(save.points,pts);leaveRace()}
 assert(save.series===null);assert.equal(save.races,5);
 save.points=0;begin(1,'single');race.over='busted';finish();assert.equal(save.points,0);leaveRace();
 go('fix');car().damage.eng=100;action('repair:free');assert(car().damage.eng<=35);reset()
});

test('ECO/GAR purchases, sale, EV kit, gearbox swaps, AWD, cross-car inventory and anti-lockout',()=>{
 reset();let c=car();save.points=75000;go('store');group='frame';selected=1;chooseBuy(false);action('ok');let alt=car();assert.equal(save.points,62500);assert(alt.frame==1&&save.cars.length==2);
 assert(install(alt,2)&&install(alt,4));assert.equal(needed(alt),'');alt.drive='AWD';alt.t.split=65;assert.equal(config(alt).front,.65);assert(!install(c,4));migrate(copy(save));
 go('store');group='eng';selected='m4';chooseBuy(true);action('ok');assert(alt.gear.eng=='m4'&&!alt.gear.box);assert.equal(needed(alt),'缺少变速箱');
 for(let id of ['g7','b1','u1']){selected=id;chooseBuy(true);action('ok')}
 assert.equal(needed(alt),'');assert.equal(config(alt).ev,true);assert(!install(alt,4));assert(!reason(c,parts.g1));assert(estimate(alt).kw==250);
 alt.damage.eng=66;wearOut(alt);const old=alt.refs.eng;detach(alt,'eng');assert(install(c,old));assert.equal(c.damage.eng,66);
 go('inventory');const value=save.points;action('sell:'+save.id);if(modal.open)action('cancel');assert.equal(save.points,value);
 recoverCar();assert(!needed(car()));assert.equal(car().gear.eng,'e0');migrate(copy(save));reset()
});
test('RAC partial barricade collision, arrest, clean practice and zero-cost retry',()=>{
 reset();let r=raceCreate(car(),1,'single',3);assert.equal(r.blocks.length,4);let z=r.blocks[0];r.countdown=0;r.me.s=z.s-1;r.me.x=z.side*(z.edge+1);r.me.v=19;tick(r);assert(z.broken&&r.me.damage.body>0);
 let a=raceCreate(car(),1,'single',1);a.countdown=0;a.time=3;a.busted=4.5;a.police[0].s=a.me.s-7;a.police[0].x=a.me.x;tick(a);assert(a.over=='busted');
 begin(0,'practice');race.me.damage.eng=90;race.over='finish';finish();assert.equal(save.points,500);assert(!car().damage.eng);leaveRace();reset()
});
test('TUN / CHS calibration, curve caps, brake and heat degradation',()=>{
 reset();go('tune');changeTune('nm7',5000);let E=parts.e0;assert(tune.t.curve[7][1]*E.red/9550<=E.kw);
 changeTune('nm3',-50);assert(tune.t.curve[3][1]===0);tuneAction('smooth');tuneAction('applyTune');assert.deepEqual(car().t,tune.t);
 let heat=driver(car());heat.temp=140;heat.inp.gas=1;run(heat,20);assert(heat.damage.eng>0&&heat.limp);
 let c=driver(car());c.v=30;c.bTemp=670;c.inp.brake=1;run(c,40);assert(c.damage.brk>0);
 let e=driver(makeCar(1,'e6','g0'));e.inp.gas=1;run(e,600);assert(e.damage.box>0);
 let v=copy(save);v.cars[0].refs.eng='1';assert.throws(()=>migrate(v));reset()
});
test('v1.1 MT keyboard, clutch, calibrated runs and migration',()=>{
 reset();
 let key=(code,type='keydown',key='',location=0)=>keyEvent({code,type,key,location,preventDefault(){}});
 for(let id of ['g1','g2']){
  let c=makeCar(0,'e0',id);race=raceCreate(c,0,'practice',1);page='drive';let b=race.me;
  for(let pad of ['Digit','Numpad'])for(let clutch of [true,false]){
   b.a.autoClutch=clutch;if(!clutch)key('ShiftLeft');
   for(let i of [1,3,2,5,4,6,7,8,0]){
    let prev=b.n;key(pad+i);assert.equal(b.n,i>b.q.g.n?prev:i);key(pad+i,'keyup')
   }
   if(!clutch)key('ShiftLeft','keyup')
  }
  b.a.autoClutch=true;key('','keydown','End',3);assert.equal(b.n,1);key('','keyup','End',3);
  key('','keydown','3');assert.equal(b.n,3);key('','keyup','3');key('Digit0');key('Digit0','keyup');
  b.a.autoClutch=false;key('Digit1');key('Digit1','keyup');assert.equal(b.n,0);assert(b.damage.box>0);clearInput();
  for(let i=0;i<7;i++){
   let c=makeCar(i>4?1:0,'e'+i,id),res=estimate(c);assert(res.time>3.5&&res.time<13&&res.changes.length>=1);
   assert(res.changes.every((v,i)=>!i||v>res.changes[i-1]+10));
  }
 }
 reset();let i=acquire('g2');install(car(),i);save.version=2;save.best[0]=52;car().t.ratios=parts.g6.ratios.slice();let s=migrate(copy(save));
 assert(s.cars[0].t.ratios.length==6&&s.legacyBest[0]==52&&!s.best[0]);reset()
});
test('v1.1 4AT dual drive profiles and manual override',()=>{
 reset();let c=car();install(c,acquire('g9'));assert.equal(c.t.fd,4.09);
 install(c,acquire('m1'));assert(c.gear.box=='g9'&&c.t.fd==5.16);install(c,acquire('b0'));install(c,acquire('u0'));assert(!needed(c));migrate(copy(save));
 let b=driver(c);selectGear(b,'M');selectGear(b,'4');assert.equal(b.n,4);b.v=45;selectGear(b,'1');assert(b.n==4);assert.equal(b.mode,'M');
 install(c,1);assert.equal(c.gear.box,'g9');assert(c.t.fd==4.09&&!c.gear.bat);migrate(copy(save));
 for(let i=0;i<5;i++){
  let v=makeCar(1,'m'+i,'g9');fit(v,'b1');fit(v,'u1');let x=driver(v);x.inp.gas=1;run(x,4000);assert.equal(x.n,4);assert(!x.damage.box);let soc=x.soc;x.inp.gas=0;x.inp.brake=.6;run(x,80);assert(x.soc>soc)
 }reset()
});
test('v1.1 all 16 road surfaces, 30 navigable ramps and returns',()=>{
 reset();
 for(let r of roads){
  let measured=0;assert(r.lapLen>=10000&&r.lapLen<=30000);
  for(let i=0;i<r.pts.length;i++){
   let a=r.pt(i),p=r.pt(i+1);measured+=hypot(p.x-a.x,p.y-a.y,p.z-a.z);
   assert(a.w>=3.76&&abs(a.k)<.04&&abs(a.grade)<.15);
   if(a.alt)assert(abs(a.alt.k)<.03&&a.alt.m>.7&&a.alt.m<1.35)
  }
  assert(abs(measured-r.len)<1);
  if(r.id){assert(r.forks.length==2&&r.forks.some(f=>f.diff>20)&&r.forks.some(f=>f.diff< -20))}
 }
 let tested=0;
 for(let r of roads.slice(1))for(let f of r.forks){
 let b=driver(makeCar(),{...assists,brake:true,steer:false},f.start-200,0),race={me:{s:0},time:0,road:r,blocks:[],all:[b],diff:1};b.seq=0;b.takeExit=true;b.lane=0;b.kind='ai';b.v=21;b.n=2;
 let alt=0,leaving=0,hit=0;
 for(let i=0;i<14000&&b.s<f.end+185&&b.alive;i++){if(i%4==0)bot(b,race);race.time+=.01;step(b,r);if(b.branch)alt++;else if(alt)leaving++;if(b.impact>1)hit++}
 assert(alt>1000&&leaving>100&&!b.branch&&!hit&&abs(b.x)<r.sample(b.s).w);
 tested++;
 for(let dir of [1,-1]){
  let a=dir>0?f.start:f.end,l=r.sample(a),x=f.side*(l.w+verge+f.extra*.5),b=driver(makeCar(),{...assists},a-.1*dir,x);
  b.v=dir*18;step(b,r);assert.equal(b.branch,f.id);assert(abs(b.x)<.03);
  let origin=r.pos(a,x),next=r.pos(b.s,b.x,0,b.branch);assert(hypot(...sub(origin,next))<.35);
  respawn(b);assert(b.branch==f.id&&b.x==0);
  b.s=(dir>0?f.end:f.start)-.1*dir;b.v=dir*18;step(b,r);assert.equal(b.branch,0);assert(b.x*f.side>r.sample(b.s).w)
 }
}
 assert.equal(tested,30)
});
test('v1.1 28 engine calibrations, non-compounding changes, garage persistence',()=>{
 reset();
 for(let i=0;i<7;i++){
  let e=parts['e'+i],c=makeCar(1,e.id,'g5'),curve=JSON.stringify(e.curve),last=0;
  for(let n=0;n<4;n++){
   let d=stageData(e,n);Object.assign(c.t,d);assert.equal(stageNo(e,c.t),n);
   let q=config(c),p=peak(q);assert(p.nm>last&&p.nm<=e.cap&&p.kw<=e.kw);last=p.nm;
   for(let [rpm,v] of d.curve)assert(v>=0&&v<=e.cap&&v*rpm/9550<=e.kw+.01)
  }
  assert.equal(JSON.stringify(e.curve),curve)
 }
 go('tune');let prev=copy(car());action('stage:3');assert.equal(stageNo(parts.e0,tune.t),3);assert.deepEqual(car(),prev);
 action('stage:1');let target=copy(tune.t);action('stage:2');action('stage:1');assert.deepEqual(tune.t,target);
 changeTune('nm5',95);assert.equal(stageNo(parts.e0,tune.t),-1);action('stage:3');action('applyTune');
 assert.equal(stageNo(parts.e0,migrate(copy(save)).cars[0].t),3);reset()
});
test('v1.1 5 motors / 2 transmissions, full-power range, 4AT reconfiguration, inventory conversion',()=>{
 reset();let line=[100,120,150,200,250];
 assert.deepEqual(Object.values(parts).filter(p=>p.ev).map(e=>e.kw),line);
 for(let i=0;i<5;i++){
  let m='m'+i;
  for(let g of ['g7','g9']){
   let c=makeCar(1,m,g);fit(c,'b1');fit(c,'u1');let q=config(c);assert.equal(peak(q).kw,line[i]);assert(q.g.limit>=q.e.tor);
   fit(c,'b0');fit(c,'u0');let base=config(c);assert.equal(peak(base).kw,round(min(line[i],base.bat.max*base.ecu.eff*base.e.eff)))
  }
  reset();let c=car(),item=acquire(m);assert(install(c,item));install(c,acquire('g7'));install(c,acquire('u0'));install(c,acquire('b0'));
  save.version=2;c.t.power=[80,100,120,150,200][i];c.t.tor=180+i*50;
  let next=migrate(copy(save));assert.equal(next.items[item].part,'m'+max(0,i-1));assert.equal(next.cars[0].t.power,[100,100,120,150,200][i])
 }
 reset();let c=car();install(c,acquire('g9'));install(c,acquire('m3'));detach(c,'eng');install(c,1);assert.equal(c.t.fd,4.09);reset()
});
test('1.1.1 EV-first four speed, mode selection, power limits and saved gearsets',()=>{
 reset();
 for(let j=0;j<5;j++){
  let c=makeCar(1,'m'+j,'g9');fit(c,'b1');fit(c,'u1');
  let q=config(c);assert(q.g.limit==650&&q.g.eDrive&&q.g.effByGear.length==4);
  let start=driver(c);start.inp.gas=.5;run(start,20);assert.equal(start.n,2);
  let hill=driver(c);hill.inp.gas=.5;
  for(let k=0;k<12;k++)step(hill,{...straight,sample:()=>({w:6,k:0,grade:.09,m:1,L:0,R:0}),crossing(){}});assert.equal(hill.n,1);
  let first=[];
  for(let mode of ['D','S']){
   let b=driver(c);selectGear(b,mode);b.inp.gas=1;step(b);assert.equal(b.n,1);
   let log=[1],revs=[];
   for(let i=0;i<4000;i++){
    let old=b.n;step(b);assert(b.rpm*b.torque/9550<=q.e.kw+.0001);
    if(b.n!=old){log.push(b.n);revs.push(b.v*3.6)}
   }
   assert.deepEqual(log,[1,2,3,4]);assert(!b.damage.box);first.push(revs[0]);
   if(mode=='D')assert(abs(shiftAt(q,0)-revs[0])<.5)
  }
  assert(first[0]<first[1]);
  let b=driver(c);selectGear(b,'M');selectGear(b,'4');b.v=120/3.6;run(b,8);assert.equal(b.n,4);assert(b.rpm<5400);
  selectGear(b,'D');b.inp.gas=1;run(b,9);assert.equal(b.n,4)
 }
 for(let j=0;j<7;j++){
  let c=makeCar(j>4?1:0,'e'+j,'g9'),q=config(c);assert(q.g.adapter&&!q.g.eDrive&&q.g.limit==650&&q.g.eff<electricFour.eff);assert(estimate(c).time>0)
 }
 for(let ev of [true,false]){
  reset();let c=car();assert(install(c,acquire('g9')));
  if(ev){assert(install(c,acquire('m1')));install(c,acquire('b0'));install(c,acquire('u0'))}
  save.version=3;c.t.ratios=ev?[2.78,1.79,1.29,.98]:[2.85,1.58,1,.72];
  let u=migrate(copy(save));assert.deepEqual(u.cars[0].t.ratios,electricFour.ratios);
  c.t.ratios[0]=3.11;c.t.fd=4.22;let z=migrate(copy(save));assert.equal(z.cars[0].t.ratios[0],3.11);assert.equal(z.cars[0].t.fd,4.22);
  go('tune');action('section:1');assert(ui.innerHTML.includes(ev?'电机直连':'燃油适配'))
 }
 reset()
});
test('v1.2 handbrake, release, lesson, angle and a clean drift through all six turns',()=>{
 reset();W=1280;H=720;
 for(let c of [makeCar(),makeCar(1,'e4','g5'),makeCar(2,'e4','g5'),makeCar(0,'e0','g1'),makeCar(1,'m4','g9')]){
  if(c.gear.eng=='m4'){fit(c,'b1');fit(c,'u1')}
  for(let dir of [-1,1]){
   let b=driver(c);b.n=2;b.v=17;let peak=0;
   for(let j=0;j<145;j++){
    b.inp.hand=j<43?1:0;b.inp.steer=dir*(j<43?1:j<63?-1:0);b.inp.gas=j<43?0:.5;step(b);
    if(j==25){assert(b.wheels[0].omega>0&&b.wheels[2].omega===0)}
    peak=max(peak,b.slide.angle*dir)
   }
   assert(peak>10&&peak<37);assert(b.slide.best>5&&b.slide.caught===1&&abs(b.slide.angle)<4);assert(b.wheels[2].omega>0)
  }
 }
 let b=driver(makeCar());b.v=16;b.inp.hand=1;for(let i=0;i<220;i++)step(b);
 assert(!b.slide.live&&!b.slide.caught&&abs(b.slide.angle)<1);
 let pins=sectorRoad(roads[3],0).turns.filter(t=>t.pin);assert(pins.length===6);
 for(let turn of pins)for(let c of [makeCar(),makeCar(1,'e4','g5'),makeCar(2,'e4','g5')]){
  let r=raceCreate(c,3,'practice',1,false,{...assists,brake:true},0,0),b=r.me;
  b.s=b.prevS=turn.start-1;b.v=17.8;b.n=2;r.countdown=0;
  for(let j=0;j<1800&&b.s<turn.end+30;j++){
   b.inp.hand=j<39?1:0;b.inp.steer=(j<39?1:j<53?-1:0)*turn.dir;b.inp.gas=j<39?0:.6;tick(r)
  }
  assert(b.slide.caught&&b.slide.best>5&&b.s>turn.end&&!b.damage.body)
 }
 lessonStart(6);page='drive';b=race.me;let r=race;
 for(let i=0;i<770&&lessonStep==0;i++){b.inp.gas=.5;tick(r);updateLesson()}
 assert.equal(lessonStep,1);
 for(let i=0;i<150&&page=='drive';i++){
  b.inp.hand=Number(i<43);b.inp.gas=i<43?0:.5;b.inp.steer=i<43?1:i<63?-1:0;tick(r);updateLesson()
 }
 assert.equal(page,'lessonEnd');assert.equal(save.school,64);reset()
});
test('v1.2 migration and bilingual preference, full time trials and personal records',()=>{
 reset();let v=copy(save);v.version=4;v.best[3]=927;v.best[1]=744;delete v.hillBest;delete v.hill;delete v.stage;
 let m=migrate(v);assert(!m.best[3]&&m.oldRidge==927&&m.best[1]==744);
 action('lang:1');assert(ui.innerHTML.includes('Mountain run'));restore();assert(english());
 action('lang:0');assert(!english());action('openPass');assert(mode=='pass'&&ui.innerHTML.includes('六折上山'));
 for(let k of Object.keys(passes))for(let index=0;index<3;index++){
  save.stage=index;save.hill=+k;let initial=save.points,r=race=raceCreate(car(),+k,'pass',1,false,{...assists,brake:true},index,0),b=r.me;
  assert(b.s===r.road.start&&r.all.length===1&&r.road.finish>r.road.start);
  b.inp.gas=1;
  for(let j=0;j<40000&&!r.over;j++)tick(r);
  assert.equal(r.over,'finish');assert(b.cp===r.road.nCP+1);finish();
  assert.equal(save.hillBest[k+'-'+index],r.time);assert(save.points===initial+result.points&&result.points>0&&!car().damage.body&&!save.races);
  leaveRace()
 }
 assert(Object.keys(migrate(copy(save)).hillBest).length===12);reset()
});
test('v1.3 climb profiles, ramp continuity, lane tapers and assisted descents',()=>{
 for(let r of roads){
  let last=0,lanes=r.lanes[0];
  for(let t of r.tapers){
   assert(t.at>last+400&&t.from===lanes&&abs(t.to-t.from)===1);
   for(let p of r.pts)if(abs(p.s-t.at)<t.half){
    assert(!p.zone&&!p.f&&!p.apron&&abs(p.k)<.008);
    assert(p.lanes>=min(t.from,t.to)&&p.lanes<=max(t.from,t.to))
   }
   last=t.at;lanes=t.to
  }
  assert(lanes==r.lanes[0]);
  for(let p of r.pts)if(p.alt){
   assert(Number.isInteger(p.lanes)&&abs(p.alt.grade)<.15);
   if(p.s===p.f.start||p.s===p.f.end)assert(p.y===p.alt.y&&p.grade===p.alt.grade)
  }
  if(!passes[r.id])continue;
  let line=r.pts.filter(p=>p.s<r.lapLen);
  assert(line.reduce((a,p)=>a+abs(p.grade),0)/line.length>.07);
  assert(line.every((p,j)=>abs(p.grade-r.pt(j-1).grade)<.004));
  for(let i=0;i<3;i++){
   let q=raceCreate(makeCar(),r.id,'pass',1,false,{...assists,steer:true,brake:true,steering:0},i,0),b=q.me;
   if(!i)assert(q.road.delta>220);
   if(r.id===3&&!i)assert(q.road.delta>450);
   b.inp.gas=1;
   for(let n=0;n<42000&&!q.over;n++){tick(q);assert(!b.impact&&b.s>=q.road.start-.05)}
   assert.equal(q.over,'finish')
  }
 }
});
test('v1.4 traffic, time targets, both classes, replay persistence and one payout per run',()=>{
 reset();
 let legacy=copy(save);legacy.version=5;legacy.hillBest={'3-2':187};
 delete legacy.ghosts;delete legacy.openBest;delete legacy.settings.hillTraffic;delete legacy.settings.ghost;
 let upgraded=migrate(legacy);
 assert.equal(upgraded.hillBest['3-2'],187);assert.equal(upgraded.settings.hillTraffic,1);assert(upgraded.settings.ghost);
 for(let road of roads){
  for(let mode of ['single','practice','cup']){
   let r=raceCreate(car(),road.id,mode,1);
   assert.equal(r.open,road.id>0);assert.equal(r.traffic.length>0,road.id>0);
   if(!road.id)continue;
   assert(r.traffic.every(o=>abs(o.x)<road.sample(o.s).w&&o.leader!==o));
   assert.equal(r.traffic.some(o=>o.dir<0),opposingTraffic(road.id));
   assert(!r.field.some(o=>o.kind==='traffic'));assert(!r.traffic.some(o=>o.kind!=='traffic'));
   for(let i=0;i<420;i++)tick(r);
   for(let o of r.traffic)assert((o.s-o.prevS)*o.dir>0)
  }
 }
 action('practiceTraffic:0');assert(!raceCreate(car(),4,'practice',1).traffic.length);action('practiceTraffic:1');
 const complete=(id,j,open,penalty)=>{
  let r=race=raceCreate(car(),id,'pass',1,false,{...assists,brake:true},j,open),initial=save.points;
  r.me.inp.gas=1;r.penalty=penalty;
  for(let k=0;k<44000&&!r.over;k++)tick(r);
  assert.equal(r.over,'finish');assert.equal(r.field.length,1);assert.equal(r.police.length,0);
  assert.equal(r.open,!!open);
  // The driver can stay behind slower traffic for the whole stage.
  // A deliberate clean pass and a same-lane approach are checked separately.
  if(open){assert(!r.me.damage.body);assert(r.passes>0||r.me.guide.lead)}
  finish();assert(save.points===initial+result.points&&result.points>0);
  assert.equal(save.points-initial,Object.values(result.items).reduce((a,b)=>a+b));
  let p=save.points;finish();assert.equal(p,save.points);assert.deepEqual(car().damage,{});
  let t=r.trial;
  assert(validGhost(t.slot,save.ghosts[t.slot],save));
  if(t.pb){
   let q=replayAt(r,33);assert(q.pos.every(Number.isFinite)&&q.s>r.road.start&&Number.isFinite(t.delta))
  }
  return r
 };
 for(let open of [0,1])for(let k of Object.keys(passes))for(let i=0;i<3;i++){
  let r=complete(+k,i,open,0);assert(result.record);assert(result.items['首次完赛']===250);leaveRace()
 }
 assert.equal(save.hillRuns,24);
 let str=JSON.stringify(save);assert(str.length<1000000);let back=migrate(JSON.parse(str));
 assert.equal(Object.keys(back.ghosts).length,24);assert.equal(back.points,save.points);
 let slower=complete(3,1,1,3);
 assert(!result.record&&abs(slower.trial.delta-3)<.01);assert(!result.items['首次完赛']&&!result.items['干净驾驶']);
 action('nextRun');assert.equal(save.stage,2);assert.equal(save.hill,3);assert.equal(mode,'pass');
 let key='3-1';save.openBest[key]+=5;delete save.ghosts['1'+key];
 complete(3,1,1,0);assert(result.record&&result.items['刷新个人最佳']===90);leaveRace();
 let old=save.points;race=raceCreate(car(),6,'pass',1);race.over='dnf';finish();assert.equal(save.points,old);assert.equal(result.points,0);leaveRace();
 let v=copy(save);v.ghosts['13-1'].samples[5]=9999;assert(!migrate(v).ghosts['13-1']);assert.equal(migrate(v).points,save.points);
 assert.equal(medalRank(196,trialTargets(3,0,0)),3);assert.equal(medalRank(196.01,trialTargets(3,0,0)),2);
 console.log('24 stage records and ghosts',str.length,'bytes, balance',old);reset()
});
