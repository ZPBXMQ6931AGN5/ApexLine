// Targets in seconds. A starter car can reach silver, with gold rewarding
// a faster line or an upgraded powertrain. Each road condition has its own PB.
const goldTime={3:[196,71,142],6:[123,70,94],7:[92,79,97],9:[94,120,147]};
const medalPay=[0,45,90,160],replayStep=4;
const trialKey=(id,index)=>id+'-'+index;
const trialTable=open=>open?save.openBest:save.hillBest;
const trialBase=r=>10*round(.009*r.lapLen);
function trialTargets(id,index,open){
 let t=goldTime[id][index]+(open?2:0);
 return [Infinity,ceil(t*1.34),ceil(t*1.14),t]
}
function medalRank(t,targets){
 if(t>0)for(let i=3;i>=1;i--)if(round(t*1000)<=targets[i]*1000)return i;
 return 0
}
function validGhost(key,g,s){
 if(!/^[01][3679]-[0-2]$/.test(key)||!g||![0,1,2].includes(g.frame)||!Array.isArray(g.samples))return false;
 let time=(key[0]==='1'?s.openBest:s.hillBest)[key.slice(1)],a=g.samples;
 let [, ,start,end]=passes[+key[1]][+key[3]];
 if(!time||a.length!==4*(ceil((end-start)/replayStep)+1)||a[0]!==0||a.at(-4)!==round(time*1000))return false;
 for(let i=0;i<a.length;i+=4){
  if(!Number.isSafeInteger(a[i])||i&&a[i]<=a[i-4]||
    !Number.isInteger(a[i+1])||abs(a[i+1])>2500||!Number.isInteger(a[i+2])||abs(a[i+2])>3142||![0,1,2].includes(a[i+3]))return false
 }
 return true
}
function startTrial(r){
 let {road,id,open}=r,key=trialKey(id,road.index),slot=Number(open)+key;
 let best=trialTable(open)[key],pb=save.ghosts[slot],goals=trialTargets(id,road.index,open);
 let goal=min(3,medalRank(best,goals)+1);
 let shell=pb?makeCar(pb.frame):null;
 if(shell)shell.paint='#5df5ea';
 r.trial={key,slot,best,pb,shell,goals,goal,samples:[0,0,0,0],delta:null}
}
// Sample the first crossing of each distance marker. A six-minute run and
// a three-minute run occupy the same space. Penalties count on both clocks.
function recordTrial(r){
 let {road,me:b,trial:t}=r,a=t.samples,time=r.time+r.penalty;
 let n=a.length/4,last=ceil(road.lapLen/replayStep),s=road.start+min(n*replayStep,road.lapLen);
 if(n>last||b.s<s||b.s<=b.prevS)return;
 let frac=sat((s-b.prevS)/(b.s-b.prevS)),x=mix(b.prevX,b.x,frac),h=b.prevH+ang(b.h-b.prevH)*frac;
 let ms=round(1000*(n===last?time:time-DT*(1-frac)));
 a.push(ms,round(x*100),round(ang(h)*1000),b.branch);
 if(t.pb)t.delta=(ms-t.pb.samples[4*n])*.001
}
function replayAt(r,seconds){
 let {road,trial:t}=r,a=t.pb.samples,ms=seconds*1000;
 if(ms<=0||ms>=a.at(-4))return;
 let lo=0,hi=a.length/4-1;
 while(lo+1<hi){let mid=(lo+hi)>>1;if(a[mid*4]<=ms)lo=mid;else hi=mid}
 let i=lo*4,span=a[i+4]-a[i];
 if(span>1200&&lo>0)return;
 let u=(ms-a[i])/span;
 function point(n){
  let s=road.start+min(n*replayStep,road.lapLen),j=4*n,branch=a[j+3],p=road.sample(s,branch);
  return {pos:road.pos(s,a[j+1]*.01,.026,branch),h:p.h+a[j+2]*.001,s}
 }
 // Interpolate world positions so a change of ramp coordinates cannot
 // throw the replay car across a lane when the two paths separate.
 let q=point(lo),z=point(hi),s=mix(q.s,z.s,u),p=road.sample(s,a[i+(u>.5?7:3)]);
 return {s,pos:blend(q.pos,z.pos,u),h:q.h+ang(z.h-q.h)*u,p}
}
function awardTrial(r){
 let {me:b,trial:t,open}=r,time=r.time+r.penalty,items={},rank=medalRank(time,t.goals);
 let record=!t.best||time<t.best;
 items[L('赛段完赛','Stage finish')]=trialBase(r.road);
 if(!t.best)items[L('首次完赛','First finish')]=250;
 else if(record)items[L('刷新个人最佳','Beat personal best')]=90;
 if(rank)items[L('计时奖牌','Time medal')]=medalPay[rank];
 if(b.clean&&!r.penalty)items[L('干净驾驶','Clean driving')]=70;
 if(open)items[L('开放道路','Open road')]=50;
 if(r.passes)items[L('无碰撞超车','Clean passes')+' × '+min(r.passes,4)]=25*min(r.passes,4);
 if(record){
  trialTable(open)[t.key]=time;
  let g={frame:b.c.frame,samples:t.samples};
  if(validGhost(t.slot,g,save))save.ghosts[t.slot]=g;
  else delete save.ghosts[t.slot]
 }
 let points=Object.values(items).reduce((a,v)=>a+v,0);
 save.hillRuns++;save.points+=points;
 return {items,points,rank,record}
}
function trafficLabel(id){
 return !openRoad(id)?L('封闭赛道','Closed circuit'):opposingTraffic(id)?L('双向车流','Two-way traffic'):L('同向车流','One-way traffic')
}
function trafficPicker(pref,id){
 return tabs([L('封闭道路','Closed road'),trafficLabel(id)],opts[pref],pref)
}
function medalName(n){return L(['完赛','铜牌','银牌','金牌'][n],['Finish','Bronze','Silver','Gold'][n])}
function medalIcon(n){
 return `<svg class="award medal${n}" viewBox="0 0 28 32" aria-hidden="true"><path d="M2 1h8l10 15-6 4Z M18 1h8L14 20l-5-7Z" fill="currentColor" opacity=".62"/><circle cx="14" cy="20" r="11" fill="currentColor"/><circle cx="14" cy="20" r="8.6" stroke="#0d18284d" fill="none" stroke-width="1.4"/><path d="m14 13.4 2 4.3 4.8.7-3.6 3.3.9 4.6-4.1-2.2-4.1 2.2.9-4.6-3.6-3.3 4.8-.7Z" fill="#172332"/></svg>`
}
function medalRow(goals,rank){
 return '<div class="medals">'+[3,2,1].map(n=>`<div class="medal${n} ${rank>=n?'earned':''}">${medalIcon(n)}<span><b>${medalName(n)} ${rank>=n?'✓':''}</b><strong>${clock(goals[n]).slice(0,5)}</strong></span></div>`).join('')+'</div>'
}
function trialResults(r,res){
 let {trial:t,road,me:b}=r,time=r.time+r.penalty,done=r.over==='finish'&&res.points>0;
 let title=!done?L('未完赛','Did not finish'):res.record?L('赛段新纪录','Personal best'):L('赛段完成','Stage complete');
 let delta=t.best?time-t.best:null;
 let ref=delta!=null&&done?`<b class="${delta<=0?'good':'warning'}">${delta>0?'+':''}${delta.toFixed(2)} s</b>`:L('赛段最佳','Stage best');
 let rank=res.rank,goal=rank<3?t.goals[rank+1]:null;
 let chase=goal&&done?L('距','To ')+medalName(rank+1)+'　'+(time-goal).toFixed(2)+' s':L('有效漂移','Clean drifts')+'　'+b.slide.caught;
 return `<div class="backdrop"><div class="pop stack hillFinish"><div class="eyebrow">${L(road.sectionName,road.sectionEN)} / ${r.open?L('开放道路','Open road'):L('封闭道路','Closed road')}</div>
 <div class="spread"><h2>${title}</h2><b class="good">+ ${fmt(res.points)} P</b></div>
 <div class="spread stageScore"><strong>${clock(time)}</strong><div>${ref}<small>${clock(trialTable(r.open)[t.key])}</small></div></div>
 ${medalRow(t.goals,rank)}
 <div class="spread"><small>${chase}</small><small>${L('罚时','Penalty')} +${r.penalty}s　${L('最长漂移','Longest slide')} ${shortDist(b.slide.best)}</small></div>
 ${done?'<div class="runEarn">'+Object.entries(res.items).map(([k,v])=>line(k,'+'+v)).join('')+'</div>':'<p>'+L('通过全部检查点并完赛才能获得积分。','Finish through every checkpoint to earn credits.')+'</p>'}
 <div class="spread"><small>${L('本场不保留车损','Damage resets after each run')}</small><b>${L('积分余额','Balance')}　${fmt(save.points)} P</b></div>
 <div class="row">${btn('再次挑战','retry','primary')}${done?btn(L('下一赛段','Next stage'),'nextRun'):''}${btn(L('赛段列表','Stages'),'finishTrack')}${btn('回库','finishGarage')}</div></div></div>`
}
