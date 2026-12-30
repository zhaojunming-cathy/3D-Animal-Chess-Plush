import {launch,fixture} from '../源码/browser.mjs'
import {root} from '../源码/packages.mjs'
import {resolve} from 'node:path'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const engine=process.env.ENGINE||'chromium',browser=await launch(engine)
const testing=process.argv.includes('--production')
try{
 const {p,after,click,snap,errors,now}=await fixture(browser,{w:390,h:844,touch:engine!=='firefox',film:!testing})
 const act=k=>click('[data-go='+k+']')
 const tick=d=>testing?p.waitForTimeout(d*1000):after(d)
 const save=async (key,wide=false,down=false)=>{
   await p.locator('.postcardPhoto').waitFor({timeout:19000})
   const png=Buffer.from((await p.locator('.postcardPhoto').getAttribute('src')).split(',')[1],'base64')
   assert.equal(png.readUInt32BE(16),wide?1500:1080)
   assert.equal(png.readUInt32BE(20),wide?1150:1350)
   assert.ok(png.length>170000)
   if(down){
     const promise=p.waitForEvent('download',{timeout:10000})
     await click('[data-do=saveImage]')
     const f=await promise
     assert.ok(f.suggestedFilename().endsWith('.png'))
     assert.ok(readFileSync(await f.path()).equals(png))
   }
   const stem=testing?'实机-':''
   writeFileSync(resolve(root,'检查',stem+key+'.png'),png)
   if(down)await snap(stem+'拍照窗口-'+key)
   await click('#dismiss')
   console.log(engine,stem+key,Math.round(png.length/1024)+'KB')
 }
 await act('cast')
 await tick(.4)
 await click('#emotionNext')
 await tick(.1)
 await snap('明信片-八兽谱')
 await click('#photoBtn');await save('木灵-开心',false,true)
 for(let m=0;m<6;m++)await click('#emotionNext')
 await tick(.1)
 await click('#photoBtn');await save('木灵-害怕')
 if(!testing){
    for(let i=1;i<=8;i++){
       await click('[data-rank="'+i+'"]')
       await click('#stunt');await tick(i===8?.611:.791)
       await click('#photoBtn');await save('木灵-出招'+i)
       await tick(2.1)
    }
 }
 await click('#exitAlbum');await act('show');await tick(.4)
 await act('pausetake')
 await p.locator('#seekTake').evaluate(e=>{e.value=2800;e.dispatchEvent(new Event('input',{bubbles:true}))})
 await tick(.06)
 if(!testing)assert.equal((await now()).clip,2.8)
 await act('frameNext');await tick(.055)
 if(!testing)assert.equal((await now()).clip,85/30)
 await act('frameBack');await tick(.055)
 if(!testing)assert.equal((await now()).clip,2.8)
 await snap('明信片-停格')
 await act('photo');await save('木灵-狮虎初遇',true,true)
 await act('pausetake');await tick(.4)
 if(!testing)assert.ok((await now()).clip>3.16)
 await act('backstage')
 await act('playmates');await click('[data-do=play-duo]');await tick(1.5)
 await p.waitForSelector('[data-phase="turn"]',{timeout:16000})
 assert.equal(await p.locator('.cell').count(),16)
 assert.deepEqual(errors,[])
 console.log('OK download, pause, seek, step, resume, start new match, no rendering errors')
}finally{await browser.close()}
