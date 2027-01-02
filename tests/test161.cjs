// Real road geometry, inputs and 100 Hz vehicle dynamics. No rendering needed.
test('1.6.1 / marked lane centres, tapers, manual priority and handover',()=>{
 reset();
 for(let n=1;n<=5;n++){
  let l=laneFrame({w:1.9*n,lanes:n});
  for(let j=0;j<n;j++){
   let x=3.8*(j+.5-n*.5);
   assert(abs(lanePoint(l,laneSlot(l,x))-x)<1e-6)
  }
 }
 for(let road of roads)for(let t of road.tapers){
  let start=laneFrame(road.sample(t.at-t.half));
  for(let j=-round(start.left);j<round(start.right);j++){
   let last=lanePoint(start,j);
   for(let s=t.at-t.half;s<=t.at+t.half+1;s++){
    let p=road.sample(s),x=lanePoint(laneFrame(p),j);
    assert(abs(x-last)<.1&&abs(x)<p.w-1.65);last=x
   }
  }
 }
 let road=roads[0];
 for(let x of [-6,-2,2,6]){
  let b=driver(makeCar(),{...assists},0,x);b.v=27;b.n=3;
  for(let i=0;i<500;i++){step(b,road);assert(abs(b.x-x)<.2);assert.equal(b.gas,0)}
  assert.equal(b.guide.number,(x+6)/4+1)
 }
 for(let dir of [-1,1]){
  let b=driver(makeCar(),{...assists},0,2*dir);b.v=25;b.n=3;
  for(let j=0;j<400;j++){
   b.inp.steer=j<25?dir:0;step(b,road);
   if(j<25){assert.equal(b.guide.state,'manual');assert.equal(b.guide.blend,0)}
   if(j==25)assert(b.guide.blend<.05)
  }
  assert(abs(b.x-6*dir)<.28&&!b.damage.body);
  for(let input of [.02,.18,.65,1]){
   b.inp.steer=-dir*input;
   assert.equal(steerAid(b,road,road.sample(b.s),.1,DT),b.inp.steer*.1)
  }
  b.inp.steer=0;b.a.steer=false;b.h=.08;
  assert.equal(steerAid(b,road,road.sample(b.s),.1,DT),0);
  b.a.steer=true;b.v=-5;b.n=-1;
  assert.equal(steerAid(b,road,road.sample(b.s),.1,DT),0)
 }
 let publicRoad=roads[3],p=publicRoad.sample(0);
 let b=driver(makeCar(),{...assists},0,-p.w/2);b.v=20;
 step(b,publicRoad);assert.equal(b.guide.state,'opposite');assert.equal(b.steer,0);
 respawn(b,publicRoad);assert(b.x>1.8&&b.prevX===b.x&&b.guide.slot===null);
 let r=raceCreate(makeCar(),0,'drag',1);r.me.x=-1.3;respawn(r.me,r.road);
 assert.equal(r.me.x,-3.55);assert.equal(r.me.prevX,-3.55);
 for(let mobile of [true,false])assert(raceCreate(makeCar(),3,'single',3,mobile).me.x>0);
 reset()
});
test('1.6.1 / same-lane braking, merge prediction and a clean pass',()=>{
 reset();
 let r=raceCreate(makeCar(),0,'practice',1,false,{...assists,brake:true,steering:0},0,0),b=r.me;
 let slow={s:115,x:2,v:11,dir:1,side:1};r.traffic=[slow];
 b.n=3;b.v=31;b.inp.gas=1;
 let gap=Infinity,used=false;
 for(let j=0;j<1300;j++){
  trafficPasses(r);step(b,r.road);slow.s+=slow.v*DT;
  gap=min(gap,slow.s-b.s);used||=b.brake>.05;
  assert(abs(b.x-2)<.5)
 }
 assert(used&&gap>9&&abs(b.v-slow.v)<2&&r.passes===0);
 b.inp.gas=0;b.a.brake=false;step(b,r.road);assert(!b.brake&&!b.gas);
 slow.x=6;slow.s=b.s+24;b.v=25;slow.approach=false;
 trafficPasses(r);assert(!b.guide.lead&&slow.approach);
 slow.s=b.s-7;trafficPasses(r);trafficPasses(r);assert.equal(r.passes,1);
 let taper=roads[3].tapers.find(t=>t.from===3&&t.to===2);
 r=raceCreate(makeCar(),3,'practice',1,false,{...assists,brake:true,steering:0},0,0);b=r.me;
 b.s=taper.at-66;b.x=0;b.v=40;b.n=3;
 r.traffic=[{s:taper.at+52,x:3.14,v:12,dir:1,side:1}];
 step(b,r.road);trafficPasses(r);assert(b.guide.lead);
 step(b,r.road);assert(b.guide.follow&&b.brake>0);
 let contender=driver(makeCar(),assists,b.s+25,b.x);
 r.traffic=[];r.field.push(contender);trafficPasses(r);assert.equal(b.guide.lead.v,0);
 contender.branch=1;trafficPasses(r);assert.equal(b.guide.lead,null);
 reset()
});
test('1.6.1 / ramp entry, branch lane and return to the main road',()=>{
 let n=0;
 for(let road of roads)for(let f of road.forks){
  let p=road.sample(f.start),x=f.side*(p.w+verge+f.extra*.5);
  let b=driver(makeCar(),{...assists,brake:true},f.start-35,x);
  b.v=18;b.n=2;b.inp.gas=.65;
  let visited=false;
  for(let j=0;j<20000&&b.s<f.end+220&&b.alive;j++){
   step(b,road);if(b.branch===f.id)visited=true;
   if(b.branch&&b.guide.branch===f.id&&f.lanes===1)assert(abs(b.guide.target)<.001)
  }
  assert(visited&&!b.branch&&!b.damage.body&&b.s>f.end+200);
  assert(abs(b.x)<road.sample(b.s).w);n++
 }
 assert.equal(n,30)
});
test('1.6.1 / progressive handbrake, catch, throttle, manual countersteer and impact',()=>{
 function slide(hold,turn,gas,esc=true,crash=false){
  let b=driver(makeCar(1,'e4','g5'),{...assists,esc,brake:true});
  b.v=22;b.n=2;let peak=0,low=0,settle=0;
  for(let j=0;j<230;j++){
   b.inp.hand=+(j<hold);b.inp.steer=j<hold?1:j<hold+26?turn:0;b.inp.gas=j<hold?0:gas;
   if(crash&&j===49)hit(b,8);
   step(b);peak=max(peak,b.slide.angle);low=min(low,b.slide.angle);
   if(b.slide.angle>4)settle=j;
   if(j==25&&hold>=30)assert(b.slip>.9&&b.spinSlip<.2);
   if(j<hold||b.slide.factor)assert(!b.guide.blend&&!b.guide.braking)
  }
  return {b,peak,low,settle}
 }
 let tug=slide(12,0,0),catching=slide(43,-1,.5),power=slide(43,.6,.8),long=slide(65,-1,.5);
 assert(!tug.b.slide.caught&&tug.peak<5);
 assert(catching.peak>12&&catching.peak<long.peak&&long.peak<33);
 assert(catching.low> -4&&catching.settle+8<power.settle);
 assert(power.b.slide.best>catching.b.slide.best&&catching.b.slide.caught===1);
 let manual=slide(36,-1,.5,false);
 assert(manual.b.slide.caught===1&&manual.low> -5&&abs(manual.b.slide.angle)<3);
 let crashed=slide(43,-1,.5,true,true);assert(crashed.b.slide.invalid&&!crashed.b.slide.caught);
 reset()
});
