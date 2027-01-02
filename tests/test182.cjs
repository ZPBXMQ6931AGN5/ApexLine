test('1.8.2 / suspension geometry, cross-section presets and custom spans',()=>{
 reset();let count=0,profiles=new Set();
 function check(road,d){
  let {a,b,l,r,profile,crown,hangers}=d;profiles.add(profile);count++;
  assert(a<l&&l<r&&r<b&&hangers.size>0);
  assert(![...d.piers].some(k=>k>a&&k<b));
  for(let side of [-1,1]){
   for(let k=a;k<=b;k++){
    let cable=suspensionPoint(road,d,k,side),p=road.pt(k);
    assert(cable.every(Number.isFinite));
    if(k===l||k===r)assert.equal(cable[1],crown);
    if(k>=l&&k<=r)assert(cable[1]-p.y>7);
    if(!hangers.has(k))continue;
    let capture={box(){},quad(){},tube(v,w,R){
     if(R<.09){assert.equal(v[0],w[0]);assert.equal(v[2],w[2]);assert(v[1]<w[1])}
    }};
    drawSuspension(capture,road,null,d,k,p)
   }
  }
 }
 for(let road of roads.slice(0,16))for(let d of civilPlan(road).spans)if(d.style==='suspension'){
  check(road,d);assert(d.bow<1.05);assert((d.r-d.l)*road.seg>=200)
 }
 assert.equal(profiles.size,3);assert.equal(count,7);
 let doc=JSON.parse(spanRaw);doc.tracks=doc.tracks.slice(2,3);let t=doc.tracks[0];delete t.next;
 for(let profile of Object.keys(suspensionProfiles)){
  t.structures[0][6]=profile;let pack=readPackage('bridge.map',JSON.stringify(doc));mountMap(pack);
  try{
   let road=roads[18],d=civilPlan(road).spans[0];assert.equal(d.profile,profile);check(road,d)
  }finally{dropMap(pack)}
 }
 t.structures[0][6]='unsupported';assert.throws(()=>readPackage('x.map',JSON.stringify(doc)));
 t.structures[0][6]='strait';t.structures[0][5]='arch';assert.throws(()=>readPackage('x.map',JSON.stringify(doc)))
});
test('1.8.2 / World Circuits, catalogue, elevation, crossover and clean unload',()=>{
 reset();let el=$('worldCircuits'),raw=el.textContent,prior=localStorage.getItem(modPrefs),oldUpload=Geo.prototype.upload;
 try{
  el.textContent=worldRaw;
  localStorage.setItem(modPrefs,'{}');restoreOfficial();
  assert.equal(packs.length,1);assert(!mapSpecs.size&&packs[0].official);
  let pack=packs[0];assert(pack.attribution.includes('OpenStreetMap'));
  page='settings';section=6;assert(modPage().includes('World Circuits'.toUpperCase()));
  toggleMod(0);assert.equal(pageTracks(1).length,10);assert.equal(pageTracks(1,true).length,9);
  action('officialRace');assert.equal(save.track,16);
  assert.equal(roads[16].len,20832);assert(!roads[16].point);
  assert(roads[16].sample(12050).bank<-.23);
  assert(roads[17].point&&roads[17].altitude===2862);
  assert.equal(roads[17].extensions.before,120);assert.equal(roads[17].extensions.after,170);
  assert.equal(roads[17].sample(19990).y,1440);assert(!enduranceEligible(roads[17]));
  assert.equal(eventRoad(16,'endurance',0).laps,3);
  Geo.prototype.upload=function(ins){assert(this.arr.every(Number.isFinite)&&(!ins||ins.every(Number.isFinite)));return {}};
  for(let i=16;i<=25;i++){
   let t=roads[i],f=groundField(t);
   assert(t.mod.splits.length>=2);assert(!t.cops);assert(t.pts.every(p=>Number.isFinite(p.k+p.y+p.m)));
   for(let at of [0,...t.mod.splits,t.len-32]){
    let j=floor(at/t.seg);sector(t,j,min(t.pts.length-Number(t.point),j+32),f)
   }
   for(let lang of [0,1]){
    opts.lang=lang;
    assert(!/NaN|undefined|。\|/.test(venueInfo(t)));
    assert(sectorLines(t,p=>[p.x,p.z]).includes('polyline'))
   }
  }
  let r=roads[19],low=r.sample(2300),high=r.sample(4680),span=civilPlan(r).spans[0];
  assert(hypot(low.x-high.x,low.z-high.z)<6&&high.y-low.y>10);
  for(let j of span.piers)assert(hypot(r.pt(j).x-low.x,r.pt(j).z-low.z)>17);
  assert.equal(roadCache.size,2);
  clearMods(false);restoreOfficial();assert.equal(packs[0].slot,1);
  toggleMod(0);assert(!mapSpecs.size&&roads.length===16&&save.track===0);
  let broken=JSON.parse(worldRaw);broken.tracks[0].venue.kind='bogus';
  assert.throws(()=>readPackage('bad.map',JSON.stringify(broken)))
 }finally{Geo.prototype.upload=oldUpload;clearMods(false);el.textContent=raw;localStorage.setItem(modPrefs,prior||'{}');mode='single';reset()}
});

