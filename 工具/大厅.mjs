import {launch,fixture} from '../源码/browser.mjs'
import assert from 'node:assert/strict'
const b=await launch()
const arg=process.argv.slice(2)
try{
const {p,now,at,after,snap,click,tap,errors}=await fixture(b,{w:1200,h:760,touch:true})
for(let [w,h] of [[1200,760],[390,844],[844,390],[768,1024],[320,568],[1366,768],[1024,640],[600,440],[412,915],[390,696],[760,360],[834,834]]){
  if(arg.length&&!arg.includes(String(w)))continue
  await p.setViewportSize({width:w,height:h})
  await p.evaluate(()=>window.dispatchEvent(new Event('resize')))
  let s=await after(.307);assert.equal(s.place,'home')
  await snap('hub'+w+'x'+h)
  let metrics=await p.evaluate(()=>{
    const t=['.hillTop','.brandLockup','.shortFilm','.homeStart','.valleyLinks']
    const rect=t.map(q=>document.querySelector(q).getBoundingClientRect())
    return rect.map(({left,top,right,bottom})=>[left,top,right,bottom].map(x=>Math.round(x)))
  })
  console.log(w,h,JSON.stringify(metrics))
}
await p.setViewportSize({width:390,height:844});await p.evaluate(()=>window.dispatchEvent(new Event('resize')))
await after(.55)
if(arg.includes('only')){await b.close();process.exit(0)}
await click('[data-go=teach]');let s=await after(1.55);await snap('lesson-start');assert.equal(s.mode,'lesson')
await tap(5);await after(.16);assert.equal((await now()).ply,0)
await tap(13);s=await after(1.728);await snap('lesson-egg');assert.equal(s.anim.actor,2)
await after(3.1);s=await after(1.12);assert.equal(s.anim.actor,-3)
await after(4.21);s=await after(.08);await snap('lesson-select')
await tap(13);s=await after(.19);assert.equal(s.selected,13);await snap('lesson-grab')
await tap(14);s=await after(2.245);assert.equal(s.anim.type,'take');await snap('lesson-close')
s=await after(3.25);assert.equal(s.board[14],2);assert.equal(s.j.tutorial,true);await snap('lesson-done')
await click('#toHome');s=await after(.4);assert.equal(s.place,'home')
await click('[data-go=cast]');await after(.5);await snap('lesson-cast')
await click('#emotionNext');await after(.31);await snap('lesson-mood')
await click('#exitAlbum');s=await after(.2);assert.equal(s.place,'home')
assert.deepEqual(errors,[]);console.log('OK intro and shelf',s.j.leaves)
}finally{await b.close()}
