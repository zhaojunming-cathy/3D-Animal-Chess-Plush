import assert from 'node:assert/strict'
import {COVER,TYPE,DECK,SHORT,opening,initial,legal,team,edges,validate,can,resolve,apply,position,beats,savedDeal,OPENINGS,choices,describe} from './rules.mjs'
import {LEVELS,advance,reply,levelStatus,goalText,notation,solve} from './levels.mjs'
import {decide} from './mind.mjs'
import {paths} from './paths.mjs'
let seed=985341891
const rng=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const unique=deal=>{
 let codes=deal.grid.map((p,i)=>p===COVER?deal.reserve[i]:p).filter(Boolean)
 assert.equal(new Set(codes).size,codes.length)
 return codes.sort((a,b)=>a-b)
}
const deck=[1,2,3,4,5,6,7,8,-1,-2,-3,-4,-5,-6,-7,-8].sort((a,b)=>a-b)
assert.deepEqual([...DECK].sort((a,b)=>a-b),deck)
assert.deepEqual(OPENINGS,['welcome','ai','duo','open','pair','lesson'])
for(let i=0;i<60;i++){
  const d=opening('lesson',rng)
  assert.equal(d.reserve[13],2)
  assert.equal(d.reserve[14],-3)
  const a=resolve(initial(d),{a:13,b:13},d)
  const b=resolve(a,{a:14,b:14},d)
  const c=resolve(b,{a:13,b:14},d)
  assert.equal(c.board[14],2);assert.equal(c.board[13],0)
  assert.equal(c.side,-1);assert.equal(c.counts[-1],7)
}
for(let m of OPENINGS){
 const x=opening(m,rng)
 assert.deepEqual(unique(x),deck)
 assert.deepEqual(validate(x,true),[])
 assert.deepEqual(savedDeal(m,x.reserve),x)
 assert.equal(initial(x).counts[1],8)
 assert.equal(initial(x).counts[-1],8)
}
let bad=opening('ai',rng)
bad.reserve[7]=bad.reserve[4]
assert.throws(()=>initial(bad))
bad=opening('welcome')
bad.reserve[2]=bad.grid[1]
assert.throws(()=>initial(bad))
for(let a of DECK)for(let b of DECK.concat([0,9])){
 let x=Math.abs(a),y=Math.abs(b)
 let ok=(x===8&&y===1)||(x<=y&&!(x===1&&y===8))
 assert.equal(beats(a,b),ok&&team(a)*team(b)===-1)
}
for(const p of DECK){
 for(let i=0;i<16;i++){
   const a=Array(16).fill(0);a[i]=p
   const moves=choices(a,i,team(p))
   assert.equal(moves.length,4-(+(i%4===0||i%4===3))-(+(i<4||i>11)))
   for(let m of moves)assert.equal(Math.abs(m.b%4-i%4)+Math.abs((m.b>>2)-(i>>2)),1)
 }
}
console.log('PASS 6 full openings, no duplicates, 160 rank comparisons, 256 move origins, colour and edge cases')
const samples=Array(16).fill(0)
for(let j=0;j<10000;j++){
 const d=opening('ai',rng)
 validate(d,true);assert.deepEqual(unique(d),deck)
 samples[d.reserve.indexOf(-1)]++
}
assert(samples.every(n=>n>375&&n<815))
console.log('PASS 10000 shuffles with exactly one of each rank per colour')
const count={};let actions=0,bWins=0
for(let j=0;j<480;j++){
 let m=OPENINGS[j%OPENINGS.length],deal=opening(m,rng),s=initial(deal)
 while(!s.result){
    const moves=legal(s.board,s.side)
    const a=j<6?decide(s,rng):moves[Math.floor(moves.length*rng())]
    assert(a);assert(can(s,a))
    const p=s
    s=resolve(p,a,deal)
    actions++
    assert.equal(p.side,-s.side);assert.equal(s.ply,p.ply+1)
    assert(s.ply<820)
    count[s.last.type]=(count[s.last.type]||0)+1
    const live=s.board.map((v,i)=>v===COVER?deal.reserve[i]:v).filter(Boolean)
    assert.equal(live.length,new Set(live).size)
    for(let side of [-1,1])assert.equal(s.counts[side],live.filter(x=>team(x)===side).length)
    for(let k of DECK)assert.equal(s.hidden[k],s.board.findIndex((x,i)=>x===9&&deal.reserve[i]===k)<0?0:1)
 }
 if(s.result.win===-1)bWins++
}
console.log('PASS 480 full games',actions,'moves',count,'jade wins',bWins)
for(const l of LEVELS){
 validate(l.deal,false)
 let s=initial(l.deal),path=paths[l.id-1]
 assert(path.length<=l.limit&&path.length>0)
 assert.equal(levelStatus(s,l),0)
 if(process.argv.includes('--solve'))assert.equal(solve(s,l,16000).length,path.length)
 for(let [a,b] of path){
   assert.equal(s.side,1)
   assert(!s.result)
   s=advance(s,{a,b},l.deal,l)
   if(!s.result){
     const m=reply(s,l)
     assert.deepEqual(m,reply(s,l))
     s=advance(s,m,l.deal,l)
   }
 }
 assert.equal(s.result.win,1)
 console.log('PASS',l.id,l.title,goalText(l),path.length+' / '+l.limit+' 步',path.map(([a,b])=>notation({a,b})).join(' '))
}
console.log('PASS 18/18 levels')
