// Virtual slots 0..15 follow the standard Gamepad positions. 16 and 17
// are independent left/right paths so even a digital pad can steer.
const capSets={
 xbox:['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS'],
 ps:['×','○','□','△','L1','R1','L2','R2','Share','Options','L3','R3'],
 switch:['B','A','Y','X','L','R','ZL','ZR','−','＋','LS','RS']
};
const compass=['↑','↓','←','→'];
function identifyPad(g){
 let id=(g.id||'').toLowerCase();
 if(/dualsense|dualshock|playstation|054c|sony.*controller|controller.*sony/.test(id))return 'ps';
 if(/switch|nintendo|joy.?con|057e/.test(id))return 'switch';
 if(/xbox|xinput|x-box|045e/.test(id))return 'xbox';
 return 'other'
}
const padHardwareKey=g=>JSON.stringify([String(g.id||'').slice(0,200),String(g.mapping||'').slice(0,16),g.axes?.length||0,g.buttons.length]);
const asBtn=j=>['b',j],asAxis=(j,from,to)=>['a',j,from,to],asHat=(j,way)=>['h',j,way];
function validPath(r){
 if(r===null)return true;
 if(!Array.isArray(r)||!Number.isInteger(r[1])||r[1]<0||r[1]>=128)return false;
 if(r[0]=='b')return r.length==2;
 if(r[0]=='h')return r.length==3&&[0,2,4,6].includes(r[2]);
 return r[0]=='a'&&r.length==4&&[r[2],r[3]].every(v=>Number.isFinite(v)&&abs(v)<=1)&&abs(r[2]-r[3])>.19
}
function validProfile(p){
 return !!p&&typeof p.key=='string'&&p.key.length<1600&&Array.isArray(p.paths)&&p.paths.length==18&&p.paths.every(validPath)&&[0,1,2,3].includes(p.style)
}
function defaultPaths(g,family){
 let count=g.buttons.length,axes=g.axes||[],length=axes.length,raw=g.mapping!='standard';
 const paths=Array.from({length:16},(_,j)=>j<count?asBtn(j):null);
 let info='standard',scroll=length>3?3:-1;
 let hat=i=>paths.splice(12,4,...[0,4,6,2].map(d=>asHat(i,d)));
 let cross=(x,y)=>paths.splice(12,4,asAxis(y,0,-1),asAxis(y,0,1),asAxis(x,0,-1),asAxis(x,0,1));
 if(raw){
  info='direct';scroll=-1;
  const win=length>=10,sony=family=='ps'&&win;
  if(sony||/logitech|f310|f510|f710|dual action/i.test(g.id)&&win){
   paths.splice(0,3,asBtn(1),asBtn(2),asBtn(0));scroll=5
  }
  if(win)hat(9);
  else if(length>=8&&count<16)cross(6,7);
  // Only trust unipolar trigger pairs observed at rest. Neutral sticks must
  // never supply 50% throttle. Other axes can be taught by the player.
  let candidates=sony?[[3,4]]:family=='xbox'?[[2,5],[4,5]]:[[4,5],[2,5],[3,4],[2,3]];
  let pair=candidates.find(([l,r])=>axes[l]<=-.8&&axes[r]<=-.8);
  if(pair){
   let [l,r]=pair;paths[6]=asAxis(l,-1,1);paths[7]=asAxis(r,-1,1);info='analog';
   if(pair.includes(scroll))scroll=-1;
   if(!win&&count>=10&&count<=12&&length>=6&&l==2&&r==5){
    paths[8]=asBtn(6);paths[9]=asBtn(7);paths[10]=asBtn(count-2);paths[11]=asBtn(count-1)
   }
  }
  if(!pair&&count<8&&count>=6){paths[6]=asBtn(4);paths[7]=asBtn(5);paths[4]=paths[5]=null}
 }
 // On d-pad-only devices, horizontal directions are steering, not mode changes.
 let digital=!length||length==1&&count>=16&&abs(axes[0])>1;
 if(!length&&count<16){
  // A small button matrix can still steer and accelerate with no axis events.
  paths[14]=asBtn(count-2);paths[15]=asBtn(count-1);
  paths[count-2]=paths[count-1]=null;
  if(count<10){let base=count<6?0:2;paths[6]=asBtn(base);paths[7]=asBtn(base+1);paths[base]=paths[base+1]=null}
 }
 paths.push(digital?paths[14]:asAxis(0,0,-1),digital?paths[15]:asAxis(0,0,1));
 if(digital){paths[14]=paths[15]=null;info='digital'}
 return {paths,scroll,info}
}
function makeProfile(g){
 const key=padHardwareKey(g),stored=opts.padLinks.find(x=>x.key==key),family=identifyPad(g);
 const def=defaultPaths(g,family);
 let style=stored?.style||0,legend=['', 'xbox','ps','switch'][style]||family;
 let caps=capSets[legend]||(g.mapping=='standard'?capSets.xbox:Array.from({length:12},(_,j)=>'B'+(j+1)));
 let paths=copy(stored?.paths||def.paths);
 let labels=[...caps,...compass,...(def.info=='digital'?['←','→']:['LS ←','LS →'])];
 return {key,style,legend,family,labels,paths,base:def.paths,scroll:def.scroll,kind:def.info,custom:!!stored,
  primary:legend=='switch'?1:0,brand:/8bitdo/i.test(g.id)?'8BitDo':/gamesir/i.test(g.id)?'GameSir':/logitech/i.test(g.id)?'Logitech':/steam deck/i.test(g.id)?'Steam Deck':''}
}
const padCache=new Map();
function profileFor(g){
 let old=padCache.get(g.index);
 if(old&&old.id===g.id&&old.axes==g.axes?.length&&old.buttons==g.buttons.length&&old.mode===g.mapping&&old.options===opts)return old.profile;
 let profile=makeProfile(g);
 padCache.set(g.index,{id:g.id,axes:g.axes?.length,buttons:g.buttons.length,mode:g.mapping,options:opts,profile});
 return profile
}
function sameChannel(a,b){
 if(!a||!b||a[0]!=b[0]||a[1]!=b[1])return false;
 if(a[0]=='a')return sign(a[3]-a[2])==sign(b[3]-b[2]);
 return a[0]=='b'||a[2]==b[2]
}
function mapSlot(p,j,path){
 if(!p||!path||!validPath(path)||j<0||j>=18||!Number.isInteger(j))return;
 let clash=p.paths.findIndex((r,i)=>j!=i&&sameChannel(r,path));
 if(clash!=-1)p.paths[clash]=p.paths[j];
 p.paths[j]=path
}
function saveProfile(p){
 let saved={key:p.key,paths:copy(p.paths),style:p.style};
 if(!validProfile(saved))return;
 let others=opts.padLinks.filter(x=>x.key!=p.key);
 opts.padLinks=!p.style&&JSON.stringify(p.paths)===JSON.stringify(p.base)?others:[saved,...others].slice(0,16);
 padCache.clear();persist()
}
function capName(p,j,raw=false){
 if(!p)return [...capSets.xbox,...compass,'LS ←','LS →'][j];
 let path=p.paths[j];if(!path)return '—';
 let [kind,i,base,top]=path,src=p.base.findIndex(r=>sameChannel(r,path));
 if(!raw&&src>=0&&p.labels[src]&&(p.legend!='other'||p.kind=='standard'||p.brand=='Logitech'||src>=12))return p.labels[src];
 if(kind=='a')return 'AX'+(i+1)+(top>base?'＋':'−');
 if(kind=='h')return 'HAT '+['↑','→','↓','←'][base/2];
 return 'B'+(i+1)
}
function getHat(x){
 if(!Number.isFinite(x)||abs(x)>1||abs(x)<.06)return -1;
 let a=(x+1)*3.5;return abs(a-round(a))<.22?round(a):-1
}
function pathDepth(g,path){
 if(!path)return 0;
 const kind=path[0],i=path[1];
 if(kind=='b')return buttonDepth(g,i);
 let x=g.axes?.[i];
 if(!Number.isFinite(x))return 0;
 if(kind=='a')return sat((x-path[2])/(path[3]-path[2]));
 let hat=getHat(x),gap=abs(hat-path[2]);return +(hat>=0&&(gap<=1||gap==7))
}
function padSample(g,p=profileFor(g)){
 let mask=0,brake=0,gas=0;
 for(let j=0;j<16;j++){
  let r=p.paths[j],value=pathDepth(g,r);
  if(j==6)brake=trigger(value);if(j==7)gas=trigger(value);
  if(value>.5||r?.[0]=='b'&&g.buttons[r[1]]?.pressed)mask|=1<<j
 }
 let x=pathDepth(g,p.paths[17])-pathDepth(g,p.paths[16]);
 // A remapped pedal must never scroll or navigate the menu while being tested.
 let taken=i=>p.paths.some(t=>t?.[0]=='a'&&t[1]==i);
 let y=taken(1)?0:g.axes?.[1]||0,scroll=p.scroll<0||taken(p.scroll)?0:g.axes?.[p.scroll]||0;
 return {mask,x,y,scroll,steer:stickAxis(x,opts.padDead*.01),brake,gas}
}

