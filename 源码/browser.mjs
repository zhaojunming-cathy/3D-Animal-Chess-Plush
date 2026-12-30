import {fromModules,root} from './packages.mjs'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
export const testPath=pathToFileURL(resolve(root,'检查/film.html')).href
export const gamePath=pathToFileURL(resolve(root,'竹影木灵-棋谷奇遇.html')).href
export async function launch(engine='chromium'){
 const pw=fromModules('playwright-core')
 return await pw[engine].launch(engine==='chromium'?{channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-gpu-watchdog','--disable-background-timer-throttling','--disable-renderer-backgrounding']}:engine==='firefox'?{firefoxUserPrefs:{'webgl.force-enabled':true,'webgl.disabled':false}}:{})
}
export async function fixture(browser,{w=390,h=844,pr=1,touch=false,film=true,query='',quiet=false,url=null}={}){
 const errors=[]
 const p=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:pr,isMobile:touch&&browser.browserType().name()!=='firefox',hasTouch:touch})
 p.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack?.slice(0,819))})
 p.on('console',m=>{
    let txt=m.text()
    if(m.type()==='error'){errors.push(txt);console.log('error',txt.slice(0,1660))}
    if(!quiet&&m.type()==='warning')console.log(txt.slice(0,246))
 })
 await p.goto((url||(film?testPath:gamePath))+(query?'?'+query:''),{timeout:238000})
 await p.waitForFunction(()=>!!window.film||window.error||document.querySelector('#app').dataset.ready==='yes'||document.querySelector('#wait b').textContent.includes('暂时'),null,{timeout:210000})
 const problem=await p.evaluate(()=>window.error||(!document.querySelector('#app').dataset.ready&&'not ready'))
 if(problem)throw Error(problem)
 const now=()=>p.evaluate(()=>window.film.now())
 const at=t=>p.evaluate(t=>window.film.advance(t),t)
 const after=async d=>p.evaluate(d=>window.film.advance(window.film.now().at+d),d)
 const snap=async(path,opts={})=>{
   await p.screenshot({path:resolve(root,path.includes('/')?path:'检查/'+path+'.png'),animations:'disabled',...opts})
 }
 const click=async(sel)=>{
   const q=p.locator(sel).first()
   if(touch)await q.tap({timeout:24000})
   else await q.click({timeout:24000})
 }
 const spot=async(x,y)=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y)
 const tap=async(i,point='mid')=>{
   const a=(await now()).points[i][point]
   await spot(...a)
 }
 return {p,now,at,after,snap,click,tap,spot,errors}
}
