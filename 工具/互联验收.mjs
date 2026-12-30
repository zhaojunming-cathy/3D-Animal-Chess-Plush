// Two different engines, one production launcher. All server traffic stays
// on the loopback interface. Do not print the private route or room id.
import {root} from '../源码/packages.mjs'
import {launch} from '../源码/browser.mjs'
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.chdir(root)
const where=resolve(process.argv[2]||'.')
const {openPhone}=await import(pathToFileURL(join(where,'源码/phone.mjs')).href)
const game='竹影木灵-棋谷奇遇.html'
const digest=(dir,name)=>createHash('sha256').update(readFileSync(join(dir,name))).digest('hex')
const source=[game,'源码/phone.mjs','源码/rooms.mjs','源码/rules.mjs','源码/qrcode.mjs']
const verified=Object.fromEntries(source.map(n=>[n,digest(root,n)]))
for(const n of source)assert.equal(verified[n],digest(where,n),n)
const server=await openPhone({test:true})
const target=process.env.GUEST||'webkit'
const hosts=[],errors=[],summaries=[]
const one=n=>'[data-index="'+n+'"]'
const to=n=>'[data-do="'+n+'"]'
async function player(engine,mobile){
 const b=await launch(engine)
 hosts.push(b)
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:780},hasTouch:mobile,isMobile:mobile&&engine!=='firefox',deviceScaleFactor:1})
 p.setDefaultTimeout(105000)
 p.on('pageerror',e=>errors.push(e.name))
 p.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(server.link).origin)errors.push('ExternalRequest')})
 await p.goto(server.link,{timeout:200000})
 await p.waitForFunction(()=>document.querySelector('#app')?.dataset.ready==='yes',null,{timeout:226000})
 assert.ok(await p.evaluate(()=>!window.film&&!window.probe))
 const click=sel=>mobile?p.locator(sel).first().tap():p.locator(sel).first().click()
 const state=async n=>{
    await p.waitForFunction(({n,mobile})=>{
       const node=id=>document.getElementById(id)
       const d=node('app')?.dataset
       const turn=n%2===(mobile?1:0)?'轮到你了':'等待对手'
       return d?.ready==='yes'&&d.place==='play'&&Number(d.ply)===n&&d.phase==='turn'&&!node('netBar').hidden&&node('turn').textContent===turn
    },{n,mobile},{timeout:132000})
 }
 const labels=()=>p.locator('#grid [data-index]').evaluateAll(ns=>ns.map(x=>x.getAttribute('aria-label')))
 await click('[data-go="playmates"]')
 await click(to('network'))
 return {b,p,state,click,labels}
}
try{
 const a=await player('chromium',false)
 await a.click(to('host'))
 await a.p.locator('.tableCode b').waitFor({state:'visible'})
 const code=(await a.p.locator('.tableCode b').textContent()).trim()
 assert.ok(/^\d{6}$/.test(code))
 console.log('Host created from production package')
 const b=await player(target,true)
 await b.p.locator('#roomInput').fill(code)
 await b.click(to('join'))
 const board=async n=>{
    await Promise.all([a.state(n),b.state(n)])
    const [left,right]=await Promise.all([a.labels(),b.labels()])
    assert.equal(left.length,16)
    assert.deepEqual(left,right,'public board after turn '+n)
    assert.equal(left.filter(label=>label.includes('未翻的蛋')).length,16-n)
    assert.equal(await a.p.locator('#tagSouth').textContent(),'我')
    assert.equal(await b.p.locator('#tagNorth').textContent(),'我')
    summaries.push(n)
    console.log('Synchronized',n,'moves, 16 cells, seats and turn')
    return left
 }
 await board(0)
 await a.click(one(5))
 await board(1)
 await b.p.setViewportSize({width:844,height:390})
 await b.p.waitForFunction(()=>innerWidth>innerHeight)
 await b.click(one(6))
 const original=await board(2)
 await b.p.setViewportSize({width:390,height:844})
 await b.p.reload({timeout:190000})
 await b.p.waitForFunction(()=>document.querySelector('#app')?.dataset.ready==='yes',null,{timeout:226000})
 assert.deepEqual(await board(2),original)
 console.log('Guest returned to its previous seat on reload')
 let missed=0
 const drop=route=>{missed++;return route.abort('failed')}
 await b.p.route('**/room',drop)
 await b.p.waitForFunction(()=>document.getElementById('networkStatus')?.textContent.includes('重连'))
 assert.ok(missed>0)
 await a.click(one(9))
 await a.state(3)
 assert.deepEqual(await b.labels(),original)
 await b.p.unroute('**/room',drop)
 await board(3)
 console.log('Guest caught up after losing a server update')
 await b.click(one(10))
 await board(4)
 await b.click('#exitRoom')
 await b.click(to('depart'))
 await a.click(to('depart'))
 for(const f of [a,b]){
   await f.p.waitForFunction(()=>document.getElementById('app').dataset.place==='home')
   assert.equal(await f.p.evaluate(()=>sessionStorage.getItem('valley.lan.v1')),null)
 }
 assert.deepEqual(errors,[])
 const report={verified,fromArchive:where!==resolve(root),host:'chromium',guest:target,input:['mouse','touch'],production:true,loopback:true,summaries,comparedCells:summaries.length*16,portrait:true,landscape:true,sameTabRestored:true,missedUpdate:missed>0,continued:true,seatCleared:true,errors}
 writeFileSync('检查/互联验收-'+target+'.json',JSON.stringify(report,null,2)+'\n')
 console.log('PASS distinct engines, original launcher, guest rejoin, one missed turn restored, both left')
}finally{
 server.stopAll()
 await Promise.allSettled(hosts.map(browser=>browser.close()))
}
