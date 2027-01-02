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
