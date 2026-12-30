import {fromModules} from './packages.mjs'
const {chromium}=fromModules('playwright-core')
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-gpu-watchdog']})
try{
 const w=+(process.env.W||744),h=+(process.env.H||744)
 const page=await browser.newPage({viewport:{width:w,height:h}})
 page.on('pageerror',e=>console.log(e.stack.slice(0,780)))
 page.on('console',m=>{if(['log','error','warning'].includes(m.type()))console.log(m.text().slice(0,1050))})
 await page.goto(new URL('../检查/probe.html',import.meta.url).href)
 await page.waitForFunction(()=>!!window.frameAt||!!window.err,null,{timeout:55000})
 const err=await page.evaluate(()=>window.err)
 if(err)throw new Error(err)
 for(let s of process.argv.slice(2)){
   let [i,...ts]=s.split(',')
   for(let t of ts){
     const b=await page.evaluate(([i,t])=>window.frameAt(i,t),[+i,+t])
     writeFileSync(fileURLToPath(new URL('../'+(process.env.OUT||'检查')+'/'+(process.env.PREFIX||'pond')+i+'-'+t+'.png',import.meta.url)),Buffer.from(b,'base64'))
   }
   console.log(s)
 }
}finally{await browser.close()}
