// Course assets, batched in spatial sectors and instanced vegetation
const skies=[
 [0x296cb2,0xd4edff,0xfff1dc,0,0x668546,0x547484],
 [0x122344,0x995775,0xff9b75,.86,0x27324a,0x373850],
 [0x1488cc,0xc8eff4,0xffebd1,0,0x678d46,0x477778],
 [0x688fc1,0xffd8ad,0xffbf8a,.08,0x7f8e52,0x636f73],
 [0x774a68,0xffb058,0xffd295,.05,0xd89b61,0xaa4c29],
 [0x071326,0x40547c,0xb2bcf1,.92,0x39404f,0x293441],
 [0x657c89,0xeac7a4,0xffe5bc,.11,0x8e7662,0x554f4d],
 [0x4b6e84,0xb1ced8,0xbfdfeb,.21,0x3b682d,0x274c42],
 [0x667ca1,0xffe2dd,0xffeddf,.07,0xddebf4,0x8c99b7],
 [0x552739,0xf47940,0xffb886,.37,0x4c3c3c,0x392e32]
];
function skyDraw(id,studio=false){
 gl.uniform1i(loc.opposing,!studio&&twoWay(world?.road.id??id));gl.uniform1i(loc.strip,!studio&&!!world?.road.strip);
 let custom=!studio&&world?.road.mod,env=custom?.environment;
 gl.uniform1i(loc.unmarked,custom?.lines===false);
 gl.uniform1f(loc.relief,env?.relief??1);
 gl.uniform3fv(loc.leaves,env?.foliage==null?[-1,0,0]:rgb(env.foliage));
 gl.uniform3fv(loc.surfaceColor,env?.pavement==null?[-1,0,0]:rgb(env.pavement));
 let [top,bot,sun,night]=custom?.sky||skies[id];gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform1i(loc.studio,studio);gl.uniform1f(loc.time,showTime);gl.uniform1f(loc.level,quality);
 gl.uniform1f(loc.night,night);gl.uniform1f(loc.fogdist,studio?162:range*(env?.fog??1)*(id==3||id==7?.78:1));
 gl.uniform1f(loc.biome,id);gl.uniform1f(loc.wet,studio?0:race?.rain??world?.road.wet??roads[id].wet);
 gl.uniform3fv(loc.skycol,rgb(top));gl.uniform3fv(loc.horizon,rgb(bot));gl.uniform3fv(loc.suncol,rgb(sun));
 gl.uniform3fv(loc.lightDir,unit(studio?[-.4,.88,.63]:[.51,env?.sun??[.6,.25,.45,.18,.21,.35,.38,.59,.24,.16][id],.9]));
 if(!studio)setRidges(id)
}
function backdrop(){
 gl.uniform1i(loc.sky,true);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);gl.uniform1i(loc.sky,false)
}
function gallery(){
 let g=new Geo(),rng=randGen(799);
 // Open pit lounge overlooking the coastal route
 g.quad([-14,0,-12],[-14,0,12],[12,0,12],[12,0,-12],0xa9b3bf,6);
 for(let s of [-1,1]){
  g.box(0,.003,s*3.21,20,.004,.115,0xf8f9fa);
  g.box(0,.003,s*3.41,20,.004,.17,0xff5013);
  g.box(0,.003,s*3.61,20,.004,.04,0xffffff)
 }
 for(let j=-9;j<11;j++)g.box(3.42,.005,j,.12,.004,.69,0xffffff,0,.42);
 for(let j=-8;j<=8;j++){
  let z=j*2;
  g.box(9,.58,z,.107,1.16,.07,0x525d69,3);
  for(let k=0;k<4;k++)g.box(9,.36+k*.247,z,.046,.042,2.01,k==3?0x273948:0xa3b5bf,3);
 }
 g.box(9,.178,0,.65,.36,26,0xa5adba);
 g.box(0,-1.14,0,380,.05,380,0x288ba9,11);
 for(let j=0;j<76;j++){
  let a=TAU*j/76,r=75+rng()*64,y=rng()*8+4+sin(a*7)*3;
  g.tube([r*cos(a),-5,r*sin(a)],[r*cos(a)+6,y,r*sin(a)],21,0x67899a,0,8,1.7);
 }
 for(let j=0;j<24;j++)g.box(65+rng()*13,-1.5,-43+j*2.54,2.43,7+rng()*18,2.54,0x8eabbc,10);
 // garage wall on the right and race control tower
 g.box(0,2.85,-8.74,29,6,.46,0x354350,3);
 g.box(0,2.5,-8.41,24,3.6,.18,0x132331,2);
 for(let j=-6;j<6;j++){
  g.box(j*2,2.6,-8.25,.095,4.92,.15,0x1d2936,3);
  g.box(j*2,4.32,-8.21,1.99,.075,.11,0xeefbff,4)
 }
 g.box(1,.52,-8.1,24,1.04,.27,0x4c5461);
 g.box(1,.74,-7.95,24,.13,.06,0xf44c18,4);
 g.box(7,2.7,-7.88,2.55,5.44,.87,0x253747,3);
 g.label([5.99,3.19,-7.427],[8.01,3.19,-7.427],[8.01,2.04,-7.427],[5.99,2.04,-7.427],8,0xeaf4ff,true);
 g.box(7,.95,-7.43,2.56,1.9,.12,0xfc5014);
 g.box(0,5.61,-5.21,25,.56,7.2,0xd3dce2);
 for(let j=-6;j<7;j++){
  g.box(j*1.71,5.21,-5.62,.135,.23,8.65,0x354350,3);
  g.box(j*1.71+.176,5.26,-5.62,.08,.1,8.42,0xf7fbff,4)
 }
 for(let j of [-7,3,12])g.box(j,2.61,-6.75,.32,5.19,.32,0x343d48);
 return g.upload()
}
function displayCar(c,small=false){
 if(!meshes.gallery)meshes.gallery=gallery();
 let h=showAngle+.042*sin(showTime*.39),ratio=W/H,narrow=ratio<1.05,
 d=max(6.3,13.25/ratio)*(small?1.14:1);
 if(narrow)d=9.3/ratio;
 camera([-sin(h)*d,.98+d*.143,cos(h)*d],[0,.674,0],31);
 gl.uniform2f(loc.shift,narrow?0:small?.4:.297,narrow?.14:-.054);
 skyDraw(0,true);draw(meshes.gallery);backdrop();shadow(zero,0);carDraw(c,zero,0,0,0,0,-.12,0)
}
// Geometry stays local to the active course. The ground is continuous across
// road sectors, with cuts for both alignments and clearance under the decks.
function plant(id){
 let g=new Geo(),rng=randGen(id+370),pine=id==8||id==3,palm=id==2||id==7;
 g.tube([0,-1,0],[.13,5,0],.226,0x61483b,0,6,.104);
 if(palm){
  for(let i=0;i<13;i++){
   let a=i*2.4,d=i%3+1,P=(r,y,w)=>[cos(a)*r-w*sin(a),y,sin(a)*r+w*cos(a)];
   let c=[0x6b943d,0x235032,0x367043,0x5d8e46][i%4];
   for(let j=0;j<4;j++){
    let path=(t,k)=>P(t*(3+d*.14),4.97+sin(t*PI)*1.28+t*(1.21-d*.87),k*.5*sin(PI*t));
    for(let s of [-1,1]){
     if(j==0)g.tri(path(0,0),path(.25,s),path(.25,0),c,21);
     else if(j==3)g.tri(path(.75,0),path(.75,s),path(1,0),c,21);
     else g.quad(path(j/4,0),path(j/4,s),path((j+1)/4,s),path((j+1)/4,0),c,21)
    }
   }
  }
 }else if(pine){
  for(let i=0;i<5;i++){
   let h=1.24+i*1.19,r=2.16-i*.31,c=id==8?0xb2c6c6:0x285633;
   g.tube([0,h,0],[.12,h+2.61,0],r,c,21,9,.07);
   for(let k=0;k<9;k++){
    let a=TAU*k/9+i*2.14,d=r*(1.05+rng()*.31),shade=id==8?(k%2?0x839e98:0xbecfca):[0x205633,0x344f2e,0x536b40][k%3];
    g.tri([0,h+2.13,0],[cos(a)*d,h-.19-rng()*.3,sin(a)*d],[cos(a+.69)*r*.84,h+.24,sin(a+.69)*r*.84],shade,21)
   }
   g.tube([0,h-.24,0],[0,h+.25,0],r*.64,id==8?0x385457:0x1f382d,21,9,r*1.05);
   for(let k=0;k<12;k++){
    let a=i*3.1+k*2.4,d=r*(.8+.58*rng()),Y=h+.12+rng()*.69;
    let tip=[cos(a)*d,Y-.53,sin(a)*d],top=[cos(a)*r*.44,Y+.61,sin(a)*r*.44],base=[cos(a+.7)*r*.82,Y-.08,sin(a+.7)*r*.82];
    g.tri(base,tip,top,id==8?0xe4effb:k%3==0?0x52724b:k%3==1?0x344e3c:0x234836,21)
   }
   if(id==8)g.tube([0,h+.33,0],[.12,h+2.84,0],r*.98,0xe4effb,21,9,.04)
  }
 }else{
  broadleaf(g,id,rng)
 }
 return g
}
function groundField(road){
 const venue=road.mod?.venue;
 const id=terrainId(road.id),cells=new Map,rows=new Map,key=(x,z)=>x*100003+z,step=11;
 // Conservative vertical upper bound for all four vertices of any cell that
 // touches a road. Every shoulder is covered, including merge tapers.
 let floorY=min(...road.pts.map(p=>p.y))-(id==2?5:26);
 let coarse=new Map; // Broad rolling hills fill the distance behind the roadside cuts.
 let start=road.point?-ceil(road.extensions.before/road.seg):0,end=road.pts.length+(road.point?ceil(road.extensions.after/road.seg):0);
 function station(j){
  if(j>=0&&j<road.pts.length)return road.pt(j);
  let s=sat(j*road.seg,-road.extensions.before,road.len+road.extensions.after);
  return {...road.sample(s),s:sat(s,0,road.len)}
 }
 for(let j=start;j<end;j+=9){
  let p=station(j),X=round(p.x/66),Z=round(p.z/66);
  for(let i=X-6;i<=X+6;i++)for(let k=Z-6;k<=Z+6;k++){
   let d=(p.x-66*i)**2+(p.z-66*k)**2;
   let K=key(i,k),cell=coarse.get(K);
   if(!cell)coarse.set(K,cell={sum:0,w:0});
   let weight=1/((d+1500)**1.6);cell.sum+=p.y*weight;cell.w+=weight
  }
 }
 function far(X,Z){
  if(id==2)return floorY;
  let u=X/6,v=Z/6,i=floor(u),j=floor(v);
  let h=(k,m)=>{let p=coarse.get(key(k,m));return p?p.sum/p.w:floorY};
  let s=ease(u-i),t=ease(v-j);
  let peak=passes[id]?22+11*cos(X*.17-Z*.052):id==1||id==5?3:10;
  return mix(mix(h(i,j),h(i+1,j),s),mix(h(i,j+1),h(i+1,j+1),s),t)-(passes[id]?28:12)+sin(X*.17+Z*.24)*peak*.68+cos(X*.12-Z*.19)*peak
 }
 // Excavate the start grid and runout as well as the timed route.
 for(let j=start;j<end;j++){
  let p=station(j);for(let a of p.alt?[p,p.alt]:[p]){
   let u=round(a.x/step),v=round(a.z/step),gx=floor(a.x/36),gz=floor(a.z/36),k=key(gx,gz);
   if(!rows.has(k))rows.set(k,[]);rows.get(k).push(a);
   let rad=j%3?(road.mod?.buffer?5:3):9,edge=a.w+(a.margin??verge)+max(a.L,a.R);
   let bridge=['A','B','V'].includes(a.zone);
   for(let dx=-rad;dx<=rad;dx++)for(let dz=-rad;dz<=rad;dz++){
    let X=u+dx,Z=v+dz,x=X*step-a.x,z=Z*step-a.z,d=sqrt(x*x+z*z)-edge;
    if(d>91)continue;
    let idx=key(X,Z),b=cells.get(idx);
    if(!b){b={d:1e5,cap:1e5};cells.set(idx,b)}
    if(d<17)b.cap=min(b.cap,a.y-(bridge?13:1.76+abs(a.bank)*edge));
    if(d<b.d){b.d=d;b.y=a.y;b.side=sign(x*cos(a.h)-z*sin(a.h));b.zone=a.zone;b.kind=districtAt(road.id,a.s)[3]}
   }
  }
 }
 function height(X,Z){
  let p=cells.get(key(X,Z)),x=X*step,z=Z*step;
  if(!p)return far(X,Z);
  let mountain=[3,6,7,9].includes(id),rock=mountain||id==4,coast=id==2&&p.side==-1;
  let rise=(rock?24:6)+sin(.072*x+.1*z)*(rock?6:3)+cos(z*.051-x*.034)*(rock?9:4)+sin(x*.211+z*.22)*2;
  if(p.zone=='T')rise+=16;
  else if(id==1||id==5||townKinds.has(p.kind))rise*=.34;
  else if(p.kind=='solar'||p.kind=='pump')rise*=.28;
  let valley=mountain&&p.side<0&&p.zone!='T';
  let y = p.y-2.25+ease((p.d-17)/45)*(valley?-rise*.88:rise*(p.side==1?1:.29));
  if(id==2&&(coast||p.zone=='B'))return min(p.cap,floorY);
  if(p.zone=='B')y=min(y,p.y-17);
  if(p.zone=='V'||p.zone=='A')y=min(y,p.y-14);
  return min(p.cap,mix(y,far(X,Z),ease((p.d-48)/42)))
 }
 function tile(I,J){
  let g=new Geo(),prev=[],gt=skies[id][4],rock=skies[id][5];
  for(let i=0;i<=12;i++){
   let row=[];
   for(let j=0;j<=12;j++){
    let X=I*12+i,Z=J*12+j,p=cells.get(key(X,Z));
    let y=height(X,Z);row.push([X*step,y,Z*step]);
    if(!i||!j)continue;
    let a=prev[j-1],b=prev[j],c=row[j],d=row[j-1];
    let slope=max(abs(a[1]-b[1]),abs(b[1]-c[1]),abs(c[1]-d[1]),abs(d[1]-a[1]));
    let steep=slope>7,water=id==2&&max(a[1],b[1],c[1],d[1])<=floorY+.01||p?.zone=='B'&&[5,7,8].includes(id)&&slope<5;
    let m = water&&id!=8?11:steep?23:12,col=water?(id==8?0xa6bfcf:id==2?0x167b9e:0x285562):steep?(road.mod?.rock??rock):road.mod?.ground??(groundPalette[id]?.[p?.kind]||gt);
    if(venue&&p&&p.y+road.altitude>venue.treeLine){
     m=23;col=p.y+road.altitude>venue.treeLine+375?0x998c83:0x897d66
    }
    g.tri(a,b,c,col,m);g.tri(a,c,d,col,m)
   }
   prev=row
  }
  return g.upload()
 }
 function clear(x,z,r){
  let X=floor(x/36),Z=floor(z/36),n=ceil((r+24)/36);
  for(let i=X-n;i<=X+n;i++)for(let j=Z-n;j<=Z+n;j++){
   let list=rows.get(key(i,j));if(!list)continue;
   for(let p of list)if((p.x-x)**2+(p.z-z)**2<(r+p.w+(p.margin??verge)+max(p.L,p.R)+2.55)**2)return false
  }return true
 }
 // Interpolate the same triangles used for terrain rendering.
 function ground(x,z){
  let X=floor(x/step),Z=floor(z/step),u=x/step-X,v=z/step-Z;
  return height(X,Z)*(1-max(u,v))+height(X+1,Z+1)*min(u,v)+(u>v?height(X+1,Z):height(X,Z+1))*abs(u-v)
 }
 return {tile,clear,ground,trackEnd:road.len,civil:civilPlan(road),plan:wayPlan(road),...reserveSites(road.root||road,clear,ground)}
}
function sector(road,start,end,field){
 let env=road.mod?.environment,id=terrainId(road.id),g=new Geo(),ins=[],len=road.seg,city=id==1||id==5,arid=id==4||id==6||id==9;
 let gt=skies[id][4],rock=skies[id][5],branchMid,span=0;
 function segment(p,q,j,alt=false){
  const rng=randGen(62631+j*379+id*188+alt*9031),s=p.s,h=p.h,w=p.w,zone=p.zone;
  let bridge=zone=='B'||zone=='V'||alt,tunnel=zone=='T',f=p.f;
  const P=(x,y=0,a=p,z=0)=>[a.x+x*cos(a.h)+z*sin(a.h),a.y+y-a.bank*x+z*a.grade,a.z-x*sin(a.h)+z*cos(a.h)],
   B=(x,y,z,wide,hi,long,col,m=0,a=0)=>g.box(...P(x,y,p,z),wide,hi,long,col,m,h+a),
   edge=(a,side)=>side*(a.w+(a.margin??verge)+(side>0?a.R:a.L)),
   belt=(x,y,X,Y,col,m=0,dx=x,dX=X)=>g.quad(P(x,y),P(X,Y),P(dX,Y,q),P(dx,y,q),col,m,[[y,s],[Y,s],[Y,s+len],[y,s+len]]);
  let A=edge(p,-1),D=edge(p,1),A2=edge(q,-1),D2=edge(q,1);
  if(q.f&&!p.f&&q.alt||p.f&&!q.f&&p.alt){
   let a=q.f&&!p.f?q:p,side=a.f.side,delta=side*a.f.extra;
   if(a==p){if(side==1)D+=delta;else A+=delta}
   else if(side==1)D2+=delta;else A2+=delta
  }
  let venue=road.mod?.venue,course=venue&&venue.kind!=='climb',aboveTrees=venue&&p.y+road.altitude>venue.treeLine;
  let ap=p.R-p.L,aq=q.R-q.L;
  if(!alt){if(p.alt&&!q.alt)ap=p.f.side*p.f.extra;if(q.alt&&!p.alt)aq=q.f.side*q.f.extra}
  // Reserve a solid edge beside the hatched nose. A negative lane count
  // identifies a one-way ramp independently of the parent road's markings.
  let spur=!alt&&(p.apron||q.apron);
  let gore=spur&&((j<spur.i&&j>=spur.i-9)||(j>=spur.j&&j<spur.j+9));
  let vs=[P(A),P(D),P(D2,0,q),P(A2,0,q)],xx=[A,D,D2,A2],n=unit(cross(sub(vs[3],vs[0]),sub(vs[1],vs[0])));
  for(let i of [0,1,2,0,2,3]){
   let a=i>1?q:p;
   let count=road.strip?2:alt?-a.lanes:a.lanes+(gore?8:0);
   g.vert(vs[i],n,[a.w,count,tunnel?-40:i>1?aq:ap],(p.skin?29+p.skin:5)+(alt?0:64*(p.stripe||0)),[xx[i],alt?a.travel:s+(i>1?len:0)])
  }
  if(!alt&&road.mod?.buffer){
   for(let side of [-1,1]){
    const u=side*(p.w+road.mod.shoulder),v=side*(q.w+road.mod.shoulder),d=side*road.mod.buffer;
    belt(u,.018,u+d,.018,env.runoff??0xa08968,19,v,v+d)
   }
  }
  if(!alt&&(j==round(road.start/len)||!road.root&&road.laps==1&&round(road.lapLen/len)-Number(road.point)==j)){
   const gateWidth=w+max(0,(p.margin??verge)-verge);
   g.quad(P(-gateWidth,.018),P(gateWidth,.018),P(gateWidth,.018,q),P(-gateWidth,.018,q),0xffffff,18,[[-gateWidth,0],[gateWidth,0],[gateWidth,len],[-gateWidth,len]]);
   for(let side of [-1,1]){
    B(side*(gateWidth+1.98),3.5,0,.53,7,.66,0x363e49);B(side*(gateWidth+1.98),2.16,0,.59,3,.69,0xff4d0e)
   }
   B(0,6.57,0,2*gateWidth+4.7,1.83,.84,0x18202c);B(0,5.61,0,2*gateWidth+4.7,.105,.91,0xff5a1f,4);
   let ww=min(4.34,gateWidth+.51);
   g.label(P(-ww,7.35,p,-.44),P(ww,7.35,p,-.44),P(ww,5.87,p,-.44),P(-ww,5.87,p,-.44),7);
   if(gateWidth>6)for(let d of [-1,1])for(let k=0;k<3;k++)B(d*(4.93+k*.6),6.62,-.46,.34,1.04,.05,0xff591a,4)
  }
 if(!alt&&course)competitionSurface(g,road,p,q,j,venue,P,B,belt);
  if(!road.mod&&!road.root&&!road.strip&&!id&&j>road.pts.length-17&&j%3==0)for(let d of [-1,1]){
   B(d*2.55,.018,.7,2.55,.008,.135,0xffffff);B(d*2.55-1.22,.018,.35,.105,.008,.74,0xffffff);B(d*2.55+1.22,.018,.35,.105,.008,.74,0xffffff)
  }
  if(road.strip&&s<road.finish&&j%10==1)for(let side of [-1,1]){
   B(side*(w-.54),.28,0,.3,.56,.34,0xfa5b21,4);B(side*(w-.54),.34,0,.31,.085,.36,0xfff9ed,4)
  }
  roadFurniture(road,field.plan,p,j,alt,g,P,A,D);
  if(!alt&&field.lots.has(j))for(let site of field.lots.get(j))buildSite(g,site);
  const kind=districtAt(road.id,p.s)[3];
  if(tunnel){
   tunnelLining(g,road,field,field.civil.stations[j],j,p,q);return
  }
  if(!alt)tunnelApproach(g,road,field,j,p,q);
  for(let side of [-1,1]){
   if(side===-1&&bridge){
    if(!alt)bridgeSpan(g,road,field,j,p,q,A,D,A2,D2);
    else if(j%11===0)bridgeBearing(g,field.ground,p,false)
   }
   let x=side<0?A:D,x2=side<0?A2:D2,median=f&&(alt?-f.side:f.side)==side;
   let tight=median&&(j-f.i<35||f.j-j<35);
   let col=id==0?(j%8<4?0xd94926:0xe8e5dc):bridge?0x9cabad:0x87949a;
   // Apart from the light reflectors these strips sit entirely outside the paved width.
   if(bridge){
    belt(x,-.9,x,.59,col,19,x2,x2);
    belt(x,.59,x+side*.19,.59,0xbcc3c5,0,x2,x2+side*.19);
    for(let y of [.79,1.13])belt(x,y,x,y+.091,0x5b737f,3,x2,x2);
    if(!tight)B(x+side*.105,.87,0,.098,.64,.11,0x7d8a91);
    if(!alt){
     let c=field.civil.stations[j];
     if(c&&c.a!=null&&j>=c.a&&j<=c.b){
      belt(x+side*.018,-.77,x+side*1.45,-.15,0x4e6272,19,x2+side*.018,x2+side*1.45);
      belt(x+side*1.45,-.15,x+side*1.45,.06,0x778790,3,x2+side*1.45,x2+side*1.45);
      belt(x+side*1.45,.06,x,.06,0x718088,19,x2+side*1.45,x2)
     }
    }
   }else{
    belt(x,-.025,x+side*.14,-19,gt,12,x2,x2+side*.14);
    if(course){
     trackBoundary(venue,x,x2,belt,B,side,j,p,field)
    }else if(id==0){
     belt(x,-.05,x,.72,col,19,x2,x2);belt(x,.72,x+side*.3,.72,0xe9ebe5,0,x2,x2+side*.3);
    }else{
     belt(x,-.04,x,.17,0x6d7174,19,x2,x2);
     belt(x,.43,x,.74,col,3,x2,x2);
     belt(x,.56,x-side*.038,.65,0xb2c0c5,3,x2,x2-side*.038);
     if(!tight)B(x+side*.14,.36,0,.146,1.01,.12,0x667079,3);
    }
   }
   if(tight){
    if(!alt&&j==f.i){
     B(x,.56,.74,.61,1.18,1.55,0xff9a0b,4);
     for(let n=0;n<3;n++)for(let d of [-1,1]){
      let y=.18+n*.34;
      g.quad(P(x,y+.12,p,-.083),P(x+d*.308,y-.07,p,-.083),P(x+d*.308,y+.11,p,-.083),P(x,y+.29,p,-.083),0x171c23)
     }
    }
    continue
   }
   if(j%3==0&&!field.plan.at.has(j)){B(x+side*.08,.91,0,.12,.52,.15,0x383d44);B(x+side*.08,1.058,0,.16,.122,.17,side>0?0xffb327:0xe1e6e9,4)}
   if(!(alt?field.plan.access:field.plan.at).has(j)&&s>road.start+26&&s<road.start+road.lapLen-22&&j==round(road.checkpoint(round((s-road.start)/road.interval))/len)){
    B(x+side*.28,2.41,0,.22,4.89,.26,0x293744);
    B(x+side*.28,3.1,0,.31,3.55,.31,0x36d8cf,4);
    B(x+side*.28,4.99,0,.56,.21,.52,0xc4fff4,4)
   }
   chevron(road,field.plan,p,j,side,x,g,P);
   if(!venue&&!field.civil.stations[j]?.anchors.some(a=>abs(j-a)<3)&&
      !(field.civil.stations[j]?.style==='suspension'&&j>=field.civil.stations[j].a-2&&j<=field.civil.stations[j].b+2)&&j%11==0&&(city||bridge||id==0||id==9||id==2)&&j>0&&!median&&!field.plan.at.has(j)&&!field.plan.at.has(j+1)&&!field.plan.at.has(j-1)){
    B(x+side*.38,3.56,0,.137,7.26,.137,0x515c65,3);
    g.tube(P(x+side*.38,6.85),P(x-side*.88,7.8),.074,0x647680,3,5);
    B(x-side*1.62,7.82,0,1.64,.144,.32,0x4a545d);
    B(x-side*1.62,7.73,0,1.46,.061,.28,0xffefc6,4)
   }
   if(alt||median||field.civil.portals.has(j))continue;
   const safe=(x,r)=>{let a=P(x);return field.clear(a[0],a[2],r)&&field.free(a[0],a[2],r)};
   let baseY=x=>{let a=P(x);return field.ground(a[0],a[2])-a[1]};
   let scenery={road,p,q,j,id,h,g,P,B,x,x2,field,side,rock,gt,city,arid,bridge,belt,safe,baseY,kind};
   if(course&&venue.pitSide&&!bridge&&(s<166||s>road.len-125)&&abs(p.k)<.0042){
    pitLaneFront(scenery,venue);continue
   }
   let cliff=!course&&slopeDetails(scenery);
   if(!cliff&&!aboveTrees)vergeDetail(scenery);
   if(aboveTrees&&!bridge){alpineSurface(scenery,venue);continue}
   if(!venue)landmark(scenery);
   if(zone=='B'&&id!=1&&id!=5)continue;
   let town=townKinds.has(kind)&&abs(p.k)<.0072&&sin(s*.019+id*.75+side*.89)>-.35;
   if(!venue&&id==0&&(s<207||s>road.len-132)){
    if(j%4==0&&side==1){
     paddockTrim(scenery);B(23,1,0,14,8.1,13.62,0xb8c6cb,19);B(15.89,2.1,0,.34,2.9,12.1,0x1c2733,22);
     B(23,6,0,16,2.61,13.71,0x32516a,2);B(15.06,5.5,0,.21,3.9,.37,0x182028);B(22,7.52,0,17,.49,13.78,0xe1e4e9);
     B(15.19,4.29,0,2,.43,13.71,0xf04a1a);
     g.label(road.pos(s-3,15.67,3.16),road.pos(s+3,15.67,3.16),road.pos(s+3,15.67,1.55),road.pos(s-3,15.67,1.55),0,0xffffff,true)
    }else if(j%5==0&&side==-1){
     paddockTrim(scenery);B(-17,-.93,0,9.2,4.22,17.22,0x86929a,19);
     for(let k=0;k<7;k++)B(-14.4-k,.62+k*.61,0,1.25,1.62+k*.34,17.18,k%3?0x455976:0xf1471c);
     B(-18,7,0,13,.32,17.22,0xc4ced8);B(-22.7,3.4,0,.216,7.2,.25,0x374659);
     for(let k=0;k<34;k++){let m=k%7;B(-14.18-m,1.48+m*.76,rng()*16-8,.4,.6,.36,paints[k%8])}
    }
    continue
   }
   if(id==1&&kind!='park'||id==5&&kind=='glass'){
    skyBlock(scenery,rng)
   }else if(id==5){
    if(kind=='yard'||kind=='depot'||kind=='dock'&&side>0)stockyard(scenery,rng)
   }else if(town&&!cliff&&!(id==2&&side<0)){
    if((j+(side==1?3:0))%8==0&&rng()>(kind=='village'?.14:.43))villageHome(scenery,rng)
   }else if(arid&&id!=4&&!cliff&&!town){
    // Broken outcrops in loose clusters, leaving broad views into the quarry.
    if(sin(s*.032+side)>-.19&&rng()>.75){
     let a=side*(w+9+18*rng()),rad=1.3+rng()*4;
     if(safe(a,rad+2.1)){
      let base=P(a,baseY(a)-3.2),top=add(base,[1.19,3.6+rng()*7.1,1.11]);
      g.tube(base,top,rad+.41,rock,23,5+floor(rng()*4),rad*.6);
      g.tube(top,add(top,[.39,rng()*1.54,.77]),rad*.6,gt,23,7,.09)
     }
    }
   }else if(!(id==2&&side<0)&&!bridge){
    let dense=denseKinds.has(kind),dry=id==4&&!dense,group=.57+.33*sin(s*.028+side+id)+.15*sin(s*.148+side*.74);
    let count=(id==7?3.2:dense?3.7:dry?.13:arid?.15:1.93)*group+(arid?.035:.12);
    if(abs(p.k)>.01&&sign(p.k)==side)count*=.58;
    for(let k=0;k<floor(count+rng());k++){
     let x=side*(w+(cliff?15:6)+rng()*(dry?23:54)),size=(.47+rng()*1.21)*(dry?.43:kind=='tea'?.69:dense?1.14:1);
     if(!safe(x,3.75*size)||road.pt(j-6).zone=='T'||road.pt(j+6).zone=='T')continue;
     if(env?.trees!=='none'&&(!env||env.density>=1||rng()<env.density)&&(!venue||rng()>ease((p.y+road.altitude-venue.treeLine+130)/130)))ins.push(...P(x,baseY(x)-.15),size)
    }
   }
   if(!venue&&!cliff&&side==1&&id!=0&&id!=5&&id!=1&&j%12==2&&!p.f&&!p.apron&&abs(p.k)<.005){
    let x=w+(p.margin??verge)-verge+4.45;
    if(!safe(x,.62))continue;
    B(x,1.5,0,.214,13.66,.214,0x796753,19);B(x,7.78,0,2.71,.15,.15,0x5d4e3d);
    let a=road.pt(j+12);
    for(let k of [-1,1])B(x+k,8,0,.138,.44,.136,0x636a73,3);
    if(!a.f&&!a.apron&&!a.zone&&abs(a.k)<.005)for(let k of [-1,1]){
     let l=P(x+k,8.14),r=P(a.w+(a.margin??verge)-verge+4.45+k,8.14,a),m=add(blend(l,r,.5),[0,-.74,0]);
     g.tube(l,m,.026,0x353841,0,3);g.tube(m,r,.026,0x353841,0,3)
    }
   }
  }
 }
 if(road.point){
  if(start===0)roadEnd(g,road,false);
  if(end>=road.pts.length-1&&start<road.pts.length-1)roadEnd(g,road,true);
  end=min(end,road.pts.length-1)
 }
 for(let j=start;j<end;j++){
  let p=road.pt(j),q=road.pt(j+1);segment(p,q,j);
  if(p.alt&&q.alt){segment(p.alt,q.alt,j,true);span=max(span,hypot(p.alt.x-p.x,p.alt.z-p.z))}
 }
 return {mesh:g.upload(),trees:ins.length?plant(({pine:3,snow:8,broadleaf:1,palm:2})[env?.trees]??treeStyle(id,road.pt(start),start,road.id)).upload(ins):null,mid:road.pos((start+end)*len/2),radius:(end-start)*len*.58+92+span}
}
function buildWorld(road){
 if(world?.road==road)return;
 if(world){
  for(let s of world.cache.values()){release(s.mesh);release(s.trees)}
  for(let t of world.tiles.values())release(t.mesh)
 }
 let field=groundField(road),chunks=[];loadBoards(field.plan);
 for(let i=0;i<road.pts.length-Number(road.point);i+=32){
  let end=min(i+32,road.pts.length),mid=road.pos((i+end)*.5*road.seg),r=0;
  for(let j=i;j<end;j++){
   let p=road.pt(j);if(p.alt)r=max(r,hypot(p.alt.x-p.x,p.alt.z-p.z))
  }
  if(road.point)r=max(r,i===0?road.extensions.before:0,end>=road.pts.length-1?road.extensions.after:0);
  chunks.push({i,end,mid,r:max(r,road.pts.slice(i,end).some(p=>p.zone==='T')?54:0,field.civil.reach.get(i)||0)})
 }
 world={road,chunks,field,cache:new Map,tiles:new Map}
}
function drawSurroundings(mirror=false){
 let {road,field,chunks,cache,tiles}=world;
 for(let ch of chunks){
  let d=hypot(ch.mid[0]-eye[0],ch.mid[2]-eye[2])-ch.r,z=cache.get(ch.i);
  if(d>range+285){
   if(mirror)continue;
   if(z){release(z.mesh);release(z.trees);cache.delete(ch.i)}
   continue
  }
  if(d>range+119||!visible(ch.mid,135+ch.r))continue;
  if(!z){z=sector(road,ch.i,ch.end,field);cache.set(ch.i,z)}
  draw(z.mesh);if(z.trees&&d<range*.84+69&&visible(z.mid,z.radius-49))draw(z.trees)
 }
 let I=floor(eye[0]/132),J=floor(eye[2]/132),n=ceil((range+114)/132);
 for(let i=I-n;i<=I+n;i++)for(let j=J-n;j<=J+n;j++){
  let x=i*132+66,z=j*132+66;
  if(hypot(x-eye[0],z-eye[2])>range+107||!visible([x,eye[1],z],110))continue;
  let key=i*100003+j,t=tiles.get(key);
  if(!t){t={i,j,mesh:field.tile(i,j)};tiles.set(key,t)}
  draw(t.mesh)
 }
 if(!mirror)for(let [k,t] of tiles)if(abs(t.i-I)>n+1||abs(t.j-J)>n+1){release(t.mesh);tiles.delete(k)}

}
function barrierDraw(road,block){
 let key='barrier'+block.size;
 if(!meshes[key]){
  let g=new Geo(),w=block.size;
  g.box(0,.62,0,w,.86,.56,0x193251);
  for(let n=0;n<9;n++){
   let x=(n/9-.5)*w;
   g.quad([x,.23,-.292],[x+w*.062,.23,-.292],[x+w*.104,.89,-.292],[x+w*.045,.89,-.292],n%2?0xff563d:0xf1f7ff,4)
  }
  for(let k of [-1,1]){
   g.box(k*w*.422,.17,0,.29,.34,1.03,0x314052);
   g.box(k*w*.421,1.13,0,.51,.15,.33,k==1?0xee1946:0x1473ff,15)
  }
  g.box(0,1.2,0,w*.57,.5,.15,0x142541);
  g.label([-w*.26,1.42,-.087],[w*.26,1.42,-.087],[w*.26,1.015,-.087],[-w*.26,1.015,-.087],4);
  meshes[key]=g.upload()
 }
 let a=road.sample(block.s);draw(meshes[key],road.pos(block.s,block.side*(block.span-block.size/2)),basis(a.h,a.grade))
}
// Driver's eye and the instruments share car space. The rim and shift LEDs
// are separate draw calls so the trim need not be rebuilt as the car turns.
function interiorGeo(){
 const g=new Geo(),trim=0x252b34,edge=0x48505b;
 let rails=[[-.09,1.495,.196],[.025,1.474,.332],[.12,1.42,.491],[.07,1.3,.67],[0,1.142,.827],[0,.943,1.018]];
 for(let j of [-1,1]){
  const P=([x,y,z],k)=>[j*(.83+x*.29+k),y,z];
  for(let i=1;i<rails.length;i++){
   let a=rails[i-1],b=rails[i];
   g.quad(P(a,-.087),P(a,.062),P(b,.062),P(b,-.087),0x14171d);
   g.tube(P(a,-.075),P(b,-.075),.018,trim,0,7);
   g.tube(P(a,.054),P(b,.054),.008,steel,3,5)
  }
  g.box(j*.89,.642,.32,.17,.59,1.32,0x141b24);
  g.box(j*.8,.81,.31,.022,.027,1.29,steel,3);
  g.box(j*.93,.93,.598,.205,.14,.19,dark,3);
  let avg=j*1.045,theta=-j*.26;
  let panel=(x,y,z)=>[avg+x*cos(theta)+z*sin(theta),.995+y,.56+z*cos(theta)-x*sin(theta)];
  for(let n=0;n<36;n++){
   const p=(i,f,z)=>{let a=i*TAU/36,k=sin(a),m=cos(a);return panel(.137*f*sign(k)*sqrt(abs(k)),.067*f*sign(m)*sqrt(abs(m)),z)};
   for(let [f,z,h,w,mat] of [[1,-.05,.91,-.069,0],[1,-.05,.97,.021,1],[.97,.021,.62,.073,1]])
    g.quad(p(n,f,z),p(n+1,f,z),p(n+1,h,w),p(n,h,w),mat?0xffffff:0x161c21,mat)
  }
  g.quad(panel(-.122,-.058,-.067),panel(.122,-.058,-.067),panel(.122,.058,-.067),panel(-.122,.058,-.067),glass,39)
 }
 g.box(0,1.546,.049,1.84,.172,.633,0x12171c);
 g.box(0,1.449,.322,1.72,.032,.081,trim);
 // Bonnet, surrounds and a padded, stitched instrument brow.
 let rows=[1.0,1.22,1.51,1.88,2.12].map(z=>[-.98,-.8,-.68,-.51,0,.51,.68,.8,.98].map(x=>[x,.922-.081*(z-1)-.04*x*x+.035*ease((abs(x)-.49)*6),z]));
 grid(g,rows,0xffffff,1);
 g.box(0,.717,.796,1.84,.436,.612,0x141b24);
 for(let x=-.81;x<.83;x+=.057)g.box(x,.954,.795,.025,.008,.116,black);
 for(let j of [-1,1]){
  g.tube([j*.808,.942,1.024],[j*.058,.951,1.07],.012,0x161a20)
 }
 g.box(0,.914,.703,1.82,.046,.485,trim);
 g.box(0,.906,.46,1.81,.018,.019,edge,3);
 for(let j=0;j<106;j++)g.box(j*.017-.89,.919,.458,.009,.002,.003,0xcc6532);
 g.box(-.358,.823,.497,.543,.29,.073,0x0a1016);
 g.box(-.358,.969,.524,.545,.031,.161,trim);
 g.box(-.358,.952,.433,.514,.003,.002,0xc54520,4);
 g.box(.175,.814,.456,.432,.154,.081,0x0d1017);
 for(let j=0;j<7;j++)g.box(.178,.759+j*.018,.407,.38,.006,.021,edge,3);
 for(let x of [-.01,.185,.37])g.box(x,.812,.397,.008,.12,.012,steel,3);
 g.box(.161,.713,.421,.326,.034,.032,dark);
 g.box(.161,.713,.4,.047,.019,.009,0xec3921,4);
 g.label([.42,.869,.453],[.704,.869,.453],[.704,.806,.453],[.42,.806,.453],0,steel);
 return g.upload()
}
function rimGeo(){
 let g=new Geo(),edge=0x48505b;
 const p=(a,r,z=0)=>[sin(a)*r,max(-.166,cos(a)*r),z];
 for(let j=0;j<72;j++){
  let a=TAU*j/72,b=TAU*(j+1)/72,hand=abs(sin(a))>.88;
  g.tube(p(a,.185),p(b,.185),hand?.023:.019,j===0||j==71?0xff4f19:hand?0x32343a:0x1b2026,0,10,abs(sin(b))>.88?.023:.019);
  g.tube(p(a,.174,-.015),p(b,.174,-.015),.00125,0xbe522b,0,5)
 }
 for(let s of [-1,1]){
  g.quad([0,.011,0],[s*.18,.016,0],[s*.17,-.029,0],[0,-.069,0],0x181d21);
  g.tube([s*.159,-.029,-.004],[s*.02,-.067,-.004],.004,0xbecad1,3);
  g.tube([s*.048,-.041,.004],[s*.018,-.164,.003],.012,edge,3);
  for(let i=0;i<4;i++)g.box(s*(.097+.022*(i%2)),-.023*floor(i/2),-.005,.014,.012,.006,i==1?0xe84620:0x474950,0)
 }
 for(let j=0;j<40;j++){
  let a=j*TAU/40,b=(j+1)*TAU/40;
  g.quad(p(a,.069,0),p(b,.069,0),p(b,.058,-.041),p(a,.058,-.041),0x363d46,3);
  g.tri([0,0,-.043],p(a,.058,-.041),p(b,.058,-.041),0x252b34);
 }
 for(let x of [-.024,-.007,.01])g.quad([x,-.01,-.044],[x+.014,.012,-.044],[x+.025,.012,-.044],[x+.011,-.01,-.044],x>0?0xff5b23:0xe8edf2,4);
 return g.upload()
}
function drawCabin(b,pos,mat){
 draw(meshes.interior||(meshes.interior=interiorGeo()),pos,mat,rgb(b.c.paint));
 let hub=add(pos,transform(mat,-.36,.842,.352));
 let tilted=matMul(mat,basis(0,-.26,-sat(b.steer*b.q.t.steer,-4.3,4.3)));
 draw(meshes.rim||(meshes.rim=rimGeo()),hub,tilted)
}
function mirrorBox(w,h){
 let m=min(w*.236,h*.417),d=m*.246;
 return [(w-m)/2,h*.026,m,d]
}
function rearMirror(r,O,h,grade,roll){
 let width=glCanvas.width,height=glCanvas.height;
 let [x,y,w,m]=mirrorBox(width,height).map(round);y=height-y-m;
 if(w<60||m<14)return;
 let ahead=[-sin(h),-grade,-cos(h)],from=add(O,[sin(h)*.28,1.25,cos(h)*.28]);
 gl.enable(gl.SCISSOR_TEST);gl.scissor(x,y,w,m);gl.viewport(x,y,w,m);
 camera(from,add(from,ahead),23,roll);aspect=w/m;
 gl.uniform2f(loc.proj,-zoom/aspect,zoom);gl.uniform2f(loc.shift,0,.1);skyDraw(terrainId(r.id));
 let range0=range;range=min(185,range);
 gl.uniform1f(loc.fogdist,range);
 let shadows=[];
 for(let b of r.all){
  if(b===r.me||b.removed||b.finished||b.wait||b.pitting||abs(roadGap(r.me.s,b.s,r.road.point?0:r.road.len))>230)continue;
  let p=r.road.sample(b.s,b.branch),o=r.road.pos(b.s,b.x,.025+b.heave,b.branch);
  if(!visible(o))continue;
  let heading=p.h+b.h,slope=p.grade*cos(b.h)-p.bank*sin(b.h);
  carDraw(b.c,o,heading,slope+b.pitch,b.roll-p.bank*cos(b.h),b.rot,b.steer,b.brake,b.kind=='cop',true,null,b.crush);
  shadows.push([o,heading,slope,-p.bank*cos(b.h)])
 }
 for(let z of r.blocks)if(!z.broken&&r.me.s-z.s>0&&r.me.s-z.s<180)barrierDraw(r.road,z);
 // Reuse the existing cache. The mirror must not evict the forward sectors.
 drawSurroundings(true);backdrop();for(let a of shadows)shadow(...a);
 range=range0;gl.disable(gl.SCISSOR_TEST);gl.viewport(0,0,width,height)
}
function raceDraw(r,alpha){
 if(world?.road!==r.road)buildWorld(r.road);
 let {road,me}=r,s=mix(me.prevS,me.s,alpha),x=mix(me.prevX,me.x,alpha),p=road.sample(s,me.branch),
   h=p.h+me.prevH+ang(me.h-me.prevH)*alpha,V=abs(me.v),cabin=opts.camera==2,first=opts.camera>0,shake=sat(me.impact/22)*.051*sin(showTime*118),O=road.pos(s,x,.015,me.branch);
 O[1]+=me.heave;
 let mat=basis(h,p.grade*cos(h-p.h)-p.bank*sin(h-p.h)+me.pitch,me.roll-p.grade*sin(h-p.h)-p.bank*cos(h-p.h));
 if(cabin){
  let from=add(O,transform(mat,-.36+sat(me.ay*.0017,-.019,.019),1.19+shake*.43,-.224-me.ax*.0016));
  let dir=transform(mat,0,-.047,1);
  camera(from,add(from,dir),70+sat(V/55)*3,me.roll-p.bank)
 }else if(first){
  let from=add(O,transform(mat,-.21,1.253+shake,1.05)),dir=basis(h,p.grade-.092+me.pitch*.41).slice(6);
  camera(from,add(from,dir),66+sat(V/52)*7,me.roll*.36)
 }else{
  let yaw=h-ang(h-p.h)*.25+me.yaw*.07-sat(me.slide.angle,-42,42)*PI/180*.54,dist=7.48+sat(V*.029)*.65;
  // Let the horizon convey the climb without losing the road over a crest.
  let pitch=(p.grade*.77+road.sample(s+15,me.branch).grade*.23)*.66*cos(yaw-p.h);
  let from=add(O,[-sin(yaw)*dist,3.14-pitch*dist+shake, -cos(yaw)*dist]);
  // Keep the camera on the drivable side of the barriers during spins.
  let backS=s-dist*cos(yaw-p.h),backX=x-dist*sin(yaw-p.h);
  let rear=road.sample(backS,me.branch);
  let ux=(from[0]-rear.x)*cos(rear.h)-(from[2]-rear.z)*sin(rear.h);
  let safeX=sat(ux,-rear.w-rear.L-.69,rear.w+rear.R+.69);
  if(abs(ux-safeX)>.001)from=road.pos(backS,safeX,3.22+shake,me.branch);
  let to=add(O,[sin(yaw)*7,1.13+7*pitch,cos(yaw)*7]);
  camera(from,to,54+sat(V/48)*9,me.roll*.14)
 }
 gl.uniform2f(loc.shift,0,cabin?0:first?-.095:isTouch()?.187:.068);skyDraw(terrainId(road.id));let contacts=[];stageGate(r);
 for(let block of r.blocks)if(!block.broken&&block.s-r.me.s<range&&block.s-r.me.s> -15)barrierDraw(road,block);
 for(let b of r.all){
  if(b.removed||b.wait||b.finished&&b!==me||cabin&&b===me||b.pitting&&b!==me)continue;
  let s=mix(b.prevS,b.s,alpha),x=mix(b.prevX,b.x,alpha),p=road.sample(s,b.branch),origin=road.pos(s,x,.022,b.branch);
  if(b!==me&&!visible(origin))continue;
  let h=p.h+b.prevH+ang(b.h-b.prevH)*alpha,dist=hypot(...sub(origin,eye));
  if(!first&&b!==me&&dist<3.22)continue;
  let slope=Math.atan(p.grade)*cos(h-p.h)-p.bank*sin(h-p.h),crossFall=-p.bank*cos(h-p.h)-p.grade*sin(h-p.h);
  contacts.push([origin.slice(),h,slope,crossFall]);
  origin[1]+=b.heave;
  carDraw(b.c,origin,h,slope+b.pitch,b.roll+crossFall, mix(b.prevRot,b.rot,alpha),b.steer,max(b.brake,b.slide.lock),b.kind=='cop',dist>[34,53,74,91][quality],b.wheels,b.crush)
 }
 drawSurroundings();backdrop();for(let k of contacts)shadow(...k);slideParticles(r);
 if(opts.ghost&&r.trial?.pb)drawGhost(r,O);
 if(cabin){
  drawCabin(me,O,mat);
  if(quality>0&&W>630)rearMirror(r,O,h,p.grade,me.roll)
 }
}
function drawGhost(r,O){
 let a=replayAt(r,r.time+r.penalty);
 if(!a||!visible(a.pos))return;
 let dist=hypot(...sub(a.pos,O)),fade=ease((dist-2.7)/5)*(1-ease((dist-115)/72));
 if(fade<.025)return;
 let {p,h}=a,slope=Math.atan(p.grade)*cos(h-p.h)-p.bank*sin(h-p.h),cross=-p.bank*cos(h-p.h)-p.grade*sin(h-p.h);
 const shell=()=>carDraw(r.trial.shell,a.pos,h,slope,cross,a.s/.34,0,0,false,true);
 // Draw only the closest surface, so windows, spokes and inner panels
 // cannot add up to an opaque obstacle over the racing line.
 gl.colorMask(false,false,false,false);shell();gl.colorMask(true,true,true,true);
 gl.enable(gl.BLEND);gl.depthMask(false);gl.uniform1f(loc.replay,fade);shell();
 gl.uniform1f(loc.replay,0);gl.depthMask(true);gl.disable(gl.BLEND)
}

