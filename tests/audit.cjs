process.chdir(require('node:path').resolve(__dirname, '../src'));
const fs=require('node:fs'),assert=require('node:assert/strict'),document={getElementById:()=>({getContext:()=>({})})};
eval(['core','handling','dynamics','physics','pass','engineering','tracks','render','cars','districts','signs','landscape','scenery','world'].map(k=>fs.readFileSync(k+'.js','utf8')).join('\n')+`
let vertCount=0,instances=0,sections=0;
Geo.prototype.upload=function(inst){
 if(inst){assert(inst.every(Number.isFinite));instances+=inst.length/4}
 assert(this.arr.every(Number.isFinite));vertCount+=this.arr.length/12;return null
};
let minClear=Infinity;
for(let r of roads){
 let field=groundField(r),t=performance.now();
 for(let i=0;i<r.pts.length;i+=32){
  sector(r,i,min(i+32,r.pts.length),field);sections++
 }
 let clearance=Infinity;
 for(let p of r.pts)for(let a of p.alt?[p,p.alt]:[p]){
  for(let x of [-a.w-verge-a.L,-a.w,-1,0,1,a.w,a.w+verge+a.R]){
   let gap=a.y-a.bank*x-field.ground(a.x+cos(a.h)*x,a.z-sin(a.h)*x);
   assert(gap>=1.69,'terrain '+r.id+' s='+a.s+' d='+gap);clearance=min(clearance,gap)
  }
 }
 minClear=min(minClear,clearance);
 console.log('layout',r.id,'clearance',clearance.toFixed(2),'ms',round(performance.now()-t))
}
console.log('OK',sections,vertCount,instances,minClear)
`)
