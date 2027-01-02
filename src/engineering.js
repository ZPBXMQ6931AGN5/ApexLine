// Structure styles remain separate from the B / T / V road classes used by
// weather, navigation, collision limits and the recording format.
const bridgeKinds=['girder','arch','frame','stayed','suspension'];
const tunnelKinds=['mountain','urban','underwater'];
const centrePaint=['double','solid','dashed','dashLeft','dashRight','none'];
const crossingsByRoute=[
 [],
 ['frame','urban','stayed','girder','urban','frame','suspension'],
 ['stayed','underwater','arch','suspension','mountain','girder'],
 ['mountain','arch','mountain','frame','mountain','girder'],
 ['arch','mountain','frame','stayed'],
 ['stayed','underwater','frame','suspension','urban','girder'],
 ['mountain','frame','mountain','girder','mountain','arch'],
 ['stayed','mountain','arch','mountain','suspension','mountain','frame'],
 ['mountain','suspension','mountain','stayed','mountain'],
 ['mountain','arch','mountain','frame','mountain','girder','mountain'],
 ['stayed','underwater','suspension','arch'],
 ['girder','urban','underwater','stayed','frame','urban'],
 ['arch','mountain','frame','mountain','girder','mountain'],
 ['mountain','stayed','arch','mountain','frame'],
 ['suspension','mountain','arch','mountain','stayed'],
 ['mountain','arch','mountain','girder','mountain','frame','stayed','mountain']
];
function spanDefaults(id,spans,mod){
 return spans.map(([type,start,end,style],index)=>{
  let kind=style??(!mod?crossingsByRoute[id]?.[index]:null);
  if(!kind)kind=type==='T'?([1,5].includes(terrainId(id))?'urban':'mountain'):type==='V'?'girder':end-start>510?'stayed':'girder';
  return [type,start,end,kind]
 })
}
// The stock cut-and-cover approaches descend continuously to the tunnel.
// Imported vertical profiles are always authoritative.
function approachCut(spans,s){
 let y=0;
 for(let [tag,a,b,kind] of spans){
  if(tag!=='T'||kind==='mountain')continue;
  let water=kind==='underwater',L=water?252:206;
  if(s<a-L||s>b+L)continue;
  let ramp=ease(1-max(0,a-s,s-b)/L);
  y=max(y,ramp*(water?14.3:10.8)+(water?ease(min(s-a,b-s)/139)*5.6:0))
 }
 return y
}
// Determine passing sight distance independently on each side. Use a flat
// material field per road triangle to prevent interpolated dashed patterns.
function stripeRoad(pts,pt,id,seg,mod){
 if(!twoWay(id)||mod?.lines===false)return;
 let ahead=new Uint8Array(pts.length);
 for(let i=0;i<pts.length;i++){
  let p=pts[i],k=abs(p.k),crest=pt(i-7).grade-pt(i+7).grade;
  ahead[i]=p.zone||p.f||p.apron||p.lanes%1||k>.0041||crest>.035?1:0
 }
 let sections=mod?.centerLines||[],index=0;
 for(let i=0;i<pts.length;i++){
  let p=pts[i],kind=0;
  if(p.lanes<=2.01&&!p.f&&!p.apron&&!p.zone){
   let left=false,right=false,blind=false;
   for(let k=0;k<=ceil(145/seg);k+=3){
    let j=mod?.point?sat(i-k,0,pts.length-1):wrap(i-k,pts.length);
    let n=mod?.point?sat(i+k,0,pts.length-1):wrap(i+k,pts.length);
    left||=!!ahead[j];right||=!!ahead[n];
    if(k*seg<32)blind=left||right
   }
   kind=blind||left&&right?1:left?4:right?3:2
  }
  while(index<sections.length&&p.s>=sections[index][1])index++;
  let spec=sections[index];
  if(spec&&p.s>=spec[0])kind=centrePaint.indexOf(spec[2]);
  p.stripe=kind
 }
}

