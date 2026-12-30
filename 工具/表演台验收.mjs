import {root} from '../源码/packages.mjs'
import {launch} from '../源码/browser.mjs'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {readFileSync,existsSync,copyFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
process.chdir(root)
const draft=process.argv.includes('--draft')
const source='美术/狮虎表演台.html'
const page=draft?'检查/表演台试映/'+source:source
if(draft)copyFileSync(source,page)
const anim=JSON.parse(readFileSync('源码/遇见.json','utf8'))
const engine=process.env.ENGINE||'chromium'
const b=await launch(engine)
try{
 const p=await b.newPage({viewport:{width:1300,height:880},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(decodeURI(r.url()).slice(-75))})
 await p.goto(pathToFileURL(resolve(page)).href,{timeout:100000})
 await p.waitForFunction(()=>document.querySelector('video').readyState>=1||document.querySelector('video').error,null,{timeout:37000})
 const valid=await p.evaluate(()=>({ok:!document.querySelector('video').error,can:document.querySelector('video').canPlayType('video/mp4'),duration:document.querySelector('video').duration}))
 console.log(engine,'MP4',valid)
 if(engine==='chromium')assert.ok(valid.ok)
 if(valid.ok&&!draft)assert.ok(Math.abs(valid.duration-7)<.09)
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))})
 const role=k=>p.locator('[data-role="'+k+'"]').click()
 const seek=f=>p.locator('#playhead').evaluate((n,f)=>{n.value=f;n.dispatchEvent(new Event('input'))},f)
 const frame=async f=>{
    const n=await p.locator('#frame').innerText()
    assert.equal(Number(n),f)
    if(valid.ok&&(!draft||f<154))await p.waitForFunction(k=>{const v=document.querySelector('video');return !v.seeking&&Math.floor(v.currentTime*30+.001)+1===k},f,{timeout:15000})
 }
 async function read(k,f){
    const rows=await p.evaluate(()=>[...document.querySelectorAll('.trace')].map(node=>[node.dataset.key,node.querySelector('output').textContent]))
    assert.equal(rows.length,6)
    for(let [key,label] of rows)assert.equal(label,(100*anim[k][key][f-1]).toFixed(0)+'%')
 }
 for(let w of [1360,1080,1024,870,844,768,720,422,390,360,320]){
   await p.setViewportSize({width:w,height:w>=860?906:854})
   const result=await p.evaluate(()=>{
     const selectors=['body','header','.heading','.panelHead','.analysis','.bar','.rail','.filmRow','#story']
     return selectors.map(k=>{const n=document.querySelector(k);return [k,n.scrollWidth-n.clientWidth]}).filter(([k,d])=>d>2)
   })
   assert.deepEqual(result,[],'layout '+w+' '+JSON.stringify(result))
   if([1360,844,390,320].includes(w))await p.screenshot({path:'检查/表演台-'+(engine==='chromium'?'':engine+'-')+w+'.jpg',quality:91,fullPage:true})
 }
 if(valid.ok){
    await p.locator('#play').tap()
    await p.waitForFunction(()=>document.querySelector('video').currentTime>.12&&document.querySelector('video').readyState>=2&&!document.querySelector('video').paused,null,{timeout:31000})
    await p.locator('#play').tap()
 }
 await p.locator('[data-shot="73"]').tap()
 await frame(73)
 await p.setViewportSize({width:1240,height:822})
 for(let f of [37,65,73,80,96,113,141,184]){
    await p.locator('[data-shot="'+f+'"]').click()
    await frame(f)
    await p.locator('#proof').evaluate(n=>n.decode())
    assert.ok(await p.locator('#proof').isVisible())
    await role('Lion');await read('Lion',f)
    await role('Tiger');await read('Tiger',f)
 }
 if(valid.ok){
   await seek(79);await frame(79);await read('Tiger',79)
   await p.locator('#next').click();await frame(80)
   await p.keyboard.press('ArrowLeft');await frame(79)
   await p.locator('#prev').click();await frame(78)
   await p.keyboard.press('ArrowRight');await frame(79)
   const a=await p.locator('.track').first().boundingBox()
   await p.mouse.move(a.x+a.width*12/209,a.y+5);await p.mouse.down()
   await p.mouse.move(a.x+a.width*95/209,a.y+3,{steps:6});await p.mouse.up()
   assert.ok(Math.abs(Number(await p.locator('#frame').innerText())-96)<=1)
   await p.locator('#speed').selectOption('.5')
   await p.locator('#mute').click()
   await p.locator('#again').click()
   await p.waitForFunction(()=>document.querySelector('video').currentTime>.17&&!document.querySelector('video').paused,null,{timeout:15000})
   await p.locator('#play').click()
   assert.deepEqual(await p.evaluate(()=>{let v=document.querySelector('video');return [v.paused,v.muted,v.playbackRate]}),[true,true,.5])
   if(!draft){
      await p.locator('#speed').selectOption('1')
      await seek(207);await frame(207)
      await p.locator('#tap').click()
      await p.waitForFunction(()=>document.querySelector('video').ended,null,{timeout:16000})
      assert.equal(await p.locator('#frame').innerText(),'210')
      await p.keyboard.press('Home');await frame(1)
   }
 }
 if(!draft)for(let url of await p.evaluate(()=>[...document.links].map(a=>a.href)))assert.ok(existsSync(fileURLToPath(url)))
 assert.deepEqual(errors,[])
 if(!draft)writeFileSync('检查/表演台验收-'+engine+'.json',JSON.stringify({engine,widths:[1360,1080,1024,870,844,768,720,422,390,360,320],clips:8,values:96,playable:valid.ok,controls:valid.ok},null,2))
 console.log('PASS 11 widths, 8 rendered moments, 96 face/pose readings, both characters, touch slider and playback',valid.ok)
}finally{await b.close()}
