// Scores use 16 steps per bar. All voices share a short mono sample bank.
// Only the look-ahead window is scheduled, even when a race lasts hours.
const radioList=[
 ['弧线竞速','Apex Line','Original'],
 ['跨海晨光','Daybreak Span','128 BPM / Synthwave'],
 ['隧道脉冲','Bore Pulse','156 BPM / Breakbeat'],
 ['雪线之后','Above the Snow','104 BPM / Chill']
];
const radioName=i=>L(radioList[i][0],radioList[i][1]);
const voiceRoots={bass:33,reed:69,bell:72,pad:60};
function makeVoices(ctx){
 const sr=24000,bank={},rng=randGen(7261);
 for(let [k,len] of Object.entries({kick:.38,snare:.29,tick:.086,splash:.41,bass:1.24,reed:1.49,bell:1.95,pad:4.32})){
  let buf=bank[k]=ctx.createBuffer(1,round(sr*len),sr),d=buf.getChannelData(0),prev=0;
  let freq=440*2**(((voiceRoots[k]||69)-69)/12);
  for(let j=0;j<d.length;j++){
   let t=j/sr,w=TAU*freq*t,n=rng()*2-1,hp=(n-prev)*.5,v=0;prev=n;
   switch(k){
    case 'kick':v=sin(TAU*(48*t+2.84*(1-exp(-56*t))))*exp(-10*t)+hp*.23*exp(-231*t);break;
    case 'snare':v=.47*sin(TAU*183*t+1.8*(1-exp(-45*t)))*exp(-24*t)+(.44*n+.38*hp)*exp(-13*t)*(1-.64*exp(-115*t));break;
    case 'tick':case 'splash':v=(.72*hp+.13*sin(34997*t)*sin(18101*t)+.14*sin(42700*t))*exp((k==='tick'?-57:-11)*t);break;
    case 'bass':v=Math.tanh((1.08*sin(w)+.32*sin(2*w)+.21*sin(3*w)*exp(-10*t))*1.4)*exp(-1.96*t);break;
    case 'reed':v=(.48*sin(w+.29*sin(30*t)+.53*sin(w*2)*exp(-7*t))+.31*sin(w*1.003)+.16*sin(w*2.004))*exp(-2.34*t);break;
    case 'bell':v=(.67*sin(w+2.51*exp(-7*t)*sin(w*2.006))+.23*sin(w*.999)+.09*sin(w*4.01)*exp(-5*t))*exp(-3.14*t);break;
    case 'pad':v=(.37*sin(w*1.003)+.32*sin(w*.997)+.16*sin(w*2)+.11*sin(w*3.001))*(1-exp(-6*t))*exp(-.44*t);break;
   }
   d[j]=v*min(1,j/(k==='kick'?10:75),(d.length-1-j)/740)
  }
 }
 return bank
}
function radioScore(index){
 const {bpm,key,changes,tune}=[
  null,
  {bpm:128,key:38,changes:[[0,3,10],[-5,3,7],[-2,4,9],[-7,3,10],[-9,4,11],[-5,3,10],[0,3,7],[-2,4,7]],
   tune:[[0,12],[3,15],[6,19],[8,22],[11,19],[14,14]]},
  {bpm:156,key:34,changes:[[0,3,7],[-2,4,9],[0,3,10],[5,3,10],[3,4,7],[-2,4,7],[-4,4,11],[0,3,10]],
   tune:[[1,7],[4,14],[7,15],[10,12],[13,7],[15,10]]},
  {bpm:104,key:36,changes:[[0,4,11],[4,3,10],[-3,3,7],[2,3,10],[5,4,11],[7,4,10],[4,3,7],[-3,3,10]],
   tune:[[0,16],[5,19],[7,14],[10,12],[14,9]]}
 ][index],beat=15/bpm,events=[],bars=48;
 for(let bar=0;bar<bars;bar++){
  let scene=floor(bar/8),b=bar%8,[delta,third,seventh]=changes[(b+(scene===3?4:0))%8];
  let root=key+delta,quiet=scene===3||bar<4||bar>=46,peak=scene===2||scene===4;
  let addNote=(s,k,m,g,l=1.8,pan=0)=>events.push({t:(bar*16+s)*beat,k,m,g,len:l*beat,pan});
  for(let [i,off] of [0,third,7,seventh===7?14:seventh].entries()){
   addNote(0,'pad',root+24+off,.15,16,i%2?.56:-.56)
  }
  if(!quiet){
   let kick=index===1?[0,4,8,12]:index===2?(b%2?[0,3,9,14]:[0,7,10]):[0,6,11];
   for(let t of kick)addNote(t,'kick',0,.67,3);
   for(let t of [4,12])addNote(t,'snare',0,.5);
   if(index===2||b===7)for(let t of [6.08,11,15])addNote(t,'snare',0,b===7?.32:.14,1,-.25);
   for(let i=0;i<16;i+=index===2&&peak?1:2){
    let open=i%8===6&&index!==3;
    addNote(i+(index===3&&i%4?.18:0),open?'splash':'tick',0,i%4===2?.25:.14,open?2.6:1,i%4?-.29:.29)
   }
  }else if(b===3||b===7)addNote(14,'splash',0,.24,3,.52);
  let pattern=quiet?[0,10]:index===1?[2,6,10,13,14]:index===2?[0,3,6,10,11,14]:[0,5,8,11.16,14];
  for(let t of pattern)addNote(t,'bass',root+(t===11||t===13?12:t===14&&b%2?7:0),quiet?.31:.46,quiet?7:t===13||t===10&&index===2?1:2.32);
  if(!quiet||scene===3){
   let chord=[0,7,third+12,12,seventh,7,third,7];
   for(let i=0;i<8;i+=peak||index===1?1:2){
    let n=chord[(i+b*2)%8]+root+24;
    addNote(i*2+(index===2?1:0),'bell',n,index===3?.21:.126,3,.42*cos(i*2.13))
   }
  }
  if(peak||scene===1&&b%2===0||scene===5){
   let phrase=b%2?tune.slice(0,4).reverse():tune;
   for(let i=0;i<phrase.length;i++){
    let t=tune[i][0],n=phrase[i][1],m=key+24+n+(scene===4&&b<4?12:0);
    if(b===7&&i>=2)break;
    addNote(t,index===3?'bell':'reed',m,.224,b===7?5.9:2.76,.1);
    addNote(t+3,'reed',m,.067,2.1,-.47)
   }
  }
 }
 let duration=bars*16*beat;
 return {duration,events:events.filter(e=>e.t<duration-.01).sort((a,b)=>a.t-b.t)}
}

