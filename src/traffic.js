// Each flow circulates on the full road, including the unused approach to a
// timed sector. Its density and starting positions are independent of FPS.
const opposingTraffic=twoWay;
function roadGap(from,to,len){
 let gap=to-from;if(!len)return gap;return gap-round(gap/len)*len
}
function trafficLane(p,side){
 // Leave a little extra clearance at the centreline on narrow roads.
 return side*(p.w-p.w/p.lanes+.55*sat(3-p.lanes))
}
function fillTraffic(r,spawn){
 const {road}=r,id=terrainId(r.id),seed=randGen(19832+id*459+(road.index||0)*339);
 let flow=road.mod?.traffic;
 let spacing=flow?.spacing??[0,406,519,576,633,432,626,559,587,603][id];
 if(!r.practice)spacing*=[1.22,1,.84,.72][r.diff];
 let cruise=flow?flow.speed/3.6:[0,23,16,14,21,15,13.5,14,15,16][id];
 let variants=[[0],[0,1,0,2,3],[1,2,0,3],[1,0,3,2],[2,3,0,1],[2,3,2,0,1],[3,2,3,1],[1,3,0,2],[1,2,0,3],[3,1,0,2]][id];
 const finish=['#dcdad2','#516375','#a82222','#d0bda3','#337b80','#afb9c2','#34424e','#98917e','#fafafa'];
 for(let side of [1,-1]){
  let dir=side<0&&opposingTraffic(road.id)?-1:1,stream=[];
  let n=max(2,round(road.len/(spacing*(side<0?1.22:1)))),step=road.len/n;
  for(let j=0;j<n;j++){
   let at=road.start+(side>0?94:225)+j*step+(j?(seed()-.5)*step*.38:0);
   if(road.point&&at>road.finish-6)continue;
   let p=road.sample(at),x=trafficLane(p,side),seq=r.traffic.length;
   let fleet=flow?.fleet||variants;
   let type=fleet[(j+(side>0?0:1))%fleet.length],taxi=type===4||!flow&&(id===1||id===5)&&type===0&&j%3===0;
   let b=spawn('traffic',seq,at,x,type===1?2:type===0?0:1,'e1',taxi?'#f5b933':finish[floor(seed()*finish.length)]);
   b.c.civil=taxi?4:type;
   b.dir=dir;b.side=side;b.prevH=b.h=dir<0?PI:0;
   b.cruise=cruise*(.91+.16*seed())*(type===2?.91:1);b.v=b.limit=min(b.cruise,sqrt(4/max(.0001,abs(p.k))));
   b.n=3;b.q.mass=[1350,1520,2180,1930,1350][type];b.goal=x;b.touched=false;b.runningMass=b.q.mass+b.fuel*.745;
   stream.push(b);r.traffic.push(b)
  }
  for(let j=0;j<n;j++)stream[j].leader=stream[wrap(j+dir,n)]
 }
}
function trafficControl(r,b,p,i){
 let {road}=r,len=road.point?0:road.len,d=b.dir,v=b.v;
 let goal=trafficLane(p,b.side),limit=b.cruise;
 for(let a of [0,4,9,15,23]){
  let point=road.pt(i+a*d),k=abs(point.k);
  limit=min(limit,sqrt(road.mu*4.25/max(.0001,k)+a*road.seg*6));
 }
 // At an obstruction, yield before entering the remaining gap. Traffic
 // never breaks a police barrier for the player.
 for(let z of r.blocks){
  if(z.broken)continue;
  let ds=abs(roadGap(b.s,z.s,len));if(ds>136)continue;
  let blend=ease((136-ds)/88),outer=b.side==z.side?z.edge:z.span;
  goal=mix(goal,b.side*(outer-1.24),blend);limit=min(limit,13+max(0,ds-42)*.115);
 }
 function follow(o){
  if(!o||o.branch||o.finished||o.removed||o.wait||o.pitting)return;
  let gap=roadGap(b.s,o.s,len)*d;
  if(!o.dir&&gap<95&&gap> -95&&p.lanes<2.6&&abs(b.x-o.x)<4.75&&abs(b.x)>1.6)
   goal+=b.side*sat((95-abs(gap))/43)*sat((2.6-p.lanes)*2)*.53;
  if(gap<=0||gap>92)return;
  if(o!==b.leader&&abs(o.x-b.x)>2.07)return;
  let speed=(o.dir||cos(o.h))*o.v*d;
  if(speed< -1.5){
   if(gap<90)goal=b.side*(p.w-.51);
   limit=min(limit,max(0,(gap-7)*.59))
  }else limit=min(limit,max(0,speed+(gap-6.8-v*1.1)*.69),max(0,(gap-5.7)*2.3))
 }
 follow(b.leader);
 for(let o of r.drivers)follow(o);
 b.goal=sat(goal,-p.w+.46,p.w-.46);b.limit=limit
}
function moveTraffic(r){
 let {road}=r;
 for(let b of r.traffic){
  if(b.removed)continue;
  if(!b.alive){
   b.outAt??=r.time;b.brake=1;b.v=b.u=0;
   if(r.time-b.outAt>24&&abs(roadGap(r.me.s,b.s,road.point?0:road.len))>80)b.removed=true;
   continue
  }
  if(road.point&&(b.s<6-road.extensions.before||b.s>road.len+road.extensions.after-6)){b.removed=true;continue}
  let i=round((road.point?b.s:wrap(b.s,road.len))/road.seg),p=road.pt(i);
  if(r.tick===1||(r.tick+b.seq)%9===0)trafficControl(r,b,p,i);
  // Simulate nearby road users and damaged vehicles with the same engine as racers.
  // Cruising beyond interaction range uses the low-cost route follower.
  const nearCar=r.drivers.some(o=>!o.removed&&abs(roadGap(o.s,b.s,road.point?0:road.len))<105);
  if(nearCar||b.impact>0||b.flipped||b.airborne){
   let d=b.dir,v=abs(b.v),err=(b.goal-b.x)*d,a=ang(b.h-(d<0?PI:0)),look=6+v*.48;
   let bend=road.sample(b.s+d*look),k=d*.5*(p.k+bend.k);
   let steering=b.q.f.wb*(k*(1+v*v*.003)-2.1*a/look+2*err/(look*look))-.085*(b.yaw-v*k)-.013*b.u;
   b.inp.steer=sat(steering*(1+v*v*.0052)/.56,-1,1);
   let demand=(b.limit-b.v)*.55+d*p.grade*9.81;
   b.inp.gas=sat(.134+demand*.18);b.inp.brake=sat((-demand-.6)/5);
   if(b.limit<.1){b.inp.gas=0;b.inp.brake=1}
   b.climate=r;step(b,road);b.detailed=true;
   if(b.leader?.alive&&!b.leader.removed&&abs(roadGap(b.s,b.leader.s,road.point?0:road.len))<5.9)bump(b,b.leader,roadGap(b.s,b.leader.s,road.point?0:road.len),r.time);
   continue
  }
  if(b.detailed){settleBody(b);b.detailed=false;b.yaw=0}
  b.prevH=b.h;b.prevX=b.x;b.prevS=b.s;b.prevRot=b.rot;
  let dv=b.limit-b.v;
  b.brake=near(b.brake,sat(-dv*.75),DT*5);
  b.v=max(0,near(b.v,b.limit,DT*(dv<0?7.5:1.85)));
  let lateral=sat((b.goal-b.x)*2.65,-2.8,2.8)*sat(abs(b.v)/3);
  b.x=sat(b.x+(lateral+b.u*b.dir)*DT,-p.w-.32,p.w+.32);b.u*=.93;
  b.h=(b.dir<0?PI:0)+atan2(lateral*b.dir,max(4,b.v));
  b.s+=b.dir*b.v*DT/max(.72,1-p.k*b.x);b.steer=p.k*b.dir*b.q.f.wb;
  b.rot+=b.v*DT/.338;b.impact=max(0,b.impact-.26);
  // Hard spacing constraint after emergency braking or a rear-end impact.
  let gap=roadGap(b.s,b.leader.s,road.point?0:road.len)*b.dir;
  if(!b.leader.removed&&gap<5.1&&gap>0&&abs(b.leader.x-b.x)<2.3){
   b.s-=b.dir*(5.1-gap);b.v=min(b.v,max(0,b.leader.v));b.brake=1
  }
 }
}
function trafficPasses(r){
 let b=r.me,front=null,nearest=Infinity,lead=null;
 for(let o of r.traffic){
  if(o.removed)continue;
  let gap=roadGap(b.s,o.s,r.road.point?0:r.road.len);
  if(!b.branch&&b.v>=0&&abs(b.h)<.75&&o.dir>0&&gap>0&&gap<max(110,b.v*5)&&(!lead||gap<lead.gap)){
   // Compare positions at the same cross-section. A lane can end between
   // the two cars, long before the current x coordinates would overlap.
   let path=b.guide.state=='lane'?lanePoint(laneFrame(r.road.sample(o.s)),b.guide.slot):b.x;
   if(min(abs(o.x-b.x),abs(o.x-path))<2.23)lead={gap,v:o.v}
  }
  if(abs(gap)>110||b.branch||b.v<3||abs(b.h)>1.25){o.approach=false;o.touched=false;continue}
  if(gap>3&&gap<nearest&&gap<max(24,(b.v-o.dir*o.v)*2.75)&&abs(b.x-o.x)<2.34){
   front=o;nearest=gap
  }
  if(o.dir<0||o.counted)continue;
  if(gap>7&&gap<55&&b.v>o.v+1)o.approach=true;
  if(gap< -6&&o.approach){
   o.approach=false;o.counted=true;
   if(o.touched||b.impact>0||b.grace>0||abs(b.x)>r.road.sample(b.s).w-.75)continue;
   r.passes++;r.passAt=r.time
  }
 }
 if(b.a.brake&&b.v>=0&&abs(b.h)<.75){
  // Slower racers and stopped cars can also occupy the player's lane.
  // Ignore cars on a different route, passing alongside or leaving the pits.
  for(let o of r.field){
   if(o===b||o.branch!==b.branch||o.finished||o.removed||o.pitting||abs(o.x-b.x)>2.12)continue;
   let gap=roadGap(b.s,o.s,r.road.point?0:r.road.len);
   if(gap<=0||gap>=max(110,b.v*5)||lead&&lead.gap<=gap)continue;
   if(b.branch)gap=r.road.distance(b.s,b.s+gap,b.branch);
   lead={gap,v:max(0,o.v*cos(o.h)-o.u*sin(o.h))}
  }
 }
 r.hazard=front?{distance:nearest,opposite:front.dir<0,side:front.side}:null
 b.guide.lead=lead
}
