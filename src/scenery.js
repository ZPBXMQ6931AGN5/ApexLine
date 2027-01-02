// Route furniture is generated once per streamed sector.
function slopeDetails(o){
 let {road,p,q,j,id,h,g,P,B,x,x2,field,side,rock,gt,city,arid,bridge,belt,safe,baseY,kind}=o;
 let hill=!!passes[id],step=road.seg,turn=p.turn,dir=sign(p.k),s=p.s,rng=randGen(j*1837+id*9067+side*83);
 let ex=d=>x+side*d,next=d=>x2+side*d;
 if(bridge){
  // Steel expansion joints running across both halves of the deck.
  if(j%11==0&&side==1){
   for(let z of [.06,.24])g.quad(P(-p.w-1.5,.023,p,z),P(p.w+1.5,.023,p,z),P(p.w+1.5,.023,p,z+.115),P(-p.w-1.5,.023,p,z+.115),0x24292f,3)
  }return
 }
 if(p.f||p.apron||q.f||q.apron||q.zone||id==0)return;
 if(p.bars&&road.mod?.lines!==false){
  // Paired narrowing distance bars lead the eye toward the apex.
  let v=p.w-.35-mix(1.18,.36,ease((p.bars.start-s)/100));
  for(let a of [.1,.67])g.quad(P(side*v,.018,p,a),P(side*(p.w-.35),.018,p,a),P(side*(p.w-.35),.018,p,a+.21),P(side*v,.018,p,a+.21),0xe4dfc7)
 }

 if(turn&&turn.dir==side&&turn.k>.009){
  // Raised inside edge blocks. The strips use the same bank and grade as the pavement.
  belt(ex(-1.51),.035,ex(-1.02),.06,(j%2?0xe5e6d7:0xc94322),0,next(-1.51),next(-1.02))
 }

 if(city&&id==1&&kind=='homes'&&sin(s*.021)>.03&&side==1&&!field.plan.at.has(j)&&!field.plan.at.has(j+1)){
  belt(ex(.34),.22,ex(.34),1.08,0x4f5964,19,next(.34),next(.34));
  belt(ex(.34),1.08,ex(.34),2.6,0x596d7e,2,next(.34),next(.34));
  for(let y of [1.09,1.49,2.64])belt(ex(.31),y,ex(.31),y+.08,0x2d414e,3,next(.31),next(.31));
  B(ex(.29),1.4,0,.123,2.8,.092,0x91afbd,3)
 }
 if(!city){
  // Drain channels with recessed grates and road studs on the shoulder.
  belt(ex(-.514),.018,ex(-.114),.018,id==8?0xa9afb5:0x646462,0,next(-.514),next(-.114));
  if(j%5==2){
   B(ex(-.31),.023,0,.347,.033,.65,0x272b2b);
   for(let z of [-.24,-.11,.02,.15,.28])B(ex(-.32),.041,z,.34,.025,.033,0x97999b,3)
  }
 }
 if(hill){
  // The outer side opens onto a valley. The inner cut follows a continuous
  // spline, with chamfered ends, anchored mesh and stepped masonry.
  let height=a=>{
   let high=side==(id==3&&a.s>12300?-1:1);
   let scene=districtAt(road.id,a.s)[3];
   let open=scene=='tea'||scene=='pavilion'||scene=='cascade'||scene=='belt'||townKinds.has(scene);
   let rise=high?sin(a.s*.0177+id)*.23+.56+.26*sin(a.s*.0043+id)+.075*cos(a.s*.038)-(open?.32:0):0;
   let fallback=high?.14:0,fade=1;
   let k=round(a.s/step);
   for(let n=-6;n<=6;n+=2){let v=road.pt(k+n);if(v.zone||v.f||v.apron)fade=min(fade,abs(n)/6)}
   return ease((rise-fallback)*1.34)*fade*(4.35+sin(a.s*.036)*1.09+sin(a.s*.096)*.31);
  };
  let le=height(p),ri=height(q);
  if((le>.09||ri>.09)&&safe(ex(6.95),2.37)){
   let a=ex(.64),z=next(.64),A=ex(.64+le*.23),Z=next(.64+ri*.23);
   let surf=(i,j,k,l,c,m,y,v)=>g.quad(i,j,k,l,c,m,[[0,s],[y,s],[v,s+step],[0,s+step]]);
   surf(P(a,-4),P(A,le),P(Z,ri,q),P(z,-4,q),id==9?0x635556:0x8b8b7b,26,le+4,ri+4);
   let r=(a)=>.9*sin(a.s*.31)+.68*sin(a.s*.52);
   let u=ex(4.4+r(p)),v=next(4.4+r(q)),t=le*1.87+r(p)*.54,f=ri*1.87+r(q)*.54;
   let topA=P(u,t),topB=P(v,f,q),e=P(A,le),E=P(Z,ri,q);
   g.tri(e,topA,topB,rock,23);g.tri(e,topB,E,rock,23);
   let ledgeA=P(ex(8.3),le*.96),ledgeB=P(next(8.3),ri*.96,q);
   g.quad(topA,ledgeA,ledgeB,topB,gt,12);
   let footA=P(ex(10.86),-6),footB=P(next(10.86),-6,q);
   g.quad(ledgeA,footA,footB,ledgeB,rock,23);
   if(le<.15||ri<.15||j%7==0){
    g.tri(e,topA,P(a,-5),rock,23);g.tri(topA,ledgeA,P(a,-5),gt,12);g.tri(ledgeA,footA,P(a,-5),rock,23)
   }
   if(min(le,ri)>1.5){
    let peg=(x,y,a)=>P(x+side*y*.23-side*.044,y,a);
    for(let y=.76;y<le-.24;y+=1.35){
     B(a+side*(y*.23-.04),y,0,.19,.27,.29,0x565c59,3);
     B(a+side*(y*.23-.135),y,0,.09,.087,.085,0xa2a9a8,3)
    }
    if(j%84<32){
     surf(peg(a,.33,p),peg(a,le,p),peg(z,ri,q),peg(z,.33,q),0x494f4c,27,le-.33,ri-.33);
     g.tube(peg(a,.2,p),peg(a,le,p),.039,0x424d51,3,4)
    }
   }
   if(!arid&&le>1)for(let n=0;n<3;n++){
    let t=rng(),center=blend(e,E,t);let tip=add(center,[-side*cos(h)*.29,.4+rng()*.55,side*sin(h)*.29]);
    g.tri(center,tip,blend(e,E,t+.14),n==2?0x738948:0x456633,21)
   }
   return true
  }
 }
 if((hill||id==2&&side==1||id==8)&&j%7!=0&&safe(ex(3.79),.53)){
  // A variable bank of reeds and roadside grass.
  let y=baseY(ex(3.84));if(y< -4)return;
  for(let i=0;i<8;i++){
   let z=rng()*3.2-1.59,dx=ex(1.9+rng()*1.33),hi=rng()*.74;
   let top=arid?0xc2a16c:id==8?0xdde4d2:i%2?0x879053:0x557534;
   g.tri(P(dx,y-.5,p,z-.25),P(dx+side*.32,y+hi+1.01,p,z-.04),P(dx,y-.39,p,z+.37),top,21)
  }
 }
}
function landmark(o){
 let {road,p,q,j,id,h,g,P,B,x,x2,field,side,rock,gt,city,arid,bridge,belt,safe,baseY,kind}=o;
 if(p.f||p.apron||p.zone||id==0||abs(p.k)>.008)return;
 let s=p.s,w=p.w;
 if((townKinds.has(kind)||kind=='park'||kind=='marina')&&j%127==75&&side==1){
  let a=w+6.9,y=baseY(a);
  if(!safe(a,3.89)||y>1||y< -4)return;
  B(a,y*.5-1.08,0,5.7,2.3-y,9.41,0x999993,19);
  for(let z of [-3.88,0,3.88])B(a+1.07,1.79,z,.14,3.6,.15,0x43645b,3);
  B(a+1.22,1.66,0,.111,2.13,7.6,0x41596a,2);
  B(a,3.62,0,4.3,.22,8.43,id==8?0xeeefee:0x365245,3);
  B(a-2.12,3.56,0,.09,.35,8.43,0xefa84e);
  B(a,.65,0,.76,.23,5.6,0x935539);
  for(let z of [-2,2])B(a,.32,z,.33,.66,.52,0x3c4b56);
  B(a-1.97,1.43,-2.5,.14,2.83,.116,0x384653,3);
  signPanel(g,P(a-1.97,2.32,p,-2.62),h+.13,1.06,1.16,field.plan.bus)
 }
}

