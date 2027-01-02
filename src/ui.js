// UI / SAV
const ui=$('ui'),touch=$('touch'),modal=$('modal'),loadbox=$('loading'),isMobile=/Android|iPhone|iPad|iPod/.test(navigator.userAgent||'')||(/Mac/.test(navigator.platform||'')&&navigator.maxTouchPoints>1)||((matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1)&&max(innerWidth,innerHeight)<1150);
let page='home',section=0,race=null,mode='single',paused=false,tune=null,group='eng',selected=null,question=null,assignment=null,toastTimer,saveOK=true,previous='home',result=null,lesson=0,lessonStep=0,dirty=true,lastSave=0,lost=false;
// Rendering budgets are independent from the choice of driving controls.
let inputSource='',sawTouch=false;
const hasTouch=()=>sawTouch||navigator.maxTouchPoints>0||matchMedia('(any-pointer: coarse)').matches||matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints==null&&'ontouchstart' in window;
const isTouch=()=>opts.touch||(!opts.hideTouch&&(quickDeck??(inputSource=='touch'||!inputSource&&!finePointer&&(hasTouch()||isMobile))));
const persistKey='apex-line:save',backupKey=persistKey+':backup';
function toast(s){clearTimeout(toastTimer);$('tip').textContent=tr(s);toastTimer=setTimeout(()=>$('tip').textContent='',2700)}
function persist(){
 try{
  const next=JSON.stringify(saveSnapshot()),prev=localStorage.getItem(persistKey);
  if(prev){try{migrate(JSON.parse(prev));localStorage.setItem(backupKey,prev)}catch{}}
  localStorage.setItem(persistKey,next);saveOK=true
 }catch{saveOK=false;toast('本地存档不可用，请在设置中导出 JSON')}
}
function restore(){
 try{
  let bad=false;for(let k of [persistKey,backupKey]){
   let raw=localStorage.getItem(k);if(!raw)continue;
   try{save=readProgress(JSON.parse(raw));opts=save.settings;if(bad)toast('主存档损坏，已读取备份');return}catch{bad=true}
  }
  if(bad)toast('存档无法读取，已启动新进度。可在设置中导入备份。')
 }catch{saveOK=false;toast('浏览器限制本地保存，建议导出 JSON')}
}
function download(){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(saveSnapshot())],{type:'application/json'}));a.download='ApexLine-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
}
$('import').onchange=async e=>{
 try{
  let file=e.target.files[0];if(!file)return;if(!file.size)throw Error();
  let next=readProgress(JSON.parse(await file.text()));
  ask('导入存档',`将当前进度替换为 ${next.cars.length} 辆车、${fmt(next.points)} 改装积分的存档。`,()=>{save=next;opts=save.settings;persist();resize();go('home')})
 }catch{toast('文件无效，现有进度未变更')}finally{e.target.value=''}
};
function icon(k){
 const paths={arrow:'<path d="M3 12h17M13 5l7 7-7 7"/>',back:'<path d="M21 12H4m7-7-7 7 7 7"/>',flag:'<path d="M5 22V3m0 1q4-2 8 0t8 0v10q-4 2-8 0t-8 0"/><path fill="currentColor" stroke="none" d="M5 4h4v5H5zm4 5h4v5H9zm4-4h4v5h-4zm4 5h4v5h-4z"/>',school:'<path d="M2 9l10-5 10 5-10 5zm4 3v5q6 5 12 0v-5m4-3v8"/>',gear:'<path d="M10 2h4l.7 2.3 2 .9L19 4l2 3.4-1.8 1.9.2 2.7 2.2 1.3-1.4 4-2.7-.2-1.6 1.4.1 2.1-4 .9-1.4-2.2-2.4-.6-1.9 1.2L3 17l1.3-2.4-.7-2.5-2.1-.9.9-4 2.6.1L7 5.6V3.5Z"/><circle cx="11.8" cy="11.7" r="3.5"/>',cam:'<path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4"/>'};
 return `<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" fill="none">${paths[k]}</svg>`
}
const btn=(label,act,cls='',disabled=false)=>`<button class="${cls}" data-act="${act}" ${disabled?'disabled':''}>${label}</button>`,
 tabs=(list,k,act)=>`<div class="tabs">${list.map((s,j)=>btn(s,act+':'+j,k===j?'active':'')).join('')}</div>`,
 line=(k,v)=>`<div class="line"><span>${k}</span><b>${v}</b></div>`,
 panel=v=>`<div class="panel stack">${v}</div>`,
 tag=s=>`<span class="badge">${s}</span>`,
 metric=(k,v,unit='',prev=null)=>`<div><small>${k}</small><b>${v}</b> <span>${unit}</span>${prev!=null&&prev!=v?`<small>原 ${prev}</small>`:''}</div>`;
