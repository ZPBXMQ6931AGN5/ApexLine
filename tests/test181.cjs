test('1.8.1 / bridge survey, tower seats, clear spans, tunnel headroom',()=>{
 reset();let tunnels=0,bridges=0,seen=new Set(),ink=new Set();
 for(let r of roads.slice(0,16)){
  let f=groundField(r);
  for(let p of r.pts)if(twoWay(r.id))ink.add(p.stripe);
  for(let d of f.civil.spans){
   seen.add(d.style);
   if(d.type==='T'){
    tunnels++;assert(tunnelKinds.includes(d.style));
    for(let i=d.i;i<=d.j;i++){
     let ring=tunnelRing(r,f,d,i);
     assert(ring.L[1][1]>=ring.lintel-.1&&ring.R[1][1]>=ring.lintel-.1);
     assert(ring.lintel>ring.p.y+10);
     if(d.style==='underwater')assert(d.water>ring.p.y+12)
    }
    continue
   }
   bridges++;assert(bridgeKinds.includes(d.style));
   if(d.a==null)continue;
   for(let i of d.piers)assert(i<=d.a||i>=d.b);
   for(let i of d.anchors){
    let p=r.pt(i),base=[],tips=[],boxes=[];
    let capture={box(...args){boxes.push(args)},quad(){},tube(v,w,radius){if(radius===.095){base.push(v);tips.push(w)}}};
    cableTower(capture,f,p,d.crown,d);
    for(let side of [-1,1]){
     let [x,y,z]=deckPoint(p,side,d.out??1.34,-2.1);
     assert(boxes.some(([a,b,c,w,h])=>a===x&&c===z&&abs(b+h/2-y)<.001&&b-h/2<f.ground(x,z)-2));
     if(d.style==='suspension')assert.equal(suspensionPoint(r,d,i,side)[1],d.crown)
    }
    if(d.style==='stayed'){
     stayFan(capture,r,d,i);
     assert(base.length>=8);
     for(let j=0;j<base.length;j++){
      let side=j%2?1:-1,tip=tips[j],v=staySocket(p,d,side,tip[1]);
      assert(hypot(...sub(v,tip))<1e-6&&tip[1]<=d.crown&&tip[1]>base[j][1]);
      assert(r.pts.slice(d.a,d.b+1).some(a=>{
       let [x,y,z]=sub(base[j],[a.x,a.y,a.z]);
       let off=side*(x*cos(a.h)-z*sin(a.h))-roadEdge(a,side);
       return off>=1.029&&off<=6.001&&hypot(...sub(deckPoint(a,side,off,.79),base[j]))<.001
      }))
     }
    }
   }
  }
 }
 assert.equal(bridges,50);assert.equal(tunnels,38);assert.equal(seen.size,8);
 for(let i=0;i<5;i++)assert(ink.has(i))
});
test('1.8.1 / Crossings pack, explicit paint, legacy maps, validation and streamed meshes',()=>{
 reset();let pack=readPackage('Crossings.map',spanRaw),prev=Geo.prototype.upload;
 mountMap(pack);
 try{
  let seen=new Set();
  Geo.prototype.upload=function(ins){assert(this.arr.every(Number.isFinite)&&(!ins||ins.every(Number.isFinite)));return {}};
  for(let id=16;id<20;id++){
   let r=roads[id],f=groundField(r);
   for(let d of f.civil.spans)seen.add(d.style);
   for(let j=0;j<r.pts.length-1;j+=32)sector(r,j,min(j+32,r.pts.length),f)
  }
  assert.equal(seen.size,8);assert(twoWay(16)&&twoWay(17)&&!twoWay(19));
  for(let [a,b,k] of roads[16].mod.centerLines)assert.equal(roads[16].pt(round((a+b)/2/roads[16].seg)).stripe,centrePaint.indexOf(k));
  for(let mutate of [t=>t.structures[0][5]='urban',t=>t.centerLines[1][0]=120,t=>t.centerLines[0][2]='red',t=>t.opposing=false,t=>t.lines=false,t=>t.traffic={direction:'same'}]){
   let doc=JSON.parse(spanRaw);mutate(doc.tracks[0]);assert.throws(()=>readPackage('bad.map',JSON.stringify(doc)))
  }
  let old=JSON.parse(spanRaw);old.tracks[0].structures[0].pop();readPackage('old.map',JSON.stringify(old))
 }finally{Geo.prototype.upload=prev;dropMap(pack);reset()}
});
test('1.8.1 / soundtrack, voice bank, sequencing, playlist wrap and saves',()=>{
 reset();let saved=copy(save);delete saved.settings.radio;assert.equal(migrate(saved).settings.radio,0);
 let prior=[audioCtx,bus,radioBank,radioRun,radioOriginal],played=0;
 const gain={setTargetAtTime(){},cancelScheduledValues(){}};
 try{
  let ctx=audioCtx={currentTime:0,createBuffer(ch,n){let data=new Float32Array(n);return {getChannelData(){return data}}},
   createGain:()=>({gain,connect(){},disconnect(){}}),
   createBufferSource:()=>({playbackRate:{},connect(){},start(){assert(this.buffer);played++},stop(){}})};
  bus={music:{}};radioOriginal={duration:8};
  let bank=radioBank=makeVoices(ctx);
  for(let buf of Object.values(bank)){
   let data=buf.getChannelData(0);assert(data.every(Number.isFinite)&&data.some(x=>abs(x)>.1))
  }
  radioPlay(0);assert.equal(radioRun.index,0);
  for(let i=1;i<=3;i++){
   ctx.currentTime=radioRun.end+.01;radioStep();assert.equal(radioRun.index,i);
   let s=radioRun.score,last=0;
   assert(s.duration>70&&s.events.length>700);
   for(let e of s.events){
    assert(e.t>=last&&e.t-last<2.6&&e.t<s.duration&&bank[e.k]&&Number.isFinite(e.m)&&e.len>0);
    last=e.t
   }
   let start=played;
   while(ctx.currentTime<radioRun.end-.25){ctx.currentTime+=.24;radioStep()}
   assert(played>start+700)
  }
  ctx.currentTime=radioRun.end+.01;radioStep();assert.equal(radioRun.index,0);
  opts.radio=3;radioPlay(2);ctx.currentTime=radioRun.end+.01;radioStep();assert.equal(radioRun.index,2);
  assert.equal(migrate(copy(save)).settings.radio,3)
 }finally{[audioCtx,bus,radioBank,radioRun,radioOriginal]=prior;reset()}
});
