'use strict';
// GAR / PWR / GBX / ECO
const {abs,sin,cos,atan2,sqrt,hypot,sign,min,max,floor,ceil,round,PI,exp,pow}=Math, TAU=PI*2, DT=1/100,
 sat=(n,a=0,b=1)=>max(a,min(b,n)), mix=(a,b,t)=>a+(b-a)*t, wrap=(x,n)=>((x%n)+n)%n, ang=x=>wrap(x+PI,TAU)-PI,
 near=(x,y,d)=>x+sat(y-x,-d,d), copy=o=>JSON.parse(JSON.stringify(o)), randGen=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),
 fmt=n=>Math.round(n).toLocaleString('en-US'), pad=(x,n=2)=>('0000'+x).slice(-n), clock=t=>!Number.isFinite(t)?'--:--.---':pad(floor(t/60))+':'+pad(floor(t%60))+'.'+pad(floor(t*1000)%1000,3);
const frames=[
 {id:0,name:'逐风  GT',line:'KITE  /  GT',mass:941,wb:2.58,drive:['FWD','RWD'],mount:['I','E'],bay:2.0,batt:54,cd:.61,rig:1,safe:1,price:0,paint:'#ff591c'},
 {id:1,name:'星隼  RS',line:'FALCON  /  RS',mass:1040,wb:2.74,drive:['RWD','AWD'],mount:['I','V','E'],bay:3,batt:78,cd:.60,rig:1.14,safe:1.1,price:12500,paint:'#17bbca'},
 {id:2,name:'岚影  X',line:'STRATUS  /  X',mass:992,wb:2.63,drive:['AWD','FWD','RWD'],mount:['I','E'],bay:2.5,batt:78,cd:.69,rig:1.07,safe:1.2,price:9800,paint:'#bbc9e1'}
];
const parts={}, register=(id,slot,name,price,mass,o)=>parts[id]={id,slot,name,price,mass,...o};
[
 ['1.2T',1.2,3,6500,178,102,108,0],['1.5L',1.5,4,6900,148,98,118,0],['1.5T',1.5,4,6900,230,144,136,4900],
 ['2.0L',2,4,7600,205,139,139,4400],['2.0T',2,4,7200,330,209,162,8000],['2.5L',2.5,4,7600,269,187,166,6900],['3.0L V6',3,6,7900,376,272,193,11800]
].forEach(([name,disp,cyl,red,tor,kw,mass,price],i)=>{
 let turbo=name.endsWith('T'),idle=850, curve=(turbo?[.51,.86,1,1,.98,.91,.8,.66]:[.52,.68,.78,.9,1,.99,.93,.82]).map((v,k)=>[round(mix(idle,red,k/7)/10)*10,round(v*tor)]);
 register('e'+i,'eng',name,price,mass,{disp,cyl,turbo,red,tor,kw,idle,curve,cap:round(tor*1.12),mount:cyl==6?'V':'I',cool:1.06-i*.016,rel:turbo?.95:1.1,sound:cyl+'C'+(turbo?'T':'N')})
});
[100,120,150,200,250].forEach((kw,i)=>{
 let tor=[230,280,330,380,440][i];
 register('m'+i,'eng','VOLT '+kw+' kW',[4200,5200,6900,9600,12700][i],83+i*9,{ev:true,red:15000+500*i,tor,kw,cap:tor,eff:.938+i*.008,mount:'E',sound:'V'+i})
});
register('b0','bat','蓝芯 48',2500,238,{kwh:48,max:145,regen:55,cool:1});
register('b1','bat','蓝芯 72',4900,320,{kwh:72,max:290,regen:116,cool:1.36});
register('u0','ecu','矢量 140',1900,15,{max:140,eff:.95,cool:.98});
register('u1','ecu','矢量 260',3500,20,{max:260,eff:.985,cool:1.43});
// Item IDs remain stable across save versions. Catalog order is independent of ID.
[
 ['g1','5MT','MT',220,.245,.965,46,0,4.16,[3.45,2.04,1.39,1.03,.78]],
 ['g2','6MT','MT',435,.195,.970,54,4000,3.91,[3.62,2.19,1.52,1.16,.91,.73]],
 ['g3','6AMT','AMT',290,.37,.95,57,3900,3.95,[3.83,2.28,1.56,1.16,.89,.69]],
 ['g8','7DCT（干式）','DCT',270,.096,.969,65,4500,3.91,[3.94,2.49,1.78,1.33,1.04,.84,.67]],
 ['g5','7DCT（湿式）','DCT',415,.074,.956,81,6400,3.8,[4.02,2.6,1.85,1.4,1.09,.85,.68]],
 ['g9','4AT','AT',650,.070,.986,70,1700,5.16,[2.90,1.76,1.29,1.00]],
 ['g0','6AT','AT',245,.285,.90,76,0,3.78,[3.83,2.28,1.56,1.16,.89,.69]],
 ['g6','8AT','AT',510,.198,.918,88,5600,3.6,[4.35,2.98,2.11,1.66,1.3,1.04,.83,.65]],
 ['g4','CVT（模拟8速）','CVT',280,.12,.87,70,4200,3.94,[4.35,2.98,2.11,1.66,1.3,1.04,.83,.65]],
 ['g7','固定齿比','FIXED',470,0,.981,23,1700,8.65,[1]]
].forEach(([id,name,type,limit,shift,eff,mass,price,fd,ratios])=>register(id,'box',name,price,mass,{type,n:ratios.length,limit,shift,eff,fd,ratios,dry:id=='g8'}));
const slots={eng:'动力',box:'变速箱',bat:'电池',ecu:'电控',sus:'悬挂',brk:'制动',tyre:'轮胎',wing:'尾翼',nos:'氮气加速装置'}, chassis=['sus','brk','tyre'];
chassis.forEach((slot,i)=>[0,1].forEach(level=>register(slot+level,slot,(level?'赛用 ':'原厂 ')+slots[slot],level?[4900,4200,4600][i]:0,[61,44,73][i]-level*6,{level})));
const lowerParts=[...chassis,'wing','nos'];
register('wing1','wing','碳纤维可调尾翼',3600,6,{area:.55});
register('nos1','nos','氮气加速装置',5200,17,{duration:8,power:.36});
const dNames={body:'车架',cool:'冷却',eng:'发动机',turbo:'涡轮',box:'变速箱',clutch:'离合器',brk:'刹车',tyre:'轮胎',sus:'悬挂',bat:'电池',ecu:'电控'};
function compatible(f,p){
 if(p.slot=='eng'&&(!f.mount.includes(p.mount)||p.disp>f.bay))return '机脚或机舱尺寸不符';
 if(p.slot=='bat'&&p.kwh>f.batt)return '电池舱过小';
 return ''
}
// One four-speed reduction set. The motor drives it directly. A combustion
// installation adds a torque converter and a taller final drive.
const electricFour=Object.assign(parts.g9,{eDrive:true,effByGear:[.973,.979,.983,.986]});
const adaptedFour={...electricFour,eDrive:false,effByGear:null,fd:4.09,eff:.877,shift:.415,adapter:true};
const boxFor=(e,g)=>g?.id=='g9'?(e&&!e.ev?adaptedFour:electricFour):g;
const gearEfficiency=(g,n)=>g.effByGear?.[max(1,n)-1]??g.eff;
const stockTune=(p=parts.e0,g=parts.g0)=>({curve:copy(p.curve||[]),lag:.42,threshold:2100,regen:45,tor:p.cap,power:p.kw,discharge:290,thermal:65,fourEV:!!boxFor(p,g).eDrive,fd:boxFor(p,g).fd,ratios:boxFor(p,g).ratios.slice(),spring:34,damp:3.2,ride:125,bar:20,balance:62,width:215,rubber:0,steer:15,split:45,incidence:8,psi:32,camber:-1,toe:0,diff:1});
// Each preset is rebuilt from the manufacturer's curve, never from the last edit.
const stageNames=['原厂','一阶','二阶','三阶'];
function stageData(e,n){
 if(e.ev||!Number.isInteger(n)||n<0||n>3)return null;
 let gain=[[0,0,0,0,0,0,0,0],[0,.04,.046,.042,.035,.024,.02,.017],
 [0,.052,.065,.068,.066,.061,.052,.05],[0,.066,.094,.107,.118,.131,.156,.168]][n];
 let curve=e.curve.map(([rpm,tor],i)=>[rpm,n?min(e.cap,floor(e.kw*9550/rpm),round(tor*(1+gain[i]))):tor]);
 return {curve,threshold:e.turbo?[2100,1950,1800,1650][n]:2100,lag:e.turbo?[.42,.35,.27,.19][n]:.42}
}
function stageNo(e,t){
 if(e.ev)return -1;
 return stageNames.findIndex((_,i)=>{
  let d=stageData(e,i);
  return (!e.turbo||t.threshold==d.threshold&&abs(d.lag-t.lag)<1e-6)&&d.curve.every(([n,v],k)=>v===t.curve[k][1])
 })
}
const makeCar=(frame=0,eng='e0',box='g0')=>({frame,drive:frames[frame].drive[0],paint:frames[frame].paint,gear:{eng,box,sus:'sus0',brk:'brk0',tyre:'tyre0'},damage:{},t:stockTune(parts[eng],parts[box])});
function ranges(c){
 const s=parts[c.gear.sus]?.level,b=parts[c.gear.brk]?.level,t=parts[c.gear.tyre]?.level;
 return [['spring','弹簧',s?18:27,s?82:46,1,'N/mm','硬弹簧减少起伏，也使颠簸路面更难贴地。'],['damp','阻尼',s?1:2.5,s?8:4.2,.1,'kN·s/m','控制悬挂压缩与回弹速度。'],['ride','车身高度',s?85:110,s?175:145,1,'mm','降低重心与风阻，过低容易在路肩触底。'],['bar','防倾杆',s?5:14,s?47:27,1,'N/mm','抑制侧倾，同时改变前后轮载荷分布。'],['balance','前制动力',b?42:56,b?78:68,1,'%','前轮占比过大容易推头，后轮过高容易甩尾。'],['width','胎宽',t?185:195,t?285:225,10,'mm','宽胎增加抓地力和滚动阻力。'],['steer','转向比',9,22,.5,': 1','数值越低，相同操作的转角越大。'],...(c.gear.wing?[['incidence','尾翼攻角',2,16,1,'°','攻角越大，高速后轮抓地力越强，风阻也越大。']]:[]),...(c.drive=='AWD'?[['split','前轴扭矩',15,85,1,'%','前后扭矩分配影响出弯转向。']]:[])];
}
function fit(c,id){
 let p=parts[id],k=p.slot,old=c.gear[k];if(id===old)return;
 let resetFour=k=='eng'&&c.gear.box=='g9'&&!!p.ev!==!!c.t.fourEV;
 c.gear[k]=id;const d=stockTune(parts[c.gear.eng],parts[c.gear.box]);
 let fields={eng:['curve','lag','threshold','tor','power','regen','thermal','discharge'],box:['fd','ratios','fourEV'],sus:['spring','damp','ride','bar'],tyre:['width','rubber'],brk:['balance'],wing:['incidence']}[k]||[];
 if(resetFour)fields.push('fd','ratios','fourEV');for(let f of fields)c.t[f]=d[f];return old
}
function reason(c,p){
 let r=compatible(frames[c.frame],p);if(r)return r;
 let e=parts[c.gear.eng],g=parts[c.gear.box];
 if(p.slot=='box'&&p.id!='g9'&&e&&!!e.ev!==(p.type=='FIXED'||!!p.eDrive))return e.ev?'电机可配固定齿比或 4AT':'固定齿比仅限电机';
 if(p.slot=='nos'&&e?.ev)return '氮气系统仅适用于燃油发动机';
 if(['bat','ecu'].includes(p.slot)&&e&&!e.ev)return '请先安装电机';
 return ''
}
function needed(c){
 let keys=['eng','box',...chassis],en=parts[c.gear.eng];
 if(en?.ev)keys.push('bat','ecu');
 for(let k of keys){let p=parts[c.gear[k]];if(!p)return '缺少'+slots[k];if(reason(c,p))return reason(c,p)}
 return ''
}
function config(c){
 let f=frames[c.frame],{eng,box,sus,brk,tyre,bat,ecu}=c.gear,e=parts[eng],g=boxFor(e,parts[box]),t=c.t,
 mass=f.mass+(c.drive=='AWD'?78:c.drive=='RWD'?24:0)+Object.values(c.gear).reduce((s,id)=>s+(parts[id]?.mass||0),0);
 const wing=c.gear.wing?(.21+.053*t.incidence)*(parts[c.gear.wing].area/.55):0;
 return {wing,nos:!e?.ev&&parts[c.gear.nos]||null,f,e,g,t,fixed:g?.type=='FIXED',ev:!!e?.ev,mt:g?.type=='MT',bat:parts[bat],ecu:parts[ecu],mass,front:c.drive=='FWD'?1:c.drive=='RWD'?0:t.split*.01,
 damper:parts[sus]?.damping??1,brake:parts[brk]?.force??(parts[brk]?.level?1.18:1),r:.316+(t.width-215)*.00016,cd:f.cd+(t.ride-125)*.0007+wing*(.038+.005*t.incidence),mu:(1.055+(t.width-215)*.0014)*(parts[tyre]?.grip??(parts[tyre]?.level?1.04:1)),aids:null}
}
function torque(q,n,stock=false){
 let {e,t}=q;if(e.ev)return min(e.tor,t.tor,min(e.kw,t.power,q.ecu.max,min(q.bat.max,t.discharge)*q.ecu.eff*e.eff)*9550/max(1,n));
 let pts=stock?e.curve:t.curve,i=1;while(i<pts.length-1&&pts[i][0]<n)i++;
 let [r1,a]=pts[i-1],[r2,b]=pts[i];return max(0,min(e.cap,e.kw*9550/max(1,n),mix(a,b,sat((n-r1)/(r2-r1)))))
}
function peak(q){let nm=0,kw=0,r=0;for(let n=q.e.idle||0;n<=q.e.red;n+=25){let t=torque(q,n);nm=max(nm,t);if(kw<t*n/9550){kw=t*n/9550;r=n}}return {nm:round(nm),kw:round(kw),r}}
const vmax=(q,i,n=q.e.red)=>n*TAU*q.r*.06/q.t.ratios[i]/q.t.fd;
const damageKeys=q=>['body','cool','eng','box','sus','brk','tyre',...(q.ev?['bat','ecu']:['clutch',...(q.e.turbo?['turbo']:[])])];
const assists={autoClutch:true,autoShift:true,abs:true,tcs:true,esc:true,steer:true,brake:false,launch:true};
const defaultKeys={gas:'KeyW ArrowUp',brake:'KeyS ArrowDown',left:'KeyA ArrowLeft',right:'KeyD ArrowRight',deep:'Space',hand:'KeyH',nos:'KeyN',pit:'KeyI',clutch:'ShiftLeft',up:'NumpadAdd Equal KeyE',down:'NumpadSubtract Minus KeyQ',N:'Numpad0 Digit0',R:'NumpadDecimal KeyB',P:'Numpad9 KeyP',D:'NumpadEnter KeyF',S:'NumpadDivide KeyT',M:'NumpadMultiply KeyM',cam:'KeyC',reset:'KeyR',pause:'Escape',tel:'KeyV',map:'KeyZ'};
for(let n=1;n<=8;n++)defaultKeys[n]='Numpad'+n+' Digit'+n;
const options=()=>({a:{...assists},keys:{...defaultKeys},steering:2,radio:0,buttons:false,difficulty:1,hillTraffic:1,practiceTraffic:1,ghost:true,quality:0,scale:100,distance:430,base:.5,sens:1,camera:0,map:0,zoom:1,tel:false,unit:0,ui:1,sub:true,color:false,touch:false,hideTouch:false,padDead:12,padLayout:0,padLinks:[],buzz:true,lang:0,vol:{master:72,engine:73,road:55,gear:60,siren:50,music:35}});
function fresh(){
 let c=makeCar(),items={},id=0;for(let part of ['e0','e1','g0','g1','sus0','brk0','tyre0'])items[++id]={part,wear:{}};
 c.refs={eng:1,box:3,sus:5,brk:6,tyre:7};
 return {version:7,unlocked:[],hillBest:{},openBest:{},ghosts:{},hillRuns:0,hill:3,stage:0,points:500,items,id,cars:[c],active:0,best:{},wins:{},school:0,seen:false,settings:options(),track:0,strip:0,enduro:0,series:null,races:0}
}
let save=fresh(),opts=save.settings;
const car=()=>save.cars[save.active],owner=id=>save.cars.find(c=>Object.values(c.refs).includes(+id));
function acquire(id){save.items[++save.id]={part:id,wear:{}};return save.id}
const slotOf=k=>k=='turbo'?'eng':k=='clutch'?'box':k;
function wearOut(c){for(let k of Object.keys(c.damage)){let I=save.items[c.refs[slotOf(k)]];if(I)I.wear[k]=c.damage[k]}}
function detach(c,k){
 wearOut(c);if(k=='tyre')delete c.tireWear;delete c.refs[k];delete c.gear[k];for(let d of Object.keys(c.damage))if(slotOf(d)==k)delete c.damage[d];
}
function install(c,i){
 let it=save.items[i],p=parts[it.part],k=p.slot;
 if(owner(i)||reason(c,p))return false;
 if(p.pack&&c.frame<baseFrames&&!modded(c))c.beforeMod=plainCar(c);
 if(k=='eng'){
  if(c.gear.box&&c.gear.box!='g9'&&(parts[c.gear.box].type=='FIXED'||!!parts[c.gear.box].eDrive)!==!!p.ev)detach(c,'box');
  if(!p.ev){detach(c,'bat');detach(c,'ecu')}else if(c.gear.nos)detach(c,'nos')
 }
 detach(c,k);fit(c,p.id);c.refs[k]=+i;Object.assign(c.damage,it.wear);return true
}
function migrate(input){
 if(!input||![1,2,3,4,5,6,7].includes(input.version)||!Array.isArray(input.cars)||!input.cars.length||!input.cars[input.active]||!input.items||!Number.isSafeInteger(input.points)||input.points<0)throw Error('无效存档');
 let s={...fresh(),...input,version:7},o=options(),seen=new Set();s.settings={...o,...input.settings};for(let k of ['a','keys','vol'])s.settings[k]={...o[k],...s.settings[k]};
 // The old records were set on a much shorter layout. Retain them separately.
 if(input.version<3){
  s.legacyBest=copy(s.best||{});s.best={};s.cars=copy(s.cars);s.items=copy(s.items);
  // Preserve owned ratings from 100 through 200 kW. Former 80 kW units
  // receive the new entry motor in place, keeping inventory IDs and wear.
  let convert={m0:'m0',m1:'m0',m2:'m1',m3:'m2',m4:'m3'};
  for(let it of Object.values(s.items))if(Object.hasOwn(convert,it.part))it.part=convert[it.part];
  for(let c of s.cars)if(Object.hasOwn(convert,c.gear.eng)){
   let prev=c.gear.eng;c.gear.eng=convert[prev];
   if(prev=='m0'&&c.t){
    if(c.t.tor==180)c.t.tor=parts.m0.tor;
    if(c.t.power==80)c.t.power=100
   }
  }
 }
 if(input.version<5){
  if(input.version>=3&&Number.isFinite(s.best[3])){s.oldRidge=s.best[3];s.best={...s.best};delete s.best[3]}
  s.hillBest={};s.hill=3;s.stage=0
 }
 if(![0,1,2].includes(s.strip)||![0,1].includes(s.enduro))throw Error('赛事参数错误');
 if(input.version<7&&Object.entries(input.settings?.keys||{}).some(([k,v])=>k!='pit'&&String(v).split(' ').includes('KeyI')))s.settings.keys.pit='';
 if(!Array.isArray(s.unlocked)||s.unlocked.some(i=>!Number.isInteger(i)||i<10||i>15)||new Set(s.unlocked).size!==s.unlocked.length)throw Error('赛道授权错误');
 if(input.version<7&&Object.entries(input.settings?.keys||{}).some(([k,v])=>k!='nos'&&String(v).split(' ').includes('KeyN')))s.settings.keys.nos='';
 for(let k of ['modGarage','modLicenses'])if(s[k]!=null&&(typeof s[k]!='object'||Array.isArray(s[k])))throw Error('mod save');
 if(![0,1,2].includes(s.settings.steering))s.settings.steering=2;
 if(![0,1,2,3,4].includes(s.settings.radio))s.settings.radio=0;
 if(![0,1,2].includes(s.settings.camera))s.settings.camera=0;
 if(![0,1].includes(s.settings.lang))s.settings.lang=0;
 if(![3,6,7,9].includes(s.hill)||![0,1,2].includes(s.stage))throw Error('设置错误');
 for(let scores of [s.hillBest,s.openBest])if(!scores||Array.isArray(scores)||typeof scores!='object'||Object.entries(scores).some(([k,v])=>!/^[3679]-[0-2]$/.test(k)||!Number.isFinite(v)||v<=0))throw Error('记录错误');
 if(!Number.isSafeInteger(s.hillRuns)||s.hillRuns<0||typeof s.settings.ghost!='boolean'||![0,1].includes(s.settings.hillTraffic)||![0,1].includes(s.settings.practiceTraffic))throw Error('设置错误');
 // Replay data is optional. A damaged replay must not invalidate a garage.
 s.ghosts=typeof validGhost=='function'?Object.fromEntries(Object.entries(s.ghosts||{}).filter(([k,g])=>validGhost(k,g,s))):{};
 const validWear=d=>!!d&&Object.entries(d).every(([k,v])=>Object.hasOwn(dNames,k)&&Number.isFinite(v)&&v>=0&&v<=100);
 const nums=(obj,keys)=>keys.every(k=>Number.isFinite(obj[k]));
 if(!Number.isSafeInteger(s.id)||s.id<7||!Number.isInteger(s.active)||s.cars.length>frames.length||s.cars[0].frame!==0||new Set(s.cars.map(c=>c.frame)).size!==s.cars.length)throw Error('车辆数量错误');
 for(let [k,p] of Object.entries(fresh().items))if(s.items[k]?.part!==p.part)throw Error('基础装备缺失');
 for(let [id,it] of Object.entries(s.items)){
  if(!Object.hasOwn(parts,it.part)||!validWear(it.wear)||+id>s.id||!Number.isSafeInteger(+id)||Number(id)<1||String(+id)!==id)throw Error('库存错误')
 }
 for(let c of s.cars){
  if(!Array.isArray(c.tireWear)||c.tireWear.length!==4||!c.tireWear.every(x=>Number.isFinite(x)&&x>=0&&x<=100))delete c.tireWear;
  if(!Array.isArray(c.crush)||c.crush.length!==4||!c.crush.every(x=>Number.isFinite(x)&&x>=0&&x<=100))delete c.crush;
  if(!Number.isInteger(c.frame)||!validWear(c.damage)||!frames[c.frame]?.drive.includes(c.drive)||!/^#[a-f\d]{6}$/i.test(c.paint)||!c.refs||!c.damage)throw Error('车辆错误');
  for(let [k,x] of Object.entries(c.refs)){if(!Number.isInteger(x)||!Object.hasOwn(slots,k)||seen.has(x)||s.items[x]?.part!==c.gear[k]||parts[c.gear[k]].slot!==k||reason(c,parts[c.gear[k]]))throw Error('装备冲突');seen.add(x)}
  for(let k of Object.keys(c.gear))if(!c.refs[k])throw Error('装备不匹配');
  let t=stockTune(parts[c.gear.eng],parts[c.gear.box]);c.t={...t,...c.t};
  if(input.version<3&&c.gear.box=='g2'){c.t.ratios=t.ratios;c.t.fd=t.fd}
  if(input.version<4&&c.gear.box=='g9'){
   let electric=parts[c.gear.eng]?.ev??c.t.fourEV;
   let prev=electric?[2.78,1.79,1.29,.98]:[2.85,1.58,1,.72];
   if(JSON.stringify(c.t.ratios)===JSON.stringify(prev))c.t.ratios=parts.g9.ratios.slice();
   c.t.fourEV=!!electric
  }
  if(!nums(c.t,Object.keys(t).filter(k=>typeof t[k]=='number'))||!Array.isArray(c.t.curve)||!Array.isArray(c.t.ratios)||!c.t.ratios.every(Number.isFinite))throw Error('调校参数错误');
  if(c.gear.eng&&c.t.curve.some((v,i)=>!Array.isArray(v)||v[0]!==t.curve[i]?.[0]||!Number.isFinite(v[1])||v[1]<0||v[1]>parts[c.gear.eng].cap))throw Error('动力曲线错误');
  if(![0,1,2].includes(c.t.diff)||c.t.psi<20||c.t.psi>48||abs(c.t.toe)>1||abs(c.t.camber)>6)throw Error('Chassis');
  if(c.t.incidence<2||c.t.incidence>16||c.t.fd<2||c.t.fd>13||c.t.lag<=0||c.t.steer<1||c.t.spring<10||c.t.width<150||c.t.width>330||c.t.split<0||c.t.split>100)throw Error('调校范围错误');
  if(c.gear.box&&(!validRatios(c.t.ratios)||c.t.ratios.length!==t.ratios.length)||c.gear.eng&&c.t.curve.length!==t.curve.length||!Object.values(c.damage).every(x=>Number.isFinite(x)&&x>=0&&x<=100))throw Error('数据错误')
 }
 const z=s.settings;
 // An incompatible controller should not cost the player a garage.
 z.padLinks=Array.isArray(z.padLinks)&&typeof validProfile=='function'?z.padLinks.filter(validProfile).slice(0,16):[];
 if(!Number.isInteger(z.padDead)||z.padDead<0||z.padDead>35||![0,1].includes(z.padLayout)||['touch','hideTouch','buzz'].some(k=>typeof z[k]!='boolean'))throw Error('设置范围错误');
 if(!nums(z,['quality','scale','distance','base','sens','map','camera','unit','zoom','ui'])||!nums(z.vol,Object.keys(o.vol))||!Number.isInteger(z.quality)||z.quality<0||z.quality>5||z.ui<.8||z.ui>1.26||z.base<.1||z.base>1||z.scale<50||z.scale>150||z.distance<180||z.distance>620)throw Error('设置范围错误');
 if(!Number.isSafeInteger(s.races)||!Number.isInteger(s.school)||!s.best||!s.wins||Object.keys(z.keys).some(k=>!Object.hasOwn(defaultKeys,k)))throw Error('记录错误');
 if(s.series&&(!Number.isInteger(s.series.index)||s.series.index<0||s.series.index>4||!s.series.scores||Object.entries(s.series.scores).some(([k,v])=>!['你',...rivals].includes(k)||!Number.isInteger(v))))throw Error('赛季错误');
 if(!Number.isInteger(s.track)||s.track<0||s.track>=16||![0,1,2,3].includes(s.settings.difficulty)||!Object.values(s.settings.keys).every(v=>typeof v=='string'&&/^[\w ]*$/.test(v)))throw Error('设置错误');
 return s
}
function validRatios(r){return r.length>0&&r.length<=8&&r.every((v,i)=>v>=.25&&v<=7&&(!i||r[i-1]>v))}
const diffNames=['新手','标准','困难','专家'],factors=[.8,1,1.2,1.4];
function payout(pos,passes,clean,fast,first,diff){
 let a={'完赛':1230,'名次':[1050,800,610,480,350,260,180,120][pos-1]||100,'有效超车':min(5,passes)*85,'干净驾驶':clean?350:0,'最快圈':fast?250:0,'首次完赛':first?450:0};
 let total=Object.values(a).reduce((x,y)=>x+y,0);a['难度修正']=round(total*(factors[diff]-1));return [a,total+a['难度修正']]
}
