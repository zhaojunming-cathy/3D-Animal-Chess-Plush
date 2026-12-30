// Exercise mobile lifecycle edge cases against the production single-file page.
import {root} from '../源码/packages.mjs'
import {launch,gamePath} from '../源码/browser.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.chdir(root)
const engine=process.env.ENGINE||'chromium',browser=await launch(engine)
const suite={engine,game:createHash('sha256').update(readFileSync(new URL(gamePath))).digest('hex'),items:[]}
async function cycle(blocked){
 const errors=[]
 const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.25,
   isMobile:engine!=='firefox',hasTouch:true,reducedMotion:'reduce'})
 p.setDefaultTimeout(90000)
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,150))})
 const check=label=>{suite.items.push(label);console.log('OK',label)}
 if(blocked)await p.addInitScript(()=>{
    for(const name of ['localStorage','sessionStorage']){
       Object.defineProperty(window,name,{get(){throw new DOMException('Storage disabled','SecurityError')}})
    }
 })
 const phase=async n=>p.waitForFunction(n=>{
    const a=document.querySelector('#app')?.dataset
    return a?.ready==='yes'&&a.place==='play'&&a.phase==='turn'&&Number(a.ply)===n
 },n,{timeout:150000})
 const state=()=>p.evaluate(()=>[...document.querySelectorAll('#grid button')].map(n=>n.getAttribute('aria-label')))
 const tap=sel=>p.locator(sel).first().tap()
 await p.goto(gamePath+'?mode=duo',{timeout:150000})
 await phase(0);assert.equal((await state()).length,16)
 await tap('#settings')
 for(const key of ['speed-2','drama-fast','feature-false']){
    const tab=p.locator('[data-do="option-'+key+'"]')
    assert.ok(await tab.evaluate(node=>node.classList.contains('selected')),key)
 }
 await tap('#dismiss')
 await tap('[data-index="5"]');await phase(1)
 const red=await state()
 await p.setViewportSize({width:844,height:390})
 await p.waitForFunction(()=>innerWidth>innerHeight&&document.querySelector('canvas').width>document.querySelector('canvas').height)
 await tap('[data-index="6"]');await phase(2)
 const pair=await state()
 assert.equal(pair[5],red[5]);assert.notEqual(pair[6],red[6])
 await p.setViewportSize({width:390,height:844})
 await p.waitForFunction(()=>innerWidth<innerHeight&&document.querySelector('canvas').width<document.querySelector('canvas').height)
 assert.deepEqual(await state(),pair)
 check('Rotated twice, touch input and reduced motion, storage '+(blocked?'disabled':'enabled'))
 if(!blocked){
    const present=await p.evaluate(()=>{
       const gl=document.querySelector('#board').getContext('webgl2')
       window.recovery=gl?.getExtension('WEBGL_lose_context')
       return !!window.recovery
    })
    if(engine==='chromium')assert.ok(present)
    if(present){
       await p.evaluate(()=>window.recovery.loseContext())
       await p.waitForFunction(()=>!document.querySelector('#wait').hidden&&document.querySelector('#wait b').textContent.includes('恢复'))
       const nav=p.waitForEvent('load',{timeout:145000})
       await p.evaluate(()=>window.recovery.restoreContext())
       await nav;await phase(2)
       assert.deepEqual(await state(),pair)
       check('Restored production WebGL context, exact saved board and side')
    }
 }else{
    await tap('#toHome')
    await p.waitForFunction(()=>document.querySelector('#app').dataset.place==='home')
    await tap('[data-go="return"]');await phase(2)
    assert.deepEqual(await state(),pair)
    check('Continued in memory after storage denial')
 }
 await tap('[data-index="0"]');await phase(3)
 assert.deepEqual(errors,[])
 check('Touch accepted after recovery without script errors')
 await p.close()
}
try{
 await cycle(false)
 await cycle(true)
 writeFileSync('检查/设备恢复-'+engine+'.json',JSON.stringify(suite,null,2))
}finally{await browser.close()}