// Survey once in road coordinates. All main-span dimensions are frozen
// here, independently of draw distance, chunk boundaries and camera angle.
function civilPlan(road){
 const {pt,seg,pts}=road,stations=[],spans=[],portals=new Map,reach=new Map;
 for(let [n,span] of road.spans.entries()){
  const [type,start,end,style]=span;
  let i=ceil(start/seg),j=min(pts.length-1,ceil(end/seg));
  if(j<=i)continue;
  let data={i,j,n,style,type,piers:new Set,anchors:[]};spans.push(data);
  for(let k=i;k<j;k++)stations[k]=data;
  if(type==='T'){
   let high=-Infinity;
   for(let k=i;k<=j;k++)high=max(high,pt(k).y+abs(pt(k).bank)*roadEdge(pt(k),1));
   data.water=high+12.5;
   let D=style==='mountain'?45:style==='urban'?160:196;
   let prev=road.spans[n-1]?.[2]??0,next=road.spans[n+1]?.[1]??road.len;
   for(let side of [-1,1]){
    let at=side<0?i:j,size=max(0,floor(min(D,(side<0?start-prev:next-end)*.48)/seg));
    for(let d=0;d<size;d++){
     let k=side<0?at-d-1:at+d;
     if(k<0||k>=pts.length-1||pt(k).zone||pt(k).apron||pt(k).f)break;
     portals.set(k,{data,at,side,size})
    }
   }
   continue
  }
  const spaced=(a,b,L)=>{
   let count=max(1,round((b-a)*seg/L));
   for(let u=0;u<=count;u++)data.piers.add(round(mix(a,b,u/count)))
  };
  if(style==='girder'||style==='frame'){
   spaced(i,j-1,style==='frame'?47:34);continue
  }
  // Fit a continuous straight centre span between short approach viaducts.
  // Penalise lateral cable deflection and crests more than a short span.
  const arch=style==='arch',susp=style==='suspension',ratio=arch?0:susp?.38:.47;
  let longest=min(floor((j-i-1)/(1+2*ratio)),floor((arch?204:susp?416:292)/seg));
  let best=-Infinity;
  for(let m=longest;m>=min(longest,9);m-=max(1,round(longest*.06))){
   let tail=floor(ratio*m);
   for(let l=i+tail;l+m+tail<j;l+=max(1,floor((j-i)/68))){
    let r=l+m,a=l-tail,b=r+tail,bow=0,crest=0;
    for(let [x,y] of arch?[[l,r]]:[[a,l],[l,r],[r,b]]){
     let A=pt(x),B=pt(y);
     for(let v=1;v<12;v++){
      let k=round(mix(x,y,v/12)),p=pt(k),t=(k-x)/max(1,y-x);
      bow=max(bow,hypot(p.x-mix(A.x,B.x,t),p.z-mix(A.z,B.z,t)));
      crest=max(crest,p.y-mix(A.y,B.y,t))
     }
    }
    let score=m*seg-(arch?4:susp?24:12)*bow-(arch?0:450*max(0,bow-(susp?.95:2.4)))-crest*4-abs((l+r-i-j)*.14);
    if(score>best){best=score;Object.assign(data,{a,b,l,r,bow})}
   }
  }
  let {a,b,l,r}=data;
  if(a==null)throw Error('bridge span length');
  spaced(i,a,36);spaced(b,j-1,36);
  if(a-i<5&&a!==i)data.piers.delete(i);
  if(j-b<=5&&b!==j-1)data.piers.delete(j-1);
  const H=sat((r-l)*seg*(arch?.22:susp?.22:.245),arch?12:19,86);
  data.height=H;
  if(!arch){
   let deckTop=-Infinity;
   for(let k=a;k<=b;k++)deckTop=max(deckTop,pt(k).y+abs(pt(k).bank)*(pt(k).w+3));
   data.crown=deckTop+H;
   data.anchors=[l,r];
   for(let k of data.anchors)reach.set(floor(k/32)*32,H+max(r-l,l-a)*seg*.58+9)
  }
 }
 return {stations,spans,portals,reach}
}
function roadEdge(p,side){return p.w+(p.margin??verge)+(side>0?p.R:p.L)}
function civilPoint(p,x,y=0,z=0){
 return [p.x+cos(p.h)*x+sin(p.h)*z,p.y+y-p.bank*x+z*p.grade,p.z-sin(p.h)*x+cos(p.h)*z]
}
function raised(v,y){return [v[0],y,v[2]]}
function offsetY(v,delta){return raised(v,v[1]+delta)}
function deckPoint(p,side,out=0,y=0){return civilPoint(p,side*(roadEdge(p,side)+out),y)}
// Rectangular strut with independent end widths. Stable even for a vertical shaft.
function beam(g,a,b,w,h,col,material=19,w1=w){
 let u=unit(sub(b,a)),x=unit(cross(u,abs(u[1])>.96?[0,0,1]:[0,1,0])),y=cross(x,u);
 let end=(v,width)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>add(add(v,times(x,width*i*.5)),times(y,h*j*.5)));
 let A=end(a,w),B=end(b,w1);
 for(let k=0;k<4;k++){let n=(k+1)%4;g.quad(A[k],B[k],B[n],A[n],col,material)}
 g.quad(...A,col,material);g.quad(...B,col,material)
}
function foundation(g,ground,p,top,w,d,steel=false){
 let bottom=min(ground(top[0],top[2])-2.6,top[1]-4),height=top[1]-bottom;
 g.box(top[0],bottom+height*.5,top[2],w,height,d,steel?0x83939c:0x909899,19,p.h);
 g.box(top[0],bottom+1.74,top[2],w+2.4,2.5,d+2.7,0x57666d,19,p.h);
 return bottom
}
function bridgeBearing(g,ground,p,frame){
 let top=[p.x,p.y-1.73,p.z],w=p.w+(p.margin??verge),half=min(w-1.05,w*.67);
 let head=frame?2.7:1.16;
 let left=civilPoint(p,-half,-1.69),right=civilPoint(p,half,-1.69);
 beam(g,left,right,2.36,head,0x9ca8ab);
 for(let d of [-1,1]){
  let o=civilPoint(p,d*half*.84,-1.17);
  if(!frame)g.box(...o,1.2,.46,1.5,0x4f6269,3,p.h);
  let shaft=civilPoint(p,d*half*(frame?.41:.77),-2.03);
  foundation(g,ground,p,shaft,frame?1.87:1.52,frame?2.44:1.83);
  if(frame)beam(g,offsetY(shaft,-4.72),civilPoint(p,d*half,-1.4),2.21,1.22,0x9ba2a0)
 }
}
function cableTower(g,field,p,crown,suspension){
 const stone=suspension?0xb64d3b:0xdce1db,trim=suspension?0x883928:0x6e858c;
 let base=[],head=[];
 for(let d of [-1,1]){
  let at=deckPoint(p,d,1.34,-2.1),top=raised(at,crown+1.83);
  foundation(g,field.ground,p,at,3.9,5.15,true);
  g.box(...at,4.62,1.95,5.67,0x849598,19,p.h);
  let H=top[1]-at[1];
  g.box(at[0],at[1]+H*.5,at[2],2.23,H,3.58,stone,19,p.h);
  for(let s of [-1,1])g.box(at[0]+s*1.73*sin(p.h),at[1]+H*.51,at[2]+s*1.73*cos(p.h),.54,H*.95,.23,trim,0,p.h);
  g.box(...top,2.48,.81,3.82,trim,3,p.h);g.box(...offsetY(top,.59),.42,.47,.42,0xff4126,4,p.h);
  base.push(at);head.push(top)
 }
 beam(g,base[0],base[1],3.2,1.8,0x849598);
 for(let t of suspension?[.47,.7,.94]:[.86]){
  let a=blend(base[0],head[0],t),b=blend(base[1],head[1],t);
  beam(g,a,b,2.13,1.66,stone,19);beam(g,offsetY(a,-.85),offsetY(b,-.85),2.1,.16,trim,3)
 }
 if(suspension)for(let d of [0,1])beam(g,blend(base[d],head[d],.7),blend(base[1-d],head[1-d],.94),.88,.77,stone)
}

