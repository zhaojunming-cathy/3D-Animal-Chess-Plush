import {launch,fixture} from './browser.mjs'
import {gamePath} from './browser.mjs'
import assert from 'node:assert/strict'
import {edges,choices,legal} from './rules.mjs'
const engine=process.env.ENGINE||'chromium',web=engine==='webkit'
const b=await launch(engine)
try{
 const {p,now,at,after,snap,tap,click,errors}=await fixture(b,{touch:engine!=='firefox',w:375,h:812,query:'mode=open&skip=1'})
 const check=async (name,s)=>{
   for(let i=0;i<16;i++){
      const m=s.points[i].mid
      const el=await p.evaluate(m=>document.elementFromPoint(...m)?.getAttribute('data-index'),m)
      assert.equal(el,String(i),name+' blocked '+i)
   }
 }
 let s=await at(1.54)
 assert.equal(s.board.length,16)
 for(let [w,h] of [[375,812],[320,568],[844,390],[1180,820],[1024,768],[667,375],[1280,720],[360,640],[393,852],[390,844]]){
   await p.setViewportSize({width:w,height:h})
   await p.waitForFunction(w=>window.film.now().view.w===w,w)
   s=await after(.21)
   await check(w+' screen',s)
   const overlap=await p.evaluate(()=>{
      const rect=name=>document.querySelector(name).getBoundingClientRect()
      const overlap=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1
      const v=['h1','header nav','#north','#meta','#status','#south','.tools']
      const problems=[]
      for(let [i,q] of v.entries())for(let key of v.slice(i+1))if(overlap(rect(q),rect(key)))problems.push([q,key])
      return problems
   })
   console.log('positions',w,h,overlap.length?'HUD overlaps '+JSON.stringify(overlap):'OK')
 }
 for(let preset=0;preset<3;preset++){
   if(preset){
      await click('#view');s=await after(.731)
   }
   await check('preset'+preset,s)
   for(let i=0;i<16;i++){
      await tap(i,'head')
      s=await after(.041)
      assert.equal(i<8?s.peek:s.selected,i,'preset '+preset+' head '+i)
      await p.keyboard.press('Escape')
   }
   console.log('PASS',engine,'view',preset,'all 16 active')
 }
 await p.mouse.move(60,126);await p.mouse.down();await p.mouse.move(222,185,{steps:7});await p.mouse.up()
 s=await after(.081);assert(Math.abs(s.view.yaw)>.43);await check('drag',s)
 await click('#view');s=await after(.786)
 const [x,y]=s.points[8].mid,[x1,y1]=s.points[4].mid
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x1,y1,{steps:5});await p.mouse.up()
 s=await after(.171);assert.equal(s.anim.type,'take')
 await after(2);await after(.754);s=await after(2.95)
 assert.equal(s.ply,2)
 await click('#undoBtn');s=await after(.2);assert.equal(s.ply,0)
 console.log('PASS',engine,'free orbit, drag attack, CPU & undo')
 await click('#newBtn')
 await click('[data-do="play-duo"]')
 s=await after(1.34)
 assert.equal(s.board.filter(x=>x===9).length,16)
 for(let i=0;i<16;i++){
    await tap(i)
    s=await after(.52);assert.equal(s.anim?.type,'flip','egg '+i)
    s=await after(.67);assert.equal(s.ply,i+1);assert.equal(s.side,i%2===0?-1:1)
 }
 assert.equal(new Set(s.board).size,16);assert.deepEqual([...s.board].sort((a,b)=>a-b),[-8,-7,-6,-5,-4,-3,-2,-1,1,2,3,4,5,6,7,8])
 await click('#logBtn');await click('[data-do="review-4"]')
 s=await after(.112);assert.equal(s.review,4);assert.equal(s.ply,16)
 await click('#resume');assert.equal((await now()).review,-1)
 console.log('PASS',engine,'16 flips, 16 unique identities, local two-player, log & resume')
 await click('#albumBtn')
 for(let k=1;k<=8;k++){
    await click('[data-rank="'+k+'"]')
    for(let num of [1,2]){
      await click(num===1?'#birth':'#stunt')
      let frame=await after(.623)
      assert.equal(frame.album.k,k);assert.equal(frame.album.act,num)
      assert(frame.stats.calls>6&&frame.stats.triangles>8500)
      await after(1.335)
    }
 }
 await click('#exitAlbum')
 s=await after(.26)
 assert.equal(s.ply,16)
 console.log('PASS',engine,'all eight gallery figures, hatches and signature actions')
 await click('#settings')
 for(let key of ['option-speed-2','option-view-1','option-feature-false','option-sound-false','option-season-2','option-quality-low'])await click('[data-do="'+key+'"]')
 await click('#dismiss')
 s=await after(.216);assert(!s.pref.feature&&!s.pref.sound&&s.pref.speed===2&&s.pref.season===2)
 assert.equal(s.pref.quality,'low')
 await click('#hintBtn');s=await after(.382);assert(s.tip)
 await click('#help');await click('[data-do="gallery-5"]')
 await after(.18);await click('#exitAlbum')
 await click('#south');await click('[data-do="listing--1"]');await click('#dismiss')
 assert.deepEqual(errors,[])
 console.log('PASS',engine,'settings, hints, help, roster and navigation')
}finally{await b.close()}
