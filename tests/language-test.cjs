reset();opts.lang=1;W=1280;H=720;let cn=new Set(),snips=0;
function checkEnglish(s){
 s=String(s);snips++;
 if(/undefined|NaN/.test(s))throw Error(s.slice(max(0,s.search(/undefined|NaN/)-120),s.search(/undefined|NaN/)+140));
 for(let v of s.match(/[^<>"\n]*[\u3400-\u9fff][^<>"\n]*/g)||[])if(v.trim()!='中文')cn.add(v.trim().slice(0,124));
}
let show=o=>checkEnglish(tr(o));
function mainEnglish(){
 renderUI();checkEnglish(ui.innerHTML);
 for(let p in dataPages){
  if(p=='brief')lesson=4;
  go(p);checkEnglish(ui.innerHTML);
  if(p=='tune'||p=='settings')for(let i=0;i<(p=='tune'?3:6);i++){action('section:'+i);checkEnglish(ui.innerHTML)}
 }
 for(let m of ['pass','single','practice','cup','endurance','drag']){
  mode=m;for(let i=0;i<16;i++){
   save.track=i;if(passes[i])save.hill=i;
   show(trackPage())
  }
 }
 go('store');for(let g of Object.keys(groups)){group=g;
  for(let p of g=='frame'?frames.slice(1):Object.values(parts)){selected=p.id;renderUI();checkEnglish(ui.innerHTML);show(itemInfo(p))}
 }
 for(let j=0;j<4;j++){lesson=4+(j>>1);lessonStep=j%2;show(brief())}
 for(let touch of [true,false]){
  opts.touch=touch;show(school());show(home());
  for(let j of [0,1,2,3,6]){
   lesson=j;race=raceCreate(car(),0,'school',1);
   for(let k=0;k<[4,7,6,7,0,0,3][j];k++){lessonStep=k;show(lessonBox())}
   show(lessonEnd());show(touchControls())
  }
 }
 for(let k of ['e1','e0','e6','m2','m4']){
  tune=makeCar(1,k,k.startsWith('m')?'g9':'g5');if(k.startsWith('m')){fit(tune,'b1');fit(tune,'u1')}
  for(let j=0;j<3;j++){section=j;show(tunePage())}
 }
 for(let v of [0,1,2,3])show(stagePicker(parts.e0,{...stockTune(),...stageData(parts.e0,v)}))
 ctx.fillText=(s)=>checkEnglish(s);
 for(let j of roads.map(t=>t.id))for(let c of [makeCar(),makeCar(0,'e0','g1'),makeCar(0,'e0','g8')]){
  race=raceCreate(c,j,'single',1);opts.tel=true;show(pausePage());show(touchControls());hudDraw(race);race.countdown=-1;
  for(let f of race.road.forks){for(let at of [f.start-90,f.start+50,f.end-20]){race.me.s=at;race.me.branch=at<f.start?0:f.id;hudDraw(race)}}
  race.over='finish';finish();checkEnglish(ui.innerHTML);
 }
 reset()
}
mainEnglish();
console.log('checked',snips,'untranslated',cn.size,[...cn]);assert(!cn.size);