// Stays connect two fixed world points in a single stroke. A tower owns
// its fan so changing the curvature or roll of intervening tessellation
// cannot introduce elbows or move a cable's attachment.
function stayFan(g,road,D,k){
 let p=road.pt(k),middle=floor((D.l+D.r)/2);
 for(let dir of [-1,1]){
  let distance=abs((dir<0?k===D.l?D.a:middle+1:k===D.r?D.b:middle)-k);
  let n=sat(round(distance*road.seg/12),2,14);
  for(let j=1;j<=n;j++)for(let side of [-1,1]){
   let anchor=road.pt(k+dir*round(distance*(.12+.88*j/n)));
   let base=deckPoint(anchor,side,1.03,.79);
   let tip=raised(deckPoint(p,side,1.34),D.crown-D.height*.38*(1-j/n));
   g.tube(base,tip,.095,0xe8e8d8,0,6);
   g.tube(base,blend(base,tip,.055),.178,0x576b78,3,6,.125);
   g.box(...deckPoint(anchor,side,.67,.14),1.53,1.49,1.52,0xb3baba,19,anchor.h)
  }
 }
}
function suspensionPoint(road,D,k,side){
 let {a,l,r,b,crown,height}=D;
 let start=k<l?a:k>r?r:l,end=k<l?l:k>r?b:r;
 let t=(k-start)/(end-start),main=start===l;
 const endPt=i=>{
  let v=deckPoint(road.pt(i),side,1.34,1.67);
  return i===l||i===r?raised(v,crown):v
 };
 let A=endPt(start),B=endPt(end);
 let sag=main?min(height*.72,height-10):min(abs(B[1]-A[1])*.18,height*.22);
 let m=blend(A,B,t);
 return offsetY(m,-4*t*(1-t)*sag)
}
function bridgeSpan(g,road,field,k,p,q,A,D,A2,D2){
 let plan=field.civil.stations[k],style=plan?.style;
 if(!plan)return;
 const lower=style==='girder'?1.56:1.22;
 const corners=(a,l,r)=>[civilPoint(a,l,-.82),civilPoint(a,l+.82,-lower),civilPoint(a,r-.82,-lower),civilPoint(a,r,-.82)];
 let top=corners(p,A,D),end=corners(q,A2,D2);
 for(let n=0;n<3;n++)g.quad(top[n],top[n+1],end[n+1],end[n],n===1?0x414d56:0x637480,19);
 if(k===plan.i||k===plan.j-1){
  let x=k===plan.i?p:q;
  beam(g,deckPoint(x,-1,0,-.58),deckPoint(x,1,0,-.58),.41,1.18,0x7c878d);
  for(let z of [-.19,.19])beam(g,civilPoint(x,-x.w,.012,z),civilPoint(x,x.w,.012,z),.074,.024,0x283439,3)
 }
 if(plan.piers.has(k))bridgeBearing(g,field.ground,p,style==='frame');
 const {a,b,l,r,height}=plan;
 if(a==null||k<a||k>b)return;
 if(style==='arch'){
  const at=(i,d)=>deckPoint(road.pt(i),d,.86,.32+height*4*(i-l)*(r-i)/((r-l)**2));
  if(k<r)for(let d of [-1,1]){
   let v=at(k,d),next=at(k+1,d),col=terrainId(road.id)===8?0x488198:0xca5538;
   beam(g,v,next,.94,1.27,col,0);
   if((k-l)%3===0&&v[1]>p.y+1)g.tube(v,deckPoint(p,d,.86,.06),.077,0xb9c5c8,3,5);
   if(d>0&&(k-l)%5===0&&v[1]>p.y+10&&at(k,-1)[1]>p.y+10)
    beam(g,v,at(k,-1),.52,.43,col,0)
  }
  if(k===l||k===r)for(let d of [-1,1]){
   let x=deckPoint(p,d,.69,-.74);
   foundation(g,field.ground,p,x,2.55,3.81);g.box(...x,2.64,2.54,4.07,0x80959e,19,p.h)
  }
  return
 }
 let susp=style==='suspension';
 if(k===l||k===r){
  cableTower(g,field,p,plan.crown,susp);
  if(!susp)stayFan(g,road,plan,k)
 }
 if(!susp)return;
 for(let d of [-1,1]){
  let v=suspensionPoint(road,plan,k,d);
  if(k<b)g.tube(v,suspensionPoint(road,plan,k+1,d),.32,0xd4c9ad,3,8);
  if(k===a||k===b){
   let anchor=deckPoint(p,d,1.26,-1.33);
   foundation(g,field.ground,p,anchor,3.28,5.75);
   g.box(...deckPoint(p,d,1.48,.68),3.17,3.59,6.4,0x989e9c,19,p.h)
  }else if(k!==l&&k!==r&&(k-a)%3===0){
   let u=deckPoint(p,d,1.16,.43);
   g.tube(u,v,.069,0xb0bfbe,3,5);g.box(...v,.54,.64,.54,0x655a4c,3,p.h);
   g.box(...deckPoint(p,d,.64,.12),1.53,1.24,1.29,0x87949a,19,p.h)
  }
 }
}

