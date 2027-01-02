// Timed point-to-point drives on the same surveyed road as normal racing.
// A finish is only valid after crossing all intermediate controls.
const passes={
 3:[['六折上山','Six Switchbacks',2710,7640],['云顶横断','Cloudline Traverse',13080,15120],['南坡下山','South Face Descent',19570,24050]],
 6:[['矿坑盘旋','Quarry Spiral',2500,6110],['碎石高地','Shale Heights',8300,10570],['采石场下坡','Haul Road Drop',13950,17280]],
 7:[['林间爬坡','Canopy Climb',2190,4730],['雾谷下山','Mist Valley Drop',8830,11120],['雨林峡弯','Gorge Run',13560,16600]],
 9:[['熔岩山口','Lava Pass',5310,8080],['火山下坡','Caldera Descent',9830,13960],['断层连弯','Fault Line',19480,23980]]
};
const roadSkin=[
 ['沥青','Asphalt',1,0],['修补路面','Patched',.954,.15],['碎石浮砂','Loose grit',.838,.245],
 ['路面积水','Standing water',.847,.08],['薄冰','Black ice',.795,.035],['防滑铺装','High grip',1.07,.045]
];
function roadFeatures(pts,pt,id,seg,goal){
 let turns=[],curve,weather=routes[id][9],mount=!!passes[id]||!!hillProfiles[id],banks=[],patches=[];
 // Keep crossfall neutral near merges and smooth the change in camber.
 for(let i=0;i<pts.length;i++){
  let a=pts[i],k=0;
  for(let j=-9;j<=9;j+=2)k+=pt(i+j).k/10;
  banks.push(sat(k*(mount?3.25:2),-.058,.058));
  if(a.s>=goal||a.f||abs(a.k)<(mount?.0057:.0048))continue;
  if(!curve||curve.dir!=sign(a.k)||a.s-curve.end>25){
   curve={start:a.s,end:a.s,dir:sign(a.k),apex:a.s,k:0,angle:0};turns.push(curve)
  }
  curve.angle+=abs(a.k)*seg*180/PI;curve.end=a.s;
  if(abs(a.k)>curve.k){curve.k=abs(a.k);curve.apex=a.s}
 }
 turns=turns.filter(c=>c.angle>=19&&c.end-c.start>12);
 let number=0;
 for(let c of turns){
  c.pin=c.angle>=131;c.number=c.pin?++number:0;c.radius=round(1/c.k);
  c.speed=round(3.6*sqrt((7.4-1.19*ease((c.k-.008)/.009))*routes[id][8]/c.k)/5)*5;
  for(let j=round(c.start/seg);j<=round(c.end/seg);j++)pt(j).turn=c;
  if(id&&c.k>.009&&c.angle>38){
   let index=round(c.start/seg);
   for(let j of [index-25,index-22,index-19,index-16,index-13,index-10]){
    if(j>3&&!pt(j).f&&!pt(j).zone&&!pt(j).apron&&
       pt(j).lanes==round(pt(j).lanes)&&pt(j+22).lanes==pt(j).lanes)pt(j).bars=c
   }
   if(index>33&&!pt(index-32).f&&!pt(index-32).apron)pt(index-32).board=c
  }
 }
 for(let i=0;i<pts.length;i++){
  let p=pts[i],bank=banks[i],blend=1;
  for(let j=-14;j<=14;j++){let o=pt(i+j);if(o.f||o.apron)blend=min(blend,ease(abs(j)/14))}
  p.bank=(mapSpecs.get(id)?.bank?Math.tan(profileValue(mapSpecs.get(id).bank,p.s)*PI/180):bank)*blend;
  if(p.alt){p.alt.bank=0;p.alt.skin=0}
  p.skin=0
 }
 let mod=mapSpecs.get(id),rng=randGen(751+id*83);
 if(mod){
  for(let [start,end,type] of mod.surfaces){
   patches.push({start,end,type});
   let post=pt(round(start/seg)-18);if(type<5&&!post.board)post.warning=type;
   for(let j=round(start/seg);j<round(end/seg);j++)pt(j).skin=type
  }
 }
 else if(id)for(let at=150+id*17;at<goal-130;at+=277+round(rng()*466)){
  let type=terrainId(id)==8?4:weather?3:mount||id==4?2:1;
  if(rng()<.41)type=1;
  let first=round(at/seg),end=first+round(8+rng()*19);
  if(pts.slice(first,end+1).some(p=>p.f||p.apron||p.zone||p.turn?.pin||abs(p.k)>.013))continue;
  let patch={start:first*seg,end:end*seg,type};patches.push(patch);
  for(let j=first;j<end;j++)pt(j).skin=type;
  let post=pt(first-18);if(!post.f&&!post.zone&&!post.apron&&!post.board)post.warning=type
 }
 for(let c of turns)if(c.pin&&mount){
  for(let j=round(c.start/seg);j<round(c.end/seg);j++)if(!pt(j).zone)pt(j).skin=5
 }
 return {turns,patches}
}
function sectorRoad(root,index){
 let [cn,en,start,end]=passes[root.id][index],len=end-start,nCP=ceil(len/750),interval=len/nCP;
 let line=[{...root.sample(start),s:start},...root.pts.filter(p=>p.s>start&&p.s<end),{...root.sample(end),s:end}];
 let delta=round(line.at(-1).y-line[0].y);
 return {...root,root,index,start,end,sectionName:cn,sectionEN:en,delta,
    name:root.name+' · '+cn,line,finish:end,lapLen:len,laps:1,nCP,interval,checkpoint:n=>start+interval*n,
    turns:root.turns.filter(c=>c.start>=start&&c.end<=end),forks:root.forks.filter(f=>f.end>start&&f.start<end)}
}
function roadAhead(road,b){
 let s=road.point?b.s:wrap(b.s,road.len),next=b.branch?null:road.turns.find(c=>c.end>=s&&c.start<s+max(178,abs(b.v)*4.9)),
 patch=b.branch?null:road.patches.find(z=>z.end>=s&&z.start<s+100);
 return {next,patch,s}
}
const raceTabs=k=>tabs(['单场比赛','自由练习','锦标赛',L('跑山计时','Mountain run'),L('耐力赛','Endurance'),L('直线竞速','Drag')],k,'mode');
const shortDist=n=>opts.unit?round(n*3.28084)+' ft':round(n)+' m';
function elevation(road){
 let datum=road.mod?.venue?road.altitude:0;
 let pts=road.line,lo=Infinity,hi=-Infinity,up=0,down=0,plan=0;
 for(let i=0;i<pts.length;i++){let p=pts[i];lo=min(lo,p.y);hi=max(hi,p.y);
  if(i){let diff=p.y-pts[i-1].y;up+=max(0,diff);down+=max(0,-diff);plan+=hypot(p.x-pts[i-1].x,p.z-pts[i-1].z)}
 }
 let x=s=>12+556*(s-road.start)/road.lapLen,y=v=>103-82*(v-lo)/max(1,hi-lo);
 let path=pts.filter((_,i)=>i%3==0||i==pts.length-1).map(a=>x(a.s).toFixed(1)+','+y(a.y).toFixed(1)).join(' ');
 let mean=(100*(up+down)/plan).toFixed(1);
 return `<div class="profile"><div class="spread"><b>${L('海拔走势','Elevation')}</b><small title="${L('累计升降高度除以水平里程','Total ascent and descent divided by horizontal distance')}">${L('平均坡度','Avg |grade|')} ${mean}%</small><span class="good">↗ ${shortDist(up)}　<span class="warning">↘ ${shortDist(down)}</span></span></div>
 <svg viewBox="0 0 580 121" role="img" aria-label="${L('海拔走势','Elevation profile')}"><defs><linearGradient id="fillRise" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ff793d" stop-opacity=".49"/><stop offset="1" stop-color="#ff793d" stop-opacity=".025"/></linearGradient></defs>
 ${[22,50,78,106].map(v=>'<path d="M10 '+v+'H570" stroke="#889fbe45" stroke-dasharray="3 4"/>').join('')}
 <polygon points="12,111 ${path} 568,111" fill="url(#fillRise)"/><polyline points="${path}" fill="none" stroke="#ff8849" stroke-width="3"/>
 ${road.turns.filter(t=>t.pin||t.k>.018).map(c=>'<circle cx="'+x(c.apex)+'" cy="'+y(road.sample(c.apex).y)+'" r="5" fill="#ffe1be" stroke="#111f2c" stroke-width="2"/>').join('')}</svg>
 <div class="spread"><small>${shortDist(datum+pts[0].y)}</small><small>${L('最高点','Peak')} ${shortDist(datum+hi)}</small><small>${shortDist(datum+pts.at(-1).y)}</small></div></div>`
}
function passPage(){
 const ids=Object.keys(passes).map(Number),id=save.hill,root=roads[id],c=car(),r=sectorRoad(root,save.stage);
 let open=opts.hillTraffic,table=trialTable(open),key=trialKey(id,save.stage),best=table[key],goals=trialTargets(id,save.stage,open);
 let gold=Object.entries(table).filter(([k,t])=>medalRank(t,trialTargets(+k[0],+k[2],open))===3).length;
 let left=`<div class="stack hillSelect"><div class="tabs">${ids.map(k=>btn(roads[k].name,'hill:'+k,k==id?'active':'')).join('')}</div>
 <div class="spread trialModes">${trafficPicker('hillTraffic',id)}<strong class="tally">${medalIcon(3)}${gold} / 12</strong></div>
 ${passes[id].map(([cn,en,a,b],i)=>{
  let time=table[trialKey(id,i)],rank=medalRank(time,trialTargets(id,i,open)),diff=root.sample(b).y-root.sample(a).y;
  return btn(`<i class="id">${pad(i+1)}</i><span class="grow"><b>${L(cn,en)}</b><small>${km(b-a)}　${diff>=0?'↗':'↘'} ${shortDist(abs(diff))}</small></span><span class="hillTime"><small>${rank?medalName(rank):L('个人最佳','Personal best')}</small>${clock(time)}</span>${rank?medalIcon(rank):icon('arrow')}`,'stageRun:'+i,'item '+(i==save.stage?'active':''))
 }).join('')}
 <div class="hillHint"><div class="spread"><h3>${L('最佳影车','Personal ghost')}</h3>${toggle('ghost',opts.ghost)}</div>
 <p>${L('两种路况分开计时。刷新纪录后，下次挑战可追逐自己的最佳路线。','Each road condition has a separate record. Set a best time to chase your ghost on the next run.')}</p>
 <div class="spread">${btn(icon('school')+L('练习手刹漂移','Drift lesson'),'lesson:6','ghost')}${btn(L('积分规则','Rewards'),'rewardHelp','ghost')}</div></div></div>`;
 let right=panel(`<div class="spread"><h3>${L(r.sectionName,r.sectionEN)}</h3>${tag(root.tod+' · '+root.weather)}</div>
 <div class="mapview hillMap">${pathSVG(r)}<div class="stageFacts"><b>${km(r.lapLen)}</b><small>${L('弯道','Turns')}　${r.turns.length}</small><small>${L('最大坡度','Max grade')}　${round(max(...r.line.map(p=>abs(p.grade)))*100)}%</small></div></div>
 ${elevation(r)}
 ${medalRow(goals,medalRank(best,goals))}
 <div class="spread trialPay"><b>${L('完赛','Finish')} +${trialBase(r)+(open?50:0)} P</b><small>${best?L('破纪录 +90','New best +90'):L('首次完赛 +250','First finish +250')} · ${L('无永久车损','No lasting damage')}</small></div>
 <div class="spread"><b>${frames[c.frame].name} · ${c.drive}</b>${btn('换车 / 整备','garage','ghost')}</div>
 ${needed(c)?'<p class="warning">'+needed(c)+'</p>'+btn('前往库存','inventory','primary'):btn(L('开始计时 ','Start run ')+icon('arrow'),'start:'+id,'primary wide')}`);
 return screen(L('跑山计时','Mountain run'),'hill climb / time trial','<div class="split hillSplit">'+left+right+'</div>',raceTabs(3))
}
