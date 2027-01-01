// Executed in the same offline simulation and DOM harness as the core tests.
test('1.7 / steering reference, atmosphere, directional impact and repair',()=>{
 reset();
 const road=roads[0],p=road.sample(0),b=driver(car(),{...assists},0,4.9);
 b.v=23;b.n=3;
 for(let j=0;j<3;j++){
  action('steering:'+j);b.a.steering=opts.steering;
  steerAid(b,road,p,.5,DT);
  assert.equal(b.guide.state,['lane','center','inertia'][j]);
  if(!j)assert(b.guide.target>0&&b.guide.target!==b.x);
  else assert.equal(b.guide.target,j==1?0:b.x);
  b.inp.steer=-.7;assert.equal(steerAid(b,road,p,.5,DT),-.35);b.inp.steer=0;
  b.inp.hand=1;steerAid(b,road,p,.5,DT);assert.equal(b.guide.state,'slide');b.inp.hand=0
 }
 atmosphere(b,3500);assert(b.breathing>.69&&b.breathing<.71);
 race=raceCreate(car(),0,'single',1);hit(race.me,20,1,false,0,2);commitDamage();
 assert(car().crush[2]>0&&!car().crush[0]);assert.deepEqual(readProgress(saveSnapshot()).cars[0].crush,car().crush);
 race=null;action('repair:body');assert(car().crush.every(v=>!v));assert(car().damage.sus>0);
 race=raceCreate(car(),0,'practice',1);hit(race.me,25,0);commitDamage();assert(!car().crush[0]);reset()
});
test('1.7 / schema failures have no side effects',()=>{
 reset();
 const a=JSON.parse(mapRaw),c=JSON.parse(carRaw);
 let bad=o=>assert.throws(()=>readPackage('bad.map',JSON.stringify(o)));
 bad({...a,tracks:Array(17).fill(a.tracks[0])});bad({...a,tracks:[a.tracks[0],a.tracks[0]]});
 bad({...a,name:'<img>'});bad({...a,tracks:[{...a.tracks[0],height:[[0,0],[5,350]]}]});
 bad({...a,constructor:'prototype'});bad({...a,unexpected:1});bad({...a,id:'../id'});
 assert.throws(()=>readPackage('x.car',mapRaw));
 assert.throws(()=>readPackage('x.car',JSON.stringify({...c,parts:[{...c.parts[2],ratios:[2,3]}]})));
 assert.equal(roads.length,16);assert.equal(frames.length,baseFrames);assert.equal(mapPager(0,false),'')
});
test('1.7 / purchased ICE and EV builds, swap, remount, safe stock fallback',()=>{
 reset();let cp=readPackage('Snowhawk.car',carRaw),prefix='mod_snowhawk_',initial=Object.keys(parts);
 setCarPack(cp,true);
 assert.throws(()=>setCarPack(cp,true));
 assert.deepEqual(Object.keys(parts).slice(0,initial.length),initial);
 const base=copy(car().gear);
 assert(install(car(),acquire(prefix+'tires')));
 go('store');group='frame';selected=baseFrames;chooseBuy(false);action('ok');
 assert.equal(car().frame,baseFrames);
 for(let [g,key] of [['eng','r18'],['box','mt6']]){
  group=g;selected=prefix+key;chooseBuy(true);action('ok');
  assert.equal(car().gear[g],prefix+key)
 }
 let q=config(car()),a=estimate(car());assert(q.mt&&a.time>0&&a.top>140);
 let b=driver(car());b.boost=1;atmosphere(b,3500);assert(b.breathing>.8&&b.breathing<1);
 for(let k of ['damper','brakes','foil','boost','em','ed2','cell','inverter'])assert(install(car(),acquire(prefix+k)),k);
 assert(!needed(car()));assert(config(car()).ev&&!car().gear.nos);b=driver(car());atmosphere(b,3500);
 assert.equal(b.breathing,1);assert(estimate(car()).time>0);console.log('SH-1 seconds',a.time,estimate(car()).time);
 let s=saveSnapshot(),budget=save.points;
 assert.equal(s.cars.length,1);assert.deepEqual(s.cars[0].gear,base);
 setCarPack(cp,false);assert.deepEqual(initial,Object.keys(parts));
 save=readProgress(s);assert(!needed(car()));assert.equal(car().frame,0);
 setCarPack(cp,true);assert.equal(car().frame,baseFrames);assert(!needed(car()));assert.equal(save.points,budget);
 assert.equal(save.cars[0].gear.tyre,prefix+'tires');
 save=readProgress(saveSnapshot());assert.equal(car().gear.eng,prefix+'em');
 setCarPack(cp,false);reset();
 setCarPack(cp,true);
 for(let k of [prefix+'em','g7','b0','u0'])assert(install(car(),acquire(k)),k);
 assert(!needed(car()));setCarPack(cp,false);save=readProgress(saveSnapshot());
 assert(!needed(car()));assert.equal(car().gear.eng,'e0');
 setCarPack(cp,true);assert(!needed(car()));assert(config(car()).ev);
 setCarPack(cp,false);reset()
});
test('1.7 / map routing, bilingual UI, unlock, persistent package key',()=>{
 reset();mode='single';let m=readPackage('SkyRoads.map','\uFEFF'+mapRaw);
 packs.push(m);toggleMod(0);assert.equal(m.slot,1);
 go('track');action('mapPage:1');assert.equal(routeCode(save.track),'10');
 assert(trackPage().includes('mapPage:0'));action('route:26');assert(!licensed(26));
 action('unlock:26');action('ok');assert(licensed(26));assert.equal(save.points,320);
 for(let t of m.tracks){
  const id=t.card.id,r=raceCreate(car(),id,'practice',1,false,{...assists,brake:true},0,1);
  r.countdown=0;r.me.inp.gas=1;for(let j=0;j<800;j++)tick(r);
  assert(Number.isFinite(r.me.v)&&r.me.s>8);assert.equal(r.road.id,id);
  assert(r.traffic.every(v=>Number.isFinite(v.q.mass)))
 }
 dropMap(m);assert.equal(save.track,0);mountMap(m,2);assert.equal(routeCode(save.track),'2A');assert(licensed(42));
 let field=groundField(roads[32]),custom=[...field.lots.values()].flat().find(t=>t.model=='custom');
 assert(custom&&field.clear(custom.x,custom.z,custom.r));let model=new Geo();buildSite(model,custom);
 assert(model.arr.length>0&&model.arr.every(Number.isFinite));
 let marked=wayPlan(roads[42]),paints=Array.from(marked.stencils.values(),p=>p.pattern);
 for(let id of ['speed','bars','slow','distance','diamond','zebra','stop'])assert(paints.includes(id),id);
 for(let [j] of marked.stencils){let p=roads[42].pt(j);assert(!p.f&&!p.apron&&p.zone!='T')}
 clearMods();assert(!mapPager(0,false));assert.equal(roads.length,16);reset()
});
test('1.7 / 9 × 16, overflow and holes',()=>{
 const pack=i=>readPackage('test.map',JSON.stringify({format:'apex.map',version:1,name:'Test '+i,id:'test'+i,
  tracks:Array.from({length:16},(_,j)=>({code:j.toString(16),name:'Circuit '+j,length:1400,radius:80,points:[[0,0],[0,220],[260,220],[260,-220],[0,-220]]}))}));
 for(let i=1;i<=9;i++){let m=pack(i);packs.push(m);mountMap(m);assert.equal(pageTracks(i).length,16)}
 assert.equal(roads.length,160);assert.equal(routeCode(159),'9F');assert.equal(mapSpecs.size,144);assert(roadCache.size<=2);
 assert.throws(()=>mountMap(pack(10)));dropMap(packs[1]);assert(!roads[32]);assert.equal(roads[159].id,159);
 clearMods();assert.equal(roads.length,16);assert.equal(mapSpecs.size,0);reset()
});

