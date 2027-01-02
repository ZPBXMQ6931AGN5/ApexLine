// MOD / APEX LINE text packages, schema 1. Only whitelisted data is read.
// Mounting never evaluates code, opens network connections or follows paths.
const packs=[],roadCache=new Map(),baseFrames=frames.length;
let vehiclePack=null,modBusy=false,modNote='',modRoot='',modHandle=null;
const modIssue=k=>{throw Error(k)};
function modObject(v,k){
 if(!v||typeof v!=='object'||Array.isArray(v))modIssue(k);
 return v
}
function modArray(v,k,n=0,m=Infinity){
 if(!Array.isArray(v)||v.length<n||v.length>m)modIssue(k);
 return v
}
function modNum(v,k,a,b,integer=false){
 if(!Number.isFinite(v)||v<a||v>b||integer&&!Number.isInteger(v))modIssue(k+' ['+a+'–'+b+']');
 return v
}
function modText(v,k,l=42){
 if(typeof v!='string'||!v.trim()||v.length>l||/[<>&"`\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(v))modIssue(k);
 return v.trim()
}
function modEnum(v,k,choices){if(!choices.includes(v))modIssue(k);return v}
function modId(v){
 if(typeof v!='string'||!(/^[a-z][a-z0-9_-]{0,39}$/).test(v))modIssue('id');
 return v
}
function modColor(v){
 if(typeof v!='string'||!/^#[0-9a-f]{6}$/i.test(v))modIssue('color #RRGGBB');
 return parseInt(v.slice(1),16)
}
function modKeys(o,keys){
 let allowed=new Set(keys.split(' '));
 for(let key of Object.keys(o))if(!allowed.has(key))modIssue('field '+key.slice(0,38))
}
function readPackage(name,raw){
 if(/\.gpx$/i.test(name))return readGPX(name,raw);
 let type=name.toLowerCase().endsWith('.map')?'map':name.toLowerCase().endsWith('.car')?'car':modIssue('extension');
 let v=modObject(JSON.parse(raw.replace(/^\uFEFF/,''),(k,a)=>{
  if(['prototype','__proto__','constructor'].includes(k))modIssue('reserved key');return a
 }),'JSON');
 modKeys(v,'format version id name revision '+(type=='map'?'tracks attribution':'frames parts'));
 if(v.version!==1||v.format!=='apex.'+type)modIssue('format / version');
 let id=modId(v.id),revision=modNum(v.revision??1,'revision',1,999999,true);
 let pack={id,type,revision,key:type+'-'+id+'-'+revision,name:modText(v.name,'name'),file:name,slot:0};
 if(type=='map'){
  pack.attribution=v.attribution===undefined?'':modText(v.attribution,'attribution',320);
  let codes=new Set();
  pack.tracks=expandRoutes(modArray(v.tracks,'tracks',1,16)).map((t,j)=>{
   try{let m=readTrack(t,pack);if(codes.has(m.num))modIssue('duplicate code');codes.add(m.num);return m}
   catch(e){modIssue('tracks['+j+'] · '+e.message)}
  }).sort((a,b)=>a.num-b.num);
  connectStages(pack.tracks)
 }else readVehiclePack(v,pack);
 return pack
}
function readVenue(o){
 if(o===undefined)return null;
 modKeys(modObject(o,'venue'),'kind kerbs pits treeLine');
 let kind=modEnum(o.kind,'venue.kind',['gp','forest','climb']);
 let pits=modEnum(o.pits??'none','venue.pits',['none','left','right']);
 let kerbs=modArray(o.kerbs??['#cf3224','#f3eee2'],'venue.kerbs',2,2).map(modColor);
 let treeLine=modNum(o.treeLine??10100,'venue.treeLine',-500,10100);
 return {kind,kerbs,pitSide:pits==='none'?0:pits==='left'?-1:1,treeLine}
}
function readTrack(t,pack){
 modObject(t,'track');
 modKeys(t,'code name kind description length laps points radius lanes laneWidth altitude height biome road speed districts structures forks surfaces traffic police wet rough grip sky ground rock weather time unlock markings landmarks topology next widths bank shoulder buffer lines environment timing splits centerLines opposing venue extensions');
 const point=modEnum(t.topology??'loop','topology',['point','loop'])==='point';
 if(typeof t.code!='string'||!/^[0-9A-F]$/i.test(t.code))modIssue('code');
 const num=parseInt(t.code,16),key=pack.key+'-'+num,len=modNum(t.length,'length',point?200:1200,60000,true);
 const name=modText(t.name,'name'),laps=modNum(t.laps??(point?1:2),'laps',1,point?1:12,true),kind=modText(t.kind??'Circuit','kind');
 const price=modNum(t.unlock??0,'unlock',0,num<10?0:10000000,true);
 const raw=modArray(t.points,'points',point?2:5,point?20000:1500).map(a=>modArray(a,'point',2,2).map(x=>modNum(x,'coordinate',-100000,100000)));
 if(raw[0][0]||raw[0][1]||!point&&(raw[1][0]!==0||raw[1][1]<=0||raw.at(-1)[0]!==0||raw.at(-1)[1]>=0))modIssue('points · start tangent');
 let distance=0;
 for(let i=0;i<raw.length-Number(point);i++){
  let a=raw[i],b=raw[(i+1)%raw.length],c=raw[(i+2)%raw.length],d=hypot(b[0]-a[0],b[1]-a[1]);
  if(d<(point?.01:8)||(!point||i+2<raw.length)&&abs(ang(atan2(c[0]-b[0],c[1]-b[1])-atan2(b[0]-a[0],b[1]-a[1])))>3.11)modIssue('points · zero or reversed edge');
  distance+=d
 }
 if(distance>len*4||distance<len*.25)modIssue('points / length');
 let laneData=modArray(t.lanes??[[0,2]],'lanes',1),lanes=[],tapers=[];
 for(let [i,row] of laneData.entries()){
  let [at,to]=modArray(row,'lanes',2,2),from=lanes.at(-1);
  modNum(to,'lane count',2,5,true);
  if(!i){if(at!==0)modIssue('lanes[0]')}
  else{
   modNum(at,'taper',max(210,(tapers.at(-1)?.at||0)+250),len-210);
   if(abs(to-from)!==1)modIssue('lane step');
   tapers.push({at,from,to,side:max(from,to)%2?1:-1,half:92})
  }
  lanes.push(to)
 }
 if(!point&&lanes[0]!==lanes.at(-1))modIssue('lane seam');
 let altitude=modNum(t.altitude??0,'altitude',-500,9500);
 let heights=modArray(t.height??[[0,0],[len,0]],'height',2);
 for(let [i,row] of heights.entries()){
  let [at,y]=modArray(row,'height',2,2),prev=heights[i-1];
  modNum(at,'height s',0,len);modNum(y,'height m',-500-altitude,10000-altitude);
  if(prev&&(at<=prev[0]||abs(y-prev[1])>(at-prev[0])*.22))modIssue('height grade')
 }
 if(heights[0][0]||heights[0][1]||heights.at(-1)[0]!==len||!point&&heights.at(-1)[1])modIssue('height seam');
 const heightAt=s=>{
  if(point)return profileValue(heights,s);
  let a=0,b=heights.length-1;
  while(b-a>1){let j=(a+b)>>1;if(s<heights[j][0])b=j;else a=j}
  return mix(heights[a][1],heights[b][1],ease((s-heights[a][0])/(heights[b][0]-heights[a][0])))
 };
 let biome=modNum(t.biome??3,'biome',0,9,true);
 const sky=t.sky===undefined?null:modArray(t.sky,'sky',4,4).map((x,j)=>j==3?modNum(x,'night',0,1):modColor(x));
 const ground=t.ground==null?null:modColor(t.ground),rock=t.rock==null?null:modColor(t.rock);
 const road=modText(t.road??t.code,'road',8),speed=modNum(t.speed??80,'speed',15,220,true);
 let last=-1;
 let places=modArray(t.districts??[[0,name,name,'woods']],'districts',1,40).map(row=>{
  let [at,cn,en,style]=modArray(row,'district',4,4);
  modNum(at,'district s',last+1,len-1);last=at;
  return [at,modText(cn,'district'),modText(en,'district'),modEnum(style,'district style',Object.keys(siteLists))]
 });
 if(places[0][0])modIssue('districts[0]');
 let titles=[],spans=[],branches=[],forks=[],surfaces=[];
 for(let a of modArray(t.structures??[],'structures',0,32)){
  let [tag,start,end,cn,en,style,model]=modArray(a,'structure',5,7);
  if(model!==undefined&&!['suspension','stayed'].includes(style))modIssue('bridge profile');
  modNum(start,'structure s',(spans.at(-1)?.[2]??0)+12,len-100);modNum(end,'structure end',start+80,len-10);
  spans.push([modEnum(tag,'structure type',['T','B','V']),start,end,style===undefined?null:modEnum(style,'structure style',tag==='T'?tunnelKinds:bridgeKinds)]);
  if(model!==undefined)spans.at(-1).push(modEnum(model,style+' profile',Object.keys(style==='stayed'?stayedProfiles:suspensionProfiles)));
  titles.push(modText(cn,'structure',24)+' '+modText(en,'structure'))
 }
 for(let a of modArray(t.surfaces??[],'surfaces')){
  let [start,end,type]=modArray(a,'surface',3,3);
  modNum(start,'surface s',surfaces.at(-1)?.[1]??0,len-5);modNum(end,'surface end',start+5,len);
  surfaces.push([start,end,modNum(type,'surface type',0,5,true)])
 }
 for(let a of modArray(t.forks??[],'forks',0,8)){
  let [at,end,side,count,offset,lift,cn,en]=modArray(a,'fork',8,8);
  modNum(at,'fork start',forks.length?forks.at(-1).at+forks.at(-1).D+460:340,len-750);
  modNum(end,'fork end',at+420,len-280);
  modNum(offset,'fork offset',-min(220,(end-at)*.15),min(220,(end-at)*.15));
  if(abs(offset)<18||spans.some(([,x,y])=>x<end+160&&y>at-160)||tapers.some(t=>t.at>at-320&&t.at<end+320))modIssue('fork clearance');
  forks.push({id:forks.length+1,at,D:end-at,side:modEnum(side,'fork side',[-1,1]),lanes:modNum(count,'fork lanes',1,2,true),
   lift:modNum(lift,'fork lift',-12,12),short:offset<0,amp:abs(offset)});
  branches.push([modText(cn,'fork'),modText(en,'fork')])
 }
 const landmarks=modArray(t.landmarks??[],'landmarks',0,256).map((node,i)=>{
  modKeys(modObject(node,'landmark'),'at side offset boxes');
  const at=modNum(node.at,'landmark s',0,len-1),side=modEnum(node.side,'side',[-1,1]);
  const offset=modNum(node.offset,'offset',6,110);
  let r=0;
  const boxes=modArray(node.boxes,'landmark boxes',1,256).map(row=>{
   let [x,y,z,w,h,d,color,mat=0,yaw=0]=modArray(row,'landmark box',7,9);
   modNum(x,'x',-38,38);modNum(z,'z',-38,38);modNum(y,'y',-24,160);
   for(let size of [w,d])modNum(size,'footprint',.02,76);
   modNum(h,'height',.02,220);
   r=max(r,hypot(x,z)+hypot(w,d)*.5);
   return [x,y,z,w,h,d,modColor(color),modEnum(mat,'material',[0,2,3,4,16,19]),modNum(yaw,'yaw',-360,360)*PI/180]
  });
  if(r>40||offset<r+3)modIssue('landmark clearance '+i);
  return {at,side,offset,boxes,r}
 });
 const markings=t.markings===undefined?null:modArray(t.markings,'markings',0,64).map((item,i)=>{
  const [at,type,value]=modArray(item,'marking',2,3);
  modNum(at,'marking s',48,len-90);
  modEnum(type,'marking type',['speed','crosswalk','school','slow','gap','noPass','winding','parking']);
  if(item.length===3&&type!='speed')modIssue('marking value');
  return [at,type,type=='speed'?modNum(value??speed,'marking speed',15,220,true):0]
 });
 let flow=modObject(t.traffic??{},'traffic');modKeys(flow,'direction spacing speed fleet');
 let traffic={direction:modEnum(flow.direction??'none','direction',['none','same','both']),
  spacing:modNum(flow.spacing??600,'spacing',250,4000),speed:modNum(flow.speed??65,'traffic speed',15,160),
  fleet:modArray(flow.fleet??[0,1,2,3],'fleet',1).map(n=>modNum(n,'vehicle',0,4,true))};
 let opposing=modEnum(t.opposing??(traffic.direction==='both'),'opposing',[false,true]);
 if(traffic.direction!=='none'&&opposing!==(traffic.direction==='both'))modIssue('opposing / traffic');
 let centerLines=[],prior=0;
 for(let row of modArray(t.centerLines??[],'centerLines',0,2048)){
  let [a,b,k]=modArray(row,'centerLines row',3,3);
  modNum(a,'centerLines start',prior,len);modNum(b,'centerLines end',a+.001,len);
  centerLines.push([a,b,modEnum(k,'centerLines type',centrePaint)]);prior=b
 }
 if(centerLines.length&&(!opposing||t.lines===false))modIssue('centerLines · enable opposing and lines');
 let wet=modNum(t.wet??0,'wet',0,1),mu=modNum(t.grip??1,'grip',.45,1.5),rough=modNum(t.rough??0,'rough',0,.85);
 let route=[name,kind,modText(t.weather??(wet?'Rain':'Clear'),'weather'),modText(t.time??'Day','time'),0,modNum(t.police??0,'police',0,5,true),laps,8,mu,wet,rough,raw.map(a=>a.map(v=>v/10))];
 let spec=[len,lanes,0,modNum(t.radius??110,'radius',18,1200),0,800,modText(t.description??kind,'description',160)];
 return {...stageOptions(t,len,point),venue:readVenue(t.venue),opposing,centerLines,num,key,route,spec,biome,sky,ground,rock,altitude,heightAt,tapers,spans,forks,surfaces,landmarks,markings,price,traffic,
  laneWidth:modNum(t.laneWidth??3.75,'laneWidth',3.25,4.5),gazette:[road,speed,branches,titles,places]}
}

// A package's installation IDs are scoped to its own stable ID and revision.
// Asset declarations never inherit properties from a built-in part.
function readVehiclePack(v,pack){
 const used=new Set();
 function fields(o){
  let code=modId(o.id);
  if(used.has(code))modIssue('duplicate '+code);used.add(code);
  return {code,id:'mod_'+pack.id+'_'+code,pack:pack.key,name:modText(o.name,'name'),mass:modNum(o.mass,'mass',.1,6000),price:modNum(o.price,'price',1,10000000,true)}
 }
 function parseList(key,parse){
  return modArray(v[key]??[],key).map((item,i)=>{
   try{return parse(modObject(item,key))}
   catch(e){modIssue(key+'['+i+'] · '+e.message)}
  })
 }
 pack.frames=parseList('frames',o=>{
  modKeys(o,'id name mass price wb drive mount bay batt cd rig safe paint body tank');
  const stock=fields(o),a=modObject(o.body??{},'body');
  modKeys(a,'shape width roof replace boxes triangles');
  modColor(o.paint);
  const xyz=row=>modArray(row,'vertex',3,3).map(n=>modNum(n,'vertex',-5,5));
  const mat=n=>modEnum(n,'material',[0,1,2,3,4,14,16]);
  let boxes=modArray(a.boxes??[],'boxes').map(row=>{
   let [x,y,z,w,h,d,c,m=0,angle=0]=modArray(row,'box',7,9);
   return [...xyz([x,y,z]),...[w,h,d].map(x=>modNum(x,'box size',.001,8)),modColor(c),mat(m),modNum(angle,'angle',-360,360)*PI/180]
  });
  let triangles=modArray(a.triangles??[],'triangles').map(row=>{
   let [p,q,r,c,m=0]=modArray(row,'triangle',4,5);
   return [xyz(p),xyz(q),xyz(r),modColor(c),mat(m)]
  });
  if(a.replace&&!boxes.length&&!triangles.length)modIssue('empty body');
  let body={shape:modEnum(a.shape??'coupe','shape',['coupe','sedan','hatch']),width:modNum(a.width??1,'width',.85,1.14),roof:modNum(a.roof??1,'roof',.7,1.6),replace:modEnum(a.replace??false,'replace',[true,false]),boxes,triangles};
  body.shape=['coupe','sedan','hatch'].indexOf(body.shape);
  const set=(key,choices)=>[...new Set(modArray(o[key],key,1).map(x=>modEnum(x,key,choices)))];
  return {...stock,tank:o.tank==null?undefined:modNum(o.tank,'tank',8,160),id:baseFrames+used.size-1,body,mass:modNum(o.mass,'mass',450,4500),wb:modNum(o.wb,'wb',2.15,3.12),drive:set('drive',['AWD','RWD','FWD']),mount:set('mount',['I','V','E']),
   bay:modNum(o.bay??3,'bay',0,12),batt:modNum(o.batt??90,'batt',0,300),cd:modNum(o.cd,'cd',.25,2),rig:modNum(o.rig??1,'rig',.65,1.65),safe:modNum(o.safe??1,'safe',.5,2),paint:o.paint}
 });
 pack.parts=parseList('parts',o=>{
  let slot=modEnum(o.slot,'slot',Object.keys(slots)),part={...fields(o),slot};
  const n=(k,a,b,f)=>modNum(o[k]??f,k,a,b),bool=k=>modEnum(o[k]??false,k,[false,true]);
  let extra={};
  const allowed={eng:'ev kw tor red efficiency disp cyl idle mount cap curve turbo cool rel',box:'type ratios fd limit shift efficiency dry',bat:'kwh max regen cool',ecu:'max efficiency cool',sus:'damping level',brk:'force level',tyre:'grip level',wing:'area',nos:'duration power'};
  modKeys(o,'id name price mass slot '+allowed[slot]);
  if(slot=='eng'){
   const ev=bool('ev'),red=n('red',ev?3500:3000,ev?30000:15000),tor=n('tor',40,3000),kw=n('kw',30,2000);
   extra={ev,red,tor,kw,cap:tor,mount:'E',eff:n('efficiency',.6,1,.955),sound:'V'};
   if(!ev){
    const idle=n('idle',450,1800,850),cap=n('cap',tor,4000,tor*1.1),turbo=bool('turbo');
    const curve=modArray(o.curve,'curve',8,8).map((value,j)=>[round(mix(idle,red,j/7)),modNum(value,'curve torque',0,tor)]);
    if(!curve.some(row=>row[1]>0))modIssue('curve torque');
    Object.assign(extra,{idle,cap,curve,turbo,mount:modEnum(o.mount??'I','mount',['I','V']),disp:n('disp',.5,12),cyl:modNum(o.cyl,'cyl',2,16,true),cool:n('cool',.5,2,1),rel:n('rel',.35,2,1),sound:o.cyl+'C'+(turbo?'T':'N')})
   }
  }else if(slot=='box'){
   let type=modEnum(o.type,'type',['MT','AMT','AT','DCT','CVT','FIXED','EV']),fixed=type=='FIXED',eDrive=type=='EV';
   let ratios=modArray(o.ratios,'ratios',fixed?1:2,fixed?1:8);
   if(!validRatios(ratios)||!ratios.every(Number.isFinite))modIssue('ratios');
   let eff=n('efficiency',.55,1,.95);
   extra={type:eDrive?'AT':type,n:ratios.length,ratios,limit:n('limit',50,4000),fd:n('fd',2,13),shift:fixed?0:n('shift',.03,1.2),eff,dry:bool('dry'),eDrive,effByGear:eDrive?ratios.map(()=>eff):null}
  }else if(slot=='bat')extra={kwh:n('kwh',1,300),max:n('max',30,2000),regen:n('regen',0,800),cool:n('cool',.4,3,1)};
  else if(slot=='ecu')extra={max:n('max',30,2000),eff:n('efficiency',.6,1,.96),cool:n('cool',.4,3,1)};
  else if(slot=='wing')extra={area:n('area',.06,1.6)};
  else if(slot=='nos')extra={power:n('power',.01,1),duration:n('duration',1,90)};
  else{
   extra.level=modEnum(o.level??1,'level',[0,1]);
   if(slot=='sus')extra.damping=n('damping',.5,1.8,1);
   if(slot=='tyre')extra.grip=n('grip',.65,1.55,1.04);
   if(slot=='brk')extra.force=n('force',.6,1.65,1.18)
  }
  return {...part,...extra}
 });
 if(!used.size)modIssue('frames / parts')
}

// Keep an ordinary playable v7 save on disk, even if the directory vanishes.
// Installed mod items are parked with their original inventory serial numbers.
const modded=c=>Object.values(c.gear).some(id=>parts[id]?.pack);
function plainCar(c){
 let out=copy(c);delete out.beforeMod;return out
}
function saveSnapshot(){
 let s=copy(save);
 if(s.track>=16){s.lastRoute=mapSpecs.get(s.track)?.key;s.track=0}
 if(!vehiclePack)return s;
 let garage={items:{},shells:[],fittings:[],active:car().frame};
 for(let [id,it] of Object.entries(s.items))if(parts[it.part]?.pack){
  garage.items[id]=it;delete s.items[id]
 }
 let originals=s.cars.filter(c=>c.frame<baseFrames);
 let busy=new Set(originals.flatMap(c=>Object.values(c.refs).filter(x=>s.items[x])));
 for(let c of s.cars){
  if(c.frame>=baseFrames){
   garage.shells.push({...plainCar(c),frameKey:frames[c.frame].code});
   continue
  }
  if(modded(c)){
   let kit=plainCar(c);
   for(let [k,id] of Object.entries(c.refs))if(!s.items[id]){
    delete c.refs[k];delete c.gear[k];
    for(let d of Object.keys(c.damage))if(slotOf(d)==k)delete c.damage[d]
   }
   let old=c.beforeMod;
   for(let k of Object.keys(slots)){
    let id=old?.refs?.[k],it=s.items[id],p=parts[it?.part];
    if(!p||p.slot!==k||c.refs[k]||busy.has(id)||reason(c,p))continue;
    // A mod motor may have been paired with stock EV electronics. When
    // returning to the original engine, leave mismatched stock parts free.
    if(k=='eng')for(let part of ['box','bat','ecu','nos']){
     const id=c.gear[part];if(!id)continue;
     const ok=part=='box'?id=='g9'||!!p.ev===(parts[id].type=='FIXED'):part=='nos'?!p.ev:!!p.ev;
     if(ok)continue;
     busy.delete(c.refs[part]);delete c.refs[part];delete c.gear[part];
     for(let d of Object.keys(c.damage))if(slotOf(d)==part)delete c.damage[d]
    }
    fit(c,p.id);c.refs[k]=id;busy.add(id);Object.assign(c.damage,it.wear)
   }
   if(old&&Object.keys(slots).every(k=>old.refs[k]===c.refs[k]))c.t=copy(old.t);
   garage.fittings.push({kit,base:copy(c.refs)})
  }
  delete c.beforeMod
 }
 s.cars=originals;
 if(garage.active>=baseFrames)s.active=0;
 (s.modGarage??={})[vehiclePack.key]=garage;
 return s
}
function wakeGarage(input,pack){
 let s=copy(input),g=s.modGarage?.[pack.key];
 if(!g)return s;
 delete s.modGarage[pack.key];
 for(let [id,item] of Object.entries(g.items)){
  if(s.items[id]||parts[item.part]?.pack!==pack.key)modIssue('inventory ID');
  s.items[id]=item
 }
 const free=id=>!s.cars.some(c=>Object.values(c.refs).includes(id));
 for(let {kit,base} of g.fittings){
  let j=s.cars.findIndex(c=>c.frame===kit.frame);
  if(j<0)continue;
  let c=s.cars[j];
  if(!Object.keys(slots).every(k=>base[k]===c.refs[k]))continue;
  if(Object.values(kit.refs).some(id=>!s.items[id]||!free(id)&&!Object.values(c.refs).includes(id)))continue;
  let damage={body:c.damage.body||0,cool:c.damage.cool||0};
  for(let id of Object.values(kit.refs))Object.assign(damage,s.items[id].wear);
  s.cars[j]={...kit,paint:c.paint,crush:c.crush,damage,beforeMod:plainCar(c)}
 }
 for(let c of g.shells){
  let f=pack.frames.find(f=>f.code===c.frameKey);
  if(!f)modIssue('frame revision');
  if(c.frame===g.active)s.active=s.cars.length;
  c.frame=f.id;delete c.frameKey;
  for(let [k,id] of Object.entries(c.refs)){
   if(!free(id)||!s.items[id]||s.items[id].part!==c.gear[k]){
    delete c.gear[k];delete c.refs[k];
    for(let d of Object.keys(c.damage))if(slotOf(d)==k)delete c.damage[d]
   }else Object.assign(c.damage,s.items[id].wear)
  }
  s.cars.push(c)
 }
 return migrate(s)
}
function restoreRoute(s){
 if(s.lastRoute)for(let [id,m] of mapSpecs)if(m.key===s.lastRoute){s.track=id;delete s.lastRoute;break}
 return s
}
function readProgress(input){
 let s=migrate(input);
 if(s.cars.some(c=>c.frame>=baseFrames)||Object.values(s.items).some(it=>parts[it.part]?.pack))modIssue('base save');
 for(let c of s.cars)delete c.beforeMod;
 return restoreRoute(vehiclePack?wakeGarage(s,vehiclePack):s)
}
function setCarPack(pack,enable){
 if(enable&&vehiclePack)modIssue(L('请先取消已挂载的车辆模组','Unmount the active car pack first'));
 if(!enable&&vehiclePack!==pack)return;
 let s=saveSnapshot();
 if(enable){
  for(let f of pack.frames)frames.push(f);
  for(let p of pack.parts)parts[p.id]=p;
  try{s=wakeGarage(s,pack)}
  catch(e){
   frames.length=baseFrames;for(let p of pack.parts)delete parts[p.id];throw e
  }
 }else{
  frames.length=baseFrames;for(let p of pack.parts)delete parts[p.id];
  for(let key of Object.keys(meshes))if(key.startsWith('auto')){release(meshes[key]);delete meshes[key]}
 }
 estimateCacheReset();
 vehiclePack=enable?pack:null;pack.slot=+enable;save=restoreRoute(s);opts=save.settings;selected=null;tune=null
}
function estimateCacheReset(){estCache.clear()}

const enduranceEligible=t=>!!t&&!t.point&&(t.laps>1||!!t.mod);
function pageTracks(n,end=false){
 let list=n?Array.from(mapSpecs.values()).filter(m=>m.page===n).map(m=>m.card):roads.slice(0,16);
 return list.filter(t=>!end||enduranceEligible(t))
}
function dropMap(pack){
 for(let m of pack.tracks){
  let id=m.card?.id;
  if(!id||mapSpecs.get(id)!==m)continue;
  if(save.track===id){save.lastRoute=m.key;save.track=0}
  roadCache.delete(id);mapSpecs.delete(id);delete roads[id];delete routes[id];delete gazetteer[id]
 }
 pack.slot=0;
 let n=max(15,...mapSpecs.keys())+1;
 roads.length=routes.length=gazetteer.length=n
}
function loadModRoad(id){
 if(roadCache.has(id))return roadCache.get(id);
 let road=buildRoad(routes[id],id);
 if(road.pts.some(p=>!Number.isFinite(p.k+p.grade+p.x+p.z)||abs(p.grade)>.47||abs(p.k)*p.w>.78||p.m<.72||
    p.alt&&(!Number.isFinite(p.alt.k+p.alt.m)||p.alt.m<.5||abs(p.alt.k)*p.alt.w>.79)))modIssue('curve / grade '+routeCode(id));
 wayPlan(road);
 if(roadCache.size>=2)roadCache.delete(roadCache.keys().next().value);
 roadCache.set(id,road);return road
}
function mountMap(pack,preferred=0){
 let slots=new Set(Array.from(mapSpecs.values(),m=>m.page));
 let page=Number.isInteger(preferred)&&preferred>=1&&preferred<=9&&!slots.has(preferred)?preferred:[1,2,3,4,5,6,7,8,9].find(n=>!slots.has(n));
 if(!page)modIssue(L('地图挂载位已满','All nine map slots are in use'));
 if(pack.slot||Array.from(mapSpecs.values()).some(m=>m.owner===pack.id))modIssue('duplicate map');
 try{
  for(let m of pack.tracks){
   const id=page*16+m.num;
   m.page=page;m.owner=pack.id;m.card={id};
   mapSpecs.set(id,m);routes[id]=m.route;gazetteer[id]=m.gazette;
   Object.defineProperty(roads,id,{enumerable:true,configurable:true,get:()=>loadModRoad(id)});
   // Preflight signs, transitions and 3D geometry. Only tiny preview outlines
   // remain resident for inactive pages, not 144 full physics meshes.
   const {name,kind,lapLen,laps,cops,line}=roads[id];
   m.card={name,id,point:m.point,mod:true,kind,lapLen,laps,cops,line:line.filter((_,j)=>j%max(1,floor(line.length/270))===0).map(p=>({x:p.x,z:p.z}))}
  }
 }catch(e){dropMap(pack);throw e}
 pack.slot=page;restoreRoute(save)
}

function mapPager(page,end){
 if(!mapSpecs.size)return '';
 let rows=[{slot:0,name:L('游戏自带','Base game')},...packs.filter(p=>p.type=='map'&&p.slot).sort((a,b)=>a.slot-b.slot)];
 let current=rows.find(v=>v.slot===page);
 return `<div class="modPager"><div><small>${L('地图页','Map page')}　</small><b>${current?.official?L('世界知名赛道合集','World Circuits'):current?.name||'APEX LINE'}</b></div>
 <div class="tabs">${rows.map(p=>btn(String(p.slot),'mapPage:'+p.slot,page==p.slot?'active':'',!pageTracks(p.slot,end).length)).join('')}</div></div>`
}
const modPrefs=persistKey+':mounts';
function mountPrefs(){
 try{
  let a=JSON.parse(localStorage.getItem(modPrefs)||'{}');
  return a&&typeof a=='object'&&!Array.isArray(a)?a:{}
 }catch{return {}}
}
function rememberMods(){
 // Preserve external selections until their folder has been reopened.
 let enabled=modRoot?{}:mountPrefs();
 for(let p of packs)if(!p.invalid){
  if(p.slot)enabled[p.key]=p.slot;else delete enabled[p.key]
 }
 try{localStorage.setItem(modPrefs,JSON.stringify(enabled))}catch{}
}
function applyPack(p,on,preferred){
 if(race||p.invalid)return;
 if(p.type=='map'){if(on)mountMap(p,preferred);else dropMap(p)}
 else setCarPack(p,on)
}
function toggleMod(j){
 let p=packs[j];if(modBusy||race||!p||p.invalid)return;
 try{
  applyPack(p,!p.slot);rememberMods();persist();
  modNote=p.name+L(p.slot?' 已挂载':' 已取消挂载',p.slot?' mounted':' unmounted')
 }catch(e){modNote=L('无法挂载 · ','Cannot mount · ')+e.message}
 renderUI(true)
}
function clearMods(forget=true){
 if(race||modBusy&&forget)return;
 for(let p of packs)if(p.slot)applyPack(p,false);
 packs.length=0;
 if(forget){modRoot='';modHandle=null;try{localStorage.setItem(modPrefs,'{}')}catch{}offerOfficial();modNote='';persist();renderUI(true)}
}
function safeMod(s){return String(s).replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')}
function modPage(){
 let maps=packs.filter(p=>p.type=='map'&&p.slot).length,cars=+!!vehiclePack;
 const label=L('选择并打开模组目录','Open mod folder'),locked=!!race||modBusy;
 let top=`<div class="spread"><div><div class="eyebrow">APEX LINE / MODS</div><h3>${L('本地模组','Local packages')}</h3></div>
 <div class="row">${tag('.map　'+maps+'/9')+tag('.car　'+cars+'/1')}</div></div>
 <p>${L('选择游戏所在目录或单独的模组目录，勾选要挂载的文件。只在本机读取目录顶层的 .map、.gpx 和 .car，无需复制游戏文件。','Open the game folder or a separate mod folder, then tick packages to mount. Only top-level .map, .gpx and .car files are read locally. No copy of the game is required.')}</p>
 ${modRoot?'<div class="modPath">'+L('当前目录','Folder')+'　<b>'+safeMod(modRoot)+'</b></div>':''}
 <div class="row">${btn(label,'modFolder','primary',locked)}${modHandle?btn(L('重新读取','Reload folder'),'modRefresh','ghost',locked):''}${btn(L('全部卸载','Unmount all'),'modClear','ghost',locked||!(modRoot||packs.some(p=>p.slot)))}</div>
 <small>${race?L('请先退出当前赛事。','Leave the current event first.'):modBusy?L('正在检查文件…','Checking files…'):safeMod(modNote)||L('重新打开游戏时请再选择目录，之前的勾选会自动恢复。','Choose the folder again after reopening. Previous selections will be restored.')}</small>`;
 function groupOf(type){
  let out=packs.map((p,j)=>{
   if(p.type!==type||p.official)return '';
   let summary=p.invalid?safeMod(p.invalid):p.type=='map'?p.tracks.length+L(' 条赛道',' courses'):p.frames.length+L(' 款车架 · ',' frames · ')+p.parts.length+L(' 款零件',' parts');
   let no=locked||!!p.invalid;
   return `<button type="button" role="checkbox" class="modRow ${p.slot?'chosen':''}" aria-checked="${!!p.slot}" data-act="modToggle:${j}" ${no?'disabled':''}><i>${p.slot?'✓':''}</i><span><b>${safeMod(p.name)}</b><small>${safeMod(p.file)} · ${summary}</small>${p.attribution?`<small class="mapCredit">${safeMod(p.attribution)}</small>`:''}</span><strong>${p.invalid?'!':p.slot?type=='map'?'P'+p.slot:'ON':'—'}</strong></button>`
  }).join('');
  return panel(`<h3>${type=='map'?L('地图模组','Map packs'):L('车辆模组','Vehicle packs')}　.${type}</h3>${out||'<small>'+L('未发现模组','No packages found')+'</small>'}`)
 }
 return `<div class="stack">${officialCard(locked)}${panel(top)}<div class="split">${groupOf('map')}${groupOf('car')}</div>
 <small>${L('卸载时保留模组车库和赛道纪录。若原车零件已被移用，可在车库恢复基础配置。仅在赛事外切换模组。','Mod inventory and records survive unmounting. If stock parts are in use elsewhere, restore the starter build in Garage. Switch packs outside events.')}</small></div>`
}
async function scanMods(files){
 const root=files.filter(f=>!f.webkitRelativePath||f.webkitRelativePath.split('/').length===2);
 let found=[],seen=new Set();
 for(let f of root.filter(f=>/\.(map|car|gpx)$/i.test(f.name)).sort((a,b)=>a.name.localeCompare(b.name))){
  try{
   let raw=await f.text(),pack=readPackage(f.name,raw),key=pack.type+':'+pack.id;
   if(pack.type==='map'&&raw.trim().replaceAll('\r\n','\n')===officialSource())pack.official=true;
   if(seen.has(key))modIssue('duplicate id');seen.add(key);found.push(pack)
  }catch(e){found.push({type:/\.car$/i.test(f.name)?'car':'map',file:f.name,name:L('文件无效','Invalid file'),slot:0,invalid:String(e.message).slice(0,118)})}
 }
 return found
}
async function readModFolder(files,name,dir=null){
 if(race||modBusy)return;
 modBusy=true;renderUI(true);
 try{
  // Read only package text in the top level of the user-selected directory.
  if(dir){
   files=[];
   for await(let h of dir.values())if(h.kind=='file'&&/\.(map|car|gpx)$/i.test(h.name))files.push(await h.getFile())
  }
  let found=await scanMods(files);
  if(race||page!='settings')return;
  let prefs=mountPrefs();clearMods(false);
  modRoot=name;modHandle=dir;
  for(let p of found)packs.push(p);
  offerOfficial();
  for(let p of packs)if(!p.invalid&&prefs[p.key]){
   try{applyPack(p,true,prefs[p.key])}catch(e){p.invalid=e.message}
  }
  modNote=found.length?L('已发现 ','Found ')+found.length+L(' 个文件',' files'):L('目录顶层没有 .map、.gpx 或 .car 文件','No .map, .gpx or .car files at the top level');
  persist()
 }catch(e){modNote=L('未能打开目录，请重新选择。','Cannot read this folder. Choose it again.')}
 finally{modBusy=false;if(page=='settings')renderUI(true)}
}
async function pickMods(reopen=false){
 if(race||modBusy)return;
 if(reopen&&modHandle)return readModFolder([],modHandle.name,modHandle);
 if(typeof window.showDirectoryPicker=='function'){
  try{
   const dir=await window.showDirectoryPicker({id:'apex-line-mods',mode:'read'});
   return await readModFolder([],dir.name,dir)
  }catch(e){if(e.name=='AbortError')return}
 }
 const picker=$('modFolder');
 if('webkitdirectory' in picker){picker.value='';picker.click()}
 else toast(L('请使用支持选择文件夹的浏览器。','This browser cannot select a folder.'))
}
$('modFolder').onchange=e=>{
 const files=Array.from(e.target.files);e.target.value='';
 if(files.length)readModFolder(files,files[0].webkitRelativePath?.split('/')[0]||L('所选目录','Selected folder'))
};

// The offline catalogue entry uses the same schema and mount budget as a
// file from disk. A local variant with the same id takes precedence.
function officialSource(){return $('worldCircuits')?.textContent.trim()||''}
function offerOfficial(){
 let raw=officialSource();if(!raw)return;
 try{
  let p=readPackage('WorldCircuits.map',raw);
  if(packs.some(q=>q.id===p.id&&q.type==='map'))return;
  p.official=true;packs.unshift(p);return p
 }catch(e){modNote=L('官方地图读取失败','Bundled map unavailable')+' · '+e.message}
}
function restoreOfficial(){
 let p=offerOfficial();if(!p)return;
 let slot=mountPrefs()[p.key];
 if(!slot)return;
 try{mountMap(p,slot)}catch(e){modNote=e.message}
}
function officialCard(locked){
 let j=packs.findIndex(p=>p.official);if(j<0)return '';
 let p=packs[j],preview=p.tracks[0],route=preview.route[11];
 let line=route.filter((_,i)=>!(i%2)).map(([x,z])=>({x,z}));
 return `<div class="officialMap">
 <div class="worldOutline" aria-hidden="true">${pathSVG({line,laps:2,forks:[],nCP:0})}</div>
 <div class="officialInfo"><div class="eyebrow">APEX LINE　/　WORLD CIRCUITS</div>
 <h3>${L('世界知名赛道合集','World Circuits')} <small>× ${p.tracks.length}</small></h3>
 <div>${L('官方地图包 · 纽北、派克峰、斯帕、铃鹿、上海等','Official map pack · Nordschleife, Pikes Peak, Spa, Suzuka, Shanghai and more')}</div>
 <small>${L('已内置，挂载占用一个地图位。无需选择目录。','Bundled offline. Mounting uses one map slot. No folder required.')}</small>
 <small class="mapCredit">${safeMod(p.attribution)}</small></div>
 <div class="stack"><button type="button" class="modRow ${p.slot?'chosen':''}" role="checkbox" data-act="modToggle:${j}" aria-checked="${!!p.slot}" ${locked?'disabled':''}><i>${p.slot?'✓':''}</i><span>${p.slot?L('已挂载','Mounted'):L('挂载地图','Mount pack')}</span><strong>${p.slot?'P'+p.slot:''}</strong></button>
 ${p.slot?btn(L('选择赛事','Select event'),'officialRace','primary',locked):''}</div></div>`
}
