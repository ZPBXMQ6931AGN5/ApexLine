test('1.8 / combined touch input, independent handbrake, cancel & preferences',()=>{
 reset();assert.equal(opts.steering,2);assert(!opts.buttons);
 const saved=copy(save);saved.settings.steering=0;assert.equal(migrate(saved).settings.steering,0);
 page='drive';race=raceCreate(car(),0,'practice',1);opts.touch=true;
 const fake=k=>({dataset:{key:k},classList:{add(){},remove(){}},getBoundingClientRect(){return {left:10,top:10,width:160,height:160}}});
 let stick=fake('stick'),hand=fake('hand');
 let point=(el,i,x,y)=>({target:{closest:()=>el},pointerId:i,clientX:x,clientY:y,preventDefault(){}});
 controlDown(point(stick,71,90,90));driveInput();let i=race.me.inp;
 assert(!i.gas&&!i.brake&&!i.steer);
 controlMove(point(stick,71,117,30));driveInput();assert(i.gas===1&&i.steer>0&&i.steer<1&&!i.hand);
 controlDown(point(hand,72,400,90));driveInput();assert(i.gas===1&&i.hand);
 controlMove(point(stick,71,1,148));driveInput();assert(i.steer===-1&&!i.gas&&i.brake===1&&i.hand);
 releaseTouch({pointerId:71,type:'pointercancel'});driveInput();assert(!i.gas&&!i.steer&&!i.brake&&i.hand);
 releaseTouch({pointerId:72,type:'pointerup'});driveInput();assert(!i.hand&&!fingers.size);
 opts.buttons=true;assert(touchControls().includes('data-key="gas"'));reset()
});
test('1.8 / tyre state, axle bias, fuel mass, pit service, airborne and roll recovery',()=>{
 reset();let r=raceCreate(car(),0,'endurance',1),b=r.me;b.inp.gas=1;
 let mass=b.runningMass;run(b,1300);
 assert(b.fuel<b.tank&&b.runningMass<mass&&b.wheels.every(w=>w.heat>26&&w.psi>0&&w.wear>0));
 b.wheels[0].heat=131;b.wheels[0].wear=64;
 startService(r,b);for(let i=0;i<1002&&b.pitting;i++)pitClock(r,b);
 assert.equal(b.fuel,b.tank);assert.equal(b.wheels[0].wear,0);assert(!b.pitting);
 b.fuel=0;b.v=0;step(b);assert(!b.alive);
 b=driver(makeCar());b.q.front=1;
 for(let [j,w] of b.wheels.entries())w.limit=j?4000:250;
 b.q.t.diff=0;axleDrive(b,5400);assert.equal(b.wheels[0].drive,b.wheels[1].drive);
 let open=b.wheels[1].drive;
 b.q.t.diff=1;axleDrive(b,5400);assert(b.wheels[1].drive>open*2);
 b.q.t.diff=2;b.steer=.3;b.v=25;let prev=b.wheels[1].drive;axleDrive(b,5400);assert(b.wheels[1].drive!==prev);
 b=driver(makeCar());b.heave=2;b.vz=-1;step(b);assert(b.airborne&&b.wheels.every(w=>!w.load));
 run(b,120);assert(!b.airborne&&b.damage.sus>0);
 b=driver(makeCar());bodyImpulse(b,3,30);
 let roll=0;for(let i=0;i<400;i++){step(b);roll=max(roll,abs(b.roll))}
 assert(roll>1.5&&!b.flipped&&abs(b.roll)<.1);
 let ev=driver(makeCar(1,'m4','g9'));assert.equal(ev.tank,0);reset()
});
test('1.8 / wet slipstream, crosswind, tunnels, near and damaged traffic',()=>{
 reset();let r=raceCreate(car(),1,'practice',1,false,assists,0,1),b=r.me,o=r.traffic[0];
 r.tick=1;b.v=o.v=30;o.s=b.s+26;o.x=b.x;o.dir=1;r.road={...r.road,wet:1};
 climateStep(r);assert(b.draft>.25&&b.sprayMist>0&&r.film>0);
 b.s=62;localAir(b,{zone:'B'},r.road);assert(abs(b.wind)>0&&b.film>0);
 localAir(b,{zone:'T'},r.road);assert(!b.wind&&!b.film);
 moveTraffic(r);assert(o.detailed);o.damage.body=100;moveTraffic(r);assert(!o.alive);
 o.outAt=0;r.time=40;b.s=o.s+130;moveTraffic(r);assert(o.removed);reset()
});
test('1.8 / GPX, stage continuity, split timing, flying lap, no seam',()=>{
 reset();let a=readPackage('RidgeLink.map',ridgeRaw),g=readPackage('Summit.gpx',gpxRaw);
 mountMap(a);mountMap(g);
 try{
  let road=roads[16],last=road.sample(road.len);
  assert(road.point&&abs(last.y-310)<.001&&last.z>2500&&road.sample(-15).z<0);
  assert(abs(road.sample(470).bank-.0875)<.001&&road.sample(0).w>road.sample(1300).w);
  assert(roads[17].mod.lines===false&&last.margin===2.8);
  assert.equal(roads[32].altitude,3310);assert.equal(roads[32].sample(roads[32].len).y,160);
  assert.throws(()=>readPackage('x.gpx','<!DOCTYPE gpx><gpx/>'));
  let invalid=JSON.parse(ridgeRaw);invalid.tracks[1].next='0';
  assert.throws(()=>readPackage('x.map',JSON.stringify(invalid)));
  for(let id of [16,26]){
   let r=raceCreate(car(),id,'practice',1,false,assists,0,0),b=r.me;
   b.v=20;b.n=3;b.fuel=7;r.countdown=0;let elapsed=0;
   for(let i=0;i<32&&!r.over;i++){
    b.s=r.road.checkpoint(b.cp)-.03;r.time+=15;tick(r);
    if(id===26&&b.lap===1&&!elapsed)elapsed=b.launchAt
   }
   assert.equal(r.over,'finish');assert(r.me===b&&b.fuel<=7&&b.v>16);
   if(id===16){assert(r.id===17&&r.origin===16&&r.sectors.length===6&&b.alt>3559)}
   else assert(elapsed>0&&eventTime(r)===r.time-elapsed&&r.sectors.length===3);
   assert(sectorResults(r).includes('S2'))
  }
  let prev=Geo.prototype.upload;
  try{
   Geo.prototype.upload=function(ins){assert(this.arr.every(Number.isFinite)&&(!ins||ins.every(Number.isFinite)));return {}};
   for(let id of [16,17,26,32]){
    let t=roads[id],f=groundField(t);
    for(let j=0;j<t.pts.length-1;j+=32)sector(t,j,min(j+32,t.pts.length),f)
   }
  }finally{Geo.prototype.upload=prev}
 }finally{dropMap(g);dropMap(a);reset()}
});
test('1.8 / 127.5 km partition, local sampling and rolling cache',()=>{
 let map=readPackage('long.map',JSON.stringify({format:'apex.map',version:1,id:'alpine',name:'Long',tracks:[{
  code:'0',name:'Spine',length:127500,topology:'point',points:[[0,0],[0,68000],[5500,127500]],
  height:[[0,0],[127500,2550]],widths:[[0,8],[127500,10]],bank:[[0,1],[127500,-1]]
 }]}));
 mountMap(map);
 try{
  assert.equal(map.tracks[0].distance,127500);assert.equal(map.tracks.length,3);
  let r=raceCreate(car(),16,'single',1),b=r.me;b.v=30;b.n=4;r.countdown=0;
  for(let j=0;j<150&&!r.over;j++){b.s=r.road.checkpoint(b.cp)-.001;tick(r)}
  assert(r.id===18&&r.over==='finish'&&b.alt>2549&&roadCache.size<=2)
 }finally{dropMap(map);reset()}
});

test('1.8 / tablet and phone HUD keeps alerts left and shows altitude with distance',()=>{
 reset();let demo=readPackage('RidgeLink.map',ridgeRaw),oldSize=[W,H],prevText=hudText;mountMap(demo);
 try{
  opts.touch=true;page='drive';race=raceCreate(car(),16,'practice',1);assert.equal(race.me.alt,3120);
  const capture=[];hudText=(...args)=>{capture.push(args);return prevText(...args)};
  for(let dims of [[896,414],[1024,472],[1366,1024],[740,360],[2048,943],[844,390],[667,375],[1280,720]]){
   [W,H]=dims;
   for(let tel of [false,true]){
    opts.tel=tel;warn(race.me,'TestWarning',2);capture.length=0;hudDraw(race);
    let msg=capture.find(a=>a[0]=='TestWarning');
    assert(capture.some(a=>String(a[0]).includes('ALT')&&String(a[0]).includes('km')));
    assert(msg&&msg[1]*hudScale<W*.34&&msg[2]*hudScale<H*.39)
   }
  }
 }finally{hudText=prevText;[W,H]=oldSize;dropMap(demo);reset()}
});
