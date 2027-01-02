// Additional sprung-body coordinates are vertical displacement in metres
// and two angles relative to the local tangent frame. Rates are inertial.
function motionState(q,c){
 let tank=q.ev?0:q.f.tank??round(sat(28+q.e.disp*4,30,62));
 return {tank,fuel:tank,fuelRate:0,runningMass:q.mass+tank*.745,heave:0,vz:0,rollV:0,pitchV:0,groundV:null,airborne:false,airTime:0,landing:0,flipped:0,
  wind:0,draft:0,sprayMist:0,film:0,climate:null,frontDrive:q.front,
  wheels:Array.from({length:4},(_,j)=>({rot:0,omega:0,z:0,dz:0,slip:0,angle:0,load:0,heat:26,psi:q.t.psi??32,
   wear:c.tireWear?.[j]??c.damage.tyre??0,latForce:0,grip:1,drive:0,free:0}))}
}
function settleBody(b){
 b.roll=b.pitch=b.rollV=b.pitchV=b.heave=b.vz=b.flipped=b.airTime=b.landing=0;
 b.groundV=null;b.airborne=false;
 for(let w of b.wheels)w.z=w.dz=w.latForce=w.free=0
}
function fuelBurn(b,tr,rpm,dt){
 let load=max(0,tr)*rpm/9550;
 let rate=b.stall||b.fuel<=0?0:b.gas<.01&&rpm>b.q.e.idle+290&&b.n?0:
  .36+.22*b.q.e.disp+load*(.325+.062*(rpm/b.q.e.red)**3+.037*b.boost);
 b.fuelRate=rate;b.fuel=max(0,b.fuel-rate*dt/3600)
}
function bodyImpulse(b,face,speed){
 let side=face===2||face===3;
 if(side){
  b.rollV+=sat((speed-6)*.095,0,3.3)*(face===3?1:-1);
  if(speed>16){b.vz+=min(6,(speed-16)*.255);b.rollV+=(face===3?1:-1)*min(5,(speed-16)*.34)}
 }else b.pitchV+=(face?1:-1)*sat(speed*.041,0,1.5)
}
// Support each wheel at its own road height. An unloaded spring cannot
// pull the body down. Crossfall and slope are included exactly once.
function suspension(b,p,rough,m,weight,front,dt){
 let {t,f,damper}=b.q,cp=cos(b.h),sp=sin(b.h),grade=p.grade||0,bank=p.bank||0;
 let fwd=b.v*cp-b.u*sp,sideV=b.u*cp+b.v*sp;
 let vz=fwd*grade-sideV*bank,roadPitch=grade*cp-bank*sp,roadRoll=-grade*sp-bank*cp;
 if(b.groundV==null){b.vz+=vz;b.prevSlope=roadPitch;b.prevBank=roadRoll}
 let pitchDelta=roadPitch-b.prevSlope,rollDelta=roadRoll-b.prevBank;
 b.prevSlope=roadPitch;b.prevBank=roadRoll;b.groundV=vz;
 b.pitch-=pitchDelta;b.roll-=rollDelta;
 let contact=0,lift=0,rMoment=0,pMoment=0,closing=vz-b.vz;
 let totalRoll=abs(ang(b.roll)),flop=totalRoll>.69;
 const spring=t.spring*1000,damping=t.damp*1000*damper*(1-.0048*(b.damage.sus||0));
 let travel=sat(t.ride*.00091,.075,.155),leftRight=sin(b.roll),foreAft=sin(b.pitch);
 for(let j=0;j<4;j++){
  let wheel=b.wheels[j],x=(j%2?1:-1)*.78,z=(j<2?.49:-.51)*f.wb;
  let roadZ=rough*(.015*sin(b.s*1.3+z)+.012*sin(b.s*.62+x));
  let zc=roadZ-b.heave-z*foreAft-x*leftRight;
  let rate=closing-z*b.pitchV-x*b.rollV+.004*rough*fwd*cos(b.s*1.3+z);
  let anti=-x*leftRight*t.bar*210;
  let force=weight*.5*(j<2?front:1-front)+spring*zc+damping*rate+anti;
  if(zc>travel)force+=min(weight,(zc-travel)*spring*2);
  wheel.z=sat(zc,-travel,travel);wheel.dz=rate;
  wheel.load=flop||zc< -travel?0:sat(force,0,weight*1.23);
  if(wheel.load>1)contact++;
  lift+=wheel.load;rMoment+=wheel.load*x;pMoment+=wheel.load*z
 }
 const was=b.airborne;
 b.airborne=!contact&&!flop;b.airTime=b.airborne?b.airTime+dt:0;
 b.landing=max(0,b.landing-dt*12);
 if(was&&contact&&closing>2.5){
  b.landing=closing;b.impact=max(b.impact,closing*.75);
  harm(b,'sus',max(0,closing-4)**1.55*.63);
  if(closing>8)hit(b,closing*.7,0,false,0,b.pitch>0?1:0)
 }
 let cg=.46+(t.ride-120)*.001;
 if(!flop){
  let traction=sat(lift/weight);
  b.rollV+=dt*((rMoment+m*cg*b.ay*traction)/(m*.51)-b.rollV*.85);
  b.pitchV+=dt*((pMoment+m*cg*b.ax*traction-b.downforce*.27)/(m*f.wb*f.wb*.225)-b.pitchV*.82);
  b.pitchV=sat(b.pitchV,-2.9,2.9);b.pitch=sat(b.pitch+b.pitchV*dt,-.49,.49)
 }else{
  // Pivot over the outside sill, then settle on the side or roof.
  let r=ang(b.roll),lever=.87*cos(abs(r))-.53*sin(abs(r));
  if(b.heave<.68)b.rollV-=dt*(sign(r)*10.8*lever+2.3*b.rollV);
  b.pitchV*=.9;b.pitch*=.984
 }
 b.rollV=sat(b.rollV,-9,9);b.roll=ang(b.roll+b.rollV*dt);
 b.vz+=dt*(lift-weight-b.downforce)/m;
 b.heave+=dt*(b.vz-vz);
 let floorY=flop?.83*abs(sin(b.roll))+.57*abs(cos(b.roll))-.48:-travel;
 if(b.heave<floorY){
  if(flop&&closing>2.1){harm(b,'body',min(16,closing*1.4));b.rollV*=.90}
  b.heave=floorY;b.vz=max(b.vz,vz)
 }
 if(flop){
  b.flipped+=dt;b.u*=.967;b.v=near(b.v,0,dt*7);b.yaw*=.982;
  if(b.flipped>2.6&&abs(b.v)<6&&b.alive&&!b.dir){
   if(b.kind=='me'&&typeof race!='undefined'&&race?.me===b)race.penalty+=3;
   settleBody(b);b.u=b.v=b.h=b.yaw=0;b.grace=1;b.clean=false
  }
 }else b.flipped=0;
 return lift
}
// Finite, load-dependent contact capacity and per-wheel slip memory.
function tyreCapacity(b,p,j,grip,weight,dt){
 let w=b.wheels[j],t=b.q.t,s=j%2?1:-1,slip=abs(w.slip)+.85*abs(w.angle),v=abs(b.v);
 let load=w.load/weight*4,work=min(2,slip)*min(2,load)*v;
 let film=b.film*(1+.22*sin(b.s*.037+s*1.8));
 let temp=t.rubber==1?83:t.rubber==2?54:66;
 w.heat=sat(w.heat+dt*(work*.32+load*v*.009+(b.bTemp-35)*.00045-(w.heat-23)*(.009+.00044*v+.028*film)),8,202);
 w.psi=(t.psi+14.7)*(w.heat+273)/299-14.7;
 w.wear=sat(w.wear+dt*(v*.00016+work*.0021)*(t.rubber==1?1.34:1)*(1+sat((w.heat-108)*.04)),0,100);
 w.camber=t.camber+s*b.roll*16-w.z*5;
 let pressure=1-.00056*(w.psi-35)**2;
 let heat=1-.000012*(w.heat-temp)**2-.21*ease((w.heat-temp-35)/40);
 let aqua=ease((v-(22+.41*w.psi))/19)*sat(film*(t.rubber==2?.108:.237));
 let tread=1-.0011*w.wear-.19*ease((w.wear-52)/44);
 w.grip=sat(pressure,.64,1)*heat*tread*(1-.68*aqua-.028*min(3,film))*
  sat(1-.0029*(w.camber+1.1)**2,.82,1)*sat(1.1-load*.1,.76,1.09);
 w.limit=w.load*grip*w.grip*(b.damage.tyre>76?(j==(b.crush[3]>b.crush[2]?1:0)?.24:.76):1);
 return w.limit
}
function axleDrive(b,force){
 let {q,wheels:w}=b,t=q.t,mode=t.diff,front=q.front;
 let F=w[0].limit+w[1].limit,R=w[2].limit+w[3].limit;
 if(front>0&&front<1){
  let diff=(abs(w[2].slip)+abs(w[3].slip)-abs(w[0].slip)-abs(w[1].slip));
  if(mode>0)front=sat(front+sat((F/max(1,F+R)-front)*.46+diff*.42,-.28,.28),.05,.95);
  else force=sign(force)*min(abs(force),max(60,min(F/front,R/(1-front))*1.08))
 }
 b.frontDrive=front;
 for(let j of [0,2]){
  let a=w[j],c=w[j+1],axle=force*(j?1-front:front);
  let direction=sign(axle),slip=abs(c.slip)-abs(a.slip);
  let diff=mode?sat(.49*(a.limit/max(1,a.limit+c.limit)-.5)+slip*.46,-.34,.34):0;
  if(mode===2)diff=sat(diff+direction*sat((b.steer*b.v/2.65-b.yaw)*.24,-.14,.14),-.4,.4);
  let half=min(abs(axle)*.5,min(a.limit,c.limit)*1.06+42);
  let target=mode?abs(axle):half*2;
  a.drive=direction*target*(.5+diff);c.drive=direction*target*(.5-diff);
  a.free=c.free=(abs(axle)-target)*direction*.5
 }
}
function climateStep(r){
 const {road,me}=r,spec=road.mod?.environment;
 let base=road.wet||0,t=r.time,weather=spec?.rain;
 let wet=weather?.length?profileValue(weather,t):base?sat(base*(.82+.18*cos(t*.022))+.075*sin(t*.042)):0;
 r.rain=wet;r.film=near(r.film??base*1.7,wet*2.7,DT*(wet>.2?.062:.024));
 for(let b of r.drivers){
  if(b.finished||!b.alive)continue;
  b.climate=r;
  if(r.tick%6!==1)continue;
  let draft=0;
  if(b.v>10)for(let o of r.all){
   if(o===b||!o.alive||o.removed||o.wait||o.pitting||o.branch!==b.branch||o.dir<0||o.v<9)continue;
   let ds=road.point?o.s-b.s:roadGap(b.s,o.s,road.len);
   if(ds<3||ds>55)continue;
   draft=max(draft,sat((55-ds)/48)*sat(1-abs(o.x-b.x)/(1.55+ds*.014))*sat(o.v/28))
  }
  b.draft=draft;b.sprayMist=sat(draft*wet*1.65)
 }
}
function localAir(b,p,road){
 let r=b.climate,wind=road.mod?.environment?.wind??0,t=r?.time||0;
 b.wind=p.zone=='T'?0:wind+(p.zone=='B'?8:p.zone=='V'?3:0)*(.68*sin(t*.61+b.s*.019)+.55*cos(t*.85));
 b.film=p.zone=='T'?0:(r?.film??(road.wet||0)*1.7)*(1+.28*sin(b.s*.02))+(p.skin==3?2.3:0)+b.sprayMist*.6
}
