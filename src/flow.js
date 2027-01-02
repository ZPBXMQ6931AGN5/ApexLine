// UI state and transaction boundaries
let openingHill=false;
const dataPages={home,track:trackPage,garage,inventory,fix:repairPage,store:storePage,tune:tunePage,school,brief,settings};
function renderUI(preserve=false){
 let top=preserve?ui.querySelector('.screen')?.scrollTop:0;
 syncLanguage();dirty=true;document.documentElement.style.setProperty('--scale',opts.ui);assignment=null;
 ui.innerHTML=tr(dataPages[page]?header()+dataPages[page]():page=='drive'?(race.mode=='school'?lessonBox():''):page=='pause'?pausePage():page=='results'?results():page=='lessonEnd'?lessonEnd():'');
 if(top&&ui.querySelector('.screen'))ui.querySelector('.screen').scrollTop=top;
 if(page=='tune'&&$('curve'))chart();if($('resolution'))$('resolution').textContent=resolutionText();
 if($('rate')&&benchText)$('rate').textContent=tr(benchText);
 drawControls();
 if(!race)ctx.clearRect(0,0,W,H);
 if(page=='drive')document.activeElement?.blur()
}
function go(next){
 if(race&&page=='settings'&&next!='settings')return pause(true);
 if(next=='settings')previous=page;
 if(next=='store'){group='eng';selected=null}
 if(next=='tune')tune=copy(car());
 if(next=='track'&&page=='home'&&mode=='pass'&&!openingHill)mode='single';
 if(next=='track'&&!save.seen){save.seen=true;persist()}
 if(next=='garage'||next=='home')showAngle=.825;
 section=0;page=next;renderUI()
}
function leaveRace(){
 if(race&&!race.practice&&!race.over)commitDamage();if(dirtySettings){persist();dirtySettings=false}
 race=null;paused=false;clearInput();touch.innerHTML='';ctx.clearRect(0,0,W,H);resize()
}
function commitDamage(){if(race&&!race.practice){car().damage={...race.me.damage};car().crush=race.me.crush.slice();car().tireWear=race.me.wheels.map(w=>w.wear);wearOut(car());persist()}}
function begin(id,runMode=mode,c=car()){
 if(!licensed(id))return toast(L('请先解锁这条赛道。','Unlock this circuit first.'));
 if(runMode=='endurance'&&!enduranceEligible(roads[id]))return;
 if(needed(c))return toast(needed(c));
 if(max(0,...Object.values(c.damage))>=99.9&&['eng','body','box','bat','ecu'].some(k=>c.damage[k]>=99.9)){
  toast('无法移动，请先维修');return go('fix')
 }
 clearInput();paused=false;let train=runMode=='school';
 race=raceCreate(c,id,runMode,opts.difficulty,isMobile,train?{...assists,autoClutch:lesson!=2}:opts.a,runMode=='drag'?save.strip:runMode=='endurance'?save.enduro:save.stage);
 race.me.sens=opts.sens;
 if(runMode=='cup'&&!save.series){save.series={index:0,scores:{}};persist()}
 page='loading';ui.innerHTML=touch.innerHTML='';$('loadingText').textContent=tr('加载赛道 · '+courseTitle(race.road));loadbox.style.display='grid';
 let active=race;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(race!==active)return;
  buildWorld(race.road);page='drive';resize();renderUI();last=mark=performance.now();framesSince=0;acc=0;loadbox.style.display='none';dirty=true
 }))
}
function pause(on){
 if(!race||race.over||!['drive','pause','settings'].includes(page))return;
 paused=on;clearInput();page=on?'pause':'drive';
 if(!on){last=mark=performance.now();framesSince=0;acc=0;race.me.a=race.mode=='school'?race.me.a:{...opts.a,steering:opts.steering};race.me.sens=opts.sens}
 renderUI()
}
function pausePage(){
 let b=race.me;
 return `<div class="backdrop"><div class="pop stack"><div class="eyebrow">paused</div><h2>比赛暂停</h2><p>${courseTitle(race.road)}　${clock(race.time)}　${diffNames[race.diff]}</p>${btn('继续驾驶','resume','primary')}${race.road.stint&&b.lap+1<race.road.laps&&!b.pitting?btn(race.pitCall?L('取消进站','Cancel pit stop'):L('预约进站 · 10 秒','Request pit stop · 10 s'),'pitCall'):''}${btn('本场重试','retry')}${btn('车辆复位 · +3 秒','respawn')}<div class="screenToggles">${deckButton()}${fullButton(true)}</div>${btn('设置与键位','settings')}${btn(race.mode=='school'?'返回学校':'返回主页','abandon','ghost')}<small>${race.practice?'本场不保留车损。':'退出或重试将保留本场车损。'}</small></div></div>`
}
const dragMoney=(pos,d,n)=>round(([112,168,195][n]+(pos==1?106:0))*factors[d]);
function slipDetails(r){
 const b=r.me,d=r.drag,o=r.field[1];
 let t=v=>v?clock(v):'—';
 return `<div class="slipDetails">${line(L('起步反应','Reaction'),d.early?L('抢跑 · +0.5 s','Early · +0.5 s'):t(d.reaction))}
 ${line('60 ft',t(d.sixty))}${line('0–'+spd(100)+' '+sUnit(),t(d.hundred))}
 ${line(L('冲线速度','Trap speed'),b.trap?spd(b.trap)+' '+sUnit():'—')}
 ${line(L('对手成绩','Rival'),o.finished?t(o.done):shortDist(o.s)+' / '+shortDist(r.road.finish))}</div>`
}
function finish(){
 let r=race;if(r.settled)return;r.settled=true;
 let b=r.me,key=eventKey(r.mode,r.origin??r.id,r.variant),first=!save.wins[key],items={},points=0,win=r.over=='finish',series=null;
 if(r.trial){
  let good=win&&b.finished&&b.cp===r.road.nCP+1;
  result=good?awardTrial(r):{items:{},points:0,rank:0,record:false};
  if(good)persist();
  page='results';clearInput();renderUI();return
 }
 if(!r.practice){
  if(win){
   if(r.drag){points=dragMoney(r.pos,r.diff,r.variant);items[L('直线竞速','Drag')]=points}
   else [items,points]=payout(r.pos,b.overtakes,b.clean,b.fast<=min(...r.field.map(x=>x.fast)),first,r.diff);
   if(r.road.stint){let bonus=round((r.road.finish/1000)*55*factors[r.diff]);items[L('耐力里程','Endurance distance')]=bonus;points+=bonus}
   if(r.passes){let extra=min(6,r.passes)*25;items[L('无碰撞超车','Clean traffic passes')+' × '+min(6,r.passes)]=extra;points+=extra}
   save.wins[key]=(save.wins[key]||0)+1;save.races++;
   save.best[key]=min(save.best[key]||Infinity,eventTime(r)+r.penalty);
   if(r.mode=='cup'){
    let s=save.series;
    let order=r.field.slice(1).sort((a,b)=>Number(b.alive)-Number(a.alive)||a.done-b.done||b.s-a.s);order.splice(r.pos-1,0,b);
    order.forEach((o,j)=>s.scores[o.name]=(s.scores[o.name]||0)+(o.alive?[15,12,10,8,6,4,2,1][j]:0));
    series=copy(s);s.index++;
    if(s.index==tour.length){
     let place=Object.values(s.scores).filter(x=>x>s.scores['你']).length+1;
     items['赛季第 '+place+' 名']=place==1?2400:1200;points+=place==1?2400:1200;save.series=null
    }
   }
  }else if(r.over=='busted'){points=-min(230,save.points);items['拦截罚款']=points}
  save.points=max(0,save.points+points);commitDamage()
 }
 result={items,points,series};page='results';clearInput();renderUI()
}
function results(){
 let r=race,b=r.me,{points,items,series}=result;
 if(r.trial)return trialResults(r,result);
 let name=r.over=='lane'?L('压越中线 · 判负','Lane violation · DQ'):r.over=='finish'?r.practice?'练习完成':r.pos==1?'夺得冠军':'完赛 · 第 '+r.pos+' 名':r.over=='dnf'?(b.damage.body>=99.9?L('DNF · 车体损毁','DNF · Crash damage'):'DNF · 车辆故障'):'警察截停';
 return `<div class="backdrop"><div class="pop stack"><div class="eyebrow">${courseTitle(r.road)}${r.drag?' · '+shortDist(r.road.finish):r.road.stint?L(' · 耐力赛',' · Endurance'):''} / results</div><h2>${name}</h2>
 <div class="spread"><b>${clock(eventTime(r)+r.penalty)}</b><small>已行驶 ${km(b.metres)}${r.drag||r.road.point?'':'　最快圈 '+clock(b.fast)}　罚时 +${r.penalty}s</small></div>
 ${sectorResults(r)}
 ${r.drag?slipDetails(r):`<div class="spread driftSummary"><span>${L('有效漂移','Clean drifts')}　<b>${b.slide.caught}</b></span><span>${L('最长漂移','Longest slide')}　<b>${shortDist(b.slide.best)}</b></span></div>`}
 ${r.field.some(o=>o!==b&&!o.alive)?line(L('退赛对手','Retired'),r.field.filter(o=>o!==b&&!o.alive).map(o=>tr(o.name)).join(' · ')):''}
 ${r.road.stint?line(L('完成圈数 / 进站次数','Laps / stops'),b.lap+' / '+(b.stops||0)):''}
 ${r.mode=='practice'&&r.open?line(L('无碰撞超车','Clean traffic passes'),r.passes):''}
 <div>${r.practice?'<p>练习不计积分与车损</p>':Object.entries(items).map(([k,v])=>line(k,(v>0?'+':'')+v)).join('')+line('改装积分',`<em>${points>=0?'+':''}${fmt(points)}</em>`)}</div>
 ${series?`<h3>${save.series?'赛季累计':'锦标赛总分'}</h3><p>${Object.entries(series.scores).sort((a,b)=>b[1]-a[1]).map(([n,p])=>n+' '+p).join('　')}</p>`:''}
 <div class="row">${series&&save.series?btn('下一站','nextCup','primary'):btn('再次挑战','retry','primary')}${btn('维修','finishFix')}${btn('选择赛事','finishTrack')}${btn('回库','finishGarage')}</div></div></div>`
}
function chooseBuy(fitNow){
 let frame=group=='frame',p=frame?frames[selected]:parts[selected],cost=p.price;
 if(!cost||save.points<cost||frame&&save.cars.some(c=>c.frame==p.id))return;
 ask('确认购买',`<p>${p.name}　${fitNow?'购买并安装':'购买'}<br>改装积分 ${fmt(save.points)} → ${fmt(save.points-cost)}</p>`,()=>{
  if(save.points<cost)return;
  save.points-=cost;
  if(frame){
   let c=makeCar(p.id);delete c.gear.eng;delete c.gear.box;c.refs={};
   for(let k of chassis)c.refs[k]=acquire(k+'0');save.cars.push(c);save.active=save.cars.length-1
  }else{let i=acquire(p.id);if(fitNow)install(car(),i)}
  persist();toast(frame?'新车架已入库':fitNow?'已安装':'零件已放入库存');
  if(frame)go('garage');else renderUI(true)
 })
}
function recoverCar(){
 const first=save.cars[0];save.active=0;
 for(let k of Object.keys(first.gear))detach(first,k);
 for(let id of [1,3,5,6,7]){
  let other=owner(id);if(other)detach(other,parts[save.items[id].part].slot);install(first,id)
 }
 first.drive='FWD';first.t=stockTune();
 for(let k of Object.keys(first.damage))first.damage[k]=min(35,first.damage[k]);if(first.crush)first.crush=first.crush.map(x=>min(x,35));wearOut(first);persist();go('garage')
}
function action(code){
 const [act,v]=code.split(':'),j=+v,c=car();
 if(act=='ok'||act=='cancel'){cancelEdit();let callback=question;modal.close();question=null;if(act=='ok')callback?.();return}
 if(dataPages[act])return go(act);
 if(act=='back'){
  if(page=='settings')return race?pause(true):go(previous=='settings'?'home':previous);
  return go(['fix','inventory'].includes(page)?'garage':page=='brief'?'school':'home')
 }
 switch(act){
  case 'lang':opts.lang=j;break;
  case 'fullscreen':return toggleFull();
  case 'deck':return flipDeck();
  case 'touchLayout':clearInput();opts.buttons=!!j;break;
  case 'touchPref':return chooseTouch(j);
  case 'padLayout':opts.padLayout=j;break;
  case 'padCheck':return padCheck();
  case 'padSetup':return openPadEdit();
  case 'padStyle':case 'teach':case 'padStop':case 'padSave':case 'padDefault':return editPad(act,j);
  case 'openPass':mode='pass';openingHill=true;go('track');openingHill=false;return;
  case 'hill':save.hill=j;save.stage=0;break;
  case 'stageRun':save.stage=j;break;
  case 'hillTraffic':case 'practiceTraffic':opts[act]=j;break;
  case 'rewardHelp':{
   modal.innerHTML=tr(`<h2>${L('跑山积分','Mountain rewards')}</h2><div class="stack">
   ${line(L('赛段完赛','Stage finish'),'+'+trialBase(sectorRoad(roads[save.hill],save.stage))+' P')}
   ${line(L('开放道路完赛','Open road finish'),'+50 P')}
   ${line(L('各路况首次完赛 / 刷新纪录','First finish / new best'),'+250 / +90 P')}
   ${line(L('金牌 / 银牌 / 铜牌','Gold / Silver / Bronze'),'+160 / +90 / +45 P')}
   ${line(L('无碰撞、不压路肩、不复位','No impacts, shoulder use or resets'),'+70 P')}
   ${line(L('无碰撞超越同向车辆，最多四辆','Clean passes, up to four'),'+25 P × 4')}
   <small>${L('用时包含复位罚时。完赛才结算，奖牌只取本场最高档。积分可用于商店和维修。','Resets add time. Only finished runs pay out. The highest medal earned on this run counts. Spend credits on parts and repairs.')}</small>${btn(L('知道了','Got it'),'cancel','primary')}</div>`);
   question=null;modal.showModal();return
  }
  case 'nextRun':{
   if(!race?.trial||!race.settled||race.over!='finish')return;
   let keys=Object.keys(passes).map(Number),id=race.id;
   save.stage=(race.road.index+1)%3;
   save.hill=save.stage?id:keys[(keys.indexOf(id)+1)%keys.length];
   leaveRace();mode='pass';persist();return go('track')
  }
  case 'pitCall':togglePit();return renderUI();
  case 'strip':if(lengths[j])save.strip=j;break;
  case 'enduro':if(endurLaps[j])save.enduro=j;break;
  case 'unlock':{
   const cost=unlockCost(j);if(!cost||licensed(j)||save.points<cost)return;
   return ask(L('解锁进阶赛道','Unlock circuit'),`<p>${routeCode(j)}　${roads[j].name}</p>${line('改装积分',fmt(save.points)+' → '+fmt(save.points-cost))}<small>${L('一次解锁，单场、练习和耐力赛通用。','Unlock once for Races, Practice and Endurance.')}</small>`,()=>{
    if(licensed(j)||save.points<cost)return;
    save.points-=cost;if(j<16)save.unlocked.push(j);else (save.modLicenses??={})[mapSpecs.get(j).key]=true;save.track=j;persist();renderUI();toast(L('赛道已解锁','Circuit unlocked'))
   })
  }
  case 'mapPage':{
   let choice=pageTracks(j,mode=='endurance')[0];if(choice){save.track=choice.id;delete save.lastRoute}break
  }
  case 'route':if(roads[j]){save.track=j;delete save.lastRoute}break;
  case 'mode':if(!raceModes[j])return;mode=raceModes[j];if(mode=='endurance'&&!enduranceEligible(roads[save.track]))save.track=0;break;
  case 'resetCup':return ask('重置锦标赛','本赛季积分和站次将清零，已获得的改装积分保留。',()=>{save.series=null;persist();renderUI()});
  case 'start':return begin(j);
  case 'pick':save.active=j;break;
  case 'drive':c.drive=frames[c.frame].drive[j];break;
  case 'paint':c.paint=paints[j];break;
  case 'frames':go('store');group='frame';selected=null;break;
  case 'shopSlot':go('store');group=lowerParts.includes(v)?'ch':['bat','ecu'].includes(v)?'ev':v;break;
  case 'group':group=Object.keys(groups)[j];selected=null;break;
  case 'choose':selected=group=='frame'?j:v;break;
  case 'buy':case 'buyFit':return chooseBuy(act=='buyFit');
  case 'recover':return ask('恢复基础配置','将初始零件从其他车架调回逐风 GT，恢复原厂调校和基本行驶能力。现有零件保留在库存中。',recoverCar);
  case 'remove':detach(c,v);break;
  case 'fit':{
   let p=parts[save.items[j].part];
   return ask('安装 '+p.name,`<p>${itemInfo(p)}</p>${previewPart(p)}<p>替换件退回库存，新件相关调校恢复原厂值。</p>`,()=>{if(install(c,j)){persist();renderUI(true);toast('安装完成')}else toast('零件不兼容')})
  }
  case 'sell':{
   let item=save.items[j],p=parts[item.part],price=floor(p.price*.52*(1-max(0,...Object.values(item.wear))/130));
   return ask('出售 '+p.name,`折价回收可获得 ${fmt(price)} 改装积分。`,()=>{if(!owner(j)&&p.price){save.points+=price;delete save.items[j];persist();renderUI(true)}})
  }
  case 'repair':{
   let all=v=='all'||v=='free',cost=0,nd={...c.damage};
   for(let k of Object.keys(nd))if(all||k==v){
    if(v!='free')cost+=repairCost(nd[k]);nd[k]=v=='free'?min(35,nd[k]):0
   }
   if(cost<=save.points){c.damage=nd;if(all||v=='tyre')c.tireWear=c.tireWear?.map(x=>min(x,nd.tyre||0));if(all||v=='body')c.crush=(c.crush||[]).map(x=>min(x,nd.body||0));save.points-=cost;wearOut(c);toast('维修完成')}break
  }
  case 'section':if(page=='tune'&&section==1&&tune&&ratiosError())return toast(ratiosError());section=j;break;
  case 'diffMode':case 'stage':case 'rubber':case 'preset':case 'applyTune':case 'defaultTune':case 'smooth':case 'tryout':return tuneAction(act,v);
  case 'lesson':return lessonStart(j);
  case 'nextBrief':if(++lessonStep>=2)return completeLesson();break;
  case 'skipLesson':leaveRace();return go('school');
  case 'diff':opts.difficulty=j;break;
  case 'officialRace':{
   let p=packs.find(v=>v.official&&v.slot);
   if(!race&&p){
    mode='single';save.track=p.tracks[0].card.id;delete save.lastRoute;
    persist();return go('track')
   }
   return
  }
  case 'modFolder':return pickMods();
  case 'modRefresh':return pickMods(true);
  case 'modToggle':return toggleMod(j);
  case 'modClear':return clearMods();
  case 'radio':
   if(Number.isInteger(j)&&j>=0&&j<=radioList.length){
    opts.radio=j;radioPlay(j?j-1:radioRun?.index??0)
   }
   break;
  case 'nextTrack':{
   let n=((radioRun?.index??max(0,opts.radio-1))+1)%radioList.length;
   if(!n&&radioUnavailable)n=1;
   if(opts.radio)opts.radio=n+1;
   radioPlay(n);break
  }
  case 'steering':if([0,1,2].includes(j))opts.steering=j;break;
  case 'mapSetting':opts.map=j;break;
  case 'camera':opts.camera=j;break;
  case 'unit':opts.unit=j;break;
  case 'quality':opts.quality=j;autoLevel=isMobile?0:2;resize();break;
  case 'toggle':if(v.startsWith('a.'))opts.a[v.slice(2)]=!opts.a[v.slice(2)];else opts[v]=!opts[v];break;
  case 'bind':assignment=v;toast('请按新键');return;
  case 'defaultKeys':opts.keys={...defaultKeys};break;
  case 'export':return download();
  case 'import':return $('import').click();
  case 'erase':return ask('清空进度','清空所有车库、积分、成绩与设置。建议先导出存档。',()=>{
   save=fresh();opts=save.settings;try{localStorage.removeItem(persistKey);localStorage.removeItem(backupKey)}catch{}persist();mode='single';resize();go('home')
  });
  case 'bench':return benchmark();
  case 'retry':{
   let r=race;leaveRace();if(r.mode=='school')return lessonStart(lesson);
   return begin(r.origin??r.id,r.mode,r.practice?r.me.c:car())
  }
  case 'abandon':{let p=race.mode=='school'?'school':'home';leaveRace();return go(p)}
  case 'respawn':resetAction(true);return pause(false);
  case 'resume':return pause(false);
  case 'finishFix':case 'finishGarage':case 'finishTrack':case 'nextCup':leaveRace();return go(act=='finishFix'?'fix':act=='finishGarage'?'garage':'track');
 }
 persist();renderUI(!['mode','section','group'].includes(act))
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-act]');if(b&&!b.disabled&&!testing)action(b.dataset.act)});
document.addEventListener('input',e=>{
 let el=e.target;if(el.id=='paint'){car().paint=el.value;dirty=true;persist();return}
 if(!el.dataset.slide)return;
 let [a,k]=el.dataset.slide.split('.'),v=+el.value;el.nextElementSibling.textContent=v+' '+el.dataset.unit;
 if(a=='t')return changeTune(k,v);if(a=='v')opts.vol[k]=v;else opts[k]=v;
 if(['ui','scale','distance'].includes(k)){resize();if($('resolution'))$('resolution').textContent=resolutionText()}
 persist()
});
document.addEventListener('change',e=>{
 let el=e.target,k=el.dataset.num;if(k){let value=+el.value||0;changeTune(k,value)}
});
modal.oncancel=()=>{cancelEdit();question=null};
