// Offline content generation. Every diagram is solved against the actual chapter opponent.
// Distinct, open-information positions, no guesses. Deterministic seed and tie breaking.
import {resolve,initial,position,can,beats,legal,edges,validate,DECK,TYPE} from '../源码/rules.mjs'
import {solve,advance,reply,levelStatus} from '../源码/levels.mjs'
import {writeFileSync} from 'node:fs'
const data=[],seen=new Set()
let seed=346121
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const int=n=>Math.floor(rand()*n),pick=a=>a[int(a.length)]
function mix(a){
 const c=a.slice()
 for(let i=c.length-1;i>0;i--){const j=int(i+1);[c[i],c[j]]=[c[j],c[i]]}
 return c
}
function make(index){
 const first=['reach','duel','clean','pair','trade','guard','sweep'][index%7],id=1001+index
 const intended=2+((index*13+Math.floor(index/9))%3)
 for(let n=0;n<1600;n++){
   const red=mix(TYPE).slice(0,3+int(2)),teal=mix(TYPE).slice(0,3+int(2))
   let a=red[0],b=teal[0]
   if(first==='duel'){
      const real=teal.find(q=>a!==q&&beats(a,-q))
      if(!real)continue
      b=real
   }else if(first==='trade'){
      const both=red.find(k=>teal.includes(k))
      if(!both)continue
      a=both;b=0
   }else if(first==='guard')b=2
   else if(first==='pair'){a=teal[0];b=teal[1]}
   else if(first==='clean'){a=2;b=0}
   else if(first==='sweep'){a=0;b=0;teal.length=3}
   const grid=mix([...red,...teal.map(k=>-k),...Array(16-red.length-teal.length).fill(0)])
   if(first==='reach')b=pick(grid.map((x,i)=>x===0?i:-1).filter(x=>x>=0))
   const deal=position(grid),s=initial(deal)
   if(!legal(grid,1).length||!legal(grid,-1).length||seen.has(grid.join()))continue
   const l={id,type:first,deal,first:a,second:b,limit:6}
   const route=solve(s,l,320)
   if(!route||route.length>5||route.length<2||n<12&&route.length<Math.min(intended,3)||first==='sweep'&&route.length<3)continue
   l.limit=route.length+1
   let state=s
   for(let act of route){
      state=advance(state,act,deal,l)
      if(!state.result)state=advance(state,reply(state,l),deal,l)
   }
   if(state.result?.win!==1)throw Error(index+' solution did not replay')
   seen.add(grid.join())
   return [grid,first,a,b,route.map(m=>[m.a,m.b])]
 }
 throw Error('Could not find a puzzle '+id)
}
for(let i=0;i<366;i++){
 data.push(make(i))
 if(i%25===0)console.log('solved',i+1)
}
writeFileSync(new URL('../源码/daily-bank.mjs',import.meta.url),'// Solved and replay-verified open diagrams. Source: 工具/每日出题.mjs\nexport const bank=[\n'+data.map(d=>' '+JSON.stringify(d)).join(',\n')+'\n]\n')
console.log('Verified',data.length,'distinct puzzles and solutions')
