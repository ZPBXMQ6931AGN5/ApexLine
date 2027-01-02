process.chdir(require('node:path').resolve(__dirname, '../src'));
const fs=require('node:fs'),assert=require('node:assert/strict');
let lang=0,words=[],english=()=>lang===1,Path2D=class{};
const ctxProxy=new Proxy({fillText(s){words.push(s)}},{get:(obj,k)=>obj[k]||(()=>{})});
const document={createElement:()=>({getContext:()=>ctxProxy}),getElementById:()=>({getContext:()=>ctxProxy})};
eval(['core','handling','dynamics','physics','pass','engineering','tracks','render','cars','districts','signs','landscape','scenery','world'].map(k=>fs.readFileSync(k+'.js','utf8')).join('\n')+`
let meshesChecked=0;
Geo.prototype.upload=function(ins){
 assert(this.arr.every(Number.isFinite)&&(!ins||ins.every(Number.isFinite)),'non-finite mesh');
 meshesChecked++;return {}
};
interiorGeo();rimGeo();
let cnt=0,features=new Set(),stack=0,letters=0,entries=0,sections=0;
for(let road of roads){
 let field=groundField(road),plan=field.plan;
 let samples=new Set([0,road.pts.length-35,...road.forks.flatMap(f=>[f.i-16,f.j-16]),...road.spans.map(b=>max(0,round(b[1]/road.seg)-5))]);
 for(let n of samples)sector(road,n,min(n+34,road.pts.length),field);
 for(let t of [...field.lots.values()].flat()){
  features.add(t.model);cnt++;
  assert(field.clear(t.x,t.z,t.r));
  let g=new Geo();buildSite(g,t);assert(g.arr.length&&g.arr.every(Number.isFinite));
  for(let i=0;i<g.arr.length;i+=12)assert(hypot(g.arr[i]-t.x,g.arr[i+2]-t.z)<=t.r+.01,t.model)
 }
 let all=[...plan.at];stack+=all.length+plan.access.size+plan.portals.size;
 let bounds=[];
 for(let f of plan.sheets.values()){
  assert(f.uv.flat().every(v=>v>=0&&v<=1));
  for(let o of bounds)assert(f.x>=o.x+o.w||f.y>=o.y+o.h||f.x+f.w<=o.x||f.y+f.h<=o.y);
  bounds.push(f)
 }
 for(lang of [0,1]){
  words=[];let cnv=printBoards(plan);assert(cnv.height<=2048&&words.length>0);
  assert(!words.some(t=>/undefined|NaN/.test(String(t))));
  if(lang)assert(!words.some(t=>/[\u3400-\u9fff]/.test(String(t))));
  letters+=words.length
 }
 for(let f of road.forks){
  let a=all.filter(([i,e])=>e.fork===f);assert.equal(a.length,2);
  assert.equal(a.filter(([i,e])=>e.early).length,1);
  for(let [i,e] of a){
   assert.equal(e.dir,f.side);assert.equal(e.branch.args[2],f.side);
   assert.equal(e.branch.args[1],gazetteer[road.id][2][f.id-1][1]);
   assert(abs((f.i-i)*road.seg-e.dist)<=5);entries++
  }
  assert(plan.access.has(f.i+43)&&plan.access.has(f.j-41))
 }
 for(let [i,e] of plan.paint){
  let p=road.pt(i),ext=max(p.L,p.R),w=min(ext*.5+.05,2.65);
  assert(p.apron&&p.apron.side==e.f.side&&w+1.03<ext-.13,'paint '+road.id+' / '+ext)
 }
 for(let [k,s,e] of road.spans)if(k=='T')assert.equal(plan.portals.get(ceil(s/road.seg)).args[2],e-s);
 if(passes[road.id])for(let j of [0,1,2]){
  let run=sectorRoad(road,j),test=wayPlan(run),active=([i])=>i*road.seg>=run.start&&i*road.seg<=run.end;
  assert([...test.at].filter(active).length>=4);
  for(let [i,e] of all.filter(active))if(e.f?.role=='warning'&&e.f.args[0].startsWith('pin'))assert([...test.at].some(([k,u])=>abs(k-i)<16&&u.f?.args[0]===e.f.args[0]));
  sections++
 }
}
console.log('OK generated meshes',meshesChecked,'signs',stack,'exit panels',entries,'run sections',sections,'sign text fields',letters,'landmark groups',cnt,'kinds',features.size);
`);
