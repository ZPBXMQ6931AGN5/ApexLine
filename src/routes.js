function profileValue(rows,s,index=1){
 let a=0,b=rows.length-1;if(s<=rows[0][0])return rows[0][index];if(s>=rows[b][0])return rows[b][index];
 while(b-a>1){let j=(a+b)>>1;if(rows[j][0]<=s)a=j;else b=j}
 return mix(rows[a][index],rows[b][index],(s-rows[a][0])/(rows[b][0]-rows[a][0]))
}

// Route imports are pure data. Keep XML and authored strings out of the DOM.
function readGPX(file,xml){
 if(/<!\s*(DOCTYPE|ENTITY)/i.test(xml)||!/<(?:\w+:)?gpx\b/i.test(xml))modIssue('GPX');
 let gps=[],hash=0;
 for(let c of file)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
 let segments=xml.match(/<(?:\w+:)?trkseg\b/gi);
 if(segments?.length>1)modIssue('GPX · one continuous trkseg per file');
 let rows=xml.matchAll(/<(?:\w+:)?(trkpt|rtept)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?\1\s*>)/gi);
 for(let [,type,attrs,body] of rows){
  if(segments&&type!='trkpt')continue;
  let lat=attrs.match(/\blat\s*=\s*["']([^"']+)["']/i),lon=attrs.match(/\blon\s*=\s*["']([^"']+)["']/i);
  let ele=body?.match(/<(?:\w+:)?ele\s*>([^<]+)</i);
  if(!lat||!lon)modIssue('GPX · coordinates');
  gps.push([Number(lat[1]),Number(lon[1]),ele?Number(ele[1]):gps.at(-1)?.[2]??0])
 }
 let name=file.slice(0,-4).slice(0,35)||'GPX',id='gpx_'+hash.toString(36);
 let pack=readPackage(id+'.map',JSON.stringify({format:'apex.map',version:1,id,name,tracks:[{code:'0',name,gps,kind:'GPX'}]}));
 pack.file=file;return pack
}
function projectRoute(t){
 if(t.topology==='loop'||t.points||t.height||t.length!=null||t.altitude!=null)modIssue('gps · use point coordinates only');
 const gps=modArray(t.gps,'gps',2),points=[],height=[];
 let s=0,x=0,z=0,previous,altitude;
 for(let node of gps){
  let [lat,lon,y=previous?.[2]??0]=modArray(node,'gps',2,3);
  modNum(lat,'latitude',-90,90);modNum(lon,'longitude',-180,180);modNum(y,'gps elevation',-500,9500);
  if(!previous)altitude=y;
  else{
   let dx=111195*ang((lon-previous[1])*PI/180)*180/PI*cos((lat+previous[0])*PI/360),dz=111195*(lat-previous[0]);
   if(hypot(dx,dz)<9&&node!==gps.at(-1))continue;
   if(hypot(dx,dz)<1)continue;
   s+=hypot(dx,dz,y-previous[2]);x+=dx;z+=dz
  }
  points.push([x,z]);height.push([s,y-altitude]);previous=[lat,lon,y]
 }
 if(s<200)modIssue('gps · short route');
 const length=round(s);for(let row of height)row[0]*=length/s;
 height.at(-1)[0]=length;
 let {gps:source,...rest}=t;
 return {...rest,topology:'point',length,points,height,altitude}
}
function routeProfile(rows,key,len,lo,hi,loop=false){
 let last=-1;
 for(let row of modArray(rows,key,2)){
  let [s,v]=modArray(row,key,2,2);modNum(s,key,last<0?0:last,len);modNum(v,key,lo,hi);
  if(s<=last)modIssue(key+' · order');last=s
 }
 if(rows[0][0]||last!==len||loop&&rows[0][1]!==rows.at(-1)[1])modIssue(key+' · endpoints');
 return rows
}
// Extra road outside the timing gates. The grid needs space for eight cars.
function routeExtensions(t){
 const e=modObject(t.extensions===undefined?{}:t.extensions,'extensions');
 modKeys(e,'before after');
 const read=(k,base,lo)=>e[k]===undefined?base:modNum(e[k],'extensions.'+k,lo,600);
 return {before:read('before',110,78),after:read('after',190,24)}
}
function stageOptions(t,len,point){
 if(!point&&t.extensions!==undefined)modIssue('extensions · point only');
 const extensions=point?routeExtensions(t):null;
 let timing=modEnum(t.timing??'elapsed','timing',point?['elapsed','sectors']:['elapsed','sectors','flying']);
 let splits=modArray(t.splits??(timing==='sectors'?[len/3,2*len/3]:[]),'splits',0,64);
 splits.forEach((s,i)=>modNum(s,'split',(splits[i-1]??0)+1,len-1));
 let next=t.next==null?null:modEnum(t.next,'next',[...'0123456789ABCDEF']);
 if(!point&&next!==null)modIssue('next · point only');
 let e=modObject(t.environment??{},'environment');
 modKeys(e,'fog pavement trees density foliage runoff wind rain relief sun');
 let rain=e.rain==null?null:routeProfile(e.rain,'rain',modNum(e.rain.at?.(-1)?.[0],'rain seconds',1,86400),0,1);
 let environment={rain,wind:modNum(e.wind??0,'wind',-32,32),fog:modNum(e.fog??1,'fog',.24,1.5),
  relief:modNum(e.relief??1,'relief',0,2.5),sun:modNum(e.sun??.6,'sun',.04,1.4),
  density:modNum(e.density??1,'density',0,1),trees:modEnum(e.trees??'auto','trees',['auto','pine','palm','broadleaf','snow','none'])};
 for(let k of ['pavement','foliage','runoff'])if(e[k]!=null)environment[k]=modColor(e[k]);
 const widths=t.widths?routeProfile(t.widths,'widths',len,4.8,30,!point):null;
 const bank=t.bank?routeProfile(t.bank,'bank',len,-17,17,!point):null;
 const shoulder=modNum(t.shoulder??verge,'shoulder',0,4),buffer=modNum(t.buffer??0,'buffer',0,12);
 if(t.forks?.length&&(buffer||shoulder!=verge))modIssue('custom margin · split at forks');
 return {point,extensions,timing,next,splits,widths,bank,environment,shoulder,buffer,lines:modEnum(t.lines??true,'lines',[true,false])}
}
function connectStages(list){
 let byCode=new Map(list.map(m=>[m.num.toString(16).toUpperCase(),m]));
 for(let first of list){
  let seen=new Set(),m=first;first.distance=0;
  while(m){
   if(seen.has(m))modIssue('next · cycle');
   seen.add(m);first.distance+=m.spec[0];if(m.next==null)break;
   const n=byCode.get(m.next);
   if(!n?.point||n.price)modIssue('next · missing, locked or closed');
   if(abs(m.altitude+m.heightAt(m.spec[0])-n.altitude)>.5)modIssue('next · altitude mismatch');
   m=n
  }
 }
}