const sUnit=()=>opts.unit?'mph':'km/h',spd=v=>round(v*(opts.unit?.621371:1)),km=v=>opts.unit?(v*.000621371).toFixed(2)+' mi':(v*.001).toFixed(2)+' km';
function stats(c,before=null){
 let s=estimate(c),v=before&&estimate(before);
 if(!s)return  `<p class="warning">${needed(c)}，配齐零件即可查看性能。</p>`;
 return `<div class="metric">${metric('峰值功率',s.kw,'kW',v?.kw)}${metric('峰值扭矩',s.nm,'N·m',v?.nm)}${metric('整备质量',s.mass,'kg',v?.mass)}${metric('0–'+spd(100)+' '+sUnit(),s.time?s.time.toFixed(2):'>32','s',v?.time?.toFixed(2))}${metric('理论极速',spd(s.top),sUnit(),v?spd(v.top):null)}${metric('推重比',s.ratio,'kW/t',v?.ratio)}</div>${s.nm>config(c).g.limit?'<p class="warning">峰值扭矩超出变速箱容量，持续满负荷会加快磨损。</p>':''}`
}
function ask(title,body,fn){
 question=fn;modal.innerHTML=tr(`<h2>${title}</h2><div class="stack">${body}</div><div class="actions">${btn('取消','cancel')}${btn('确认','ok','primary')}</div>`);modal.showModal()
}
function header(){
 return `<header><button class="logo ghost" data-act="home" aria-label="弧线竞速主页"><svg viewBox="0 0 56 36" fill="currentColor"><path d="M0 33 24 2h10L10 33Zm14 0L36 4l6 8-16 21Zm16 0 9-12 5 6h9l4 6Zm10-16 4-4 8 11h-7Z"/></svg>APEX <em>LINE</em></button><nav>${Object.entries({home:'主页',track:'赛事',garage:'车库',tune:'调校',store:'商店',school:'驾驶学校'}).map(([k,v])=>btn(v,k,'nav '+(page==k||k=='garage'&&['inventory','fix'].includes(page)?'active':''))).join('')}</nav><div class="credit"><span class="coin">P</span>${fmt(save.points)} <small>改装积分</small>${btn(english()?'中文':'English','lang:'+(1-opts.lang),'lang')}${fullButton()}${btn(icon('gear')+'<span class="sr">设置</span>','settings','settings')}</div></header>`
}
function screen(h,sub,body,right='',extra=''){
 return `<section class="screen ${extra}"><div class="bar"><div><div class="eyebrow">${sub}</div><h2>${h}</h2></div>${right||btn(icon('back')+' 返回','back')}</div>${body}</section>`
}
function home(){
 let c=car(),s=estimate(c);
 return `<div class="cover"></div><div class="hero"><div class="eyebrow">${L('APEX &nbsp; LINE &nbsp; / &nbsp; 1.8.2','ROAD SERIES &nbsp; / &nbsp; 1.8.2')}</div><h1>${L('弧线<em>竞速</em>','APEX <em>LINE</em>')}</h1><div class="subtitle">改装 · 竞速 · 突围</div>
 ${btn(icon('flag')+'开始比赛'+icon('arrow'),'track','big primary')}
 ${btn(icon('school')+'驾驶学校'+tag(save.school==127?'已结业':!save.seen?'新手推荐':'训练课程'),'school','school')}
 ${btn('<svg viewBox="0 0 30 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 20 11 4l5 9 5-6 8 13zM11 20l5-4-5-5"/></svg>'+L('跑山计时','Mountain run')+tag('12 '+L('赛段','STAGES')),'openPass','school hillLink')}</div>
 <div class="help" id="sourceHelp">${sourceHelp()}</div>
 <div class="vehicle"><strong>${frames[c.frame].name}</strong><div><small>动力总成</small><b>${parts[c.gear.eng]?.name||'待安装'}</b></div><div><small>传动系统</small><b>${parts[c.gear.box]?.name||'待安装'} · ${c.drive}</b></div><div><small>峰值功率</small><b>${s?s.kw+' kW':'—'}</b></div></div>`
}
function courseTitle(t,key='name'){
 let value=t[key];
 if(!mapSpecs.get(t.id)?.venue)return value;
 let names=value.split(' · ');
 return names.length===2?L(...names):value
}
const sectorInk=['#ff8b50','#58d7c2','#a5b9ff','#efbc68','#b79bfa','#d5ed68'];
function sectorLines(t,xy){
 if(!t.mod?.venue||!t.mod.splits.length)return '';
 let start=0;
 return [...t.mod.splits,t.lapLen].map((end,i)=>{
  let points=[t.sample(start),...t.line.filter(p=>p.s>start&&p.s<end),t.sample(end)];
  let coords=points.map(p=>xy(p).map(v=>v.toFixed(2)).join(',')).join(' ');
  start=end;
  return `<polyline points="${coords}" stroke="${sectorInk[i%6]}" fill="none" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`
 }).join('')+(t.point?`<circle cx="${xy(t.line.at(-1))[0]}" cy="${xy(t.line.at(-1))[1]}" r="4" fill="#fff" stroke="#0f1926" stroke-width="1.3"/>`:'')
}
function venueInfo(t){
 let text=t.desc.split('|'),start=0;
 let sectors=t.mod.splits.length?[...t.mod.splits,t.lapLen].map((end,i)=>{
  let distance=end-start;start=end;
  return `<span style="--ink:${sectorInk[i%6]}"><b>S${i+1}</b> ${km(distance)}</span>`
 }).join(''):'';
 return `<div class="sectorKey">${sectors}</div>
 <small>${text.length===2?L(...text):t.desc}　${L('最大坡度','Max grade')} ${t.maxGrade}%</small>
 ${elevation(t)}`
}
function pathSVG(t,mini=false){
 let pts=t.line,X=pts.map(p=>p.x),Z=pts.map(p=>p.z),x0=min(...X),z0=max(...Z),w=max(...X)-x0,h=z0-min(...Z),scale=140/max(w,h),
   xy=p=>[(p.x-x0)*scale+10,(z0-p.z)*scale+10],d='M'+pts.filter((p,i)=>!mini||i%3==0).map(p=>xy(p).map(v=>v.toFixed(1)).join(' ')).join('L')+(t.point||t.laps==1&&!t.mod?'':'Z');
 return `<svg class="route" viewBox="0 0 ${w*scale+20} ${h*scale+20}"><path d="${d}" stroke="${mini?'currentColor':'#b1cadf'}" fill="none" stroke-width="${mini?6:4}" stroke-linejoin="round"/>${mini?'':sectorLines(t,xy)}${mini?'':t.forks.map(f=>'<path fill="none" stroke-width="2.4" stroke="'+(f.short?'#62e4ce':'#ffb272')+'" d="M'+f.line.map(p=>xy(p).map(v=>v.toFixed(1)).join(' ')).join('L')+'"/>').join('')}${mini?'':Array.from({length:t.nCP},(_,i)=>{let [x,y]=xy(t.sample((t.start||0)+i*t.interval));return `<circle cx="${x}" cy="${y}" r="${i?1.63:4.31}" stroke="#0a1927" stroke-width="1.4" fill="${i?'white':'#ff601a'}"/>`}).join('')}</svg>`
}
const tour=[0,2,5,8,9];
function stripPage(){
 const c=car(),d=opts.difficulty,run=save.strip,t=eventRoad(0,'drag',run),p=estimate(c);
 const terms=panel(`<div class="spread"><h3>${L('海岬直道','Cape Drag Strip')}</h3>${tag('1 VS 1')}</div>
  <div class="stripTrack"><div class="gantry">${[0,1,2,3].map(i=>'<i></i>').join('')}</div><b>${shortDist(t.finish)}</b><span>APEX LINE　/　DRAG</span></div>
  <div class="tabs lengths">${['¼ mi','½ mi','1 km'].map((label,i)=>btn(label,'strip:'+i,run==i?'active':'')).join('')}</div>
  ${line(L('个人最佳','Personal best'),clock(save.best[eventKey('drag',0,run)]))}
  <p>${L('封闭双车道，左侧起跑。最后三盏黄灯亮起后，绿灯前给油须踩住刹车或离合，否则罚时 0.5 秒。车身越过中线判负。','Start on the left. During the amber sequence, hold the brake or clutch if applying throttle. A false start costs 0.5 s. Crossing the centre line ends the run.')}</p>
  <small>${L('记录起步反应、前 60 英尺、破百用时和冲线速度。每个距离独立计时。','Each distance has a separate record. Timing includes reaction, 60 ft, 0–100 km/h and trap speed.')}</small>`);
 return screen('选择赛事','race select',`<div class="split strip">${terms}${panel(`<div class="spread"><h3>${frames[c.frame].name}</h3>${tag(parts[c.gear.box]?.name||'缺变速箱')}</div>${stats(c)}
  <div class="spread"><b>赛事难度</b><small class="good">${L('完赛奖励','Finish reward')} +${dragMoney(2,d,run)} P</small></div>${tabs(diffNames,d,'diff')}
  ${line(L('对手','Rival'),rivals[0]+' · '+parts[gridCar(d,0,p?.ratio||0,t,'drag').gear.eng].name)}
  ${btn('换车 / 整备','garage','ghost')}
  ${needed(c)?btn('前往库存','inventory','primary'):btn(L('前往起点','Stage car')+' '+icon('arrow'),'start:0','primary wide')}`)}</div>`,raceTabs(5))
}
function trackPage(){
 if(mode=='pass')return passPage();
 if(mode=='drag')return stripPage();
 const k=raceModes.indexOf(mode),cup=mode=='cup',end=mode=='endurance',id=cup?tour[save.series?.index||0]:end&&!enduranceEligible(roads[save.track])?0:save.track;
 const t=eventRoad(id,mode,save.enduro),c=car(),d=opts.difficulty,pro=id%16>=10,locked=!licensed(id),price=unlockCost(id);
 const pg=routePage(id),allTracks=pageTracks(pg,end),base=allTracks.filter(v=>v.id%16<10),advanced=allTracks.filter(v=>v.id%16>=10),levels=pro?advanced:base;
 const grid=`<div class="tabs seriesSwitch">${btn(L('基础赛道','Road series')+'　'+base.length,'route:'+(base[0]?.id??0),pro?'':'active',!base.length) }${btn(L('进阶赛道','Advanced')+'　'+advanced.filter(v=>licensed(v.id)).length+'/'+advanced.length,'route:'+(advanced[0]?.id??0),pro?'active':'',!advanced.length)}</div>
 <div class="trackgrid">${levels.map(v=>btn(`<i class="id">${routeCode(v.id)}</i><span><b>${courseTitle(v)}</b><small>${courseTitle(v,"kind")} · ${km(v.lapLen)}${v.cops&&!end&&k!=1?' · 警':''}</small>${licensed(v.id)?'':'<small class="cost">◇　P '+fmt(unlockCost(v.id))+'</small>'}</span>${pathSVG(v,true)}`,'route:'+v.id,'item '+(v.id==id?'active':'')+(licensed(v.id)?'':' locked'))).join('')}</div>
 ${pro&&!t.mod?.venue?elevation(t):''}`;
 const ready=locked?btn(price>save.points?L('解锁还需 ','Need ')+fmt(price-save.points)+' P':L('永久解锁','Unlock permanently')+' '+routeCode(id)+'　·　P '+fmt(price),'unlock:'+id,'primary wide',price>save.points):
 needed(c)?`<p class="warning">${needed(c)}</p>${btn('前往库存','inventory','primary')}`:btn('前往发车格 '+icon('arrow'),'start:'+id,'primary wide');
 const endurance=end?`<div class="spread"><b>${L('耐力赛','Endurance')}</b>${tabs(endurLaps.map(n=>n+L(' 圈',' laps')),save.enduro,'enduro')}</div>
 <small>${L('限环道，无警力。按 ','Circuits only, no police. Use ')}<b>${usingPad()?padKey('pit'):isTouch()?'PIT':keyText('pit')}</b>${L(' 预约下圈整备。过线停 10 秒，换胎、换刹车片、降温并补充电量和氮气。赛前损伤仍需回库维修。',' to pit at the next lap line. Stop for 10 s to change tyres and pads, cool down and refill charge and nitrous. Prior damage needs garage repairs.')}</small>`:'';
 return screen('选择赛事','race select',`<div class="split"><div class="stack">
 ${cup?panel(`<h3>弧线杯 · 五站锦标赛</h3><p>每站按完赛名次累积赛季分。最后一站后按总分评定冠军，赛事之间可返回车库换车或维修。</p>${tour.map((i,j)=>line(pad(j+1)+'　'+roads[i].name,j<(save.series?.index||0)?'已完赛':id==i?'<em>本站</em>':km(roads[i].finish))).join('')}${save.series?btn('重置赛季','resetCup'):''}`):grid}
 <small>${t.mod?.venue?L('按分段线计时。自由练习不计积分，也不保留车损。','Sector timing is active. Practice has no scoring or lasting damage.'):k==1?'自由试跑不计积分，也不保留车损。按路牌并线可选支路。':'按路牌转向驶入支路，主线与支路均计时。'+(usingPad()?'↑':isTouch()?L('点小地图','Tap the map'):keyText('map'))+' 切换近景地图。'}</small>${cup?'':mapPager(pg,end)}</div>
 ${panel(`<div class="row"><h3>${courseTitle(t)}</h3>${id?`<span class="routeCode">${gazetteer[id][0]}</span>`:''}${tag(t.point||t.laps==1&&!t.mod?'单程':(t.laps-Number(!!t.flying))+' 圈'+(t.flying?L(' + 出场圈',' + out lap'):''))}${tag(t.tod+' · '+t.weather)}</div><div class="mapview"><span class="tag">${routeCode(id)}</span>${pathSVG(t)}</div>
 ${t.mod?.venue?venueInfo(t):`<small>${t.desc}　${t.altitude?'ALT '+t.altitude+' m　':''}${min(...t.lanes)}–${max(...t.lanes)} 车道　最大坡度 ${t.maxGrade}%</small>`}
 ${endurance}${openRoad(id)&&k===1?trafficPicker('practiceTraffic',id):''}
 ${t.forks.length?`<div class="routeExits">${t.forks.map(f=>`<small class="${f.short?'good':'warning'}"><b><i>${L('出口','Exit')} ${pad(f.id)}</i>${L(...gazetteer[id][2][f.id-1])}</b>${km(f.start)} ${f.side>0?'右':'左'}侧${f.title} ${f.short?'−':'+'}${round(abs(f.diff))} m</small>`).join('')}</div>`:''}
 <div class="spread"><span>主线总里程 <b>${km(t.point?t.mod.distance:t.finish)}</b>　${t.cops&&k!=1?'<span class="warning">警察拦截</span>':'无警力'}</span><small>最佳 ${clock(save.best[eventKey(mode,id,save.enduro)])}</small></div>
 ${k===1?(!openRoad(id)?tag(L('试车场封闭练习','Closed testing circuit')):''):`<div class="spread"><b>赛事难度</b><small>${trafficLabel(id)}</small><span class="good">积分 × ${factors[d].toFixed(1)}</span></div>${tabs(diffNames,d,'diff')}`}
 <div class="line"><span>${frames[c.frame].name} · ${parts[c.gear.box]?.name||'缺变速箱'}</span>${btn('换车 / 整备','garage','ghost')}</div>
 ${ready}`)}</div>`,raceTabs(k))
}
function garage(){
 let c=car(),f=frames[c.frame],i=save.active;
 return `<section class="screen garage"><div class="stack"><div><div class="eyebrow">my garage</div><h2>我的车库</h2></div><div class="tabs">${save.cars.map((t,j)=>btn(frames[t.frame].name,'pick:'+j,i==j?'active':'')).join('')}${btn('＋ 购车','frames')}</div>
 ${panel(`<div class="spread"><h3>${f.name}</h3>${tag(f.line)}</div>${stats(c,save.cars.find(v=>v!=c))}${save.cars.length>1?'<small>原值对照另一辆已拥有车辆</small>':''}
 <div class="line"><span>${parts[c.gear.eng]?.name||'待装动力'}　${parts[c.gear.box]?.name||'待装变速箱'}</span><span>磨损 ${round(max(0,...Object.values(c.damage)))}%</span></div>
 ${tabs(f.drive,f.drive.indexOf(c.drive),'drive')}
 <div class="row">${btn('拆装零件','inventory','grow')}${btn('维修','fix','grow')}${btn('调校','tune','grow')}</div>`)}
 <h4>车身涂装</h4><div class="row">${paints.map((v,j)=>`<button class="swatch ${v==c.paint?'selected':''}" aria-label="颜色 ${j+1}" style="background-color:${v}" data-act="paint:${j}"></button>`).join('')}<input type="color" aria-label="自选车漆" id="paint" value="${c.paint}"></div>
 ${btn('选择赛事 '+icon('arrow'),'track','primary wide')}${btn('恢复起始车基础配置','recover','ghost subtle')}</div></section>`
}
function itemInfo(p){
 if(p.pack&&p.slot=='wing')return p.mass+' kg · '+p.area+' m² · 2–16°';
 if(p.pack&&p.slot=='nos')return p.mass+' kg · +'+round(100*p.power)+'% · '+p.duration+' s';
 if(p.pack&&chassis.includes(p.slot))return p.mass+' kg · '+({sus:L('阻尼','Damping'),tyre:L('附着','Grip'),brk:L('制动力','Braking')})[p.slot]+' × '+(p.damping??p.grip??p.force);
 if(p.slot=='wing')return L('6 kg · 攻角 2–16°。安装后在底盘页调节。默认 8° 时，200 km/h 约增加 1.20 kN 下压力，阻力也会上升。','6 kg · Set the angle from 2–16° in Chassis. At 8° and 200 km/h the wing adds 1.20 kN of downforce and increases drag.');
 if(p.slot=='nos')return L('17 kg · 燃油车专用。前进挡超过 30 km/h，给油并按住 ','17 kg · Combustion engines only. In a forward gear above 30 km/h, accelerate and hold ')+(usingPad()?padKey('nos'):isTouch()?'N₂O':keyText('nos'))+L('。额外扭矩 36%，每场共 8 秒。高温保护会暂停喷射，注意变速箱负荷。',' for up to 36% more torque. Eight seconds per race. High temperatures cut injection. Watch gearbox load.');
 if(p.id=='g9'){
  let current=parts[car().gear.eng];
  return `<b class="good">电驱优先 · 高扭矩四速自动</b><br>输入扭矩容量 ${p.limit} N·m　${p.mass} kg<br>电机直连 · 峰值效率 ${(p.eff*100).toFixed(1)}%　换挡 ${round(p.shift*1000)} ms<br>短一挡用于强力起步，长四挡降低高速巡航转速。${current&&!current.ev?'<br><span class="warning">当前为燃油车，需通过液力变矩器适配。效率 '+(adaptedFour.eff*100).toFixed(1)+'%，换挡 '+round(adaptedFour.shift*1000)+' ms。</span>':'<br>兼容燃油机，切换动力类型时恢复对应的原厂齿比。'}`
 }
 if(p.drive)return `${p.mass} kg　轴距 ${p.wb} m　${p.drive.join(' / ')}<br>机脚 ${p.mount.join(' · ')}　机舱 ≤ ${p.bay} L　电池 ≤ ${p.batt} kWh<br>刚性 ×${p.rig}　安全 ×${p.safe}　CdA ${p.cd} m²`;
 let info=p.slot=='eng'?`${p.ev?'电动机':p.cyl+' 缸 · '+(p.turbo?'涡轮增压':'自然吸气')}　${p.red} rpm<br>扭矩上限 ${p.cap} N·m　功率上限 ${p.kw} kW`:
  p.slot=='box'?`扭矩容量 ${p.limit} N·m　效率 ${round(p.eff*100)}%　${p.type=='FIXED'?'仅限电驱':'换挡 '+round(p.shift*1000)+' ms'}${p.type=='DCT'?(p.dry?'<br>干式双离合轻量高效，频繁弹射时温升较快。':'<br>湿式双离合油冷散热，能承受更高扭矩。'):''}`:
  p.slot=='bat'?`容量 ${p.kwh} kWh　放电 ${p.max} kW　回收 ${p.regen} kW`:
  p.slot=='ecu'?`最大功率 ${p.max} kW　效率 ${(p.eff*100).toFixed(1)}%`:
  ({sus:'弹簧、阻尼、离地间隙、防倾杆',brk:'刹车平衡与抗热衰减',tyre:'胎宽与轮胎配方'})[p.slot]+(p.level?' · 扩展调校范围':' · 基础调校');
 return info+'　'+p.mass+' kg'
}
function previewPart(p){
 let test=copy(car());if(p.drive){
  test=makeCar(p.id);
  if(p.pack&&needed(test))return '<small>'+L('购买后请在库存中选择兼容的动力系统。','Choose compatible powertrain parts from inventory after purchase.')+'</small>'
 }
 else{
  if(p.slot=='eng'&&!!p.ev!==!!parts[test.gear.eng]?.ev){
   if(p.ev){delete test.gear.nos;if(test.gear.box!='g9')fit(test,'g7');let big=p.kw>120&&frames[test.frame].batt>=72;fit(test,big?'b1':'b0');fit(test,big?'u1':'u0')}
   else{if(test.gear.box!='g9')fit(test,'g0');delete test.gear.bat;delete test.gear.ecu}
  }
  fit(test,p.id)
 }
 return `<div class="caption">${p.drive?'搭配初始动力预估 · 车架不含动力和变速箱':p.slot=='eng'&&p.ev&&!parts[car().gear.eng]?.ev?'预估按'+(test.gear.box=='g9'?'电驱 4AT':'固定齿比')+'、'+parts[test.gear.bat].name+'、'+parts[test.gear.ecu].name+' 计算。':'安装后预估 · 对比当前配置'}</div>${stats(test,car())}${p.slot=='nos'?'<small>'+L('性能预估不含氮气加速。','Estimates exclude nitrous.')+'</small>':''}${p.ev&&estimate(test)?.kw<p.kw-1?'<small class="warning">当前预估受电池或电控限制。充分发挥高功率电机需支持 72 kWh 电池的车架、蓝芯 72 和矢量 260。</small>':''}`
}
const groups={eng:'动力',box:'变速箱',ev:'电池与电控',ch:'底盘件',frame:'车架'};
function storePage(){
 let list=group=='frame'?frames.slice(1):Object.values(parts).filter(p=>group=='ch'?lowerParts.includes(p.slot):group=='ev'?['bat','ecu'].includes(p.slot):group==p.slot);
 let p=list.find(p=>p.id==selected)||list[0];selected=p.id;
 let owned=p.drive?save.cars.some(c=>c.frame==p.id):false,block=p.drive?'':reason(car(),p),cost=p.price,possible=!owned&&save.points>=cost;
 let installed=!p.drive&&car().gear[p.slot]==p.id;
 return screen('改装商店','parts market',`<div class="split"><div class="catalog">${list.map(v=>{
  let own=v.drive?save.cars.some(c=>c.frame==v.id):Object.values(save.items).filter(x=>x.part==v.id).length;
  return btn(`<span><b>${v.name}${v.pack?' <i class="modTag">MOD</i>':''}</b><small>${v.drive?'车架':v.id=='g9'?'变速箱 · 电驱优先':slots[v.slot]}　${own?v.drive?'已拥有':'持有 '+own:'未解锁'}</small></span><span class="${v.price>save.points?'subtle':'good'}">${v.price?'P '+fmt(v.price):'基础件'}</span>`,'choose:'+v.id,'item '+(v==p?'active':''))
 }).join('')}</div><div class="stack">${panel(`<div class="row"><h3>${p.name}</h3>${tag('P '+fmt(cost))}</div><p>${itemInfo(p)}</p>${block?`<p class="warning">当前车无法安装 · ${block}</p>`:previewPart(p)}
 ${installed?'<small>当前车已安装此型号</small>':''}${!p.price?btn('前往库存','inventory','primary'):btn(owned?'已拥有':possible?'购买'+(p.drive?'车架':'零件'):'还需 '+fmt(cost-save.points)+' 积分','buy','primary',!possible)}
 ${possible&&p.price&&!p.drive&&!block?btn('购买并安装','buyFit'):''}${btn('管理库存','inventory','ghost')}`)}
 <p>${group=='frame'?'新车架配原厂悬挂、制动与轮胎。请从库存调入动力和变速箱。':'按件入库，已装零件需先拆下才可移装。拆装与调校免费。'}</p></div></div>`,tabs(Object.values(groups),Object.keys(groups).indexOf(group),'group'))
}
function inventory(){
 let c=car(),e=parts[c.gear.eng],ids=Object.keys(save.items).filter(id=>!owner(id)),p=parts[c.gear.box];
 return screen('零件管理','inventory',`<div class="split">${panel(`<h3>${frames[c.frame].name} · 已安装</h3>${Object.keys(slots).filter(k=>e?.ev||!['bat','ecu'].includes(k)).map(k=>{
  let part=parts[c.gear[k]];return `<div class="line"><span>${slots[k]}　<b>${part?.name||'空位'}</b></span>${part?btn('拆下','remove:'+k):btn('去商店','shopSlot:'+k)}</div>`
 }).join('')}${stats(c)}${btn('返回车库','garage')}`)}
 ${panel(`<h3>可用库存 · ${ids.length}</h3>${ids.map(i=>{
  let it=save.items[i],p=parts[it.part],block=reason(c,p);
  return `<div class="line"><div><b>${p.name}</b>　${tag(slots[p.slot])}<br><small>编号 ${pad(i,3)} · 磨损 ${round(max(0,...Object.values(it.wear)))}%</small>${block?`<p class="warning">${block}</p>`:''}</div><div class="row">${p.price?btn('出售','sell:'+i,'ghost'):''}${btn('安装','fit:'+i,'',!!block)}</div></div>`
 }).join('')||'<p>暂无闲置零件</p>'}${btn('浏览商店','store','primary')}<p>切换燃油与电机时，系统会把不兼容的零件卸回库存。电驱需电池和电控，可选固定齿比或电驱 4AT。</p>`)}</div>`)
}
const repairCost=x=>ceil((x||0)*5);
function repairPage(){
 let c=car(),d=c.damage,ev=parts[c.gear.eng]?.ev;
 let total=Object.values(d).reduce((s,v)=>s+repairCost(v),0);
 return screen('维修工位','service bay',`<div class="split">${panel(Object.entries(dNames).filter(([k])=>!((ev&&['turbo','clutch'].includes(k))||(!ev&&['bat','ecu'].includes(k))||k=='turbo'&&!parts[c.gear.eng]?.turbo)).map(([k,name])=>`<div class="line"><span>${ev&&k=='eng'?'电机':name}　<b>${(d[k]||0).toFixed(1)}%</b></span>${btn(d[k]?'维修 · P '+repairCost(d[k]):'完好','repair:'+k,'',!d[k]||save.points<repairCost(d[k]))}</div>`).join(''))}
 ${panel(`<h3>${frames[c.frame].name}</h3>${c.crush?.some(x=>x>0)?'<div class="impactGrid">'+[L('车头','Front'),L('车尾','Rear'),L('左侧','Left'),L('右侧','Right')].map((label,i)=>metric(label,round(c.crush[i]),'%')).join('')+'</div><small>'+L('修复车架同时恢复变形面板与漆面。','Frame repair also restores panels and paint.')+'</small>':''}<p>显示各部件损伤比例。损伤达到阈值将导致降功率、漏气、卡挡或无法移动。高温时尽快收油降温。</p><p class="warning">${faults({damage:d,q:{ev}}).join(' · ')||'暂无故障'}</p>${btn('全部修复 · P '+fmt(total),'repair:all','primary',!total||save.points<total)}${btn('免费基础维修','repair:free')}<small>每项损伤降至 35% 以内，恢复基本行驶能力。</small>${btn('回到车库','garage','ghost')}`)}</div>`)
}
