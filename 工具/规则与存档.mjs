import {opening,initial,resolve,DECK,legal,can,validate,COVER} from '../源码/rules.mjs'
import {daily,dayCode,dayNumber,dailyIndex,puzzle} from '../源码/daily.mjs'
import {advance,reply} from '../源码/levels.mjs'
import {response} from '../源码/rival.mjs'
import {cleanProfile,claim,badges,takeSkin,complete,syncStars,grant} from '../源码/journey.mjs'
import {unpack,backup} from '../源码/checkpoint.mjs'
import {referee} from '../源码/rooms.mjs'
import assert from 'node:assert/strict'
function seed(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
let turns=0,dates=new Set(),grids=new Set(),j=cleanProfile(),rng=seed(17)
for(let i=0;i<366;i++){
 const code=dayCode(new Date(2028,0,i+1)),l=daily(code)
 assert.equal(dayNumber(code),dayNumber('2028-01-01')+i)
 assert.equal(puzzle(l.id,code).title,l.title)
 dates.add(dailyIndex(code));grids.add(l.deal.grid.join(','))
 validate(l.deal)
 let s=initial(l.deal),states=[s]
 for(let [a,b] of l.route){
   s=advance(s,{a,b},l.deal,l);states.push(s);turns++
   if(!s.result){
      const enemy=reply(s,l)
      assert.ok(can(s,enemy))
      s=advance(s,enemy,l.deal,l);states.push(s);turns++
   }
 }
 assert.equal(s.result?.win,1,code+' daily')
 const pay={key:'day'+i,s,states,level:l,mode:'daily',progress:{},stars:3,difficulty:1,deck:l.deal.reserve,stamp:code}
 assert.deepEqual(complete(j,pay),{leaves:14,xp:16})
 assert.equal(complete(j,pay),null)
 assert.deepEqual(complete(j,{...pay,key:'again'+i}),{leaves:0,xp:0})
}
assert.equal(dates.size,366);assert.equal(grids.size,366)
assert.equal(j.solved,366);assert.equal(j.longest,366);assert.equal(j.chain,366)
const previous=j.leaves;assert.ok(claim(j,'daily'));assert.equal(claim(j,'daily'),0);assert.equal(j.leaves,previous+8)
assert.equal(claim(j,'all'),0)
assert.ok(takeSkin(j,'moon'));assert.ok(takeSkin(j,'maple'));assert.ok(takeSkin(j,'moon'));assert.equal(j.leaves,previous+8-65)
const noMoney=cleanProfile({nick:'<棋>"&手',avatar:900,owned:['oops'],wear:'moon',leaves:-500})
assert.equal(noMoney.nick,'棋手');assert.equal(noMoney.avatar,3);assert.equal(noMoney.wear,'maple');assert.equal(takeSkin(noMoney,'moon'),false)
assert.equal(j.archive.length,16)
assert.deepEqual(unpack(backup({j,slots:{},progress:{},back:'ai',recent:null})).body.j,j)
console.log('Daily puzzles',grids.size,'unique, solved',turns,'plies, calendar streak, archive caps and reward deduplication passed.')
let now=Date.now()
const service=referee(()=>now)
let events=0
for(let i=0;i<48;i++){
 const red=service.handle({act:'create',nick:'<木头>',avatar:4})
 assert.equal(red.red[0],'木头')
 const id=red.room
 assert.ok(red.ok&&red.ticket&&!red.jade)
 const as=(q,data)=>service.handle({room:id,ticket:q.ticket,...data})
 const play=(q,ply,a=1,b=1,round=1)=>as(q,{act:'move',a,b,ply,round})
 assert.equal(play(red,0).code,'WAIT')
 const jade=service.handle({act:'join',room:id,nick:'木头',avatar:3})
 assert.ok(jade.ok&&jade.jade[0]!==jade.red[0]&&jade.ticket!==red.ticket)
 assert.equal(service.handle({act:'join',room:id}).code,'FULL')
 assert.equal(service.handle({act:'sync',room:id}).code,'GONE')
 assert.equal(play(jade,0).code,'TURN')
 assert.equal(play(red,0,2,11).code,'MOVE')
 assert.equal(play(red,0,20,20).code,'MOVE')
 assert.equal(play(red,0,3,'3').code,'MOVE')
 assert.equal(play(red,-1).code,'SYNC')
 assert.equal(as(red,{act:'again',round:1}).code,'SYNC')
 let s=initial({grid:Array(16).fill(COVER),reserve:DECK.slice()})
 let log=[]
 while(!s.result){
   const list=legal(s.board,s.side)
   const seat=s.side===1?red:jade,other=s.side===1?jade:red
   const m=list.find(m=>s.board[m.b]&&m.a!==m.b)||list[Math.floor(rng()*list.length)]
   const step=play(seat,s.ply,m.a,m.b)
   assert.equal(play(seat,s.ply,m.a,m.b).code,'SYNC')
   assert.ok(step.ok&&!step.ticket)
   assert.ok(!Object.keys(step).some(k=>/board|reserve|deck|hidden|order|secret|token|deal|layout|tickets/i.test(k)))
   const end=step.moves.at(-1)
   assert.equal(end.length,m.a===m.b?3:2)
   const mirror=as(other,{act:'sync'})
   assert.deepEqual(step.moves,mirror.moves)
   const next=Object.assign(Array(16).fill(0),{[m.a]:end[2]})
   s=resolve(s,m,{reserve:next})
   assert.equal(step.moves.length,s.ply)
   assert.equal(!!s.result,step.over)
   events++
 }
 assert.equal(as(red,{act:'again',round:1}).round,1)
 const reset=as(jade,{act:'again',round:1});assert.equal(reset.round,2);assert.equal(reset.moves.length,0)
 assert.equal(play(red,0,2,2,1).code,'SYNC')
 now+=25000;assert.equal(as(red,{act:'sync'}).quiet,true)
 if(i%2===0){as(red,{act:'leave'})}else now+=1900000
 assert.equal(as(jade,{act:'sync'}).code,'GONE')
}
console.log('Rooms 48 full games,',events,'accepted moves, rejected invalid/duplicate actions, correct public history, rematch and expiry.')
let count=[0,0,0],elapsed=[0,0,0]
for(let difficulty of [0,1,2]){
 const n=difficulty===2?7:38
 for(let game=0;game<n;game++){
    const board=opening(game%3?'ai':'open',rng)
    let pos=initial(board)
    while(!pos.result){
      const who=pos.side===1&&game%2?1:difficulty
      const t=performance.now(),r=rng()*1e8|0
      const m=response(pos,who,seed(r))
      assert.ok(can(pos,m))
      if(!pos.ply||pos.ply===10){
         const copy=structuredClone(pos)
         assert.deepEqual(response(copy,who,seed(r)),m)
         assert.ok(!Object.hasOwn(copy,'reserve'))
      }
      elapsed[who]+=performance.now()-t;count[who]++
      pos=resolve(pos,m,board)
      assert.ok(pos.ply<920)
    }
 }
 console.log('AI',difficulty,'legal plies',count[difficulty],'ms/move',(elapsed[difficulty]/count[difficulty]).toFixed(2))
}
console.log('All public-information checks passed.')
