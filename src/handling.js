// Lane numbers are relative to the shader's divider, not the road origin.
// Negative slots are left of the divider. At a taper the slot that ends
// moves continuously into its neighbour, while through slots keep their ID.
function laneFrame(p){
 const n=p.lanes,span=p.w*2/n;
 const axis=n===1?-p.w:-.5*span*(max(0,1-abs(n-3))+max(0,n-4));
 let lo=floor(n),f=n-lo,left=floor(lo/2)+f*(lo%2);
 return {span,axis,left,right:n-left}
}
function laneSlot(l,x){
 return sat(floor((x-l.axis)/l.span),-round(l.left),round(l.right)-1)
}
function lanePoint(l,slot){
 return l.axis+(sat(slot,-l.left,l.right-1)+.5)*l.span
}
function resetLine(road,b){
 if(!road)return 0;
 if(road.strip)return b.lane;
 let p=road.sample(b.s,b.branch);
 if(!p.lanes||p.lanes===1)return 0;
 let l=laneFrame(p),slot=laneSlot(l,b.x);
 return lanePoint(l,!b.branch&&twoWay(road.id)?max(0,slot):slot)
}
function guidance(){
 return {slot:null,branch:-1,blend:0,state:'idle',lead:null,braking:0}
}
function steerAid(b,road,p,limit,dt){
 let g=b.guide,i=b.inp,v=b.v,manual=i.steer*limit;
 const slide=i.hand||b.slide.lock||b.slide.factor||b.slide.live;
 if(!b.a.steer||!p.lanes||v<1||b.n<0||b.mode=='P'||slide||b.bump>0||b.impact>1||abs(b.h)>.65){
  g.blend=0;g.slot=null;g.state=slide?'slide':'idle';return manual
 }
 if(i.steer){
  g.blend=0;g.slot=null;g.state='manual';return manual
 }
 const l=laneFrame(p),strip=road.strip,look=sat(v*.32+4.65,6,32);
 let next=road.sample(b.s+look/(p.m||1),b.branch);
 let policy=b.a.steering||0;
 if(g.policy!==policy){g.policy=policy;g.slot=null;g.blend=0}
 if(g.branch!==b.branch){g.branch=b.branch;g.slot=null;g.blend=0}
 // No steering torque against keyboard, thumb or stick. Re-acquire on
 // release. A narrow hysteresis band keeps a tyre on a line from hunting.
 let slot=laneSlot(l,b.x);
 if(g.slot==null||abs(b.x-lanePoint(l,g.slot))>.5*l.span+.14)g.slot=slot;
 g.slot=sat(g.slot,-ceil(l.left),ceil(l.right)-1);
 g.count=round(p.lanes);g.number=sat(g.slot+round(l.left)+1,1,g.count);
 let aim=next.branch===p.branch?lanePoint(laneFrame(next),g.slot):lanePoint(l,g.slot);
 g.state='lane';
 if(strip){aim=b.lane;g.number=1;g.count=2}
 else if(!b.branch&&p.apron&&p.apron.side*b.x>p.w+.25){
  let f=p.apron,outer=f.side*(p.w-l.span*.5),ramp=f.side*(p.w+verge+f.extra*.5);
  // Follow a ramp only once the driver is already on its painted apron.
  // Use the narrowing apron width as a merge guide on re-entry.
  let entering=wrap(b.s,road.len)<f.start;
  let extension=next.apron===f?(next.R+next.L)/f.extra:entering?1:0;
  aim=entering?f.side*min(abs(ramp),p.w+extension*f.extra*.62):mix(outer,ramp,extension);
  g.state='ramp'
 }else if(policy===1){
  aim=0;g.state='center'
 }else if(policy===2){
  // Dampen sideways velocity and yaw relative to the road tangent only.
  // No lateral position target, even if the driver just crossed a line.
  aim=b.x;g.state='inertia'
 }else if(!b.branch&&twoWay(road.id)&&g.slot<0){
  g.blend=0;g.state='opposite';return manual
 }
 g.blend=min(1,g.blend+dt*2.4);g.target=aim;
 let wb=b.q.f.wb,curve=mix(p.k,ang(next.h-p.h)/look,.72);
 let k=curve/max(.65,1-curve*b.x),corner=road.mu*b.q.mu*b.q.f.rig*96*roadSkin[p.skin||0][2];
 let heading=k*.61*(v*v/corner-.5*wb);
 let angle=b.h-.72*heading+.28*atan2(b.u,max(5,v));
 let err=aim-b.x,offset=sat(err,-2.8,2.8)*mix(.22,1,ease(abs(err)/.48));
 if(g.state==='inertia'){
   // Integrate residual drift in the tangent frame, including gusts and
   // camber. Forget the correction when the driver steers or changes mode.
   let lateral=b.u*cos(b.h)+v*sin(b.h);
   g.trim=g.blend<=dt*2.41?0:sat((g.trim||0)*exp(-dt*.42)+lateral*dt,-1.25,1.25);
   angle=mix(angle,atan2(lateral,max(5,v)),.64);
   offset=-.82*g.trim
  }
  let correction=2*offset/(look*look)-(2.4+1.25*ease(v/28))*angle/look;
 let help=wb*(k*(1+.003*v)+correction)-.083*(b.yaw-v*k);
 let bound=limit*(.43+.14*ease((abs(k)-.005)/.01));
 return sat(help,-bound,bound)*ease(g.blend)
}
// Speed assistance can reduce requested power or apply the brakes. It never
// supplies throttle or picks a passing lane.
function speedAid(b,road,p,dt){
 let g=b.guide,i=b.inp,v=b.v;
 if(!b.a.brake||road===straight||v<0||b.n<0||b.mode=='P'||i.hand||b.slide.lock||b.slide.factor||b.slide.live){
  g.braking=0;return Infinity
 }
 let safe=Infinity,last=p.k;
 const tyres=sat(b.q.mu*(1-.0012*(b.damage.tyre||0)),.74,1);
 for(let j=0;j<10;j++){
  let ds=j*v*.385,o=j?road.sample(b.s+ds/(p.m||1),b.branch):p;
  let k=abs(o.k)/max(.68,1-o.k*b.x),target=7.1-1.05*ease((k-.008)/.009);
  k+=abs(o.k-last)*.36*ease((v-18)/17);last=o.k;
  let fall=min(0,o.y-p.y);
  let reserve=ds*9.3*road.mu*min(1,b.fade*b.q.brake)*tyres+19.62*fall;
  safe=min(safe,sqrt(target*road.mu*roadSkin[o.skin||0][2]*tyres/max(.0001,k)+max(0,reserve)))
 }
 let lead=g.lead;
 g.follow=false;
 if(lead){
  let gap=lead.gap-6.8,pace=lead.v;
  let decel=4.6*road.mu*tyres*min(1,b.fade*b.q.brake);
  let follow=min(max(0,pace+.49*(gap-v*1.05)),sqrt(pace*pace+2*decel*max(0,gap-.8*v)));
  g.follow=follow<safe;safe=min(safe,follow)
 }
 g.braking=near(g.braking,sat((v-safe)*.32),dt*4.5);
 return safe
}

