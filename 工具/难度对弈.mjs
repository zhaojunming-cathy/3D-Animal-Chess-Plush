// Paired tests. Keep deals and random streams the same, then swap the players.
// Each policy sees only public information. There is no private solution in the test.
import {root} from '../源码/packages.mjs'
import {initial,opening,resolve,can,legal,apply,isFlip} from '../源码/rules.mjs'
import {response,rivals} from '../源码/rival.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.chdir(root)
const random=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const groups=[['暗棋',24],['明棋',8],['中盘',16]]
const seed0=Number(process.env.TOURNEY_SEED)||735101
const pairings=[[1,0],[2,0],[2,1]]
const table=[]
const hash=createHash('sha256')
for(let f of ['rules','mind','rival'])hash.update(readFileSync('源码/'+f+'.mjs'))
const result={source:hash.digest('hex'),seed:seed0,groups,opponents:rivals,table}
const filename='检查/难度对弈-'+seed0+'.json'
function prepare(tag,i){
 const seed=(seed0+i*812817+tag*251501)>>>0,rng=random(seed)
 const d=opening(tag===1?'open':'ai',rng)
 let s=initial(d)
 if(tag===2){
    for(let ply=0;ply<11+i%17&&!s.result;ply++){
       const choices=legal(s.board,s.side)
       const covers=choices.filter(isFlip)
       const takes=choices.filter(m=>!isFlip(m)&&s.board[m.b])
       const bag=takes.length&&rng()<.62?takes:covers.length&&rng()<.82?covers:choices
       s=resolve(s,bag[Math.floor(rng()*bag.length)],d)
    }
 }
 assert.ok(!s.result)
 return {s,d,seed}
}
function run(start,strong,other,colour){
 const stream=rivals.map((_,i)=>random(start.seed+4357303*i))
 let s=start.s
 const time=[0,0,0],count=[0,0,0]
 while(!s.result){
    const k=s.side===colour?strong:other
    const t=performance.now()
    const input=JSON.stringify(s)
    assert.ok(!('reserve' in s))
    const m=response(s,k,stream[k])
    time[k]+=performance.now()-t;count[k]++
    assert.ok(can(s,m))
    assert.equal(input,JSON.stringify(s))
    s=resolve(s,m,start.d)
    assert.ok(s.ply<=920)
 }
 return {result:s.result.win*colour,why:s.result.why,plies:s.ply-start.s.ply,count,time}
}
for(const [strong,other] of pairings){
   const row={pair:[strong,other],name:rivals[strong]+'对'+rivals[other],n:0,w:0,d:0,l:0,plies:0,byGroup:{},bySide:{},reasons:{},turns:[0,0,0],ms:[0,0,0]}
   table.push(row)
   for(const [g,[name,n]] of groups.entries()){
     for(let i=0;i<n;i++){
       const sample=prepare(g,i)
       for(let side of [1,-1]){
         const {result:score,why,plies,count,time}=run(sample,strong,other,side)
         const index=score>0?'w':score<0?'l':'d'
         row.n++;row[index]++;row.plies+=plies
         for(let v of [row.byGroup[name]??={w:0,d:0,l:0},row.bySide[side]??={w:0,d:0,l:0}])v[index]++
         row.reasons[why]=(row.reasons[why]||0)+1
         for(let i=0;i<3;i++){row.turns[i]+=count[i];row.ms[i]+=time[i]}
       }
       if(i%6===5)console.log(row.name,name,row.n,'games · W D L',row.w,row.d,row.l)
     }
     row.points=(row.w+row.d*.5)/row.n
     writeFileSync(filename,JSON.stringify(result,null,2))
     console.log('Group',name,row.byGroup[name])
   }
   assert.equal(row.n,96)
}
console.log('Completed',table.reduce((n,x)=>n+x.n,0),'games and',table.reduce((n,x)=>n+x.plies,0),'plies')
for(let row of table)console.log(row.name,row.w,row.d,row.l,(row.points*100).toFixed(2)+'%')
if(!table.every(x=>x.points>.5)){console.warn('Review the difficulty curve');process.exitCode=1}