// The Node process fails on an unhandled rejection as well as sync assertions.
(async()=>{
 const file=(name,raw,folder='demo/')=>({name,webkitRelativePath:folder+name,text:async()=>raw,slice(){return this}});
 const inputs=[file('Sky.map',mapRaw),file('SH.car',carRaw),file('bad.car','not JSON'),file('nested.map',mapRaw,'demo/extra/'),{name:'ignore.html',text(){throw Error('unexpected file read')}}];
 const rows=await scanMods(inputs);
 assert.equal(rows.length,3);assert.equal(rows.filter(f=>!f.invalid).length,2);
 assert.equal((await scanMods([])).length,0);
 reset();go('settings');action('section:6');
 window.showDirectoryPicker=async()=>({name:'demo',async *values(){
  for(let f of inputs.slice(0,3))yield {kind:'file',name:f.name,getFile:async()=>f};
  yield {kind:'directory',name:'skip.map'};yield {kind:'file',name:'ignore.txt'}
 }});
 await pickMods();assert.equal(packs.length,3);assert(modPage().includes('demo'));assert(modHandle);
 for(let p of packs)if(!p.invalid&&!p.slot)toggleMod(packs.indexOf(p));
 assert.equal(mapSpecs.size,3);assert(vehiclePack);await pickMods(true);
 assert.equal(mapSpecs.size,3);assert(vehiclePack);
 await readModFolder(inputs,'separate');assert(!modHandle&&vehiclePack);assert.equal(modRoot,'separate');
 clearMods();assert(!vehiclePack&&!mapSpecs.size);delete window.showDirectoryPicker;
 console.log('PASS 1.7 / separate native and fallback directories, remount and top level only')
})();
