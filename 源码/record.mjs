// Deterministic 30 fps capture from the bundled 3D game. All moves go through
// the same pointer handlers and referee as a normal match. Only the clock is manual.
import {root} from './packages.mjs'
import {fixture,launch} from './browser.mjs'
import {mkdirSync,existsSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {mix,encode,redub} from '../工具/影片声音.mjs'
import assert from 'node:assert/strict'
const opt=name=>process.argv.includes('--'+name)
const album=opt('album'),port=opt('phone'),dry=opt('check'),resume=opt('resume')
const fps=30,w=port?390:1280,h=port?844:800,pr=port?2:1
const name=album?'八兽谱-八种绝招':port?'棋谷奇遇-手机实机':'棋谷奇遇-电脑实机'
const folder=resolve(root,'检查',album?'album-video':port?'phone-video':'pc-video')
const certificate=resolve(folder,'timeline.json')
const length=album?696:900
const actions=new Map(album?
 Array.from({length:8},(_,i)=>[[i*87,'[data-rank="'+(i+1)+'"]'],[i*87+15,'#stunt']]).flat():
 [[42,'[data-go=teach]'],[93,13],[382,13],[404,14],[583,'#toHome'],[609,'[data-go=solo]'],[650,'[data-do=play-welcome]'],[705,9],[725,5]])
const jpeg=i=>resolve(folder,String(i).padStart(4,'0')+'.jpg')
mkdirSync(folder,{recursive:true})
if(!opt('encode')){
 const browser=await launch('chromium')
 try{
   const {p,errors,now}=await fixture(browser,{w,h,pr,touch:port,query:'seed=7'+(album?'&gallery=1&skip=1':'')})
   p.setDefaultTimeout(90000)
   const client=await p.context().newCDPSession(p)
   await p.evaluate(()=>{
      const css=document.createElement('style')
      css.textContent='*{transition:none!important;animation:none!important}'
      document.head.appendChild(css)
      const mark=document.createElement('div')
      mark.style.cssText='position:fixed;left:0;top:0;display:none;pointer-events:none;background:#fff8bb39;border:2px solid #fff2b5;border-radius:100%;box-shadow:0 0 3px #a5510f,inset 0 0 5px #ffe7a7;width:33px;height:33px;z-index:19;'
      document.body.appendChild(mark)
      window.stampTouch=(x,y,f)=>{
         mark.style.display=f>=1?'none':'block'
         mark.style.opacity=String(1-f)
         mark.style.transform='translate('+(x-16.5)+'px,'+(y-16.5)+'px) scale('+(f*.87+.57)+')'
      }
   })
   let touch=[0,0,-99],previous='',records=[],events
   for(let i=0;i<length;i++){
      const a=actions.get(i)
      const phase=await p.evaluate(([i,x,y,last,fps])=>{
         window.stampTouch(x,y,Math.min(1,(i-last)/14))
         const q=window.film.advance(i/fps)
         return [q.ply,q.anim?.type||'',q.anim?.actor||0,q.selected,q.album?.k||0,q.level||0,q.page,q.place,q.mode,q.anim?.scene||false]
      },[i,...touch,fps])
      if(a!==undefined){
         let target
         if(typeof a==='number'){
            target=await p.evaluate(i=>window.film.now().points[i].mid,a)
            if(phase[1])throw Error('Animation not finished '+i+' '+phase.join(' / '))
         }else{
            const box=await p.locator(a).first().boundingBox()
            if(!box)throw Error('Missing button '+a)
            target=[box.x+box.width/2,box.y+box.height/2]
         }
         console.log('Input',i,a,phase.join(' '))
         if(port)await p.touchscreen.tap(...target)
         else await p.mouse.click(...target)
         await p.evaluate(([x,y])=>{window.stampTouch(x,y,0);window.film.frame()},target)
         touch=[...target,i]
      }
      if(phase.join()!==previous){records.push({frame:i,phase});previous=phase.join()}
      if(!dry&&(!resume||!existsSync(jpeg(i)))){
         const {data}=await client.send('Page.captureScreenshot',{format:'jpeg',quality:95,clip:{x:0,y:0,width:w,height:h,scale:pr},fromSurface:true,optimizeForSpeed:true})
         writeFileSync(jpeg(i),Buffer.from(data,'base64'))
      }
      if(errors.length)throw Error(errors[0])
      if(i%90===0)console.log(new Date().toISOString(),i,phase.join('/'))
   }
   const q=await now()
   if(album){assert.equal(q.album.k,8);assert.equal(new Set(records.map(o=>o.phase[4])).size,8)}
   else{
     assert.ok(q.j.tutorial);assert.equal(q.mode,'welcome');assert.ok(q.ply>=2)
     assert(records.some(o=>o.phase[1]==='take'&&o.phase[9]))
     assert(records.some(o=>o.phase[1]==='upset'))
     assert(records.some(o=>o.phase[1]==='flip'&&o.phase[2]===-3))
   }
   events=q.sounds
   if(!dry)writeFileSync(certificate,JSON.stringify({events,records,fps,length},null,2))
   console.log('Verified',records.length,'transitions',events.length,'sound cues')
 }finally{await browser.close()}
}
if(!dry){
 const {events}=JSON.parse(readFileSync(certificate,'utf8')),sound=resolve(folder,'sound.wav')
 mix(sound,length/fps,events,{music:'bamboo',water:.324,bg:.49,offset:album?18:0})
 if(opt('redub'))redub(resolve(root,'预览',name+'.mp4'),sound,length,fps)
 else encode(resolve(root,'预览',name+'.mp4'),resolve(folder,'%04d.jpg'),sound,fps,length,0,name)
}
