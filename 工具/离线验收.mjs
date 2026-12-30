import {launch,fixture} from '../源码/browser.mjs'
import {createServer} from 'node:http'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,extname} from 'node:path'
import {root} from '../源码/packages.mjs'
import assert from 'node:assert/strict'
const dir=resolve(root,process.env.WEB_ROOT||'网页发行'),files=readdirSync(dir),links=[]
const app=createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1')
 links.push(url.pathname)
 const name=url.pathname==='/board/'?'index.html':url.pathname.slice(7)
 if(!url.pathname.startsWith('/board/')||!files.includes(name))return res.writeHead(404).end()
 const mime={'.bin':'application/octet-stream','.webmanifest':'application/manifest+json','.png':'image/png','.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8'}
 res.writeHead(200,{'Content-Type':mime[extname(name)],'Cache-Control':'no-cache'});res.end(readFileSync(resolve(dir,name)))
})
await new Promise(r=>app.listen(0,'127.0.0.1',r))
const address='http://127.0.0.1:'+app.address().port+'/board/'
const engine=process.env.ENGINE||'chromium'
const b=await launch(engine)
try{
 const {p,click,errors}=await fixture(b,{w:390,h:844,pr:1,touch:true,film:false,url:address})
 const ready=()=>p.waitForFunction(()=>document.querySelector('#app')?.dataset.ready==='yes',null,{timeout:95000})
 const home=()=>p.waitForFunction(()=>document.querySelector('#app').dataset.place==='home')
 const wait=async n=>p.waitForFunction(n=>{const {ply,phase}=document.querySelector('#app').dataset;return Number(ply)===n&&phase==='turn'},n,{timeout:76000})
 await home()
 const support=await p.evaluate(()=>({worker:'serviceWorker' in navigator,cache:'caches' in window,secure:window.isSecureContext}))
 console.log('Offline support',engine,support)
 assert.ok(support.worker&&support.cache&&support.secure)
 await p.waitForFunction(()=>!!document.documentElement.dataset.offline,null,{timeout:72000})
 assert.equal(await p.evaluate(()=>document.documentElement.dataset.offline),'ready')
 await p.waitForFunction(()=>navigator.serviceWorker.controller)
 const data=await p.evaluate(async()=>{
    const response=await fetch('app.webmanifest')
    return {manifest:await response.json(),cached:(await (await caches.open((await caches.keys())[0])).keys()).length}
 })
 assert.equal(data.cached,8);assert.equal(links.filter(x=>x.endsWith('.bin')).length,1);assert.equal(data.manifest.display,'standalone')
 await click('[data-go=playmates]');await click('[data-do=play-duo]');await wait(0)
 await click('[data-index="5"]');await wait(1)
 let first=await p.locator('[data-index="5"]').getAttribute('aria-label')
 console.log('OK static child path, manifest, icons, service worker, eight cached resources. Binary requested once.')
 const visits=links.filter(f=>/\.(html|bin|webmanifest)$/.test(f)||f.endsWith('/')||f.includes('valley-')).length
 await p.context().setOffline(true)
 await p.goto(address,{timeout:100000});await ready();await home()
 await click('[data-go=return]');await wait(1)
 assert.equal(await p.locator('[data-index="5"]').getAttribute('aria-label'),first)
 await click('[data-index="3"]');await wait(2)
 await p.goto(address+'?mode=duo');await ready();await wait(2)
 assert.equal(await p.locator('[data-index="5"]').getAttribute('aria-label'),first)
 await p.goto(address+'?daily=1');await ready();await wait(0)
 assert.match(await p.locator('#mode').innerText(),/每日/)
 assert.deepEqual(errors,[])
 const extra=links.filter(f=>/\.(html|bin|webmanifest)$/.test(f)||f.endsWith('/')||f.includes('valley-')).length-visits
 assert.equal(extra,0,'unexpected origin requests while offline')
 const report={engine,input:'touch',manifest:data.manifest.display,support,cached:data.cached,binaryDownloads:links.filter(f=>f.endsWith('.bin')).length,offlinePageRequests:extra,resume:true,continued:true,daily:true,web:createHash('sha256').update(readFileSync(resolve(dir,'index.html'))).digest('hex')}
 if(!process.env.WEB_ROOT)writeFileSync(resolve(root,'检查/离线续局-'+engine+'.json'),JSON.stringify(report,null,2))
 console.log('OK offline reload, saved match continuation, new move, bookmarked game and daily shortcut without network')
}finally{
   await b.close();app.close();app.closeAllConnections?.()
}
