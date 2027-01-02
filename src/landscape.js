// Sites are placed once in chainage order. A disk is reserved before any
// vegetation, residential infill or secondary structure is allowed to spawn.
// Site program = model, nominal spacing, side, setback, radius (metres).
const siteLists={
 pit:[['tower',540,1,25,14],['sheds',239,-1,26,17]],
 stand:[['stand',164,0,25,20],['watch',313,0,12,6]],
 lawn:[['watch',385,0,13,6],['flags',239,0,15,10]],
 hangar:[['sheds',141,0,26,17],['flags',276,0,17,10]],
 metro:[['station',352,1,36,27],['tower',542,-1,27,14]],
 expo:[['arena',924,0,47,36],['station',512,0,36,27]],
 glass:[['spire',333,0,31,19],['tower',441,0,40,14]],
 park:[['wheel',1735,-1,39,24],['pavilion',521,1,25,9]],
 homes:[['station',763,1,36,27],['flags',346,0,18,10]],
 arena:[['arena',1776,0,46,36],['flags',233,0,17,10]],
 beacon:[['light',1430,-1,41,13],['sail',389,-1,56,9]],
 marina:[['pier',383,-1,28,20],['sail',154,-1,51,9]],
 beach:[['shore',146,-1,24,17],['sail',375,-1,57,9]],
 village:[['store',282,0,22,13],['pavilion',712,0,21,9]],
 lodge:[['chalet',136,0,22,13],['lift',799,0,37,24]],
 snow:[['fence',103,0,21,15],['chalet',648,0,25,13]],
 lift:[['lift',171,0,36,24],['chalet',478,0,20,13]],
 stilt:[['house',113,0,20,13],['pavilion',798,0,23,9]],
 woods:[['watch',713,0,23,9]],
 bamboo:[['bamboo',63,0,18,9],['pavilion',637,0,21,9]],
 pavilion:[['pavilion',466,0,22,9],['tea',329,0,28,17]],
 tea:[['tea',102,0,28,17],['house',491,0,20,13]],
 radar:[['dome',891,0,35,17],['mast',423,0,23,9]],
 wind:[['wind',197,0,49,24],['mast',779,0,27,9]],
 pump:[['jack',184,0,25,14],['tank',589,0,32,19]],
 stop:[['store',219,0,20,13],['canopy',525,0,29,18]],
 oasis:[['canopy',769,0,29,18],['mast',689,0,22,9]],
 solar:[['solar',82,0,29,19],['wind',562,0,61,24]],
 mesa:[['mesa',131,0,41,22],['mesa',228,0,66,24]],
 dock:[['crane',218,1,29,19],['ship',442,-1,50,37]],
 yard:[['crane',338,0,35,19],['mast',484,0,53,9]],
 depot:[['sheds',139,0,26,17],['tower',708,0,33,14]],
 tank:[['tank',137,0,31,19],['stack',612,0,51,15]],
 bench:[['bench',117,0,43,31],['dump',438,0,21,11]],
 belt:[['belt',191,0,38,24],['dump',349,0,20,11]],
 cascade:[['falls',512,1,33,19],['bamboo',173,-1,18,9]],
 basalt:[['basalt',89,0,25,14],['mesa',352,0,54,22]],
 lava:[['basalt',129,0,28,14],['vent',179,0,32,17]],
 steam:[['cooler',312,0,34,17],['stack',482,0,51,15],['pipe',102,0,25,16]]
};
function reserveSites(road,clear,ground){
 let id=terrainId(road.id),blocks=gazetteer[road.id][4],lots=new Map(),grid=new Map();
 const key=(x,z)=>x*100003+z;
 function free(x,z,r){
  let i=floor(x/64),j=floor(z/64),n=ceil((40+r)/64);
  for(let a=i-n;a<=i+n;a++)for(let b=j-n;b<=j+n;b++){
   let v=grid.get(key(a,b));if(v)for(let t of v)if((x-t.x)**2+(z-t.z)**2<(r+t.r+1)**2)return false
  }return true
 }
 function reserve(t){
  let bucket=key(floor(t.x/64),floor(t.z/64));
  if(!grid.has(bucket))grid.set(bucket,[]);
  grid.get(bucket).push(t);
  if(!lots.has(t.i))lots.set(t.i,[]);
  lots.get(t.i).push(t)
 }
 // Hand-authored landmarks take precedence over the procedural skyline.
 for(let node of road.mod?.landmarks||[]){
  const {at,offset,side,r,boxes}=node,i=round(at/road.seg)%road.pts.length,p=road.pt(i);
  let off=(p.w+(p.margin??verge)+offset)*side,x=p.x+off*cos(p.h),z=p.z-off*sin(p.h);
  if(p.zone==='T'||!clear(x,z,r)||!free(x,z,r))continue;
  reserve({x,y:ground(x,z),z,h:p.h,r,side,i,boxes,model:'custom',seed:i,id})
 }
 for(let b=0;b<blocks.length;b++){
  let [s0,,,kind]=blocks[b],end=blocks[b+1]?.[0]||road.lapLen;
  let rng=randGen(id*81713+319321+b*7350941),first=s0||27;
  for(let [model,space,lateral,offset,r] of siteLists[kind]){
   let n=0;
   for(let base=first+min(127,space*.59)*(.34+rng());base<end-4;base+=space*(.6+rng()*.85)){
    let preferred=lateral||(rng()>.5?1:-1);
    let steps=ceil(min(575,space*.88)/road.seg);
    for(let k=0;k<steps;k+=3){
     let i=round(base/road.seg)+k,p=road.pt(i),s=p.s;
     if(s>=end||s<first)break;
     if(p.zone=='T'||road.pt(i+7).zone=='T'||road.pt(i-7).zone=='T')continue;
     if((!id||road.mod?.venue?.pitSide)&&(s<230||s>road.lapLen-152))continue;
     let side=(!lateral&&k%2)?-preferred:preferred;if(id==2&&!lateral)side=1;
     if(p.f&&p.f.side==side||p.apron&&p.apron.side==side)continue;
     let dist=p.w+(p.margin??verge)+offset*(.96+rng()*.32),off=side*dist;
     if(abs(p.k)*dist>.66&&sign(p.k)==side)continue;
     let x=p.x+off*cos(p.h),z=p.z-off*sin(p.h);
     if(!clear(x,z,r)||!free(x,z,r))continue;
     let y=ground(x,z);if(id==2&&side<0&&y>-4.7)continue;
     if(model=='ship'&&p.zone!='B')continue;
     let h=p.h,seed=round(rng()*1e8);
     let foot=ground(x-15*side*cos(h),z+15*side*sin(h));
     let t={x,y,z,h,r,i,side,model,kind,seed,id,n:n++,toe:min(.24,foot-y)};
      reserve(t)
     break
    }
   }
  }
 }
 return {lots,free}
}
// Local +x faces away from the road. Do not inherit crossfall on foundations.
function buildSite(g,t){
 const {x,y,z,h,side:S,model,kind,id,n,seed}=t,rng=randGen(seed),ch=cos(h),sh=sin(h);
 const V=(a,b,c)=>[x+a*ch*S+c*sh,y+b,z-a*sh*S+c*ch],
  box=(a,b,c,w,H,l,color,m=0,angle=0)=>g.box(...V(a,b,c),w,H,l,color,m,h+S*angle),
  rod=(a,b,r,color,m=3,n=6,R=r)=>g.tube(V(...a),V(...b),r,color,m,n,R),
  quad=(a,b,c,d,col,m=0)=>g.quad(V(...a),V(...b),V(...c),V(...d),col,m),
  tri=(a,b,c,col,m=0)=>g.tri(V(...a),V(...b),V(...c),col,m),
  cyl=(a,b,c,high,r,R,col,m=19,sides=12)=>rod([a,b,c],[a,b+high,c],r,col,m,sides,R),
  slab=(w,l,top=1.22,base=-10,color=0x8b8980)=>box(0,(top+base)/2,0,w,top-base,l,color,19),
  pick=arr=>arr[floor(rng()*arr.length)],metal=0x62717a,cream=0xe2dfd2,wood=0x754432,teal=0x234859,red=0xc3422b,orange=0xf69024,rail=0xb6c1bf,steel=0x3f4954,
  sides=[-1,1],color=pick([0xe06933,0x35768a,0xb63926,0xc2a15c,0x506a9a,0x30675a]),lite=pick([0x9bdfff,0xfee9b2,0xfdecd4]);
 if(model==='custom'){for(let args of t.boxes)box(...args);return}
 function pitched(a,b,c,w,depth,rise,roof,wall){
  for(let d of sides){
   quad([a,b+rise,c-depth],[a,b+rise,c+depth],[a+w*d,b,c+depth],[a+w*d,b,c-depth],roof,22);
   tri([a-w+.37,b,c+d*(depth-.53)],[a+w-.37,b,c+d*(depth-.53)],[a,b+rise,c+d*(depth-.53)],wall)
  }
 }
 function awning(a,b,c,w,l,col){
  box(a,b,c,w,.5,l,col,3);
  box(a-w*.5,b-.16,c,.095,.12,l,lite,4)
 }
 function banner(a,b,c){
  cyl(a,b,c,8.3,.084,.052,rail,3,5);
  quad([a,b+8.26,c],[a-.4,b+8.39,c+1.38],[a-.4,b+6.97,c+1.38],[a,b+6.78,c],color);
  quad([a-.4,b+8.39,c+1.38],[a-.22,b+8.15,c+2.76],[a-.22,b+6.68,c+2.76],[a-.4,b+6.97,c+1.38],cream)
 }
 switch(model){
 case 'light':{
  let H=22+rng()*7;for(let k=0;k<10;k++){
   let a=rng()*TAU,d=4+rng()*4;
   cyl(d*cos(a),-3,d*sin(a),5+rng()*3,4,1+rng()*1.9,0x666561,23,7)
  }
  cyl(0,-2,0,7,6.3,4.97,0x776e61);
  for(let k=0;k<5;k++)cyl(0,4+k*H/5,0,H/5+.044,3.65-k*.28,3.37-k*.28,k%2?red:cream,0,16);
  cyl(0,H+4,0,.77,2.42,3.43,steel,3,16);
  for(let k=0;k<10;k++){let a=k*TAU/10;cyl(cos(a)*3,H+4.6,sin(a)*3,1.26,.075,.066,steel,3,4)}
  cyl(0,H+4.7,0,2.92,1.83,1.83,0xfff5aa,4,12);
  for(let k=0;k<6;k++){let a=k*PI/3;cyl(cos(a)*1.84,H+4.7,sin(a)*1.84,3,.132,.132,steel,3,4)}
  cyl(0,H+7.6,0,2.31,2.51,.33,red);cyl(0,H+9.86,0,1.51,.083,.062,steel);break
 }
 case 'sail':case 'pier':{
  if(model=='pier'){
   box(0,1.24,0,26,.62,3.7,wood,22);
   for(let k=-12;k<=12;k+=4)for(let s of sides)cyl(k,-3,1.5*s,5.2,.26,.22,0x533c32,0,6);
   for(let s of sides)box(s*7,1.53,0,3.32,.336,22,0x8a6855,22)
  }
  let count=model=='pier'?4:1;
  for(let i=0;i<count;i++){
   let a=count==1?0:i<2?-3.54:3.54,b=count==1?0:i%2?-7:7,mast=8+rng()*6;
   box(a,.39,b,2.46,1.55,7.13,cream);
   for(let k of sides)quad([a+k*1.23,-.25,b+3.5],[a+k*1.23,1.17,b+3.5],[a,1.35,b+5.39],[a,0,b+4.33],cream);
   box(a,.62,b,2.52,.25,7.07,color);
   box(a,1.44,b-.82,1.93,.88,3.63,teal,2);box(a,1.9,b-.82,2.15,.14,3.82,cream);
   cyl(a,1,b,mast,.105,.056,rail,3,5);
   if(count==1||i==2)for(let k of sides)
    tri([a,mast+.92,b],[a+.64,2.44,b+3.92*k],[a,2.09,b+.21*k],k==1?0xffeed9:color)
  }break
 }
 case 'shore':{
  for(let j=0;j<4;j++)cyl(-2,-2.3+j*.94,0,2.83,14-j*.56,13.54-j*.57,0xe3cf92,12,14);
  for(let j=-9;j<=9;j+=4.5){
   let a=rng()*8-4;
   cyl(a,3.3,j,2.54,.065,.065,wood,0,4);
   for(let k=0;k<10;k++){
    let u=i=>[a+cos(i*PI*.2)*1.92,5.49,j+sin(i*PI*.2)*1.92];
    tri(u(k),u(k+1),[a,6.48,j],k%2?color:cream)
   }
   box(a-1.69,3.52,j,2,.47,.95,cream)
  }break
 }
 case 'ship':{
  box(0,-1,0,13.9,7.5,55,0x192737);box(0,1.88,0,14.06,1.07,55.1,0x9b251e);
  for(let s of sides)quad([s*6.95,-2,27.45],[s*6.95,2.76,27.45],[0,3.55,36],[0,-2,33.47],0x182733);
  box(0,6.22,-21,11,7.31,10.22,cream);box(0,10,-21,14.1,1.84,8.15,teal,2);
  box(0,11,-21,14.33,.39,8.84,cream);cyl(0,11,-21,6.11,.14,.14,rail);
  cyl(0,17,-21,.33,.33,.33,0xf34929,4);box(2.74,12.01,-24,2.65,3.97,1.72,red);
  for(let a=-4;a<=4;a+=4)for(let b=-10;b<=21;b+=10)for(let k=0;k<2+(rng()>.55);k++)
   box(a,4.06+k*2.66,b,3.91,2.61,9.93,pick([0xaa5338,0xd29324,0x245972,0x898f8b]),22);
  break
 }
 case 'crane':{
  let top=26+7*rng(),paint=pick([orange,0xc84633,0x3198b0]);
  slab(18,13,1,-18);
  for(let z of [-3.5,3.5]){
   for(let a of sides){
    box(a*6,top/2,z,1.72,top,1.64,paint);
    rod([a*6,4,z],[0,top-3,z],.46,paint);
    rod([a*4,top+7,z],[a*17,top,z],.117,rail);
    box(a*4,top+3.5,z,1.02,7,1.12,paint)
   }
   box(0,top,z,35.4,1.79,1.38,paint);box(0,top+.74,z,35,.14,1.46,lite,4)
  }
  box(3,top-2,0,3.68,3.71,8.63,metal,22);
  for(let a of [-1.8,1.8])for(let z of [-3.5,3.5])rod([-10+a,top,z],[-10+a,top-10,z],.072,steel);
  box(-10,top-11.33,0,4.14,2.78,9.11,color,22);box(4,top+7.12,0,1.24,.64,7.22,0xe35a40,4);break
 }
 case 'station':case 'sheds':{
  let station=model=='station',w=station?10:7,d=station?22:13,H=station?12:8;
  slab(w*2+2,d*2+1,H,-14,station?0x485262:0xb3aea3);
  for(let i=-d+3;i<d;i+=5.8){
   box(-w-1.08,H*.58,i,.23,H*.73,4.56,station?teal:0x697c87,station?2:22);
   box(-w-1.15,H-.8,i,.47,.27,3.9,lite,4)
  }
  awning(-w-.45,H-.36,0,4.72,d*2,color);
  if(station){
   box(0,H+3,0,20,6,d*2,0x468297,2);
   for(let k=0;k<10;k++)box(-10.1,H+3,k*4.85-21.82,.32,6.29,.25,cream);
   for(let i=0;i<7;i++){
    let edge=k=>[-13+k*3.7,H+6+3.3*sin(PI*k/7)];
    let [a,b]=edge(i),[A,B]=edge(i+1);
    quad([a,b,-d-1],[a,b,d+1],[A,B,d+1],[A,B,-d-1],cream,22)
   }
   box(-10.29,H+5.88,0,.087,.19,d*2,0x76ffe2,4)
  }else pitched(0,H,0,w+1.54,d+1,2.88,id==8?0xf1f4f5:color,cream);
  break
 }
 case 'arena':{
  let q=kind=='expo'?0x45e5ed:0xff8c48;
  cyl(0,-18,0,32,25,29,metal,10,24);
  cyl(0,14,0,7,29,34,0x6f878f,2,28);
  cyl(0,21,0,.8,34.2,34.4,q,4,28);
  cyl(0,21.8,0,3.71,34.4,23.4,cream,3,28);
  for(let i=0;i<27;i++){
   let v=(j,r,y)=>[cos(TAU*j/27)*r,y,sin(TAU*j/27)*r];
   rod(v(i,26.1,2),v(i+.79,34.4,21),.49,cream);
   rod(v(i,26.1,2),v(i-.79,34.4,21),.26,0x808f93);
   if(i%7==0){rod(v(i,29,20),v(i,30,41),.53,metal);let [a,b,c]=v(i,30,41);box(a,b,c,6,3,.84,lite,4)}
  }break
 }
 case 'spire':case 'tower':{
  let tall=model=='spire',H=tall?63+39*rng():14+10*rng();
  if(tall){
   cyl(0,-10,0,H+10,15,8.3,teal,10,12);
   for(let i=0;i<6;i++)cyl(0,H*.2*i,0,.4,14.89-i*1.17,14.91-i*1.17,lite,4);
   cyl(0,H,0,14,8.4,1.01,0x68d9f6,4);cyl(0,H+14,0,7,.17,.074,cream);
   cyl(0,H+21,0,.59,.36,.41,red,4)
  }else{
   slab(9,8,H,-18);box(0,H-3,0,14,5.17,14.1,teal,2);
   for(let a of [-6.8,0,6.8])box(-7.08,H-3,a,.31,5.45,.25,cream);
   box(0,H,0,15,.82,15,color);box(0,H-.58,0,14.82,.19,14.8,lite,4);
   banner(-4,H,3.1);banner(-4,H,-3.1)
  }break
 }
 case 'wheel':{
  let a=-4,H=27,r=19;
  for(let d of sides)rod([a,-7,d*12],[a,H,0],.97,cream);
  for(let i=0;i<30;i++){
   let v=(k,u)=>[u,H+r*sin(k*TAU/30),r*cos(k*TAU/30)];
   for(let off of [-5,-3]){
    rod(v(i,off),v(i+1,off),.24,lite,4,4);if(i%2==0)rod(v(i,off),[off,H,0],.087,cream)
   }
   let [dx,b,c]=v(i,a);
   box(dx,b-1.28,c,2.67,2.53,2.14,teal,2);
   box(dx,b-.37,c,2.73,.48,2.3,i%2?0xff8054:0x84dcee,4)
  }break
 }
 case 'stand':{
  slab(13,31,.3);
  for(let i=0;i<10;i++){
   box(-6.8+i*1.37,.68+i*.76,0,1.51,1.65,31.1,i%3==0?color:metal);
   for(let j=0;j<9;j++)box(-6.65+i*1.37,1.61+i*.76,-14.3+j*3.4+rng(),.49,.5+rng()*.53,.43+rng()*.66,pick([color,cream,wood,rail,teal]))
  }
  for(let z of [-14,-5,5,14]){box(7,5,z,.35,16,.44,metal);rod([7,9,z],[1,12.8,z],.23,steel)}
  awning(0,13,0,17.6,32.5,cream);break
 }
 case 'watch':{
  for(let a of sides)for(let b of sides){
   box(a*2,3,b*2,.29,15.72,.3,metal);rod([a*2,.8,b*2],[-a*2,9,b*2],.102,rail)
  }
  box(0,10,0,5.4,1.13,5.4,cream);box(0,11.91,0,4.89,2.71,4.89,teal,2);
  if(!id)awning(0,13.54,0,6.33,6.33,color);else cyl(0,13.3,0,3.8,4.7,.16,red,22,4);
  break
 }
 case 'flags':for(let i=-6;i<=6;i+=3)banner(0,-2,i);break;
 case 'store':case 'canopy':{
  let fuel=model=='canopy',W=fuel?8:5;
  slab(2*W+3,19,1.69);
  if(fuel)for(let d of sides){
   box(1,4.73,d*5,.53,6.5,.61,cream);
   for(let a of [-4,4]){
    box(a,2.91,d*5,1.32,2.54,1.08,cream);
    box(a,3.27,d*5,1.36,.68,1.09,steel)
   }
  }else{
   box(2,4.08,0,8.94,4.81,17,color,19);
   for(let i=-6;i<=6;i+=3)box(-2.58,3.96,i,.4,3.36,2.81,teal,2)
  }
  let v=fuel?8:6.6;
  awning(0,v,0,W*2+1.5,19.84,cream);awning(0,v+.48,0,W*2+1.77,20.1,color);
  if(fuel){
   box(-7.4,6.8,-11,.4,15,.5,metal);box(-7.4,12.8,-11,3.84,4.5,.88,color);
   for(let k=0;k<3;k++)box(-7.4,12.7+k*.67,-11.46,3.12,.23,.09,lite,4)
  }break
 }
 case 'chalet':case 'house':{
  let win=0xd7b989,snow=model=='chalet',H=snow?7.9:9.7,main=snow?0x7c5238:0x996135;
  for(let i of [-4,0,4])for(let j of [-6,-2,2,6])box(i,0,j,.38,11,.35,wood);
  box(0,H-2,0,8.8,4.22,12.53,main,22);box(-1,H-4.27,0,12,.41,14,wood);
  if(snow){slab(9,12.7,H-4.19);box(1.75,H+2,1,1.5,6.31,1.37,0x846052,19)}
  pitched(0,H,0,6,7.13,snow?5.85:3.02,snow?0xeaf2fb:0x564539,cream);
  for(let j of [-4.66,-1.55,1.55,4.66]){
   box(-4.56,H-2,j,.21,2.2,1.79,cream);box(-4.69,H-2,j,.1,1.94,1.59,rng()>.35?win:teal,2);
   box(-6.86,H-3.59,j,.19,1.44,.17,wood)
  }
  for(let b of [-3.06,-3.53])box(-6.86,H+b,0,.18,.14,14,main);break
 }
 case 'pavilion':{
  let tall=kind=='pavilion'&&n%2==0;
  cyl(0,-7,0,9,8,6.53,0xb2aca0,19,8);
  for(let level=0;level<(tall?3:1);level++){
   let R=6.86-level*1.16,H=6.38+level*3.39,L=TAU/8;
   if(level)cyl(0,H-3.32,0,3.39,R*.61,R*.61,cream,19,8);
   for(let i=0;i<8;i++){
    let v=(a,b,c)=>[sin(a*L)*b,c,cos(a*L)*b];
    rod(v(i,R*.62,H-4.47),v(i,R*.62,H),.21,0xa2301d,0,6);
    rod(v(i,R*.65,H-.46),v(i+1,R*.65,H-.46),.14,red);
    for(let k=0;k<2;k++){
     let a=i+k*.5,b=a+.5;
     let tip=q=>v(q,R,H+(q%1?-.13:.57));
     quad(tip(a),tip(b),v(b,R*.6,H+.44),v(a,R*.6,H+.44),0x263f3e,22);
     tri(v(b,R*.6,H+.44),v(a,R*.6,H+.44),[0,H+3.24,0],0x384f4d,22);
     rod(tip(a),tip(b),.089,0xe9b762,3,4)
    }
   }
   cyl(0,H+2.41,0,1.84,.222,.05,0xdaa253,3,7)
  }break
 }
 case 'fence':{
  for(let i=-12;i<=12;i+=4){
   rod([0,-5,i],[0,4.38,i],.145,0xb55431);rod([0,4,i],[1.5,-2,i],.095,rail);
  }
  for(let i=0;i<6;i++)box(0,.34+i*.7,0,.14,.43,24.33,i==5?red:0xb4c5cc);break
 }
 case 'lift':{
  let height=17+rng()*4;
  for(let i of sides){
   let k=height+4.62*i;
   cyl(i*12,-9,0,k+9,.79,.39,metal,3,7);
   box(i*12,k,0,1.19,.64,9.17,rail);box(i*12,k+.62,0,1.42,.63,3.53,red);
   for(let d of sides)rod([i*12,k-3,0],[i*12,k,d*4.36],.16,metal)
  }
  for(let d of sides){
   rod([-12,height-4.62,d*4],[12,height+4.62,d*4],.085,steel);
   let a=d*5.3,H=height+a*.385;
   rod([a,H,d*4],[a,H-2.33,d*4],.081,metal);
   box(a,H-3,d*4,2.76,2.43,2.96,red);
   box(a,H-2.89,d*4,2.81,1.15,3.07,teal,2);
   box(a,H-1.76,d*4,3,.19,3.19,cream)
  }break
 }
 case 'bamboo':{
  for(let k=0;k<13;k++){
   let r=rng()*5,a=k*2.4,H=7+9*rng(),X=cos(a)*r,Z=sin(a)*r,leaf=pick([0x38743e,0x678b35,0x528542,0x355e2f]);
   rod([X,-4,Z],[X+.9,H,Z],.143,0x8c9346,0,4,.067);
   for(let j=0;j<9;j++){
    let u=j*6.133+k*1.618,d=.7+rng()*1.8,b=H*(.47+j*.06);
    tri([X+.7,b,Z],[X+.6+cos(u)*d,b+2.32,Z+sin(u)*d],[X+.52+cos(u+.39)*d,b+1.16,Z+sin(u+.39)*d],leaf,21)
   }
  }break
 }
 case 'tea':{
  let alt=1+4*rng();
  for(let k=0;k<7;k++){
   let x=2.91*(k-3),H=k*alt*.37,depth=20+4*sin(k*.3+seed);
   box(x,H*.5-4,0,3,H+8,depth,0x846d46,23);
   for(let i of [-1,1])box(x+.57*i,H+.47,0,1.09,1.23,depth-.54,i<0?0x568430:0x81a843,21)
  }break
 }
 case 'wind':{
  let H=39+12*rng();
  cyl(0,-9,0,H+9,1.76,.74,cream,0,9);box(0,H,0,2.42,2.3,6.43,cream);
  for(let k=0;k<3;k++){
   let a=TAU*k/3+seed*.04,F=(r,w)=>[r*cos(a)-w*sin(a),H+r*sin(a)+w*cos(a),-3.51];
   quad(F(.14,-.5),F(3.78,-1.26),F(20,-.3),F(20,.33),cream);
   tri(F(.14,-.5),F(20,.33),F(4,.77),cream);
   quad(F(20,-.3),F(22.5,-.19),F(22.5,.24),F(20,.33),red)
  }
  box(0,H+1.34,.74,.28,.42,.38,0xff5124,4);break
 }
 case 'dome':{
  cyl(0,-12,0,18,11,10.91,0x989596,19,18);cyl(0,6,0,4,11,11,teal,2,18);cyl(0,10,0,1,11.42,11.42,cream,3,18);
  for(let j=0;j<7;j++){
   const r=k=>cos(PI*k/14)*10.6,b=k=>11+sin(PI*k/14)*10.6;
   cyl(0,b(j),0,b(j+1)-b(j),r(j),max(.09,r(j+1)),0xdce2e1,0,18)
  }
  box(-.14,17,0,1.78,7.95,4.95,0xb3b4b5);
  rod([-5,12.51,-3],[-11.01,23,-7],1.43,0x5b666e);
  rod([-10,21.23,-6.33],[-11.08,23.11,-7],1.78,cream);
  break
 }
 case 'mast':{
  let high=27+rng()*14;
  for(let k=0;k<3;k++){
   let v=(j,a)=>[(3-a*2.7)*cos(TAU*j/3),a*(high+6)-6,(3-a*2.7)*sin(TAU*j/3)];
   rod(v(k,0),v(k,1),.19,cream,0,5);
   for(let j=0;j<8;j++)rod(v(k,j/8),v(k+1,(j+1)/8),.105,j%2?red:rail,0,4)
  }
  cyl(0,high,0,5,.11,.066,rail);cyl(0,high+5,0,.4,.281,.245,0xff3b22,4);
  for(let j of sides){box(0,high-2,j*1.13,.57,3.83,.6,cream);rod([0,high-7,j*.44],[0,high-6,j*2.5],.32,cream,0,9,1.75)}
  break
 }
 case 'jack':{
  slab(10,20,.72);let high=7+2.66*rng();
  for(let d of sides)rod([0,1,d*3],[0,high,0],.55,metal);
  box(0,high,.01,2.19,.81,3.64,steel);
  rod([0,high-1,-6],[0,high+1.76,8],.79,red);
  box(0,high,7.6,2.27,4.21,1.72,orange);box(0,high*.5,7.49,.24,high,.24,rail);
  rod([0,high-1,-6],[0,2.28,-4.2],.24,rail);
  rod([-1,3.45,-5],[1,3.45,-5],2.32,metal,0,9);break
 }
 case 'tank':case 'stack':{
  let stack=model=='stack';slab(stack?17:26,19,1.12);
  for(let k=0;k<(stack?2:3);k++){
   let a=stack?0:(k-1)*7.33,z=k%2?-3:3.7,H=stack?42+rng()*15:13+9*rng(),r=stack?2.34:4.75;
   if(stack){
    for(let i=0;i<8;i++)cyl(a,H*i/8+1,z,H/8,r-i*.14,r-(i+1)*.14,i%2?red:cream,0,10);
    cyl(a,H+1,z,.65,1.26,1.26,0xff5032,4,10)
   }else{
    cyl(a,1,z,H,r,r,0xb7ada2);cyl(a,H+1,z,1.54,r+.18,1.44,rail,3);
    for(let k=0;k<3;k++)cyl(a,2+H*.41*k,z,.62,r+.044,r+.044,k==2?color:metal,3);
    box(a-r,H*.5,z,.21,H,.58,steel)
   }
  }
  break
 }
 case 'cooler':{
  let h=25+rng()*9,profile=[[0,13],[.42,9],[.78,7.4],[1,8.44]];
  cyl(0,-10,0,11,14,13.6,steel,22,18);
  for(let i=1;i<profile.length;i++){
   let [a,b]=profile[i-1],[c,d]=profile[i];
   cyl(0,h*a+1,0,(c-a)*h,b,d,0xb1a197,19,18)
  }
  cyl(0,h+.3,0,.89,8.64,8.66,0x964932,0,18);
  for(let i=0;i<4;i++)box(cos(PI*i*.5)*8.64,h+1.28,sin(PI*i*.5)*8.64,.24,.32,.23,0xff592a,4);
  break
 }
 case 'pipe':{
  for(let z of [-12,0,12]){box(0,-1,z,1.41,11,.74,metal);box(0,4.57,z,5,.64,.92,rail)}
  for(let x of [-1.47,.53]){
   rod([x,5.61,-14],[x,5.61,14],.85,rail,3,9);
   for(let z of [-13,-6,6,13])rod([x,5.61,z],[x,5.61,z+.28],1,orange,0,9)
  }break
 }
 case 'solar':{
  for(let i=-2;i<=2;i++){
   let x=i*5.44,k=(i+2)*.61;
   for(let z of [-8,0,8])box(x,-1,z,.21,9+k*2,.21,metal);
   box(x,k+2.83,0,.27,.3,23.97,rail);
   quad([x-2.36,k+1.91,-12],[x-2.36,k+1.91,12],[x+2.36,k+4.36,12],[x+2.36,k+4.36,-12],0x143360,35)
  }break
 }

 case 'belt':{
  slab(14,40,.88);box(0,8.3,14,12.4,17.6,11.8,color,22);box(0,17.61,14,13.3,1.27,12.1,metal);
  box(0,12.81,14,12.5,2,11.9,0x38546a,2);
  for(let j=0;j<6;j++){
   let h=3+j*2.2,z=j*5-17;
   for(let k of sides){
    box(2.3*k,h*.5,z,.42,h,.43,steel);
    rod([2.3*k,h,z],[-2.3*k,1,z],.22,metal);
    if(j){rod([2.3*k,h+2,z],[2.3*k,h-.2,z-5],.21,orange);rod([2.3*k,h,z],[2.3*k,h-.2,z-5],.18,metal)}
   }
   box(0,h,z,5,.5,.8,steel)
  }
  quad([-2.17,3.2,-17],[2.17,3.2,-17],[2.17,15,10],[-2.17,15,10],steel,22);break
 }
 case 'dump':{
  slab(13,17,2,-10,0x9c7d58);
  for(let a of sides)for(let z of [-4,2.6,5.6]){
   rod([2.16*a,3.66,z],[3.6*a,3.66,z],1.73,0x212327,0,11);
   rod([3.62*a,3.66,z],[3.74*a,3.66,z],.85,orange,3,9)
  }
  box(0,5,0,6.18,1.5,14,orange);
  box(0,7.32,-4.31,5.4,3.49,3,0xf2b527);box(0,8,-4.37,5.48,1.55,3.19,teal,2);
  box(0,9,-4.37,5.91,.5,3.34,orange);
  box(0,6.32,2,7.13,1.93,10.5,orange);
  for(let d of sides){
   box(d*3.36,8,2,.7,2.64,10.22,0xe78e14);
   for(let i=-2;i<7;i+=2)box(d*3.77,8,i,.24,2.67,.18,0xfcbd33)
  }
  break
 }
 case 'falls':case 'bench':case 'mesa':case 'basalt':case 'vent':{
  let arid=id==4,palette=arid?[0xb85a31,0xe1a056,0xd68544,0xaa4728]:id==9?[0x3f3435,0x453c41,0x322e33,0x574243]:id==7?[0x294a30,0x36653d,0x313f3c,0x5c6e44]:[0x795e51,0x9b8172,0x686365,0x7d6b5a],
   dark=model=='basalt',fall=model=='falls',vent=model=='vent',bench=model=='bench',r=vent?13:bench?24:dark?8:fall?13:16,
   H=vent?5.2:bench?19+9*rng():dark?11+10*rng():fall?28:15+21*rng();
  if(dark){
   for(let j=0;j<16;j++){
    let a=j*2.4,d=sqrt(j)*2.26;
    cyl(cos(a)*d,-12,sin(a)*d,12+H*(1.2-d*.055)*(.77+.35*rng()),2.89,2.02,pick(palette),23,6)
   }
  }else{
   let steps=bench?5:vent?3:fall?6:5+floor(rng()*4);
   // Short benches in a working pit, but uneven layered promontories on the
   // outcrop. Each crest includes a shoulder, a lip and a broken silhouette.
   let rings=Array.from({length:16},()=>rng()*.32+.76);
   let drift=2.31*rng(),twist=rng()*.46,profile=Array.from({length:steps},()=>rng()*.15-.068);
   let width=.54+rng()*.36,wave=(rng()-.5)*.21;
   function rockPoint(i,k,lip=false){
    i=wrap(i,16);let f=k/steps,a=i*TAU/16+twist;
    let z=(k==0?-19:k==steps?H:H*(f+profile[k]));
    let rad=r*rings[i]*(1-f*(bench?.63:fall||vent?.58:width))*(1+cos(4*a+f*3)*.049);
    if(bench)rad+=lip?2.28:0;
    else if(lip)rad+=.43+1.8*(1-f)*(.51+.48*sin(i*2.69+k));
    let top=bench?.07*cos(2*a):(1.17*sin(a*3+f*4)+f*H*wave*cos(a)+.56*cos(i*.83+k));
    return [rad*cos(a)+f*drift,z+top,rad*sin(a)]
   }
   for(let k=0;k<steps;k++){
    let index=bench?k%3:floor(rng()*4);
    for(let i=0;i<16;i++){
     let A=rockPoint(i,k),B=rockPoint(i+1,k),C=rockPoint(i+1,k+1,true),D=rockPoint(i,k+1,true);
     quad(A,B,C,D,palette[index],23);
     if(k<steps-1)quad(C,D,rockPoint(i,k+1),rockPoint(i+1,k+1),palette[1],23);
     else tri([drift,H,0],C,D,palette[1],23)
    }
   }
   if(vent)cyl(0,H+.1,0,.51,6.88,5.43,0xe43c12,36,12);
   if(fall||vent){
    let toe=t.toe-.55;
    let path=(j,k)=>{
     let u=sat(j/11),f=sat((H*u+toe*(1-u))/H);
     return [-14.5+8.96*f+.62*sin(7*u),mix(toe,H+1.01,u),1.51*sin(u*6)+k*(fall?3.24:1.73)*(1.18-.51*u)]
    };
    for(let j=0;j<11;j++){
     let a=path(j,-1),b=path(j,1),c=path(j+1,1),d=path(j+1,-1);
     quad(d,c,b,a,vent?0xff6611:0xd7edf1,vent?36:37);
     // Close the splash wall against the rock all the way to the surveyed foot.
     for(let [v,w] of [[a,d],[b,c]])quad(v,w,[1,w[1],w[2]],[1,v[1],v[2]],palette[j%4],23);
     if(j==10)quad(d,c,[1,H,c[2]],[1,H,d[2]],vent?0xff6611:0xd7edf1,vent?36:37)
    }
    for(let i=0;i<9;i++)cyl(-13.59,toe-3,rng()*8-4,3.97+rng()*.92,2.64,1.02,vent?0x6c352e:0x305043,23,7)
   }
  }break
 }
 default:throw Error('Undefined place '+model)
 }
}
