// AVA — WebGL2, left-handed view, metres. All geometry generated locally.
const $=s=>document.getElementById(s),glCanvas=$('view'),hud=$('hud'),ctx=hud.getContext('2d');
let gl,program,loc={},atlas,noiseTex,world,meshes={},eye,forward,sideVec,upVec,aspect,zoom,quality=2,range=420,W,H,pix,showTime=0,showAngle=.825,dragTime=0;
const sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),times=(a,k)=>a.map(x=>x*k),unit=a=>times(a,1/(hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],blend=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k)),rgb=x=>{if(Array.isArray(x))return x;if(typeof x=='string')x=parseInt(x.slice(1),16);return [(x>>16)/255,(x>>8&255)/255,(x&255)/255]};
const vs=`#version 300 es
precision highp float;
layout(location=0)in vec3 p;
layout(location=1)in vec3 norm;
layout(location=2)in vec3 col;
layout(location=3)in float mat;
layout(location=4)in vec2 tex;
layout(location=5)in vec4 inst;
uniform vec3 eye,right,up,fwd,origin;
uniform mat3 obj;
uniform vec2 proj,shift;
uniform bool sky,instances;
uniform vec4 crush;
out vec4 panelWear;
out vec3 pos,N,C;
out vec2 uv;
flat out int M,divider;
void main(){
 divider=0;
 if(sky){
 vec2 corner=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
 pos=fwd+right*(corner.x-shift.x)/proj.x+up*(corner.y-shift.y)/proj.y;
 gl_Position=vec4(corner,1.,1.);return;
 }
 // The same local coordinates displace both sides of every panel seam.
 vec3 shell=p;
 panelWear=vec4(p,0.);
 if(any(greaterThan(crush,vec4(0.)))){
   float endHit=mix(crush.y,crush.x,step(0.,p.z))*smoothstep(.56,2.24,abs(p.z));
   float door=mix(crush.z,crush.w,step(0.,p.x))*smoothstep(.36,.95,abs(p.x))*(1.-.7*smoothstep(.84,1.85,abs(p.z)));
   float crease=sin(p.z*13.+p.y*9.)*sin(p.x*11.-p.y*19.);
   float low=1.-.72*smoothstep(.84,1.43,p.y);
   shell.z-=sign(p.z)*endHit*(.38+.056*crease)*low;
   shell.x-=sign(p.x)*door*(.196+.04*crease)*low;
   shell.y+=(.07*crease-.082)*max(endHit,door)*low;
   panelWear.w=max(endHit,door);
 }
 pos=obj*shell+origin;
 if(instances){
 float a=inst.w*31.+inst.x*.69;
 mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
 pos.xz=turn*pos.xz;
 pos.y*=.91+.25*sin(a*3.37);
 pos=pos*inst.w+inst.xyz;
 }
 vec3 v=pos-eye;float d=dot(fwd,v);
 gl_Position=vec4(dot(right,v)*proj.x+shift.x*d,dot(up,v)*proj.y+shift.y*d,d*1.00013-.16001,d);
 C=col;N=obj*norm;M=int(mat+.01);divider=M/64;M=M%64;uv=tex;
 if(instances){
  float a=inst.w*31.+inst.x*.69;
  N.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*N.xz;
  C*=.9+.23*sin(inst.z*.73);
  C.r+=.034*sin(inst.x*.11);
  if((mat==21.||mat==38.)&&col.g>col.r&&col.g<.72)C+=vec3(.064,.012,-.009)*sin(inst.x*.021-inst.z*.013);
  if(mat==38.)C*=.66+.43*smoothstep(2.,7.,p.y);
 }
}`;
const fs=`#version 300 es
precision highp float;
in vec3 pos,N,C;in vec2 uv;in vec4 panelWear;flat in int M,divider;
out vec4 outColor;
uniform vec3 eye,fwd,tint,skycol,horizon,lightDir,suncol;
uniform sampler2D labels,noiseMap,ridges,boards;
uniform float fogdist,time,night,wet,brakes,biome,level,replay;
uniform bool sky,studio,opposing,strip,unmarked;
uniform vec3 surfaceColor,leaves;
uniform float relief;
float noise2(vec2 v){return texture(noiseMap,v).r;}
float clouds(vec2 p){return .53*noise2(p*.004)+.26*noise2(p*.011)+.15*noise2(p*.023)+.06*noise2(p*.081);}
vec3 skyAt(vec3 v){
 float d=max(0.,dot(v,lightDir));
 vec3 c=mix(horizon,skycol,smoothstep(-.03,.57,v.y));
 if(v.y>.001){
 vec2 p=v.xz/(v.y+.033);
 float a=smoothstep(.53,.76,clouds(p*vec2(2.6,6.)+time*.009));
 vec3 vapour=mix(vec3(1.),horizon,.25+.34*night);
 if(level>0.&&!studio){
  float fringe=clouds(p*vec2(4.2,5.7)+time*.009+vec2(.012,.001));
  vapour+=suncol*(.068*(fringe-.48)+.35*pow(d,5.)*(1.-a));
  if(night>.54){
   vec2 star=p*137.;
   float pin=1.-smoothstep(.016,.143,length(fract(star)-.5));
   c+=vec3(.55,.81,1.)*pin*step(.883,noise2(floor(star)*.317))*smoothstep(.17,.6,v.y)*night;
  }
 }
 c=mix(c,vapour,a*smoothstep(.02,.2,v.y)*.91);
 }
 if(!studio&&v.y<.49){
  float a=atan(v.x,v.z)*.15915494+.5;
  vec4 terrain=textureLod(ridges,vec2(a,.5),0.);
  vec3 h=terrain.rgb*.52*relief;
  vec3 base=mix(vec3(.20,.32,.34),vec3(.26,.32,.37),step(2.5,biome));
  if(biome==4.||biome==6.||biome==9.)base=suncol*vec3(.47,.34,.29);
  float rise=h.x-v.y;
  float rib=clouds(vec2(a*265.+v.y*24.,v.y*86.+1.7*sin(a*111.)));
  float flank=textureLod(ridges,vec2(a+.058*rise*sin(74.*a+11.*v.y)+.012*(rib-.5),.5),0.).a;
  base+=.068*(flank-.5)+.023*cos(a*118.+v.y*28.)+.15*(rib-.49);
  base*=.946+.1*smoothstep(.33,.63,rib+.1*sin(a*182.+v.y*23.));
  float snow=(biome==8.?1.:biome==3.?.41:0.)*smoothstep(.151,.23,v.y+flank*.024+.061*(rib-.55));
  base=mix(base,vec3(.95,.925,.86),snow*(.54+.46*smoothstep(.31,.7,rib)))*(1.-night*.52);
  vec3 fog=mix(horizon,base,.32);
  c=mix(c,fog,1.-smoothstep(h.x-.001,h.x+.001,v.y));
  c=mix(c,mix(horizon,base,.47),1.-smoothstep(h.y-.001,h.y+.001,v.y));
  c=mix(c,mix(horizon,base,.63),1.-smoothstep(h.z-.001,h.z+.001,v.y));
  c=mix(c,horizon,.49*(1.-smoothstep(-.05,.162,v.y)));
  if(biome==3.||biome==7.||biome==8.)c=mix(c,horizon,.17*(1.-smoothstep(.05,.33,v.y)));
  if((biome==1.||biome==5.)&&level>0.&&v.y<.23){
   float x=a*240.;
   float block=noise2(vec2(floor(x)*.137,.61));
   float roof=(.032+.19*block*block)*(biome==5.?.62:1.)-.012*step(.78,fract(x));
   vec3 facade=mix(horizon,vec3(.105,.155,.217),.31+.24*block+.13*night);
   vec2 w=vec2(x*4.,v.y*235.);
   float glow=step(.63,noise2(floor(w)*.241))*step(.31,fract(w.y))*step(.49,fract(w.x));
   facade+=vec3(.53,.35,.16)*glow*night;
   c=mix(c,facade,(1.-smoothstep(roof-.001,roof+.001,v.y))*smoothstep(-.028,.04,v.y));
   d*=smoothstep(roof-.032,roof+.017,v.y);
  }
  d*=smoothstep(h.x-.04,h.x+.07,v.y);
 }
 return c+suncol*(.19*pow(d,9.)+.38*pow(d,96.)+1.65*smoothstep(.99925,.99973,d));
}
float line(float x,float w){float f=max(.0001,fwidth(x));return 1.-smoothstep(w-f*.5,w+f*.5,abs(x));}
void main(){
 if(sky){outColor=vec4(skyAt(normalize(pos)),1.);return;}
 vec3 view=eye-pos;float dist=length(view);vec3 v=view/dist;
 vec3 n=normalize(N+vec3(0.,.0000001,0.));if(dot(n,v)<0.)n=-n;
 vec3 r=reflect(-v,n);
 float lit=max(0.,dot(n,lightDir));
 float hemi=.5+.5*n.y;
 vec3 light=mix(vec3(.30,.34,.40),vec3(.77,.84,.93),hemi)+suncol*.43*lit;
 light*=1.-.51*night;
 float fres=pow(1.-max(dot(v,n),0.),3.);
 float spec=max(0.,dot(r,lightDir));
 vec3 c=C*light;
 if(M==1||M==2||M==3||M==16){
 vec3 base=M==1?tint*C:C;
 float y=r.y+.04;
 float shine=smoothstep(-.1,.04,y);
 vec3 env=mix(vec3(.115,.14,.175)+.18*max(-y,0.),mix(horizon,skycol,smoothstep(.01,.65,y)),shine);
 float stripe=sin(atan(r.z,r.x)*12.+.25)*.022;
 env+=vec3(.65,.72,.79)*(1.-smoothstep(.003,.038,abs(y-.04+stripe)));
 if(!studio&&level>0.){
  float a=atan(r.x,r.z)*.15915494+.5;
  float height=textureLod(ridges,vec2(a,.5),0.).g*.42*relief;
  env=mix(env,horizon*vec3(.34,.43,.47),.72*(1.-smoothstep(height-.05,height+.025,r.y))*shine);
  float rim=1.-smoothstep(.001,.026,abs(r.y-height));
  env+=suncol*.16*rim*shine;
 }
 if(studio){
 env*=.90;
 env+=vec3(.66,.7,.74)*smoothstep(.95,.99,abs(sin(7.*r.x+r.z)))*smoothstep(.1,.27,r.y);
 env+=vec3(.71,.74,.82)*smoothstep(.993,.999,abs(sin(4.5*y+stripe*5.)));
 }
 c=base*light;
 if(M==1) c=c*(.84+shine*.20)+env*(.11+.46*fres+.075*shine)+base*vec3(.115,.13,.14);
 if(M==2)c=base*.42+env*(.24+.5*fres)*(.54+.46*shine);
 if(M==3)c+=env*(.065+.16*fres);
 if(M==16)c=c*.41+env*.72;
 c+=suncol*(pow(spec,130.)*.72+pow(spec,420.)*.95);
 }else if(M==39){
  // Tinted side glass with a brushed gasket and a softer lower reflection.
  vec2 v=uv-.5;
  float shape=length(max(abs(v)-vec2(.39,.28),0.)*vec2(1.,.53));
  float y=v.y-.14*v.x-.01;
  vec3 refl=mix(vec3(.092,.126,.159),horizon*.71+.19*skycol,smoothstep(-.045,.08,y));
  refl+=.22*line(v.x+.04+1.17*y,.014)*smoothstep(.0,.05,-y);
  refl+=.095*(1.-smoothstep(.034,.29,abs(v.x+.42*y-.27)));
  c=mix(refl,vec3(.031,.042,.058),smoothstep(.071,.091,shape));
 }else if(M==4)c=C;
 else if(M==5||(M>=30&&M<=34)){
 bool ramp=C.y<0.,gore=C.y>7.;
 float x=abs(uv.x),s=uv.y,w=C.x,lanes=gore?C.y-8.:abs(C.y);
 bool tunnel=C.z< -20.;
 float ext=tunnel?0.:max(0.,C.z*sign(uv.x));
 // Anchor a continuous separator between the two permanent lanes.
 // The third and fifth lanes open on the right, the fourth on the left.
 float lane=2.*w/lanes;
 float axis=-.5*lane*(max(0.,1.-abs(lanes-3.))+max(0.,lanes-4.));
 float offset=uv.x-axis,t=mod(offset+lane*.5,lane)-lane*.5;
 float grain=noise2(pos.xz*.51)-.5,cloud=noise2(pos.xz*.012)-.5;
 float rub=1.-smoothstep(.03,.65,abs(abs(t)-lane*.245));
 vec3 pavement=biome==8.?vec3(.51,.55,.59):biome==6.?vec3(.415,.36,.306):biome==4.?vec3(.379,.347,.34):vec3(.282,.299,.327);
 float band=noise2(vec2(uv.x*.061,s*.0024))-.5;
 float ag=noise2(vec2(uv.x*.17,s*.13))-.5;
 c=pavement+grain*.203+cloud*.065-.037*rub+.058*band;
 float edge=w+ext-x;
 // Tar joints and worn wheel paths. Additional surfacing on specific segments.
 float seal=line(uv.x+.18*cloud+.06*ag+.046*sin(s*2.1)-lane*.57,.033);
 c*=1.-.31*seal*smoothstep(-.27,.22,band);
 if(biome!=0.&&edge<.32)c+=vec3(.065,.047,.031)*smoothstep(.32,.7,-edge+ag*1.1);
 if(M==30){
  float scar=smoothstep(-.025,.025,abs(t)-.61-.19*ag)*step(.2,fract(s*.11+ag*.016));
  c*=.94-.22*scar;
  c+=.052*line(abs(t)-.62-.19*ag,.042);
 }else if(M==31){
  float gravel=smoothstep(.08,.77,cloud+.64*ag+.6*grain+.34);
  c=mix(c,vec3(.59,.477,.33)+grain*.41,gravel*.86);
 }else if(M==32||M==33){
  float pool=smoothstep(.2,.31,cloud+ag*.2+rub*.22+.2);
  c=mix(c,(M==33?vec3(.64,.78,.87):horizon)*(.33+.56*fres)+.54*suncol*pow(spec,55.),pool*.93);
 }else if(M==34&&edge>0.){
  c=mix(c,vec3(.56,.233,.155)+grain*.184+ag*.07-.055*rub,.52);
 }
 if(M==5&&biome==3.&&edge>.32)c*=1.-.1*smoothstep(.1,.47,cloud+ag*.34);
 if(level>0.){
  float wear= noise2(pos.xz*.082+pos.yy*.021);
  c*=.94+wear*.12;
  // Fine aggregate resolves close to the car and fades into wheel wear.
  float detail=1.-smoothstep(10.,57.,dist);
  c+=detail*.069*(noise2(pos.xz*1.76)-.5);
  float track=1.-smoothstep(.05,.52,abs(abs(t)-lane*.245));
  c*=1.-.047*track*(1.1+cloud);
  c+=.014*line(abs(t)-lane*.45,.035);
 }
 if(edge<0.)c=mix(c,pavement*.76+.063+grain*.22,.9);
 float fade=min(.48,.014+fwidth(s)/24.);
 float dashes=1.-smoothstep(.18-fade,.18+fade,abs(fract(s/12.)-.5));
 bool rural=(biome==2.||biome==3.||biome==4.||biome==6.||biome==7.||biome==8.||biome==9.);
 bool yellow=opposing&&!ramp;
 // Do not take screen derivatives of a wrapped lane coordinate: its
 // discontinuities used to draw faint extra stripes in the wheel paths.
 if(surfaceColor.r>=0.)c=mix(c,surfaceColor*(.75+2.1*c.r)+grain*.08,.78);
 if(!unmarked){
 float outer=max(line(abs(offset)-lane,.076),line(abs(offset)-2.*lane,.076));
 float middle=line(offset,.078);
 float mark=outer*smoothstep(.43,.77,(w-x)/lane);
 if(lanes<2.01)mark=0.;
 if(!yellow&&lanes>1.5)mark=max(mark,middle);
 // Continuous white lane lines and raised edge reflectors inside tunnels.
 mark*=tunnel?1.:dashes;
 if(strip){
  mark=line(uv.x,.115);
  c*=1.-.24*(1.-smoothstep(.1,.43,abs(abs(x-3.55)-.82)))*(.61+.31*ag);
 }
 float separator=line(x-w+.13,.096);
 float breakLine=1.-smoothstep(.25-fade,.25+fade,abs(fract(s/4.)-.5));
 mark=max(mark,separator*smoothstep(1.,2.1,ext)*(gore?1.:breakLine));
 mark=max(mark,line(x-w-5.27,.078)*dashes*smoothstep(7.6,8.5,ext));
 if(biome==0.){
  mark*=.56;
  if(edge<0.&&edge>-.81)c=mix(vec3(.91,.91,.86),vec3(.85,.17,.07),step(.5,fract(s/5.)))+grain*.14;
 }
 mark=max(mark,line(edge-.13,.094));
 c=mix(c,vec3(.946,.947,.902)+grain*.21,mark);
 if(yellow){
  // Right of the divider is the direction of increasing chainage.
  float dash=1.-smoothstep(.165-fade,.165+fade,abs(fract(s/9.)-.5));
  float leftInk=line(offset+.143,.074)*(divider==3?dash:1.);
  float rightInk=line(offset-.143,.074)*(divider==4?dash:1.);
  float paint=divider==5?0.:divider==1?middle:divider==2?middle*dash:max(leftInk,rightInk);
  c=mix(c,vec3(1.,.724,.115)+grain*.10,paint*(.97+.025*ag));
 }
 if(edge<-.33&&edge>-.7&&biome!=0.)c*=.73+.27*smoothstep(.07,.14,abs(fract(s*3.2)-.5));
 if(tunnel){
  float catEye=line(edge-.39,.055)*line(mod(s,10.)-5.,.12);
  c=mix(c,vec3(1.,.89,.52),catEye);
 }
 if(yellow&&divider!=5&&divider!=2&&biome!=4.){
  float stud=line(offset,.05)*line(mod(s,7.5)-3.75,.11);
  c=mix(c,vec3(1.,.84,.39),stud);
 }
 }
 float occl=.63+.37*smoothstep(-1.63,1.21,edge);
 if(!tunnel){
  float shade=noise2(vec2(s*.0012,uv.x*.0025))*.62+noise2(pos.xz*.0038)*.38;
  float treeShade=(rural&&biome!=4.?1.:.45)*smoothstep(.32,.73,shade)*(1.-smoothstep(-1.,w+4.,edge));
  c=c*light*(1.-wet*.22)*occl*(1.-treeShade*.39)+wet*(horizon*pow(fres,.6)*.33+suncol*pow(spec,24.)*.32);
  if(level>0.&&wet>.5&&biome!=8.){
   float film=smoothstep(-.16,.32,cloud+.27*ag-.1*grain);
   float streak=smoothstep(.65,.98,noise2(vec2(uv.x*.067,s*.0018)+.17*ag));
   c=mix(c,horizon*(.44+.34*fres),.33*film*fres);
   c+=vec3(.97,.72,.42)*streak*smoothstep(.11,.77,fres)*(.16+.36*night)*(.72+.55*grain);
  }
  if(level>1.&&biome!=4.&&biome!=8.&&biome!=6.){
   float canopy=smoothstep(.42,.69,noise2(vec2(s*.00066,.83)));
   float shade=noise2(vec2(s*.012+uv.x*.024,uv.x*.019))*.72+.28*noise2(pos.xz*.17);
   c*=1.-.32*canopy*smoothstep(.43,.64,shade)*(1.-night)*(1.-smoothstep(-1.,10.,edge));
  }
  if(night>.3){
   float lamp=pow(.5+.5*cos((s-3.)*.165),4.)*smoothstep(-2.,w+2.,x);
   c+=vec3(.277,.226,.16)*lamp*(.38+.62*wet);
  }
 }else{
  float glow=.5+.5*cos(s*.52);
  c=c*vec3(.58,.61,.63)*occl+vec3(.1,.096,.08)*glow*(.43+.5*fres);
 }
 if(!studio&&(tunnel||night>.32)){
  float beam=smoothstep(.77,.985,dot(-v,normalize(vec3(fwd.x,-.15,fwd.z))))*(1.-smoothstep(12.,66.,dist));
  c+=vec3(.263,.27,.259)*beam;
 }
 }else if(M==6){
 vec2 tile=pos.xz+vec2(1.1,2.);
 float seam=max(line(mod(tile.x,4.)-2.,.004),line(mod(tile.y,4.)-2.,.004));
 float grit=(noise2(pos.xz*.48)-.5)*.041+(noise2(pos.xz*.009)-.5)*.062;
 c=C*(.84+.14*smoothstep(-4.,3.,pos.x))+grit-.084*seam;
 c+=.23*exp(-abs(pos.x+pos.z*.5-1.5)*.72)+.07*smoothstep(.7,.9,sin(pos.z*2.));
 float ao=length(pos.xz*vec2(.77,.4));
 c*=.34+.66*smoothstep(.5,1.65,ao);
 }else if(M==7){
 c*=.87+.17*step(.4,fract(uv.y*9.));
 }else if(M==9){
 vec4 a=texture(labels,uv);if(a.a<.32)discard;c=a.rgb*C;
 }else if(M==29){
  vec4 signColor=texture(boards,uv);
  if(signColor.a<.48)discard;
  float retro=.88+.11*lit+.19*night*pow(abs(dot(n,v)),2.);
  c=dot(N,v)<0.?vec3(.46,.5,.52)*light:signColor.rgb*retro;
 }else if(M==10){
 vec2 cell=vec2((pos.x*n.z-pos.z*n.x)*(.294+C.r*.31),pos.y*(.24+.172*C.g));
 vec2 f=fract(cell);
 float a=noise2(floor(cell)*.175);
 if(abs(n.y)<.7&&f.x>.075&&f.y>.22){
   vec3 glass=mix(vec3(.066,.13,.19),horizon,smoothstep(-.35,1.,r.y)*.55)+.04*a;
   float room=step(.53+.18*C.g,a)*night*(.55+.45*step(.055,abs(f.x-.53)));
   if(level>0.){
    glass+=.19*suncol*pow(spec,21.)+.045*sin(cell.y*.73+pos.x*.062);
    float blind=step(.66,noise2(floor(cell)*.071))*step(.71,fract(f.y*5.));
    room*=1.-.35*blind*(1.-smoothstep(35.,120.,dist));
   }
   c=mix(glass,mix(vec3(.96,.78,.51),vec3(.66,.86,.97),step(.77,a)),room);
  }else c*=.8+step(.06,f.y)*.2;
 }else if(M==11){
 float wave=noise2(pos.xz*vec2(.03,.35)+time*.002);
 if(level>0.)wave=.6*wave+.4*noise2(pos.zx*vec2(.21,.011)-time*.004);
 c=mix(C,horizon,.53*fres)+wave*.08+suncol*pow(spec,15.)*wave*.64+suncol*.27*pow(spec,6.)*smoothstep(.53,.78,wave);
 if(level>0.){
  float chop=noise2(pos.xz*vec2(.094,.73)-time*vec2(.012,.019));
  c=mix(c,c*vec3(.58,.83,.93),.51*(1.-fres));
  c+=suncol*pow(spec,9.)*smoothstep(.58,.79,.52*wave+.48*chop)*.66;
 }
 }else if(M==12){
 vec2 st=pos.xz+pos.y*.57;
  c*=.56+noise2(st*.0015)*.54+noise2(st*.014)*.32+noise2(st*.28)*.24;
  if(level>1.&&dist<155.){
   float tufts=noise2(st*.76)*.53+.47*noise2(st*vec2(.132,.72));
   float mixNear=1.-smoothstep(62.,155.,dist);
   if(biome==8.)c+=vec3(.78,.91,1.)*mixNear*(.12*tufts+.39*step(.81,tufts)*pow(spec,3.));
   else c*=1.+mixNear*(tufts-.5)*.37;
  }
  if(biome==4.&&n.y>.64){
   float wind=sin((st.x+.31*st.y)*4.81+3.*noise2(st*.004));
   c*=.984+.045*wind+.055*(noise2(st*.007)-.5);
  }
 }else if(M==13){
 float l=length(max(abs(uv)-vec2(.49,.57),0.)*vec2(2.,2.4));
 outColor=vec4(C,(1.-smoothstep(.01,1.,l))*.82);return;
 }else if(M==14)c=C*vec3(.78+brakes*.69,.25+brakes,1.);
 else if(M==15)c=C*(.32+.95*step(.5,fract(time*4.+C.r*.5)));
 else if(M==17)c*=.58+.53*step(.46,fract(pos.y*79.));
 else if(M==18)c=vec3(mix(.07,.97,mod(floor(uv.x*2.)+floor(uv.y*2.),2.)));
 else if(M==19){
  float grit=noise2(pos.xz*.09+pos.y*.23);
  c=C*(.77+.31*grit)*light;
  c*=1.-.27*line(fract(uv.y*.31)-.5,.009);
  c*=1.-.19*line(fract(uv.x*2.)-.5,.017);
 }else if(M==20){
  float k=uv.x;
  float seam=max(line(fract(uv.y*.25)-.5,.008),line(fract(uv.x*2.)-.5,.019));
  c=C*(.59+.24*cos(uv.y*.52)+noise2(pos.xz*.12+pos.y*.22)*.11)*(1.-.35*seam);
  c+=vec3(.08,.087,.089)*smoothstep(0.,3.,k);
 }else if(M==21){
  if(leaves.r>=0.)c=leaves*(.6+c.g*1.2);
  c*=.68+.46*noise2(pos.xz*.067+pos.y*.054)+.12*noise2(pos.xz*.29);
  c+=vec3(.038,.04,.005)*lit;
 }else if(M==38){
  if(leaves.r>=0.)c=leaves*(.6+c.g*1.2);
  vec2 key=pos.xz+pos.y*vec2(.76,-.57);
  float leaf=noise2(key*.061);
  float mass=noise2(key*.013);
  if(leaf+.31*mass<.25)discard;
  c*=(.68+.31*leaf+.35*mass)*(.86+.32*lit);
  c+=vec3(.066,.054,.015)*smoothstep(.36,.76,leaf)*lit;
 }else if(M==22){
  c*=.71+.29*smoothstep(.05,.24,fract(uv.x*27.));
 }else if(M==23){
  vec2 p=pos.xz*.04+pos.y*vec2(.08,.14);
  float varStone=noise2(p*.37);
  c*=.53+noise2(p)*.44+noise2(p*3.)*.24+varStone*.26;
  c*=.87+.13*smoothstep(.03,.15,abs(fract(pos.y*.172+p.x*.34+varStone*.73)-.5));
  c=mix(c,c*vec3(.46,.69,.36),step(biome,3.1)*smoothstep(.39,.88,n.y+.41*varStone));
  c*=.82+.18*smoothstep(.02,.23,fract(pos.y*.46+noise2(p*.11)*.73));
  if(biome==8.)c=mix(c,vec3(.85,.92,.96)*light,smoothstep(.37,.85,n.y+.35*(varStone-.5)));
  if(biome==7.)c*=mix(vec3(1.),vec3(.58,.84,.49),smoothstep(.43,.83,n.y+varStone*.66));
 }
 else if(M==24){
   float ink=smoothstep(0.,.13,uv.x)*(1.-smoothstep(.87,1.,uv.x));
   outColor=vec4(.06,.067,.076,C.x*ink*(.67+noise2(pos.xz*.33)*.33));return;
 }else if(M==25){
   vec2 q=(uv-.5)*2.;
   float cloud=.64*noise2(uv*.04+C.zz)+.36*noise2(uv*.15+C.zz);
   float opacity=(1.-smoothstep(.18,.96,length(q)))*cloud;
   outColor=vec4(C.y>2.5?vec3(.41,.43,.46):C.y<.5?vec3(.85,.86,.85):C.y<1.5?vec3(.8,.67,.5):vec3(.7,.81,.87),C.x*opacity);return;
 }else if(M==26){
   // Rockfall netting, recessed drainage slots and weather-stained blocks.
   vec2 stone=vec2(uv.y*.61+floor(uv.x*1.45)*.5,uv.x*1.45);
   float moss=noise2(pos.xz*.012+pos.y*.029);
   float grain=noise2(pos.xz*.15+pos.y*.166);
   c*=.69+noise2(floor(stone)*.037)*.31+grain*.32;
   c=mix(c,c*vec3(.47,.64,.36),smoothstep(.49,.83,moss+.18*grain));
   c*=1.-.37*max(line(fract(stone.y)-.5,.033),line(fract(stone.x)-.5,.019));
   c*=1.-.38*(1.-smoothstep(.04,1.4,uv.x));
 }else if(M==27){
   vec2 xy=vec2(uv.y*2.4,uv.x*2.4);
   float net=min(abs(fract(xy.x+xy.y)-.5),abs(fract(xy.x-xy.y)-.5));
   if(net>.054)discard;
   c*=.82;
 }else if(M==28){
   float cut=abs(uv.x-.5)*2.;
   if(cut>.03+uv.y*.94)discard;
   c*=1.-uv.y*.37;
 }else if(M==35){
   vec2 panel=fract(uv*vec2(13.,4.));
   float frame=max(line(panel.x,.018),line(panel.y,.026));
   c=mix(C+vec3(.04,.15,.21)*fres,vec3(.71,.75,.74),frame*.66)+pow(spec,24.)*.35;
 }else if(M==36||M==37){
   bool lava=M==36;
   vec2 k=pos.xz*vec2(.021,.03)+vec2(0.,pos.y*.007+time*(lava?.006:.044));
   float fl=2.*noise2(k)*.65+.7*noise2(k*2.6);
   if(lava)c=mix(vec3(.19,.082,.048),vec3(1.,.16,.009),smoothstep(.26,.8,fl))+vec3(0.,.53,.22)*smoothstep(.81,1.36,fl);
   else c=mix(vec3(.21,.44,.48),vec3(.83,.907,.956),smoothstep(.32,1.44,fl)*(.61+.32*noise2(pos.xz*.036)));
 }
 if(panelWear.w>.002){
   float d=panelWear.w;
   vec2 coord=vec2(panelWear.z+.76*panelWear.x,panelWear.y);
   float grain=noise2(coord*vec2(.48,5.4));
   float scratch=noise2(coord*vec2(.28,22.)+.21*grain);
   if(M==1||M==3){
     float bare=smoothstep(.94-d*.48,1.02-d*.48,.68*grain+.45*scratch);
     c=mix(c*(1.-.52*d),vec3(.45,.44,.43)*(.46+.66*scratch),bare*smoothstep(.01,.17,d));
   }else if(M==2||M==39){
     vec2 q=coord-vec2(.85,1.);
     float crack=abs(sin(atan(q.y,q.x)*7.+length(q)*4.+grain));
     c+=vec3(.5,.56,.62)*(1.-smoothstep(.008,.08,crack))*smoothstep(.23,.55,d);
   }else if(M==14||M==4)c*=1.-.89*smoothstep(.32,.72,d);
 }
 float fog=smoothstep(.022,1.,dist/fogdist);
 if(M==20)fog*=.12;
 if(!studio&&(biome==3.||biome==7.||biome==8.)){
  float veil=smoothstep(.053,.68,dist/fogdist)*.20*(1.-smoothstep(-18.,25.,pos.y-eye.y));
  c=mix(c,horizon,veil);fog*=.94;
 }
 vec3 mist=horizon;
 if(!studio&&(biome==3.||biome==7.||biome==8.||biome==9.||biome==6.)){
  mist=mix(mist,vec3(.36,.42,.49),.27+.25*smoothstep(.017,.19,-v.y));
  fog*=.907;
  if(dist>fogdist*.82)mist=mix(mist,skyAt(-v),smoothstep(.82,1.09,dist/fogdist));
 }
 c=mix(c,mist,fog*.97);
 if(replay>0.){
  float rim=pow(1.-abs(dot(n,v)),2.);
  vec3 tintGhost=vec3(.14,.93,1.)*(.52+rim*.57)+.27*c;
  outColor=vec4(tintGhost,replay*(.46+.46*rim));return;
 }
 outColor=vec4(c,1.);
}`;
function makeAtlas(){
 let c=document.createElement('canvas');c.width=1024;c.height=1024;let a=c.getContext('2d');
 ['APEX  /  LINE','KITE   GT','FALCON  RS','STRATUS  X','POLICE','❯ ❯ ❯','❮ ❮ ❮','START   /   FINISH','01','PIT   LANE','CHECKPOINT','///  VELOCITY','APEX   MOTORSPORT','A L  -  0 1','▲  APEX','RACING   CLUB'].forEach((v,i)=>{
  let x=i%2*512,y=floor(i/2)*128;a.save();a.translate(x+256,y+66);a.font=(i==5||i==6?'1000 ':'italic 1000 ')+(i==8?118:90)+'px Arial, sans-serif';a.fillStyle='white';a.textAlign='center';a.textBaseline='middle';
  let k=min(1,486/a.measureText(v).width);a.scale(k,1);a.fillText(v,0,0);a.restore()
 });return c
}
let ridgeId=-1;
function setRidges(id){
 if(id==ridgeId)return;ridgeId=id;
 let data=new Uint8Array(2048*4),rng=randGen(72813+id),size=[.102,.079,.087,.347,.122,.087,.26,.33,.35,.323][id];
 for(let j=0;j<3;j++){
  let H=new Float32Array(2048);
  for(let scale=4;scale<=1024;scale*=2){
   let nodes=Array.from({length:scale},()=>rng()-.5);
   for(let i=0;i<H.length;i++){
    let t=i/H.length*scale,n=floor(t);H[i]+=mix(nodes[n],nodes[(n+1)%scale],ease(t-n))*.41*pow(4/scale,.54)
   }
  }
  for(let i=0;i<H.length;i++){
   let h=sat((.74+H[i]-j*.156)*size,.004,.50);
   data[i*4+j]=round(255*h/.52);if(!j)data[i*4+3]=round(255*sat(.52+5*(H[i]-H[wrap(i-8,2048)])))
  }
 }
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,2048,1,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
}
function startGL(){
 gl=glCanvas.getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
 if(!gl)throw Error('无法启用 WebGL2，请检查硬件加速或切换浏览器。');
 program=gl.createProgram();
 for(let [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  let sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(program,sh)
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);for(let k of 'eye right up fwd origin obj proj shift sky instances tint skycol horizon lightDir suncol fogdist time night wet brakes crush biome level studio opposing strip unmarked surfaceColor leaves relief labels noiseMap ridges boards replay'.split(' '))loc[k]=gl.getUniformLocation(program,k);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 let rng=randGen(262);for(let j of [0,1]){
  gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  if(j==0){atlas=true;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,makeAtlas())}
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,128,128,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:128*128},()=>rng()*255));
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.uniform1i(j?loc.noiseMap:loc.labels,j)
 }
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.uniform1i(loc.ridges,2);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.uniform1i(loc.boards,3);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE2);
 ridgeId=-1;meshes={};world=null
}
const I3=[1,0,0,0,1,0,0,0,1],zero=[0,0,0],white=[1,1,1];
function basis(h,p=0,roll=0){
 let R=[cos(h),0,-sin(h)],F=[sin(h)*cos(p),sin(p),cos(h)*cos(p)],U=cross(F,R);
 return [...add(times(R,cos(roll)),times(U,sin(roll))),...sub(times(U,cos(roll)),times(R,sin(roll))),...F]
}
function transform(m,x,y,z){return [x*m[0]+y*m[3]+z*m[6],x*m[1]+y*m[4]+z*m[7],x*m[2]+y*m[5]+z*m[8]]}
function matMul(a,b){return [...transform(a,...b.slice(0,3)),...transform(a,...b.slice(3,6)),...transform(a,...b.slice(6))]}
class Geo{
 constructor(){this.arr=[]}
 vert(p,n,c,m,u){this.arr.push(...p,...n,...c,m,...u)}
 tri(a,b,c,color,m=0){let n=unit(cross(sub(b,a),sub(c,a))),k=rgb(color);for(let v of [a,b,c])this.vert(v,n,k,m,[0,0])}
 quad(a,b,c,d,color,m=0,uv=[[0,0],[1,0],[1,1],[0,1]],nn){
  let n=unit(cross(sub(b,a),sub(d,a))),k=rgb(color),v=[a,b,c,d];for(let i of [0,1,2,0,2,3])this.vert(v[i],nn?nn[i]:n,k,m,uv[i])
 }
 box(x,y,z,w,h,l,c,m=0,theta=0){
  let C=cos(theta),S=sin(theta),pts=[];
  for(let k of [-1,1])for(let j of [-1,1])for(let i of [-1,1])pts.push([x+(w*i*C+l*k*S)*.5,y+j*h*.5,z+(l*k*C-w*i*S)*.5]);
  for(let side of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]])this.quad(...side.map(i=>pts[i]),c,m)
 }
 label(a,b,c,d,i,col=0xffffff,flip=false){
  let u=i%2*.5+.001,v=floor(i/2)*.125+.002,U=u+.498,V=v+.121;
  if(flip)[u,U]=[U,u];this.quad(a,b,c,d,col,9,[[u,v],[U,v],[U,V],[u,V]])
 }
 tube(a,b,r,c,m=0,sides=8,r2=r){
  let dir=unit(sub(b,a)),R=unit(cross(dir,abs(dir[1])<.9?[0,1,0]:[1,0,0])),U=cross(dir,R);
  let n=t=>add(times(R,cos(t)),times(U,sin(t)));
  for(let j=0;j<sides;j++){let l=n(TAU*j/sides),k=n(TAU*(j+1)/sides);
   this.quad(add(a,times(l,r)),add(a,times(k,r)),add(b,times(k,r2)),add(b,times(l,r2)),c,m,undefined,[l,k,k,l])
  }
 }
 upload(inst=null){
  if(!this.arr.length)return null;
  let vao=gl.createVertexArray(),vbo=gl.createBuffer(),ibo;
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.arr),gl.STATIC_DRAW);
  [3,3,3,1,2].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,48,[0,12,24,36,40][i])});
  if(inst){ibo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ibo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(inst),gl.STATIC_DRAW);gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,4,gl.FLOAT,false,16,0);gl.vertexAttribDivisor(5,1)}
  gl.bindVertexArray(null);return {vao,vbo,ibo,n:this.arr.length/12,cnt:inst?.length/4||0}
 }
}
function release(o){if(o){gl.deleteVertexArray(o.vao);gl.deleteBuffer(o.vbo);if(o.ibo)gl.deleteBuffer(o.ibo)}}
function draw(mesh,origin=zero,obj=I3,tint=white){
 if(!mesh)return;gl.uniform3fv(loc.origin,origin);gl.uniformMatrix3fv(loc.obj,false,obj);gl.uniform3fv(loc.tint,tint);gl.bindVertexArray(mesh.vao);gl.uniform1i(loc.instances,!!mesh.cnt);
 if(mesh.cnt)gl.drawArraysInstanced(gl.TRIANGLES,0,mesh.n,mesh.cnt);else gl.drawArrays(gl.TRIANGLES,0,mesh.n)
}
function camera(from,to,fov,roll=0){
 eye=from;forward=unit(sub(to,from));sideVec=unit(cross([0,1,0],forward));upVec=cross(forward,sideVec);
 if(roll){sideVec=add(times(sideVec,cos(roll)),times(upVec,sin(roll)));upVec=cross(forward,sideVec)}
 aspect=W/H;zoom=1/Math.tan(fov*PI/360);
 gl.uniform3fv(loc.eye,eye);gl.uniform3fv(loc.right,sideVec);gl.uniform3fv(loc.fwd,forward);gl.uniform3fv(loc.up,upVec);gl.uniform2f(loc.proj,zoom/aspect,zoom)
}
function visible(p,r=4){
 let v=sub(p,eye),z=dot(v,forward);return z>-r&&z<range+r&&abs(dot(v,sideVec))<z*aspect/zoom+r*1.8&&abs(dot(v,upVec))<z/zoom+r*1.5
}
