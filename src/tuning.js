// TUN / CHS. Unsaved changes remain on a separate car.
function slide(k,v,lo,hi,step,label,unit='',hint=''){
 return `<label class="control"><span>${label}</span><input type="range" aria-label="${label}" min="${lo}" max="${hi}" step="${step}" value="${v}" data-slide="${k}" data-unit="${unit}"><output>${v} ${unit}</output>${hint?`<small>${hint}</small>`:''}</label>`
}
function dynoData(){
 let q=config(tune),e=q.e,t=q.t;
 return {q,e,t,maxY:e.cap*1.17}
}
function chart(){
 if(section!=0||!parts[tune?.gear?.eng]?.curve)return;
 let cv=$('curve');if(!cv)return;
 const {q,e,t,maxY}=dynoData();
 let a=cv.getContext('2d'),w=cv.width=960,h=cv.height=418,px=n=>70+(n-e.idle)/(e.red-e.idle)*(w-108),py=y=>h-52-y/maxY*(h-80);
 a.lineWidth=1.7;a.font='22px Arial';a.fillStyle='#aab9c9';a.textAlign='right';
 for(let j=0;j<=5;j++){
  let v=round(maxY*j/5);a.fillText(v,55,py(v)+7);a.strokeStyle='#293949';a.beginPath();a.moveTo(70,py(v));a.lineTo(w-39,py(v));a.stroke()
 }
 a.textAlign='center';
 for(let [n] of e.curve){a.fillText(n,px(n),h-14);a.fillRect(px(n),h-52,1,7)}
 for(let j=0;j<3;j++){
  a.strokeStyle=['#8296aa','#ff6d2c','#67e2d4'][j];a.lineWidth=j?5:3;
  a.setLineDash(j?[]:[10,8]);a.beginPath();
  for(let i=0;i<=128;i++){let n=mix(e.idle,e.red,i/128),v=torque(q,n,j==0);a.lineTo(px(n),py(j==2?v*n/9550:v))}
  a.stroke()
 }
 for(let [n,v] of t.curve){a.beginPath();a.arc(px(n),py(v),9,0,TAU);a.fillStyle='#ff6c26';a.fill();a.strokeStyle='white';a.lineWidth=3;a.stroke()}
 let held=-1;
 function update(ev){
  let b=cv.getBoundingClientRect(),x=(ev.clientX-b.x)/b.width*w,y=(ev.clientY-b.y)/b.height*h;
  if(held==-1)held=sat(round((x-70)/(w-108)*7),0,7);
  changeTune('nm'+held,round((h-52-y)*maxY/(h-80)))
 }
 cv.onpointerdown=ev=>{cv.setPointerCapture(ev.pointerId);update(ev)};
 cv.onpointermove=ev=>{if(held!=-1&&cv.hasPointerCapture(ev.pointerId))update(ev)};
 cv.onlostpointercapture=()=>held=-1;
}
function refreshChart(){
 let cv=$('curve');if(!cv)return;
 // During a drag keep pointer capture and the original gesture state.
 let handlers=[cv.onpointerdown,cv.onpointermove,cv.onlostpointercapture];
 chart();[cv.onpointerdown,cv.onpointermove,cv.onlostpointercapture]=handlers
}
function ratiosError(){
 let {t}=tune;return !validRatios(t.ratios)||t.fd<2||t.fd>13?'各挡齿比须在 0.25–7.00 之间且逐挡递减，主减速比须为 2–13。':''
}
function stagePicker(e,t){
 let n=stageNo(e,t);
 let hints=['原厂曲线，适合长距离连续驾驶。','优先增强低中转速扭矩，适合频繁出弯。','提高中高转速输出，长上坡时留意温度。','强化高转速输出，长时间满负荷会加速热衰减与磨损。'];
 return tabs(stageNames,n,'stage')+'<small>'+(n<0?'自定义曲线 · 选择预设将覆盖本页未保存的修改。':hints[n]+(e.turbo?'　起压 '+t.threshold+' rpm · 迟滞 '+t.lag.toFixed(2)+' s':''))+'</small>'
}
function estimates(){
 let s=ratiosError();if(s)return `<p class="warning">${s}</p>`;
 let {e,t,q}=dynoData();
 let changes=estimate(tune)?.changes;
 let ceiling=e.ev?min(e.kw,q.ecu.max,min(q.bat.max,t.discharge)*q.ecu.eff*e.eff):0;
 return stats(tune,car())+(e.ev&&ceiling<e.kw-.5?'<small class="warning">当前电池、放电设置和电控将输出限制在约 '+round(ceiling)+' kW。高功率电机可搭配蓝芯 72 和矢量 260。</small>':'')+(changes?.length?`<small>零百测试升挡车速　${changes.map(spd).join(" / ")} ${sUnit()}</small>`:"")+(!e.ev&&t.curve.some(([n,v],j)=>v>e.curve[j][1]*1.06)?'<p class="warning">高于原厂安全区间，持续重负荷可能过热。</p>':'')
}
function changeTune(k,v){
 let {q,e,t}=dynoData();
 if(k.startsWith('nm')){
  let j=+k.slice(2),n=t.curve[j][0];t.curve[j][1]=sat(v,0,min(e.cap,floor(e.kw*9550/n)));$('nm'+j).value=t.curve[j][1];refreshChart()
 }else if(k.startsWith('gr'))t.ratios[+k.slice(2)]=v;
 else t[k]=v;
 let m=$('metrics');if(m)m.innerHTML=tr(estimates());
 if(section==0&&!e.ev&&$('stages'))$('stages').innerHTML=tr(stagePicker(e,t));
 if(section==1)for(let j=0;j<t.ratios.length;j++){
  $('v'+j).textContent=ratiosError()?'—':spd(vmax(q,j));
  $('s'+j).textContent=ratiosError()||j==t.ratios.length-1?'—':spd(shiftAt(q,j))
 }
}
function tunePage(){
 if(needed(car()))return screen('调校中心','workshop',panel(`<p>${needed(car())}，请先完成车辆整备。</p>${btn('打开零件管理','inventory','primary')}`));
 let {q,e,t}=dynoData(),g=q.g,stock=stockTune(e,g);
 let sl=(k,label,lo,hi,d,u,help)=>slide('t.'+k,t[k],lo,hi,d,label,u,help);
 let body='';
 if(section==0)body=e.ev?`<h3>电机与能量管理</h3><p>${e.name} · ${q.bat.kwh} kWh · ${q.ecu.max} kW 电控</p>
 ${sl('tor','扭矩限制',40,e.tor,1,'N·m','降低起步扭矩可减少湿地打滑。')}${sl('power','功率限制',30,e.kw,1,'kW','实际输出受电机、电池和电控共同限制。')}${sl('regen','回收强度',0,100,1,'%','控制松开油门后的减速和能量回收。')}${sl('discharge','放电上限',40,290,1,'kW','硬件上限 '+q.bat.max+' kW')}${sl('thermal','电池热限制',40,78,1,'°C','达到阈值开始限制放电功率。')}`:
 `<div class="spread"><h3>${e.name} · 发动机台架</h3>${btn('平滑曲线','smooth')}</div>
 <div id="stages" class="stack">${stagePicker(e,t)}</div>
 <small>灰色虚线 原厂　<em>橙色 扭矩 N·m</em>　<span class="good">青色 功率 kW</span>　横轴 rpm</small>
 <canvas id="curve" aria-label="按转速调整扭矩"></canvas>
 <div class="points">${t.curve.map(([n,v],j)=>`<label><small>${n} rpm</small><input id="nm${j}" type="number" min="0" max="${e.cap}" value="${v}" data-num="nm${j}"></label>`).join('')}</div>
 <small>拖动节点或输入扭矩值。P = T × n / 9550，最高 ${e.kw} kW / ${e.cap} N·m。</small>
 ${e.turbo?sl('threshold','涡轮起压',1400,3900,50,'rpm','提早起压有助于低转速发力，也会增加发热。')+sl('lag','增压迟滞',.12,1.1,.01,'s','数值越小，油门响应越快。'):''}`;
 if(section==1)body=`<h3>${g.name} · ${g.eDrive?'电机直连':g.adapter?'燃油适配':'传动调校'}</h3><p>容量 ${g.limit} N·m · ${g.eDrive?'峰值效率':'效率'} ${(g.eff*100).toFixed(1)}% · ${round(g.shift*1000)} ms</p>
 ${sl('fd','主减速比',g.pack?2:q.ev?4:2,g.pack||q.ev?13:6,.01,'','调大可增强起步牵引力，同时降低各挡极速。')}
 <table><thead><tr><th>挡位</th><th>齿比</th>${g.eDrive?'<th>效率</th>':''}<th>极速 ${sUnit()}</th><th>建议升挡 ${sUnit()}</th></tr></thead><tbody>${t.ratios.map((v,i)=>`<tr><td>${i+1}</td><td>${q.fixed?L('固定 ','Fixed ')+v.toFixed(2):`<input aria-label="${i+1} 挡" type="number" min=".25" max="7" step=".01" value="${v}" data-num="gr${i}">`}</td>${g.eDrive?`<td>${(gearEfficiency(g,i+1)*100).toFixed(1)}%</td>`:''}<td id="v${i}">${spd(vmax(q,i))}</td><td id="s${i}">${i==g.n-1?'—':spd(shiftAt(q,i))}</td></tr>`).join('')}</tbody></table>
 <small>${q.g.pack&&q.g.eDrive?L('电机直连 · 自动换挡按电机功率与齿比计算。','Direct drive · Shift timing follows motor power and gear ratios.'):q.g.eDrive?'D 挡轻踩二挡起步，深踩或陡坡按需使用一挡。S 挡一挡起步并延迟升挡，M 挡可直选 1–4 挡。表内为 D 挡全油门升挡点，倒挡由电机反转。':g.adapter?'这款 4AT 主要用于电机。燃油机通过液力变矩器适配，换挡较慢，传动损耗较大。倒挡固定 3.31。':q.fixed?'单速电驱无离合，倒挡由电机反转实现。':'倒挡固定 3.31。低挡数值应大于高挡。'}${g.type=='CVT'?'表格为 M 模式的模拟挡。':''}</small>`;
 if(section==2)body=`<h3>${tune.drive} · 底盘几何</h3><div class="row">${['公路','弯道','湿地'].map((s,j)=>btn(s,'preset:'+j)).join('')}</div>${ranges(tune).map(([k,l,lo,hi,d,u,h])=>sl(k,l,lo,hi,d,u,h)).join('')}<div class="row"><b>轮胎配方</b>${tabs(parts[tune.gear.tyre].level?['公路','热熔','雨胎']:['公路','热熔'],t.rubber,'rubber')}</div><small>热熔胎适合干燥铺装路面，赛用雨胎提高湿滑路面的抓地力。</small>`;
 if(section==2)body+=`<h3>${L('差速器与轮胎','Differential & tyres')}</h3>${tabs([L('开放','Open'),L('限滑','LSD'),L('扭矩矢量','Vectoring')],t.diff,'diffMode')}
 ${sl('psi',L('冷胎压','Cold pressure'),20,48,1,'psi')}${sl('camber',L('静态外倾角','Static camber'),-6,2,.1,'°')}${sl('toe',L('单轮前束角','Toe per wheel'),-1,1,.05,'°')}
 <small>${L('正前束提高直线稳定性。限滑减少空转损失，扭矩矢量还会分配左右轮驱动力来修正转向。','Positive toe adds straight-line stability. LSD reduces wheelspin losses. Vectoring also adjusts left/right torque for yaw control.')}</small>`;
 return screen('调校中心','performance lab',`<div class="split">${panel(body)}<div class="stack">${panel(`<h3>${frames[car().frame].name}　性能预估</h3><div id="metrics" class="stack">${estimates()}</div><p>加速采用平路全油门模拟。${q.mt?`一挡起步、自动离合，按轮上牵引力择机升挡。`:""}极速按传动上限和阻力估算。路况、温度和车损会改变实际表现。</p><div class="actions">${btn('本页恢复原厂','defaultTune')}${btn('保存调校','applyTune','primary')}</div>${btn('试车场练习','tryout')}`)}</div></div>`,tabs([e.ev?'电驱调校':'发动机台架','变速箱','底盘'],section,'section'))
}
function tuneAction(action,v){
 let {e,t,q}=dynoData();
 if(action=='diffMode')t.diff=+v;
 else if(action=='stage'){
  if(e.ev)return;let data=stageData(e,+v);if(!data)return;
  Object.assign(t,data)
 }else if(action=='defaultTune'){
  let d=stockTune(e,q.g),keyGroups=[['curve','threshold','lag','regen','tor','power','thermal','discharge'],['fd','ratios'],['spring','damp','ride','bar','balance','width','rubber','steer','split','incidence','diff','psi','camber','toe']];
  for(let k of keyGroups[section])tune.t[k]=d[k]
 }
 else if(action=='smooth'){
  let old=copy(t.curve);for(let i=1;i<7;i++)changeTune('nm'+i,round((old[i-1][1]+2*old[i][1]+old[i+1][1])/4))
 }else if(action=='rubber')t.rubber=+v;
 else if(action=='preset'){
  let values=[[34,3.2,125,20,62,215,15,45],[46,4,110,27,60,225,13,35],[28,3.6,132,17,58,205,17,55]][v];
  ranges(tune).forEach(([k],i)=>t[k]=k=='incidence'?[6,13,10][v]:k=='split'?values[7]:values[i]);t.rubber=v==2?(parts[tune.gear.tyre].level?2:0):+v
 }else if(action=='tryout'||action=='applyTune'){
  if(ratiosError())return toast(ratiosError());
  if(action=='tryout')return begin(0,'practice',copy(tune));
  car().t=copy(t);persist();toast('调校已保存到当前车辆')
 }
 renderUI()
}
