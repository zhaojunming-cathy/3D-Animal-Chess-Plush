// Deliver two different builds through the same test origin, then go offline.
// Usage: node 工具/更新验收.mjs path/to/previous/static/folder
import {root} from '../源码/packages.mjs'
import {launch} from '../源码/browser.mjs'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {resolve,extname,basename} from 'node:path'
import {createServer} from 'node:http'
if(!process.argv[2])throw Error('请传入上一版静态网站的本地目录，用于升级测试。')
const old=resolve(process.argv[2])
process.chdir(root)
const files=dir=>new Map(readdirSync(dir).filter(f=>/^(index\.html|offline\.js|app\.webmanifest|[\w-]+\.png|valley-\w+\.js|springs-\w+\.bin)$/.test(f)).map(f=>[f,readFileSync(resolve(dir,f))]))
const builds=[files(old),files('网页发行')]
const names=builds.map(set=>Array.from(set.keys()).find(f=>/^valley-.*\.js$/.test(f)))
const raw=builds.map(set=>Array.from(set.keys()).find(f=>f.endsWith('.bin')))
assert.ok(names[0]&&names[1]&&names[0]!==names[1]&&raw[0]&&raw[1])
const mime={'.bin':'application/octet-stream','.png':'image/png','.js':'application/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.webmanifest':'application/manifest+json'}
let revision=0
const requests=[[],[]]
const server=createServer((req,res)=>{
   const href=new URL(req.url,'http://127.0.0.1').pathname
   if(href==='/status')return res.writeHead(200,{'Content-Type':'text/html'}).end('<title>Offline upgrade test</title>')
   if(!href.startsWith('/game/'))return res.writeHead(404).end()
   const name=href.slice(6)||'index.html',payload=builds[revision].get(name)
   if(!payload)return res.writeHead(404).end()
   requests[revision].push(name)
   res.writeHead(200,{'Content-Type':mime[extname(name)],'Cache-Control':'no-store'})
   res.end(payload)
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const address='http://127.0.0.1:'+server.address().port
const b=await launch('chromium')
try{
 const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const observer=await ctx.newPage()
 await observer.goto(address+'/status')
 const errors=[]
 // Poll the resolved value explicitly. Unresolved Promise objects are truthy.
 const waitForWorker=async(stage,predicate)=>{
   const until=Date.now()+95000
   while(Date.now()<until){
     if(await observer.evaluate(predicate))return
     await new Promise(done=>setTimeout(done,100))
   }
   await show('timeout '+stage)
   throw Error('Service worker timed out during '+stage)
 }
 const show=async(tag)=>{
   if(!process.env.TRACE_UPGRADE)return
   console.log(tag,JSON.stringify({requests,info:await observer.evaluate(async()=>{
    const r=await navigator.serviceWorker.getRegistration('/game/')
    const out=[r?.active?.state,r?.waiting?.state]
    for(let k of await caches.keys()){
       const c=await caches.open(k),res=await c.match('/game/index.html')
       out.push([k,(await c.keys()).map(x=>x.url.split('/').pop()),(await res?.text())?.match(/valley-[0-9a-f]+\.js/)?.[0]])
    }
    return out
   })}))
 }
 const go=async ver=>{
   const p=await ctx.newPage()
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(110000)
   const main=await p.goto(address+'/game/')
   if(process.env.TRACE_UPGRADE)console.log('current document',main.status(),main.fromServiceWorker(),(await main.text()).match(/valley-[a-f0-9]+\.js/)?.[0])
   await show('navigation '+ver)
   await p.waitForFunction(()=>document.querySelector('#app')?.dataset.ready==='yes'&&document.documentElement.dataset.offline==='ready')
   await p.waitForFunction(()=>!!navigator.serviceWorker.controller)
   assert.equal(basename(await p.locator('#code').getAttribute('src')),names[ver])
   return p
 }
 const wait=(p,n)=>p.waitForFunction(n=>{const a=document.querySelector('#app')?.dataset;return a?.phase==='turn'&&Number(a.ply)===n},n)
 const read=p=>p.evaluate(()=>[...document.querySelectorAll('#grid button')].map(e=>e.getAttribute('aria-label')))
 const before=await go(0)
 await before.locator('[data-go=playmates]').tap()
 await before.locator('[data-do=play-duo]').tap()
 await wait(before,0)
 await before.locator('[data-index="4"]').tap();await wait(before,1)
 const position=await read(before)
 const cachesFor=()=>observer.evaluate(async()=>{let names=await caches.keys();return names.filter(n=>n.includes('/game/'))})
 assert.equal((await cachesFor()).length,1)
 console.log('OK first build installed and move saved')
 revision=1
 await before.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update()})
 await waitForWorker('installation',async()=>{
    const r=await navigator.serviceWorker.getRegistration('/game/')
    return r?.waiting?.state==='installed'
 })
 assert.equal((await cachesFor()).length,2)
 assert.ok(requests[1].includes(names[1])&&requests[1].includes('index.html'))
 assert.equal(basename(await before.locator('#code').getAttribute('src')),names[0])
 assert.equal(requests[1].filter(s=>s.endsWith('.bin')).length,Number(raw[0]!==raw[1]))
 console.log('OK upgrade waiting for the active game to close, new binary requests',requests[1].filter(f=>f.endsWith('.bin')).length)
 await show('waiting')
 await before.close()
 await waitForWorker('activation',async()=>{
    const r=await navigator.serviceWorker.getRegistration('/game/')
    return r?.active?.state==='activated'&&!r.waiting&&!r.installing&&(await caches.keys()).filter(n=>n.includes('/game/')).length===1
 })
 await show('activated')
 assert.equal((await cachesFor()).length,1)
 assert.equal(await observer.evaluate(async()=>{
    const content=await (await caches.match('/game/index.html')).text()
    return content.match(/valley-[a-f0-9]+\.js/)?.[0]
 }),names[1])
 const count=requests[1].length
 await ctx.setOffline(true)
 const after=await go(1)
 await after.locator('[data-go=return]').tap();await wait(after,1)
 assert.deepEqual(await read(after),position)
 await after.locator('[data-index="5"]').tap();await wait(after,2)
 assert.equal(requests[1].length,count)
 assert.deepEqual(errors,[])
 const result={programs:names,assets:raw,binaryFetches:requests.map(items=>items.filter(f=>f.endsWith('.bin')).length),pendingBeforeClose:true,activeCachesAfterUpgrade:1,offline:true,preserved:true}
 writeFileSync('检查/网页升级.json',JSON.stringify(result,null,2))
 console.log('PASS new build offline, one active cache, position and turn preserved')
}finally{await b.close();server.close();server.closeAllConnections?.()}
