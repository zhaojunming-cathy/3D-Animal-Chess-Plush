import {apply,legal,team,COVER,edges,TYPE,isFlip,beats} from './rules.mjs'
const distance=(i,j)=>Math.abs(i%4-j%4)+Math.abs((i>>2)-(j>>2))
function position(s){
 // Positive is good for red. A piece at immediate risk is worth less but still matters.
 if(s.result)return s.result.win*(9000-s.ply)
 const {board,counts,side}=s
 let val=105*(counts[1]-counts[-1])
 for(let i=0;i<16;i++){
  const p=board[i],a=team(p)
  if(!a)continue
  let prey=10,foe=10,threat=0,exits=0,canTake=false
  for(let j=0;j<16;j++){
   const q=board[j]
   if(team(q)!==-a)continue
   const d=distance(i,j)
   if(beats(p,q)&&p!==-q)prey=Math.min(prey,d)
   if(beats(q,p)&&p!==-q)foe=Math.min(foe,d)
  }
  for(let j of edges[i]){
    const q=board[j]
    if(!q)exits++
    if(q===-p)threat++
    if(beats(p,q)&&p!==-q)canTake=true
  }
  val+=a*(edges[i].length*1.15+exits*1.06+Math.max(0,7-prey)*1.9-Math.max(0,6-foe)*1.42)
  if(foe===1)val-=a*(a===side?12:54)
  if(canTake&&side===a)val+=a*11
  if(threat&&side!==a)val-=a*2.7
 }
 return val
}
function tactical(s,depth,alpha,beta){
 if(s.result||depth<1)return position(s)
 let acts=legal(s.board,s.side,false)
 const mayFlip=s.board.includes(COVER)
 if(!acts.length)return position(s)
 acts.sort((m,n)=>Math.abs(s.board[n.b])-Math.abs(s.board[m.b]))
 let best=mayFlip?position(s):-s.side*1e6
 for(const m of acts){
    const next=apply(s,m)
    const v=tactical(next,depth-1,alpha,beta)
    if(s.side===1){
      best=Math.max(best,v);alpha=Math.max(alpha,best)
    }else{
      best=Math.min(best,v);beta=Math.min(beta,best)
    }
    if(alpha>=beta)break
 }
 return best
}
export function rateChoices(s,rng=Math.random,limit=4){
 if(s.result)return []
 const list=legal(s.board,s.side),eggs=list.filter(isFlip).length
 const bag=Object.entries(s.hidden).filter(([,n])=>n>0)
 const depth=eggs?1:Math.min(limit,(s.counts[1]+s.counts[-1])<7?4:2)
 const ranks=[]
 for(const m of list){
   let v=0
   if(isFlip(m)){
     // No access to cell identities. We average every kind still in the bag.
     for(const [code,n] of bag){
       const opened=apply(s,m,Number(code))
       v+=n/eggs*tactical(opened,1,-Infinity,Infinity)*s.side
     }
     v+=6.1+edges[m.a].length*1.34
     if(eggs>10)v+=5
     v+=rng()*4.3
   }else{
     const after=apply(s,m)
     v=tactical(after,depth,-Infinity,Infinity)*s.side
     if(after.last.type==='take'||after.last.type==='upset')v+=10.2
     if(after.last.type==='upset')v+=5
     if(after.last.type==='clash')v+=s.counts[s.side]>s.counts[-s.side]?9:1.54
     if(after.last.type==='walk'&&!after.result){
       if(after.history.slice(0,-1).includes(after.history.at(-1)))v-=26
       if(s.last&&m.b===s.last.a)v-=.87
     }
     v+=rng()*2.08
   }
   ranks.push({m,v})
 }
 return ranks.sort((a,b)=>b.v-a.v)
}
export function decide(s,rng=Math.random){return rateChoices(s,rng)[0]?.m??null}