// Split in metres along the authored polyline. Use explicit links for junctions near a cut.
function expandRoutes(rows){
 const result=[],used=new Set(rows.map(t=>String(t?.code).toUpperCase()));
 for(let source of rows){
  let t=source?.gps?projectRoute(source):source;
  if(t?.topology!=='point'||!(t.length>60000)){result.push(t);continue}
  let len=modNum(t.length,'length',60001,960000,true),n=ceil(len/60000),codes=[t.code];
  while(codes.length<n){
   let code=[...'0123456789ABCDEF'].find(c=>!used.has(c));
   if(!code)modIssue('long route · out of slots');codes.push(code);used.add(code)
  }
  const ext=routeExtensions(t);
  let total=0,prev;
  let path=modArray(t.points,'points',2).map(node=>{
   let [x,z]=modArray(node,'point',2,2);
   modNum(x,'coordinate',-4000000,4000000);modNum(z,'coordinate',-4000000,4000000);
   if(prev){let d=hypot(x-prev[0],z-prev[1]);if(!d)modIssue('duplicate point');total+=d}
   prev=node;return [total,x,z]
  });
  if(total>len*4||total<len*.25)modIssue('points / length');
  for(let row of path)row[0]=row[0]*len/total;
  if(t.lanes?.length>1||t.districts?.length>1||t.forks?.length)modIssue('long route · use next for lane, district or junction changes');
  for(let [k,lo,hi] of [['height',-10000,10000],['bank',-17,17],['widths',4.8,30]])if(t[k])routeProfile(t[k],k,len,lo,hi);
  for(let i=0;i<n;i++){
   let a=round(len*i/n),b=round(len*(i+1)/n),cut=(rows,dim=1)=>{
    const sample=s=>Array.from({length:dim},(_,k)=>profileValue(rows,s,k+1));
    return [[0,...sample(a)],...rows.filter(p=>p[0]>a&&p[0]<b).map(([s,...v])=>[s-a,...v]),[b-a,...sample(b)]]
   };
   let stage={...t,name:t.name.slice(0,34)+' '+(i+1)+'/'+n,length:b-a,code:codes[i],next:codes[i+1]??t.next,unlock:i?0:t.unlock};
   stage.extensions={before:i===0?ext.before:110,after:i===n-1?ext.after:190};
   let route=cut(path,2),[,x,z]=route[0];stage.points=route.map(([,u,v])=>[u-x,v-z]);
   if(t.height){
    let rows=cut(t.height),y0=rows[0][1];
    stage.height=rows.map(([s,y])=>[s,y-y0]);stage.altitude=(t.altitude??0)+y0
   }
   for(let k of ['bank','widths'])if(t[k])stage[k]=cut(t[k]);
   if(t.splits)stage.splits=t.splits.filter(s=>s>a&&s<b).map(s=>s-a);
   if(t.landmarks)stage.landmarks=t.landmarks.filter(p=>p.at>=a&&p.at<b).map(p=>({...p,at:p.at-a}));
   if(t.markings)stage.markings=t.markings.filter(p=>p[0]>=a&&p[0]<b).map(([s,...v])=>[s-a,...v]);
   if(t.centerLines)stage.centerLines=t.centerLines.filter(([u,v])=>v>a&&u<b).map(([u,v,k])=>[max(0,u-a),min(v,b)-a,k]);
   if(t.surfaces)stage.surfaces=t.surfaces.filter(([u,v])=>v>a&&u<b).map(([u,v,k])=>[max(0,u-a),min(v,b)-a,k]);
   if(t.structures)stage.structures=t.structures.filter(([,u,v])=>v>a&&u<b).map(([k,u,v,...titles])=>[k,u-a,v-a,...titles]);
   result.push(stage)
  }
 }
 return result
}

