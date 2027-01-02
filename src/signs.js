// The layout is in route metres, independent of streamed meshes or language.
// Each course only allocates its own compact sheet of vector-drawn signs.
function wayPlan(run){
 const road=run.root||run;
 const {id,seg,pts,pt}=road,[code,speed,branches,spans,places]=gazetteer[id];
 let sheets=new Map(),at=new Map(),access=new Map(),portals=new Map(),paint=new Map(),merges=new Map(),stencils=new Map();
 const face=(role,...args)=>{
  let key=[role,...args].join('|');if(sheets.has(key))return sheets.get(key);
  let [w,h]=({guide:[448,184],portal:[512,128],structure:[400,144],town:[352,136],
   ink:[112,144],plate:[176,68],km:[96,114],race:[112,144],evac:[172,80],station:[128,140]})[role]||[128,128];
  let f={role,args,w,h};sheets.set(key,f);return f
 };
 let arrows=[face('chevron',-1),face('chevron',1)],sos=face('evac'),bus=face('station'),nose=face('nose');
 function hole(i,n=6){
  for(let k=i-n;k<=i+n;k++)if(at.has(k))return false;
  return true
 }
 function add(s,event,range=0,space=7){
  let i=round(s/seg);
  for(let n=0;n<=range;n++){
   let k=i-n,a=pt(k);if(k<=5||a.s>road.lapLen-15||a.zone=='T'||!hole(k,space))continue;
   if(a.f&&min(abs(k-a.f.i),abs(k-a.f.j))<25)continue;
   if(a.apron&&event.type!='fork')continue;
   if((event.type=='town'||event.type=='span')&&abs(a.k)>.0077)continue;
   if(run.root&&min(abs(a.s-run.start),abs(a.s-run.end))<18)continue;
   if(abs(a.s-run.checkpoint(round((a.s-run.start)/run.interval)))<seg*1.15)continue;
   at.set(k,event);return k
  }
 }
 const warn=(shape,cn,en,extra=0)=>({type:'warn',f:face('warning',shape,extra),pl:face('plate',cn,en)});
 if(id&&(!road.mod?.venue||road.mod.venue.kind==='climb')){
  for(let f of road.forks){
   let branch=branches[f.id-1],dest=places.find(a=>a[0]>f.end+125)||places[0];
   let exit=pad(f.id),dir=f.side;
   for(let [n,early] of [[29,false],[87,true]]){
    let k=max(10,f.i-n);while(early&&pt(k).zone=='T'&&k<f.i-54)k++;
    if(k<6||pt(k).zone=='T'||pt(k).f)continue;
    let dist=round((f.i-k)*seg/10)*10;
    at.set(k,{type:'fork',dir,dist,early,fork:f,
     main:face('guide',dest[1],dest[2],0,code,0),
     branch:face('guide',branch[0],branch[1],dir,exit,dist)});
   }
   for(let n of [21,9])paint.set(f.i-n,{dir,incoming:false,f});
   for(let n of [12,23])paint.set(f.j+n,{dir:-dir,incoming:true,f});
   access.set(f.i+43,{type:'limit',f:face('limit',min(speed,50)),side:dir});
   access.set(f.j-41,{...warn(dir>0?'mergeL':'mergeR','并入主路','Merge'),side:dir});
   add(f.end-seg*46,{...warn(dir>0?'mergeR':'mergeL','注意合流','Merging'),side:-dir},3);
   add(f.end+seg*62,{type:'limit',f:face('limit',speed)},3)
  }
  for(let p of pts)if(p.board&&p.s<road.lapLen){
   let b=p.board,z=warn((b.pin?'pin':'bend')+(b.dir>0?'R':'L'),b.pin?'回头弯':'急转弯',b.pin?'Hairpin':'Sharp bend');
   if(p.zone=='T')at.set(round(p.s/seg),z);
   else if(!add(p.s,z,9,8))add(p.s+45,z,11,6)
  }
  for(let [ix,span] of road.spans.entries()){
   let [kind,s,end]=span,title=spans[ix],word=title.indexOf(' '),name=title.slice(0,word),abc=title.slice(word+1),
     length=round(end-s),viaduct=kind=='V',base=name+(kind=='T'?'隧道':viaduct?'高架桥':'大桥'),en=abc+(kind=='T'?' Tunnel':viaduct?' Viaduct':' Bridge');
   if(kind=='T'){
    portals.set(ceil(s/seg),face('portal',base,en,length));
    add(s-146,warn('tunnel','隧道开灯','Lights on'),12,8);
    add(s-63,{type:'limit',f:face('limit',min(speed,60))},7);
    add(end+78,{type:'limit',f:face('limit',speed)},10)
   }else{
    if(s>60)add(s-38,{type:'span',f:face('structure',base,en,length)},12);
    if(kind=='B'&&length>=520&&s>200)add(s-143,warn('wind','注意横风','Crosswinds'),10)
   }
  }
  for(let a of road.patches){
   if(a.type===5)continue;
   let [shape,cn,en]=[['','',''],['rough','路面不平','Uneven'],['grit','注意碎石','Loose grit'],['wet','路滑','Slippery'],['ice','路面结冰','Ice']][a.type];
   add(a.start-74,warn(shape,cn,en),10,8)
  }
  for(let t of road.tapers){
   const reverse=twoWay(id)&&t.side<0;
   if(reverse?t.from>t.to:t.from<t.to)continue;
   let side=t.side;
   for(let d of [154,103])merges.set(round((t.at+(reverse?d:-d))/seg),{dir:-side,side,reverse});
   if(reverse)continue;
   let cue=warn(side>0?'narrowR':'narrowL',side>0?'右道结束':'左道结束',side>0?'Right ends':'Left ends');
   if(!add(t.at-202,cue,16,8))add(t.at-166,cue,16,6)
  }
  let last=-550;
  for(let j=8;j<pts.length-52;j++){
   let a=pt(j),s=a.s;if(abs(a.grade)<.059||s<last+680||s>road.lapLen-80)continue;
   let val=round(100*(pt(j+45).y-a.y)/(seg*45));
   if(abs(val)>=6&&add(s-48,warn('grade',val<0?'下陡坡':'上陡坡',val<0?'Descent':'Climb',val),12,12))last=s
  }
  add(70,{type:'limit',f:face('limit',speed)},8);
  for(let [s,cn,en] of places.slice(1)){
   let event={type:'town',f:face('town',cn,en,code)};
   let loc=add(s,event,42,14);
   if(!loc)for(let d=36;d<=384;d+=36)if(add(s+d,event,9,13))break
  }
  for(let k=1;k*1000<road.lapLen-100;k++){
   let i=round(k*1000/seg),a=pt(i);
   if(abs(a.s-run.checkpoint(round((a.s-run.start)/run.interval)))<seg*1.15)continue;
   if(hole(i,4)&&a.zone!='T'&&!a.apron&&!a.f)at.set(i,{type:'km',f:face('km',code,k)})
  }
  // Roadside warnings and paint share a lane model and an occupancy check.
  // Reserve each stencil's entire length before emitting any part of it.
  const two=twoWay(id),reserved=new Set(),country=terrainId(id);
  function place(metres,type,value=speed,search=0){
   const cross=type=='crosswalk',gap=type=='gap',slow=type=='slow'||type=='winding'||type=='school';
   const pieces=cross?[[-9,'diamond'],[-2,'stop'],[0,'zebra'],[2,'stop'],[9,'diamond']]:
    gap?[[2,'distance'],[2+round(50/seg),'distance'],[2+round(100/seg),'distance']]:
    slow?[[1,'slow'],[6,'bars'],[9,'bars'],[11,'bars']]:type=='speed'?[[1,'speed']]:[];
   for(let d=0;d<=search;d+=2){
    const j=round(metres/seg)+d,lo=j+(cross?-10:-1),hi=j+(pieces.at(-1)?.[0]||0)+2;
    if(lo<6||hi>=pts.length||pt(hi).s>road.lapLen-12||!hole(j,5))continue;
    let clear=true;
    for(let i=lo;i<=hi;i++){
     let p=pt(i);
     if(p.f||p.apron||p.zone=='T'||reserved.has(i)||paint.has(i)||merges.has(i)||
       abs(p.lanes-pt(j).lanes)>.001||abs(p.k)>(gap?.003:cross?.0045:.014)||
       cross&&(p.zone||abs(p.grade)>.065)||abs(p.s-run.start)<12||abs(p.s-run.end)<12){
      clear=false;break
     }
    }
    if(!clear)continue;
    const board=type=='speed'?{type:'limit',f:face('limit',value)}:type=='winding'?warn('winding','连续弯道','Winding road'):
     type=='school'?warn('school','注意儿童','Children'):type=='gap'?{type:'warn',f:face('distance'),pl:face('plate','车距确认','Check gap')}:
     {type:'regulation',f:face(type)};
    at.set(j,board);
    for(let i=lo-3;i<=hi+3;i++)reserved.add(i);
    for(let [k,pattern] of pieces){
     if(k>0&&cross&&!two)continue;
     stencils.set(j+k,{pattern,reverse:cross&&k>0,ink:['speed','slow','diamond','distance'].includes(pattern)?face('ink',pattern,pattern=='speed'?value:0):null})
    }
    return true
   }
   return false
  }
  if(road.mod?.markings){
   for(let [at,type,v] of road.mod.markings)place(at,type,v,12)
  }else{
   const express=country==1||country==5||country==0;
   place(162,'speed',speed,56);
   if(express)place(435,'gap',0,130);
   for(let [kind,a,b] of road.spans){
    if(kind=='T'){
     place(a-254,'noPass',0,12);
     if(b-a>360)place(b+142,'speed',speed,42)
    }else if(b-a>470&&express)place(a+81,'gap',0,66)
   }
   let prev=-450;
   for(let [s,cn,en,style] of places){
    if(s<prev+500||s>road.lapLen-350)continue;
    const type=['village','homes','park','expo','arena','marina','lodge','depot','tea','pavilion','beach'].includes(style)&&!express?'crosswalk':
     ['oasis','stop','lift','pit','stand','hangar'].includes(style)?'parking':
     ['glass','metro','dock','yard','solar','wind'].includes(style)?'speed':'';
    if(type&&place(s+205,type,speed,78))prev=s
   }
   prev=-390;
   for(let [j,o] of [...at].sort((a,b)=>a[0]-b[0])){
    const shape=o.f?.role=='warning'&&o.f.args[0];
    if(!shape||pt(j).s<prev+750)continue;
    const turn=/^(pin|bend)/.test(shape);
    if(!turn&&!(shape=='grade'&&o.f.args[1]<0)&&!['ice','wet','narrowR','narrowL'].includes(shape))continue;
    let atS=pt(j).s;
    if(place(atS-146,turn?'winding':'slow',0,21))prev=atS
   }
  }
 }else{
  for(let t of road.turns)if(t.angle>37)for(let d of [150,100,50]){
   if(road.mod?.venue&&abs(pt(round((t.start-d)/seg)).k)>.009)continue;
   add(t.start-d,{type:'race',f:face('race',d),side:-t.dir},0,3)
  }
 }
 // Shelf pack with eight pixels of bleed for minification.
 let X=8,Y=8,H=0;
 for(let f of [...sheets.values()].sort((a,b)=>b.h-a.h||b.w-a.w)){
  if(X+f.w>2040){X=8;Y+=H+16;H=0}
  f.x=X;f.y=Y;H=max(H,f.h);X+=f.w+16
 }
 const height=Y+H+8<=1024?1024:Y+H+8<=2048?2048:4096;
 if(Y+H+8>height)throw Error('Sign sheet capacity');
 for(let f of sheets.values()){
  let x=f.x/2048,y=f.y/height,u=(f.x+f.w)/2048,v=(f.y+f.h)/height;
  f.uv=[[x,y],[u,y],[u,v],[x,v]]
 }
 return {id,sheets,at,access,portals,paint,merges,stencils,arrows,sos,bus,nose,height}
}

