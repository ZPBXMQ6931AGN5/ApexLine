// Structure styles remain separate from the B / T / V road classes used by
// weather, navigation, collision limits and the recording format.
const bridgeKinds=['girder','arch','frame','stayed','suspension'];
// Each cable-stayed bridge uses one tower section and one anchor schedule.
const stayedProfiles={
 portal:   {stone:0xdce1db,trim:0x547788,cable:0xf7f4de,band:0xe08045,spread:.69,step:11},
 aFrame:   {stone:0xe6dcbb,trim:0x9d4432,cable:0xee7945,band:0xf8ce88,spread:.45,step:13},
 invertedY:{stone:0xcadbe1,trim:0x255c75,cable:0xc3eafa,band:0x62c1d8,spread:.31,step:10}
};
const stayedByRoute={1:'portal',2:'invertedY',4:'aFrame',5:'invertedY',7:'aFrame',8:'portal',10:'invertedY',11:'portal',13:'aFrame',14:'aFrame',15:'invertedY'};
const suspensionProfiles={
 // Light reinforced concrete portals above an aerodynamic twin box.
 strait:{concrete:0xe5e4d9,shade:0xa2b4bb,trim:0x317696,steel:0x34617c,cable:0xf3ede1,band:0x26445d,light:0x9bfbff,spacing:15.5,sag:.102,side:.33},
 // Wide portal, red saddle housings and one enclosed steel box.
 estuary:{concrete:0xddd5bf,shade:0xb5afa6,trim:0xbf4531,steel:0x688096,cable:0xffecba,band:0x7b3731,light:0xffc575,spacing:12.5,sag:.112,side:.3},
 // Riveted steel portals with diagonal bracing.
 truss:{concrete:0xb04733,shade:0x713628,trim:0xe07d48,steel:0x713835,cable:0xd96543,band:0x612d26,light:0xffdf9b,spacing:11,sag:.12,side:.39}
};
const suspensionByRoute={1:'estuary',2:'strait',5:'estuary',7:'truss',8:'truss',10:'strait',14:'strait'};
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
 return spans.map(([type,start,end,style,model],index)=>{
  let kind=style??(!mod?crossingsByRoute[id]?.[index]:null);
  if(!kind)kind=type==='T'?([1,5].includes(terrainId(id))?'urban':'mountain'):type==='V'?'girder':end-start>510?'stayed':'girder';
  if(kind==='suspension')return [type,start,end,kind,model||(!mod&&suspensionByRoute[id])||([1,5].includes(terrainId(id))?'estuary':terrainId(id)===2?'strait':'truss')];
  if(kind==='stayed')return [type,start,end,kind,model||(!mod&&stayedByRoute[id])||'portal'];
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

// Choose a low-deflection chord on stock bridges before resampling.
// Ease back onto the original approach at both ends. Never reshape imported GPS.
function alignSuspension(base,spans,seg){
 for(let [,start,end,kind] of spans){
  if(kind!=='suspension')continue;
  let first=ceil(start/seg),last=min(base.length-1,floor(end/seg));
  let best=null,score=-Infinity;
  for(let n=last-first-2;n>50;n-=5)for(let a=first;a+n<=last;a+=4){
   let A=base[a],B=base[a+n],dx=B.x-A.x,dz=B.z-A.z,d=hypot(dx,dz);
   if(d<n*seg*.973)continue;
   let deviation=0;
   for(let j=1;j<n;j+=5){
    let v=base[a+j];
    deviation=max(deviation,abs((v.x-A.x)*dz-(v.z-A.z)*dx)/d)
   }
   if(deviation>min(27,d*.043))continue;
   let rank=d-5.7*deviation-abs(a*2+n-first-last)*seg*.12;
   if(rank>score){score=rank;best={A,B,a,n}}
  }
  if(!best)continue;
  let {A,B,a,n}=best,fade=min(.24,130/(n*seg));
  for(let j=1;j<n;j++){
   let p=base[a+j],t=j/n,u=ease(min(t,1-t)/fade);
   p.x=mix(p.x,mix(A.x,B.x,t),u);p.z=mix(p.z,mix(A.z,B.z,t),u);
   p.y=mix(p.y,mix(A.y,B.y,t)+min(n*seg*.0028,2.4)*4*t*(1-t),u)
  }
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
   // Space racks in metres. Move one off a lane taper or a fan housing.
   data.signals=tunnelStations(road,data);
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
   spaced(i,j-1,style==='frame'?47:34);
   // Omit bearings above another arm of the circuit (e.g. a figure eight).
   if(road.mod)for(let station of data.piers){
    let upper=pt(station),span=roadEdge(upper,1);
    for(let s=0;s<pts.length;s+=2){
     let lower=pts[s],dist=abs(upper.s-lower.s);
     if(dist<35||!road.point&&dist>road.len-35||lower.y>upper.y-4)continue;
     if(hypot(upper.x-lower.x,upper.z-lower.z)<span+roadEdge(lower,1)+4){
      data.piers.delete(station);break
     }
    }
   }
   continue
  }
  // Fit a continuous straight centre span between short approach viaducts.
  // Penalise lateral cable deflection and crests more than a short span.
  const arch=style==='arch',susp=style==='suspension';
  if(susp){
   data.profile=span[4]||'strait';data.form=suspensionProfiles[data.profile];
  }
  const ratio=arch?0:susp?data.form.side:.47;
  let longest=min(floor((j-i-1)/(1+2*ratio)),floor((arch?204:susp?1650:292)/seg));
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
  if(arch){data.piers.delete(l);data.piers.delete(r)}
  if(!arch){
   let deckTop=-Infinity;
   for(let k=a;k<=b;k++)deckTop=max(deckTop,pt(k).y+abs(pt(k).bank)*(pt(k).w+3));
   if(susp)prepareSuspension(road,data,deckTop);
   else{
    data.crown=deckTop+H;
    data.profile=span[4]||'portal';
    data.form=stayedProfiles[data.profile]
   }
   data.anchors=[l,r];
   for(let k of data.anchors)reach.set(floor(k/32)*32,susp?data.height+12:H+max(r-l,l-a)*seg*.58+9);
   if(susp)for(let k=floor(a/32)*32;k<=b;k+=32)reach.set(k,max(reach.get(k)||0,data.crown-pt(k).y+10))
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
function bridgeBearing(g,ground,p,frame,lower=1.22){
 const w=p.w+(p.margin??verge),half=min(w-.48,w*.79),y=-lower-(frame?.74:.96);
 const cap=(x,dy=0)=>civilPoint(p,x,y+dy);
 beam(g,cap(-half),cap(half),frame?2.95:2.47,frame?1.53:1.04,frame?0xb3b9b6:0x99a4a6);
 // A rigid frame has cast knees. A beam rests on a seat, isolator and sole plate.
 const centres=half<(frame?4.6:2.04)?[0]:[-.59,.59];
 for(let x of centres){
  let stem=cap(half*x,-.38);
  foundation(g,ground,p,stem,frame?2.22:1.64,frame?2.51:1.94);
  g.box(...offsetY(stem,-.46),frame?2.5:1.92,1.04,frame?2.66:2.2,0x839294,19,p.h)
 }
 for(let d of [-1,1]){
  let shaft=cap(d*half*abs(centres[0]));
  if(frame){
   beam(g,offsetY(shaft,-3.72),cap(d*half,.11),2.25,1.41,0xa6afae,19,2.87);
   beam(g,offsetY(shaft,-2.69),cap(0,.07),1.96,1.17,0x9eabaa)
  }else{
   let x=d*half*.77;
   for(let [h,b,c] of [[.594,.18,0xbac0bf],[.774,.21,0x293b47],[.925,.12,0x687e87]])
    g.box(...cap(x,h),b===.21?.96:1.31,b,b===.21?1.12:1.54,c,3,p.h)
  }
 }
}
function concreteSpan(g,road,plan,k,p,q){
 let frame=plan.style==='frame',tone=frame?0xb0b6b2:0x6b8490;
 for(let d of [-1,1]){
  // Continuous fascia and drainage lip trace the actual curved deck.
  let edge=(a,y,x=.04)=>deckPoint(a,d,x,y);
  g.quad(edge(p,-.87),edge(p,-.23),edge(q,-.23),edge(q,-.87),tone,19);
  g.quad(edge(p,-.27,.055),edge(p,-.16,.055),edge(q,-.16,.055),edge(q,-.27,.055),frame?0xe4dbcb:0xadc4c9,3);
  if(!frame){
   const rib=(a,t,y)=>deckPoint(a,d,-roadEdge(a,d)*.39+t,y);
   for(let dx of [-.11,.11])
    g.quad(rib(p,dx,-1.51),rib(p,dx,-1.82),rib(q,dx,-1.82),rib(q,dx,-1.51),0x586e80,3);
   g.quad(rib(p,-.32,-1.82),rib(p,.32,-1.82),rib(q,.32,-1.82),rib(q,-.32,-1.82),0x364654,3)
  }
  if(plan.piers.has(k)){
   g.box(...edge(p,.69,.109),.26,.58,.58,0x526371,3,p.h);
   g.box(...edge(p,.83,.11),.27,.095,.595,0xffda8b,4,p.h);
   if(frame)for(let s of [-1,1]){
    let j=sat(k+s*3,plan.i,plan.j);if(j===k)continue;
    let a=road.pt(j);
    beam(g,edge(p,-2.35,-roadEdge(p,d)*.53),edge(a,-1.13,-roadEdge(a,d)*.53),2.11,1.19,0x9aa5a5,19,1.42)
   }
  }
 }
}
// The skin and the stay sockets share the same tower sections. Straight
// stems stay outside the crash barriers up to the clear height on both sides.
function staySection(p,D,side){
 const base=deckPoint(p,side,1.34,-2.1);
 const knee=p.y+abs(p.bank)*(p.w+(p.margin??verge)+1.34)+8.2;
 const y=D.crown,split=D.profile==='aFrame'?y+.95:max(knee+3.6,y-.42*D.height);
 const foot=raised(base,knee),peak=[p.x,split,p.z];
 function axis(h){
  if(D.profile==='portal'||h<=knee)return raised(base,h);
  if(h>=split)return raised(peak,h);
  return blend(foot,peak,(h-knee)/(split-knee))
 }
 return {base,foot,peak,axis}
}
function staySocket(p,D,side,h){
 let v=staySection(p,D,side).axis(h);
 if(D.profile==='invertedY'){
  v[0]+=side*.78*cos(p.h);
  v[2]-=side*.78*sin(p.h)
 }
 return v
}
// Use the deck's transverse axis even when the legs are nearly vertical.
function towerLeg(g,p,a,b,w,u,d,col){
 function ring(v,width){
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([side,dir])=>{
   let x=side*width*.5,z=dir*d*.5;
   return [v[0]+x*cos(p.h)+z*sin(p.h),v[1],v[2]-x*sin(p.h)+z*cos(p.h)]
  })
 }
 let l=ring(a,w),r=ring(b,u);
 for(let i=0;i<4;i++){let j=(i+1)%4;g.quad(l[i],l[j],r[j],r[i],col,19)}
 g.quad(...r,col,19)
}
function inclinedTower(g,field,p,D){
 const {stone,trim,band}=D.form,H=D.crown,Y=D.profile==='invertedY';
 let legs=[-1,1].map(d=>staySection(p,D,d)),apex=legs[0].peak;
 for(let {base,foot} of legs){
  foundation(g,field.ground,p,base,3.9,5.15,true);
  g.box(...base,4.61,1.91,5.71,0x788c90,19,p.h);
  towerLeg(g,p,base,foot,2.38,2.16,3.84,stone);
  towerLeg(g,p,foot,apex,2.16,Y?2.82:2.31,3.84,stone);
  g.box(...foot,2.22,.54,3.91,trim,3,p.h);
  for(let dir of [-1,1]){
   const front=a=>add(a,[dir*1.923*sin(p.h),0,dir*1.923*cos(p.h)]);
   towerLeg(g,p,front(offsetY(base,1.1)),front(foot),.44,.4,.065,trim);
   towerLeg(g,p,front(foot),front(apex),.4,.34,.065,trim)
  }
 }
 beam(g,legs[0].base,legs[1].base,3.77,1.96,0x7e939c);
 let cap=H+1.93,centre=y=>[p.x,y,p.z];
 if(Y){
  towerLeg(g,p,apex,centre(cap),3.44,2.85,4.14,stone);
  for(let side of [-1,1]){
   let mid=centre((cap+apex[1])*.5);
   g.box(...add(mid,[side*2.08*sin(p.h),0,side*2.08*cos(p.h)]),2.26,cap-apex[1]-.38,.26,trim,3,p.h)
  }
 }else{
  let cross=H-D.height*.49;
  beam(g,legs[0].axis(cross),legs[1].axis(cross),2.36,1.17,stone);
  let a=offsetY(legs[0].axis(cross),-.68),b=offsetY(legs[1].axis(cross),-.68);
  beam(g,a,b,2.33,.22,trim,3)
 }
 g.box(...apex,3.63,1.92,4.31,trim,3,p.h);
 g.box(...centre(cap),3.83,.93,4.52,trim,3,p.h);
 g.box(...centre(cap+.51),3.94,.15,4.63,band,4,p.h);
 for(let d of [-1,1])g.box(...add(centre(cap+.79),[d*1.3*cos(p.h),0,-d*1.3*sin(p.h)]),.34,.48,.34,0xff3921,4,p.h)
}
function cableTower(g,field,p,crown,plan){
 if(plan?.style==='suspension')return suspensionTower(g,field,p,crown,plan);
 if(plan&&plan.profile!=='portal')return inclinedTower(g,field,p,plan);
 const {stone,trim}=stayedProfiles.portal;
 let base=[],head=[];
 for(let d of [-1,1]){
  let at=deckPoint(p,d,1.34,-2.1),top=raised(at,crown+1.83);
  foundation(g,field.ground,p,at,3.9,5.15,true);
  g.box(...at,4.62,1.95,5.67,0x849598,19,p.h);
  let H=top[1]-at[1];
  g.box(at[0],at[1]+H*.5,at[2],2.23,H,3.58,stone,19,p.h);
  for(let s of [-1,1])g.box(at[0]+s*1.73*sin(p.h),at[1]+H*.51,at[2]+s*1.73*cos(p.h),.54,H*.95,.23,trim,0,p.h);
  // Paired anchor galleries, warning bands and a beacon platform.
  for(let z of [-1,1]){
   let sill=civilPoint(p,d*(roadEdge(p,d)+1.34),0,z*1.79);
   g.box(...raised(sill,crown-H*.185),1.31,H*.394,.28,0x596d7d,3,p.h)
  }
  g.box(...offsetY(top,-1.09),2.31,.54,3.71,0xbb5332,0,p.h);
  g.box(...top,2.61,.81,3.98,trim,3,p.h);
  g.box(...offsetY(top,.59),.52,.47,.52,0xff4126,4,p.h);
  base.push(at);head.push(top)
 }
 beam(g,base[0],base[1],3.2,1.8,0x849598);
 {
  const t=.86;
  // Triangular knee braces support the high crossbeam.
  let a=blend(base[0],head[0],t),b=blend(base[1],head[1],t);
  beam(g,a,b,2.13,1.66,stone,19);beam(g,offsetY(a,-.85),offsetY(b,-.85),2.1,.16,trim,3);
  for(let j of [0,1]){
   let corner=blend(base[j],head[j],.86);
   beam(g,offsetY(corner,-3.45),blend(corner,j?a:b,.205),1.69,.94,stone);
   g.box(...offsetY(corner,.79),2.35,.16,3.81,0xeaa968,4,p.h)
  }
 }
}

// Stays connect two fixed world points in a single stroke. A tower owns
// its fan so changing the curvature or roll of intervening tessellation
// cannot introduce elbows or move a cable's attachment.
// A cable converging on the centreline needs a wider outrigger than a
// vertical-plane stay. Check the first metres of approach on the actual bend.
function stayOffset(road,at,k,side,tip){
 const p=road.pt(at),step=sign(k-at);let out=1.03;
 for(let pass=0;pass<3;pass++){
  const v=deckPoint(p,side,out,.79),dx=tip[0]-v[0],dz=tip[2]-v[2];
  let extra=0;
  for(let j=at+step;j!==k;j+=step){
   let q=road.pt(j),a=sin(q.h),c=cos(q.h),den=a*dx+c*dz;
   if(abs(den)<.001)continue;
   let t=((q.x-v[0])*a+(q.z-v[2])*c)/den;
   if(t<=0||t>=1)continue;
   let x=side*((v[0]+dx*t-q.x)*c-(v[2]+dz*t-q.z)*a);
   if(mix(v[1],tip[1],t)-q.y>5.7+abs(q.bank)*roadEdge(q,side))continue;
   extra=max(extra,(roadEdge(q,side)+.48-x)/max(.18,1-t))
  }
  if(extra<.01)break;
  out=min(6,out+extra)
 }
 return out
}
function stayFan(g,road,D,k){
 let p=road.pt(k),middle=floor((D.l+D.r)/2);
 for(let dir of [-1,1]){
  let distance=abs((dir<0?k===D.l?D.a:middle+1:k===D.r?D.b:middle)-k);
  let n=sat(round(distance*road.seg/D.form.step),2,14);
  for(let j=1;j<=n;j++)for(let side of [-1,1]){
   let t=j/n,idx=k+dir*round(distance*(.12+.88*t)),anchor=road.pt(idx);
   let h=D.crown-D.height*D.form.spread*(1-t),tip=staySocket(p,D,side,h);
   let out=stayOffset(road,idx,k,side,tip),base=deckPoint(anchor,side,out,.79);
   g.tube(base,tip,.095,D.form.cable,0,6);
   const run=hypot(...sub(base,tip));
   g.tube(base,blend(base,tip,2.43/run),.193,0x576b78,3,7,.126);
   g.tube(blend(base,tip,2.25/run),blend(base,tip,2.55/run),.15,D.form.band,0,7);
   g.tube(tip,blend(tip,base,3.12/run),.232,0x546877,3,7,.124);
   g.box(...deckPoint(anchor,side,out-.23,.14),1.21,1.49,1.52,0xb3baba,19,anchor.h);
   beam(g,deckPoint(anchor,side,-.15,-.58),deckPoint(anchor,side,out+.32,-.23),1.66,.63,D.form.trim,3)
  }
 }
}
function bridgeSpan(g,road,field,k,p,q,A,D,A2,D2){
 let plan=field.civil.stations[k],style=plan?.style;
 if(!plan)return;
 const lower=style==='girder'?1.56:1.22;
 const corners=(a,l,r)=>[civilPoint(a,l,-.82),civilPoint(a,l+.82,-lower),civilPoint(a,r-.82,-lower),civilPoint(a,r,-.82)];
 let top=corners(p,A,D),end=corners(q,A2,D2);
 if(style==='suspension'&&k>=plan.a&&k<plan.b)suspendedDeck(g,p,q,plan,k);
 else for(let n=0;n<3;n++)g.quad(top[n],top[n+1],end[n+1],end[n],n===1?0x414d56:0x637480,19);
 if(k===plan.i||k===plan.j-1){
  let x=k===plan.i?p:q;
  beam(g,deckPoint(x,-1,0,-.58),deckPoint(x,1,0,-.58),.41,1.18,0x7c878d);
  for(let z of [-.19,.19])beam(g,civilPoint(x,-x.w,.012,z),civilPoint(x,x.w,.012,z),.074,.024,0x283439,3)
 }
 if(style==='girder'||style==='frame')concreteSpan(g,road,plan,k,p,q);
 if(plan.piers.has(k))bridgeBearing(g,field.ground,p,style==='frame',lower);
 const {a,b,l,r,height}=plan;
 if(a==null||k<a||k>b)return;
 if(style==='arch'){
  const at=(i,d)=>deckPoint(road.pt(i),d,.86,.32+height*4*(i-l)*(r-i)/((r-l)**2));
  if(k<r)for(let d of [-1,1]){
   let v=at(k,d),next=at(k+1,d),col=terrainId(road.id)===8?0x488198:0xca5538;
   beam(g,v,next,.88,1.05,col,0);
   // A continuous tie anchors both arch feet. Hangers pin into the tie,
   // and the overhead lateral truss only starts once there is headroom.
   let foot=deckPoint(p,d,.86,.25);
   beam(g,foot,deckPoint(q,d,.86,.25),.81,.57,col,0);
   beam(g,offsetY(v,.54),offsetY(next,.54),1.03,.12,0xf3b797,0);
   if((k-l)%3===0&&v[1]>foot[1]+1.45){
    g.tube(v,foot,.079,0xdbe1dc,3,6);
    g.box(...offsetY(foot,.31),.56,.91,.61,0x5b6976,3,p.h);
    g.tube(v,offsetY(v,-1.04),.15,0x64737a,3,6,.105)
   }
   if(d>0&&(k-l)%4===0&&min(v[1],at(k,-1)[1])>p.y+9.5){
    beam(g,v,at(k,-1),.69,.51,col,0);
    if(k+4<r&&min(at(k+4,1)[1],at(k+4,-1)[1])>road.pt(k+4).y+9.5)
     for(let side of [-1,1])beam(g,at(k,side),at(k+4,-side),.23,.27,col,0)
   }
  }
  if(k===l||k===r)for(let d of [-1,1]){
   let x=deckPoint(p,d,.69,-.74);
   foundation(g,field.ground,p,x,2.55,3.81);g.box(...x,2.64,2.54,4.07,0x80959e,19,p.h)
  }
  return
 }
 let susp=style==='suspension';
 if(k===l||k===r){
  cableTower(g,field,p,plan.crown,plan);
  if(!susp)stayFan(g,road,plan,k)
 }
 if(susp)drawSuspension(g,road,field,plan,k,p)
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
  }
  let top=at.lintel,roof=tunnelRoof(p);
  laneSignals(g,road,p,dir);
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
// All assemblies stay plumb. The highest banked lane sets the soffit.
function tunnelRoof(p){return p.y+6.81+abs(p.bank)*max(roadEdge(p,-1),roadEdge(p,1))}
function tunnelStations(road,D){
 const racks=new Set(),count=max(2,round((D.j-D.i)*road.seg/158));
 for(let i=1;i<count;i++){
  let k=round(mix(D.i,D.j,i/count));
  for(let n=0;n<ceil(46/road.seg)*2;n++){
   let j=k+(n%2?1:-1)*ceil(n/2);
   if(j<=D.i+5||j>=D.j-5||road.pt(j).lanes%1)continue;
   if(D.style!=='mountain'&&abs((j-D.i)%24-13)<2)continue;
   if([...racks].some(m=>abs(m-j)*road.seg<49))continue;
   racks.add(j);break
  }
 }
 return racks
}
function tunnelLanes(p,two){
 const f=laneFrame(p),out=[];
 for(let i=-round(f.left);i<round(f.right);i++){
  let x=lanePoint(f,i);
  if(abs(x)+.62>p.w)continue;
  out.push({x,forward:!two||i>=0,reverse:two&&i<0})
 }
 return out
}
function laneSignals(g,road,p,portal){
 const top=tunnelRoof(p),z=portal*2.05,bar=top-.24,Y=top-1.04;
 const at=(x,y,d=0)=>raised(civilPoint(p,x,0,z+d),y);
 const box=(x,y,d,w,h,l,c,m=3)=>g.box(...at(x,y,d),w,h,l,c,m,p.h);
 let width=p.w+(p.margin??verge),spread=portal?width+.55:max(.66,width-1.08);
 box(0,bar,0,spread*2,.16,.24,0x637984);
 box(0,bar-.077,0,spread*2,.06,.29,0x34444b);
 for(let side of [-1,1]){
  let x=side*spread;
  if(portal){
   box(x,bar,-portal*.22,.36,.49,.78,0x495963);
   box(x,bar,-portal*.38,.61,.65,.09,0x76838a)
  }else{
   let a=side*max(.23,spread-1.53);
   box(a,top-.105,0,.14,.32,.16,0x71828a);
   box(a,top-.025,0,.38,.075,.43,0x445661)
  }
 }
 for(let {x,forward,reverse} of tunnelLanes(p,twoWay(road.id))){
  for(let u of [-.37,.37])box(x+u,bar-.17,0,.085,.39,.12,0x82939a);
  box(x,Y,0,1.21,1.15,.32,0x63707a);
  for(let d of [-1,1]){
   const open=d<0?forward:reverse;
   box(x,Y,d*.17,1.12,1.075,.067,0x080f14,0);
   box(x,Y+.549,d*.278,1.26,.068,.32,0x1b2931);
   for(let u of [-.55,.55])box(x+u,Y,d*.217,.046,1.06,.14,0x25323a);
   // Broad illuminated strokes stay legible at distance without a texture.
   const plane=(u,v)=>at(x+u,Y+v,d*.218);
   function stroke(x1,y1,x2,y2){
    let s=.078/hypot(x2-x1,y2-y1),a=(y2-y1)*s,b=(x1-x2)*s;
    g.quad(plane(x1-a,y1-b),plane(x1+a,y1+b),plane(x2+a,y2+b),plane(x2-a,y2-b),open?0x15ff95:0xff3027,4)
   }
   if(open){
    stroke(0,.383,0,-.29);
    for(let e of [-1,1])stroke(e*.338,.018,-e*.045,-.352)
   }else for(let e of [-1,1])stroke(e*.325,.325,-e*.325,-.325)
  }
 }
}
function tunnelLining(g,road,field,D,k,p,q){
 let hill=D.style==='mountain',sea=D.style==='underwater';
 let rib=k===D.i||k===D.j-1||(k-D.i)%(hill?10:7)===0;
 const roof=tunnelRoof;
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
 if(D.signals.has(k))laneSignals(g,road,p,0);
 tunnelExterior(g,road,field,D,k)
}

// Main cables carry a nearly uniform deck load. The two anchor cables
// are lightly loaded. Compute their saddles once in absolute coordinates.
function prepareSuspension(road,D,deckTop){
 const {a,l,r,b,form}=D,main=(r-l)*road.seg;
 D.out=1.34;D.radius=sat(.175+.00051*main,.226,.61);
 D.sag=main*form.sag;
 D.height=max(20,D.sag+max(7.7,min(16,main*.016))+2.3);
 D.crown=deckTop+D.height;D.hangers=new Set();
 const node=(i,side)=>raised(deckPoint(road.pt(i),side,D.out),D.crown);
 // Parallel cable planes above straight deck edges, with extra clearance for cant.
 let extra=0;
 for(let side of [-1,1])for(let [i,j] of [[a,l],[l,r],[r,b]]){
  let A=node(i,side),B=node(j,side);
  for(let k=i;k<=j;k++){
   let p=road.pt(k),v=blend(A,B,(k-i)/(j-i));
   let across=((v[0]-p.x)*cos(p.h)-(v[2]-p.z)*sin(p.h))*side;
   extra=max(extra,roadEdge(p,side)+.82-across)
  }
 }
 D.out+=extra;
 for(let [u,v] of [[a,l],[l,r],[r,b]]){
  let n=max(2,round((v-u)*road.seg/form.spacing));
  for(let h=1;h<n;h++){
   let i=round(mix(u,v,h/n));
   if(min(i-u,v-i)*road.seg>5.4)D.hangers.add(i)
  }
 }
}
function suspensionPoint(road,D,k,side){
 let {a,l,r,b,crown,sag,out}=D;
 const i=k<l?a:k>r?r:l,j=k<l?l:k>r?b:r,t=(k-i)/(j-i);
 function seat(station){
  let v=deckPoint(road.pt(station),side,out,2.25);
  return station===l||station===r?raised(v,crown):v
 }
 let U=seat(i),V=seat(j);
 let drop=i===l?sag:min(abs(V[1]-U[1])*.11,(j-i)*road.seg*.046);
 let v=offsetY(blend(U,V,t),-4*t*(1-t)*drop);
 if(k===l||k===r)v[1]=crown;
 return v
}
function suspensionTower(g,field,p,crown,D){
 const {form:C,profile,out}=D,steel=profile==='truss',sea=profile==='strait';
 let w=sat(D.height*.054,2.14,5.4),depth=w*1.55,legs=[],y0=p.y-2.15;
 const origin=(x,y,z=0)=>raised(civilPoint(p,x,0,z),y);
 for(let d of [-1,1]){
  let X=d*(roadEdge(p,d)+out),Y=deckPoint(p,d,out,-2.1);
  foundation(g,field.ground,p,Y,w+2,depth+2,true);
  g.box(...Y,w+2.8,2.12,depth+3.1,0x82929a,19,p.h);
  let top=origin(X,crown),root=origin(X,y0),H=crown-y0;
  legs.push({root,top});let point=(t,dir,z)=>origin(X+dir*w*(.62-.18*t),mix(y0,crown,t),z*depth*(.59-.13*t));
  // Four flush, tapered faces in the local heading of the deck.
  let pts=t=>[point(t,-1,-1),point(t,-1,1),point(t,1,1),point(t,1,-1)];
  let bot=pts(0),cap=pts(1);
  for(let n=0;n<4;n++)g.quad(bot[n],bot[(n+1)%4],cap[(n+1)%4],cap[n],n%2?C.concrete:C.shade,steel?3:19);
  for(let z of [-1,1]){
   let toe=origin(X,y0,z*(depth*.59+.025)),head=origin(X,crown,z*(depth*.46+.025));
   beam(g,toe,head,.095,w*.24,steel?C.trim:C.shade,3,.07);
   for(let j=1;j<=3;j++){
    let t=j*.25;
    g.box(...origin(X,mix(y0,crown,t),z*(depth*(.59-.13*t)+.056)),w*(1.18-.34*t),steel?.29:.095,.12,steel?C.trim:C.shade,3,p.h)
   }
  }
  for(let [y,a,h,dep,col] of [[.08,1.08,.84,1.16,C.concrete],[.69,.94,.51,1.07,C.trim],[1.14,.83,.51,.86,C.trim],[1.54,.56,.37,.61,C.shade]]){
   g.box(...offsetY(top,y),a*w,h,dep*depth,col,3,p.h)
  }
  for(let z of [-1,1]){
   g.box(...origin(X,crown+.32,z*depth*.55),w*.5,1.03,depth*.34,C.band,3,p.h);
   g.box(...origin(X,crown+1.9,z*depth*.28),.35,.34,.34,0xff3b24,4,p.h)
  }
  g.tube(offsetY(top,1.58),offsetY(top,3.51),.084,C.band,3,5);
  g.box(...offsetY(top,3.56),.27,.34,.27,0xfc311b,4,p.h);
  g.box(...origin(X,y0+1.38),1.53*w,2.08,depth*1.36,0x83929b,19,p.h)
 }
 let left=legs[0],right=legs[1],at=(leg,t)=>blend(leg.root,leg.top,t);
 beam(g,left.root,right.root,depth+.65,2.16,0x82929a);
 let levels=steel?[.57,.75,.93]:sea?[.61,.93]:[.54,.735,.925];
 for(let [i,t] of levels.entries()){
  let A=at(left,t),B=at(right,t),h=steel?.68:min(w*.69,2.6),depth2=depth*.72;
  beam(g,A,B,depth2,h,C.concrete,steel?3:19);
  beam(g,offsetY(A,-h*.5),offsetY(B,-h*.5),depth2+.05,.15,C.trim,3);
  if(i===0)beam(g,offsetY(blend(A,B,.27),-h*.5-.08),offsetY(blend(A,B,.73),-h*.5-.08),.38,.095,C.light,4);
  if(steel&&i>0){
   beam(g,at(left,levels[i-1]),B,.52,.49,C.concrete,3);
   beam(g,at(right,levels[i-1]),A,.52,.49,C.concrete,3)
  }
  if(!steel)for(let t of [.16,.84]){
   let v=blend(A,B,t);
   beam(g,v,offsetY(t<.5?A:B,-h*.96),depth2*.88,h*.53,C.concrete,19)
  }
 }
}

function suspendedDeck(g,p,q,D,k){
 const {form:C,profile}=D,depth=profile==='truss'?2.6:1.92;
 // Twin streamlined boxes share cross-girders beneath the road slab.
 for(let side of [-1,1]){
  const cut=a=>{
   let edge=roadEdge(a,side),half=profile==='strait'?.42:0;
   return [[half,-.52],[half?half+.62:0,-depth],[edge-.84,-depth],[edge+1.38,-.37],[edge+1.38,-.03]].map(([x,y])=>civilPoint(a,side*x,y))
  };
  let A=cut(p),B=cut(q);
  for(let j=profile==='strait'?0:1;j<4;j++)g.quad(A[j],B[j],B[j+1],A[j+1],j===3?C.trim:j<2?0x3e4e5d:C.steel,3);
  if(k===D.a||k===D.b-1){
   let cap=k===D.a?A:B;
   g.quad(cap[0],cap[1],cap[2],cap[3],C.steel,3)
  }
  if(profile==='truss'){
   let u=deckPoint(p,side,.41,-.45),v=deckPoint(q,side,.41,-.45);
   beam(g,k%2?u:offsetY(u,-2.12),k%2?offsetY(v,-2.12):v,.21,.21,C.trim,3);
   beam(g,offsetY(u,-2.12),offsetY(v,-2.12),.3,.27,C.steel,3)
  }
  if(k%4===0)g.box(...deckPoint(p,side,.05,.68),.15,.11,.84,C.light,4,p.h)
 }
 if(D.hangers.has(k)||k===D.l||k===D.r)beam(g,deckPoint(p,-1,.77,-1.36),deckPoint(p,1,.77,-1.36),.67,.67,C.steel,3)
}
function drawSuspension(g,road,field,D,k,p){
 const {a,b,l,r,form:C,radius:R}=D;
 for(let d of [-1,1]){
  let point=i=>suspensionPoint(road,D,i,d),v=point(k);
  // Shared rings at both ends of each segment prevent pinholes across chunks.
  if(k<b){
   const sides=8,ring=i=>{
    let v=point(i),t=unit(sub(point(min(i+1,b)),point(max(i-1,a))));
    let x=unit(cross(t,[0,1,0])),y=cross(x,t),out=[];
    for(let j=0;j<sides;j++){
     let angle=TAU*j/sides;
     out.push(add(v,add(times(x,R*cos(angle)),times(y,R*sin(angle)))))
    }
    return out
   };
   let L=ring(k),U=ring(k+1);
   for(let i=0;i<sides;i++){let z=(i+1)%sides;g.quad(L[i],U[i],U[z],L[z],C.cable,3)}
  }
  if(k===a||k===b){
   let seat=raised(v,p.y-1.28),to=k===a?1:-1;
   foundation(g,field.ground,p,seat,3.85,7.45);
   g.box(...offsetY(seat,1.47),3.28,3.74,7.72,0x8b9294,19,p.h);
   let end=point(k+to),dir=unit(sub(end,v));
   beam(g,offsetY(seat,1.2),add(v,times(dir,2.32)),2.28,1.86,C.shade,19);
   g.tube(v,add(v,times(dir,min(3.14,hypot(...sub(end,v))))),R*2.12,C.band,3,9,R*1.32)
  }else if(D.hangers.has(k)){
   let dir=unit(sub(point(k+1),point(k-1))),along=t=>add(v,times(dir,t));
   let foot=deckPoint(p,d,.72,.2),base=raised(v,foot[1]);
   // The outrigger meets the vertical suspender even on a banked bridge.
   beam(g,offsetY(foot,-.36),offsetY(base,-.36),.69,.54,C.steel,3);
   g.box(...base,.68,.66,1.12,C.band,3,p.h);
   g.tube(along(-.44),along(.44),R*1.27,C.band,3,8);
   for(let z of [-1,1]){
    let offset=[sin(p.h)*z*.225,0,cos(p.h)*z*.225],from=add(base,offset),to=add(v,offset);
    g.tube(from,to,.046+R*.069,0xdde1df,3,5);
    g.tube(from,offsetY(from,.99),.126,C.shade,3,5,.089);
    g.tube(to,offsetY(to,-.47),.113,C.band,3,5,.099)
   }
  }
  if(k===l||k===r){
   let seam=deckPoint(p,d,0,.014),mid=civilPoint(p,0,.014);
   beam(g,seam,mid,.24,.019,0x222b31,3)
  }
 }
}
