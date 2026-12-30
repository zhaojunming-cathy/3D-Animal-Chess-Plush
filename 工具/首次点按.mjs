// Each run starts from an empty profile. The first tap must open the target
// and actually schedule music, ambient water, and a UI sound.
import {root} from '../源码/packages.mjs'
import {launch,gamePath} from '../源码/browser.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
process.chdir(root)
const engine=process.env.ENGINE||'chromium',b=await launch(engine)
const trials=[]
try{
 for(const entry of ['menu','lesson','grid']){
    const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:engine!=='firefox'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(112000)
    await p.addInitScript(()=>{
       const state=window.traceFirst={events:[],audio:[]}
       for(const name of ['pointerdown','pointerup','touchstart','touchend','click']){
           document.addEventListener(name,e=>state.events.push([name,e.pointerType||'']),{capture:true,passive:true})
       }
       const C=window.AudioContext||window.webkitAudioContext
       const spawn=C.prototype.createBufferSource
       C.prototype.createBufferSource=function(){
          const node=spawn.apply(this,arguments),start=node.start
          node.start=function(){
             const info={loop:node.loop,samples:node.buffer?.length||0,live:false}
             state.audio.push(info)
             const ret=start.apply(this,arguments)
             const check=()=>{if(node.context.state==='running'&&node.context.currentTime>0)info.live=true;else setTimeout(check,100)}
             check()
             return ret
          }
          return node
       }
    })
    await p.goto(gamePath+(entry==='grid'?'?mode=duo':''),{timeout:156000})
    await p.waitForFunction(grid=>{
       const a=document.getElementById('app')?.dataset
       return a?.ready==='yes'&&(!grid||a.phase==='turn')
    },entry==='grid')
    const selector=entry==='menu'?'[data-go="playmates"]':entry==='lesson'?'[data-go="teach"]':'[data-index="4"]'
    await p.locator(selector).first().tap()
    const visible=()=>p.waitForFunction(entry=>{
       const a=document.getElementById('app')?.dataset
       if(entry==='menu')return !!document.querySelector('[data-do="play-duo"]')
       if(entry==='lesson')return a?.place==='play'&&a.lesson==='yes'
       return Number(a?.ply)===1
    },entry,{timeout:39000})
    try{
      await visible()
      await p.waitForFunction(()=>traceFirst.audio.some(e=>!e.loop&&e.samples>0&&e.live)&&traceFirst.audio.filter(e=>e.live&&e.samples>0&&e.loop).length===2,null,{timeout:23000})
    }catch(e){
      console.log(entry,'failed',JSON.stringify(await p.evaluate(()=>traceFirst)))
      throw e
    }
    const data=await p.evaluate(()=>traceFirst)
    const count=what=>data.events.filter(e=>e[0]===what).length
    assert.equal(count('pointerdown'),1)
    assert.equal(count('pointerup'),1)
    if(entry!=='grid')assert.equal(count('click'),1)
    assert.deepEqual(errors,[])
    const row={entry,presses:count('pointerdown'),clicks:count('click'),beds:data.audio.filter(e=>e.live&&e.loop).length,effects:data.audio.filter(e=>e.live&&!e.loop).length}
    console.log('PASS',engine,row)
    trials.push(row)
    await p.close()
 }
 const game=createHash('sha256').update(readFileSync('竹影木灵-棋谷奇遇.html')).digest('hex')
 writeFileSync('检查/首次点按-'+engine+'.json',JSON.stringify({engine,game,trials},null,2))
}finally{await b.close()}
