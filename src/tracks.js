// TRK / RAC
const routes=[
 ['海岬试车场','封闭环道','晴空','午后',0,0,2,8,1,0,0,[[0,0],[0,200],[75,308],[236,321],[354,225],[336,120],[206,77],[184,-48],[86,-143],[1,-122]]],
 ['霓都高架','城市快速路','薄雨','蓝调',3,2,1,8.5,.87,1,0,[[0,0],[0,400],[170,640],[530,730],[760,585],[630,350],[690,103],[444,-118],[194,-90],[16,-267]]],
 ['蓝湾公路','环岛','晴空','清晨',3,0,2,7.5,1,0,0,[[0,0],[30,236],[200,320],[406,234],[453,88],[332,10],[284,-126],[112,-180],[13,-116]]],
 ['云脊山道','山路','雾','日出',2,1,1,6.4,.95,0,.08,[[0,0],[8,160],[169,302],[193,512],[340,648],[523,593],[449,413],[293,300],[349,146],[540,75],[563,-83],[426,-202],[174,-128],[0,-184]]],
 ['赤砂走廊','沙漠','扬沙','黄昏',2,0,1,8,.88,0,.19,[[0,0],[0,530],[122,753],[465,680],[689,540],[847,252],[755,-27],[492,-240],[270,-197],[168,-330],[0,-268]]],
 ['七号码头','港口','阵雨','夜间',3,2,2,7.5,.85,1,.09,[[0,0],[0,190],[83,266],[346,270],[426,174],[341,96],[203,94],[180,-103],[60,-180],[-5,-116]]],
 ['玄铁矿区','矿道','浮尘','午后',1,0,1,7,.81,0,.32,[[0,0],[0,240],[156,427],[320,470],[464,372],[542,138],[441,7],[236,23],[146,-159],[-7,-210]]],
 ['翡翠雨谷','雨林','大雨','白昼',2,0,1,7,.78,1,.13,[[0,0],[0,238],[127,350],[110,548],[284,670],[531,585],[554,410],[381,238],[498,32],[462,-147],[279,-260],[106,-141],[0,-164]]],
 ['极光冰原','雪原','飘雪','清晨',1,1,2,8.5,.69,1,.11,[[0,0],[0,230],[102,408],[347,390],[467,205],[397,96],[293,66],[245,-104],[147,-218],[21,-170]]],
 ['焰山断层','火山','灰烬','傍晚',3,2,1,7.6,.91,0,.21,[[0,0],[0,271],[137,509],[352,575],[515,733],[737,661],[695,471],[519,324],[556,110],[738,-28],[692,-194],[487,-310],[219,-263],[38,-149]]]
];
// Control points are in tens of metres. Each alignment is rounded, measured in
// 3D, then sampled a second time at fixed chainage. Branches share checkpoints.
const circuitSpec=[
 // Lap metres, lane counts, elevation scale, radius, meander amplitude / wavelength, real-road cues
 [13930,[4,3,4,3,4],12,126,24,630,'维修区直道 · 连续减速弯'],
 [27390,[4,5,3,4,3,5,4],54,200,25,850,'都市环线 · 高架互通'],
 [15420,[3,2,3,2,4,3],28,128,33,694,'海湾渔村 · 跨岛桥群'],
 [25110,[2,3,2,2,3,2],158,78,23,426,'盘山折返 · 岭脊隧道'],
 [29580,[3,4,2,3,2,4,3],92,240,26,980,'防沙林带 · 沙丘长直道'],
 [15350,[4,3,2,4,3,4],28,123,29,584,'临港货场 · 吊机栈桥'],
 [18730,[3,2,3,2,3],98,97,30,492,'采石台阶 · 矿山便道'],
 [24320,[2,3,2,4,2,3,2],127,91,29,461,'河谷村落 · 山涧高架'],
 [18140,[3,2,4,3,2,3],76,142,38,636,'针叶林带 · 冰湖长桥'],
 [29100,[3,2,3,4,2,3],148,85,37,535,'熔岩台地 · 峡谷回头弯']
];
// Additional switchbacks and district-scale changes of direction.
routes[3][11]=[[0,0],[0,186],[51,234],[165,249],[165,262],[61,266],[59,279],[174,294],[174,307],[88,310],[90,324],[202,327],[201,342],[112,351],[116,368],[233,371],[289,423],[321,538],[452,586],[547,513],[480,414],[360,371],[355,353],[488,343],[488,326],[328,302],[288,225],[359,157],[520,136],[577,67],[529,-71],[472,-109],[357,-95],[352,-116],[452,-143],[430,-166],[334,-158],[214,-60],[108,-113],[0,-107]];
routes[6][11]=[[0,0],[0,215],[114,317],[78,366],[179,432],[310,429],[341,326],[262,299],[267,265],[428,283],[477,167],[416,14],[293,-2],[209,109],[142,99],[165,-143],[0,-164]];
routes[7][11]=[[0,0],[0,216],[121,304],[41,390],[132,444],[109,534],[236,603],[361,512],[244,507],[231,466],[440,441],[543,305],[379,214],[410,124],[526,60],[455,-174],[260,-225],[92,-127],[0,-164]];
routes[9][11]=[[0,0],[0,290],[133,469],[342,536],[421,710],[641,765],[790,675],[661,562],[531,567],[508,499],[677,481],[720,432],[669,401],[464,397],[428,322],[579,191],[740,171],[741,80],[559,91],[527,22],[689,-87],[553,-246],[253,-226],[0,-159]];
// Segments in metres along the main line. B = bridge, T = tunnel, V = viaduct.
const structures=[
 [],
 [['V',0,2430],['T',3150,4270],['B',5910,6810],['V',8240,10400],['T',13900,15580],['V',17920,20210],['B',24270,25200]],
 [['B',125,910],['T',2760,3170],['B',4590,5170],['B',7450,8650],['T',10600,11000],['B',12840,13470]],
 [['T',2250,2680],['B',6180,6580],['T',11180,12000],['B',15150,15770],['T',18490,19180],['B',21980,22400]],
 [['B',3520,4140],['T',11790,12480],['V',15180,15900],['B',23050,23700]],
 [['B',125,680],['T',2430,3120],['V',4520,5560],['B',7820,8650],['T',11300,11840],['V',13300,13870]],
 [['T',1600,2110],['B',3790,4090],['T',6200,7010],['V',9230,9830],['T',13100,13920],['B',15650,16120]],
 [['B',180,860],['T',2820,3240],['B',5990,6490],['T',7820,8800],['B',11570,12210],['T',17490,18000],['B',20830,21600]],
 [['T',2130,2690],['B',4190,5510],['T',7410,8020],['B',11160,11910],['T',15290,15990]],
 [['T',2320,3170],['B',5460,6030],['T',8180,8890],['B',14100,14900],['T',18210,19080],['B',22920,23600],['T',26130,26750]]
];
const ease=t=>(t=sat(t),t*t*(3-2*t)), verge=1.62;
// Surveyed tangent intersections [distance along the alignment, height], in m.
// Long ramps change pace at the hairpins. Flat approaches meet at the lap seam.
const hillProfiles={
 3:[[160,0],[740,27],[1380,69],[2150,141],[2690,163],
    [3100,183],[3660,256],[4010,275],[4660,361],[4970,376],
    [5370,428],[5700,446],[6150,502],[6600,523],[7060,584],[7470,606],[8130,658],
    [8550,643],[9520,544],[10120,501],[10970,410],[11940,350],[12850,243],
    [13320,229],[14050,306],[14610,253],[14980,240],[15570,274],
    [16390,369],[17040,424],[17910,541],[18420,574],[19190,550],
    [19720,508],[20530,412],[20950,389],[21880,272],[22360,248],
    [23300,134],[24200,68],[24880,89],[25850,47],[26700,9]],
 6:[[145,0],[580,21],[1250,77],[1620,103],[2090,120],[2490,92],
    [3150,168],[3750,216],[4110,229],[4800,316],[5210,296],[6090,390],
    [6970,340],[7770,239],[8370,213],[9150,305],[9760,322],[10680,220],
    [11200,177],[11980,233],[12800,332],[13900,382],[14580,302],
    [15080,279],[15660,209],[16140,186],[16880,100],[17430,77],[18100,109],[19100,43]],
 7:[[165,0],[880,25],[1380,63],[2030,82],[2200,89],[2800,152],[3270,176],
    [3860,247],[4200,261],[4790,331],[5260,316],[5950,238],[6550,214],
    [7160,279],[7750,354],[8730,391],[9310,363],[9970,281],[10310,263],
    [11160,154],[11620,131],[12250,153],[12950,233],[13530,264],
    [14260,178],[14880,214],[15420,254],[16000,184],[16600,136],
    [17360,224],[18010,248],[18840,340],[19500,308],[20180,234],
    [20750,189],[21620,153],[22400,65],[23010,106],[23950,45],[25020,97],[26000,15]],
 9:[[175,0],[770,30],[1450,66],[2230,151],[3250,195],[3910,128],[4650,218],
    [5280,247],[6070,288],[6810,385],[7220,406],[8160,528],[8930,559],
    [9520,533],[10100,483],[10950,373],[11400,353],[12300,247],[12830,214],
    [13890,81],[14930,110],[15690,199],[16620,245],[17350,182],[18100,278],
    [19000,323],[19510,287],[20450,404],[21170,355],[21860,425],[22280,414],
    [22900,493],[23640,517],[24200,456],[24650,421],[25840,274],[26800,231],
    [27550,144],[28100,181],[28990,78],[30100,130],[31150,22]]
};
function hillHeight(id,length){
 let nodes=[[0,0],...hillProfiles[id],[length-165,0],[length,0]];
 let legs=nodes.slice(1).map(([s,y],i)=>({s,g:(y-nodes[i][1])/(s-nodes[i][0]),d:s-nodes[i][0]}));
 // Integrating a smoothstep gives a continuous grade and vertical curvature.
 // Use horizontal chainage, so hairpins cannot amplify a grade by cutting a chord.
 return s=>{
  let y=0;
  for(let i=0;i<legs.length-1;i++){
   let {s:at,g,d}=legs[i],next=legs[i+1],r=min(165,d*.46,next.d*.46),u=s-at;
   if(u<=-r)break;
   let t=(u+r)/(2*r);
   y+=(next.g-g)*(u>=r?u:r*t*t*t*(2-t))
  }
  return y
 }
}
// Six independently surveyed circuits. IDs are stable save keys, themes choose
// landscape and lighting assets only. All public two-way exits are on the right.
// Ten pages, with a 4-bit local route number. IDs 0..15 stay unchanged.
const mapSpecs=new Map(),routePage=id=>floor(id/16),routeCode=id=>''+routePage(id)+(id%16).toString(16).toUpperCase();
const unlockCost=id=>mapSpecs.get(id)?.price??([2400,3600,4800,6200,7600,9000][id-10]||0);
const licensed=id=>id<16?!!roads[id]&&(id<10||save.unlocked.includes(id)):
 mapSpecs.has(id)&&(!unlockCost(id)||!!save.modLicenses?.[mapSpecs.get(id).key]);
