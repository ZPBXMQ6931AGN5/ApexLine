process.chdir(require('node:path').resolve(__dirname, '../src'));
const fs=require('fs');
let src=['core','handling','dynamics','physics','pass','engineering','tracks','traffic','trial','routes'].map(k=>fs.readFileSync(k+'.js','utf8')).join('\n');
eval(src+`
function runGrid( id,diff,seconds,mode,high){
 let c=high?makeCar(1,'m4','g9'):makeCar();
 if(high){fit(c,'b1');fit(c,'u1');c.drive='AWD';fit(c,'tyre1');c.t.width=265}
 let r=raceCreate(c,id,mode,diff,false,{...assists,brake:true}),m=r.me,grid=r.field.slice(1);
 m.inp.gas=1;r.countdown=0;
 let events=[],top=0,around=[],orig=bump;bump=(a,b,ds)=>{
  let bot=a.kind=='ai'?a:b.kind=='ai'?b:null;
  let old=bot?.damage.body||0;
  if(process.env.DETAIL&&bot&&Math.abs(ds)<5&&abs(a.x-b.x)<2.6){
    let o=a==bot?b:a,p=r.road.sample(bot.s);
    var info=[r.time,bot.seq,bot.s,p.w,p.k*1000,p.apron?.id||0,bot.v,bot.limit,bot.x,bot.target,bot.h*100,o.kind,o.dir||o.seq,roadGap(bot.s,o.s,r.road.len),o.x,o.v,o.goal||o.target||0].map(n=>typeof n==='number'?n.toFixed(2):n).join(' ')
  }
  orig(a,b,ds,r.time);if(info&&(bot.damage.body||0)-old>1)console.log(info)
  if(bot&&(bot.damage.body||0)-old>3)events.push((a.kind==='ai'?b.kind:a.kind)+'@'+round(bot.s)+'/'+bot.seq)
 };
 for(let i=0;i<seconds*100&&!grid.every(b=>b.finished||!b.alive);i++){
  if(r.over){r.over='';m.finished=true;m.removed=true;m.alive=false}
  if(process.env.FOLLOW&&i%12===0){let b=grid[+process.env.FOLLOW];if(abs(b.s-Number(process.env.AT))<65)console.log([b.s,b.v,b.limit,b.x,b.target,b.yaw,b.h, ...r.traffic.filter(o=>abs(roadGap(b.s,o.s,r.road.len))<100).flatMap(o=>[roadGap(b.s,o.s,r.road.len),o.x,o.v*o.dir])].map(n=>Number(n).toFixed(2)).join(' '))}
  tick(r);top=max(top,...grid.map(b=>b.v))
  if(i%15000==14999)around.push([round(m.s),...grid.map(b=>round(b.s))].join(','));
 }
 if(process.env.EXTRA){for(let b of r.drivers){console.log(b.kind,b.seq,round(b.s),b.x.toFixed(1),round(b.v),round(b.limit),b.wait,b.stall,round(b.temp),round(b.soc*100),round(b.damage.eng||0));}
 for(let b of r.traffic)if(abs(roadGap(grid[0].s,b.s,r.road.len))<70)console.log('civil',b.dir,round(b.s),round(b.v),b.x.toFixed(1),b.goal.toFixed(1))}
 bump=orig;
 console.log(id,diff,mode,'player',round(m.s),round(m.done),'ai',grid.map(b=>(b.finished?'F'+round(b.done):b.alive?round(b.s):'X'+round(b.s))+'/'+round(b.damage.body||0)).join(' '),'peak',round(3.6*top),'contacts',events.length,events.slice(0,10).join(','),process.env.TRACE?around.join(' '):'')
}
for(let id of process.argv.slice(2).map(Number))runGrid(id,Number(process.env.D??3),Number(process.env.T??920),process.env.MODE||'single',!process.env.LOW)
`)
