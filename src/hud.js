// UI-04 / 05. Drawn separately so resolution scaling preserves text.
let fps=0,hudScale=1;
function hudText(str,x,y,size=16,col='#fff',align='left',style='bold',maxWidth=2000){
 ctx.font=style+' '+size+"px Arial, 'Microsoft YaHei', sans-serif";ctx.fillStyle=col;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(tr(str),x,y,maxWidth)
}
const accent='#ff6c30',dim='#acbed0',mint='#6bf0d8',orange='#ffab5d',ink='rgba(7,15,26,.83)';
function rect(x,y,w,h,c=ink){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function dotAt(x,y,r,col){ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}
function arc(x,y,r,a,b,l,col){ctx.strokeStyle=col;ctx.lineWidth=l;ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.stroke()}
function aidStrip(b,y){
 let g=b.guide,active=['abs','tcs','esc'].filter(k=>b.a[k]).map(k=>k.toUpperCase());
 if(b.a.brake)active.push(L('制动','BRAKE'));
 let status='',color=dim;
 if(b.a.steer){
  if(g.state=='lane'){status=L('车道 ','Lane ')+g.number+'/'+g.count;color=mint}
  else if(g.state=='center'){status=L('中心保持','Centre');color=mint}
  else if(g.state=='inertia'){status=L('惯性保持','Inertia');color=mint}
  else if(g.state=='ramp'){status=L('匝道','Ramp');color=mint}
  else if(g.state=='manual')status=L('手动转向','Manual');
  else if(g.state=='slide')status=L('车道暂停','Suspended');
  else if(g.state=='opposite'){status=L('对向车道','Oncoming');color=orange}
  else status=L('车道待命','Standby')
 }
 if(g.braking>.025){status=g.follow?L('跟车减速','Following'):L('弯前减速','Braking');color=orange}
 hudText(active.join('  ')||(!status?'辅助关闭':''),12,y,12,dim,'left','bold',136);
 hudText(status,240,y,12,color,'right','bold',89)
}
function miniMap(r,x,y,size){
 if(opts.map==2)return;
 let road=r.road,pts=road.line,a=road.sample(r.me.s,r.me.branch),rot=opts.map==1?-a.h-r.me.h:0;
 if(!road.bounds){
  let X=pts.map(v=>v.x),Z=pts.map(v=>v.z);
  road.bounds={w:max(...X)-min(...X),h:max(...Z)-min(...Z),x:(max(...X)+min(...X))/2,z:(max(...Z)+min(...Z))/2}
 }
 let box=road.bounds,k=size*.74/max(box.w,box.h)*opts.zoom;
 if(opts.map==1)k=size/490*opts.zoom;
 let center=opts.map==1||opts.zoom>1.2?a:box;
 function at(p){let X=p.x-center.x,Z=p.z-center.z;return [(X*cos(rot)+Z*sin(rot))*k,(X*sin(rot)-Z*cos(rot))*k]}
 ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.arc(0,0,size*.5,0,TAU);ctx.clip();rect(-size/2,-size/2,size,size,'rgba(7,15,26,.61)');
 ctx.beginPath();ctx.lineJoin='round';
 if(opts.map==1){let rad=305/opts.zoom;for(let d=-rad;d<=rad;d+=6)if(!road.point||r.me.s+d>=-78&&r.me.s+d<=road.len+52)ctx.lineTo(...at(road.sample(r.me.s+d)))}
 else{for(let p of pts)ctx.lineTo(...at(p));if(road.laps>1)ctx.closePath()}
 ctx.lineWidth=7;ctx.strokeStyle='#132235';ctx.stroke();ctx.lineWidth=3.7;ctx.strokeStyle='#e9f3ff';ctx.stroke();
 for(let f of road.forks){
  ctx.beginPath();for(let p of f.line)ctx.lineTo(...at(p));ctx.lineWidth=opts.map==1?3:2;ctx.strokeStyle=f.short?mint:orange;ctx.stroke()
 }
 if(road.root){
  for(let bend of road.turns)if(bend.pin){let [x,y]=at(road.sample(bend.apex));dotAt(x,y,3.1,orange)}
 }
 for(let j=1;j<=road.nCP;j++){
  let [x,y]=at(road.sample(road.checkpoint(j))),active=(r.me.cp-1)%road.nCP==j-1;
  if(j==road.nCP){rect(x-4,y-4,8,8,'#fff');rect(x,y,4,4,'#222');rect(x-4,y-4,4,4,'#222')}
  else dotAt(x,y,active?4:2,active?accent:'#93a8b8')
 }
 for(let z of r.blocks)if(!z.broken){
  let [x,y]=at(road.sample(z.s));rect(x-5,y-2,10,4,'#ff5741')
 }
 for(let b of r.all.slice(1)){
  if(b.removed||b.wait||b.dir&&abs(roadGap(r.me.s,b.s,road.point?0:road.len))>(opts.map===1?370:480))continue;
  let p=road.pos(b.s,b.x,0,b.branch),[x,y]=at({x:p[0],z:p[2]});
  if(!b.alive){dotAt(x,y,6,'#ffac27');hudText('!',x,y+1,11,'#121822','center')}
  else if(b.kind=='cop'){rect(x-4,y-4,8,8,opts.color?'#ffe45c':sin(showTime*17)>0?'#2486ff':'#ff3543')}
  else if(b.dir){
   let size=opts.map===1?3.35:2.25;
   dotAt(x,y,size+1,'#142237');
   dotAt(x,y,size,b.dir<0?'#ffb14f':'#dbe6ff')
  }else dotAt(x,y,3.7,opts.color?'#ffd11e':'#6ee6f1')
 }
 if(opts.ghost&&r.trial?.pb){
  let ghost=replayAt(r,r.time+r.penalty);
  if(ghost){
   let [gx,gy]=at({x:ghost.pos[0],z:ghost.pos[2]});
   arc(gx,gy,4.8,0,TAU,2,'#4aeaf0')
  }
 }
 let actual=road.pos(r.me.s,r.me.x,0,r.me.branch),[u,v]=at({x:actual[0],z:actual[2]});ctx.translate(u,v);ctx.rotate(a.h+r.me.h+rot);ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,7);ctx.lineTo(0,4);ctx.lineTo(-7,7);ctx.closePath();ctx.fillStyle=accent;ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.65;ctx.stroke();ctx.restore();arc(x,y,size*.5,0,TAU,1.4,'#ffffff65');
 if(r.id&&!isTouch()&&hAvailable()){
  let i=r.me.branch,[code,,routes]=gazetteer[r.id],area=districtAt(r.id,wrap(max(0,r.me.s),road.len));
  let name=i?L(...routes[i-1]):L(area[1],area[2]),top=y+size*.5+6;
  rect(x-size*.5,top,size,26,'#0b1320cf');
  rect(x-size*.5+2,top+2,50,22,i?'#ffcb27':r.id==1||r.id==4?'#007657':'#095ca8');
  hudText(i?L('出口','Exit')+' '+pad(i):code,x-size*.5+27,top+13,13,i?'#172130':'#fff','center','bold',45);
  hudText(name,x+26,top+13,14,'#fff','center','bold',size-62)
 }
 function hAvailable(){return y+size*.5+42<H/hudScale-246}
}
function gauge(b,x,y,small){
 ctx.save();ctx.translate(x,y);if(small)ctx.scale(.73,.73);
 let ratio=sat(b.rpm/b.q.e.red),start=PI*.78,span=PI*1.44;
 dotAt(0,0,111,'rgba(7,14,23,.83)');arc(0,0,101,start,start+span,10,'#ffffff24');
 arc(0,0,101,start+span*.875,start+span,10,'#ab3932');arc(0,0,101,start,start+span*ratio,10,ratio>.9?'#ff4737':accent);
 for(let i=0;i<=40;i++){
  let n=start+span*i/40;arc(0,0,i%5?89:87,n,n+.013,i%5?4:10,'#d7e2ef')
 }
 let gear=b.q.mt?b.n==0?'N':b.n<0?'R':b.n:b.mode+(b.n>0&&!b.q.fixed?' '+b.n:'');
 hudText(String(gear),0,-54,25,orange,'center','italic 900');
 hudText(spd(abs(b.v)*3.6),-4,-2,65,'white','center','italic 900');hudText(sUnit().toUpperCase(),0,37,14,dim,'center');
 hudText(round(b.rpm)+' RPM',0,65,15,'#dce9f5','center');hudText(b.q.ev?round(b.soc*100)+' % SOC':b.q.g.name,0,87,12,mint,'center');
 if((b.q.mt?b.n>0&&b.n<b.q.g.n&&b.v*3.6>=shiftAt(b.q,b.n-1)*.962:ratio>.88)&&sin(showTime*23)>0)rect(-31,-86,62,4,'#ff4218');
 ctx.restore()
}
function weather(r,w,h){
 let id=terrainId(r.id),t=r.time;
 if(((r.rain??r.road.wet)>.03||id==9||id==4)&&r.road.sample(r.me.s,r.me.branch).zone!="T"){
  let snow=id==8,dust=id==4||id==9;
  ctx.strokeStyle=snow?'#f9ffffd4':dust?'#ffb0638a':'#cceaff6e';ctx.lineWidth=snow?2.5:1.15;ctx.beginPath();
  for(let j=0;j<(80+quality*60)*(dust?1:sat((r.rain??r.road.wet)*1.5,.1,1));j++){
   let x=wrap(j*469.92+t*(snow?-32:dust?150:-169),w),y=wrap(j*j*173.913+t*(snow?91:dust?19:820),h);
   ctx.moveTo(x,y);ctx.lineTo(x+(dust?4:-2),y+(snow?2:dust?.4:13))
  }
  ctx.stroke()
 }
 if(quality>=2&&r.me.v>34){
  ctx.strokeStyle='#eef6ff30';ctx.lineWidth=1;ctx.beginPath();
  for(let j=0;j<29;j++){let u=j*7.013,d=wrap(t*1.7+j*.105,.3)+.41,x=cos(u)*w,y=sin(u)*h;ctx.moveTo(w/2+x*d,h/2+y*d);ctx.lineTo(w/2+x*(d+.038),h/2+y*(d+.038))}ctx.stroke()
 }
}
function windshield(r,w,h){
 let road=r.road,id=terrainId(r.id),b=r.me;
 if(!(r.rain??road.wet)&&id!=4&&id!=9||road.sample(b.s,b.branch).zone=='T')return;
 ctx.save();ctx.translate(w*.5,0);ctx.scale(h/760,h/760);
 ctx.beginPath();ctx.moveTo(-326,135);ctx.lineTo(722,135);ctx.lineTo(449,432);ctx.lineTo(-156,432);ctx.closePath();ctx.clip();
 let rain=(r.rain??road.wet)&&id!=8,snow=id==8,t=r.time;
 ctx.strokeStyle=rain?'#e1eeff59':snow?'#f2fcffb8':'#ffbd685f';ctx.lineWidth=snow?2.4:1.1;ctx.beginPath();
 for(let i=0;i<68+quality*32;i++){
  let x=wrap(i*301.1+t*(rain?-95:snow?-30:140),1050)-326,y=135+wrap(i*i*139.27+t*(rain?768:snow?86:26),300);
  ctx.moveTo(x,y);ctx.lineTo(x+(rain?-2:snow?-.9:3.4),y+(rain?9:snow?2:.41))
 }
 ctx.stroke();
 if(rain&&quality){
  let f=wrap(t,1.91),ang=.056+(1-cos(min(f/1.33,1)*TAU))*.729;
  for(let j=0;j<100;j++){
   let x=wrap(j*237.99,964)-289,y=136+wrap(j*j*73.3+t*7,301);
   let u=atan2(463-y,x+152);
   if(x> -152&&hypot(x+152,y-463)<372&&(u<ang||f>.64&&f<1.33&&u<1.5))continue;
   let rad=.68+wrap(j*3.311,1.35);
   dotAt(x,y,rad,'#15273d4f');dotAt(x-.45,y+.46,rad*.57,'#f1faff69')
  }
  if(f<1.33)for(let dx of [-152,192]){
   let p=(l,d)=>[dx+l*cos(ang)-d*sin(ang),463-l*sin(ang)-d*cos(ang)];
   ctx.strokeStyle='#171d24';ctx.lineCap='round';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(dx,463);ctx.lineTo(...p(97,-10));ctx.lineTo(...p(206,0));ctx.stroke();
   ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(...p(65,0));ctx.lineTo(...p(355,0));ctx.stroke();
   ctx.strokeStyle='#747985';ctx.lineWidth=1.1;ctx.stroke()
  }
 }
 ctx.restore()
}
function cluster(r,w,h){
 const b=r.me,ratio=sat(b.rpm/b.q.e.red),s=h/760;
 ctx.save();ctx.translate(w*.5,h*.759);ctx.scale(s,s);
 rect(-108,-39,216,75,'#080f18f2');
 for(let j=0;j<21;j++){
  let on=ratio>j/21,c=j>16?'#ff4b25':j>12?'#ffbc50':mint;
  rect(-100+j*9.6,-33,7.4,6,on?c:'#2c3d4d')
 }
 let gear=b.q.mt?b.n==0?'N':b.n<0?'R':b.n:b.mode+(b.n>0&&!b.q.fixed?b.n:'');
 hudText(String(gear),-70,-1,26,orange,'center','italic 900',46);
 hudText(spd(abs(b.v)*3.6),0,-1,39,'#fff','center','italic 900');
 hudText(sUnit().toUpperCase(),0,23,10,dim,'center');
 hudText(round(b.rpm),72,-6,15,'#edf6fd','center');hudText('RPM',72,9,10,dim,'center');
 hudText(b.q.ev?round(b.soc*100)+'%':b.q.g.name,-70,22,11,mint,'center','bold',59);
 if(ratio>.92&&sin(showTime*22)>0)rect(-97,30,195,3,'#ff4b25');
 ctx.restore()
}
function stintHUD(r,w,h,y,small){
 let b=r.me;
 if(r.drag){
  if(r.countdown>-.72){
   let green=r.countdown<=0,n=green?3:3-ceil(r.countdown/.5),cx=w/2;
   rect(cx-89,h*.309-25,178,52,'#0b111bde');
   for(let j=0;j<4;j++){
    let on=green?j==3:j<3&&j<=n;
    dotAt(cx-60+j*40,h*.309,14,on?j==3?'#4afdc9':'#ffb735':'#3d4852')
   }
  }
  if(r.countdown<=0){
   let diff=b.s-r.field[1].s;
   let top=opts.camera==2&&quality>0&&W>630?h*.137+33:109;
   rect(w/2-115,top,230,28);
   hudText((diff>=0?'+':'−')+shortDist(abs(diff))+'  /  '+L('剩余 ','Left ')+shortDist(max(0,r.road.finish-b.s)),w/2,top+14,15,diff>=0?mint:orange,'center')
  }
 }
 if(r.road.stint){
  let a=b.pitting?L('进站整备  ','Pit stop  ')+b.pitting.toFixed(1)+' s':r.pitCall?L('下次过线进站  ·  10 s','Pit at lap line  ·  10 s'):b.lap+1<r.road.laps?(usingPad()?padKey('pit'):small?'PIT':keyText('pit'))+'  '+L('预约进站','Request pit stop'):'';
  if(a){
   let size=small?176:237;
   rect(27,small?131:154,size,29,'#081525cb');hudText(a,27+size/2,small?145:168,14,b.pitting||r.pitCall?orange:mint,'center','bold',size-6)
  }
 }
 if(b.q.nos){
  let nx=small?27:36,ny=y-35;
  rect(nx,ny,253,31);let c=b.spray?'#3ae2ff':b.temp>=124?orange:mint;
  hudText('N₂O  '+(usingPad()?padKey('nos'):small?'':keyText('nos')),nx+11,ny+14,14,c,'left','bold',64);
  rect(nx+74,ny+11,105,7,'#48586b');rect(nx+74,ny+11,105*b.nitro/b.q.nos.duration,7,c);
  hudText(b.nitro.toFixed(1)+' s',nx+236,ny+15,15,c,'right')
 }
 if(b.spray){
  for(let side of [-1,1])for(let i=0;i<12;i++){
   let x=side>0?w-i*4:4*i;
   rect(x,0,4,h,'rgba(49,183,255,'+((12-i)*.017)+')')
  }
 }
}
function hudDraw(r){
 const b=r.me,road=r.road,q=b.q,small=isTouch(),training=r.mode=='school';
 ctx.clearRect(0,0,W,H);ctx.save();let scale=sat(min(W/1320,H/760),small?.57:.68,1.87)*opts.ui;
 scale=min(scale,W/780,H/476);hudScale=scale;ctx.scale(scale,scale);let w=W/scale,h=H/scale;
 const cabin=opts.camera==2,mirror=cabin&&quality>0&&W>630;
 if(cabin)windshield(r,w,h);else weather(r,w,h);
 if(mirror){
  let [a,c,d,e]=mirrorBox(w,h);
  ctx.strokeStyle='#0a1016';ctx.lineWidth=6;ctx.strokeRect(a-2,c-2,d+4,e+4);
  ctx.strokeStyle='#6c7b86';ctx.lineWidth=1.4;ctx.strokeRect(a,c,d,e)
 }
 if(r.me.sprayMist>.04){let spray=ctx.createLinearGradient?.(0,h*.31,0,h*.77);if(spray){spray.addColorStop(0,'#b4cfdf00');spray.addColorStop(1,'rgba(201,221,233,'+r.me.sprayMist*.38+')');ctx.fillStyle=spray;ctx.fillRect(0,h*.31,w,h*.46)}}
 let x=27,y=26,pad=small?146:184,dmg=max(0,...Object.values(b.damage)),warnHeat=q.ev?b.bt>=q.t.thermal||b.et>87:b.temp>108;
 if(small)pad=150;
 rect(x,y,small?176:237,small?100:122);rect(x,y,4,small?100:122,accent);
 hudText(r.practice?training?'训练':road.root?L('跑山','RUN'):'练习':r.pos,x+16,y+31,r.practice?(english()&&!training?20:24):37,'white','left','italic 900');
 if(!r.practice)hudText('/ '+r.field.length,x+46,y+35,18,dim);
 if(!training)hudText(road.laps==1?round(sat((b.s-road.start)/(road.finish-road.start))*100)+'%':'圈 '+min(road.laps,b.lap+1)+' / '+road.laps,x+(small?99:137),y+30,18,'#fff');
 hudText(r.flying&&b.launchAt==null?L('出场圈','OUT LAP'):clock(eventTime(r)+r.penalty),x+16,y+69,small?22:28,'#fff','left','italic 800');
 if(!small&&r.trial)hudText(r.trial.best?L('个人最佳  ','Best   ')+clock(r.trial.best):L('首次完赛  +250 P','First finish   +250 P'),x+16,y+103,14,dim);
 else if(!small&&!training)hudText('差值  '+(r.delta==null?'—':(r.delta>0?'+':'')+r.delta.toFixed(3))+'   ·   CP '+min(b.cp,road.nCP*road.laps)+'/'+road.nCP*road.laps,x+16,y+103,14,r.delta<0?mint:dim);
 let heatY=y+(small?106:130)+(road.stint?34:0);
 if(r.trial){
  let t=r.trial,u=small?176:237;
  let text=medalName(t.goal)+'  '+clock(t.goals[t.goal]).slice(0,5),diff=t.delta;
  let mark=diff===null?'':(diff>0?'+':'')+diff.toFixed(2)+'s';
  rect(x,heatY,u,31);
  hudText(text,x+10,heatY+16,small?13:15,['','#e9ae82','#d2e0f3','#ffcd66'][t.goal],'left','bold',u*.54);
  hudText(mark||L('目标','Target'),x+u-11,heatY+16,small?13:15,diff===null?dim:diff<=0?mint:orange,'right','bold',u*.41);
  heatY+=35
 }
 if(r.police.length){
  rect(x,heatY,188,41);hudText('通缉',x+11,heatY+21,14,'white');for(let j=0;j<5;j++)rect(x+55+24*j,heatY+15,18,11,j<ceil(r.heat)?'#ff5538':'#394960');
  if(r.busted>0)rect(x,heatY+39,188*r.busted/(4.6-r.diff*.43),5,'#f93032')
 }
 let mapTop=max(60,H*.018+51,small&&W<=480?94:0);
 if(small&&H<400)pad=min(pad,112);
 let mapX=w-pad*.5-29,mapY=mapTop/scale+pad*.5;
 mapZone=null;
 if(!training||!small||H>=500&&W>=950){
  miniMap(r,mapX,mapY,pad);
  mapZone={x:mapX*scale,y:mapY*scale,radius:pad*scale*.5+7}
  if(small&&opts.map==2){
   dotAt(mapX,mapY,23,'#0a1527a8');
   hudText(L('地图','MAP'),mapX,mapY,13,'white','center')
  }
 }
 let wreck=r.drivers.find(o=>o!==b&&!o.alive&&!o.removed&&o.branch==b.branch&&roadGap(b.s,o.s,road.point?0:road.len)>0&&roadGap(b.s,o.s,road.point?0:road.len)<max(90,b.v*4.5));
 let cards=[],notices=[];
 if(wreck){
  let gap=roadGap(b.s,wreck.s,road.point?0:road.len);
  cards.push([L('前方事故','Accident ahead')+'  '+shortDist(gap),true])
 }
 if(r.open&&!opts.tel&&(!small||h>524)){
  let at=heatY+(r.police.length?48:2),wBox=small?176:237;
  let cap=r.trial?4:r.practice?0:6;
  if(r.hazard){
   let a=r.hazard;
   rect(x,at,wBox,31,a.opposite?'#973316ec':'#394c65ec');
   hudText((a.side<0?'◀ ':'▶ ')+(a.opposite?L('对向来车','Oncoming'):L('前方慢车','Slower car'))+'   '+shortDist(a.distance),x+wBox*.5,at+16,15,'#fff','center','bold',wBox-12)
  }else if(r.passAt&&r.time-r.passAt<2.45){
   rect(x,at,wBox,31,'#0c4a43ed');
   hudText(L('干净超车','Clean pass')+' × '+r.passes+(cap&&r.passes<=cap?'    +25 P':''),x+wBox*.5,at+16,15,mint,'center','bold',wBox-12)
  }
 }
 if(!training){
  let wd=min(w*.29,420),py=mirror?9:26;rect(w*.5-wd/2,py,wd,5,'#111e2c7a');rect(w*.5-wd/2,py,wd*sat((b.s-road.start)/(road.finish-road.start)),5,accent);
  let dist=max(0,road.distance(b.s,road.checkpoint(b.cp),b.branch)),p=road.sample(b.s,b.branch),s=wrap(b.s,road.len),f=road.forks.find(t=>t.start-s>0&&t.start-s<320),grade=round(100*p.grade);
  let zone={T:'隧道',A:p.f?.short?'近道':'绕行',B:'桥梁',V:'高架'}[p.zone];
  const stats=km((r.offset||0)+b.metres)+(road.mod||road.root||road.altitude?'  ·  ALT '+round(b.alt)+' m':'');
  let msg=stats+ '　'+(zone||(road.strip?2:round(p.lanes))+' 车道')+'　'+(grade>0?'+':'')+grade+'%';
  let topY=mirror?h*.137:small?75:77;
  if(f){
   let delta=round(abs(f.diff)),dir=f.side==1?'靠右 ↗':'↖ 靠左';
   msg=dir+'　'+f.title+' '+(f.short?'−':'+')+delta+' m　·　'+ceil(f.start-s)+' m'
  }else if(p.branch&&p.f.end-s<180)msg='前方合流　'+ceil(road.distance(s,p.f.end,b.branch))+' m　'+(p.f.side>0?'向左 ↖':'向右 ↗');
  else if(p.branch)msg=p.f.title+'匝道　'+km(road.distance(s,p.f.end,b.branch))+' 后合流';
  let warning=f||p.branch;
  const last=r.sectors?.at(-1);
  if(!warning&&last&&eventTime(r)-last.seconds<4)msg=stats+'   S'+last.n+'  '+clock(last.delta);
  else if(road.point&&!warning)msg=routeCode(r.id)+'   '+msg;
  let boxW=min(w*.43,warning?320:road.mod||road.root?352:237);
  if(warning&&(road.mod||road.root)){rect(w/2-boxW/2,topY+30,boxW,22);hudText(stats,w/2,topY+41,13,mint,'center','bold',boxW-12)}
  rect(w/2-boxW/2,topY,boxW,28,warning?'#075f53ef':'#112237bb');
  hudText(msg,w/2,topY+14,warning?15:14,warning?'#ecfff7':'#d9e8f4','center','bold',boxW-12);
  if(!mirror){rect(w/2-101,36,202,32,'#0c192b9c');hudText((b.cp==road.nCP*road.laps?'终点':'检查点')+'  '+(opts.unit?km(dist):(road.strip?round(dist):ceil(dist))+' m'),w/2,52,16,'white','center')}
 }
 if(!training){
  let block=r.blocks.find(z=>!z.broken&&z.s>b.s&&z.s-b.s<165);
  let {next:c,patch,s}=roadAhead(road,b);
  ctx.save();if(mirror)ctx.translate(0,max(0,h*.137-77));
  if(block||c||patch){
   let v=c?c.speed:0,dir=block?-block.side:c?.dir,dx=block?block.s-b.s:c?max(0,c.start-s):0;
   let label=c?(c.pin?L('回头弯','HAIRPIN'):c.angle>70||c.radius<71?L('急弯','TIGHT'):L('弯道','BEND')):'';
   let a=block?L('路障','BLOCK'):label;
   let txt=a+'   '+(dx>3?shortDist(dx):L('当前','NOW'))+(c&&!block?'   /   '+spd(v)+' '+sUnit():'');
   let warning=block||c&&b.v*3.6>v*1.06;
   if(block||c){
    notices.push([(dir>0?'❯❯  ':'❮❮  ')+txt,warning])
   }
   if(patch){
    notices.push([roadSkin[patch.type][+english()]+(s<patch.start?'  ·  '+shortDist(patch.start-s):''),true])
   }
  }
  ctx.restore()
 }
 let foot=(deckHeight() +max(deckBottom(),touchSafe)+10)/scale;
 let gX=small?w-114:w-162,gY=small?h-(max(deckBottom(),touchSafe)+(opts.buttons?deckHeight():min(168,max(54,H*(q.mt||q.nos?.28:.166))))+9)/scale-83:h-151;
 if(cabin&&w/h>1.04)cluster(r,w,h);else gauge(b,gX,gY,small);
 let ys=small?h-foot-105:h-142,xx=small?27:36;
 stintHUD(r,w,h,ys,small);
 ctx.save();ctx.translate(xx,ys);if(small)ctx.scale(.985,.985);
 rect(0,0,255,small?105:118);
 let energy=q.ev?b.soc:b.fuel/b.tank;
 rect(0,small?101:114,255*energy,4,energy<.2?orange:mint);
 let values=[[b.gas,'油门',mint],[b.brake,'刹车',accent],...(q.mt?[[b.inp.clutch,'离合','#cab6ff']]:[])];
 values.forEach(([v,k,color],i)=>{let y=17+i*21;hudText(k,13,y,13,dim,'left','bold',45);rect(61,y-4,128,8,'#566172');rect(61,y-4,v*128,8,color);hudText(round(v*100)+'%',237,y,13,'white','right')});
 let by=q.mt?(small?75:81):63;
 hudText((q.ev?L('电池 ','Batt ')+round(b.bt):'水温 '+round(b.temp))+'°C',12,by,14,warnHeat?orange:'white','left','bold',76);
 hudText('损伤 '+round(dmg)+'%',121,by,13,dmg>50?orange:'white','center','bold',64);
 hudText(q.ev?'SoC '+round(b.soc*100)+'%':b.fuel.toFixed(1)+' L',245,by,13,'white','right','bold',82);
 aidStrip(b,by+(small?16:19));
 ctx.restore();
 let telemetryTop=heatY+(r.police.length?48:5),room=ys-telemetryTop-(q.nos?46:8);
 const messageRows=sat(floor((room-69)/30),1,3);
 telemetryTop+=messageRows*30;room-=messageRows*30;
 const compactTel=room<224;
 if(opts.tel&&room>57){
  ctx.save();ctx.translate(x,telemetryTop);
  let factor=min(1,(room-8)/(compactTel?84:253));ctx.scale(factor,factor);
  let tx=0,ty=0;rect(tx,ty,259,compactTel?84:253);
  [fps.toFixed(0)+' FPS  ·  '+round(b.torque)+' N·m  ·  '+(q.mt?'离合 '+round(b.cl*100)+'%':q.g.type=='DCT'?'离合 '+round(b.clTemp)+'°C':q.g.name),
  '纵向 '+(b.ax/9.81).toFixed(2)+' G　侧向 '+(b.ay/9.81).toFixed(2)+' G',
  '滑移 '+b.wheels.map(l=>round(l.slip*100)+'%').join('  '),
  '刹车 '+round(b.bTemp)+'°C　动力 '+round(b.temp)+'°C',
  q.ev?L('电控 ','Ctrl ')+round(b.et)+'°C　电池 '+round(b.bt)+'°C':'换挡 '+round(q.g.shift*1000)+' ms　容量 '+q.g.limit+' Nm',
   L('制动力 ','Braking ')+round(b.fade*100)+'%  ·  '+(q.ev?L('回收 ','Regen ')+round(b.regen)+' kW':L('离合 ','Clutch ')+round(b.clTemp)+'°C / '+round(b.damage.clutch||0)+'%'),
   L('下压力 ','Downforce ')+round(b.downforce)+' N  ·  '+L('发动机制动 ','Overrun ')+round(b.retard)+' kW',
   'ALT '+round(b.alt)+' m · '+L('空气 ','Air ')+round(b.air*100)+'% · '+(q.ev?'EV':L('进气 ','Intake ')+round(b.breathing*100)+'%'),
    L('胎温 ','Tyre °C ')+b.wheels.map(a=>round(a.heat)).join(' / '),
    'psi  '+b.wheels.map(a=>a.psi.toFixed(1)).join(' / '),
    L('磨耗 ','Wear ')+b.wheels.map(a=>round(a.wear)+'%').join(' / '),
    (q.ev?'SoC '+round(energy*100)+'%':b.fuelRate.toFixed(1)+' L/h')+'  ·  '+round(b.runningMass)+' kg  ·  '+b.film.toFixed(1)+' mm',
    L('前轴 ','Front ')+round(b.frontDrive*100)+'%  ·  '+L('风 ','Wind ')+b.wind.toFixed(1)+' m/s'].filter((s,j)=>!compactTel||j>=8&&j<=11).forEach((s,j)=>hudText(s,tx+11,ty+12+j*19,13,'#d6e2ed','left','bold',238))
  ctx.restore()
 }
 let issues=faults(b),msg=b.flipped?L('侧翻 · 长按复位','Rolled · Hold Reset'):b.airborne&&b.airTime>.17?L('腾空','Airborne'):b.stall?'熄火 · '+(usingPad()?padKey('reset'):isTouch()?'轻点复位':keyText('reset'))+' 重新点火':b.h&&abs(b.h)>1.68||b.v< -1?'逆行':r.busted>0?'正在被截停！':b.alertT>0?b.alert:b.launch?'弹射准备完成':warnHeat?'温度过高 · 收油降温':b.fade<.86?L('制动衰减 · 剩余 ','Brake fade · ')+round(b.fade*100)+'%':b.clSlip>.15?L('离合打滑 ','Clutch slip ')+round(b.clTemp)+'°C':b.bTemp>390?'刹车高温':b.limp?'降功率保护':issues[0]||((dmg>48)?'部件磨损严重':'');
 if(msg)cards.push([msg,true]);
 if(energy<.16)cards.push([q.ev?L('电量低','Low charge'):L('燃油不足','Low fuel'),true]);
 if(abs(b.wind)>5)notices.push([L('横风 ','Crosswind ')+(b.wind>0?'→ ':'← ')+abs(b.wind).toFixed(1)+' m/s',false]);
 else if(b.draft>.3)notices.push([L('尾流减阻 ','Slipstream ')+round(32*b.draft)+'%',false]);
 cards.push(...notices);
 let noticeY=heatY+(r.police.length?48:2)+(r.open&&!opts.tel&&(r.hazard||r.passAt&&r.time-r.passAt<2.45)?36:0);
 let noticeW=small?min(235,w*.277):254;
 if(opts.tel)noticeY=telemetryTop-messageRows*30;
 const space=ys-(q.nos?38:6)-noticeY;
 const beside=space<28||noticeY>h*.36;
  if(beside){x=small?220:272;noticeY=28;noticeW=min(207,max(102,w*.5-x-182));if(noticeW<145){noticeY=110;noticeW=min(184,w*.45-x)}}
 let count=min(cards.length,max(1,floor((ys-noticeY-(q.nos?38:6))/30)),beside?1:opts.tel?messageRows:3);
 for(let j=0;j<count;j++){
  let [label,hot]=cards[j],top=noticeY+j*30,clr=hot?'#ffae66':'#c4f5ff';
  rect(x,top,noticeW,27,'#0a1422ed');rect(x,top,3,27,clr);
  hudText(label,x+11,top+14,14,clr,'left','bold',noticeW-19)
 }
 if(r.countdown>-.74&&!training){
  let val=r.countdown<=0?'GO':min(3,ceil(r.countdown));
  ctx.shadowBlur=22;ctx.shadowColor='#10162099';hudText(val,w/2,h*.394,107,val=='GO'?accent:'white','center','italic 1000');ctx.shadowBlur=0;
  if(r.countdown>0){
   let first=usingPad()?L('按 ','Press ')+padKey('up'):small?'按 ＋':'按 '+keyText('1',true);
   let clutch=usingPad()?L('按住 ','Hold ')+padKey('clutch')+' + ':'踩离合，';
   let launch=usingPad()?padKey('gas')+L(' 油门  ·  ',' Throttle  ·  ')+padKey('brake')+L(' 刹车  ·  转向 ',' Brake  ·  Steer ')+steerKeys():small?opts.buttons?'按住油门，上滑全行程':L('上推加速 · 下拉刹车 · 左右转向','Up to accelerate · Down to brake · Tilt to steer'):keyText('gas')+' 加速  ·  '+keyText('deep')+' 全行程  ·  '+keyText('cam')+' 视角';
   hudText(r.drag?L('绿灯起跑　·　保持左侧车道','Launch on green · Stay on the left')+(q.mt&&b.n===0?L('　·　先挂 1 挡',' · Select 1st gear'):''):q.mt?(b.n>0?'手动挡 · 已挂入 '+b.n+' 挡':'手动挡 · '+(b.a.autoClutch?'':clutch)+first+' 挂入 1 挡'):launch,w/2,h*.505,18,'white','center','bold',w*.52)
  }
 }
 let d=b.slide;
 if(d.live||d.lock>.12||d.show>0){
  let cx=small&&!opts.tel?155:w*.5,cy=small&&!opts.tel?ys-33:small?h-foot-29:h-77,active=d.live||d.lock>.12;
  let run=d.live?d.run:active?0:d.last,side=d.angle>0?1:-1;
  rect(cx-118,cy-24,236,49,'#0b1625ea');rect(cx-118,cy+22,236,3,'#4c5563');
  let amt=sat(abs(d.angle)/42)*118;
  if(active)rect(cx+(side<0?-amt:0),cy+22,amt,3,abs(d.angle)>35?accent:mint);
  else rect(cx-118,cy+22,236,3,mint);
  hudText(active?L('漂移','DRIFT'):L('漂移完成','CLEAN'),cx-102,cy,16,active?orange:mint,'left','italic 900');
  hudText(round(active?abs(d.angle):d.peak)+'°',cx+3,cy,25,'#fff','center','italic 900');
  hudText(shortDist(run),cx+101,cy,16,'#f2f5ff','right','bold',64)
 }
 if(opts.sub){
  let text=b.impact>2?'[ 碰撞 ]':b.squeal>.47&&!d.live&&d.lock<.12&&!d.show?'[ 轮胎打滑 ]':r.police.some(z=>abs(z.s-b.s)<42)?'[ 警笛接近 ]':b.gearT?'[ 换挡 ]':'';
  if(text&&(!d.live&&!d.show||small)){let y=h-(small?max(112,104/scale):61);rect(w/2-72,y,144,26);hudText(text,w/2,y+13,14,'white','center')}
 }
 if(!small){
  let key=usingPad()?padKey:keyText;
  hudText(key('hand')+L(' 手刹漂移    ',' Drift    ')+key('pause')+' 暂停    '+key('map')+' 地图    '+key('tel')+' 遥测',w*.5,h-22,13,'#fcfdff','center','bold',w*.51)
 }
 ctx.restore()
}
