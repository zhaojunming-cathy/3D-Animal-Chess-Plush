// Run the production page without the manual film clock. Delay real worker replies
// until after a user has changed state, then check the game board stays put.
import {launch,fixture} from '../源码/browser.mjs'
import assert from 'node:assert/strict'
const engine=process.env.ENGINE||'chromium',b=await launch(engine)
try{
 const {p,errors,click}=await fixture(b,{w:390,h:844,film:false,touch:engine!=='firefox',quiet:true})
 await p.evaluate(()=>{
   const WorkerImpl=window.Worker
   window.replies=[];window.asks=[];window.release=()=>{for(const send of replies.splice(0))send()}
   window.Worker=class{
     constructor(url,opts){
        this.worker=new WorkerImpl(url,opts)
        this.worker.onmessage=e=>{replies.push(()=>this.onmessage(e))}
        this.worker.onerror=e=>{this.onerror(e)}
     }
     postMessage(v){window.asks.push(v);this.worker.postMessage(v)}
     terminate(){this.worker.terminate()}
   }
 })
 const phase=(ply,key='turn')=>p.waitForFunction(([n,p])=>+document.querySelector('#app').dataset.ply===n&&document.querySelector('#app').dataset.phase===p,[ply,key],{timeout:55000})
 const cmd=id=>click('[data-do="'+id+'"]'),tap=i=>click('[data-index="'+i+'"]')
 const eggs=()=>p.locator('.cell').evaluateAll(es=>es.filter(n=>n.getAttribute('aria-label')?.includes('未翻的蛋')).length)
 const check=async count=>{
   await p.waitForFunction(n=>window.asks.length===n&&window.replies.length===1,count,{timeout:6000})
   const ask=await p.evaluate(()=>window.asks.at(-1))
   assert.equal(ask.difficulty,2)
   assert.deepEqual(Object.keys(ask).sort(),['difficulty','serial','state'])
   assert.deepEqual(Object.keys(ask.state).sort(),['board','counts','hidden','history','last','ply','quiet','result','side'])
   assert.ok(!JSON.stringify(ask).includes('reserve'))
   assert.equal(ask.state.board.filter(value=>value===9).length,15)
 }
 await click('[data-go=solo]');await cmd('skill-2');await cmd('play-ai');await phase(0)
 await tap(12);await phase(1,'cpu');await check(1);await click('#undoBtn');await phase(0)
 await p.evaluate(()=>release())
 assert.equal(await eggs(),16)
 console.log(engine,'no private deck in worker messages, late reply after undo discarded')
 await tap(1);await phase(1,'cpu');await check(2)
 await click('#newBtn');await cmd('play-duo');await phase(0);await p.evaluate(()=>release())
 await tap(3);await phase(1);assert.equal(await eggs(),15)
 console.log(engine,'late reply left the local two-player board intact')
 await click('#newBtn');await cmd('resumeMode-ai');await phase(1,'cpu');await check(3)
 await p.evaluate(()=>release());await phase(2)
 assert.equal(await eggs(),14)
 assert.equal(await p.locator('#north b').first().textContent(),'松风师父')
 await click('#toHome')
 await p.addInitScript(()=>Object.defineProperty(window,'Worker',{value:undefined}))
 await p.reload({timeout:120000});await click('[data-go=solo]');await cmd('play-welcome')
 await phase(0);await tap(9);await tap(5);await phase(2)
 assert.equal(await p.locator('#north strong').textContent(),'7')
 assert.deepEqual(errors,[])
 console.log(engine,'resumed game, real background reply and no-Worker fallback passed')
}finally{await b.close()}
