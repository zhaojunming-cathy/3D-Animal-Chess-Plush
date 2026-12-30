// Play the static build after an interrupted first load and a manual retry.
// Bind to loopback only. Deliberately serve a short media file on the first try.
import {root} from '../源码/packages.mjs'
import {launch} from '../源码/browser.mjs'
import {createServer} from 'node:http'
import {resolve,extname} from 'node:path'
import {readFileSync,readdirSync} from 'node:fs'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
const dir=resolve(root,process.env.WEB_ROOT||'网页发行')
const files=readdirSync(dir)
const mime={'.bin':'application/octet-stream','.js':'application/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png'}
const engine=process.env.ENGINE||'chromium',prefix='/valley/'
let attempt=0
const app=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1')
 const file=url.pathname===prefix?'index.html':url.pathname.slice(prefix.length)
 if(!url.pathname.startsWith(prefix)||!files.includes(file))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':mime[extname(file)]||'text/plain','Cache-Control':'no-store'})
 let body=readFileSync(resolve(dir,file))
 if(!file.endsWith('.bin'))return res.end(body)
 attempt++
 if(attempt===1)return res.end(body.subarray(0,4096))
 if(attempt===2&&engine==='chromium'){
    body[1024]^=1
    return res.end(body)
 }
 const band=1024*1024
 for(let i=0;i<body.length&&!res.destroyed;i+=band){
   res.write(body.subarray(i,i+band))
   await sleep(52)
 }
 res.end()
})
await new Promise(r=>app.listen(0,'127.0.0.1',r))
const url='http://127.0.0.1:'+app.address().port+prefix+'?mode=duo'
const b=await launch(engine)
try{
 const p=await b.newPage({viewport:{width:430,height:850}})
 const problems=[],network=[]
 p.on('pageerror',e=>problems.push(e.message))
 p.on('request',req=>{if(!/^(blob:|data:|http:\/\/127\.0\.0\.1:)/.test(req.url()))network.push(req.resourceType())})
 await p.addInitScript(()=>{
   const points=new Set();window.downloadSteps=points
   new MutationObserver(()=>{
      const text=document.querySelector('#wait small')?.textContent||''
      const n=/(\d+)%/.exec(text)
      if(n&&+n[1]>0&&+n[1]<100)points.add(+n[1])
   }).observe(document,{childList:true,subtree:true})
 })
 await p.goto(url,{timeout:100000})
 const retry=p.locator('#launchAgain')
 for(let i=0;i<(engine==='chromium'?2:1);i++){
    await retry.waitFor({state:'visible',timeout:45000})
    assert.equal(attempt,i+1)
    const pending=p.waitForEvent('load',{timeout:115000})
    await retry.click({timeout:30000});await pending
 }
 const phase=n=>p.waitForFunction(n=>{
    const app=document.querySelector('#app')
    return app?.dataset.ready==='yes'&&app.dataset.place==='play'&&app.dataset.phase==='turn'&&Number(app.dataset.ply)===n
 },n,{timeout:165000})
 await phase(0)
 const values=await p.evaluate(()=>[...window.downloadSteps])
 console.log(engine,'recovered after interrupted download, progress',values)
 assert.ok(values.length>0)
 const cell=n=>p.locator('[data-index="'+n+'"]')
 await cell(5).focus();await p.keyboard.press('ArrowRight')
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.index),'6')
 await p.keyboard.press('Enter');await phase(1)
 const row=await cell(6).getAttribute('aria-label')
 assert.ok(!row.includes('未翻')&&!row.includes('山芽蛋'))
 await p.reload({timeout:115000})
 await phase(1)
 assert.equal(await cell(6).getAttribute('aria-label'),row)
 await cell(7).focus();await p.keyboard.press('Space');await phase(2)
 assert.deepEqual(network,[]);assert.deepEqual(problems,[])
 console.log('PASS',engine,'stream, retry, keyboard, position and side preserved after bookmark reload')
}finally{
 await b.close();app.close();app.closeAllConnections?.()
}
