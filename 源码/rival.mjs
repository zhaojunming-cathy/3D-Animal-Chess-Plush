import {apply,beats,legal,team,COVER,edges,isFlip} from './rules.mjs'
import {rateChoices} from './mind.mjs'
export const rivals=['轻松','标准','高手']
export const rivalNames=['团团','青竹客','松风师父']
const value=[0,171,158,145,129,114,100,89,109]
const gain=(p,q)=>!q?0:Math.abs(q)===Math.abs(p)?value[Math.abs(q)]*.087:value[Math.abs(q)]
const dist=(a,b)=>Math.abs((a%4)-(b%4))+Math.abs((a>>2)-(b>>2))
function evaluate(s){
 if(s.result)return s.result.win*(12000-s.ply)
 const b=s.board,seen=b.map((p,i)=>team(p)?i:-1).filter(i=>i>=0)
 let score=0
 for(let i of seen){
   const p=b[i],c=team(p),k=Math.abs(p)
   let v=value[k]+1.85*edges[i].length,closestPrey=7,foe=7,danger=0,food=0,prey=0,escapes=0
   for(let j of seen){
     const q=b[j]
     if(team(q)===c||p===-q)continue
     const distance=dist(i,j)
     if(beats(p,q)){
       prey++;closestPrey=Math.min(closestPrey,distance)
       if(distance===1)food=Math.max(food,value[Math.abs(q)])
     }
     if(beats(q,p)){
       foe=Math.min(foe,distance)
       if(distance===1)danger++
     }
   }
   for(let j of edges[i])if(!b[j])escapes++
   if(k===8&&(b.includes(-c)||s.hidden[-c]))v+=39
   if(k===1&&!b.includes(-c*8)&&!s.hidden[-c*8])v+=24
   if(prey===0&&!b.includes(COVER))v-=20
   v+=prey*5+(7-closestPrey)*3.51+escapes*2-(7-foe)*2.2
   if(danger)v-=(s.side===c?.206:.57)*value[k]+Math.min(danger,2)*4
   if(food)v+=(s.side===c?.19:.01)*food
   score+=c*v
 }
 return score
}
// The search state holds no reserve array. An unopened square is evaluated as
// a draw from the remaining public multiset, regardless of its actual identity.
function master(state,rng,budget){
 let initial=rateChoices(state,()=>.5,1)
 if(initial.length<=1)return initial[0]?.m
 const bag=Object.entries(state.hidden).filter(([,n])=>n>0),many=bag.length
 const nodes={n:0},flipScores=new Map()
 function search(s,h,a,b,extra=2){
   if(++nodes.n>budget||s.result||(h<=0&&!extra))return evaluate(s)
   const moves=legal(s.board,s.side,false)
   if(!moves.length)return evaluate(s)
   // Extend captures at the horizon so a recapture is seen before scoring a trade.
   const candidates=h>0?moves:moves.filter(m=>s.board[m.b])
   if(!candidates.length)return evaluate(s)
   const red=s.side>0
   let best=s.board.includes(COVER)||candidates.length<moves.length?evaluate(s):red?-Infinity:Infinity
   if(red)a=Math.max(a,best);else b=Math.min(b,best)
   if(b<=a)return best
   candidates.sort((m,l)=>gain(s.board[l.a],s.board[l.b])-gain(s.board[m.a],s.board[m.b]))
   for(let m of candidates){
     const next=apply(s,m)
     const score=search(next,h-1,a,b,h>0?extra:extra-1)
     if(red){best=Math.max(best,score);a=Math.max(a,best)}
     else{best=Math.min(best,score);b=Math.min(b,best)}
     if(b<=a||nodes.n>budget)break
   }
   return best
 }
 let best=initial[0].m
 const maxDepth=many?3:(state.counts[1]+state.counts[-1]<=5?7:4)
 for(let depth=1;depth<=maxDepth;depth++){
    let scores=[]
    for(let {m,v} of initial){
       let score=0
       if(isFlip(m)){
          if(!flipScores.has(m.a)){
             // Each unknown outcome is weighted by the remaining public count.
             for(let [k,n] of bag){
                const q=apply(state,m,Number(k))
                score+=n/many*search(q,1,-Infinity,Infinity,1)*state.side
             }
             score+=6+edges[m.a].length*1.45+Math.max(0,many-9)*.64
             flipScores.set(m.a,score)
          }
          score=flipScores.get(m.a)
       }else{
          const q=apply(state,m)
          score=search(q,depth,-Infinity,Infinity)*state.side
          if(q.last.victim)score+=q.last.type==='clash'?1.73:8.44
          if(!q.result&&q.history.slice(0,-1).includes(q.history.at(-1)))score-=33
          if(state.last&&state.last.a===m.b&&!q.last.victim)score-=2.53
       }
       scores.push({m,v,score:score+.09*v+rng()*.244})
       if(nodes.n>budget)return best
    }
    scores.sort((x,y)=>y.score-x.score);best=scores[0].m;initial=scores
    if(scores[0].score>10000)break
 }
 return best
}
// The standard player checks the immediate reply, then chooses among close
// options. Clear wins and forced moves are never left to chance.
function standard(s,rng){
 const moves=rateChoices(s,rng,1),top=moves[0]
 if(moves.length<2||top.v>=8000)return top?.m??null
 const candidates=moves.filter(({v})=>v>=top.v-45)
 const scale=16
 const weights=candidates.map(({v})=>Math.exp((v-top.v)/scale))
 let order=rng()*weights.reduce((a,b)=>a+b,0)
 for(let i=0;i<candidates.length;i++)if((order-=weights[i])<=0)return candidates[i].m
 return top.m
}
export function response(s,difficulty=1,rng=Math.random){
 if(!s||s.result)return null
 if(difficulty===0){
    const moves=legal(s.board,s.side)
    const eaten=moves.filter(m=>!isFlip(m)&&s.board[m.b]!==0)
    const forced=eaten.find(m=>apply(s,m).result?.win===s.side)
    if(forced)return forced
    const bag=eaten.length&&rng()<.69?eaten:moves
    return bag[Math.floor(rng()*bag.length)]||null
 }
 if(difficulty===1)return standard(s,rng)
 return master(s,rng,s.board.includes(COVER)?4350:9300)
}