// Every section has an inside lining AND an outside landform. End rings
// share their vertices with the portal and the approach retaining walls.
function tunnelRing(road,field,D,k){
 let p=road.pt(k),{i,j,style}=D,sea=style==='underwater',hill=style==='mountain';
 let metres=min(k-i,j-k)*road.seg,u=ease(metres/(hill?85:48)),s=p.s;
 let bias=abs(p.bank)*max(roadEdge(p,1),roadEdge(p,-1)),lintel=p.y+10.27+bias;
 let crown=hill?lintel+5.2+u*(18+8*cos(s/49)+4*sin(s/19)):sea?mix(lintel+.42,D.water,u):lintel+.66;
 let pair=d=>{
  let edge=roadEdge(p,d);
  let P=(r,y)=>raised(deckPoint(p,d,r),y);
  let wide=hill?54:sea?59:37;
  let limit=wide;
  for(let n=-7;n<=7;n+=2){
   let bend=road.pt(k+n).k*d;
   if(bend>.001)limit=min(limit,max(6,.78/bend-edge))
  }
  // Shrink the far skirt beside another road or the opposite leg of a hairpin.
  while(limit>8){
   let v=P(limit,0);
   if(field.clear(v[0],v[2],1.2))break;
   limit*=.79
  }
  let border=P(limit,0),low=field.ground(border[0],border[2])-2.2;
  let high=hill?crown+u*(d*3.7+2*sin(s*.087+d)):crown;
  let top=P(2.42,high);
  let rock=P(mix(2.42,limit,.31),hill?mix(high,low,.2)+u*3.2*cos(s*.056+d):high);
  let bank=P(mix(2.42,limit,.7),hill?mix(high,low,.68)+u*1.9*sin(s*.078+d):high);
  return [P(2.42,p.y-5-bias),top,rock,bank,raised(border,low)]
 };
 return {L:pair(-1),R:pair(1),lintel,u,p}
}
function tunnelExterior(g,road,field,D,k){
 let A=tunnelRing(road,field,D,k),B=tunnelRing(road,field,D,k+1);
 let {style}=D,sea=style==='underwater',hill=style==='mountain',wet=sea&&min(A.u,B.u)>.995;
 let id=terrainId(road.id),ground=road.mod?.ground??skies[id][4],rock=road.mod?.rock??skies[id][5];
 let tint=wet?0x20697c:hill?ground:sea?0x9d997c:0x697175,mat=wet?11:hill?12:19;
 g.quad(A.L[1],A.R[1],B.R[1],B.L[1],tint,mat);
 for(let side of ['L','R']){
  let a=A[side],b=B[side];
  for(let i=1;i<=3;i++){
   let bank=i===3||hill&&i===2;
   g.quad(a[i],a[i+1],b[i+1],b[i],bank?hill?rock:ground:tint,bank?hill?23:12:mat)
  }
  if(style==='urban'){
   const v=offsetY(a[1],.03),u=offsetY(b[1],.03);
   g.quad(v,blend(v,a[2],.06),blend(u,b[2],.06),u,0xe6decb);
   if(k%12===0){
    g.box(...offsetY(a[2],2.32),4.7,4.64,5.89,0x929e9b,19,A.p.h);
    for(let n=0;n<4;n++)g.box(...offsetY(a[2],2.65+n*.45),4.88,.21,6.02,0x485562,3,A.p.h)
   }
  }else if(hill&&k%3===0){
   let v=a[2],d=2+sin(k*.81);
   g.tube(offsetY(v,-2),offsetY(v,1.71+d*.44),d,rock,23,6,.34*d)
  }
 }
 if(k===D.i||k===D.j-1){
  let start=k===D.i,at=start?A:B,p=at.p,dir=start?-1:1;
  const wall=hill?0x88867b:sea?0xadc3c4:0xa2a9ab;
  for(let d of [-1,1]){
   let side=d<0?at.L:at.R;
   for(let i=1;i<=3;i++){
    let x=side[i],y=side[i+1],bottom=min(x[1],y[1],p.y-5);
    g.quad(x,y,raised(y,bottom),raised(x,bottom),hill?rock:0x939c9d,hill?23:19)
   }
   let top=at.lintel-p.y;
   let edge=roadEdge(p,d),x=d*(edge+1.22);
   g.box(...raised(civilPoint(p,x),p.y+top*.5-1.5),2.46,top+3,3.64,wall,19,p.h);
   for(let n=0;n<9;n++)
    g.box(...civilPoint(p,d*(edge+.34),.31+n*.42,dir*1.89),.52,.411,.16,n%2?0x2a3033:0xffb61b,0,p.h);
   let light=raised(civilPoint(p,d*p.w*.54,0,dir*1.93),p.y+5.81);
   g.box(...light,1.32,.63,.18,0x132128,0,p.h);
   for(let f of [-1,1])g.tube(add(light,transform(basis(p.h),f*.37,.16,dir*.14)),add(light,transform(basis(p.h),0,-.14,dir*.14)),.074,0x58fac6,4,5)
  }
  let top=at.lintel,roof=p.y+6.81+abs(p.bank)*p.w*.54;
  g.quad(at.L[1],at.R[1],raised(at.R[1],top-.16),raised(at.L[1],top-.16),hill?rock:wall,hill?23:19);
  beam(g,raised(at.L[1],(top+roof)/2),raised(at.R[1],(top+roof)/2),3.8,top-roof+.1,wall);
  beam(g,raised(at.L[1],top),raised(at.R[1],top),4.04,.44,0x4c5c66,3)
 }
}