// Draw artwork at the printed aspect ratio. Road signs use upright type,
// bilingual legends, flat symbols and retroreflective borders.
function printBoards(plan){
 let canvas=document.createElement('canvas');canvas.width=2048;canvas.height=plan.height;
 let c=canvas.getContext('2d'),green='#00764f',blue='#0659ac',gold='#ffcd15',white='#fcfdf6',ink='#101317',red='#d42320',en=english();
 const path=(data,color,weight,fill)=>{let p=new Path2D(data);if(fill){c.fillStyle=fill;c.fill(p)}
  if(color){c.strokeStyle=color;c.lineWidth=weight;c.stroke(p)}};
 const circle=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
 function frame(x,y,w,h,r,color,line,width){
  c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);
  c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
  if(color){c.fillStyle=color;c.fill()}if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
 }
 function text(v,x,y,size,w,color=white,bold=700){
  c.font=bold+' '+size+'px Arial,"Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  c.textBaseline='middle';c.textAlign='center';c.fillStyle=color;c.fillText(v,x,y+size*.043,w)
 }
 function shield(x,y,w,h,code){
  let bg=code[0]=='S'?gold:code[0]=='G'?red:code[0]=='R'?green:'#f9f9ee';
  frame(x,y,w,h,4,bg,white,3.5);text(code,x+w*.5,y+h*.51,h*.81,w-9,bg==gold||bg=='#f9f9ee'?ink:white)
 }
 function sign(bg,w,h,r=10,k=5){
  frame(0,0,w,h,r,bg);frame(7,7,w-14,h-14,r-3,null,white,k)
 }
 function arrow(x,y,k,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);
  path('M -9 47 V -6 L -34 6 V -10 L 0 -48 L 34 -10 V 6 L 9 -6 V 47 Z',null,0,white);c.restore()
 }
 function symbol(shape,z){
  let dark=(p)=>path(p,null,0,ink),stroke=(p,w=6)=>path(p,ink,w);
  c.lineJoin='round';c.lineCap='round';
  let tri='M64 8 L121 112 H7 Z';
  path(tri,ink,12,ink);path(tri,gold,1,gold);
  if(shape=='bendL'||shape=='pinL'||shape=='mergeL'||shape=='grade'&&z<0){c.translate(128,0);c.scale(-1,1)}
  if(shape.startsWith('pin')){
   stroke('M50 99 V67 Q50 52 63 52 Q77 52 77 67 V81',9);
   dark('M65 75 H89 L77 98 Z')
  }else if(shape.startsWith('bend')){
   stroke('M55 99 V81 Q55 66 68 66 H71',10);
   dark('M67 54 L85 66 L67 78 Z')
  }else if(shape.startsWith('merge')){
   stroke('M58 99 V55 M83 98 V90 L58 64',8);dark('M46 60 L58 39 L70 60 Z')
  }else if(shape.startsWith('narrow')){
   if(shape=='narrowL'){c.translate(128,0);c.scale(-1,1)}
   stroke('M52 101 V57 M88 101 V90 L73 70 V57',7)
  }else if(shape=='grade'){
   dark('M24 103 L94 77 L107 103 Z');
   c.translate(62,70);c.rotate(-.38);if(z<0)c.scale(-1,1);
   text(abs(z)+'%',0,0,25,49,ink,900)
  }else if(shape=='winding'){
   stroke('M53 101 C46 87 87 86 76 74 C70 68 48 72 60 55',8);
   dark('M49 56 L69 42 L66 66Z')
  }else if(shape=='school'){
   for(let [x,y,k] of [[54,62,1],[77,74,.7]]){
    c.save();c.translate(x,y);c.scale(k,k);circle(2,-7,6,ink);
    stroke('M-1 1 L-6 17 L-19 31 M-6 17 L6 21 L10 35 M-13 12 L-3 4 L15 12',6);
    c.restore()
   }
  }else if(shape=='tunnel'){
   dark('M33 102 V82 A31 31 0 0 1 95 82 V102 Z');
   path('M47 102 V82 A17 17 0 0 1 81 82 V102Z',null,0,gold);
   stroke('M58 94 L61 79 M70 94 L67 79',3)
  }else if(shape=='wind'){
   stroke('M47 98 V60 M33 99 H63 M47 69 L63 54 M47 69 L59 83',4);
   dark('M62 53 L71 58 L68 84 L59 83 Z M75 60 L82 64 L79 85 L72 84 Z M85 66 L92 70 L89 86 L83 85 Z')
  }else if(shape=='wet'){
   c.save();c.translate(68,64);c.rotate(.24);
   dark('M-21 -1 L-17 -4 L-13 -17 H11 L17 -4 L21 -1 V10 H-21 Z');
   path('M-12 -5 L-9 -13 H8 L12 -5 Z',null,0,gold);
   for(let x of [-14,14]){circle(x,3,2.7,gold);frame(x-3,8,6,7,2,ink)}
   c.restore();stroke('M49 78 C23 89 72 88 41 102 M78 85 C59 91 107 97 75 104',4)
  }else if(shape=='ice'){
   c.translate(64,74);for(let i=0;i<6;i++){stroke('M0 0 V-29 M-8 -24 L0 -16 L8 -24',4);c.rotate(PI/3)}
  }else if(shape=='grit'){
   dark('M23 104 L49 58 L54 72 L46 88 L50 101 Z M64 99 L69 89 L79 92 L77 102 Z M51 68 L63 58 L71 64 L68 74 Z');
   for(let [x,y,r] of [[66,48,5],[81,81,5],[90,99,4],[58,83,4],[74,59,3]])circle(x,y,r,ink)
  }else{
   dark('M19 103 V96 H28 Q45 66 63 92 Q83 66 99 96 H109 V103 Z')
  }
 }
 for(let f of plan.sheets.values()){
  let {x,y,w,h,role,args}=f,[a,b,d,e,u]=args;
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
  if(role=='warning')symbol(a,b);
  if(role=='chevron'){
   frame(0,0,w,h,6,ink);frame(5,5,w-10,h-10,3,gold);
   if(a<0){c.translate(w,0);c.scale(-1,1)}
   path('M15 6 H60 L112 64 L60 122 H15 L67 64Z',null,0,ink)
  }
  if(role=='limit'){
   circle(64,64,63,white);circle(64,64,60,red);circle(64,64,48,white);
   text(a,64,66,65,a>=100?85:80,ink,800)
  }
  if(role=='crosswalk'){
   sign(blue,w,h,7,4);
   path('M64 13 L114 107 H14Z',null,0,white);circle(66,49,6,ink);
   path('M65 59 L57 76 L42 92 M57 76 L71 81 L76 93 M49 71 L62 60 L76 71',ink,6);
   for(let i=0;i<5;i++)frame(30+i*15,97,10,4,1,ink)
  }
  if(role=='parking'){sign(blue,w,h,7,4);text('P',64,63,102,88)}
  if(role=='distance'){
   sign(blue,w,h,7,4);
   for(let y of [16,81]){
    frame(48,y,32,30,5,white);frame(51,y+5,26,8,2,blue)
   }
   path('M64 49 V78 M57 57 L64 49 L71 57 M57 70 L64 78 L71 70',white,4)
  }
  if(role=='noPass'||role=='slow'){
   circle(64,64,62,red);circle(64,64,50,white);
   if(role=='slow')text(en?'SLOW':'慢',64,63,en?32:69,84,ink,900);
   else for(let [x,color] of [[23,red],[68,ink]]){
    frame(x,57,37,19,4,color);frame(x+5,46,27,17,4,color);
    frame(x+9,50,19,7,2,white);
    for(let i of [3,27]){frame(x+i,72,7,10,2,color);circle(x+i+3,64,2.7,white)}
   }
  }
  if(role=='ink'){
   if(a=='speed'||a=='slow'){
    c.save();c.scale(1,1.42);
    text(a=='speed'?b:en?'SLOW':'慢',56,49,90,104,white,800);c.restore()
   }else if(a=='diamond')path('M56 7 L97 72 L56 137 L15 72Z',white,9);
   else for(let off of [0,67])path('M7 '+(55+off)+' l49 -42 l49 42',white,14)
  }
  if(role=='plate'){
   frame(0,0,w,h,6,white);frame(4,4,w-8,h-8,5,null,ink,3);
   text(en?b:a,w/2,h/2,en?37:38,w-19,ink)
  }
  if(role=='guide'){
   let main=!d,bg=main&&(plan.id==1||plan.id==4)?green:blue;
   sign(bg,w,h,12,6);
   let left=d<0,cx=left?268:176;
   if(main){
    shield(24,20,115,43,e);
    text(en?'THROUGH':'主  线',219,42,32,124);
   }else{
    frame(cx-147,18,131,42,4,gold);text((en?'EXIT ':'出口 ')+e,cx-81,39,32,114,ink);
    text(u+' m',cx+75,41,40,135)
   }
   text(en?b:a,cx,en?113:101,en?64:62,292,white,700);
   if(!en)text(b,cx,151,31,289);
   c.fillStyle=white;c.fillRect(left?105:340,22,3,140);
   arrow(left?56:391,94,main?1.2:1.08,d*.75)
  }
  if(role=='structure'||role=='portal'){
   let entry=role=='portal',bg=entry?'#15394e':blue;
   sign(bg,w,h,10,4);
   let cx=w*.345;
   text(en?b:a,cx,en?h*.49:h*.363,entry?54:48,w*.607);
   if(!en)text(b,cx,h*.76,28,w*.598);
   c.fillStyle=white;c.fillRect(w*.673,17,2,h-34);
   text(d+' m',w*.824,h*.51,entry?43:37,w*.259)
  }
  if(role=='town'){
   sign(plan.id==1||plan.id==4?green:blue,w,h);
   shield(19,24,88,39,d);arrow(63,94,.48);
   text(en?b:a,224,en?66:48,49,215);
   if(!en)text(b,224,102,27,218)
  }
  if(role=='km'){
   frame(0,0,w,h,8,white);frame(3,3,w-6,h-6,6,null,'#0a3b50',3);
   frame(6,6,84,40,3,plan.id==1?green:blue);text(a,48,26,33,76);
   text(a[0]=='G'?String(b):'K'+b,48,78,45,79,ink,800)
  }
  if(role=='race'){
   frame(0,0,w,h,6,white);frame(4,4,w-8,h-8,3,null,ink,4);frame(7,7,w-14,18,0,'#fa5416');
   text(a,56,81,88,91,ink,900)
  }
  if(role=='evac'){
   sign('#008753',w,h,7,3);
   frame(23,18,31,45,1,white);frame(28,22,22,41,0,green);
   circle(54,28,6,white);path('M45 52 L56 42 L70 47 M32 39 L44 33 L58 40 M44 34 L40 48 L29 58',white,5);
   arrow(114,40,.64,PI/2)
  }
  if(role=='nose'){
   circle(64,64,63,white);circle(64,64,59,'#0758ac');
   arrow(43,68,.62,-2.48);arrow(85,68,.62,2.48)
  }
  if(role=='station'){
   sign(blue,w,h,7,4);
   frame(32,17,64,67,9,white);frame(38,28,52,29,4,blue);
   for(let i of [45,83]){circle(i,69,6,blue);frame(i-5,78,10,12,3,white)}
   text(en?'BUS':'公交站',64,110,27,91)
  }
  c.restore()
 }
 return canvas
}
function loadBoards(plan){
 gl.activeTexture(gl.TEXTURE3);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,printBoards(plan));gl.generateMipmap(gl.TEXTURE_2D);
 gl.activeTexture(gl.TEXTURE2)
}