const terrainId=id=>mapSpecs.get(id)?.biome??([2,1,3,7,8,9][id-10]??id);
const twoWay=id=>mapSpecs.has(id)?mapSpecs.get(id).opposing:![0,1,5].includes(terrainId(id));
const openRoad=id=>!!id&&mapSpecs.get(id)?.traffic.direction!='none';
routes.push(
 ['白帆海峡','跨海环路','晴空','清晨',3,0,2,8,1,0,.02,
 [[0,0],[0,220],[49,269],[146,262],[226,357],[315,353],[348,248],[271,188],[282,148],[491,137],[481,10],[326,-25],[224,47],[148,19],[119,-115],[0,-102]]],
 ['环城零点','城市环路','薄雨','蓝调',3,2,2,9,.88,1,.025,
 [[0,0],[0,430],[65,491],[295,491],[324,402],[198,365],[223,284],[474,291],[531,243],[525,79],[366,-23],[295,58],[159,30],[144,-203],[0,-176]]],
 ['天梯十八盘','高山折返','雾','日出',2,0,2,7,.96,0,.06,
 [[0,0],[0,224],[55,264],[172,264],[172,283],[49,283],[49,302],[171,302],[171,322],[53,322],[53,342],[187,342],[244,423],[383,435],[469,360],[470,265],[337,253],[338,234],[471,234],[471,214],[316,214],[313,194],[455,194],[455,174],[309,174],[308,154],[461,154],[460,134],[306,134],[308,114],[513,114],[534,2],[470,-125],[330,-128],[212,-32],[117,-105],[0,-111]]],
 ['百瀑天堑','峡谷雨战','大雨','白昼',2,1,2,7,.785,1,.095,
 [[0,0],[0,222],[84,332],[16,440],[111,503],[212,418],[142,365],[179,323],[295,386],[417,335],[340,202],[429,127],[405,10],[348,11],[292,117],[191,151],[141,74],[229,15],[210,-56],[115,-117],[0,-98]]],
 ['北境冰湖','冰雪环道','飘雪','清晨',1,0,2,7.2,.68,1,.1,
 [[0,0],[0,265],[47,337],[182,380],[241,268],[303,279],[403,414],[525,398],[575,250],[464,213],[464,164],[536,122],[518,-85],[334,-71],[282,87],[205,57],[147,-122],[0,-144]]],
 ['赤峰天际线','火山长环','灰烬','傍晚',3,2,2,8,.91,0,.14,
 [[0,0],[0,315],[153,481],[149,594],[256,674],[344,546],[423,548],[518,680],[668,625],[652,498],[493,401],[493,375],[663,373],[663,344],[464,344],[464,314],[709,304],[817,174],[749,35],[620,62],[558,214],[449,181],[356,47],[417,-90],[346,-183],[206,-121],[107,29],[79,-128],[0,-135]]]
);
circuitSpec.push(
 [12760,[3,2,4,3],15,116,20,536,'跨海连桥 · 高速复合弯'],
 [17480,[4,5,3,4],31,155,15,690,'雨夜高架 · 连环隧道'],
 [22860,[2,3,2,3,2],0,75,16,405,'发卡弯群 · 连续陡降'],
 [18720,[2,3,2,4,2],0,88,28,449,'山涧急弯 · 湿滑下坡'],
 [20400,[3,2,3,4,3],57,137,32,592,'冰湖桥面 · 长弯接急弯'],
 [28650,[3,4,2,3,2,3],0,92,32,475,'双峰爬升 · 熔岩折返']
);
structures.push(
 [['B',1950,2710],['T',3620,4100],['B',5540,6830],['B',9580,10600]],
 [['V',0,2270],['T',3170,4230],['T',5680,6730],['B',8340,9080],['V',12700,14560],['T',15570,16200]],
 [['B',1870,2310],['T',5860,6510],['V',8460,9140],['T',12400,13070],['B',18440,18950],['T',20100,20800]],
 [['T',2020,2790],['B',3860,4610],['B',7190,7770],['T',11280,12010],['B',15600,16100]],
 [['B',2360,4270],['T',6800,7370],['B',8890,10190],['T',13270,14000],['B',16850,17950]],
 [['T',2420,3270],['B',5420,6090],['T',8720,9330],['B',11500,12250],['T',14600,15420],['V',19400,20450],['B',23520,24360],['T',26370,27060]]
);
hillProfiles[12]=[[190,0],[1290,104],[2400,214],[3380,334],[4600,473],[5760,578],[6480,638],[7460,525],[8780,373],[9290,363],[10200,421],[11680,595],[12680,666],[13700,549],[14410,504],[15520,366],[16610,259],[17700,157],[18900,286],[19810,334],[21240,164],[22530,0]];
hillProfiles[13]=[[165,0],[1210,92],[2160,191],[3000,110],[4600,278],[5430,306],[6480,194],[7640,310],[8840,168],[9950,68],[11730,238],[12750,156],[14210,302],[15720,145],[16680,199],[18280,5]];
hillProfiles[15]=[[190,0],[1710,145],[3340,252],[4350,368],[5230,306],[6750,472],[8180,629],[9260,517],[10120,571],[11230,434],[13280,228],[14900,156],[15920,233],[17050,364],[18820,552],[20400,669],[21520,537],[22690,409],[24100,475],[25240,357],[26840,169],[28200,4]];
function buildRoad([name,kind,weather,tod,civ,cops,laps,width,mu,wet,rough,points],id,strip=false){
 const mod=mapSpecs.get(id),point=!!mod?.point;
 let [goal,lanes,amp,radius,wave,period,desc]=mod?.spec||circuitSpec[id],full=laps==1&&!mod?goal/.907:goal;
 let poly=points.map(([x,z])=>({x:x*10,z:z*10})),cnt=poly.length;
 let raw=[],total=0;
 function addPoint(x,z){
  let a=raw.at(-1);if(a)total+=hypot(x-a.x,z-a.z);
  raw.push({x,z,s:total})
 }
 addPoint(0,0);
 for(let i=1;i<cnt-Number(point);i++){
  let a=poly[i-1],p=poly[i],b=poly[(i+1)%cnt],h=atan2(p.x-a.x,p.z-a.z),end=atan2(b.x-p.x,b.z-p.z),turn=ang(end-h);
  if(abs(turn)<.035){addPoint(p.x,p.z);continue}
  let hairpin=id===12||id==3&&i>=3&&i<=14||id==3&&(i>=21&&i<=24||i>=32&&i<=35);
  let trim=hairpin?.497:.45;
  let t=Math.tan(abs(turn)/2),d=min(t*radius*(mod?1:hairpin?1.35:1+.32*sin(i*17+id)),trim*hypot(p.x-a.x,p.z-a.z),trim*hypot(b.x-p.x,b.z-p.z)),r=d/t*sign(turn);
  let cx=p.x-d*sin(h)+r*cos(h),cz=p.z-d*cos(h)-r*sin(h);
  let count=ceil(abs(turn*r)/2.7);
  for(let j=0;j<=count;j++){let a=h+turn*j/count;addPoint(cx-r*cos(a),cz+r*sin(a))}
 }
 if(point)addPoint(poly.at(-1).x,poly.at(-1).z);else addPoint(0,0);
 const steps=round(full/3.45),N=steps+Number(point),seg=full/steps,base=[],pts=[];
 let idx=1;
 const index=i=>point?sat(i,0,N-1):wrap(i,N),get=i=>base[index(i)],pt=i=>pts[index(i)];
 for(let i=0;i<N;i++){
  let s=i/steps*total;while(idx<raw.length-1&&raw[idx].s<s)idx++;
  let a=raw[idx-1],b=raw[idx],u=(s-a.s)/(b.s-a.s);
  base.push({x:mix(a.x,b.x,u)*full/total,z:mix(a.z,b.z,u)*full/total})
 }
 for(let i=0;i<N;i++){
  let p=get(i),a=get(i-3),b=get(i+3);p.h=atan2(b.x-a.x,b.z-a.z);p.k=0
 }
 for(let i=0;i<N;i++)get(i).k=ang(get(i+4).h-get(i-4).h)/(8*seg);
 // Pick quiet, nearly straight tangents for the interchanges. One bypass cuts
 // across a main-line bend, the other follows a longer outer arc.
 let forks=mod?copy(mod.forks):[],spans=spanDefaults(id,mod?.spans||structures[id],mod);
 if(id&&!mod){
  let early=[0,440,1150,405,580,860,340,1050,490,410,290,510,255,310,530,380][id];
  for(let n=0;n<2;n++){
   let short=!!((id+n)%2),side=twoWay(id)?1:n?-1:1;
   let D=n&&id==3?930:n?1050+(id%4)*62:855+(id%5)*32,at=n?goal*.57:early,score=Infinity,start=at;
   if(id>=10&&n){
    D=[850,1050,919,820,1060,985][id-10];
    at=[7900,13950,16075,9020,11680,12990][id-10]
   }
   for(let s=n?goal*.28:early;s<(n?goal*.88:early+1800);s+=30){
    if(spans.some(([t,a,b])=>t!='V'&&s<b+165&&s+D>a-165))continue;
    let k=0;for(let j=0;j<D;j+=18)k=max(k,abs(get(round((s+j)/seg)).k));
    let cost=k*2100000+abs(s-at);
    if(cost<score){start=s;score=cost}
   }
   forks.push({id:n+1,at:start,D,short,side,lanes:(id+n)%3?2:1,lift:(n?-1:1)*(id>=10?4:id==1?13:8),amp:id>=10&&n?(short?125:167):(n?147:128)+((id*7+n*3)%6)*8})
  }
 }
 // Add hills, short sequences of bends and long-radius changes between them.
 for(let i=0;i<N;i++){
  let p=get(i),s=i*seg,u=i/N*TAU,gate=ease((min(s,full-s)-(id?82:960))/242),phase=s*TAU/period;
  let y=amp*(.55*(1-cos(u*2))+.23*(1-cos(u*5))+.067*(1-cos(u*11)))+gate*(id==0?2:id==2?3:id==5?2.3:id==1?4:id==4?5:5.6)*sin(s/155);
  if(mod)y=mod.heightAt(s);else y-=approachCut(spans,s);
  let offset=wave*gate*(sin(phase+.62*sin(phase*.32))*.77+.23*cos(phase*1.83))*(.73+.27*cos(u*8));
  if(id==3||id>=10){ 
   // Fade out oscillations before entering the tight radii.
   let tight=0;for(let j=-30;j<=30;j+=3)tight=max(tight,abs(get(i+j).k)*ease((31-abs(j))/26));
   offset*=1-ease(tight*87)
  }
  for(let f of forks){
   let t=(s-f.at)/f.D,shape=sin(sat(t)*PI)**3;
   offset*=ease(max(f.at-s,s-f.at-f.D)/210);
   if(t>=0&&t<=1){p.f=f;p.t=t;p.shape=shape;offset=f.short?-f.side*shape*f.amp:-f.side*shape*(mod?0:id%3==1?43:32)*sin(TAU*t*2.8)}
  }
  if(strip===true){offset=0;y=0}
  p.x0=p.x;p.z0=p.z;p.x+=cos(p.h)*offset;p.z-=sin(p.h)*offset;p.y=y
 }
 if(!mod&&strip!==true)alignSuspension(base,spans,seg);
 // Round off joins, integrate world metres and scale uniformly (including grades).
 let cum=0;
 for(let i=0;i<N;i++){
  let a=get(i),x=0,z=0;for(let k=-6;k<=6;k++){x+=get(i+k).x*(7-abs(k));z+=get(i+k).z*(7-abs(k))}
  a.X=x/49;a.Z=z/49;
  if(point&&(i<6||i>N-7)){
   let f=ease(min(i,N-1-i)/6);a.X=mix(a.x,a.X,f);a.Z=mix(a.z,a.Z,f)
  }
 }
 if(hillProfiles[id]){
  let plan=0,height=hillHeight(id,full);
  for(let i=0;i<N;i++){
   let a=get(i),b=get(i+1);a.s=plan;plan+=hypot(b.X-a.X,b.Z-a.Z)
  }
  for(let p of base)p.y=height(p.s*full/plan)*plan/full
 }
 for(let i=0;i<N;i++){
  let a=get(i),b=get(i+1);a.s=cum;cum+=hypot(b.X-a.X,b.Z-a.Z,b.y-a.y)
 }
 const scale=full/cum;
 let li=0;
 const baseWidth=n=>mod?n*mod.laneWidth*.5:n*(id==0?2:1.79)+(id==0?0:.29);
 for(let i=0;i<N;i++){
  let s=i==steps?full:i*seg;while(li<steps-1&&get(li+1).s<s/scale)li++;
  let a=get(li),b=get(li+1),k=(s/scale-a.s)/((li==N-1?cum:b.s)-a.s);
  let p={x:mix(a.X,b.X,k)*scale,z:mix(a.Z,b.Z,k)*scale,y:mix(a.y,b.y,k)*scale,s,L:0,R:0,zone:'',f:null,alt:null};
  let z=spans.find(t=>s>=t[1]&&s<t[2]);if(z){p.zone=z[0];p.span=z}
  if(a.f){
   let f=a.f;if(f.i==null)f.i=i;f.j=i;
   p.f=f;p.ox=mix(a.x0,b.x0,k)*scale;p.oz=mix(a.z0,b.z0,k)*scale;p.oh=a.h+ang(b.h-a.h)*k
  }
  pts.push(p)
 }
 // Sampling a tight arc as a sequence of chords slightly shortens it.
 // Correct that measured difference before building the ramp tangents.
 let measured=0;
 for(let i=0;i<N;i++){
  let p=pt(i),q=pt(i+1);measured+=hypot(q.x-p.x,q.z-p.z,q.y-p.y)
 }
 if(id==3||id>=10)for(let p of pts){
  let factor=full/measured;p.x*=factor;p.y*=factor;p.z*=factor;
  if(p.f){p.ox*=factor;p.oz*=factor}
 }
 if(point)for(let p of pts)p.y=mod.heightAt(p.s);
 const orient=(p,a,b)=>{p.h=atan2(b.x-a.x,b.z-a.z);p.grade=(b.y-a.y)/hypot(b.x-a.x,b.z-a.z);p.m=hypot(b.x-a.x,b.y-a.y,b.z-a.z)/((a===p||b===p?1:2)*seg)};
 pts.forEach((p,i)=>orient(p,pt(i-1),pt(i+1)));
 pts.forEach((p,i)=>p.k=ang(pt(i+1).h-pt(i-1).h)/(2*seg*p.m));
 // One outer lane at a time. Reserve enough clear road for the taper,
 // approach arrows and a steady section before the next change.
 const tapers=[],half=92;
 if(mod)tapers.push(...mod.tapers);
 else for(let j=1;j<lanes.length;j++){
  let a=lanes[j-1],b=lanes[j],n=abs(b-a),dir=sign(b-a);
  for(let k=0;k<n;k++){
   let target=goal*(j-.5)/(lanes.length-1)+(k-(n-1)/2)*510;
   let best=Infinity,at=0;
   for(let i=ceil(((tapers.at(-1)?.at||0)+415)/seg);i*seg<goal-310;i+=4){
    let s=i*seg;if(abs(s-target)>=best)continue;
    if(forks.some(f=>s>f.i*seg-465&&s<f.j*seg+395))continue;
    if(spans.some(([,x,y])=>s>x-158&&s<y+213))continue;
    if(passes[id]?.some(([, ,x,y])=>abs(x-s)<185||abs(y-s)<185))continue;
    let sharp=0;
    for(let t=-49;t<=34;t+=2)sharp=max(sharp,abs(pt(i+t).k));
    let cost=abs(s-target)+max(0,sharp-.0016)*142000+max(0,sharp-.005)*650000;
    if(cost<best){best=cost;at=s}
   }
   let from=a+dir*k,to=from+dir;
   tapers.push({at,from,to,side:max(from,to)%2?1:-1,half})
  }
 }
 let next=0,count=lanes[0];
 for(let p of pts){
  let t=tapers[next];
  if(t&&p.s>=t.at+half){count=t.to;t=tapers[++next]}
  p.lanes=t&&p.s>t.at-half?mix(t.from,t.to,ease((p.s-t.at+half)/(2*half))):count;
  p.w=mod?.widths?profileValue(mod.widths,p.s)/2:baseWidth(p.lanes);
  if(mod){p.margin=mod.shoulder+mod.buffer;if(p.w*2<p.lanes*2.38)modIssue('width / lanes')}
 }
 for(let f of forks){
  if(mod&&(!Number.isFinite(f.i)||f.j-f.i<35||!pts[f.j+1]))throw Error('fork length');
  f.start=f.i*seg;f.end=f.j*seg;f.w=f.lanes==1?2.12:3.65;f.extra=2*(f.w+verge);f.len=0;
  let first=pt(f.i),last=pt(f.j),n=round(146/seg);
  for(let i=f.i-n;i<=f.j+n;i++){
   let p=pt(i),u=sat((i-f.i)/(f.j-f.i)),shape=sin(PI*u)**3;
   let offset=f.side*(p.w+verge+f.extra*.5);
   if(i<f.i||i>f.j){
    let d=max(f.i-i,i-f.j);p.apron=f;p[f.side>0?'R':'L']=f.extra*ease(1-d/n);continue
   }
   let fade=ease(min(i-f.i,f.j-i)/12);
   let delta=offset+(f.short?0:f.amp*shape*f.side);
   let x=mix(p.x+cos(p.h)*offset,p.ox+cos(p.oh)*delta,fade),z=mix(p.z-sin(p.h)*offset,p.oz-sin(p.oh)*delta,fade);
   p.alt={x,z,s:p.s,y:p.y+f.lift*shape,w:f.w,lanes:f.lanes,L:0,R:0,f,zone:'A',branch:true};
   if(i>f.i){let a=pt(i-1).alt;f.len+=hypot(x-a.x,z-a.z,p.alt.y-a.y)}
   p.alt.travel=f.len
  }
  for(let i=f.i;i<=f.j;i++){
   let p=pt(i),a=p.alt;
   if(i==f.i||i==f.j){a.h=p.h;a.grade=p.grade;a.m=1-p.k*f.side*(p.w+verge+f.extra/2)}
   else orient(a,pt(i-1).alt,pt(i+1).alt)
  }
  for(let i=f.i;i<=f.j;i++){
   let a=pt(i).alt;
   a.k=ang(pt(min(i+1,f.j)).alt.h-pt(max(i-1,f.i)).alt.h)/((i==f.i||i==f.j?1:2)*seg*a.m)
  }
  f.diff=f.len-(f.end-f.start);f.short=f.diff<0;
  f.title=f.short?'近道':'绕行';
  f.line=pts.slice(f.i,f.j+1).filter((_,j)=>j%3==0).map(p=>p.alt);
  f.line.push(last.alt)
 }
 const features=roadFeatures(pts,pt,id,seg,goal);
 stripeRoad(pts,pt,id,seg,mod);
 const len=full,lapLen=goal,finish=goal*laps,nCP=max(1,round(goal/960)),interval=goal/nCP;
 function sample(s,branch=0){
  if(point&&(s<0||s>len)){
   // A vertical arc eases the end grade to level without stretching metres.
   const p=s<0?pts[0]:pts[N-1],d=abs(s-p.s),dir=s<0?-1:1;
   const roll=min(1,d/64),theta=Math.atan(p.grade),t=theta*(1-roll);
   const a=dir*(abs(theta)<1e-6?d:64*(sin(theta)-sin(t))/theta+max(0,d-64));
   const rise=abs(theta)<1e-6?0:dir*64*(cos(t)-cos(theta))/theta;
   return {...p,s,x:p.x+a*sin(p.h),z:p.z+a*cos(p.h),y:p.y+rise,grade:Math.tan(t),bank:p.bank*(1-ease(roll)),k:0,m:1}
  }
  let x=(point?s:wrap(s,len))/seg,i=floor(x),r=x-i,a=pt(i),b=pt(i+1);
  if(branch&&(a.alt||b.alt)){
   if(a.alt&&b.alt){a=a.alt;b=b.alt}else if(a.alt){a=b=a.alt}else{a=b=b.alt}
  }
  let seam=!branch&&a.f!=b.f&&(a.f||b.f),L=seam&&seam.side<0?seam.extra:mix(a.L,b.L,r),R=seam&&seam.side>0?seam.extra:mix(a.R,b.R,r);
  return {x:mix(a.x,b.x,r),y:mix(a.y,b.y,r),z:mix(a.z,b.z,r),h:a.h+ang(b.h-a.h)*r,grade:mix(a.grade,b.grade,r),k:mix(a.k,b.k,r),
   margin:a.margin,bank:mix(a.bank,b.bank,r),skin:a.skin,m:mix(a.m,b.m,r),w:mix(a.w,b.w,r),lanes:mix(a.lanes,b.lanes,r),L,R,zone:a.zone,f:a.f,apron:a.apron||seam&&b.apron,branch:a.branch}
 }
 function pos(s,x=0,y=0,branch=0){let p=sample(s,branch);return [p.x+x*cos(p.h),p.y+y-p.bank*x,p.z-x*sin(p.h)]}
 function distance(s,to,branch){
  let f=forks[branch-1];
  if(!f)return to-s;
  let pos=point?s:wrap(s,len),end=min(f.end,pos+to-s);
  function meter(a){
   let t=sat(a/seg,f.i,f.j),j=floor(t),p=pt(j).alt;
   return mix(p.travel,pt(min(f.j,j+1)).alt.travel,t-j)
  }
  return meter(end)-meter(pos)+max(0,pos+to-s-f.end)
 }
 function crossing(b){
  let ds=b.s-b.prevS;if(!ds||!forks.length)return;
  let s0=point?b.prevS:wrap(b.prevS,len),s=s0+ds;
  for(let f of forks){
   let enter=ds>0?f.start:f.end,exit=ds>0?f.end:f.start;
   if((ds>0?s0<enter&&s>=enter:s0>enter&&s<=enter)&&!b.branch){
    let p=pt(ds>0?f.i:f.j),edge=p.w+verge;
    if(b.x*f.side>edge){
     let dx=f.side*(edge+f.extra*.5);b.branch=f.id;b.x-=dx;b.prevX-=dx;
     if(b.kind=='me')warn(b,'进入'+f.title+'匝道 · '+(f.short?'缩短 ':'增加 ')+round(abs(f.diff))+' m',1.8)
    }
    b.join=0
   }
   if((ds>0?s0<=exit&&s>exit:s0>=exit&&s<exit)&&b.branch==f.id){
    let dx=f.side*(pt(ds>0?f.j:f.i).w+verge+f.extra*.5);
    b.x+=dx;b.prevX+=dx;b.branch=0;b.join=1;
    if(b.kind=='me')warn(b,'汇入主路 · 注意并线',2)
   }
  }
 }
 let hazards=pts.filter((p,i)=>abs(p.k)>.005&&i%7==0),line=pts.filter((p,i)=>p.s<goal&&i%7==0);
 line.push({...sample(goal),s:goal});
 let grades=pts.map(p=>abs(p.grade)),maxGrade=round(max(...grades)*100);
 // Keep the untimed tangent clear of a returning leg or the opposite tail.
 let extensions=null;
 if(point){
  const limit=(p,dir,requested,near,other=[])=>{
   let available=requested,edge=p.w+p.margin+3;
   function check(q){
    let dx=q.x-p.x,dz=q.z-p.z,u=(dx*sin(p.h)+dz*cos(p.h))*dir;
    if(u>0&&u<available+edge+q.w+q.margin&&abs(dx*cos(p.h)-dz*sin(p.h))<edge+q.w+q.margin)
     available=min(available,max(near,floor(u-edge-q.w-q.margin)))
   }
   for(let q of pts)if(abs(q.s-p.s)>30){check(q);if(q.alt)check(q.alt)}
   for(let q of other)check(q);
   return available
  };
  let before=limit(pts[0],-1,mod.extensions.before,78),tail=[];
  for(let d=0;d<=before;d+=3)tail.push(sample(-d));
  let after=limit(pts[N-1],1,mod.extensions.after,12,tail);
  extensions={before,after}
 }
 return {...features,point,extensions,altitude:mod?.altitude||0,mod,checkpoint:n=>n*interval,start:0,name,id,kind,weather,tod,civ,cops,laps,width:pts[0].w,mu,wet,rough,pts,seg,len,lapLen,finish,nCP,interval,pt,sample,pos,distance,hazards,crossing,forks,line,spans,lanes,tapers,desc,maxGrade}
}
const roads=routes.map(buildRoad),paints=['#ff4922','#23a5ed','#efece6','#ffbf12','#43d4b4','#853ccd','#71819b','#eb2862'];
const rivals=['林驰','RUI','乔安','夏洛','AKI','程野','黎蓝'];
// Race builds use the same engines, tyres, load limits, battery and gearbox
// physics as the garage. Match at scrutineering. No live gap or position boost.
function gridCar(d,j,driverRating,road,mode){
 const drag=mode=='drag',rain=road.wet;
 let tier=d==0?0:d==1?(driverRating>94?2:1):d==2?(driverRating>126?4:3):5;
 let e=[['e0','e1'],['e2','e3'],['e4','e5'],['e4','e5'],['e6','e4'],['e6','e6','e4']][tier][j%(tier==5?3:2)];
 let electric=d>=2&&(j==1||j==4&&d==3);
 if(electric)e=d==3||tier>=4?'m4':'m3';
 let frame=e=='e6'||electric?1:e=='e5'||j%2?2:0;
 let c=makeCar(frame,e,electric?'g9':tier>=2?'g5':tier?'g3':'g0');
 if(electric){fit(c,'u1');fit(c,'b1');c.t.regen=18}
 else if(d>0)Object.assign(c.t,stageData(parts[e],d===3&&e==='e6'?2:d));
 if(d>=2&&frame)c.drive='AWD';
 if(d>=1){
  fit(c,'brk1');fit(c,'tyre1');fit(c,'sus1');
  c.t.width=[215,225,245,265][d];c.t.rubber=rain?2:1;c.t.ride=105;c.t.balance=60;
  if(!drag&&d>=2){fit(c,'wing1');c.t.incidence=road.maxGrade>=10?9:5}
  if(d===3&&!electric)fit(c,'nos1')
 }
 return c
}
// Backwards integration of braking distance over the actual 3D route.
// Each speed constraint propagates to its approach, including the lap seam.
function pacePlan(road,b,d){
 let n=road.pts.length,out=new Float32Array(n),alt=new Float32Array(n),step=road.seg;
 const rain=road.wet,q=b.q,mu=q.mu*road.mu*(q.t.rubber==2?(rain?1.23:.92):q.t.rubber==1?(rain?.83:1.09):1);
 const grip=mu*[5.45,6.65,7.4,8.05][d]*(1-.011*(b.seq%3)),decel=mu*[4.3,4.85,5.45,6.12][d];
 function bound(p,v){
  let k=abs(p.k),surface=roadSkin[p.skin||0][2],lat=grip*surface*(1-.13*ease((k-.008)/.012));
  let turn=(lat+sign(p.k)*9.8*p.bank)/max(k,.00005);
  let stop=2*step*p.m*max(1.8,decel*surface+9.81*p.grade);
  return min(turn,v+stop)
 }
 let v=13000;
 for(let i=n+ceil(555/step);i>=0;i--){
  let j=i%n;v=bound(road.pt(j),v);out[j]=sqrt(v)
 }
 for(let f of road.forks){
  v=out[f.j]**2;
  for(let j=f.j;j>=f.i;j--){
   let a=road.pt(j).alt;
   v=bound(a,v);alt[j]=sqrt(v)
  }
 }
 return {out,alt}
}
function rivalPilot(b,r){
 const {road,diff:d,time}=r,j=b.seq,v=max(0,b.v),s=(road.point?b.s:wrap(b.s,road.len)),p=road.sample(b.s,b.branch),w=p.w;
 const drag=r.mode=='drag';
 if(drag){
  let delay=[.49,.31,.18,.085][d];
  b.inp.gas=+(time>=delay);b.inp.nos=+(v>14);b.inp.steer=sat((b.lane-b.x)*.28-b.h*2.2,-1,1);return
 }
 let plan=b.pace||(b.pace=pacePlan(road,b,d));
 let idx=round(s/road.seg),look=sat(v*.305+4.1,6,34),pick=b.branch?plan.alt:plan.out;
 let cap=[39,56,74,91][d]+j%3;
 for(let di=0;di<=2;di++){let k=(idx+di)%plan.out.length;cap=min(cap,pick[k]||plan.out[k])}
 if(b.temp>110&&!b.q.ev)cap*=sat(1-(b.temp-110)*.022,.7,1);
 let room=max(.25,w-1.34),left=-room,right=room; 
 let path=road.sample(b.s+look,b.branch);
 let line=sat(path.k*74,-.61,.61)+(j%2?.35:-.35);
 let narrow=road.pt(idx+round(v*1.65/road.seg)).w;
 if(!b.branch){right=min(right,narrow-1.29);left=-right}
 // Project opposing and slower traffic into the passing window, rather
 // than picking one last-second dodge for each car in iteration order.
 let caution=false,aheadCar=null,nearest=1e5,pace=0,block=null,dist=Infinity;
 for(let z of r.blocks){
  let ds=z.s-b.s;
  if(z.broken||ds< -136||ds>max(148,v*3.75)||b.branch)continue;
  block=z;dist=ds;
  line=barrierLine(z,ds-look);
  let slack=.28+.6*sat((abs(ds)-88)/58);
  left=max(left,line-slack);right=min(right,line+slack);
  cap=min(cap,sqrt(25**2+max(0,abs(ds)-85)*9))
 }
 if(r.open&&!b.branch)for(let o of r.traffic){
  let gap=roadGap(b.s,o.s,road.point?0:road.len),closing=v-o.v*o.dir;
  if(gap< -15||gap>max(46,closing*3.95+20,v*1.9))continue;
  let ax=o.goal!=null?mix(o.x,o.goal,sat(gap/45)):o.x;
  if(block&&gap>max(14,dist+100))continue;
  let clearance=2.84+.21*sat(v/48);
  if(gap<max(24,closing*3.4+10,v*1.5)&&!block)caution=true;
  if(!block){if(ax<0)left=max(left,ax+clearance);else right=min(right,ax-clearance)}
  if(o.dir>0&&gap>=0&&gap<nearest&&abs(ax-b.x)<2.5){
   aheadCar=o;nearest=gap;pace=o.v
  }
  if(o.dir<0&&gap>1&&abs(b.x-ax)<2.36&&gap<max(15,closing*1.22))cap=min(cap,max(3,v-(1.22-gap/max(1,closing))*13))
 }
 if(caution){
  let span=min(w,narrow)-4.26;
  left=max(left,-max(.18,span));right=min(right,max(.18,span));
  line*=.22
 }
 if(left>right){
  if(block){left=right=sat(line,-room,room)}
  else left=right=sat((left+right)*.5,-room,room)
 }
 if(time<1.4)line=b.lane;
 let target=sat(line,left,right),walk=0;
 for(let o of r.drivers||r.all){
  if(o==b||o.removed||o.finished||o.wait||o.pitting||o.branch!=b.branch)continue;
  let gap=roadGap(b.s,o.s,road.point?0:road.len);
  if(gap< -7||gap>max(28,v*1.45,(v-o.v)*3.4+10))continue;
  let x=o.x+sat((o.u+o.h*o.v)*.31,-.65,.65),space=2.65;
  if(gap>0&&gap<nearest&&abs(x-b.x)<2.4){aheadCar=o;nearest=gap;pace=max(0,o.v*cos(o.h))}
  if(time<2.2&&gap>7&&o.kind=='ai'&&o.v>v-2)continue;
  if(gap>max(10,v*.65)&&o.v>v-1.15&&o.v>7)continue;
  if(abs(x-target)>space&&abs(x-b.x)>space)continue;
  if(gap>1&&time>2&&(right-left<3.4||b.branch||block||abs(path.k)>.005)&&abs(target-x)<2.85&&(o.v>1.2||gap>19||abs(x)<1.4)){
   let follow=max(0,o.v*cos(o.h)),safe=6.7+v*.41;
   cap=min(cap,max(0,follow+(gap-safe)*.52),sqrt(follow*follow+max(0,gap-7)*9.1));
   continue
  }
  let dir=gap<6?sign(b.x-o.x)||1:b.x>x+.45?1:b.x<x-.45?-1:x>(left+right)*.5?-1:1;
  let alt=x+dir*space;
  if(gap>=7&&(alt>right||alt<left))alt=x-dir*space;
  if(o.v<1.2&&gap>0&&gap<20&&abs(x)>1.4&&abs(target-x)>2.11)continue;
  if(alt<=right&&alt>=left&&(abs(x-target)<space||abs(x-b.x)<2.05)){
   target=alt;walk=1
  }else if(gap>=0&&abs(x-target)<space){
   cap=min(cap,max(0,o.v+(gap-6.4-v*.32)*.6),sqrt(max(0,o.v)**2+max(0,gap-7)*10));
   if(gap<6.3)cap=min(cap,max(0,o.v-2))
  }
 }
 if(aheadCar&&nearest<max(14,(v-pace)*1.6+8)){
  let possible=abs(target-aheadCar.x)>2.35,free=possible&&nearest>7&&(nearest-5)>max(0,v-pace)*(.36+max(0,2.2-abs(b.x-aheadCar.x))*.31);
  if(!free)cap=min(cap,sqrt(pace*pace+max(0,nearest-6.3)*9.8),max(0,pace+(nearest-6-v*.16)*.65))
 }
 if(b.branch){target=0;cap=min(cap,36);let f=p.f;if(f&&f.end-s<118)cap=min(cap,30)}
 else if(p.apron){
  const f=p.apron,enter=s<f.start;
  if(enter&&b.exitId===undefined){
   const free=!r.open||!r.traffic.some(o=>o.side==f.side&&roadGap(b.s,o.s,road.point?0:road.len)>-9&&roadGap(b.s,o.s,road.point?0:road.len)<162);
   b.exitId=b.takeExit||f.short&&free&&j%3!=2&&b.x*f.side>-.65&&!walk?f.id:0
  }
  if(enter&&b.exitId==f.id||!enter&&b.join){
   let entry=enter?min(f.start,s+look):s+look;
   let t=enter?ease(1-(f.start-entry)/145):ease(1-(entry-f.end)/145);
   target=f.side*(w+verge+f.extra*.5)*t;cap=min(cap,enter?35:32)
  }
 }else b.exitId=undefined;
 if(!b.branch&&!p.apron&&b.target!=null&&abs(b.target)<room+1)target=sat(near(b.target,target,.15),left,right);
 b.target=target;
 let avg=ang(path.h-p.h)/(look*(p.m||1)),local=p.k;
 let err=ang(b.h+atan2(b.u,max(5,v)));
 // A damped pursuit controller. Feed forward steady-state tyre slip to
 // follow the lane, allowing for chassis yaw before steering into a bend.
 let k=.24*local+.76*avg;
 let corner=road.mu*b.q.mu*b.q.f.rig*96*(b.q.t.rubber==2?1.23:b.q.t.rubber==1?1.09:1);
 let desiredH=k*.61*(v*v/corner-.5*b.q.f.wb);
 let lateral=ang(.72*(b.h-desiredH)+.28*err);
 let correction=2*(target-b.x)/(look*look)-(2.4+1.25*ease(v/28))*lateral/look;
 let turn=b.q.f.wb*(k*(1+.003*v)+correction)-.083*(b.yaw-v*k);
 let maxTurn=.56/(1+v*v*.0052)*15/b.q.t.steer;
 b.inp.steer=sat(turn/maxTurn,-1,1);
 if(abs(err)>.19||abs(b.x)>w-.51&&!p.apron)cap=min(cap,max(12,v*.83));
 b.limit=cap;b.inp.brake=sat((v-cap+.06)*.45);b.inp.gas=sat((cap+.9-v)*.5)*[.76,.91,1,1][d];
 if(cap<.2){b.inp.brake=1;b.inp.gas=0}
 b.inp.nos=+(cap>v+11&&v>19&&abs(p.k)<.0015&&nearest>34);
 if((abs(b.h)>1.62||v<.6&&cap>4)&&time>4)b.stuck+=.04;else b.stuck=0;
 if(b.stuck>3)respawn(b)
}
const raceModes=['single','practice','cup','pass','endurance','drag'];
const lengths=[402.336,804.672,1000],endurLaps=[3,5];
function eventKey(mode,id,variant){
 const key=mapSpecs.get(id)?.key??id;
 return mode=='drag'?'strip-'+variant:mode=='endurance'?'end-'+key+'-'+variant:key
}
let testingStrip;
function eventRoad(id,mode,variant){
 const t=roads[id];
 if(mode=='pass')return sectorRoad(t,variant);
 if(mode=='endurance'){
  let laps=endurLaps[variant]||3;
  return {...t,laps,finish:t.len*laps,cops:0,stint:true}
 }
 if(t.mod?.timing==='flying')return {...t,laps:t.laps+1,finish:t.finish+t.lapLen,flying:true};
 if(mode!='drag')return t;
 let len=lengths[variant]||lengths[0];
 if(!testingStrip)testingStrip=buildRoad(routes[0],0,true);
 let root=testingStrip;
 return {...root,strip:true,lapLen:len,finish:len,name:'海岬直道',laps:1,turns:[],nCP:1,interval:len,checkpoint:n=>n*len,
  line:Array.from({length:21},(_,i)=>root.sample(i*len/20))}
}
function togglePit(){
 let r=race;
 if(r?.mode!='endurance'||r.me.lap+1>=r.road.laps||r.me.pitting)return;
 r.pitCall=!r.pitCall;
 warn(r.me,r.pitCall?'已预约进站':'已取消进站',2)
}
function startService(r,b){
 // The service bay is off the racing line. Rejoin with a short grace period.
 resetHandling(b);b.pitting=10;b.stops=(b.stops||0)+1;b.v=b.u=b.yaw=b.prevH=b.h=b.steer=0;
 b.prevX=b.x=r.road.sample(b.s).w-.36;b.inp=emptyInput();
 if(b===r.me)r.pitCall=false
}
function pitClock(r,b){
 b.pitting=max(0,b.pitting-DT);b.prevS=b.s;b.gas=b.brake=b.spray=0;
 if(b.pitting>0)return;
 settleBody(b);b.fuel=b.tank;for(let w of b.wheels){w.wear=min(w.wear,b.startWear.tyre||0);w.heat=32}
 b.soc=1;b.nitro=b.q.nos?.duration||0;b.bTemp=72;b.temp=b.q.ev?42:82;b.et=b.bt=35;b.clTemp=48;
 for(let name of ['brk','tyre'])b.damage[name]=min(b.damage[name]||0,b.startWear[name]||0);
 b.n=1;b.mode=b.q.mt?'MT':'D';b.stall=false;b.stallT=0;b.gearT=0;b.target=undefined;b.grace=2.4;
 if(b===r.me)warn(b,'整备完毕 · 注意汇入',2)
}
function timingSlip(r,b){
 let d=r.drag;
 if(b===r.me){
  if(!d.reaction&&b.v>.08)d.reaction=r.time;
  if(!d.sixty&&b.s>=18.288)d.sixty=r.time;
  if(!d.hundred&&b.v>=100/3.6)d.hundred=r.time;
  d.vmax=max(d.vmax,b.v);
  if(b.x>-.99&&b.s<r.road.finish){r.over='lane';b.clean=false}
 }
 if(b.s>=r.road.finish&&!b.trap)b.trap=b.v*3.6
}
function roadBlock(road,s0){
 // Keep two lanes for through traffic and an escape lane. Pick a gentle
 // approach wide enough for the complete taper on either side.
 let best=Infinity,at,span;
 for(let step=0;step<=road.len*.36;step+=20)for(let dir of [1,-1]){
  let s=s0+step*dir;if(step>best)return {s:at,span};if(s<235||s>road.finish-235)continue;
  let p=road.sample(s);
  if(p.w<5.6||p.f||p.apron||abs(p.k)>.005)continue;
  let clear=true;
  for(let i=-125;i<=125;i+=25){
   let a=road.sample(s+i);if(abs(a.w-p.w)>.01||a.f||a.apron||abs(a.k)>.008){clear=false;break}
  }
  if(!clear)continue;
  let cost=step+max(0,7.3-p.w)*188+abs(p.k)*30100;
  if(cost<best){best=cost;at=s;span=p.w}
 }
 return {s:at,span}
}
function barrierLine(z,ds){
 return -z.side*z.size*.5*ease((136-abs(ds))/88)
}
function raceCreate(c,id,mode,diff,mobile=false,aid=assists,run=0,flow=mode=='pass'?opts.hillTraffic:mode=='practice'?opts.practiceTraffic:1){
 let hill=mode=='pass',drag=mode=='drag';if(drag)id=0;
 let road=eventRoad(id,mode,run),practice=hill||mode=='practice'||mode=='school',bots=practice?0:drag?1:mobile?4:5+floor(diff/2),start=drag?0:-6-floor(bots/2)*12;
 let me=driver(c,{...aid},practice?road.start:start,practice?0:drag?-3.55:bots%2||twoWay(road.id)?2.55:-2.55);
 if(hill||mode=='practice')me.x=me.prevX=resetLine(road,me);
 me.a.steering=mode=='school'?0:aid.steering??opts.steering;
 me.kind='me';me.name='你';let field=[me],all=[me];
 const rating=bots?peak(me.q).kw*1000/me.q.mass:0;
 function spawn(kind,j,s,x,frame,eng,paint){
  let C=kind=='ai'?gridCar(diff,j,rating,road,mode):makeCar(frame,eng,parts[eng].cap>245?'g5':'g0');C.paint=paint;let b=driver(C,{...assists,steer:false},s,x);
  b.kind=kind;b.seq=j;b.lane=x;b.name=rivals[j]||kind;b.limit=0;b.think=0;all.push(b);return b
 }
 for(let j=0;j<bots;j++){
  let b=spawn('ai',j,drag?0:-6-floor(j/2)*12,drag?3.55:j%2?2.55:-2.55,j%3,['e1','e0','e0','e1','e2','e3','e0'][j],paints[j+1]);field.push(b)
 }
 let police=[],traffic=[];
 if(!practice){
  for(let j=0;j<road.cops+(road.cops&&diff>1?1:0);j++){
   let b=spawn('cop',j,j==0?start-24:road.finish*(j==1?.42:.67),j%2?-2:2,1,'e4','#e9f2f7');b.wait=j>0;police.push(b)
  }
 }
 const blocks=[];
 if(police.length){
  let count=1+diff;
  for(let j=0;j<count;j++){
   let {s,span}=roadBlock(road,road.finish*(j+1)/(count+1));
   if(!span)continue;
   let side=(id+j)%2?1:-1,size=min(2*span-8.45,span*(.54+.105*diff));
   blocks.push({s,side,edge:span-size,span,size,broken:false});
  }
 }
 let r={origin:id,mobile,flow,sectors:[],splitIndex:0,flying:!!road.flying,id,road,mode,variant:run,diff,practice,blocks,me,field,all,traffic,drivers:all.slice(),police,time:0,heat:0,busted:0,pass:0,countdown:mode=='school'?0:3.45,over:'',pos:field.length,delta:null,penalty:0};
 if(road.point){
  let last=1;for(let b of field){
   let limit=road.width-1.15;b.x=b.prevX=sat(b.x,-limit,limit);
   if(!practice&&limit<1.85)b.prevS=b.s=-7*last++
  }
 }
 if(drag){r.drag={vmax:0};me.lane=-3.55}
 r.open=!!(openRoad(id)&&flow&&mode!='school');r.passes=0;
 if(r.open)fillTraffic(r,spawn);
 atmosphere(me,(road.altitude||0)+(road.sample(me.s).y||0));
 if(hill)startTrial(r);
 return r
}
function bot(b,r){
 const {road,diff:d,me,time}=r,pol=b.kind=='cop',j=b.seq,v=abs(b.v),gap=me.s-b.s;
 if(!b.alive||b.finished)return;
 if(!pol)return rivalPilot(b,r);
 if(b.wait){
  if(gap< -175||r.all.some(o=>o!==b&&!o.wait&&!o.removed&&abs(roadGap(b.s,o.s,road.point?0:road.len))<26)){b.inp.brake=1;return}
  b.v=18;b.n=2;b.grace=1.45
 }
 b.wait=false;
 let look=sat(v*.47+6,7,32),ahead=road.sample(b.s+look,b.branch),cur=road.sample(b.s,b.branch);
 let w=cur.w,lane,limit=32+d*5,skill=.84+d*.052;
 {
  if(gap>0&&gap<18&&me.v<1.15&&r.time>2){limit=sat((gap-5.5)*.86,0,8)}
  if(abs(gap)<15&&!b.engage)b.engage=time;
  if(b.engage&&time-b.engage>3+d*.4){b.release=time+10-d*1.6;b.engage=0}
  lane=me.x+(gap>8?sin(b.s*.03)*1.2:gap< -5?(j%2?1.6:-1.6):sign(b.x-me.x)*1.48);
  if(gap< -5&&abs(gap)<50)limit=max(5,me.v*(.84-d*.06));
  if(j&&gap< -13&&gap> -102&&sin(time*(.39+d*.1)+j)>.56-d*.18-r.heat*.045){limit=0;lane=me.x}
  if(time<b.release){limit=abs(gap)<10?max(4,me.v-9):14;lane=(j%2?1:-1)*w*.64;b.engage=0}
 }
 for(let i=0;i<7;i++){
  let ds=i*max(6,v*.48),p=road.sample(b.s+ds,b.branch),k=abs(p.k);
  let fall=hillProfiles[road.id]||road.mod?min(0,p.y-cur.y):0;
  limit=min(limit,sqrt(road.mu*8.5*skill*roadSkin[p.skin][2]/max(k,.0001)+max(0,ds*9.2*road.mu+19.62*fall)))
 }
 if(r.open&&!b.branch){
  let low=-w,high=w;
  for(let o of r.traffic){
   let gap=roadGap(b.s,o.s,road.point?0:road.len),closing=v-o.v*o.dir;
   if(gap< -6||gap>max(19,closing*2.48))continue;
   if(o.x<0)low=max(low,min(.15,o.x+2.96));else high=min(high,max(-.15,o.x-2.96));
   if(abs(b.x-o.x)<2.38&&gap>3&&gap<max(9,closing*.94))limit=min(limit,max(9,v*.78))
  }
  lane=low<high?sat(lane,low,high):0
 }
 for(let block of r.blocks){
  let ds=block.s-b.s;
  if(block.broken||ds< -7||ds>max(38,v*2.1))continue;
  lane=-block.side*w*.34;
  if(block.side*b.x>block.edge-1.2)limit=min(limit,max(11,ds*.48))
 }
 lane=sat(lane,-w+1.85,w-1.85);
 if(cur.apron){
  let f=cur.apron,approach=(road.point?b.s:wrap(b.s,road.len))<f.start;
  let take=me.branch==f.id||me.x*f.side>w;
  if(approach&&take||!approach&&b.join){
   lane=f.side*max(0,(w+verge+f.extra*.5)*(cur.L+cur.R)/f.extra);
   if(approach)lane=f.side*(w+verge+f.extra*.5)*(ahead.f?1:(ahead.L+ahead.R)/f.extra)
  }
 }else if(b.branch)lane*=.55;
 let dir=ang(ahead.h-cur.h),err=ang(dir*.52+atan2(lane-b.x,look)-b.h),maxTurn=min(.56,.56/(1+v*v*.0052));
 b.inp.steer=sat((2*b.q.f.wb*sin(err)/look+cur.k*b.q.f.wb*.09-b.yaw*.045)/maxTurn,-1,1);
 b.inp.brake=sat((v-limit)*.28);b.inp.gas=limit<.2?0:sat((limit+.5-v)*.33);
 if(limit<.2)b.inp.brake=1;
 if((abs(b.h)>1.59||v<1&&limit>4)&&time>4)b.stuck+=.04;else b.stuck=0;
 if(b.stuck>3)respawn(b)
}
function bump(a,b,ds,t=0){
 let dx=b.x-a.x;if(abs(ds)>5.1||abs(dx)>4.9||a.grace>0||b.grace>0)return;
 // Separating axis test on two oriented chassis rectangles.
 let dep=10,X=0,Z=0;
 for(let angle of [a.h,b.h]){
  let co=cos(angle),si=sin(angle),rel=abs(ang(a.h-b.h)),c=abs(cos(rel)),s=abs(sin(rel));
  for(let j=0;j<2;j++){
   let x=j?si:co,z=j?co:-si,r=(j?2.16:.94)*(1+c)+(j?.94:2.16)*s,
    dot=x*dx+z*ds,d=r-abs(dot);
   if(d<=0)return;
   if(d<dep){dep=d;X=x*(sign(dot)||1);Z=z*(sign(dot)||1)}
  }
 }
 let f=a.runningMass/(a.runningMass+b.runningMass),av=cos(a.h)*a.v-sin(a.h)*a.u,bv=cos(b.h)*b.v-sin(b.h)*b.u,
 speed=(av-bv)*Z+(a.u*cos(a.h)+a.v*sin(a.h)-b.u*cos(b.h)-b.v*sin(b.h))*X;
 // A sustained contact is a single impact, even if both controllers
 // keep pushing for several physics ticks. Resolve the impulse every tick.
 let previous=0;
 if(speed>1.3&&t>0){
  let impacts=a.impacts??=new WeakMap(),last=impacts.get(b);
  if(last&&t-last.at<.18)previous=last.peak;
  impacts.set(b,{at:t,peak:max(speed,previous)})
 }
 function adjust(o,k){
  if(!o.alive)return;
  o.x+=k*X*(dep+.005);o.s+=k*Z*(dep+.005);
  let impulse=k*max(0,speed)*1.18;
  o.u+=impulse*(X*cos(o.h)-Z*sin(o.h));o.v+=impulse*(Z*cos(o.h)+X*sin(o.h));
  if(speed>max(1.3,previous)){
   let factor=.74*sat(2*abs(k),.72,1.28);
   let lateral=-sign(k)*(X*cos(o.h)-Z*sin(o.h)),front=-sign(k)*(X*sin(o.h)+Z*cos(o.h));
   let side=abs(lateral)>abs(front);
   hit(o,speed*factor,side,a.kind=='cop'||b.kind=='cop',previous*factor,side?(lateral<0?2:3):(front>0?0:1))
  }
 }
 adjust(a,f-1);adjust(b,f);
 if(a.kind=='me'||b.kind=='me'){
  let other=a.kind=='me'?b:a;
  if(other.dir){other.touched=true;(a.kind=='me'?a:b).clean=false}
 }
}
function tick(r){
 if(r.over)return;
 r.countdown-=DT;
 if(r.countdown>0){
  if(r.drag&&r.countdown<1.48&&r.me.inp.gas&&!r.me.inp.brake&&!r.me.inp.clutch&&!r.drag.early){
   r.drag.early=true;r.penalty+=.5;warn(r.me,'抢跑 · +0.5 s',1.6)
  }
  return
 }
 const {road,me,all,field,police}=r;
 r.time+=DT;r.tick=(r.tick||0)+1;climateStep(r);
 for(let b of r.drivers){
  if(!b.alive){
   if(!b.outAt)b.outAt=r.time;
   if(b!==me&&r.time-b.outAt>6&&(abs(roadGap(me.s,b.s,road.point?0:road.len))>175||r.time-b.outAt>14))b.removed=true;
   continue
  }
  if(b.finished)continue;
  if(b.pitting){pitClock(r,b);continue}
  if(b!==me&&r.tick%4==1)bot(b,r);
  if(b.wait)continue;
  step(b,road);
  if(r.drag)timingSlip(r,b);
  for(let block of r.blocks){
   if(block.broken||abs(b.s-block.s)>2.56||b.x*block.side<block.edge-1.02)continue;
   block.broken=true;hit(b,abs(b.v)*.46,0,true);b.v*=.46;b.u-=block.side*1.4;
   warn(b,'撞上路障 · 请从空隙通过',2)
  }
  if(road.point&&b.s<3-road.extensions.before){b.prevS=b.s=3-road.extensions.before;b.v=0;b.u=0;warn(b,L('道路起点','Start of road'))}
  else if(b.s< -road.len*.4){b.s=-road.len*.4;respawn(b,road)}
 }
 if(r.open)moveTraffic(r);
 for(let i=0;i<all.length;i++)for(let j=0;j<min(i,r.drivers.length);j++){
  let a=all[i],b=all[j];if(a.finished||b.finished||b.removed||a.removed||a.wait||b.wait||a.pitting||b.pitting)continue;
  let ds=b.s-a.s;if(!road.point)ds-=round(ds/road.len)*road.len;
  if(abs(ds)<6.6&&abs(a.heave-b.heave)<1.42&&a.branch==b.branch)bump(a,b,a.branch?ds*road.sample(a.s,a.branch).m:ds,r.time)
 }
 if(r.open||me.a.brake)trafficPasses(r);
 if(r.trial)recordTrial(r);
 if(typeof recordSlide=="function")recordSlide(r);
 for(let b of field){
  if(b.finished||!b.alive)continue;
  if(b===me&&road.mod)timeSector(r,b);
  if(b.s>=road.checkpoint(b.cp)){
   b.record[b.cp]=r.time;if(b.cp%road.nCP==0){
    if(r.flying&&b.lap===0)b.launchAt=r.time;
    else b.fast=min(b.fast,r.time-b.lastLap);
    b.lastLap=r.time;b.lap++;if(b===me)r.splitIndex=0;
    if(road.stint&&b.lap<road.laps){
     let now=b===me?r.pitCall:b.soc<.42||(!b.q.ev&&b.fuel<b.tank*.39)||(b.damage.tyre||0)>39||(b.damage.brk||0)>43||b.lap===floor(road.laps/2)&&b.nitro<1&&b.q.nos&&r.diff<2;
     if(now)startService(r,b)
    }
    if(b.lap>=road.laps&&r.mode!='school'&&r.over!='lane'){b.done=r.flying?eventTime(r,b):r.time;b.finished=true}
   }
   b.cp++
  }
  if(b!==me){
   if(b.s-me.s>4.1)me.passes.add(b);
   if(me.s-b.s>4.1&&me.passes.has(b)){me.passes.delete(b);if(!b.passed){b.passed=true;me.overtakes++}}
  }
 }
 r.pos=1+field.filter(b=>b!==me&&b.alive&&(b.done<me.done||!b.finished&&b.s>me.s)).length;
 if(me.cp>1){let others=field.slice(1).map(b=>b.record[me.cp-1]).filter(Boolean);if(others.length)r.delta=me.record[me.cp-1]-min(...others)}
 if(police.length&&r.time>2){
  let nearCop=police.some(b=>b.alive&&b.branch==me.branch&&abs(b.s-me.s)<10&&abs(b.x-me.x)<6);
  r.heat=sat(r.heat+DT*(.048+r.diff*.011+(nearCop?.16:0)),0,5);
  r.busted=sat(r.busted+DT*(nearCop&&abs(me.v)<1.15?1:-2),0,5);
  if(r.busted>4.6-r.diff*.43)r.over='busted'
 }
 if(me.finished&&r.over!='lane'){
  if(road.mod?.next!=null&&me.alive&&!r.over)return continueRoute(r);
  me.done+=r.penalty;
  r.pos=1+field.slice(1).filter(o=>o.finished?o.done<me.done:o.alive&&o.v>.5&&(road.finish-o.s)/o.v<r.penalty).length;
  r.over='finish'
 }if(!me.alive)r.over='dnf'
}
