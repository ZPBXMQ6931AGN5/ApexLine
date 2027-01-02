// Render loop, graphics presets, accumulator and context recovery
let last=0,acc=0,framesSince=0,mark=0,autoLevel=isMobile?0:2,slow=0,fast=0,testing=false,benchText='',dyn=1,painted=0;
function resolutionText(){return glCanvas.width+' × '+glCanvas.height+' px · '+range+' m · '+tr(qualityNames[quality+1])}
function resize(){
 W=innerWidth||1280;H=innerHeight||720;sizeControls();
 quality=opts.quality==0?autoLevel:opts.quality==5?2:opts.quality-1;
 let px=min(devicePixelRatio||1,isMobile?1.47:1.55);
 let scale=opts.quality==5?opts.scale/100:(isMobile?[.74,.88,1,1.18]:[1,1,1,1.22])[quality];
 if(!isMobile&&quality<2)px=min(px,quality===0?1:1.25);
 if(!opts.quality)scale*=dyn;
 range=opts.quality==5?opts.distance:[240,330,445,610][quality];
 let ratio=min(px*scale,sqrt((isMobile?[1260000,1480000,1880000,2400000][quality]:[2073600,2940000,4100000,5400000][quality])/(W*H)));
 glCanvas.width=round(W*ratio);glCanvas.height=round(H*ratio);gl.viewport(0,0,glCanvas.width,glCanvas.height);
 pix=min(2,devicePixelRatio||1);hud.width=round(W*pix);hud.height=round(H*pix);ctx.setTransform(pix,0,0,pix,0,0);
 document.documentElement.style.setProperty('--scale',opts.ui);dirty=true
}
function reportError(s){
 loadbox.style.display='grid';$('loadingText').textContent=tr('启动或渲染失败 · '+s+'\n请开启 WebGL2 与硬件加速后重新加载。');if(!$('reload')){let el=document.createElement('button');el.id='reload';el.textContent=tr('重新加载');el.onclick=()=>location.reload();loadbox.append(el)}
}
glCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;loseFocus();loadbox.style.display='grid';$('loadingText').textContent=tr('图形上下文已中断，等待恢复…')});
glCanvas.addEventListener('webglcontextrestored',()=>{try{startGL();if(race)buildWorld(race.road);resize();lost=false;last=performance.now();loadbox.style.display='none'}catch(e){reportError(e.message)}});
window.addEventListener('error',e=>reportError(e.message));window.addEventListener('resize',()=>{if(gl)resize()});
const nextFrame=()=>new Promise(requestAnimationFrame);
async function benchmark(){
 if(testing||race)return;testing=true;let old=opts.quality,temp=raceCreate(needed(car())?makeCar():copy(car()),0,'single',1);
 
 let results=[];temp.countdown=0;temp.me.inp.gas=1;temp.me.a.brake=true;
 try{
  buildWorld(temp.road);
  for(let j of [1,2,3,4,0,5]){
   opts.quality=j;resize();$('rate') .textContent=tr('测试中 · '+qualityNames[j])+' · '+resolutionText();await nextFrame();
   temp=raceCreate(makeCar(),0,'single',1,isMobile);temp.me.inp.gas=1;temp.me.a.brake=true;temp.countdown=0;raceDraw(temp,1);await nextFrame();let t=performance.now(),n=0;
   do{await nextFrame();for(let step=0;step<2;step++)tick(temp);raceDraw(temp,.98);hudDraw(temp);n++}while(performance.now()-t<1650);
   let fps=n*1000/(performance.now()-t);results.push(qualityNames[j]+' '+glCanvas.width+'×'+glCanvas.height+' · '+fps.toFixed(1)+' FPS')
  }
  benchText=results.join('　');$('rate').textContent=tr(benchText)
 }finally{opts.quality=old;testing=false;resize();last=performance.now()}
}
function frameLoop(now){
 requestAnimationFrame(frameLoop);if(testing||lost||document.hidden){last=now;return}
 const elapsed=min(.25,max(0,(now-last)/1000));last=now;showTime+=elapsed;
 pollPad(now);
 // A controller can start or retry a race inside this frame. Wait for both
 // loading frames before drawing the new world, including if the menu was dirty.
 if(page=='loading'||testing)return;
 if(page=='drive'&&race){
  let r=race;acc+=elapsed;
  if(rDown!=null&&now-rDown>650){resetAction(true);rDown=null}
  while(acc+1e-10>=DT&&!r.over&&page=='drive'){driveInput();tick(r);acc-=DT;if(r.mode=='school')updateLesson()}
  if(race!==r)return;
  raceDraw(r,sat(acc/DT));hudDraw(r);
  if(r.over){finish();return}
  if(r.time-lastSave>=10||r.time<lastSave){lastSave=r.time;commitDamage();if(dirtySettings){persist();dirtySettings=false}}
  if(isTouch())updateDeck();
  framesSince++;
  if(now-mark>999){
   fps=framesSince*1000/(now-mark);framesSince=0;mark=now;
   if(!opts.quality){
    let aim=isMobile?29:57;
    slow=fps<aim*.81?slow+1:0;fast=fps>=aim?fast+1:0;
    if(slow>=2&&(autoLevel>0||dyn>.78)){if(autoLevel>0)autoLevel--;else dyn=.77;resize();slow=0}
    if(fast>=9&&!isMobile&&autoLevel<2){if(dyn<1)dyn=1;else autoLevel++;resize();fast=0}
   }
  }
 }else if(dirty||(['home','garage'].includes(page)&&now-painted>66&&!matchMedia('(prefers-reduced-motion: reduce)').matches)){
  if(race){raceDraw(race,1);hudDraw(race)}
  else displayCar(car(),page=='garage');
  dirty=false;painted=now
 }
 soundFrame()
}
function init(){
 try{
  restore();syncLanguage();restoreOfficial();startGL();resize();renderUI();displayCar(car());loadbox.style.display='none';
  last=mark=performance.now();requestAnimationFrame(frameLoop)
 }catch(e){reportError(e.message)}
}
init();