// Select an appropriate canopy for a block, with more than one species
// through forested districts. Only one instanced draw per road sector.
function treeStyle(id,p,start,route=id){
 let style=districtAt(route,p.s)[3];
 if(style=='oasis'||style=='beach')return 2;
 if(id==8)return 8;
 if(id==4)return 4;
 if(style=='tea'||style=='bamboo'||style=='village'||style=='park')return 1;
 if(id==7)return start%96==32?7:1;
 if(id==3&&start%160==64)return 1;
 if(id==0&&style=='woods')return 3;
 return id
}
function skyBlock(o,rng){
 let {kind,p,j,safe,baseY,side,B,g,P}=o;
 let homes=kind=='homes',downtown=kind=='glass',wideGap=kind=='expo'||kind=='arena';
 let spacing=homes?10:wideGap?13:downtown?8:9;
 if((j+(side>0?3:0))%spacing!=0)return;
 for(let row=0;row<(downtown?3:2);row++){
  if(rng()<(wideGap?.34:.099))continue;
  let x=side*(p.w+19.1+row*29.3+6*rng()),w=12+rng()*8,l=14+rng()*4.71;
  if(!safe(x,hypot(w,l)*.5+1)||abs(p.k)*abs(x)>.34)continue;
  let Y=baseY(x)-8,H=(homes?17:downtown?39:24)+(row*9+17+(downtown?50:18))*rng(),top=Y+H,
   skin=[0x4c4b5e,0x43586c,0x747577,0x2d4252,0x5b5154][floor(rng()*5)],
   type=floor(rng()*5),glow=[0x83e0f7,0xfa7c55,0xffdf86,0x6affdc][floor(rng()*4)];
  if(type==1&&!homes){
   let r=min(w,l)*.53;g.tube(P(x,Y),P(x,top),r,skin,10,12,r*.84);
   for(let y=top-1;y>Y+13;y-=9.1){
    let a=r*(.84+.16*(top-y)/H)+.13;g.tube(P(x,y),P(x,y+.41),a,y==top-1?glow:metalTrim(),y==top-1?4:3,12)
   }
  }else{
   B(x,Y+H*.5,0,w,H,l,skin,10);
   B(x,top+.15,0,w+.62,.52,l+.63,metalTrim());
   B(x,top+1.76,0,w*.4,3.26,l*.57,0x45505f,22);
   if(type==2){
    B(x,top+5.6,0,w*.8,11,l*.71,skin,10);
    B(x,top+11.3,0,w*.86,.24,l*.76,glow,4)
   }
   if(type==3||homes)for(let k=-1;k<2;k++)
    B(x-side*(w*.5+.25),Y+H*.5,k*l*.38,.56,H,1.38,0x8a8382,19);
   if(!homes&&type!=2)B(x,top-.94,0,w+.18,.22,l+.18,glow,4);
   if(downtown)B(x-side*w*.508,top-H*.47,-l*.47,.24,H*.94,.32,glow,4);
  }
  B(x,Y+6,0,w+1.7,12,l+1,0x56616d,19);
  if(type==4){B(x,top+5.65,0,.19,5.91,.19,0x526579);B(x,top+8.66,0,.26,.32,.26,0xff3518,4)}
 }
 function metalTrim(){return homes?0x898889:0x4b5663}
}
function stockyard(o,rng){
 let {p,j,B,kind,side,baseY,safe}=o;
 if((j+(side==1?2:0))%5||rng()<.19)return;
 for(let row=0;row<(kind=='yard'?3:1);row++){
  let x=side*(p.w+13.5+row*7.7);
  if(!safe(x,7.33))continue;
  let Y=baseY(x),count=1+floor(rng()*(kind=='yard'?5:3));B(x,Y-2,0,6.1,5.09,14.84,0x4a5261,19);
  for(let k=0;k<count;k++){
   let c=[0xd0552a,0x266692,0xc7913b,0x407b75,0xb8b8b0,0x804738][floor(rng()*6)];
   B(x,Y+1.91+k*2.8,0,3.2,2.76,11.97,c,22);
   B(x-side*1.62,Y+3.24+k*2.8,0,.14,.105,12.02,0x9bacae,3)
  }
 }
}

