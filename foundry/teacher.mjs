import {withCity} from './engine.mjs'
import {readFileSync,appendFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
const designs=['P','RRRC','ICIC','RICR','RCSF','IIIR','CCCR','','RRRR','IIII']
const tools={P:'NUCLEARPOWER',R:'RESIDENTIAL',C:'COMMERCIAL',I:'INDUSTRIAL',S:'POLICESTATION',F:'FIRESTATION',W:'WIRE',T:'ROAD'}
const dirs=[[0,1],[1,0],[0,-1],[-1,0]]
function layout(s){
 const blocked=Array.from({length:121},()=>new Int32Array(101))
 for(let x=0;x<120;x++)for(let y=0;y<100;y++){
  const n=s.getTile(x,y)&1023
  blocked[x+1][y+1]=blocked[x][y+1]+blocked[x+1][y]-blocked[x][y]+Number(n!==0&&(n<21||n>43))
 }
 function clear(x,y){return x>0&&y>0&&x<111&&y<91&&blocked[x+8][y+8]-blocked[x][y+8]-blocked[x+8][y]+blocked[x][y]===0}
 let best,high=-1
 for(let x=6;x<111;x+=2)for(let y=6;y<91;y+=2){
  if(!clear(x,y))continue
  let weight=0
  for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)if(clear(x+a*7,y+b*7))weight+=1/(1+a*a+b*b)
  weight-=Math.hypot(x-56,y-46)/300
  if(weight>high){best=[x,y];high=weight}
 }
 if(!best)throw Error('no site')
 const q=[best],seen=new Set([best.join()]);let cells=[]
 for(let i=0;i<q.length;i++){
  const [x,y]=q[i]
  cells.push({x,y})
  for(const [a,b] of dirs){
   const t=[x+a*7,y+b*7]
   if(clear(...t)&&!seen.has(t.join())){q.push(t);seen.add(t.join())}
  }
 }
 return cells
}
function init(s,e,seed,sites){
 return {s,e,seed,sites,year:0,n:0,power:0,counts:{R:0,C:0,I:0,S:0,F:0},min:s.totalFunds,logs:[],origin:s.cityTime}
}
function build(g,j){
 let {s,e,sites}=g
 function put(t,x,y){return s.doTool(e.EditingTool['TOOL_'+tools[t]],x,y).value===1}
 let design=designs[j]
 if(!design)return 'save'
 const isP=j===0
 if(g.n>=sites.length||s.totalFunds<(isP?5300:j===4?1800:820))return 'blocked'
 const {x,y}=sites[g.n]
 if(isP){
  if(!put('P',x+2,y+2))return 'failed'
  g.power++
  for(let a=1;a<=6;a++){if(a>4){put('W',x+a,y+2);put('W',x+2,y+a)}}
 }else{
  for(let i=0;i<4;i++){
   const k=design[i]
   if(put(k,x+2+3*(i%2),y+2+3*(i>>1)))g.counts[k]++
  }
 }
 for(let a=0;a<=7;a++)for(const [u,v] of [[a,0],[a,7],[0,a],[7,a]]){
  const m=s.getTile(x+u,y+v)&1023
  if(m<64)put('T',x+u,y+v)
 }
 for(const [a,b] of dirs){
  if(!sites.slice(0,g.n).some(z=>z.x===x+7*a&&z.y===y+7*b))continue
  put('W',x+(a===0?2:a>0?7:0),y+(b===0?2:b>0?7:0))
 }
 g.n++
 return design
}
function state(g){
 const {s}=g
 return {year:g.year,cash:s.totalFunds,pop:s.cityPop,score:s.cityScore,tax:s.cityTax,plants:g.power,off:s.unpoweredZoneCount,on:s.poweredZoneCount,crime:s.crimeAverage,blocks:g.n,slots:g.sites.length-g.n,z:{...g.counts},demand:[s.resValve,s.comValve,s.indValve],min:g.min}
}
function snap(g){
 const b=Buffer.alloc(24000)
 for(let y=0;y<100;y++)for(let x=0;x<120;x++)b.writeUInt16LE(g.s.getTile(x,y)&65535,2*(y*120+x))
 appendFileSync('tiles.bin',b)
}
function step(g,[j,t],record=false){
 const {s}=g
 const before=state(g)
 const built=build(g,j),cost=before.cash-s.totalFunds
 s.setCityTax(t);s.setPasses(48)
 for(let i=0;i<16;i++){s.simTick();if(record&&i%4===3)snap(g)}
 g.year++;g.min=Math.min(g.min,s.totalFunds)
 if(s.cityTime-g.origin!==48*g.year)throw Error('clock')
 g.logs.push({before,j,t,built,cost})
}
function coach(g,p){
 const {year:y,power,n,s}=g
 if(!power)return [0,p.rate]
 let k=p.seq[(y-1)%p.seq.length]
 if(p.service&&y===p.service)k=4
 if(s.unpoweredZoneCount>3&&power<3)k=0
 let t=p.rate
 if(p.flex)t=s.totalFunds>9000?3:s.totalFunds>4000?5:8
 if(y>=p.ease)t=0
 if(s.totalFunds<2400||y>=p.stop)k=7
 return [k,t]
}
function result(g){return {seed:g.seed,map:g.s.generatedCitySeed,center:g.sites[0],end:state(g),logs:g.logs}}
async function search(r){
 return withCity('',r.seed,(s,e)=>{
  const sites=layout(s),mem=new Uint8Array(globalThis.simMemory.buffer),copy=mem.slice(),out=[]
  for(const p of r.plans){
   const g=init(s,e,r.seed,sites)
   if(r.record)snap(g)
   for(let y=0;y<30;y++)step(g,Array.isArray(p)?p[y]:coach(g,p),r.record)
   out.push(result(g))
   mem.set(copy)
  }
  return out
 })
}
if(process.argv[3]==='play'){
 const reader=createInterface({input:process.stdin})
 let cities=[]
 for await(const line of reader){
  const x=JSON.parse(line)
  if(x.seeds){for(const seed of x.seeds)cities.push(await withCity('',seed,(s,e)=>init(s,e,seed,layout(s))))}
  else cities.forEach((g,i)=>step(g,x[i]))
  console.log(JSON.stringify(cities[0].year===30?cities.map(result):cities.map(state)))
  if(cities[0].year===30)break
 }
}else{
 const out=[]
 for(const r of JSON.parse(readFileSync(0,'utf8')))out.push(await search(r))
 console.log(JSON.stringify(out))
}