// Rear axle handbrake, transient tyre recovery and measured body slip.
// The pedal cable takes up over several ticks. Release frees the rear wheels
// before the tyres recover full cornering force.
function slideState(){
 return {lock:0,tail:0,side:0,angle:0,live:false,run:0,peak:0,time:0,best:0,total:0,last:0,show:0,clean:0,caught:0,invalid:false}
}
function beginSlide(b,dt){
 let d=b.slide,i=b.inp,v=b.v;
 d.lock=near(d.lock,sat(i.hand),(i.hand?13:6.2)*dt);
 d.show=max(0,d.show-dt);
 let beta=atan2(-b.u,max(2,v)),moving=v>7&&!b.stall&&b.n>0;
 let turn=abs(i.steer)>.11?i.steer:abs(b.steer)>.041?b.steer:b.yaw*.34;
 let pull=i.hand&&d.lock>.18&&moving&&abs(turn)>.036;
 if(pull&&!d.side&&!d.live)d.side=sign(turn);
 let counter=sat(-i.steer*d.side),power=sat(i.gas)*(1-counter);
 // A brief tug should not latch a full slide. The rear tyres need time to
 // regain grip, especially under power. Countersteer shortens the recovery.
 let rate=1.75+counter*.88+i.brake-1.04*power;
 d.tail=near(d.tail,pull?1:0,dt*(pull?6.5:rate));
 if(!moving||b.impact>1||b.bump>0||abs(b.h)>1.28||beta*d.side<-.08&&!i.hand)d.tail=0;
 if(!d.tail&&!d.live)d.side=0;
 d.beta=beta;
 d.factor=sat(v*.24-.65)*max(ease(d.tail*1.42),d.live?ease((beta*d.side-.026)*6.5):0);
 return d
}
function logSlide(b,dt){
 let d=b.slide,v=b.v,speed=hypot(v,b.u);
 d.angle=atan2(-b.u,max(2,v))*180/PI;
 let slip=abs(d.angle);
 if(!d.live&&d.side&&v>6.5&&slip>=7&&d.angle*d.side>0&&b.bump<=0){
  d.live=true;d.peak=0;d.time=0;d.run=0;d.clean=0;d.show=0;d.invalid=false;
 }
 if(!d.live)return;
 if(b.bump>0||b.impact>1||slip>54||abs(b.h)>1.28||v<3.2||!b.alive){d.live=false;d.invalid=true;d.tail=0;return}
 if(slip>=5){
  d.run+=speed*dt;d.time+=dt;d.peak=max(d.peak,slip);d.clean=0
 }else d.clean+=dt;
 if(d.clean>.105&&!b.inp.hand){
  if(d.time>.18&&d.run>1.85&&abs(b.h)<.76){
   d.caught++;d.last=d.run;d.total+=d.run;d.best=max(d.best,d.last);d.show=1.45
  }
  d.live=false;d.tail=0
 }
}
function slideSteer(b,target,v){
 let d=b.slide,s=d.side;
 if(!d.factor||!s)return target;
 let turn=b.inp.steer*s,counter=sat(-turn),slip=d.beta*s;
 // Reserve more rack travel for a catch at speed. Keep analog inputs
 // proportional instead of switching between two steering multipliers.
 if(!b.a.esc){
  let extra=sat(slip+.07+.04*b.yaw*s-abs(target),0,.5);
  return sat(target-s*counter*d.factor*extra,-.57,.57)
 }
 // Align with velocity at the front axle, progressively anticipating yaw.
 // Unwinding the wheel lets the car settle. Countersteer tightens the catch.
 let wheel=sat(target*s-counter*d.factor*min(.25,.005*v),-.55,.55);
 let rotation=b.yaw*s,front=-slip+rotation*b.q.f.wb*.49/max(7,v);
 let align=ease((slip+.058*max(0,rotation)-.04)/.185)*d.factor;
 let trim=.027+.045*b.inp.gas+.061*turn;
 return s*sat(mix(wheel,front+trim,align),-.55,.55)
}
function slideAssist(b,v,grip){
 let d=b.slide;
 if(!b.a.esc||!d.factor)return 0;
 let s=d.side,rotation=b.yaw*s,slip=d.beta*s,turn=b.inp.steer*s;
 let desired=mix(sat(.05+.115*b.inp.gas+.1*turn,0,.24)*d.tail,.28+.055*turn,ease(d.lock));
 let yaw=grip*6.8/max(9,v)*sat(.47+.53*turn+.42*d.lock)+sat((desired-slip)*4.3,-1.2,.88);
 return s*sat((yaw-rotation)*8.5,-5.6,.65)*d.factor*sat(slip*17+rotation*.49)
}
