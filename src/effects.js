// Samples are taken in the fixed-step simulation so tracks stay continuous
// independent of renderer FPS. Each tyre follows the banked surface in 3D.
function recordSlide(r){
 let b=r.me,d=b.slide;
 if(r.tick%3)return;
 let tail=r.trail;
 if(tail)while(tail.length&&tail[0].t<r.time-10)tail.shift();
 if(b.v<3||!(d.lock>.25||d.live||b.squeal>.69&&b.brake>.7)||b.bump>0)return;
 let road=r.road,point=road.sample(b.s,b.branch),ca=cos(b.h),sa=sin(b.h),half=b.q.f.wb*.5;
 let rear=x=>{
  let s=b.s-(x*sa+half*ca)/point.m;
  return road.pos(s,b.x+x*ca-half*sa,.032,b.branch)
 };
 if(!tail)tail=r.trail=[];
 let prev=tail.at(-1),start=!prev||r.time-prev.t>.052||abs(prev.s-b.s)>4||prev.branch!=b.branch;
 tail.push({t:r.time,s:b.s,start,branch:b.branch,v:b.v,wet:r.road.wet&&point.zone!='T',grit:b.surface==2||r.id==6,
  points:[rear(-.97),rear(-.76),rear(.76),rear(.97)]});
 if(tail.length>330)tail.shift()
}
function slideParticles(r){
 let wrecks=r.drivers.filter(b=>!b.alive&&!b.removed&&b.damage.body>74&&abs(roadGap(r.me.s,b.s,r.road.point?0:r.road.len))<min(range,250));
 let sparks=r.all.filter(b=>b.flash>0&&b.strike>.08&&!b.removed&&abs(roadGap(r.me.s,b.hitS,r.road.point?0:r.road.len))<100);
 if(!r.trail?.length&&!wrecks.length&&!sparks.length)return;
 let g=new Geo(),prev,alpha=quality?1:.74;
 for(let [i,t] of (r.trail||[]).entries()){
  let age=r.time-t.t,P=t.points;
  if(prev&&!t.start&&age<10)for(let j of [0,2]){
   g.quad(prev[j],prev[j+1],P[j+1],P[j],[.79*(1-age/10)*(t.wet?.57:1),0,0],24)
  }
  prev=P;
  if(age>1.46||i%(quality?2:4))continue;
  for(let j of [0,2]){
   let pos=P[j],size=(.19+age*1.44)*(.92+sin(i*7.1+j)*.21);
   let mid=add(pos,[age*.48*sin(i+j),.16+age*.93,age*.53*cos(i*4+j)]);
   let corner=(x,y)=>add(mid,add(times(sideVec,x*size),times(upVec,y*size*.82)));
   let amt=alpha*.39*(1-age/1.46);
   g.quad(corner(-1,1),corner(1,1),corner(1,-1),corner(-1,-1),[amt,t.grit?1:t.wet?2:0,i*.009],25)
  }
 }
 // Emit short ballistic streaks from the world-space contact patch.
 for(let b of sparks){
  const p=r.road.sample(b.hitS,b.hitBranch),a=p.h+b.hitH,age=.42-b.flash;
  const h=a+[0,PI,-PI/2,PI/2][b.face],arm=b.face<2?2.03:.94;
  let start=r.road.pos(b.hitS,b.hitX,.32,b.hitBranch);
  for(let j=0;j<(quality?18:8)*sqrt(b.strike);j++){
   let az=h+sin(j*72.5)*1.9,vel=1+abs(cos(j*77.3))*7*b.strike;
   let pos=t=>add(start,[arm*sin(h)+sin(az)*vel*t,(.45+2*abs(sin(j*41)))*t-4.905*t*t,arm*cos(h)+cos(az)*vel*t]);
   g.tube(pos(max(0,age-.035)),pos(age),.009*b.flash/.42,j%3?0xff8b19:0xffef96,4,3,.002)
  }
 }
 // A stopped car remains a visible obstacle until the marshals clear it.
 for(let b of wrecks){
  let a=r.road.sample(b.s,b.branch),h=a.h+b.h;
  let base=r.road.pos(b.s,b.x,0,b.branch);
  if(!visible(base))continue;
  let age=max(0,r.time-(b.outAt||r.time));
  if(wrap(age,1)<.42)for(let k of [-1,1])for(let d of [-1,1]){
   let o=add(base,[sin(h)*2.2*d+cos(h)*.79*k,.74,cos(h)*2.2*d-sin(h)*.79*k]);
   g.box(...o,.16,.055,.055,0xff9911,4,h)
  }
  if(age<7)for(let j=0;j<(quality?12:5);j++){
   let u=wrap(age-j*.173,2.08);
   if(u>age)continue;
   let center=add(base,[sin(h)*1.49+u*.51,.81+u*1.12,cos(h)*1.49+u*.25*cos(j)]);
   let p=(x,y)=>add(center,add(times(sideVec,x*(.34+.59*u)),times(upVec,y*(.37+u*.6))));
   g.quad(p(-1,1),p(1,1),p(1,-1),p(-1,-1),[max(0,(1-u*.48)*.68)*(1-ease((age-4)/3)),3,j*.037],25)
  }
 }
 if(!g.arr.length)return;
 let mesh=meshes.effects;
 if(!mesh)meshes.effects=mesh=g.upload();
 else{
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vbo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.arr),gl.DYNAMIC_DRAW);mesh.n=g.arr.length/12
 }
 gl.enable(gl.BLEND);gl.depthMask(false);draw(mesh);gl.depthMask(true);gl.disable(gl.BLEND)
}
function stageGate(r){
 let road=r.road;
 if(!road.root||abs(road.finish-r.me.s)>range)return;
 if(!meshes.finish){
  let g=new Geo();
  {
   g.box(0,2.35,0,.18,4.94,.23,0x304254,3);
   g.box(0,3.08,0,.97,3.62,.21,0xff5823,4);
   for(let k=0;k<5;k++)for(let j=0;j<3;j++)
    g.box((j-1)*.31,3.34+.31*k,-.12,.31,.31,.04,(j+k)%2?0x172636:0xf4eddd);
  }
  meshes.finish=g.upload()
 }
 let p=road.sample(road.finish);
 for(let side of [-1,1])draw(meshes.finish,road.pos(road.finish,side*(p.w+verge+.34)),basis(p.h));
 if(!meshes.ribbon){let g=new Geo();g.quad([-1,0,-.74],[1,0,-.74],[1,0,.74],[-1,0,.74],0xffffff,18,[[-7,0],[7,0],[7,1.5],[-7,1.5]]);meshes.ribbon=g.upload()}
 let m=basis(p.h,Math.atan(p.grade),-p.bank);for(let i=0;i<3;i++)m[i]*=p.w;
 draw(meshes.ribbon,road.pos(road.finish,0,.044),m)
}
