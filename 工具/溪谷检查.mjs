import {fixture,launch} from '../源码/browser.mjs'
import assert from 'node:assert/strict'
const b=await launch()
try{
 const {p,spot,now,at,after,snap,errors}=await fixture(b,{w:390,h:844,touch:true,query:'mode=open&skip=1'})
 let s=await at(3.04);await snap('pond-vertical')
 console.log('portrait',s.stats)
 await spot(165,633);s=await after(.282);await snap('pond-wave')
 assert.equal(s.ply,0)
 for(const [w,h] of [[1440,900],[844,390],[768,1024],[320,568],[393,710]]){
   await p.setViewportSize({width:w,height:h});await p.evaluate(()=>window.dispatchEvent(new Event('resize')))
   s=await after(2.42);await snap('pond'+w)
   console.log(w,s.stats)
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
