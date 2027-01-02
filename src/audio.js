// AVA-03. Generate seamless single-engine cycles at 1800 rpm, mix two loads.
let audioCtx,bus={},sources={},prevGear='',prevImpact=0,prevCount=0,audioProblem=false;
function startAudio(){
 if(audioCtx){if(audioCtx.state=='suspended')audioCtx.resume().catch(()=>{});return}
 try{
  const a=audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  for(let k of Object.keys(volNames)){
   let g=bus[k]=a.createGain();g.gain.value=opts.vol[k]*.01;g.connect(k=='master'?a.destination:bus.master)
  }
  let sr=24000,rand=randGen(15);
  function layer(k,group,fn,filter=0){
   let data=a.createBuffer(1,sr,sr),A=data.getChannelData(0);
   for(let i=0;i<sr;i++)A[i]=fn(TAU*i/sr,i);
   let node=a.createBufferSource(),g=a.createGain();g.gain.value=0;node.buffer=data;node.loop=true;node.connect(g);
   if(filter){let f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=filter;g.connect(f);f.connect(bus[group])}else g.connect(bus[group]);
   node.start();sources[k]={node,g}
  }
  layer('idle','engine',t=>.59*sin(t*60+.27*sin(t*30))+.21*sin(120*t)+.08*sin(t*241)+.1*sin(t*30),540);
  layer('load','engine',t=>Math.tanh(.38*sin(t*60)+.25*sin(t*90)+.25*sin(t*120)+.29*sin(t*180+.18*sin(t*30))+.16*sin(300*t)+.12*sin(420*t)+.08*sin(479*t)),1800);
  layer('motor','engine',t=>sin(450*t)*.6+.25*sin(901*t)+.12*sin(360*t));
  layer('gear','gear',t=>sin(146*t)+.24*sin(291*t),740);
  layer('blow','engine',t=>(rand()-.5)*.69+.24*sin(t*1250),3320);
  layer('road','road',t=>rand()*2-1,640);layer('screech','road',t=>.51*sin(834*t+2*sin(t*22))+.29*sin(924*t)+.31*(rand()-.5),1930);
  layer('siren','siren',t=>sin(t*747+136*cos(t*2))*.71+.21*sin(1494*t+272*cos(2*t)));
  let elem=$('sound'),raw=atob(elem.textContent.trim()),buf=new Uint8Array(raw.length);for(let j=0;j<raw.length;j++)buf[j]=raw.charCodeAt(j);
  if(opts.radio>1)radioPlay(opts.radio-1);
  elem.remove();a.decodeAudioData(buf.buffer).then(buffer=>{
   radioOriginal=buffer;
   if(!radioRun)radioPlay(max(0,opts.radio-1))
  }).catch(()=>{
   radioUnavailable=true;if(!radioRun)radioPlay(1);
   toast(L('原声解码失败，已启用合成曲目','Original track unavailable. Playing synthesized music.'))
  });
  a.resume().catch(()=>toast('请再点击画面启用声音'))
 }catch{audioProblem=true;toast('无法启用音频，请检查浏览器声音权限')}
}
function cue(f,d,level,noise=false){
 if(!audioCtx||audioProblem)return;let a=audioCtx,t=a.currentTime,g=a.createGain(),n;
 if(noise){n=a.createBufferSource();n.buffer=sources.road.node.buffer;n.playbackRate.value=.45}
 else{n=a.createOscillator();n.type='sine';n.frequency.setValueAtTime(f,t);n.frequency.exponentialRampToValueAtTime(f*.8,t+d)}
 g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);n.connect(g);g.connect(bus.gear);n.start();n.stop(t+d)
}
function soundFrame(){
 let a=audioCtx;if(!a||audioProblem)return;
 radioStep();
 let active=page=='drive'&&race,b=active?race.me:null;
 let level=(k,r,v)=>{let s=sources[k];s.node.playbackRate.setTargetAtTime(sat(r,.06,6),a.currentTime,.045);s.g.gain.setTargetAtTime(v,a.currentTime,.042)};
 for(let k of Object.keys(bus))bus[k].gain.setTargetAtTime(opts.vol[k]*.01*(k=='music'?(active?.35:.82):1),a.currentTime,.073);
 if(!b){for(let k in sources)level(k,1,0);return}
 let e=b.q.e,n=b.rpm/1800*(e.cyl||4)/4,v=abs(b.v),load=b.gas;
 level('idle',n,e.ev||b.stall?0:.227*(1-load*.31));
 level('load',n,e.ev||b.stall?0:.061+load*.26);
 level('motor',.31+b.rpm/(5700+(e.kw-100)*10),e.ev?(.014+.092*load+.01*b.regen/12):0);
 level('gear',.13+v/18,v>.2?.021+(1-b.q.g.eff)*.25:0);
 level('blow',.7+1.5*b.boost,b.boost*.069);level('road',.41+v/58+(b.surface==2?.32:0),min(.34,v*(b.surface==2?.0095:b.surface==1?.0074:.006)));
 level('screech',.8+v*.006+sin(showTime*15)*.033,v<1?0:sat((b.squeal-.17)*.82+sat(abs(b.slide.angle)/27)*.19,0,.31));
 level('siren',1,max(0,...race.police.map(o=>sat(1-abs(o.s-b.s)/112)*.135)));
 if(prevGear!=b.n&&b.gearT)cue(138,b.q.g.shift+.03,.14);
 prevGear=b.n;if(b.impact>prevImpact+.72)cue(99,.31,min(.58,b.impact*.042),true);prevImpact=b.impact;
 let nCount=ceil(race.countdown);if(nCount!=prevCount&&nCount<=3&&nCount>=0)cue(nCount?570:990,nCount?.125:.38,.19);prevCount=nCount
}
for(let k of ['pointerdown','keydown'])window.addEventListener(k,startAudio,{capture:true});