test('1.8.2 / double-sided lane control, gantry clearance and ventilation spacing',()=>{
 reset();let portals=0,inside=0,heads=0;
 for(let road of roads.slice(0,16))for(let d of civilPlan(road).spans)if(d.type==='T'){
  assert(d.signals.size>0);
  for(let k of [d.i,...d.signals,d.j]){
   const p=road.pt(k),dir=k===d.i?-1:k===d.j?1:0,two=twoWay(road.id);
   const ls=tunnelLanes(p,two),geo=new Geo();
   laneSignals(geo,road,p,dir);
   if(dir)portals++;else{
    inside++;
    if(d.style!=='mountain')assert(abs((k-d.i)%24-13)>=2)
   }
   assert.equal(ls.length,p.lanes);
   assert(geo.arr.every(Number.isFinite));heads+=ls.length;
   for(let i=0;i<geo.arr.length;i+=12)assert(geo.arr[i+1]-p.y-abs(p.bank)*roadEdge(p,1)>5);
   ls.forEach(({x,forward,reverse},i)=>{
    assert(abs(x-((i+.5)*2/p.lanes-1)*p.w)<.001);
    assert.equal(forward,!two||i>=floor(p.lanes/2));
    assert(reverse!==forward)
   })
  }
 }
 assert.equal(portals,76);assert(inside>=portals/2&&heads>portals*3);
 for(let lanes=2;lanes<=5;lanes++)for(let two of [true,false]){
  let p={x:0,y:0,z:0,h:0,w:1.8*lanes,grade:.14,bank:.28,L:0,R:0,lanes};
  let colors=[[],[]],road={id:two?3:0};
  laneSignals({box(){},quad(a,b,c,d,color,m){if(m===4)colors[Number(a[2]>0)].push(color)}},road,p,0);
  let back=two?floor(lanes/2):0;
  for(let i of [0,1]){
   let open=i?back:lanes-back;
   assert.equal(colors[i].filter(c=>c===0x15ff95).length,3*open);
   assert.equal(colors[i].filter(c=>c===0xff3027).length,2*(lanes-open))
  }
 }
});
test('1.8.2 / point stage approaches, turnouts, linked roads and unchanged timing',()=>{
 reset();let doc=JSON.parse(ridgeRaw),t=doc.tracks[0];
 const read=()=>readPackage('x.map',JSON.stringify(doc));
 for(let value of [null,[],{before:77},{after:601},{after:'52'},{z:0}]){
  t.extensions=value;assert.throws(read)
 }
 t.extensions={before:153,after:240};
 let pack=read();mountMap(pack);
 try{
  let road=roads[16],f=groundField(road);
  assert.equal(road.len,t.length);assert.equal(road.finish,t.length);
  assert.equal(road.extensions.before,153);assert.equal(road.extensions.after,240);
  assert.equal(road.mod.extensions.after,240);assert.equal(roads[17].mod.extensions.before,110);
  for(let finish of [true,false]){
   let geo=new Geo();roadEnd(geo,road,finish);
   assert(geo.arr.every(Number.isFinite));
   let S=finish?road.len:0,dir=finish?1:-1,L=finish?240:153;
   let v=road.sample(S+dir*L);
   assert.equal(v.grade,0);assert.equal(v.bank,0);
   for(let u=0;u<L;u+=3){
    let a=road.pos(S+dir*u),b=road.pos(S+dir*(u+1));
    assert(abs(hypot(...sub(a,b))-1)<.002);assert(f.ground(a[0],a[2])<a[1])
   }
   let barriers=0;roadEnd({vert(){},quad(){},box(...a){if(a[6]===0xe34922)barriers++}},road,finish);
   assert.equal(!!barriers,!finish)
  }
  let r=raceCreate(car(),16,'practice',1,false,assists,0,0);r.countdown=-1;
  r.me.s=-155;tick(r);assert.equal(r.me.s,-150)
 }finally{dropMap(pack)}
 let loop=JSON.parse(worldRaw);loop.tracks[0].extensions={before:110};
 assert.throws(()=>readPackage('loop.map',JSON.stringify(loop)));
 let long=expandRoutes([{name:'Road',code:'0',topology:'point',length:121000,points:[[0,0],[0,70000],[4000,97000]],extensions:{before:300,after:370}}]);
 assert.equal(long.length,3);assert.equal(long[0].extensions.before,300);
 assert.equal(long[1].extensions.before,110);assert.equal(long[2].extensions.after,370);
 reset()
});

