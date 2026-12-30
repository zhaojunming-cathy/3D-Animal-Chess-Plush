// Stress test only. Count WebGL allocations from a fresh, controlled-clock
// instance. Each interval revisits the same scene at exactly the same layout.
import {root} from '../源码/packages.mjs'
import {launch,testPath} from '../源码/browser.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.chdir(root)
const browser=await launch()
const series=[],errors=[]
try{
 const tab=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true})
 tab.on('pageerror',e=>errors.push(e.message))
 tab.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,120))})
 await tab.addInitScript(()=>{
   const proto=WebGL2RenderingContext.prototype
   const counts={},created={}
   const types=['Texture','Buffer','Framebuffer','Renderbuffer','VertexArray','Program','Shader']
   for(const t of types){
     const keys=new WeakSet()
     counts[t]=created[t]=0
     const allocate=proto['create'+t],dispose=proto['delete'+t]
     proto['create'+t]=function(...args){
       const node=allocate.apply(this,args)
       if(node){keys.add(node);++created[t];++counts[t]}
       return node
     }
     proto['delete'+t]=function(node){
       if(node&&keys.has(node)){keys.delete(node);--counts[t]}
       return dispose.call(this,node)
     }
   }
   window.resourceStats=()=>({created:{...created},counts:{...counts}})
 })
 await tab.goto(testPath+'?mode=pair&skip=1',{timeout:120000})
 await tab.waitForFunction(()=>window.film&&document.querySelector('#app').dataset.ready==='yes',null,{timeout:110000})
 const tick=async(t=1)=>tab.evaluate(t=>{const a=film.now();const q=film.advance(a.at+t);return {phase:q.place,board:q.board,ply:q.ply,theme:q.pref.season,page:q.page,calls:q.stats.calls}},t)
 const click=async selector=>tab.evaluate(selector=>{const b=document.querySelector(selector);if(!b||b.disabled||!b.getClientRects().length)throw Error('Unavailable '+selector);b.click()},selector)
 const initial=await tick(1.1)
 assert.equal(initial.phase,'play')
 const cycle=async step=>{
    const season=step%3
    const [width,height]=[[390,844],[812,375],[768,1024]][season]
    await tab.setViewportSize({width,height})
    await tab.evaluate(()=>window.dispatchEvent(new Event('resize')))
    await tick(.21)
    await click('#settings')
    await click('[data-do=option-season-'+season+']')
    await click('#dismiss')
    const start=await tick(.92)
    assert.equal(start.theme,season)
    await click('#albumBtn')
    await tick(.15)
    await click('[data-rank="'+(step%8+1)+'"]')
    await tick(.33)
    await click('#duelPick')
    await click('[data-do=spar-'+((step+4)%8+1)+']')
    const clip=await tick(.845)
    assert.equal(clip.phase,'clip')
    await tick(7.4)
    await click('[data-go=backstage]')
    await tick(.29)
    await click('#exitAlbum')
    const after=await tick(.66)
    assert.equal(after.phase,'play')
    assert.equal(after.ply,initial.ply)
    assert.deepEqual(after.board,initial.board)
    assert.ok(after.calls>0)
 }
 const groups=Number(process.env.STRESS_GROUPS||4)
 for(let n=0;n<groups;n++){
    for(let k=1;k<=24;k++)await cycle(k)
    const row=await tab.evaluate(()=>window.resourceStats())
    series.push(row)
    console.log((n+1)*24,'changes',JSON.stringify(row))
 }
 assert.deepEqual(errors,[])
 // After all characters and layouts have been warmed up the live WebGL
 // handles should remain at their baseline. This is not a GPU memory estimate.
 if(groups>=3)assert.deepEqual(series.at(-1).counts,series.at(-2).counts)
 const report={mode:'controlled-clock',engine:'chromium',cycles:24*groups,series,errors,bundle:createHash('sha256').update(readFileSync('检查/film.html')).digest('hex')}
 writeFileSync('检查/场景耐久.json',JSON.stringify(report,null,2))
 console.log('PASS repeated themes, rotation, album duels and board restoration. Handles stable.')
}finally{await browser.close()}