const groundPalette=[
 {lawn:0x84a859,woods:0x487144},{park:0x3c7347,expo:0x4c505e,homes:0x4c5655},
 {beach:0xdac58c,village:0x939960,marina:0x8b8f70},{tea:0x718739,bamboo:0x4e743d,village:0x8c8d5f,woods:0x516f44},
 {oasis:0xa6a057,pump:0xba8758,mesa:0xd18a51},{tank:0x464351,depot:0x454e5b,dock:0x29384e},
 {belt:0x837467,bench:0xa28664,mesa:0x7c6c67},{tea:0x638438,woods:0x2e5534,stilt:0x5d793d},
 {lodge:0xc5d0da,woods:0xb4c3cf,snow:0xe8eef8},{lava:0x3f272a,steam:0x644843,basalt:0x343339}
];
function broadleaf(g,id,rng){
 const desert=id==4;
 for(let k=0;k<8;k++){
  let yaw=2.399*k,d=k==7?.14:1.24+rng()*.32,H=k==7?6.2:4.12+1.7*rng();
  let x=cos(yaw)*d,z=sin(yaw)*d,r=(1.31+.56*rng()),yScale=desert?.54:.8+rng()*.37;
  let color=(desert?[0x808146,0x979059,0x857432]:[0x487439,0x395f37,0x698c40,0x2f633d,0x578235,0x496b33])[floor(rng()*(desert?3:6))];
  g.tube([0,1.23,0],[x,H-.17,z],.132,0x5b442e,0,4,.059);
  let ring=(i,t,radius)=>{
   let a=i*TAU/7+yaw+t*.6,b=radius*r*(.86+.26*sin(2.47*k+i*2.69+t));
   return [x+cos(a)*b,H+(t+.13*cos(i*4.17+k))*yScale*r,z+sin(a)*b]
  };
  for(let j=0;j<7;j++){
   let b=(j+1)%7,A=ring(j,-.42,.91),B=ring(b,-.42,.91),D=ring(j,.39,1),E=ring(b,.39,1);
   g.tri([x,H-r*yScale*.91,z],A,B,color,38);
   g.quad(A,D,E,B,color,38);g.tri(D,[x+.23,H+r*yScale*.94,z-.1],E,color,38);
   let tip=ring(j,.03,1.16);g.tri(A,tip,E,color,38)
  }
 }
}
function villageHome(o,rng){
 let {p,side,g,h,id,safe,baseY,P}=o,x=side*(p.w+15.84+rng()*4.1);
 if(!safe(x,10.5))return;
 let Y=baseY(x);if(abs(Y-baseY(x+5.31))>3.4||abs(Y-baseY(x-5.31))>3.4)return;
 let base=P(x,Y),C=cos(h),S=sin(h),q=(a,b,z)=>[base[0]+a*C+z*S,base[1]+b,base[2]-a*S+z*C];
 let box=(a,b,z,w,v,l,c,m=0)=>g.box(...q(a,b,z),w,v,l,c,m,h);
 let pick=ar=>ar[floor(rng()*ar.length)],wall=pick([0xb8a993,0xddd2ae,0xe4d5c8,0xc6c8b6,0xd4bb9a,0xdcdbcd]);
 let roof=id==8?0xe0edf3:id==2?pick([0xb05032,0x9b623d,0xbd6e4e]):pick([0x41454a,0x504743,0x674332]);
 let floors=rng()<.57?2:1,H=3*floors+.58,rise=id==8?4.31:1.55+rng()*1.21,W=4.27+.63*rng(),D=5.2+rng()*1.5;
 box(0,H/2-2.5,0,W*2,H+5,D*2,wall,19);box(0,.19,0,W*2+.26,.79,D*2+.19,0x77746a,19);
 for(let a of [-1,1]){
  g.quad(q(0,H+rise,-D-.63),q(0,H+rise,D+.63),q(a*(W+.58),H,D+.63),q(a*(W+.58),H,-D-.63),roof,22);
  g.tri(q(0,H+rise,a*D),q(W,H,a*D),q(-W,H,a*D),wall);
  box(a*(W+.5),H-.07,0,.17,.24,2*D+1.4,0x523f38);
  for(let k=0;k<floors;k++){
   let b=k*3+1.97;for(let z of [-3.58,0,3.58]){
    if(z==0&&k==0){
     box(-side*W,1.45,0,.34,2.67,1.45,0x61422a);box(-side*(W+.68),2.97,0,1.84,.24,2.38,roof);continue
    }
    box(-side*(W+.06),b,z,.2,1.79,1.78,0xeaddbd);box(-side*(W+.18),b,z,.08,1.51,1.56,0x39536b,2);
    box(-side*(W+.24),b,z,.066,1.52,.07,0xe5e0cb)
   }
   for(let X of [-1.93,1.93]){
    box(X,b,a*D,1.73,1.61,.24,0xe3dabe);box(X,b,a*(D+.14),1.53,1.42,.08,0x31485a,2);box(X,b,a*(D+.19),.07,1.43,.054,0xece6d8)
   }
  }
 }
 if(rng()>.37||id==8)box(2.41,H+1.35,-3,.76,rise+2.7,1.06,0x81574d,19)
}

