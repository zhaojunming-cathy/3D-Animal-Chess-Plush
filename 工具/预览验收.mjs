import {root} from '../源码/packages.mjs'
import {launch} from '../源码/browser.mjs'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {existsSync,statSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
process.chdir(root)
const production=!process.argv.includes('--draft')
const b=await launch('chromium')
try{
 const p=await b.newPage({viewport:{width:1300,height:818}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('requestfailed',r=>{
   const url=decodeURI(r.url())
   if(!production&&url.endsWith('/狮虎初遇-Blender实渲.mp4'))return
   if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push([r.failure()?.errorText,url])
 })
 await p.goto(pathToFileURL(resolve('作品预览.html')).href,{timeout:90000})
 const test=async w=>{
    const h=w>=800?850:812
    await p.setViewportSize({width:w,height:h})
    await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.src&&!i.loading).map(i=>i.decode()))})
    const result=await p.evaluate(()=>{
       const fields=['header','.lead','section','#cards .card','.director','footer','#filmsList','.movie .row']
       return fields.flatMap(sel=>[...document.querySelectorAll(sel)].map(e=>[sel,e.scrollWidth-e.clientWidth])).filter(([sel,n])=>n>3)
    })
    assert.deepEqual(result,[],JSON.stringify([w,result]))
    if([1300,390,320,844].includes(w))await p.screenshot({path:'检查/作品-'+w+'.jpg',quality:89})
    console.log('Layout',w)
 }
 for(let w of [1300,1024,844,784,768,412,390,320])await test(w)
 const set=async(group,i)=>p.locator('#'+group+' button').nth(i).click()
 for(let [group,len,keys] of [['stills',6,['pc','phone']],['moments',4,['ensemble']]]){
   for(let i=0;i<len;i++){
     await set(group,i)
     for(let key of keys)await p.locator('#'+key).evaluate(el=>el.decode())
   }
 }
 await p.setViewportSize({width:1150,height:800})
 await p.locator('#library').scrollIntoViewIfNeeded()
 await p.evaluate(()=>Promise.all([...document.querySelectorAll('#cards img')].map(el=>{el.loading='eager';return el.decode()})))
 await p.locator('#cards').screenshot({path:'检查/明信片合集.jpg',quality:92})
 await p.locator('#cards button').first().click()
 for(let i=0;i<11;i++){
    await p.locator('#detail').evaluate(n=>n.decode())
    await p.locator('#next').click()
 }
 await p.locator('#done').click()
 const seen=new Set()
 for(let i=production?0:1;i<4;i++){
    await set('filmsList',i)
    const url=await p.locator('video').evaluate(v=>v.src)
    assert.ok(!seen.has(url));seen.add(url)
    await p.locator('#watch').click()
    await p.waitForFunction(()=>document.querySelector('video').currentTime>.09,null,{timeout:31000})
    const data=await p.locator('video').evaluate(v=>{v.pause();return [v.videoWidth,v.videoHeight,v.duration]})
    console.log('Video',i,...data)
    const [w,h,d]=[[1280,720,7],[1280,800,30],[780,1688,30],[780,1688,23.2]][i]
    assert.ok(Math.abs(data[2]-d)<.1&&data[0]===w&&data[1]===h)
 }
 const paths=new Set(await p.evaluate(()=>[...document.querySelectorAll('a[href],img[src]')].map(x=>x.href||x.src)))
 for(let url of paths)assert.ok(existsSync(fileURLToPath(url))&&statSync(fileURLToPath(url)).size>0,url)
 assert.deepEqual(errors,[])
 if(production)writeFileSync('检查/作品页验收.json',JSON.stringify({widths:[1300,1024,844,784,768,412,390,320],videos:seen.size,paths:paths.size,avatars:8},null,2))
 console.log('OK playable films, local links',paths.size,'full-size screenshots, 8 cards')
}finally{await b.close()}