// Tangent extensions carry the grid and stopping area. A linked stage has
// an open exit, while the last finish is capped with a striped barricade.
// Build the approach and deceleration lanes outside the measured route. Use
// the same shader coordinates, bank, shoulders and collision edge as the race.
function roadEnd(g,road,finish){
 let s=finish?road.len:0,dir=finish?1:-1,p=road.pt(finish?road.pts.length-1:0);
 let extent=finish?road.extensions.after:road.extensions.before,z=s+dir*extent;
 let w=p.w+p.margin,count=ceil(extent/road.seg),mod=road.mod;
 const a=min(s,z),b=max(s,z),sideWall=mod.venue?.kind!=='climb'&&mod.venue;
 const A=(x,at,y=0)=>road.pos(at,x,y);
 let material=(p.skin?29+p.skin:5)+64*(p.stripe||0);
 for(let j=0;j<count;j++){
  const lo=mix(a,b,j/count),hi=mix(a,b,(j+1)/count),P=road.sample(lo),Q=road.sample(hi);
  const c=(x,y=0)=>civilPoint(P,x,y),d=(x,y=0)=>civilPoint(Q,x,y);
  let corners=[c(-w),c(w),d(w),d(-w)],n=unit(cross(sub(corners[3],corners[0]),sub(corners[1],corners[0])));
  for(let i of [0,1,2,0,2,3])
   g.vert(corners[i],n,[p.w,p.lanes,0],material,[i===1||i===2?w:-w,i>1?hi:lo]);
  for(let side of [-1,1]){
   let x=side*w,u=side*(p.w+mod.shoulder);
   if(mod.buffer)g.quad(c(u,.018),c(x,.018),d(x,.018),d(u,.018),mod.environment.runoff??0xa08968,19);
   g.quad(c(x),c(x,-20),d(x,-20),d(x),0x746d57,12);
   g.quad(c(x,-.04),c(x,.17),d(x,.17),d(x,-.04),0x6d7174,19);
   g.quad(c(x,sideWall?.12:.43),c(x,.74),d(x,.74),d(x,sideWall?.12:.43),0x87949a,3);
   g.quad(c(x,.74),c(x+side*.17,.74),d(x+side*.17,.74),d(x,.74),0xbdc9cf,3);
   g.box(...c(x+side*.09,.34),.14,1,.14,0x667079,3,p.h);
   if(j%4===0)g.box(...c(x+side*.09,.84),.16,.11,.15,0xffc25c,4,p.h)
  }
 }
 if(finish&&mod.next!=null)return;
 // A closed works barrier and amber markers belong only at a true dead end.
 const panels=ceil(w*2/1.4),step=2*w/panels;
 for(let i=0;i<panels;i++){
  let x=(i+.5)*step-w;
  g.box(...A(x,z,.54),step+.016,1.08,.52,i%2?0xe34922:0xf1ebdb,0,p.h);
  g.box(...A(x,z,.81),step+.02,.146,.54,i%2?0xffe9bb:0xe24621,0,p.h);
  if(!(i%2))g.box(...A(x,z,1.18),.2,.21,.22,0xff9d24,4,p.h)
 }
}
