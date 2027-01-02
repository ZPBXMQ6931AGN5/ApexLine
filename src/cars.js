// Original body shells, double-curvature surface lofts and moving wheels
function grid(g,rows,c,m,smooth=true){
 let norm=rows.map((row,i)=>row.map((p,j)=>unit(cross(sub(row[min(row.length-1,j+1)],row[max(0,j-1)]),sub(rows[min(i+1,rows.length-1)][j],rows[max(i-1,0)][j])))));
 for(let j=1;j<rows[0].length;j++)for(let i=1;i<rows.length;i++){
  let corners=d=>[d[i-1][j-1],d[i-1][j],d[i][j],d[i][j-1]];
  g.quad(...corners(rows),c,m,undefined,smooth?corners(norm):undefined)
 }
}
const dark=0x10151c,steel=0x9ea9ba,glass=0x091823,black=0x070a0d,bright=0xffffff;
function wheelGeo(detail){
 let g=new Geo(),steps=detail?48:16,P=(x,r,t)=>[x,cos(t)*r,sin(t)*r];
 function ring(x,r,y,s,color,m){
  for(let j=0;j<steps;j++){
   let a=j*TAU/steps,b=(j+1)*TAU/steps;
   g.quad(P(x,r,a),P(x,r,b),P(y,s,b),P(y,s,a),color,m,[[0,j/steps],[1,j/steps],[1,(j+1)/steps],[0,(j+1)/steps]])
  }
 }
 ring(-.122,.296,-.094,.338,0x191a1d,7);ring(-.094,.338,.086,.338,0x1d1e22,7);ring(.086,.338,.113,.308,0x29292e,7);
 ring(.113,.308,.115,.259,0x1c1e22,3);ring(.115,.259,.124,.248,0x8b9098,16);ring(.124,.248,.12,.24,0x303443,3);
 ring(.12,.24,.046,.238,0x0c0d0f,3);ring(.047,.24,.047,.001,black,0);ring(.06,.205,.06,.048,0x767a7d,3);
 for(let i=0;i<(detail?10:5);i++){
  let a=i*TAU/(detail?10:5);
  for(let d of detail?[-1,1]:[1]){
   let b=a+.07*d;
   g.quad(P(.122,.043,a-.153),P(.122,.043,a+.153),P(.12,.249,b+.045),P(.12,.249,b-.045),0x41444b,3);
   g.quad(P(.126,.071,a-.028),P(.127,.071,a+.028),P(.125,.246,b+.021),P(.125,.246,b-.021),0xa9adba,16)
  }
  if(detail)for(let j=0;j<3;j++){
   let p=P(.061,.181,a+j*.13);g.box(...p,.003,.009,.009,dark)
  }
 }
 ring(.13,.054,.13,.001,0x292d33,3);ring(.134,.026,.134,.001,0xc7cbd2,16);
 if(detail)for(let i=0;i<5;i++)g.box(...P(.133,.04,i*TAU/5),.009,.011,.011,0x84868a,16);
 return g.upload()
}
function carGeo(id,cop=false,lite=false,ev=false,wing=0){
 const g=new Geo(),f=frames[id],wb=f.wb*.5,style=f.body?.shape??id,hatch=style==2,sedan=style==1,paint=cop?0xf2f4ff:0xffffff;
 let rise=hatch?.14:sedan?.065:0;
 const table=[[-2.19,.78,.78],[-2.11,.922,.875],[-1.94,.974,.914],[-1.66,.992,.94],[-1.35,1,.952],[-1,.979,.942],[-.64,.944,.927],[0,.928,.903],[.54,.936,.885],[.96,.97,.88],[1.31,.99,.87],[1.62,.964,.837],[1.91,.91,.764],[2.11,.79,.7],[2.20,.605,.64]];
 const at=z=>{
  let j=1;while(j<table.length-1&&z>table[j][0])j++;let p=table[j-1],q=table[j],k=sat((z-p[0])/(q[0]-p[0]));
  return [mix(p[1],q[1],k),mix(p[2],q[2],k)+rise*.5]
 };
 let zs=table.map(v=>v[0]);
 for(let k of [-1,1])for(let j=0;j<=(lite?8:24);j++)zs.push(wb*k+.396*cos(PI*j/(lite?8:24)));
 zs=[...new Set(zs)].sort((x,y)=>x-y);
 let arch=z=>{let d=abs(abs(z)-wb);return d>.396001?.162:.346+sqrt(max(0,.396**2-d*d))};
 for(let s of [-1,1]){
  let rows=zs.map(z=>{
   let [w,y]=at(z),a=arch(z),F=exp(-(((abs(z)-wb)*1.95)**2)),xx=k=>s*w*k;
   return [[xx(.98),a,z],[xx(1.005),max(a+.017,y*.52),z],[xx(1.009),max(y*.83,a+.028),z],[xx(1.005),y*.95,z],[xx(.96),y,z],[xx(.823),y+.024+F*.019,z],[xx(.685),y+.008,z],[xx(.49),y-.009,z],[0,y+.006,z]]
  });
  grid(g,rows,paint,1);
  for(let i=1;i<rows.length;i++){
   let a=rows[i-1][0],b=rows[i][0];if(max(a[1],b[1])>.17){
    let inner=p=>[p[0]*.78,p[1],p[2]];g.quad(a,b,inner(b),inner(a),dark,3);
    g.quad(inner(a),inner(b),[b[0]*.78,.14,b[2]],[a[0]*.78,.14,a[2]],black)
   }
  }
  g.box(s*.941,.144,0,.085,.073,wb*2-.73,dark,3);g.box(s*.97,.193,0,.021,.026,wb*2-.82,paint,1);
  if(!lite){
   for(let d of [-1,1]){
    let prev;
    for(let j=0;j<=24;j++){
     let z=d*wb+.396*cos(j*PI/24),p=[s*at(z)[0]*.99,arch(z)+.008,z];
     if(prev)g.tube(prev,p,.014,paint,1,5);prev=p
    }
   }
   let path=[[-.76,.915],[-.8,.68],[-.785,.35],[-.67,.244],[.65,.236],[.779,.34],[.81,.85]];
   for(let j=1;j<path.length;j++){let P=([z,y])=>[s*at(z)[0]*(y>.82?.968:1.009),y,z];g.tube(P(path[j-1]),P(path[j]),.005,0x242029,3,4)}
   g.box(s*.971,.805,-.559,.035,.029,.185,dark,3);g.box(s*.985,.812,-.559,.017,.021,.148,steel,16);
   for(let j=0;j<4;j++)g.box(s*.953,.535+j*.05,.837-j*.016,.053,.026,.115,dark,3);
   g.tube([s*.84,.973,.603],[s*1.071,1.035,.584],.032,dark,3);
   g.box(s*1.085,1.064,.56,.243,.096,.166,paint,1,-s*.18);
   g.box(s*1.088,1.048,.515,.249,.046,.115,dark,3,-s*.18);
   g.box(s*1.092,1.067,.472,.188,.065,.009,0x9ebacc,2,-s*.18);
   g.box(s*1.15,1.065,.641,.106,.012,.017,0xffefd2,4,-s*.18)
  }
  if(cop){
   g.box(s*.952,.585,-.02,.035,.423,1.46,0x112038,3);
   g.label([s*.974,.745,.623],[s*.974,.745,-.61],[s*.974,.45,-.61],[s*.974,.45,.623],4,0xffffff,s>0)
  }
 }
 g.box(0,.225,0,1.58,.18,4.21,dark);
 // Glazed cabin, swept pillars and roof
 let cab=[[-(hatch?1.83:1.65),.954,.78],[-(hatch?1.47:1.23),hatch?1.277:1.119,.735],[-(hatch?1.1:.849),1.295,.706],[-.56,1.357,.699],[-.22,1.376,.702],[.124,1.35,.716],[.29,1.296,.731],[.66,1.087,.783],[.965,.898,.863]];
 cab=cab.map(([z,y,w])=>[z,y+rise,w]);
 let pane=(i,u)=>{let [z,y,w]=cab[i];return [w*u,y+.061*(1-u*u),z+(i>5?.085:i<3?-.072:0)*(1-u*u)]};
 for(let i=1;i<cab.length;i++)grid(g,[i-1,i].map(k=>[-1,-.97,-.91,-.65,0,.65,.91,.97,1].map(v=>pane(k,v))),i<=2||i>=7?glass:paint,i<=2||i>=7?2:1);
 for(let s of [-1,1]){
  for(let i=1;i<cab.length;i++){
   let a=pane(i-1,s),b=pane(i,s),A=[s*.89,at(a[2])[1]-.026,a[2]],B=[s*.89,at(b[2])[1]-.026,b[2]];
   let post=i<(hatch?2:3);g.quad(A,B,b,a,post?paint:glass,post?1:2);
   if(!post)g.tube(A,B,.018,dark,3);
   g.tube(a,b,i>=7?.044:.031,paint,1,6);if(i==3||i==4)g.tube(A,a,i==3?.055:.031,i==3?paint:dark,i==3?1:3)
  }
  if(!lite)for(let i=1;i<zs.length;i++){
   let z=zs[i];if(z<.94||z>2.07)continue;
   let hood=v=>[s*at(v)[0]*.665,at(v)[1]+.011,v];g.tube(hood(zs[i-1]),hood(z),.0045,0x252126,3,4)
  }
 }
 for(let s of [-1,1]){
  let bottom=[.13,.176,.256,.49,.565,.665],front=s>0;
  let outline=front?[[0,2.2],[.58,2.2],[.785,2.11],[.92,1.91]]:[[0,2.19],[.775,2.19],[.926,2.11],[.978,1.94]];
  for(let j of [-1,1]){
   let rows=outline.map(([x,z])=>{let y=at(z*s)[1];return [[x*j,.148,z*s],[x*j,.197,(z+.036)*s],[x*j,.306,z*s],[x*j,y-.137,(z-.012)*s],[x*j,y-.042,(z+.012)*s],[x*j,y+.006,z*s]]});
   grid(g,rows,paint,1,false);
   for(let i=1;i<rows.length;i++){
    let a=rows[i-1][0],b=rows[i][0],lower=p=>[p[0]*1.035,.087,p[2]+s*.076];
    g.quad(a,b,lower(b),lower(a),dark,3);g.quad(lower(a),lower(b),[b[0],.079,b[2]],[a[0],.079,a[2]],black)
   }
  }
 }
 // Front splitter, trapezoid grille and layered LED projectors
 g.quad([-.617,.189,2.249],[.617,.189,2.249],[.483,.508,2.217],[-.483,.508,2.217],0x101420,17);
 for(let s of [-1,1]){
  const P=(x,y,z)=>[s*x,y,z];
  g.quad(P(.615,.229,2.24),P(.822,.221,2.182),P(.847,.504,2.156),P(.59,.485,2.248),dark,17);
  for(let j=0;j<3;j++)g.tube(P(.637,.265+j*.065,2.252),P(.816,.26+j*.065,2.186),.011,0x43474d,3,5);
  let B=P(.445,.557,2.261),A=P(.524,.662,2.274),D=P(.909,.78,2.006),E=P(.847,.588,2.156);
  g.quad(A,D,E,B,0x111623,3);g.quad(A,D,P(.831,.804,1.882),P(.527,.694,2.124),0x253443,2);
  for(let j=0;j<2;j++){
   g.tube(P(.49+j*.027,.588+j*.034,2.285),P(.827+j*.018,.65+j*.054,2.156-j*.044),.012,0xdbf9ff,4,6);
   g.tube(P(.827+j*.018,.65+j*.054,2.156-j*.044),P(.909,.743+j*.024,2.006),.011,0xf6fdff,4,6)
  }
  g.tube(P(.892,.744,1.983),P(.94,.769,1.831),.012,0xffad36,4);
  g.box(s*.066,.558,2.231,.104,.019,.015,steel,16,s*.05);
  // Tail, diffuser, dual pipes
  g.box(s*.417,.654+rise*.4,-2.199,.796,.171,.044,dark,3,s*.006);
  for(let j=0;j<2;j++)g.box(s*.443,.623+j*.065+rise*.4,-2.226,.728,.027,.021,0xff2522,14);
  g.tube(P(.81,.639+rise*.4,-2.226),P(.967,.69+rise*.4,-2.02),.033,0xfe291b,14);
  g.box(s*.571,.298,-2.199,.508,.153,.083,0x191c22,17);
  if(ev){
   g.box(s*.461,.255,-2.246,.568,.018,.012,0x52efff,4);
   g.box(s*.461,.289,-2.244,.568,.026,.012,0x222e3d,3)
  }else if(!lite)for(let j=0;j<2;j++){
   let x=s*(.536+j*.151);g.tube([x,.237,-2.185],[x,.237,-2.296],.078,steel,16,18);
   g.tube([x,.237,-2.252],[x,.237,-2.30],.061,black,0,18);g.box(x,.237,-2.226,.121,.122,.018,black)
  }
  for(let j=0;j<3;j++)g.box(s*(.108+j*.126),.157,-2.163,.028,.175,.26,dark,3)
 }
 for(let s of [-1,1]){
  g.box(0,.391,s*2.245,.512,.146,.026,0x111925,3);
  g.label([-.232,.453,s*2.26],[.232,.453,s*2.26],[.232,.332,s*2.26],[-.232,.332,s*2.26],style+1,0xf7f9fc,s==1);
 }
 g.box(0,.864+rise*.49,-2.117,1.77,.045,.164,dark,3);
 if(wing){
  const a=wing*PI/180,y=hatch?1.535:1.28,z=hatch?-1.69:-2.015;
  for(let s of [-1,1]){
   g.tube([s*.52,hatch?1.17:.86,z+.104],[s*.52,y,z+.027],.039,0x343a47,3,6);
   g.box(s*1.041,y,z,.021,.196,.451,dark,3);
   g.box(s*1.054,y+.042,z,.009,.024,.407,0xffffff,1)
  }
  let P=(s,t,dy)=>[s*1.044,y-sin(a)*t+dy,z+t*cos(a)];
  for(let i=0;i<6;i++){
   let u=i/6,v=(i+1)/6,p=(s,u)=>P(s,(u-.5)*.341,-.028*sin(u*PI));
   g.quad(p(-1,u),p(1,u),p(1,v),p(-1,v),0x161b23,3)
  }
  g.box(0,y+sin(a)*.17,z-.166,2.083,.025,.041,dark,3)
 }else if(sedan||hatch){
  let z=hatch?-1.449:-2.02,y=hatch?1.455:1.139;
  for(let s of [-1,1]){g.box(s*.563,y-.119,z,.051,.228,.133,dark,3);g.box(s*.98,y,z,.036,.135,.421,dark,3)}
  g.box(0,y,z,1.984,.05,.286,dark,3)
 }
 if(cop){g.box(0,1.53,-.21,1.3,.085,.306,dark,3);for(let s of [-1,1])g.box(s*.323,1.599,-.21,.613,.075,.28,s>0?0xff1525:0x178cff,15)}
 if(f.body){
  const {width,roof,boxes,triangles,replace}=f.body;
  if(replace)g.arr.length=0;
  for(let i=0;i<g.arr.length;i+=12){
   g.arr[i]*=width;g.arr[i+1]+=max(0,g.arr[i+1]-.86)*(roof-1);g.arr[i+3]/=width;
   if(g.arr[i+1]>.86)g.arr[i+4]/=roof
  }
  for(let [x,y,z,w,h,l,col,mat,angle] of boxes)g.box(x,y,z,w,h,l,col,mat,angle);
  for(let [a,b,c,col,mat] of triangles)g.tri(a,b,c,col,mat)
 }
 return g.upload()
}
function model(id,cop,lite,ev,wing){
 let k='auto'+id+cop+lite+ev+'w'+wing;return meshes[k]||(meshes[k]=carGeo(id,cop,lite,ev,wing))
}
// Road traffic uses separate civilian shells with lower sills, upright
// glazing and working brake lights. The five bodies share the wheel meshes.
function civilianModel(c,lite){
 let kind=c.civil,key='roadCar'+kind+'-'+lite;
 if(meshes[key])return meshes[key];
 let g=new Geo(),wagon=kind===1,van=kind===2,truck=kind===3,cab=kind===4,sedan=cab||!kind;
 let wb=frames[c.frame].wb*.5,w=van?.964:truck?.949:.913,waist=van||truck?1.075:.899;
 let top=van?2.145:truck?1.783:wagon?1.64:1.472,body=0xffffff;
 let rear=van?-2.06:truck?-.48:wagon?-1.9:-1.09;
 // A rolled shoulder line meets the bonnet and boot around the wheel arches.
 let profile=[[-2.17,.86,-.06],[-2.035,.99,0],[-wb,1,0],[-.89,1,0],[0,.997,0],[.93,1,-.017],[wb,.99,-.034],[1.98,.95,-.103],[2.16,.82,-.176]];
 for(let d of [-1,1])for(let i=0;i<=8;i++)profile.push([d*wb+.397*cos(i*PI/8),1,0]);
 profile.sort((a,b)=>a[0]-b[0]);
 profile=profile.filter(([z],i)=>!i||abs(z-profile[i-1][0])>.005);
 let roof=[ [van?-2.12:truck?-.54:wagon?-2.02:-1.67,waist-.05,.91],
  [rear,top-.09,.843],[rear+.138,top,.803],[van?.68:.455,top,.789],
  [van?.79:.61,top-.065,.815],[van?1.43:1.25,waist-.044,.938]];
 for(let s of [-1,1]){
  let rows=profile.map(([z,k])=>{
   let p=abs(abs(z)-wb),arch=p>.397?.18:.336+sqrt(max(0,.397**2-p**2));
   let y=waist-max(0,z-1)*.104-max(0,-z-2)*.34;
   return [[s*w*k,arch,z],[s*w*k*1.012,max(arch+.024,y-.15),z],[s*w*k*.97,y,z],[0,y+.023,z]]
  });
  grid(g,rows,body,1);
  let glassPoint=(i,u)=>[s*roof[i][2]*u,roof[i][1]+.028*(1-u),roof[i][0]];
  for(let i=1;i<roof.length;i++){
   let a=glassPoint(i-1,1),b=glassPoint(i,1),sheet=(i===1&&!van||i===5);
   g.quad(a,b,glassPoint(i,0),glassPoint(i-1,0),sheet?glass:body,sheet?2:1);
   let A=[s*.89,waist-.061,a[2]],B=[s*.89,waist-.061,b[2]],panel=van&&i<=3;
   g.quad(A,B,b,a,panel?body:glass,panel?1:2);
   if(i==1||i==5)g.tube(a,b,.041,body,1,5);
   if(i==1||i==4)g.tube(B,b,.044,body,1,5)
  }
  if(!van)g.tube([s*.891,waist-.018,-.32],[s*.793,top-.022,-.32],.045,dark,3,4);
  if(truck){
   g.box(0,waist+.023,-1.32,1.66,.045,1.41,0x26333c,3);
   g.box(s*.855,waist+.056,-1.33,.108,.125,1.63,dark,3)
  }
  if(van){
   g.box(s*.434,1.44,-2.111,.79,.56,.06,glass,2);
   g.box(s*.58,1.39,-2.155,.47,.026,.026,0x668091,3);
   g.box(s*(w+.001),.785,-.03,.029,.124,3.84,0xe59a3a);
   g.box(s*.84,1.045,-2.151,.12,.46,.08,0xc62018,14)
  }else{
   g.box(s*.61,waist-.166,-2.176,.388,.129,.042,0xff201b,14);
   g.box(s*.642,waist-.179,-2.2,.201,.028,.012,0xffaaa2,14)
  }
  if(wagon)g.box(s*.671,top+.041,-.555,.055,.083,1.93,0x798084,3);
  g.box(s*.607,waist-.209,2.153,.325,.119,.052,0xfff2c6,4);
  if(cab)for(let j=0;j<9;j++)g.box(s*.937,.648,-.74+j*.182,.03,.13,.18,j%2?0x111720:0xfff4d2);
  if(!lite){
   g.tube([s*.826,waist+.095,.88],[s*1.027,waist+.13,.825],.03,dark,3);
   g.box(s*1.034,waist+.159,.825,.169,.096,.152,body,1);
   g.box(s*.936,waist-.108,.023,.028,.033,.163,steel,3);
   if(sedan||wagon)g.box(s*.936,waist-.108,-.943,.028,.033,.157,steel,3);
   for(let z of [-.295,.849])g.box(s*(w+.011),waist-.318,z,.012,.524,.014,dark,3);
   g.box(s*.65,.306,2.17,.196,.042,.019,0xffecd6,4)
  }
  g.box(0,.494,s*2.131,w*1.79,.648,.08,body,1);
  g.box(0,.286,s*2.16,w*1.91,.154,.131,dark,3);
  g.box(0,.458,s*2.206,.442,.132,.031,0x185798);
  for(let n=-2;n<=2;n++)g.box(n*.068,.458,s*2.226,.037,.063,.006,0xe1eef7)
 }
 g.box(0,.327,0,1.49,.313,4.16,dark);
 g.box(0,waist-.243,2.184,.787,.185,.032,0x1a222a,3);
 for(let i=0;i<3;i++)g.box(0,waist-.299+i*.055,2.207,.767,.014,.016,steel,16);
 if(cab){g.box(0,top+.092,-.21,.56,.148,.28,0xffdc64,4);g.box(0,top+.096,-.36,.38,.062,.028,0x1c272d)}
 return meshes[key]=g.upload()
}
function carDraw(c,P,h,pitch,roll,spin,steer,brake,cop=false,lite=false,wheels=null,damage=c.crush){
 let obj=basis(h,pitch,roll),y=(c.t.ride-125)*.001;
 if(damage)gl.uniform4f(loc.crush,...damage.map(v=>v*.01));
 gl.uniform1f(loc.brakes,brake);draw(c.civil!=null?civilianModel(c,lite):model(c.frame,cop,lite,!!parts[c.gear.eng]?.ev,c.gear.wing?round(c.t.incidence):0),add(P,[0,y,0]),obj,rgb(c.paint));
 if(damage)gl.uniform4f(loc.crush,0,0,0,0);
 let wheel=meshes['w'+lite]||(meshes['w'+lite]=wheelGeo(!lite));
 for(let j of [-1,1])for(let k of [-1,1]){
  let tyre=wheels?.[(k>0?0:2)+(j>0?1:0)];
  let o=add(P,transform(obj,j*.871*(frames[c.frame].body?.width??1),.339+(tyre?.z||0),frames[c.frame].wb*.5*k));
  let rot=matMul(obj,basis((j<0?PI:0)+(tyre?.steer??(k>0?steer:0)),-j*(tyre?.rot??spin),tyre?.camber*PI/180||0));
  let w=c.t.width/215;rot[0]*=w;rot[1]*=w;rot[2]*=w;
  draw(wheel,o,rot)
 }
}
function shadow(P,h,pitch=0,roll=0){
 if(!meshes.sh){let g=new Geo();g.quad([-1.53,0,-2.91],[1.53,0,-2.91],[1.53,0,2.91],[-1.53,0,2.91],0x06090d,13,[[-1,-1],[1,-1],[1,1],[-1,1]]);meshes.sh=g.upload()}
 gl.enable(gl.BLEND);gl.depthMask(false);draw(meshes.sh,add(P,[0,.041,0]),basis(h,pitch,roll));gl.depthMask(true);gl.disable(gl.BLEND)
}
