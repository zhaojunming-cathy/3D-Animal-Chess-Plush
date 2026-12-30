import {launch,fixture} from './browser.mjs'
import {LEVELS,advance,reply} from './levels.mjs'
import {initial} from './rules.mjs'
import {paths} from './paths.mjs'
import assert from 'node:assert/strict'
const engine=process.env.ENGINE||'chromium'
const browser=await launch(engine)
let redMoves=0,blueMoves=0
try{
 const {p,at,after,tap,now,click,snap,errors}=await fixture(browser,{touch:engine!=='firefox',query:'mode=ai&skip=1&fast=1',w:390,h:844})
 p.setDefaultTimeout(30000)
 for(let l of LEVELS){
    if(+process.env.L&&l.id!==+process.env.L)continue
    await click('#levelsBtn')
    await click('[data-do="chapter-'+l.chapter+'"]')
    await click('[data-do="goal-'+l.id+'"]')
    await click('[data-do="level-'+l.id+'"]')
    const path=paths[l.id-1]
    let s=initial(l.deal),q=await after(1.34)
    assert.equal(q.level,l.id);assert.deepEqual(q.board,s.board)
    for(let [a,b] of path){
       await tap(a,redMoves%2?'head':'mid')
       if(a!==b){
         q=await after(.212)
         if(q.selected!==a){
            await snap('fault-'+l.id)
            throw Error('missed source '+JSON.stringify({level:l.id,a,b,sel:q.selected,last:q.last,peek:q.peek,point:q.points[a]}))
         }
         await tap(b,'mid')
       }
       s=advance(s,{a,b},l.deal,l)
       redMoves++
       q=await after(.104)
       if(q.anim?.a!==a||q.anim?.b!==b){
         await snap('fault-'+l.id)
         throw Error('missed destination '+JSON.stringify({level:l.id,a,b,sel:q.selected,last:q.last,anim:q.anim,point:q.points[b]}))
       }
       q=await after(2.94);assert.deepEqual(q.board,s.board)
       if(!s.result){
          s=advance(s,reply(s,l),l.deal,l);blueMoves++
          q=await after(.851);assert.equal(q.anim?.who,-1)
          q=await after(2.9);assert.deepEqual(q.board,s.board)
       }
    }
    q=await now()
    assert.equal(q.result?.win,1)
    assert.equal(q.progress[l.id].stars,3)
    assert.equal(q.page,'end')
    console.log('PASS',engine,l.id,l.title,'stars',q.progress[l.id].stars,'plies',s.ply)
    await click('#dismiss')
 }
 await click('#levelsBtn');await snap('通关-'+engine)
 console.log('PASS',engine,'all level goals',redMoves,'red moves,',blueMoves,'jade replies')
 assert.equal(errors.length,0)
}finally{await browser.close()}
