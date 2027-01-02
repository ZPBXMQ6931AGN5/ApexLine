// PHY / DMG / CTL — SI units, road-aligned coordinates, 100 Hz
const emptyInput=()=>({gas:0,brake:0,steer:0,hand:0,nos:0,clutch:0,full:0});
function driver(c,a={...assists},s=0,x=0){
 const q=config(c);return {q,c,a,s,x,branch:0,join:0,metres:0,prevS:s,prevX:x,h:0,prevH:0,slide:slideState(),guide:guidance(),v:0,u:0,yaw:0,ax:0,ay:0,pitch:0,roll:0,steer:0,
 rpm:q.e.idle||0,n:q.mt?0:q.g.eDrive&&a.autoShift?2:1,fromN:0,mode:q.mt?'N':'D',gearT:0,gearHold:0,nitro:q.nos?.duration||0,spray:0,retard:0,downforce:0,fade:1,clSlip:0,clTemp:36,cv:q.t.ratios[0],cl:0,stall:false,stallT:0,boost:0,
 gas:0,brake:0,launch:false,temp:q.ev?30:76,bt:26,et:29,bTemp:35,soc:1,regen:0,torque:0,slip:0,spinSlip:0,
 ...motionState(q,c),
 startWear:{...c.damage},damage:{...c.damage},crush:[...(c.crush||[0,0,0,0])],air:1,breathing:1,alt:0,flash:0,alert:'',alertT:0,impact:0,clean:true,stuck:0,lap:0,cp:1,lastLap:0,fast:Infinity,finished:false,done:Infinity,limp:false,alive:true,record:[],passes:new Set(),overtakes:0,grace:0,bump:0,rot:0,prevRot:0,inp:emptyInput()}
}
function warn(b,str,sec=1.6){b.alert=str;b.alertT=sec}
function harm(b,k,v){if(v<=0)return;let old=b.damage[k]||0;b.damage[k]=sat(old+v,0,100);if(old<50&&b.damage[k]>=50)warn(b,(k=='eng'&&b.q.ev?'电机':dNames[k])+' 损伤过半',3)}
function faults(b){
 const d=b.damage;return [d.eng>68&&(b.q.ev?'电机降功率':'发动机失压'),d.turbo>60&&'涡轮漏气',d.cool>60&&'冷却泄漏',d.box>77&&'变速箱卡挡',d.clutch>63&&'离合打滑',d.brk>68&&'制动衰减',d.tyre>76&&'轮胎穿刺',d.sus>65&&'悬挂跑偏',d.bat>68&&'电池限流',d.ecu>68&&'电控限流',d.body>74&&'车体变形'].filter(Boolean)
}
// Use only the normal component. Low-speed scrapes stay inexpensive.
 // Beyond the crush zone, high closing speeds can total a healthy car.