// Fill the sliver between the safety barrier and the coarser terrain.
// Anchoring to both road rings keeps tufts and snowbanks on the embankment.
function vergeDetail(o){
 const {g,id,p,q,x,x2,side,field,j,P,road,kind}=o;
 if(p.f||p.apron||q.f||q.apron||q.zone||o.bridge||p.zone||field.civil.portals.has(j+1))return;
 let town=id===1||id===5||townKinds.has(kind),snow=id===8,desert=id===4,stone=id===6||id===9;
 let rng=randGen(j*71437+id*482+side*533+1376),height=snow?.25:town?.04:-.09;
 let edge=(a,X,d,y)=>P(X+side*d,y,a),m=town?2.55:1.97;
 let A=P(x,-.042),B=P(x2,-.042,q),U=edge(p,x,m,height),V=edge(q,x2,m,height);
 let foot=(a,X)=>{
  let v=edge(a,X,6.9,0);return raised(v,min(v[1]-.6,field.ground(v[0],v[2])-.56))
 };
 let tint=road.mod?.ground??(town?0x81888a:snow?0xcbd9e6:desert?0xc89655:stone?0x73625a:id===7?0x406436:id===0?0x658445:0x748141);
 g.quad(A,B,V,U,tint,town?19:12);
 g.quad(U,V,foot(q,x2),foot(p,x),tint,12);
 if(town||!id&&!road.mod?.venue||quality<1||road.mod?.environment?.trees==='none')return;
 if(rng()>.74*(road.mod?.environment?.density??1))return;
 let patch=sin(p.s*.087+side)+.54*cos(p.s*.203),base=blend(blend(A,B,rng()),blend(U,V,rng()),.48+.43*rng());
 if(stone||snow||desert&&rng()>.62){
  if(patch<-.46)return;
  let count=2+floor(rng()*4);
  for(let i=0;i<count;i++){
   let w=.17+rng()*(snow?.74:.52),a=add(base,[rng()-.5,-.25*w,rng()-.5]),b=add(a,[w*.28,w*(.46+rng()),w*.18]);
   let color=snow?0xdde7e8:desert?0xb57f4d:id===9?0x524849:0x746960;
   g.tube(a,b,w,color,snow?12:23,5,.009)
  }
  return
 }
 if(patch<-.59)return;
 let colors=desert?[0xb9a159,0xe0b877,0x99803f]:id===7?[0x438151,0x1d593d,0x649542]:[0x859853,0x68843c,0x486437,0xa6a05c];
 for(let i=0;i<(quality>1?17:8);i++){
  let a=i*2.41,c=cos(a),s=sin(a),r=rng()*.74,w=.038+rng()*.079,h=(id===7?.54:.26)+rng()*.48;
  let xx=base[0]+c*r,zz=base[2]+s*r,y=base[1]-.059,tip=[xx+c*h*.46,y+h,zz+s*h*.46];
  g.tri([xx-w*s,y,zz+w*c],[xx+w*s,y,zz-w*c],tip,colors[i%colors.length],21);
  if(i%4===2&&patch>.8)g.tri(offsetY(tip,-.055),add(tip,[.07,.04,.02]),add(tip,[-.035,.06,.051]),id===7?0xfb9461:0xf6de9b,0)
 }
}
function paddockTrim(o){
 let {j,g,B,P,side,p}=o;
 if(side>0){
  // Observation gallery, mullions and pit markers.
  for(let z of [-5.7,-2.86,0,2.86,5.7])B(14.93,5.8,z,.18,2.39,.12,0x303b46,3);
  B(14.6,4.64,0,1.47,.11,13.74,0xf2e7d4,4);
  B(15,7.89,0,.095,.34,13.7,0x274255,3);
  for(let z of [-5.2,5.2]){
   B(15.73,1.72,z,.31,3.42,.44,0x47515b,19);
   for(let y of [.3,.87,1.44])B(15.53,y,z,.16,.25,.46,0xfda22e)
  }
 }else{
  B(-12.46,2.32,0,.16,.11,17.34,0x657989,3);
  for(let z of [-6,-2,2,6]){
   B(-12.46,1.85,z,.065,1.09,.065,0xc9d3df,3);
   g.tube(P(-22.7,5.5,p,z),P(-13,6.85,p,z),.093,0x7c8c99,3,4);
   g.tube(P(-22.7,6.9,p,z),P(-22.7,-2,p,z),.126,0x556478,3,5)
  }
 }
}

