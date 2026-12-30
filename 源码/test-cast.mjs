// Verify both sides can hatch, attack and walk every species. All moves go
// through genuine touchscreen input in local two-player games with 16 eggs.
// The seed picks ordinary legal deals with a convenient neighbour for each rank.
import {fixture,launch} from './browser.mjs'
import {shuffle,DECK,edges,beats,team,SHORT,kind,positionName,sideName} from './rules.mjs'
import assert from 'node:assert/strict'
const engine=process.env.ENGINE||'chromium',seed=147
let n=seed
const rng=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
let visited=new Set(),total=0
const browser=await launch(engine)
try {
 const test=await fixture(browser,{touch:engine!=='firefox',w:390,h:844,pr:1,query:'mode=duo&skip=1&fast=1&seed='+seed})
 const {p,at,after,tap,click,now,errors}=test
 let s=await at(.75)
 async function play(a,b,expected,actor,hit){
    const prev=s
    await tap(a)
    if(a!==b){
       s=await after(.23)
       assert.equal(s.selected,a,'Cannot select '+actor+' on '+positionName(a))
       await tap(b)
    }
    s=await after(expected==='walk'?.213:expected==='upset'?1.025:expected==='flip'?.51:.516)
    assert.equal(s.anim?.type,expected,JSON.stringify([a,b,actor,expected,s.anim]))
    assert.equal(s.anim.actor,actor)
    if(hit)assert.equal(s.anim.victim,hit)
    assert(s.stage>.14&&s.stage<.86)
    assert(s.stats.triangles>12000)
    s=await after(2.86)
    assert.equal(s.ply,prev.ply+1)
    assert.equal(s.side,-prev.side)
    assert.equal(s.board[b],actor)
    if(a!==b)assert.equal(s.board[a],0)
    assert.equal(s.page,'')
    assert(!s.result)
    total++
 }
 for(let round=0;round<3;round++){
   if(round){
     await click('#newBtn');await click('[data-do="play-duo"]')
     s=await after(1.35)
   }
   const d=shuffle(rng)
   for(let a=0;a<16;a++){
      const actor=d[a]
      if(visited.has(actor))continue
      const b=edges[a].find(j=>beats(actor,d[j])&&actor!==-d[j])
      if(b===undefined)continue
      assert(s.board.every(x=>x===9))
      const other=d.map((_,i)=>i).filter(i=>i!==a&&i!==b)
      if(actor<0){
        const i=other.pop()
        await play(i,i,'flip',d[i])
      }
      await play(a,a,'flip',actor)
      await play(b,b,'flip',d[b])
      assert.equal(s.side,team(actor))
      await play(a,b,kind(actor,d[b]),actor,d[b])
      assert.equal(s.counts[-team(actor)],7)
      const spare=other.pop()
      await play(spare,spare,'flip',d[spare])
      await play(b,a,'walk',actor)
      assert.equal(s.counts[team(actor)],8)
      visited.add(actor)
      console.log('PASS',engine,sideName(actor)+SHORT[Math.abs(actor)],'翻蛋',positionName(a),'吃'+SHORT[Math.abs(d[b])],positionName(b),'走回',positionName(a))
      while(s.ply){
         const old=s.ply
         await click('#undoBtn')
         s=await after(.014)
         assert.equal(s.ply,old-1)
      }
      assert(s.board.every(x=>x===9))
   }
 }
 assert(DECK.every(p=>visited.has(p)))
 assert.deepEqual(errors,[])
 console.log('PASS',engine,visited.size,'distinct pieces hatched, captured and walked,',total,'legal actions and undos')
}finally{await browser.close()}
