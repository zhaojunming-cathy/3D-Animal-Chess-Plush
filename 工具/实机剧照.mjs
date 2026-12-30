// The screenshots run the same Three.js camera, materials and input as the game.
import {launch,fixture} from '../源码/browser.mjs'
import {root} from '../源码/packages.mjs'
import {NAMES} from '../源码/rules.mjs'
import {mkdirSync,writeFileSync,copyFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
process.chdir(root)
const pics='预览/实机画面',cards='预览/明信片'
for(let dir of [pics,cards])mkdirSync(dir,{recursive:true})
for(const [i,name] of [[37,'招手'],[80,'受惊'],[113,'跃起']]){
 const file='检查/小虎实渲/shot_'+String(i).padStart(4,'0')+'.png'
 if(existsSync(file))copyFileSync(file,'预览/初遇-'+name+'.png')
}
const b=await launch()
try{
for(const phone of [false,true]){
 const label=phone?'手机':'电脑'
 const {p,now,click,tap,after,snap,errors}=await fixture(b,{w:phone?390:1440,h:phone?844:900,pr:phone?2:1,touch:phone,query:'seed=7'})
 const picture=name=>snap(pics+'/'+label+'-'+name+'.png')
 const go=k=>click('[data-go="'+k+'"]')
 await after(.604);await picture('大厅')
 await go('teach');await after(1.69);await picture('敲蛋')
 await tap(13);await after(1.609);await picture('破壳')
 await after(.738);await picture('孵化')
 await after(2.595);await after(1.061);await after(4.27)
 await tap(13);await after(.29);await picture('选中')
 await tap(14);await after(1.002);await picture('挥爪')
 await after(1.23);await picture('受惊')
 await after(.397);await picture('狮吼')
 await after(1.39);await picture('叶舟')
 await after(1.95);assert.equal((await now()).j.tutorial,true)
 await p.evaluate(()=>window.film.start('welcome'))
 await after(1.27);await picture('对弈')
 await tap(9);await after(.23);await tap(5);await after(1.117);await picture('鼠吃象')
 await after(1.661)
 await p.evaluate(()=>window.film.start('open'))
 await after(2.177);await picture('明棋')
 for(const [key,tag] of [[2,'月涧'],[1,'叠山']]){
    await click('#settings');await click('[data-do="option-season-'+key+'"]');await click('#dismiss')
    await after(.623);await picture(tag)
 }
 await click('#settings');await click('[data-do="option-season-0"]');await click('#dismiss')
 await click('#toHome');await go('cast');await after(.846);await picture('八兽谱')
 if(phone){
   const shoot=async name=>{
     await click('#photoBtn')
     const url=await p.locator('img.postcardPhoto').getAttribute('src',{timeout:14000})
     const bytes=Buffer.from(url.split(',')[1],'base64')
     assert.ok(bytes.length>200000)
     writeFileSync(resolve(cards,name+'.png'),bytes)
     await click('#dismiss')
   }
   await click('#emotionNext');await after(.259);await shoot('小虎招手')
   for(let i=0;i<6;i++)await click('#emotionNext')
   await after(.427);await shoot('小虎受惊')
   for(let k=1;k<=8;k++){
      await click('[data-rank="'+k+'"]')
      await click('#stunt')
      await after([0,.847,.808,.711,.808,.864,.871,.93,1.031][k])
      await shoot(k+'-'+NAMES[k])
      await after(2.25)
   }
 }
 assert.deepEqual(errors,[])
 console.log('Verified',label,phone?'with ten original cards':'')
 await p.close()
}
}finally{await b.close()}