function eventTime(r,b=r.me){
 return r.flying?(b.launchAt==null?0:max(0,r.time-b.launchAt)):r.time
}
function timeSector(r,b){
 const marks=r.road.mod?.splits;
 if(!marks||r.flying&&b.launchAt==null)return;
 const end=r.road.lapLen;
 let at=b.s-b.lap*end;
 while(r.splitIndex<=marks.length){
  let mark=marks[r.splitIndex]??end;if(at<mark)break;
  let seconds=eventTime(r)-DT*sat((at-mark)/max(.0001,b.s-b.prevS));
  r.sectors.push({id:r.id,lap:b.lap+1-Number(r.flying),n:r.splitIndex+1,delta:seconds-(r.sectors.at(-1)?.seconds||0),seconds});
  r.splitIndex++
 }
}
function sectorResults(r){
 if(!r.sectors?.length)return '';
 return `<details class="stageTimes"><summary>${L('赛段计时','Sector times')} · ${r.sectors.length}</summary>${r.sectors.map(s=>line(routeCode(s.id)+' / L'+s.lap+' · S'+s.n,clock(s.delta)+'　'+clock(s.seconds))).join('')}</details>`
}
function continueRoute(r){
 const m=r.road.mod,id=m.page*16+parseInt(m.next,16);
 const next=raceCreate(r.me.c,id,r.mode,r.diff,r.mobile,r.me.a,r.variant,r.flow);
 // Keep the original driver objects so live controls, wheel and energy states
 // survive a stage boundary. Start a fresh local metre axis for this mesh.
 for(let [i,b] of r.field.entries()){
  let s=b.finished?b.s-r.road.finish+max(0,r.time-b.done)*b.v:b.s-r.road.finish;
  if(i)s=sat(s,3-next.road.extensions.before,next.road.finish*.8);
  let w=next.road.sample(s).w;
  b.s=b.prevS=s;b.x=b.prevX=sat(b.x,-w+.99,w-.99);
  b.prevH=b.h;b.branch=0;b.lap=0;b.cp=1;b.finished=false;b.done=Infinity;
  b.passes.clear();b.record=[];b.lastLap=r.time;b.groundV=null;b.guide=guidance();
  next.all[i]=next.drivers[i]=next.field[i]=b
 }
 const keep={};
 for(let k of ['origin','time','tick','penalty','sectors','heat','film','rain','passes','busted'])keep[k]=r[k];
 Object.assign(r,next,keep,{me:r.me,countdown:-1});
 climateStep(r)
}
