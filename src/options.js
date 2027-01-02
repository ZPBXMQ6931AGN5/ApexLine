// QDS / TUT / SAV
const aidNames={autoClutch:'MT 自动离合',autoShift:'自动挡自动换挡',abs:'ABS 防抱死',tcs:'TCS 牵引控制',esc:'车身稳定系统',steer:'转向辅助',brake:'刹车辅助',launch:'DCT 弹射起步'},
 keyNames={gas:'油门',brake:'刹车',left:'左转',right:'右转',deep:'全行程',hand:'手刹',nos:'氮气加速',pit:'预约进站',clutch:'离合',up:'升挡',down:'降挡',N:'空挡 N',R:'倒挡 R',P:'驻车 P',D:'前进 D',S:'运动 S',M:'手动 M',cam:'切换视角',reset:'重启 / 复位',pause:'暂停',tel:'遥测',map:'切换地图'},
 qualityNames=['自动','低','中','高','超高','自定义'],volNames={master:'总音量',engine:'引擎 / 电机',road:'轮胎 / 风噪',gear:'传动 / 碰撞',siren:'警笛',music:'音乐'};
const keyText=(k,all=false)=>opts.keys[k].split(' ').slice(0,all?3:1).map(s=>s.replace('Key','').replace('Digit','').replace('Numpad','Num ').replace('ShiftLeft','左 Shift').replace('Escape','Esc').replace('Equal','=').replace('Minus','−')).join(' / ');
function settings(){
 const o=opts,sl=(k,label,lo,hi,d,u)=>slide('o.'+k,o[k],lo,hi,d,label,u);
 let body='';
 if(section==0)body=`<div class="split">${panel(`<h3>画质</h3>${tabs(qualityNames,o.quality,'quality')}${o.quality==5?sl('scale','渲染比例',50,150,5,'%')+sl('distance','视距',180,620,10,'m'):''}<small id="resolution"></small><p>自动模式根据设备和帧率调节分辨率。画质不改变车辆物理或对手数量。</p><h3>比赛难度</h3>${tabs(diffNames,o.difficulty,'diff')}<small>影响对手策略、车流、警力和积分。下次比赛生效。</small>`)}
 ${panel(`${line(L('语言 / Language','Language'),tabs([L('简体中文','Chinese'),'English'],o.lang,'lang'))}<h3>驾驶界面</h3>${line('默认视角',tabs(['追尾','引擎盖','驾驶座'],o.camera,'camera'))}${line('角落地图',tabs(['北向','车头向上','隐藏'],o.map,'mapSetting'))}${sl('zoom','地图缩放',.8,2.5,.1,'×')}${sl('ui','界面缩放',.8,1.25,.05,'×')}${line('速度与里程',tabs(['公制','英制'],o.unit,'unit'))}${['sub','color','tel'].map((x,j)=>line(['音效字幕','色盲区分','详细遥测'][j],toggle(x,o[x]))).join('')}`)}</div>`;
 if(section==1)body=`<div class="split">${panel(`<h3>驾驶辅助</h3>${Object.entries(aidNames).map(([k,l])=>line(l,toggle('a.'+k,o.a[k]))).join('')}<div class="stack"><b>${L('转向辅助模式','Steering assist mode')}</b>${tabs([L('车道保持','Lane'),L('中心保持','Centre'),L('惯性保持','Inertia')],o.steering,'steering')}<small>${[L('顺着标线保持当前车道。主动变道后会跟随新车道。','Follow the current lane, including after a lane change.'),L('松开方向回到整幅道路中心。双向道路上可能压线，请留意来车。','Return to the middle of the road. Watch for oncoming traffic on two-way roads.'),L('顺着弯道稳定车头，不牵引到特定车道或路中线。','Damp sideways motion along the road without targeting a lane or the centre.')][o.steering]}</small></div>`)}
 ${panel(`<h3>${L('辅助范围','What the assists do')}</h3><p>${L('开启刹车辅助后，车辆会在弯前和接近同车道慢车时减速。你仍要控制油门、选择路线，遇到障碍或来车时及时接管。','Brake assist slows for bends and slower traffic in your lane. Control the throttle, choose your line and take over for hazards or oncoming cars.')}</p><h3>操控</h3>${sl('base','踏板基础深度',.1,1,.1,'×')}${sl('sens','转向灵敏度',.5,2,.05,'×')}<p>同时踩油门和刹车时优先刹车。按住踏板滚动鼠标滚轮可微调基础深度。关闭自动换挡后，自动变速箱以 M 模式行驶。</p><p>MT 直选挡可用主键盘或小键盘的数字，0 为空挡。关闭自动离合时，请先踩下离合再选挡。DCT 弹射请在静止时按住油门和刹车，再松开刹车。</p>`)}</div>`;
 if(section==2)body=panel(`<div class="row"><p>选择要更改的绑定，再按新键。已有键会与原键交换。</p>${btn('恢复默认键位','defaultKeys')}</div><div class="split">${Object.entries(opts.keys).map(([k,v])=>line(keyNames[k]||k+' 挡',`<div class="row">${v.split(' ').map((key,i)=>btn(key,'bind:'+k+','+i,assignment==k+','+i?'active':'')).join('')}</div>`)).join('')}</div>`);
 if(section==3)body=`<div class="split">${panel(`<h3>声音混合</h3>${Object.keys(volNames).map(k=>slide('v.'+k,o.vol[k],0,100,1,volNames[k],'%')).join('')}<p>首次点击或按键后启用声音。比赛时音乐自动降低。</p>`)}${radioPanel()}</div>`;
 if(section==4)body=`<div class="split">${panel(`<h3>本地存档</h3>${line('完成场次',save.races)}${line(L('跑山完赛','Stages finished'),save.hillRuns)}${Number.isFinite(save.oldRidge)?line(L('旧版云脊山道纪录','Legacy Cloud Ridge best'),clock(save.oldRidge)):''}${save.legacyBest&&Object.keys(save.legacyBest).length?`<details><summary>旧版短赛道纪录</summary>${roads.filter(t=>Number.isFinite(save.legacyBest[t.id])).map(t=>line(t.name,clock(save.legacyBest[t.id]))).join('')}</details>`:''}${line('自动保存',saveOK?'已启用':'受限，请导出备份')}<p>文件路径、浏览器或隐私模式变化可能影响本地存档。更换设备前请导出 JSON。</p><div class="actions">${btn('导出 JSON','export','primary')}${btn('导入 JSON','import', '',!!race)}</div>${btn('清空进度','erase','ghost warning',!!race)}`)}
 ${panel(`<h3>弧线竞速 · 1.8.2</h3><p>原创车型、赛道、程序化材质与音效。原声由 Sound 生成，新增曲目由 Web Audio 合成。允许个人离线游玩和修改。使用系统字体，无第三方运行库。</p><p>WebGL 2 · 物理 100 Hz · 存档版本 ${save.version}</p><div id="rate" aria-live="polite"></div>${btn('运行本机帧率测试','bench','',!!race)}<small>逐档渲染海岬试车场，包含 HUD 与对手车辆，每档采样约 1.65 秒。不会写入比赛结果。</small><details><summary>构建与验收记录</summary><div class="record">${english()?'<b>APEX LINE 1.8.2</b>Standalone WebGL 2 game. All code, models, materials and audio are embedded. 100 Hz physics.<b>Driving controls</b>Auto controls follow keyboard, mouse, touch and controller input. Custom bindings are saved per controller profile. Dual rumble and fullscreen require browser support.<b>Mountain time trials</b>Twelve stages with credits and medal targets. Traffic and closed runs save separate best times and ghosts. Earlier records stay in the closed class.<b>Traffic</b>Course 00 stays closed. Routes 01, 05 and 0B carry one-way traffic. Other public roads have opposing traffic. Amber dots mark oncoming cars.<b>Road markings</b>Lane changes are staggered away from junctions. Exit numbers, arrows and guide signs identify all 30 alternate routes. Names and road numbers are fictional.<b>Racing</b>Six unlockable circuits, three and five lap endurance races, and three drag distances. Book service with I. Nitrous uses N and works on combustion engines above 30 km/h. Press C to cycle chase, hood and cockpit views.<b>Handling</b>Lane keeping yields to manual steering and drifting. Brake assist anticipates curves and slower traffic. Use steering, throttle and countersteer to control a slide.<b>Compatibility</b>Save format 7 keeps cars, credits, parts, tuning and championships from earlier versions. Export before changing browsers or file locations.':`BUILD_REPORT`}</div></details>`)}</div>`;
 if(section==5)body=deviceSettings();
 if(section==6)body=modPage();
 const order=[0,1,5,2,3,6,4],labels=['画面与比赛','驾驶辅助','键位','声音','存档与关于',L('触控与手柄','Touch & gamepad'),L('外部模组','Mods')];
 return screen('设置','options',`<div class="stack"><div class="tabs">${order.map(a=>btn(labels[a],'section:'+a,section===a?'active':'')).join('')}</div>${body}</div>`,btn(icon('back')+(race?'返回暂停':'返回'),'back'))
}
function toggle(k,v){return btn(v?'开启':'关闭','toggle:'+k,v?'active':'')}
const lessons=[
 ['踏板与视角','控制半程和全程踏板，试用三种镜头。'],
 ['自动变速箱','在试车场依次切换 P / R / N / D / S / M，手动升挡。'],
 ['手动起步','使用练习用 5MT，体验熄火、重启、离合与换挡。'],
 ['电驱模式','试驾单速电车，切换五个模式，了解电量与能量回收。'],
 ['改装入门','熟悉扭矩曲线、主减速比、底盘与积分商店。'],
 ['追捕与维修','判断通缉热度，了解封堵、车损和故障。'],
 ['手刹漂移','入弯甩尾，松开手刹并反打，平稳出弯。']
];
function school(){
 return screen('驾驶学校','driving school',`<div class="split"><div class="stack">${lessons.map(([name,intro],j)=>btn(`<i class="id">${pad(j+1)}</i><span class="grow"><b>${name}</b><small>${intro}</small></span>${save.school&(1<<j)?tag('已完成'):icon('arrow')}`,'lesson:'+j,'item')).join('')}</div>
 ${panel(`<div class="eyebrow">getting started</div><h3>先从自动挡出发</h3><p>${usingPad()?steerKeys()+L(' 转向，',' to steer. ')+padKey('gas')+L(' 加速，',' for throttle, ')+padKey('brake')+L(' 制动。',' for brakes.'):isTouch()?'横屏操作。左手控制方向，右手按住踏板，向上滑动可踩到底。':'按住 '+keyText('gas')+' 加速，配合 '+keyText('deep')+' 全油门，'+keyText('left')+' / '+keyText('right')+' 转向，'+keyText('brake')+' 刹车。'} 自动挡默认从 D 挡起跑。</p><p>学校提供独立练习车，不消耗积分、不保留车损。可以随时跳过课程或重练。</p>${line('已完成',lessons.filter((_,j)=>save.school&(1<<j)).length+' / 7')}${btn('开始训练 '+icon('arrow'),'lesson:'+max(0,lessons.findIndex((_,j)=>!(save.school&(1<<j)))),'primary')}${btn('跳过，直接选赛道','track','ghost')}`)}</div>`)
}
function lessonStart(j){
 lesson=j;lessonStep=0;save.seen=true;persist();
 if(j==6){let c=makeCar(1,'e4','g5');begin(0,'school',c);return}
 if(j>3){page='brief';renderUI();return}
 let c=makeCar(0,j==3?'m0':'e0',j==3?'g7':j==2?'g1':'g0');
 if(j==3){fit(c,'b0');fit(c,'u0')}
 begin(0,'school',c)
}
const briefText=[
 ['动力与齿比','发动机台架可选原厂和一至三阶预设，也可手调扭矩。高阶方案更易发热，并可能让变速箱超载。提高主减速比会增大轮上扭矩、降低各挡极速。选择底盘预设后，可单独调整胎宽、阻尼和制动力分配。'],
 ['积分与库存','单场和锦标赛按完赛、名次、超车、最快圈和干净驾驶等计分。商店零件按件购买，移装前要先拆下。改装与调校免费，电机还需电池、电控和变速箱（4AT 或固定齿比）。'],
 ['追捕与封堵','有警力的路线会显示通缉热度，热度上升时注意警车并线。接近路障时松开油门寻找空隙。被警车近距离堵停数秒会判负并扣除有限积分。'],
 ['预警与维修','红线超转、过热、压路肩和碰撞都会造成磨损。留意高温、穿刺和降功率警告。关键部件彻底损坏判为 DNF，回库后可逐件维修，积分不足可免费基础维修。']
];
function brief(){
 let j=(lesson-4)*2+lessonStep,[title,desc]=briefText[j];
 return screen(lessons[lesson][0],'briefing',panel(`<div class="eyebrow">${lessonStep+1} / 2</div><h2>${title}</h2><p>${desc}</p><div class="actions">${btn('跳过','school')}${btn(lessonStep?'完成课程':'下一页','nextBrief','primary')}</div>`))
}
const courseKeys=[[],['P','R','N','D','S','M','up'],[],['P','R','N','D','S','gas','brake']];
function lessonGuide(){
 let controller=usingPad(),k=controller?n=>n=='1'?padKey('up'):padKey(n):keyText,j=lessonStep,t=!controller&&isTouch();
 if(controller&&lesson==0){
  return [
   L('缓扣 ','Squeeze ')+k('gas')+L(' 至半程，转向用 ',' halfway. Steer with ')+steerKeys(),
   L('把 ','Squeeze ')+k('gas')+L(' 扣到底。',' fully.'),
   L('松油门，扣住 ','Lift off. Hold ')+k('brake')+L(' 到底直至停车。',' fully until stopped.'),
   L('按 ','Press ')+k('cam')+L(' 切换视角。',' to change the camera.')
  ][j]
 }
 if(lesson==6){
  let h=t?L('手刹','DRIFT'):k('hand'),right=controller?k('right'):t?'▶':k('right'),left=controller?k('left'):t?'◀':k('left');
  return [L('直线加速至 ','Accelerate to ')+spd(60)+' '+sUnit()+L('，准备右转。',' and set up for a right turn.'),
    L('松油门，按住 ','Lift off. Hold ')+right+L(' 右转，同时按 ', ' and press ')+h+L(' 约半秒，甩动车尾。',' for about half a second to slide.'),
    L('松开手刹，短按 ','Release the handbrake. Tap ')+left+L(' 反打，方向回正后补油。',' to countersteer, then unwind and add throttle.')][j]
 }
 let key=courseKeys[lesson][j];
 if(lesson==0&&t&&!opts.buttons)return [L('向前推左下摇杆到半程，左右移动可转向。','Push the stick halfway up and tilt sideways to steer.'),L('把摇杆向前推到底。','Push all the way up.'),L('向下拉到底，刹停后松开。','Pull all the way down until stopped, then release.'),L('点右上角相机按钮切换视角。','Tap the camera at the top right.')][j];
 if(lesson==0)return [
  t?'按住右边的油门踏板，先保持基础深度。':'按住 '+k('gas')+' 使用基础油门。转向用 '+k('left')+' / '+k('right')+'。',
  t?'保持油门并向上滑动，踩到 100%。':'继续踩油门，同时按住 '+k('deep')+' 加到 100%。',
  t?'按住刹车并向上滑动，完全停下。':'按住 '+k('brake')+' 和 '+k('deep')+'，用全刹车停下。',
  t?'点右上角相机按钮切换视角。':'按 '+k('cam')+' 切换追尾与引擎盖视角。'][j];
 if(lesson==2)return [
  t?'按住离合并点 ＋ 挂 1 挡。':'按住 '+k('clutch')+' 并按 '+k('1',true)+' 挂 1 挡。',
  '不踩油门，松开离合，观察低转速熄火。',
  t?'轻点复位按钮重新点火。':'短按 '+k('reset')+' 重新点火，长按可复位车辆。',
  t?'按住离合，再点 ＋ 挂 1 挡。':'再按住 '+k('clutch')+'，用 '+k('up')+' 挂 1 挡。',
  '保持油门，松开离合，车速升至 '+spd(13)+' '+sUnit()+'。',
  '保持车速，踩离合并升到 2 挡。'][j];
 let info={P:'驻车锁止',R:'倒挡',N:'空挡',D:'普通行驶',S:lesson==3?'运动电控，响应更快':'运动模式，推迟升挡',M:'手动选挡，离合自动控制',up:'升到 2 挡',gas:'给油加速至 '+spd(25)+' '+sUnit(),brake:'松开油门并制动，观察能量回收'};
 if(controller&&'PRNDSM'.includes(key))return modeKeys()+L(' 选到 ',' to select ')+key+' · '+info[key]+('PRN'.includes(key)?'，保持静止。':'。');
 return (t?'操作 '+({up:'＋',gas:'油门',brake:'刹车'}[key]||key):'按 '+k(key,true))+' · '+info[key]+('PRN'.includes(key)?'，保持静止。':'。')
}
function lessonBox(){
 let n=lesson==6?3:[4,7,6,7][lesson];
 return `<section class="schoolbox"><div class="spread"><h3>${lessons[lesson][0]}</h3>${tag((lessonStep+1)+' / '+n)}</div><p>${lessonGuide()}</p><div class="row">${btn('跳过课程','skipLesson','ghost')}${btn('重置本课','lesson:'+lesson)}</div></section>`
}
function updateLesson(event){
 if(!race||race.mode!='school'||page!='drive')return;
 let b=race.me,j=lessonStep;
 if(lesson==6){
  let d=b.slide;
  if(b.bump>0||d.invalid||b.s>520||j&&b.v<5){respawn(b);b.s=b.prevS=0;b.bump=b.impact=0;b.slide=slideState();lessonStep=0;warn(b,L('再来一次 · 先加速','Try again · Build speed'));ui.innerHTML=tr(lessonBox());return}
  if(j==0&&b.v>=16.5||j==1&&d.live&&d.angle>7){lessonStep++;ui.innerHTML=tr(lessonBox())}
  else if(j==2&&d.caught>0&&!b.inp.hand&&abs(d.angle)<5&&b.inp.gas>0)return completeLesson();
  else if(j==2&&!d.live&&!d.caught){lessonStep=1;ui.innerHTML=tr(lessonBox())}
  return
 }
 let key=courseKeys[lesson][j];
 let ok=lesson==0?[b.gas>0&&b.gas>=opts.base-.01,b.gas==1&&b.inp.full,b.brake==1&&abs(b.v)<.5,event=='cam'][j]:
 lesson==2?[b.n==1,b.stall,event=='reset',b.n==1&&b.inp.clutch,b.v>3.61,b.n==2&&b.v>1][j]:
 key=='up'?b.n==2:key=='gas'?b.v>6.95:key=='brake'?b.brake>0&&b.regen>0:key==b.mode;
 if(!ok)return;
 lessonStep++;
 if(lessonStep>=[4,7,6,7][lesson])return completeLesson();
 ui.innerHTML=tr(lessonBox())
}
function completeLesson(){
 save.school|=1<<lesson;save.seen=true;persist();leaveRace();page='lessonEnd';renderUI()
}
function lessonEnd(){
 return `<div class="backdrop"><div class="pop stack"><div class="eyebrow">lesson complete</div><h2>训练完成</h2><p>${lessons[lesson][0]} · 已记录</p>${lesson<6?btn('下一课 · '+lessons[lesson+1][0],'lesson:'+(lesson+1),'primary'):''}${btn('进入赛事','track',lesson==6?'primary':'')}${btn('返回学校','school','ghost')}</div></div>`
}
