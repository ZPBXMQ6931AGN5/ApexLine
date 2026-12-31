// Rear axle handbrake, transient tyre recovery and measured body slip.
// The pedal cable takes up over several ticks. Release frees the rear wheels
// before the tyres recover full cornering force.
function slideState(){
 return {lock:0,tail:0,side:0,angle:0,live:false,run:0,peak:0,time:0,best:0,total:0,last:0,show:0,clean:0,caught:0,invalid:false}
}
function beginSlide(b,dt){
 let d=b.slide,i=b.inp,v=b.v;
 d.lock=near(d.lock,i.hand?1:0,(i.hand?14:9)*dt);
 d.show=max(0,d.show-dt);
 let beta=atan2(-b.u,max(2,v)),moving=v>7&&!b.stall&&b.n>0;
 let turn=abs(i.steer)>.17?i.steer:abs(b.steer)>.042?b.steer:b.yaw*.34;
 if(d.lock>.26&&moving&&abs(turn)>.036&&(!d.side||abs(beta)<.06)){
  d.side=sign(turn);d.tail=1;
 }
 if(!moving||b.impact>1.4||b.bump>0||abs(b.h)>1.41)d.tail=0;
 if(d.tail>0){
  let counter=i.steer*d.side<-.25;
  d.tail=max(0,d.tail-dt*(i.hand?.16:counter?1.65:i.brake?2:1.12-.58*i.gas));
  if(beta*d.side<-.08&&!i.hand)d.tail=0;
 }
 if(!d.tail)d.side=0;
 d.beta=beta;
 d.factor=sat(v*.24-.65)*max(ease(d.tail*1.75),d.live&&b.a.esc?ease((abs(beta)-.024)*9):0);
 if(d.live&&!d.side&&d.factor)d.side=sign(beta);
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
 let d=b.slide;
 if(!d.factor)return target;
 // Extra lock is available for a manual catch, even with steering assist off.
 let opposite=b.inp.steer*d.side<-.2;
 if(opposite)target*=1.43;
 if(!b.a.esc)return sat(target*(opposite?1.8:1),-.55,.55);
 // Correct the front slip angle progressively, leaving the player in control.
 let align=sat((d.beta*d.side-.046)/.19),s=d.side;
 let steer=sat(target*s,-.29,.26),angle=abs(d.beta);
 let desired=-(angle-.067)+steer*.27+b.yaw*s*b.q.f.wb*.47/max(7,v);
 return sat(mix(target,s*desired,align*d.factor),-.55,.55)
}
function slideAssist(b,v,grip){
 let d=b.slide;
 if(!b.a.esc||!d.factor)return 0;
 // ESC uses the measured slip and yaw to limit rotation while the rear axle
 // is unloaded. The correction is bounded and supplies no longitudinal thrust.
 let s=d.side,rot=b.yaw*s,slip=d.beta*s,turn=b.inp.steer*s;
 let desired=d.lock>.2?.31:max(0,(.085+.12*b.inp.gas)*d.tail+.09*turn*d.tail-.07*(1-d.tail));
 let yaw=grip*7.45/max(9,v)*(.84+.16*turn)+sat((desired-slip)*4.2,-1.15,.84);
 return s*sat((yaw-rot)*9.6,-5.6,.45)*d.factor*sat(slip*18+rot*.56)
}