// Optional race venues use the same sampled edge and crossfall as the
// drivable surface. The apron, paint and rumble strips follow every seam.
function competitionSurface(g,road,p,q,j,v,P,B,belt){
 const closed=!road.point,spacing=road.seg;
 for(let d of [-1,1]){
  const a=d*p.w,b=d*q.w;
  belt(a-d*.17,.022,a-d*.035,.022,0xf4f2df,0,b-d*.17,b-d*.035);
  let inside=d*p.k>.0023,exit=d*p.k<-.0023&&v.kind==='gp';
  if((inside||exit)&&!p.zone){
   let w=min(p.margin-.08,inside?1.08:.8);
   if(w>.22){
    let color=v.kerbs[j%2];
    belt(a,.023,a+d*w,.068,color,0,b,b+d*w);
    belt(a+d*w,.068,a+d*w,.01,0x6e6e6b,0,b+d*w,b+d*w)
   }
  }
 }
 // Staggered grid boxes align with the start grid, even with banking.
 let dist=road.len-p.s;
 if(closed&&dist>1&&dist<112&&round(dist/spacing)%2===0){
  let x=(round(dist/spacing)%4?-1:1)*min(2.55,p.w-1.44);
  let stripe=(a,b,c,d)=>g.quad(P(a,.033,p,c),P(b,.033,p,c),P(b,.033,p,d),P(a,.033,p,d),0xfffbea);
  stripe(x-1.15,x+1.15,0,.115);stripe(x-1.15,x-1.05,-1,0);stripe(x+1.05,x+1.15,-1,0)
 }
 if(j===0)for(let n=-2;n<=2;n++){
  B(n*.62,5.26,0,.54,.66,.47,0x17212c);
  for(let y of [5.1,5.39])B(n*.62,y,-.242,.22,.22,.06,0x682a2b,3)
 }
}
function trackBoundary(v,x,X,belt,B,d,j,p,field){
 let race=v.kind==='gp',edge=x+d*.15,end=X+d*.15;
 if(race){
  let tint=v.kerbs[floor(j/4)%2];
  belt(x,0,x,.91,tint,19,X,X);
  belt(x,.91,edge,.91,0xb7c1bf,3,X,end)
 }else{
  for(let y of [.3,.5,.7])belt(x,y,x,y+.15,0xadb8b7,3,X,X);
  B(edge,.4,0,.16,.91,.14,0x788580,3)
 }
 let nearGrid=p.s<190||p.s>field.trackEnd-165;
 if(nearGrid||race&&d*p.k<-.0025||!race&&j%104<40){
  let h=nearGrid?3.4:2.25;
  B(edge,h*.5,0,.072,h,.079,0x42515b,3);
  for(let y of [1.19,h-.43,h])belt(edge,y,edge,y+.027,0x475258,3,end,end);
  if(j%4===0)B(edge,1.08,0,.18,.17,.11,0xf4d197,4)
 }
}
function pitLaneFront({road,g,p,P,B,field,x,side,j,safe,baseY},v){
 if(j%4)return;
 const mid=x+side*12.8,span=road.seg*3.93;
 if(!safe(mid,8.9))return;
 let y=min(-1.24,baseY(mid)-.5),col=v.kerbs[0],at=(r,h,z,w,dy,d,c,m=19)=>B(x+side*r,h,z,w,dy,d,c,m);
 if(side===v.pitSide){
  at(12.8,(4+y)/2,0,11.4,4-y,span,0xb2b7b4);
  at(12.3,5.4,0,12.9,2.88,span,0x2d4f65,2);
  at(12.1,7,0,14.46,.37,span,0xe7ebe6);
  at(5.8,4.06,0,.76,.42,span,col,3);
  for(let z of [-4.4,0,4.4]){
   at(7.06,1.66,z,.14,3.32,4.1,0x212c39,0);
   at(6.9,3.48,z,.18,.12,3.78,0xf2ebce,4);
   at(5.73,5.5,z,.23,2.67,.185,0xb3babc,3)
  }
  let z=side*2.47;
  g.label(P(x+side*5.36,6.08,p,-z),P(x+side*5.36,6.08,p,z),P(x+side*5.36,4.68,p,z),P(x+side*5.36,4.68,p,-z),0,0xffffff,true)
 }else{
  at(13,(1+y)/2,0,11.9,1-y,span,0x808781);
  for(let i=0;i<8;i++)at(7.6+i*1.39,1+i*.58,0,1.53,1.22+i*.45,span,i%3?0x536375:col);
  at(12.81,8.4,0,14.17,.39,span,0xc5d1d6);
  for(let z of [-5.57,5.57])at(18.42,3.5,z,.24,9.86,.24,0x485765,3);
  let rng=randGen(j*724+road.id*104);
  for(let n=0;n<(quality>0?37:12);n++){
   let row=floor(rng()*7);
   at(7.57+row*1.39,1.89+row*.805,(rng()-.5)*span,.42,.64,.39,[col,0xd9bd91,0xf2ad51,0x4ba0cd,0x192133][n%5],0)
  }
 }
}
function alpineSurface(o,v){
 let {g,p,q,j,side,P,B,x,x2,road,belt,field,baseY,safe}=o;
 let rng=randGen(1315*j+14*side+16),rock=road.mod.rock??0x846f60;
 let far=x+side*6,far2=x2+side*6;
 let point=(a,z)=>{let m=P(z,0,a);m[1]=min(a.y-.34,field.ground(m[0],m[2])-.09);return m};
 g.quad(P(x,-.046),P(x2,-.046,q),point(q,far2),point(p,far),0x96856d,23);
 if(j%7===0){
  B(x+side*.19,.67,0,.085,1.62,.086,0xfd7320);
  B(x+side*.19,1.23,0,.11,.24,.108,0xffedcd,4)
 }
 for(let n=0;n<3;n++){
  let dist=x+side*(4.9+rng()*23),r=.7+rng()*3.1;
  if(!safe(dist,r+.45))continue;
  let y=baseY(dist),a=P(dist,y-r*.71),b=P(dist+side*.3*r,y+r*.82),c=add(b,[.13*r,r*.54,.3*r]);
  g.tube(a,b,r,rock,23,6,r*.61);
  g.tube(b,c,r*.61,p.y+road.altitude>v.treeLine+440&&rng()>.67?0xd6dedf:0x887761,23,6,.013)
 }
}
