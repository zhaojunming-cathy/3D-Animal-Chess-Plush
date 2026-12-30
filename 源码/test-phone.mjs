import {ffmpeg,fromModules} from './packages.mjs'
import {openPhone} from './phone.mjs'
const {chromium}=fromModules('playwright-core')
const jsQR=fromModules('jsqr')
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const ff=ffmpeg
const link=await openPhone({test:true})
let browser
try{
 const {link:address,localLink,route,stop}=link
 for(const path of ['/','/素材/elephant.glb','/源码/phone.mjs','/unrelated',route+'more']){
  assert.equal((await fetch(new URL(path,address))).status,404)
 }
 const bad=await fetch(address,{method:'POST'});assert.equal(bad.status,405)
 const response=await fetch(address)
 assert.equal(response.status,200)
 assert.equal(response.headers.get('content-encoding'),'gzip')
 const data=Buffer.from(await response.arrayBuffer())
 assert.equal(data.toString('utf8').replace('<meta name="valley-peer" content="1">',''),readFileSync('竹影木灵-棋谷奇遇.html','utf8'))
 console.log('Isolated HTTP endpoint, file equality, method and path checks passed',data.length)
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-gpu-watchdog']})
 let errors=[]
 const page=await browser.newPage({viewport:{width:1280,height:836}})
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(localLink,{timeout:65000})
 const capture=await page.locator('svg').screenshot({type:'png'})
 const width=capture.readUInt32BE(16),height=capture.readUInt32BE(20)
 const pix=execFileSync(ff,['-loglevel','error','-i','-','-f','rawvideo','-pix_fmt','rgba','-'],{input:capture,maxBuffer:4000000})
 const code=jsQR(new Uint8ClampedArray(pix),width,height)
 assert(code&&code.data===address)
 console.log('Decoded QR in browser, correct URL',width+'x'+height)
 const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true})
 mobile.on('pageerror',e=>errors.push(e.message))
 const blocked=[]
 mobile.on('request',req=>{if(req.url().startsWith('http')&&!req.url().startsWith(address))blocked.push(req.resourceType())})
 await mobile.goto(code.data,{timeout:80000})
 const stopSharing=async()=>{
   await page.getByText('关闭试玩服务').click()
   await page.getByText(/手机试玩服务已关闭/).waitFor()
   const r=await fetch(address).catch(()=>null)
   assert(r===null)
 }
 await mobile.waitForFunction(()=>document.querySelector('#app').dataset.ready==='yes',null,{timeout:160000})
 await mobile.tap('[data-go=solo]')
 await mobile.tap('[data-do=play-welcome]')
 const turn=async()=>await mobile.waitForFunction(()=>document.querySelector('#app').dataset.phase==='turn',null,{timeout:100000})
 await turn()
 assert.equal(await mobile.locator('.cell').count(),16)
 await mobile.tap('[data-index="9"]')
 assert.equal(await mobile.locator('.marker.capture').count(),1)
 await mobile.tap('[data-index="5"]');await turn()
 const square=async i=>mobile.locator('[data-index="'+i+'"]').getAttribute('aria-label')
 assert.equal(await mobile.locator('#north strong').textContent(),'7')
 assert.equal(await mobile.locator('#app').getAttribute('data-ply'),'2')
 assert.deepEqual(errors,[]);assert.deepEqual(blocked,[])
 console.log('Loaded game from QR, mouse capture and CPU reply passed with no external requests')
 await stopSharing()
 await mobile.tap('#undoBtn')
 assert.match(await square(5),/青方大象/)
 assert.match(await square(9),/红方小鼠/)
 console.log('Control stopped sharing, loaded phone page remained playable.')
}finally{
 link.stopAll()
 if(browser)await browser.close()
}
