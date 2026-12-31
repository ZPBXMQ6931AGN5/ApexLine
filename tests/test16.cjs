test('1.6 / six licenses, debit once, import 1.5.1 and 1.6',()=>{
 reset();mode='single';go('track');
 let old=copy(save);old.version=6;delete old.unlocked;delete old.cars[0].t.incidence;
 let upgraded=migrate(old);assert.equal(upgraded.cars[0].t.incidence,8);assert.equal(upgraded.points,old.points);assert.deepEqual(upgraded.unlocked,[]);
 action('unlock:10');assert(!licensed(10));assert.equal(save.points,500);
 save.points=50000;
 for(let i=10;i<16;i++){
  assert.equal(routeCode(i),'0'+'ABCDEF'[i-10]);assert(!licensed(i));action('route:'+i);
  begin(i,'practice');assert(!race);
  let p=save.points;action('unlock:'+i);action('cancel');assert.equal(p,save.points);
  action('unlock:'+i);action('ok');assert(licensed(i));
  action('unlock:'+i);assert.equal(save.points,p-unlockCost(i));
  assert(roads[i].len>12000&&roads[i].len<30000);assert.equal(roads[i].forks.length,2);
 }
 assert.deepEqual(migrate(copy(save)).unlocked,[10,11,12,13,14,15]);
 assert.throws(()=>migrate({...copy(save),unlocked:[12,12]}));reset()
});
test('1.6 / buy, remove engine, EV conversion, aero, nitrous reservoir',()=>{
 reset();save.points=13000;go('store');group='ch';
 for(let id of ['wing1','nos1']){selected=id;chooseBuy(true);action('ok');assert.equal(car().gear[parts[id].slot],id)}
 assert.equal(save.points,4200);assert(config(car()).nos);assert.equal(car().t.incidence,8);
 let c=car(),i=c.refs.nos;c.t.incidence=13;detach(c,'eng');assert(migrate(copy(save)).cars[0].refs.nos==i);
 assert(install(c,acquire('m0')));assert(!c.gear.nos&&!owner(i));assert(reason(c,parts.nos1));assert(!config(c).nos);
 assert.equal(migrate(copy(save)).cars[0].t.incidence,13);
 function drive(n){
  let c=makeCar(1,'e6','g5');fit(c,'wing1');fit(c,'nos1');
  let b=driver(c);b.inp.gas=1;b.inp.nos=n;run(b,50);assert.equal(b.nitro,8);
  run(b,1280);return b
 }
 let a=drive(1),b=drive(0);assert(a.v>b.v+2&&a.temp>b.temp&&a.damage.box>0);assert.equal(a.nitro,0);assert.equal(b.nitro,8);
 assert(a.downforce>1000&&a.q.cd>config(makeCar(1,'e6','g5')).cd);reset()
});
test('1.6 / overrun by gear, clutch slip, thermal fade',()=>{
 function coast(n,clutch=0){let b=driver(makeCar(0,'e0','g1'));b.v=21;b.n=n;b.mode='MT';b.rpm=2900;b.inp.clutch=clutch;run(b,48);return b}
 let lo=coast(2),hi=coast(4),open=coast(2,1);assert(lo.retard>hi.retard*2.5&&hi.retard>0&&open.retard===0&&lo.v<hi.v&&hi.v<open.v);
 function brake(sport){let c=makeCar();if(sport)fit(c,'brk1');let b=driver(c);b.v=30;b.bTemp=490;b.inp.brake=1;run(b,20);return b}
 let std=brake(0),raceBrake=brake(1);assert(std.fade<.55&&raceBrake.fade>.9&&raceBrake.v<std.v);
 std.inp.brake=0;run(std,800);assert(std.bTemp<455&&std.fade>.6);
 function clutch(w){let c=makeCar(0,'e0','g1');c.damage.clutch=w;let b=driver(c);b.v=12;b.rpm=3100;b.n=2;b.mode='MT';b.inp.gas=1;run(b,180);return b}
 let good=clutch(0),worn=clutch(80);assert(worn.clSlip>.5&&good.clSlip===0&&worn.v<good.v-2&&worn.clTemp>good.clTemp+10&&worn.damage.clutch>80)
});
test('1.6 / drag lights, reaction, split and trap, payout, jump, lane DQ',()=>{
 reset();
 for(let j=0;j<3;j++){
  let p=save.points,r=race=raceCreate(car(),0,'drag',1,false,assists,j);
  assert.equal(r.field.length,2);assert.equal(r.road.finish,lengths[j]);r.countdown=0;r.me.inp.gas=1;
  for(let k=0;k<3800&&!r.over;k++)tick(r);
  assert.equal(r.over,'finish');let d=r.drag;assert(d.reaction>0&&d.sixty>d.reaction&&d.hundred>d.sixty&&r.me.trap>120);
  finish();finish();assert.equal(save.points,p+dragMoney(r.pos,r.diff,j));assert.equal(save.best['strip-'+j],r.time);
 }
 let r=race=raceCreate(car(),0,'drag',2);r.me.inp.gas=r.me.inp.brake=1;r.countdown=.15;tick(r);assert.equal(r.penalty,0);
 r.me.inp.brake=0;tick(r);tick(r);assert.equal(r.penalty,.5);
 r.me.x=-.7;r.countdown=0;tick(r);assert.equal(r.over,'lane');let p=save.points;finish();assert.equal(save.points,p);reset()
});
test('1.6 / minor contact, sustained push, heavy impact, head-on and retirement',()=>{
 reset();
 function pair(v1,v2,head=false,t=1,ofKind='ai'){
  let a=driver(makeCar()),b=driver(makeCar());
  a.kind=ofKind;b.kind='traffic';b.dir=head?-1:1;b.s=4.3;b.h=head?PI:0;
  a.v=v1;b.v=v2;bump(a,b,4.3,t);
  return [a,b]
 }
 let [f,g]=pair(15,12);assert(f.alive&&f.damage.body<2);
 let w=f.damage.body;f.v=15;g.v=12;f.x=g.x=0;bump(f,g,4.3,1.01);assert.equal(f.damage.body,w);
 let [rear]=pair(57,11);assert(rear.alive&&rear.damage.body>40);
 for(let k of ['me','ai']){
  let [a]=pair(60,19,true,1,k);assert(!a.alive&&a.damage.body==100&&a.v==0)
 }
 let barrier=driver(makeCar());hit(barrier,55);assert(!barrier.alive&&barrier.damage.body==100);
 let r=race=raceCreate(car(),2,'single',3),ai=r.field[1];r.countdown=0;hit(ai,65);tick(r);assert(ai.outAt&&!ai.finished);
 r.time+=15;tick(r);assert(ai.removed);hit(r.me,60);tick(r);assert.equal(r.over,'dnf');finish();assert.equal(save.points,500);reset()
});
test('1.6 / endurance: service restores only race wear, independent records',()=>{
 reset();let c=car();c.damage.tyre=6;c.damage.brk=9;
 let r=race=raceCreate(c,0,'endurance',1,false,assists,0),b=r.me;assert.equal(r.road.laps,3);assert.equal(eventRoad(10,'endurance',1).laps,5);
 r.countdown=0;b.s=r.road.len+.1;b.cp=r.road.nCP;b.damage.tyre=44;b.damage.brk=33;b.soc=.3;b.bTemp=480;commitDamage();togglePit();tick(r);
 assert(b.pitting&&!r.pitCall);for(let i=0;i<999;i++)tick(r);assert(b.pitting);for(let i=0;i<3;i++)tick(r);
 assert(!b.pitting&&b.soc>.98&&b.bTemp<76);assert(abs(b.damage.tyre-6)<.002&&abs(b.damage.brk-9)<.002);
 b.lap=r.road.laps-1;b.cp=r.road.nCP*r.road.laps;b.s=r.road.finish+.1;tick(r);assert.equal(r.over,'finish');finish();
 assert.equal(save.best['end-0-0'],r.time);assert(save.points>500);assert.equal(save.best[0],undefined);reset()
});