// One freestanding sign has a single rigid plane; crossfall only affects the
// foot of the post. The aluminium back faces oncoming traffic from behind.
function signPanel(g,o,yaw,w,h,f){
 let ch=cos(yaw),sh=sin(yaw);
 const v=(a,b)=>[o[0]+ch*a,o[1]+b,o[2]-sh*a];
 g.quad(v(-w/2,h/2),v(w/2,h/2),v(w/2,-h/2),v(-w/2,-h/2),0xffffff,29,f.uv)
}
function roadFurniture(road,plan,p,j,alt,g,P,A,D){
 let s=p.s,t=alt?plan.access.get(j):plan.at.get(j),h=p.h,seg=road.seg;
 const pole=(x,l,y,r=.076,z=0)=>g.tube(P(x,l,p,z),P(x,y,p,z),r,0x78858b,3,6,r*.89);
 function deck(x,y,z,w,d,l,col,m=3,a=0){
  let v=P(x,0,p,z);g.box(v[0],p.y+y,v[2],w,d,l,col,m,h+a)
 }
 function high(x,y,z,w,d,f){
  let o=P(x,0,p,z);o[1]=p.y+y;signPanel(g,o,h,w,d,f)
 }
 function mount(x,y,w,d,f,a=.14,z=-.16){
  signPanel(g,P(x,y,p,z),h+a,w,d,f)
 }
 const ink=road.mod?.lines!==false&&!alt&&!road.strip&&plan.stencils.get(j);
 if(ink){
  const {pattern,reverse}=ink,q=road.pt(j+1),l=laneFrame(p),two=twoWay(road.id);
  // Follow the bank and slope of both ends of this exact asphalt segment.
  const point=(x,t)=>blend(P(x,.026),P(x,.026,q),t);
  function line(a,b,lo,hi){
   g.quad(point(a,hi),point(b,hi),point(b,lo),point(a,lo),0xf2f1d9)
  }
  if(pattern=='zebra'){
   for(let x=-p.w+.32;x+.44<p.w-.19;x+=.89)line(x,x+.44,.01,.99)
  }else for(let k=-round(l.left);k<round(l.right);k++){
   if(two&&(k<0)!==!!reverse)continue;
   let x=lanePoint(l,k),m=l.span*.5-.21;
   if(pattern=='bars'){
    for(let f of [.22,.55])line(x-m,x+m,f,f+.096)
   }else if(pattern=='stop')line(x-m,x+m,.43,.54);
   else{
    let a=min(1.12,m-.13)*(reverse?-1:1),t=reverse?.04:.96;
    g.quad(point(x-a,t),point(x+a,t),point(x+a,1-t),point(x-a,1-t),0xffffff,29,ink.ink.uv)
   }
  }
 }
 if(p.zone=='T'){
  let face=plan.portals.get(j);
  if(face){
   const y=tunnelRoof(p)-p.y+1.57;
   high(0,y,-2.14,6.84,1.71,face);
   deck(0,y,-2.03,7.01,1.82,.18,0x4c5056)
  }
  if(t)mount(D-.19,2.54,1.52,1.52,t.f,.91);
  else if(j%28==0){
   let left=abs(s-p.span[1])<abs(s-p.span[2]),side=left?-1:1;
   let x=side<0?A+.28:D-.28;
   mount(x,2.41,1.23,.58,plan.sos,side*1.15)
  }
  return
 }
 if(t?.type=='fork'){
  let side=t.dir,dir=t.fork.side,wide=D-A+.94,cx=(A+D)*.5,Y=7.48+max(abs(A*p.bank),abs(D*p.bank));
  for(let x of [A-.32,D+.32]){
   deck(x,Y*.48,0,.29,Y*1.12,.4,0x8e9899);
   deck(x,.28,0,.64,1.4,.79,0xa2a29a,19);
   for(let dy of [-.62,.47])deck(x,Y+dy,0,.46,.21,.59,0xbac4c8)
  }
  // Tubular triangular gantry with diagonal tension members.
  for(let [dy,z] of [[-.62,.24],[.54,.24],[.54,-.22]])deck(cx,Y+dy,z,wide,.135,.134,0xa3aeb1);
  let n=ceil(wide/1.52);
  const point=(x,y,z)=>{let v=P(x,0,p,z);v[1]=p.y+y;return v};
  for(let i=0;i<n;i++){
   let X=cx-wide*.5+i*wide/n,end=X+wide/n;
   g.tube(point(X,Y+(i%2?.54:-.62),.24),point(end,Y+(i%2?-.62:.54),.24),.056,0x969e9f,3,4)
  }
  let w=min(6.83,wide*.48),b=w*.41;
  let br=t.early?cx+side*(w*.5+.25):side*(p.w+verge+t.fork.extra*.36);
  br=sat(br,A+w*.5+.17,D-w*.5-.17);
  let main=t.early?cx-side*(w*.5+.25):min(0,dir*br-w-.46)*dir;
  for(let [x,f] of [[main,t.main],[br,t.branch]]){
   for(let off of [-.38,.38]){
    deck(x+w*off,Y,-.29,.115,b*.96,.138,0x707f87);
    deck(x+w*off,Y+b*.48,-.64,.13,.12,1.02,0x75828a);
    deck(x+w*off,Y+b*.52,-1.11,.69,.136,.4,0x36404a);
    deck(x+w*off,Y+b*.48,-1.12,.61,.059,.27,0xf4f6e9,4)
   }
   deck(x,Y,-.4,w*.985,b*.97,.096,0x727f83);
   high(x,Y,-.47,w,b,f)
  }
 }else if(t){
  let side=t.side||1,x=(side>0?D:A)+side*.21,a=side*.18;
  if(t.type=='town'||t.type=='span'){
   let w=t.type=='town'?4.58:5.18,ht=t.type=='town'?1.78:1.86;
   let y=6.49+max(0,-p.bank*x),cx=x-side*2.83;
   deck(x,y*.46,0,.209,y*1.19,.22,0x9da4a8);deck(x,.2,0,.45,1.54,.49,0x686d72,19);
   for(let k of [-.51,.5])deck(cx,y+k,0,5.89,.118,.105,0x97a3a8);
   for(let k of [-1.79,1.8])deck(cx+k,y,-.085,.123,1.51,.13,0xbdc5c8);
   deck(cx,y,-.164,w*.976,ht*.95,.102,0x78858a);
   high(cx,y,-.237,w,ht,t.f)
  }else if(t.type=='km'){
   pole(x,.01,1.36,.068);mount(x,1.54,.81,.96,t.f,a)
  }else if(t.type=='race'){
   pole(x,.06,1.88);mount(x,1.87,1.37,1.81,t.f,a)
  }else if(t.type=='warn'){
   pole(x,-.22,2.64);mount(x,2.89,1.68,1.68,t.f,a);
   mount(x,1.75,1.66,.64,t.pl,a)
  }else{
   pole(x,-.21,2.52);mount(x,2.36,1.39,1.39,t.f,a)
  }
 }
 if(!alt&&p.f&&j==p.f.i){
  let x=p.f.side*(p.w+verge);
  pole(x,0,1.94,.075);
  mount(x,1.95,1.04,1.04,plan.nose,0,-.17)
 }
 if(road.mod?.lines===false)return;
 let q=road.pt(j+1),spur=!alt&&(p.apron||q.apron);
 if(spur){
  let dir=spur.side,enter=j<spur.i,d=enter?spur.i-j:j-spur.j;
  if(enter&&d<=9||!enter&&d<9){
   // One edge coincides with the through lane. The other terminates
   // exactly on the inside edge of the ramp, including the merge seam.
   let v=(u,r,edge=0)=>{
    let w=2*(verge+.13)*(1-(d+(enter?-r:r))/9);
    let x=dir*(u*w-.13+edge);
    return blend(P(dir*p.w+x,.023),P(dir*q.w+x,.023,q),r)
   };
   let a=enter?.58:.42,b=enter?.18:.82,h=enter?.108:-.108;
   g.quad(v(1,0,-.088),v(1,1,-.088),v(1,1,.088),v(1,0,.088),0xf5f3e6);
   for(let u of [0,1])g.quad(v(.5,a),v(u,b),v(u,b+h),v(.5,a+h),0xf6f4e5)
  }
 }
 let tape=!alt&&(plan.paint.get(j)||plan.merges.get(j));
 if(tape){
  let e=tape.f,ext=max(p.L,p.R),dir=tape.dir;
  function mark(x,z,turn){
   let V=(dx,dz)=>{
    let u=x+dir*dx,s=z+(tape.reverse?-dz:dz),a=s<0?road.pt(j-1):q;
    return blend(P(u,.025),P(u,.025,a),abs(s)/seg)
   };
   if(turn){
    g.quad(V(-.64,-2.58),V(-.33,-2.58),V(-.33,-.17),V(-.64,-.06),0xf5f1e3);
    g.quad(V(-.64,-.06),V(-.33,-.17),V(.52,.97),V(.24,1.14),0xf5f1e3);
    g.tri(V(-.2,1.14),V(.78,.52),V(1.03,2.36),0xf5f1e3)
   }else{
    g.quad(V(-.155,-2.68),V(.155,-2.68),V(.155,.66),V(-.155,.66),0xf5f1e3);
    g.tri(V(-.58,.51),V(.58,.51),V(0,2.45),0xf5f1e3)
   }
  }
  if(!e){mark(tape.side*(p.w-p.w/p.lanes),0,true);return}
  let split=e.extra*.5;
  mark(e.side*(p.w+(e.lanes==2&&ext>split?(split-.13)*.5:ext*.5-.13)),0,true);
  if(ext>8.5&&e.lanes==2)mark(e.side*(p.w+(split+ext-.13)*.5),0,true);
  if(!tape.incoming)mark(e.side*(p.w-p.w/p.lanes),0,false)
 }
}
function chevron(road,plan,p,j,side,x,g,P){
 let k=abs(p.k),spacing=k>.012?4:k>.0072?6:8;
 if(k<.0047||sign(p.k)==side||j%spacing||abs(p.s-road.checkpoint(round((p.s-road.start)/road.interval)))<5)return;
 let events=p.branch?plan.access:plan.at;
 for(let i=j-2;i<=j+2;i++)if(events.has(i))return;
 let w=k>.012?1.17:1.05,o=x+side*.24;
 g.tube(P(o,.04),P(o,2.08),.058,0x88949b,3,5);
 signPanel(g,P(o,2.07,p,-.137),p.h+side*(k>.011?.43:.31),w,w,plan.arrows[side<0?1:0])
}