// Non-standard USB and Bluetooth devices may report pedals as buttons, separate
// axes of either polarity, or opposite halves of a single axis.
let padEdit=null,learning=null;
function slotTitle(i){
 let keys=padMap(),key=Object.keys(keys).find(k=>keys[k]==i);
 const name=[0,1,2,3,4,5,'brake','gas','R','pause','pit','nos','map','tel',null,null,'left','right'][i];
 let base=i==14?L('上一模式','Mode −'):i==15?L('下一模式','Mode +'):i==8?L('切换倒挡','Reverse'):i==3?L('点火 / 复位','Restart / reset'):keyNames[key||name];
 return tr(base)
}
function cancelEdit(){padEdit=null;learning=null;modal.classList?.remove('padEditor')}
function openPadEdit(){
 if(padState.index<0||!padState.profile)return toast(L('请先连接手柄并按一个按键。','Connect a controller and press a button first.'));
 question=null;learning=null;padEdit=copy(padState.profile);modal.classList.add('padEditor');
 drawEditor();modal.showModal()
}
function drawEditor(){
 const p=padEdit,top=modal.scrollTop||0;
 let controls=[16,17,7,6,0,4,2,1,5,3,14,15,8,9,12,13,11,10];
 const prompt=L('点选要修改的功能。松开所有按键后，按一次目标键或将摇杆、扳机推到底再松开。重复绑定会交换按键。','Select an action. Release all controls, then press a button or move an axis fully and release. Duplicate assignments swap places.');
 modal.innerHTML=`<div class="stack">
 <div class="spread"><h2>${L('手柄校准','Controller setup')}</h2><b class="good">${padName()}</b></div>
 <div class="spread"><small>${L('按键标识','Button labels')}</small>${tabs([L('自动','Auto'),'Xbox','PS','Switch'],p.style,'padStyle')}</div>
 <small id="learnHint">${prompt}</small>
 <div class="linkGrid">${controls.map(j=>btn(`<span>${slotTitle(j)}</span><kbd>${capName(p,j)}</kbd>`,'teach:'+j)).join('')}</div>
 <small>${L('校准也会改变菜单按键。每种设备布局单独保存。','Changes also apply to menus. Saved separately for each device layout.')}</small>
 <div class="row">${btn(L('恢复默认','Defaults'),'padDefault','ghost')}${btn(L('取消','Cancel'),'cancel','push')}${btn(L('保存','Save'),'padSave','primary')}</div></div>`;
 modal.scrollTop=top
}
function editPad(act,j){
 if(!padEdit)return;
 if(act=='teach'){
  if(!Number.isInteger(j)||j<0||j>17)return;
  learning={j,start:performance.now(),rest:null,peak:null,quiet:0};
  modal.innerHTML=`<div class="stack"><div class="eyebrow">${L('手柄校准','Controller setup')}</div>
  <h2>${slotTitle(j)}</h2><div class="learnStep">${controlIcon('pad')}<b id="learnPrompt">${L('请松开按键，让摇杆回中','Release the controls and centre the sticks')}</b></div>
  <small>${L('检测期间不操作菜单。15 秒内未完成将取消这次绑定。','Menu input is suspended. This binding times out after 15 seconds.')}</small>
  ${btn(L('取消本次绑定','Cancel binding'),'padStop')}</div>`;
  return
 }
 if(act=='padStop')learning=null;
 if(learning)return;
 if(act=='padSave'){
  saveProfile(padEdit);cancelEdit();modal.close();
  padState.ready=false;padState.repeat='';dropPadFocus();clearPadDrive();
  toast(L('已保存此手柄的校准','Controller setup saved'));return
 }
 if(act=='padDefault'){
  padEdit.paths=copy(padEdit.base);j=0
 }
 if(['padDefault','padStyle'].includes(act)&&[0,1,2,3].includes(j)){
  let p=padEdit;p.style=j;p.legend=['','xbox','ps','switch'][j]||p.family;
  p.labels=[...(capSets[p.legend]||capSets.xbox),...compass,...(p.kind=='digital'?['←','→']:['LS ←','LS →'])]
 }
 drawEditor()
}
function learnFrame(g,state,now){
 if(now-state.start>15000)return 'timeout';
 const axes=Array.from(g.axes||[],v=>Number.isFinite(v)?v:0);
 let button=Array.from(g.buttons).findIndex((b,i)=>b?.pressed||buttonDepth(g,i)>.45);
 if(!state.rest){
  if(button>=0){state.quiet=0;return}
  if(!state.quiet||axes.some((v,i)=>abs(v-state.home[i])>.08)){state.quiet=now||1;state.home=axes;return}
  if(now-state.quiet>=220){state.rest=axes;return 'ready'}
  return
 }
 let move=0,choice;
 for(let j=0;j<axes.length&&j<128;j++){
  let a=state.rest[j],b=axes[j],delta=abs(a-b);
  if(delta<=move||delta<.14)continue;
  if(j==9&&getHat(a)<0&&getHat(b)>=0){
   move=delta;choice=asHat(j,round(getHat(b)/2)*2%8);continue
  }
  if(abs(a)>1.01||abs(b)>1.01)continue;
  move=delta;choice=asAxis(j,sat(a,-1,1),sat(b,-1,1))
 }
 // Prioritise the analog travel when a trigger reports a duplicate button.
 if(choice&&move>.38&&move>(state.best||0)){
  state.best=move;state.peak=choice
 }else if(!state.peak&&button>=0&&button<128)state.peak=asBtn(button);
 if(!state.peak)return;
 if(button<0&&move<.18)return 'bound';
 return 'release'
}
function capturePad(g,now){
 if(!learning)return false;
 let msg=learnFrame(g,learning,now);
 if(msg=='bound'||msg=='timeout'){
  if(msg=='bound')mapSlot(padEdit,learning.j,learning.peak);
  const j=learning.j;learning=null;padState.ready=false;padState.repeat='';drawEditor();
  if(msg=='timeout')$('learnHint').textContent=L('已超时，原按键保留。','Timed out. Original binding kept.');
  else{
   let el=modal.querySelector('[data-act="teach:'+j+'"]');el?.classList.add('assigned');
   el?.scrollIntoView({block:'nearest'})
  }
 }else if(msg){
  let label=msg=='ready'?L('请按键或将轴推到底','Press a button or move an axis fully'):L('已识别，请松开','Detected. Release the control');
  let prompt=$('learnPrompt');if(prompt&&prompt.textContent!=label)prompt.textContent=label
 }
 return true
}