function crashLoad(vel){
 let v=abs(vel);
 return max(0,v-.9)*1.14+.039*max(0,v-18)**2
}
// Local impact faces in the order used by the shell shader.
function hit(b,vel,side=1,police=false,previous=0,face=side?(b.x<0?2:3):0){
 let amount=(crashLoad(vel)-crashLoad(previous))/b.q.f.safe;
 b.impact=max(b.impact,abs(vel));if(amount<.14)return;b.clean=false;bodyImpulse(b,face,abs(vel)-abs(previous));
 b.crush[face]=min(100,b.crush[face]+amount);b.face=face;
 if(amount>1){b.flash=.42;b.strike=min(1,amount/30);b.hitS=b.s;b.hitX=b.x;b.hitH=b.h;b.hitBranch=b.branch}
 for(let [k,m] of [['body',1],['sus',side?.72:.29],['tyre',.38],['brk',.17],['cool',side?.26:face===1?.18:.88],['eng',side?.19:face===1?.12:.59],['box',.27],...(b.q.ev?[['bat',.42],['ecu',.36]]:b.q.e.turbo?[['turbo',.28]]:[])])harm(b,k,m*amount);
 if(b.damage.body>=99.9){b.alive=false;b.v=b.u=0}
 warn(b,(police?'警车接触':'碰撞')+'  ·  车体损伤 '+(b.damage.body||0).toFixed(1)+'%',1.1)
}
function selectGear(b,key){
 let {q,v,a}=b,{t,g,mt,ev}=q,stop=abs(v)<.48, speed=abs(v)*3.6;
 if(!mt&&['P','R','N','D','S','M'].includes(key)){
  if(q.fixed&&key=='M')return warn(b,'电驱单速无 M 挡');
  if((['P','R','N'].includes(key)||b.mode=='R')&&!stop)return warn(b,'请先停车');
  b.mode=key;b.n=key=='R'?-1:('PN'.includes(key)?0:max(1,b.n));
  if(g.eDrive&&stop){
   if(b.n>0)b.n=key=='D'&&a.autoShift?2:1;
   b.gearT=b.gearHold=b.fromN=0
  }
  if(b.mode=='P')b.v=b.u=0;return
 }
 if(!mt&&b.mode!='M'&&!a.autoShift&&['D','S'].includes(b.mode)&&!q.fixed)b.mode='M';
 if(!mt&&b.mode!='M')return warn(b,q.fixed?'电驱单速':'请先切换至 M 挡');
 let n=key=='N'?0:key=='R'?-1:key=='up'?b.n+1:key=='down'?b.n-1:+key;
 if(!Number.isInteger(n)||n>g.n||n<(mt?-1:1))return warn(b,'可选挡位 · '+(mt?'R / N / ':'')+'1 至 '+g.n+' 挡');
 if(n==b.n)return;
 if((n<0||b.n<0)&&!stop)return warn(b,'倒挡请先停车');
 if(mt&&!a.autoClutch&&!b.inp.clutch){harm(b,'box',1.9);b.impact=3;return warn(b,'打齿！请踩下离合再换挡')}
 if(n>0&&speed>vmax(q,n-1)*(g.eDrive?.99:1.05)){
  if(!mt)return warn(b,'降挡保护 · 转速过高');
  harm(b,'eng',6);harm(b,'clutch',3);warn(b,'强制降挡 · 超转损伤')
 }
 if(b.damage.box>77&&b.n>0&&n>0)return warn(b,'故障 · 卡挡');
 if(mt&&b.n>0&&n>0&&speed>8){
  const mismatch=abs(abs(v)*t.fd*t.ratios[n-1]*60/(q.r*TAU)-b.rpm);
  let work=min(2,mismatch/2150)**2*(a.autoClutch?.48:1);
  b.clTemp+=work*5.6;harm(b,'clutch',work*.17)
 }
 b.fromN=b.n;b.n=n;b.gearT=g.shift;b.gearHold=.6;
 if(mt)b.mode=n==0?'N':n<0?'R':'MT'
}
function resetHandling(b){
 let {total,best,caught}=b.slide;
 b.slide=Object.assign(slideState(),{total,best,caught});
 b.guide=guidance();b.flash=0;b.spinSlip=b.slip=b.squeal=b.gas=b.brake=0
}
function respawn(b,road){
 if(b.pitting||!b.alive)return;
 let x=resetLine(road,b);
 resetHandling(b);settleBody(b);
 Object.assign(b,{bump:0,impact:0,x,u:0,v:0,h:0,prevH:0,prevX:x,prevS:b.s,yaw:0,steer:0,stall:false,stallT:0,n:b.q.mt?0:b.q.g.eDrive&&b.a.autoShift?2:1,gearHold:0,gearT:0,fromN:0,mode:b.q.mt?'N':'D',rpm:b.q.e.idle||0,grace:2,stuck:0,clean:false});
 for(let w of b.wheels)w.omega=0
}
function pedal(i,base){return i.brake?[0,i.full?1:base]:[i.gas?(i.full?1:base):0,0]}
// Full load holds each ratio until the next can sustain the available power.
function electricShiftRPM(q,j,th,sport){
 let {e,t,bat,ecu}=q;
 let kw=min(e.kw,t.power,ecu.max,min(bat.max,t.discharge)*e.eff*ecu.eff);
 let base=kw*9550/max(1,min(e.tor,t.tor)),drop=t.ratios[j+1]/t.ratios[j];
 let full=min(e.red*.963,max(e.red*(sport?[.83,.75,.69][min(j,2)]:[.60,.53,.49][min(j,2)]),base*1.04/drop));
 let cruise=e.red*(sport?.49:.26);
 return mix(cruise,full,sat((th-.26)/.74)**1.55)
}
function motorSelector(b,w,th,sport){
 let {q}=b,{g,t,e}=q,n=b.n,r=w*t.fd*t.ratios[n-1];
 let first=sport||th>.72||b.grade>.065&&th>.22;
 if(abs(b.v)<.48){
  b.n=first?1:2;b.fromN=b.gearHold=b.gearT=0;return
 }
 if(b.gearHold>0&&r<e.red*.98)return;
 if(n<g.n&&r>=electricShiftRPM(q,n-1,th,sport))n++;
 else if(n>1&&(n>2||first)){
  // Speed hysteresis is evaluated in the prospective lower gear, independent
  // of the final drive. An uphill start and kickdown can re-engage first.
  let lower=w*t.fd*t.ratios[n-2],point=electricShiftRPM(q,n-2,th,sport);
  if(lower<point*(sport?.82:th>.72?.78:.65))n--
 }
 if(n!=b.n){b.fromN=b.n;b.n=n;b.gearT=g.shift;b.gearHold=.36}
}
// Game approximation. Height is absolute, geometry stays local for precision.
function atmosphere(b,alt){
 b.alt=sat(alt,-500,10000);
 b.air=exp(-b.alt/9800);
 b.breathing=b.q.ev?1:b.q.e.turbo?min(1,b.air*(1+.22*b.boost)):b.air
}
function spin(b,dt){
 const {q,a,inp:i,damage:d}=b,{e,g,t,ev,mt}=q;
 b.retard=b.spray=0;
 let v=abs(b.v),sp=v*3.6,w=v/q.r*60/TAU, sport=b.mode=='S',type=g.type,th=b.gas,drive=b.n!=0,reverse=b.n<0,slip=0;
 let shifting=b.gearT>0;b.gearT=max(0,b.gearT-dt);b.gearHold-=dt;
 let auto=!mt&&!q.fixed&&a.autoShift&&['D','S'].includes(b.mode);
 if(!mt&&!q.fixed&&!a.autoShift&&['D','S'].includes(b.mode))b.mode='M';
 if(auto&&g.eDrive&&!(d.box>77))motorSelector(b,w,th,sport);
 else if(auto&&!g.eDrive&&type!='CVT'&&b.gearHold<=0&&!(d.box>77)){
  let up=e.red*(sport?.98:.60+.34*th),dn=e.red*(sport?.45:.21+.14*th);
  let n=b.n,r=w*t.fd*t.ratios[n-1];
  if(n<g.n&&r>=up)n++;else if(n>1&&(r<dn||type=='AT'&&!ev&&th>.88&&r<.56*e.red)&&w*t.fd*t.ratios[n-2]<up*.95)n--;
  if(b.n!=n){b.gearT=g.shift;b.n=n;b.gearHold=g.shift+.32}
 }
 let ratio=reverse?(g.eDrive?g.ratios[0]:ev?1:3.31):t.ratios[max(0,b.n-1)];
 if(type=='CVT'&&auto){
  let target=e.red*(sport?.87:.35+.53*th);
  b.cv=near(b.cv,sat(target/max(1,w*t.fd),t.ratios.at(-1),t.ratios[0]),dt*3.4);
  ratio=b.cv;b.n=t.ratios.reduce((n,r,j)=>abs(r-ratio)<abs(t.ratios[n]-ratio)?j:n,0)+1
 }
 let overlap=g.eDrive&&b.gearT>0&&b.fromN>0&&b.n>0;
 let handoff=overlap?sat(1-b.gearT/g.shift):1;
 if(overlap)ratio=mix(t.ratios[b.fromN-1],ratio,handoff*handoff*(3-2*handoff));
 ratio*=t.fd;let coupled=w*ratio,manual=mt&&!a.autoClutch;
 b.launch=type=='DCT'&&a.launch&&i.gas>0&&i.brake>0&&v<1&&drive;
 let engaged=drive&&!(mt&&i.clutch)&&(!b.gearT||overlap)&&!b.stall;
 b.cl=ev?0:engaged?1:0;
 if(manual&&!engaged&&b.stall&&i.clutch)b.stallT=0;
 if(ev)b.rpm=drive?coupled:0;
 else{
  // During a torque cut the synchronizer tracks the requested shaft speed.
  let free=drive&&b.gearT&&!i.clutch?max(e.idle,coupled):b.launch?e.red*.54:e.idle+(e.red-e.idle)*th;
  let launch=type=='AT'?1900:type=='DCT'?2100:1500;
  let rpm=b.stall?0:engaged?max(coupled,manual?0:e.idle+th*launch*(1-sat(coupled/e.red))):free;
  if(manual&&engaged&&coupled<550){b.stallT+=dt;if(th>.16&&b.stallT<3.4)rpm=max(rpm,e.idle+th*1650);else if(b.stallT>.24){b.stall=true;warn(b,'发动机熄火 · 短按重启',4)}}else b.stallT=0;
  if(!manual&&engaged&&coupled<rpm)b.cl=sat(.34+th*.62+coupled/4200);
  b.rpm=shifting&&!b.gearT&&engaged&&coupled>e.idle?coupled:near(b.rpm,rpm,dt*(b.gearT?21500:engaged?17500:9200));
  if(b.rpm>e.red*1.045&&engaged)harm(b,'eng',dt*min(10,25*(b.rpm/e.red-1)));
  // Slip at the input shaft generates heat. A worn lining transmits less
  // than commanded under load, raises engine speed and slips even more.
  let converter=type=='AT'||type=='CVT',wet=type=='DCT'&&!g.dry;
  const facing=sat(((d.clutch||0)-24)/70),hot=sat((b.clTemp-(wet?171:148))/136);
  let loss=engaged?sat((facing*facing*.86+hot*.76)*sat((th-.15)*1.45),0,.84):0;
  b.clSlip=near(b.clSlip,loss,dt*4);
  if(engaged&&b.clSlip>.01)b.rpm+=min(e.red*.99-b.rpm,b.clSlip*(e.red*.34))*dt*15;
  let sliding=b.launch?.5:engaged?th*sat((b.rpm-coupled)/1840):0;
  let friction=sliding*(converter?.14:wet?.63:1),load=friction*(.65+.35*e.tor/225);
  b.clTemp+=dt*(load*39-(b.clTemp-36)*(converter||wet?.08:.036)*(1+v*.024));
  if(engaged&&b.gearT===0&&shifting&&!mt&&v>2){b.clTemp+=converter?.48:wet?1.7:2.7;harm(b,'clutch',converter?.009:wet?.024:.046)}
  if(load>0)harm(b,'clutch',dt*load*(.47+max(0,b.clTemp-127)*.024));
  if(b.clTemp>156&&load>.03)warn(b,'离合器过热 · 请收油',.75)
 }
 const rpm=b.rpm;
 if(e.turbo)b.boost+=((sat((rpm-t.threshold+600)/1300)*th)-b.boost)*min(1,dt/max(.05,t.lag));
 let raw=torque(q,rpm), powerLoss=1-(d.eng||0)*.003-(d.body||0)*.0005;
 if(e.turbo)raw*=.69+.31*b.boost*(d.turbo>60?.23:1);
 powerLoss*=b.breathing;
 if(d.box>60)powerLoss*=.84;
 if(d.eng>68)powerLoss*=.52;
 if(ev){
  th=pow(th,sport?.72:1.2);
  let eff=e.eff*q.ecu.eff;
  let hot=max(b.bt-t.thermal,b.et-91,b.temp-101);
  powerLoss*=sat(b.soc*7,.15,1)*sat(1-hot*.047,.2,1)*(d.bat>68||d.ecu>68?.53:1);
  if(!b.soc)powerLoss=0;
  raw=min(raw,min(t.discharge,q.bat.max)*eff*9550/max(1,rpm));
 }else{
  if(!b.fuel)powerLoss=0;
  powerLoss*=sat((146-b.temp)/22,.26,1);
  powerLoss*=1-b.clSlip;
 }
 b.limp=powerLoss<.69;
 let tr=engaged&&rpm<e.red?raw*th*powerLoss:0;
 if(q.nos&&i.nos&&tr>0&&th>.2&&b.n>0&&b.v>30/3.6&&b.nitro>0&&!i.hand&&b.temp<124&&rpm<e.red*.984){
  b.spray=min(1,b.nitro/dt);b.nitro=max(0,b.nitro-dt*b.spray);
  tr*=1+q.nos.power*b.spray;b.temp+=3.05*dt*b.spray;
  harm(b,'eng',dt*b.spray*(.14+sat((b.temp-102)/20)*.56))
 }
 if(overlap)tr*=1-.67*sin(PI*handoff);
 if(abs(tr)>g.limit){harm(b,'box',dt*5*(abs(tr)/g.limit-1));warn(b,'扭矩超载 · 变速箱磨损',.45)}
 if(!ev)fuelBurn(b,tr,rpm,dt);
  if(b.gearT>0&&type=='AMT')tr=-18;
 if(!ev&&type=='AT'&&coupled<2000)tr*=1+sat(1-coupled/2000)*.55;
 if(!ev&&engaged)tr*=manual?1:max(.58,b.cl);
 let effGear=gearEfficiency(g,b.n);
 if(g.eDrive&&a.tcs&&b.motorGrip>0)tr=min(tr,b.motorGrip*(sport?1.015:.996)*q.r/(ratio*effGear));
 if(a.tcs&&b.spinSlip>(ev&&sport?.21:.14))tr*=sat(1-(b.spinSlip-.13)*1.2,.36,1);
 b.torque=tr;
 let force=tr*ratio*effGear/q.r*(reverse?-1:1);
 if(ev){
  let cut=sat(1-max(b.bt-t.thermal,0)/20,.1,1);
  let regen=drive&&v>.4&&b.soc<.99999?min(q.bat.regen*1000/v, (t.regen*.012*(sport?1.22:1)*(1-th)+b.brake*2.2)*q.mass)*cut:0;
  let kw=tr*rpm/9550/(e.eff*q.ecu.eff);
  b.regen=regen*v/1000*.84*(g.eDrive?effGear:1);b.soc=sat(b.soc+(b.regen-kw)*dt/(3600*q.bat.kwh));
  force-=sign(b.v)*regen;
  let load=(kw+b.regen*.45)/q.bat.max, cool=(d.cool>60?.2:1)*(sport?1.22:1)*sqrt(b.air);
  b.bt+=dt*(load*load*1.9-(b.bt-25)*.028*q.bat.cool*cool);b.et+=dt*(kw*.036-(b.et-26)*.052*q.ecu.cool*cool);
  b.temp+=dt*(kw*.042-(b.temp-27)*(.05+.00065*v)*cool);
  if(b.bt>t.thermal+4)harm(b,'bat',dt*(b.bt-t.thermal)*.28);
  if(b.et>97)harm(b,'ecu',dt*(b.et-92)*.33);
  if(b.temp>104)harm(b,'eng',dt*.6)
 }else{
  let over=max(0,raw/e.tor-1);
  let tuneStress=max(0,raw/max(1,torque(q,rpm,true))-1.04);let heat=(.34+th*(1.18+rpm/e.red*1.58)+(over*5.5+tuneStress*8+max(0,tuneStress-.13)*22)*th+(e.turbo?max(0,2000-t.threshold)*.001*b.boost:0));
  b.temp+=dt*(heat-(b.temp-64)*(.052+v*.00065)*e.cool*sqrt(b.air)*(1-.0032*(d.cool||0))*(d.cool>60?.21:1));
  if(b.temp>118){harm(b,'eng',dt*(b.temp-118)*.145/e.rel);if(e.turbo)harm(b,'turbo',dt*.49)}
  // Pumping and friction torque reflected through the selected ratio.
  // An unlocked converter at low speed transmits much less overrun torque.
  if(engaged&&coupled>e.idle&&th<.16){
   let lock=type=='AT'?mix(.22,.89,ease((coupled-1250)/1370)):type=='CVT'?.74:1;
   let drag=e.disp*(9+rpm*.0031+16*(rpm/e.red)**2)*lock*ease((coupled-e.idle)/580)*(1-th/.16);
   let f=min(q.mass*2.85,drag*ratio*effGear/q.r)*(1-.006*(d.clutch||0));
   b.retard=f*v*.001;force-=sign(b.v)*f;b.torque-=drag
  }
 }
 return force
}
const straight={width:8,mu:1,wet:0,rough:0,sample:()=>({k:0,grade:0})};
function step(b,road=straight,dt=DT){
 let {q,a,inp:i,damage:d}=b,{t,f}=q;
 let m=b.runningMass=q.mass+b.fuel*.745;
 b.prevS=b.s;b.prevX=b.x;b.prevH=b.h;b.prevRot=b.rot;
 b.alertT-=dt;b.impact=max(0,b.impact-26*dt);b.grace-=dt;
 let p=road.sample(b.s,b.branch),v=abs(b.v),off=max(0,abs(b.x)-(p.w||road.width)-(b.x>0?p.R||0:p.L||0)+.85),skin=roadSkin[p.skin||0],rough=(off>0?(road.mod&&off<road.mod.shoulder+.84?.28:1):road.rough+skin[3]),
    limit=.56/(1+v*v*.0052);
 atmosphere(b,(road.altitude||0)+(p.y||0));
 localAir(b,p,road);b.flash=max(0,b.flash-dt);
 let drift=beginSlide(b,dt),safe=speedAid(b,road,p,dt);
 let brake=max(i.brake,b.guide.braking),gas=i.gas*sat((safe-b.v+.25)/1.3);
 b.gas=brake||!gas?0:gas===1?1:near(b.gas,gas,dt*11);
 b.brake=!brake?0:brake===1?1:near(b.brake,brake,dt*11);
 let target=slideSteer(b,steerAid(b,road,p,limit*15/t.steer,dt),v);
 b.steer=near(b.steer,target,dt*(.83+abs(target)*2.9+drift.factor*(a.esc?.57:.94+sat(-i.steer*drift.side)*1.3))*(b.sens||1));
 // Toe error follows the damaged side. Never feed the error back into
 // the steering rack, which used to accumulate lock at low sensitivity.
 let bias=(b.crush[3]-b.crush[2])*.000105*sat((d.sus||0)/34);
 if(d.sus>65)bias+=.004*(sign(bias)||1);
 b.grade=p.grade;
 b.downforce=.612*b.air*q.wing*v*v*(1-.006*b.crush[1]);
 let weight=m*9.81,cg=.46+(t.ride-120)*.001,front=sat(.51+(q.front-.5)*.09,.40,.61),
  wetGrip=(b.climate?.rain??road.wet)>.12,
  grip=q.mu*road.mu*skin[2]*(t.rubber==1?(wetGrip?.83:1.09):t.rubber==2?(wetGrip?1.23:.92):1)*(off>.85?(road.mod&&off<road.mod.shoulder+.85?.81:.57):1),
  raceBrakes=q.brake>1,hotBrake=ease((b.bTemp-(raceBrakes?435:302))/(raceBrakes?310:260)),
  fade=(1-.66*hotBrake)*(1-.003*(d.brk||0)-.39*ease(((d.brk||0)-54)/46)),
  stop=b.brake*weight*1.22*q.brake*fade,frictionPower=0;
 b.fade=fade;grip*=1-.00046*(d.tyre||0)-.09*ease(((d.tyre||0)-43)/41);
 let support=suspension(b,p,rough,m,weight,front,dt);
 for(let j=0;j<4;j++)tyreCapacity(b,p,j,grip,weight,dt);
 // Motor current can be metered before a short reduction overwhelms the
 // driven axle. Traction limits still come from tyre grip and weight transfer.
 if(q.g.eDrive){
  let capacity=min(q.front>0?front/q.front:Infinity,q.front<1?(1-front)/(1-q.front):Infinity);
  b.motorGrip=capacity*weight*grip
 }
 let force=spin(b,dt),dx=0,dy=0,moment=0,slip=0,spinSlip=0;
 axleDrive(b,force);
 let steered=sat(b.steer+bias,-.6,.6),wheelSpin=0;
 for(let j=0;j<4;j++){
  let fore=j<2,side=j%2?1:-1,w=b.wheels[j],z=(fore?.49:-.51)*f.wb,x=side*.78,
    gripLimit=max(.01,w.limit);
  let delta=(fore?steered/(1-.78*side*steered/f.wb):0)-side*t.toe*PI/180;
  w.steer=delta;
  let co=cos(delta),si=sin(delta),vz=b.v-b.yaw*x,vx=b.u+b.yaw*z,long=vz*co+vx*si,lat=vx*co-vz*si;
  let share=fore?q.front:1-q.front;
  let drive=w.drive*(fore?1:1-drift.lock),braking=stop*(fore?t.balance/100:1-t.balance/100)*.5;
  if(a.abs&&braking)braking=min(braking,gripLimit*.95);
  frictionPower+=min(gripLimit,braking)*abs(long);
  if(!fore)braking+=weight*.38*drift.lock;
  let spinTarget=drive-sat(long*m*.25/dt+drive,-braking,braking),norm=max(3,abs(long));
  let linear=sin(sat(spinTarget/gripLimit,-1.46,1.46));
  let error=spinTarget-gripLimit*sat(spinTarget/gripLimit,-1,1)+w.free*sat(1-w.load/(weight*.21));
  w.omega=long/q.r+mix(w.omega-long/q.r,(linear*.105*norm+error*.002)/q.r,min(1,dt*42));
  if(braking>gripLimit*1.15&&abs(long)>.1&&!a.abs||!fore&&drift.lock>.68)w.omega=0;
  w.slip=(w.omega*q.r-long)/norm;w.angle=atan2(lat,norm);w.rot+=dt*w.omega;
  // Handbrake lock is not driven-wheel spin. Keep it in the tyre telemetry only.
  if(share>0&&(fore||!drift.lock))spinSlip=max(spinSlip,w.slip*(b.n<0?-1:1));
  slip=max(slip,abs(w.slip));wheelSpin=max(wheelSpin,abs(w.angle));
  let fx=sat(spinTarget,-gripLimit,gripLimit)*(1-sat((abs(w.slip)-.16)*.27,0,.23)),
    fy=-w.angle*gripLimit*10.4*f.rig*sat(norm/4,.2,1)+side*w.camber*.005*gripLimit*sat(v/4);
  // Relaxation length in metres, saturated combined slip, no forces in flight.
  let relax=1-exp(-dt*max(6,norm)/(.18+.055*sat(w.load/weight*3)));
  fy=w.latForce=mix(w.latForce,fy,relax);
  fy=sat(fy,-abs(lat)*m*.167/dt,abs(lat)*m*.167/dt);
  let ellipse=max(1,hypot(fx,fy)/gripLimit);fx/=ellipse;fy/=ellipse;
  if(w.load<1){fx=fy=w.latForce=0}
  if(!fore&&(drift.lock||drift.factor))fy*=1-mix((a.esc?.31:.14)*drift.factor*drift.tail,.91,ease(drift.lock));
  let L=fx*co-fy*si,B=fy*co+fx*si;dx+=L;dy+=B;moment+=B*z-L*x
 }
 // Rotor temperature from the friction brakes' work. Airflow cools the rotors
 // on the straights. Recuperation and engine braking do not heat the discs.
 let heat=frictionPower/(raceBrakes?19200:13600);
 b.bTemp+=dt*(heat-(b.bTemp-30)*(.006+v*.00029*sqrt(b.air))*(raceBrakes?1.45:1));
 if(heat>0)harm(b,'brk',dt*heat*(.0026+.026*hotBrake));
 if(v>4)harm(b,'tyre',dt*v*(.00018+.00020*sat(abs(b.ay)/9)+.00047*sat(wheelSpin*6))*(t.rubber==1?1.24:1));
 b.slip=slip;b.spinSlip=spinSlip;b.squeal=max(slip,wheelSpin*1.45);
 if(b.squeal>.3&&v>4)harm(b,'tyre',dt*min(.52,b.squeal*.14));
 if(off>(road.mod?.shoulder??0)&&v>6){
  b.clean=false;harm(b,'sus',dt*((off>.75?.52:.13)+max(0,110-t.ride)*.022));harm(b,'tyre',dt*.12)
 }
 if(rough>.22&&off<=0&&v>17)harm(b,'sus',dt*.03);
 let resistance=(.0115+(t.width-215)*.00004+rough*.016+(d.tyre>76?.051:0)+min(5,b.film)*.0011)*min(weight,support)+.612*b.air*q.cd*v*v*(1-.32*b.draft)*(1+.003*(d.body||0)+.002*b.crush[0]);
 dy+=.612*b.air*b.wind*(abs(b.wind)+.38*v)*1.94;
 dx-=sat(b.v*m/dt,-resistance,resistance)+(b.airborne?0:p.grade*weight*cos(b.h));
 let camber=p.bank||0;
 if(!b.airborne){dx+=weight*camber*sin(b.h);dy+=weight*(camber*cos(b.h)+p.grade*sin(b.h))}
 b.surface=p.skin||0;
 b.ax=mix(b.ax,dx/m,.16);b.ay=mix(b.ay,dy/m,.16);
 b.yaw+=dt*(moment/(m*f.wb*f.wb*.218)+(b.airborne?0:-b.yaw*(a.esc?1.25-drift.factor*.55:.2+drift.factor*.5)+slideAssist(b,v,grip)));
 if(a.esc&&!b.airborne){let cap=12/max(4,v)+drift.factor*.83;b.yaw=near(b.yaw,sat(b.yaw,-cap,cap),dt*2.2)}
 b.yaw=sat(b.yaw,-2.4,2.4);
 let oldV=b.v;
 b.v+=dt*(dx/m+b.yaw*b.u);b.u+=dt*(dy/m-b.yaw*oldV-(a.esc?1.05-.91*drift.factor:.13)*b.u);
 b.v=sat(b.v,-29,125);b.u=sat(b.u,-32,32);
 if((b.brake||i.hand)&&oldV*b.v<=0||abs(b.v)<.08&&(b.brake||i.hand))b.v=0;
 if(b.mode=='P')b.v=b.u=b.yaw=0;
 if(v<.18&&abs(b.u)<.1&&abs(force)<1&&abs(p.grade)<.015)b.u=b.v=b.yaw=0;
 b.rot+=b.v*dt/q.r;
 let ds=dt*(b.v*cos(b.h)-b.u*sin(b.h))/max(.55,1-b.x*p.k);
 b.s+=ds/(p.m||1);b.metres+=hypot(b.u,b.v)*dt;b.x+=dt*(b.v*sin(b.h)+b.u*cos(b.h));b.h=ang(b.h+b.yaw*dt-p.k*ds);
 if(b.dir)b.branch=0;
 if(road!==straight){
  if(!b.dir)road.crossing(b);
  let surface=road.sample(b.s,b.branch),edgeX=surface.w+(surface.margin??verge)+(b.x>0?surface.R:surface.L);
  let bound=max(0,edgeX-1.05*abs(cos(b.h))-2.26*abs(sin(b.h))-.13);
  if(abs(b.x)>bound){
   let edge=sign(b.x),speed=abs(b.u*cos(b.h)+b.v*sin(b.h));
   if(speed>1.1&&b.bump<=0){hit(b,speed,1,false,0,edge*cos(b.h)<0?2:3);b.bump=.33}
   b.x=edge*bound;b.v*=sat(1-speed*.021-.012,.35,.999);b.u=-edge*min(2,speed*.27);
   b.h=cos(b.h)>=0?-edge*.038:edge*(PI-.05);b.yaw=-edge*.085
  }
  b.bump-=dt
 }
 b.alive=!(d.eng>=99.9||d.body>=99.9||d.box>=99.9||(q.ev?(d.bat>=99.9||d.ecu>=99.9||!b.soc&&v<.4):!b.fuel&&v<.4));
 if(!b.alive)b.v=b.u=b.yaw=0;
 logSlide(b,dt)
}
// Full-load upshift at the wheel-force crossover, with a small limiter margin.
function shiftAt(q,j){
 const {t,e}=q,drop=t.ratios[j+1]/t.ratios[j];
 if(q.g.eDrive)return vmax(q,j,electricShiftRPM(q,j,1,false));
 let hi=e.red*.985;
 if(drop>0&&drop<1)for(let n=e.red*.74;n<hi;n+=25){
  if(torque(q,n*drop)*drop>=torque(q,n)&&torque(q,n*drop)>0)return vmax(q,j,n)
 }
 return vmax(q,j,hi)
}
const estCache=new Map;
function estimate(c){
 if(needed(c))return null;
 let k=JSON.stringify([c.gear,c.frame,c.t,c.drive,c.damage]);if(estCache.has(k))return estCache.get(k);
 let b=driver(c),q=b.q,g=q.g,{kw,nm,r}=peak(q),time=0,top=0,target=0;
 let changes=[],up=q.mt?q.t.ratios.map((_,j)=>shiftAt(q,j)):null;
 // Stage first gear before starting the clock, just like the starting grid.
 if(q.mt){selectGear(b,'1');while(b.gearT)step(b)}
 b.inp.gas=1;
 for(let i=0;i<3200&&!time&&b.alive;i++){
  let v=b.v*3.6;
  if(q.mt&&b.n<g.n&&b.n>0&&!b.gearT&&v>=up[b.n-1]&&vmax(q,b.n-1)*.997<100&&!(b.damage.box>77)){
   changes.push(round(v));selectGear(b,'up')
  }
  step(b);if(b.v>=100/3.6)time=(i+(100-v)/(b.v*3.6-v))*DT
 }
 for(let j=0;j<g.n;j++){
  let ratio=q.t.fd*q.t.ratios[j];
  for(let v=5;v<=vmax(q,j)/3.6;v+=.25){
   let n=v/q.r*ratio*60/TAU,force=torque(q,n)*ratio*gearEfficiency(g,j+1)/q.r;
   if(force>q.mass*9.81*(.0115+(q.t.width-215)*.00004)+.612*q.cd*v*v)top=max(top,v*3.6)
  }
 }
 let res={kw,nm,r,time,changes,top:round(top),ratio:round(kw*1000/q.mass),mass:q.mass};
 if(estCache.size>250)estCache.clear();estCache.set(k,res);return res
}