function tunnelApproach(g,road,field,k,p,q){
 let ramp=field.civil.portals.get(k);if(!ramp)return;
 let hill=ramp.data.style==='mountain',sea=ramp.data.style==='underwater';
 let rock=road.mod?.rock??skies[terrainId(road.id)][5];
 for(let d of [-1,1]){
  let rim=(a,i)=>{
   let gain=ease(1-abs(i-ramp.at)/ramp.size);
   let base=deckPoint(a,d,1.72,-.1);
   let y=mix(base[1]+.16,a.y+10.25+abs(a.bank)*(a.w+2),gain);
   let edge=deckPoint(a,d,hill?22:13);
   let back=raised(edge,field.ground(edge[0],edge[2])-.78);
   return [offsetY(base,-3.4),raised(base,y),raised(deckPoint(a,d,hill?8:4),y+gain*(hill?3.8:.04)),back]
  };
  let a=rim(p,k),b=rim(q,k+1);
  g.quad(a[0],a[1],b[1],b[0],hill?rock:sea?0x94b3b6:0xa1a7a7,hill?23:19);
  g.quad(a[1],a[2],b[2],b[1],hill?rock:0xb1b5b3,hill?23:19);
  g.quad(a[2],a[3],b[3],b[2],hill?rock:0x687753,hill?23:12);
  if(!hill){
   beam(g,a[1],b[1],.24,.23,0xc6c7bf);
   if(k%3===0)g.box(...offsetY(a[1],.35),.24,.64,.24,0x586667,3,p.h);
   g.tube(offsetY(a[1],.68),offsetY(b[1],.68),.073,0x546474,3,5)
  }
 }
}
function tunnelLining(g,road,field,D,k,p,q){
 let hill=D.style==='mountain',sea=D.style==='underwater';
 let rib=k===D.i||k===D.j-1||(k-D.i)%(hill?10:7)===0;
 const roof=a=>a.y+6.81+abs(a.bank)*a.w*.54;
 const band=sea?0x178797:hill?0xc7833e:0x367ab1;
 let ceiling=h=>h-.14,span=road.seg;
 const strip=(a,b,c,d,col,mat=20,j=0,n=1)=>g.quad(a,b,c,d,col,mat,[[j,p.s],[n,p.s],[n,p.s+span],[j,p.s+span]]);
 const L=a=>min(2.58,roadEdge(a,1)*.68);
 for(let d of [-1,1]){
  function profile(a){
   let z=roof(a),R=(x,y)=>raised(deckPoint(a,d,-x),y),base=deckPoint(a,d);
   return [offsetY(base,-.16),offsetY(base,.89),offsetY(base,1.12),offsetY(base,1.47),R(0,max(base[1]+2.72,z-(hill?2.6:1.26))),R(L(a)*.33,z-(hill?.92:.42)),R(L(a),z)]
  }
  let A=profile(p),B=profile(q);
  let paint=[0x505c63,0xdde3dc,band,sea?0xd4e4dd:0xd2d0c8,0x859398,0x586975];
  for(let n=0;n<6;n++)strip(A[n],A[n+1],B[n+1],B[n],rib&&n>=4?0x334553:paint[n],20,n,n+1);
  if(k===D.i||k===D.j-1){
   let ring=k===D.i?A:B;
   let corner=raised(ring[4],ring[6][1]);
   g.quad(corner,ring[4],ring[5],ring[6],0x838e93,19)
  }
  let a=blend(A[5],A[6],.52),b=blend(B[5],B[6],.52);
  strip(offsetY(a,-.18),offsetY(blend(A[5],A[6],.83),-.18),offsetY(blend(B[5],B[6],.83),-.18),offsetY(b,-.18),
     k%3===1?0x273643:sea?0xb2eef7:hill?0xffebc1:0xe4f3fb,k%3===1?3:4);
  if(k%5===0){
   g.box(...deckPoint(p,d,-.08,.66),.14,.22,.29,d===1?0xffb520:0xe0f5fa,4,p.h)
  }
  if((k-D.i)%29===12){
   let m=deckPoint(p,d,-.11,1.9);
   g.box(...m,.21,2.34,1.14,0x88413d,19,p.h);
   g.box(...deckPoint(p,d,-.231,2.51),.042,.35,.78,0xf9eacc,4,p.h)
  }
 }
 const U=(a,d)=>raised(deckPoint(a,d,-L(a)),roof(a));
 strip(U(p,-1),U(p,1),U(q,1),U(q,-1),rib?0x192b39:0x394450,20,6,9);
 if(!hill&&(k-D.i)%24===13&&(D.j-k)>6&&p.w>=3.3)for(let d of [-1,1]){
  let o=raised(civilPoint(p,d*.85),ceiling(roof(p))-.49),f=[sin(p.h),0,cos(p.h)];
  for(let v of [-1,1]){
   let t=add(o,times(f,v*1.61));g.tube(o,t,.49,0x8d9c9f,3,10);
   g.tube(t,add(t,times(f,v*.12)),.52,0x48575b,3,10,.43);
   g.tube(t,add(t,times(f,v*.05)),.45,0x0e1924,0,10,.01)
  }
 }
 tunnelExterior(g,road,field,D,k)
}