test('1.8.2 / stayed towers, outboard anchors and two-plane cable clearance',()=>{
 reset();let forms=new Set(),bridges=0,cables=0;
 function check(road,d){
  forms.add(d.profile);
  for(let k of d.anchors){
   let geo=new Geo(),lines=[],tube=geo.tube.bind(geo),p=road.pt(k);
   geo.tube=(v,w,r,...args)=>{if(r===.095)lines.push([v,w]);tube(v,w,r,...args)};
   cableTower(geo,{ground:()=>p.y-15},p,d.crown,d);
   stayFan(geo,road,d,k);
   assert(geo.arr.every(Number.isFinite));assert(lines.length>=8);
   for(let j=0;j<lines.length;j++){
    let [base,tip]=lines[j],side=j%2?1:-1,delta=sub(tip,base);
    let atTop=sub(tip,[p.x,tip[1],p.z]),x=side*(atTop[0]*cos(p.h)-atTop[2]*sin(p.h));
    if(d.profile==='portal')assert(abs(x-roadEdge(p,side)-1.34)<1e-5);
    else if(d.profile==='invertedY')assert(abs(x-.78)<1e-5);
    else assert(x>0&&x<roadEdge(p,side)+1.34);
    cables++;
    for(let i=d.a;i<=d.b;i++){
     let a=road.pt(i),s=sin(a.h),c=cos(a.h),v=sub(base,[a.x,a.y,a.z]);
     let t=-(v[0]*s+v[2]*c)/(delta[0]*s+delta[2]*c);
     if(!(t>=0&&t<1))continue;
     let offset=(v[0]+t*delta[0])*c-(v[2]+t*delta[2])*s;
     let height=v[1]+t*delta[1]+a.bank*offset;
     assert(height>=5.3||side*offset>roadEdge(a,side)+.24)
    }
   }
  }
 }
 for(let road of roads.slice(0,16))for(let d of civilPlan(road).spans)if(d.style==='stayed'){
  check(road,d);bridges++
 }
 assert.equal(bridges,11);assert.equal(forms.size,3);assert(cables>600);
 let doc=JSON.parse(spanRaw);doc.tracks=doc.tracks.slice(1,2);let t=doc.tracks[0];delete t.next;
 for(let style of Object.keys(stayedProfiles)){
  t.structures[0][6]=style;
  let pack=readPackage('towers.map',JSON.stringify(doc));mountMap(pack);
  try{
   let road=roads[17],d=civilPlan(road).spans[0];assert.equal(d.profile,style);check(road,d)
  }finally{dropMap(pack)}
 }
 t.structures[0][6]='strait';assert.throws(()=>readPackage('x.map',JSON.stringify(doc)));
 t.structures[0].pop();let legacy=readPackage('x.map',JSON.stringify(doc));mountMap(legacy);
 try{assert.equal(civilPlan(roads[17]).spans[0].profile,'portal')}finally{dropMap(legacy);reset()}
});