let radioBank,radioRun,radioOriginal,radioUnavailable=false;
function radioPlay(index){
 let a=audioCtx;
 if(!a||!bus.music)return;
 let now=a.currentTime,old=radioRun;
 if(old){
  old.mix.gain.cancelScheduledValues(now);
  old.mix.gain.setTargetAtTime(0,now,.035);
  if(old.source)old.source.stop(now+.18);
  setTimeout(()=>old.mix.disconnect(),300)
 }
 radioRun=null;
 if(!index&&!radioOriginal){
  if(radioUnavailable)index=1;
  else return
 }
 let mix=a.createGain();mix.connect(bus.music);
 let s=radioRun={index,mix,cursor:0,start:now+.035};
 mix.gain.value=0;mix.gain.setTargetAtTime(index?.39:1,now,.032);
 if(index===0){
  let node=s.source=a.createBufferSource();node.buffer=radioOriginal;
  node.loop=opts.radio===1;node.connect(mix);node.start(s.start);
  s.end=node.loop?Infinity:s.start+radioOriginal.duration
 }else{
  radioBank??=makeVoices(a);
  s.score=radioScore(index);
  s.start=a.currentTime+.03;s.end=s.start+s.score.duration
 }
 let label=$('radioNow');if(label)label.textContent=radioName(index);
 radioStep()
}
function radioStep(){
 let s=radioRun,a=audioCtx;if(!s||!a)return;
 let now=a.currentTime;
 if(now>=s.end)return radioPlay(opts.radio?s.index:(s.index+1)%radioList.length);
 if(!s.score)return;
 let notes=s.score.events;
 while(s.cursor<notes.length&&s.start+notes[s.cursor].t<now+.38){
  let e=notes[s.cursor++],t=s.start+e.t;
  if(t<now-.08||!opts.vol.music||!opts.vol.master)continue;
  let node=a.createBufferSource(),amp=a.createGain(),pan=a.createStereoPanner?.();
  node.buffer=radioBank[e.k];node.connect(amp);
  if(pan){pan.pan.value=e.pan;amp.connect(pan);pan.connect(s.mix)}else amp.connect(s.mix);
  if(e.m)node.playbackRate.value=2**((e.m-voiceRoots[e.k])/12);
  amp.gain.value=e.g;
  amp.gain.setTargetAtTime(.00001,t+e.len*.85,min(.098,.12*e.len));
  node.start(t);node.stop(t+e.len+.38)
 }
}
function radioPanel(){
 let n=radioRun?.index??max(0,opts.radio-1);
 return panel(`<h3>${L('车载电台','Soundtrack')}</h3>
 <div class="radioInfo"><small>${L('正在播放','Now playing')}</small><strong id="radioNow">${radioName(n)}</strong></div>
 <div class="radioList">${radioList.map((item,i)=>btn(`<i>0${i+1}</i><b>${radioName(i)}</b><small>${item[2]}</small>`,'radio:'+(i+1),opts.radio===i+1?'active':'',!i&&radioUnavailable)).join('')}</div>
 <div class="row">${btn(L('顺序循环','Play all'),'radio:0',opts.radio===0?'active':'')}${btn(L('下一首','Next track'),'nextTrack')}</div>
 <p>${L('点选曲目可单曲循环。','Select a title to loop that track.')}</p>`)
}
