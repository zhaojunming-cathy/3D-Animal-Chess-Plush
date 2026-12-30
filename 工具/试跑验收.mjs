// Only a loopback test. This checks the test runner itself, not a handset's speed.
import {root} from '../源码/packages.mjs'
import {launch} from '../源码/browser.mjs'
import {serve} from './真机试跑.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
process.chdir(root)
const engine=process.env.ENGINE||'chromium'
const {server,report}=await serve(true)
let b
try{
 b=await launch(engine)
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:engine!=='firefox',reducedMotion:'reduce'})
 p.setDefaultTimeout(145000)
 const errors=[],req=[]
 p.on('request',r=>{if(r.url().startsWith('http'))req.push(r.url())})
 p.on('pageerror',e=>{console.log(e.message.slice(0,310));errors.push(e.message)})
 await p.addInitScript(()=>{
   localStorage.setItem('zhuying.adventure.v4','{"test":"do not overwrite"}')
   sessionStorage.setItem('fixture','keep it')
 })
 await p.goto(server.link)
 await p.locator('#probeStart:enabled').waitFor()
 const fit=()=>p.evaluate(()=>{
    const a=document.querySelector('#trial article')
    const bar=a.querySelector('.probeHeading').getBoundingClientRect()
    const title=[...a.querySelectorAll('h2')].find(q=>q.getClientRects().length).getBoundingClientRect()
    if(bar.bottom>title.top+1)throw Error('title overlap')
    return [a.clientWidth,a.scrollWidth]
 })
 for(const width of [1024,390,320,844,390]){
   await p.setViewportSize({width,height:width>768?390:844})
   const [w,q]=await fit();assert.ok(w+1>=q,'intro overflow '+width)
 }
 await p.screenshot({path:'检查/试跑准备-'+engine+'.jpg',quality:91})
 await p.locator('#probeQuality').selectOption(engine==='webkit'?'low':'auto')
 const input=async locator=>locator.tap()
 await input(p.locator('#probeStart'))
 try{
    await p.waitForFunction(()=>document.querySelector('#trial').classList.contains('run')||!document.querySelector('#probeResult').hidden,null,{timeout:14000})
 }catch(e){
    await p.screenshot({path:'检查/试跑停滞-'+engine+'.jpg',quality:90})
    console.log('start state',await p.evaluate(()=>[document.activeElement?.id,document.querySelector('#probeTitle').textContent,document.querySelector('#probeMeta').textContent,document.querySelector('#app').dataset.place]))
    throw e
 }
 const timer=setInterval(async()=>{
   try{console.log(await p.evaluate(()=>[document.querySelector('#probePhase').textContent,{...document.querySelector('#app').dataset}]))}catch{}
 },10000)
 try{await p.locator('#probeResult').waitFor({state:'visible',timeout:235000})}finally{clearInterval(timer)}
 await p.screenshot({path:'检查/试跑结果-'+engine+'.jpg',quality:92})
 const title=await p.locator('#probeTitle').innerText()
 assert.equal(title,'试跑完成',await p.locator('#probeMeta').textContent())
 const [download]=await Promise.all([p.waitForEvent('download'),input(p.locator('#probeFile'))])
 const result=JSON.parse(readFileSync(await download.path()))
 console.log('Local automated run',result)
 assert.equal(result.game,report.digest)
 assert.ok(result.scenes.length===3&&result.scenes.every(s=>s.intervals>3&&s.p95Ms>=s.p50Ms&&s.buffer[0]>0&&s.over100>=0))
 assert.deepEqual(await p.evaluate(()=>[localStorage.length,localStorage.getItem('zhuying.adventure.v4'),sessionStorage.length,sessionStorage.getItem('fixture')]),[1,'{"test":"do not overwrite"}',1,'keep it'])
 for(const width of [820,320,390]){
   await p.setViewportSize({width,height:width>768?390:668})
   const [w,q]=await fit();assert.ok(w+1>=q,'results overflow '+width)
 }
 assert.ok(req.every(k=>k===server.link),JSON.stringify(req.map(r=>r.length)))
 assert.deepEqual(errors,[])
 const test={engine,input:'touch',build:result.game,flow:result.scenes.map(s=>s.label),storageIsolated:true,requests:req.length,download:true}
 writeFileSync('检查/试跑验收-'+engine+'.json',JSON.stringify(test,null,2))
 console.log('PASS controlled launch, play, download, isolated state and no outbound calls')
}finally{if(b)await b.close();server.stopAll()}
