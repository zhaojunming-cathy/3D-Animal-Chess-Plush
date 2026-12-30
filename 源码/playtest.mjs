import {launch,fixture,gamePath} from './browser.mjs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {root} from './packages.mjs'
import {readFileSync} from 'node:fs'
const engine=process.env.ENGINE||'chromium'
const b=await launch(engine)
try{
 const {p,errors,click,snap}=await fixture(b,{film:false,touch:engine!=='firefox',w:393,h:852,pr:1})
 p.setDefaultTimeout(76000)
 const phase=async(n,move='turn')=>p.waitForFunction(([n,move])=>{
     let a=document.querySelector('#app')?.dataset
     return a?.phase===move&&Number(a.ply)===n
   },[n,move],{timeout:91000})
 const press=i=>click('[data-index="'+i+'"]')
 const cells=()=>p.locator('.cell').evaluateAll(es=>es.map(el=>el.getAttribute('aria-label')))
 const reload=async()=>{await p.reload({timeout:111000});await p.waitForFunction(()=>document.querySelector('#app')?.dataset.ready==='yes')}
 const home=async()=>p.waitForFunction(()=>document.querySelector('#app').dataset.place==='home')
 const resume=async()=>{await home();await click('[data-go=return]')}
 await home()
 await click('[data-go=solo]');await click('[data-do=play-welcome]');await phase(0)
 await click('#settings')
 await click('[data-do="option-speed-2"]')
 await click('[data-do="option-sound-false"]')
 await click('#dismiss')
 await press(9);await press(5);await phase(2)
 assert.equal(await p.locator('#north strong').textContent(),'7')
 const moved=await cells()
 console.log(engine,'Mouse captured elephant and AI replied')
 await reload();await resume();await phase(2);assert.deepEqual(await cells(),moved)
 assert.equal(await p.locator('#audio').getAttribute('aria-pressed'),'false')
 await click('#newBtn');await click('[data-do="play-duo"]')
 await phase(0);await press(1);await phase(1)
 const egg=await cells()
 assert.equal(egg.filter(s=>s.includes('未翻的蛋')).length,15)
 await click('#newBtn');await click('[data-do="resumeMode-welcome"]');await phase(2)
 assert.deepEqual(await cells(),moved)
 await click('#newBtn');await click('[data-do="resumeMode-duo"]');await phase(1);assert.deepEqual(await cells(),egg)
 await click('#undoBtn');await phase(0)
 assert.equal((await cells()).filter(s=>s.includes('未翻的蛋')).length,16)
 await press(1);await phase(1)
 assert.deepEqual(await cells(),egg)
 console.log(engine,'Reload, cross-mode save and exact undo verified')
 await click('#levelsBtn');await click('[data-do="goal-3"]')
 await click('[data-do="level-3"]');await phase(0)
 await press(15);await press(11);await phase(2)
 const level=await cells()
 await click('#newBtn');await click('[data-do="resumeMode-duo"]');await phase(1)
 await click('#levelsBtn');await click('[data-do="goal-3"]');await click('[data-do="continue-3"]')
 await phase(2);assert.deepEqual(await cells(),level)
 await reload();await resume();await phase(2);assert.deepEqual(await cells(),level)
 await press(11);await press(7);await phase(3,'end')
 assert.equal(await p.locator('#sheetTitle').innerText(),'闯关成功')
 assert.equal(await p.locator('.big.stars .won').count(),3)
 await click('#dismiss')
 await click('#levelsBtn');await click('[data-do="goal-1"]');await click('[data-do="level-1"]');await phase(0)
 await click('#hintBtn')
 await press(5);await phase(1,'end')
 assert.equal(await p.locator('.big.stars .won').count(),2)
 console.log(engine,'Resume challenge, save best, stars with and without hints verified')
 await click('[data-do=home]');await home()
 await click('[data-go=records]');assert.equal(await p.locator('[data-do^=recall-]').count(),2);await click('#dismiss')
 assert.deepEqual(errors,[])
}finally{await b.close()}
