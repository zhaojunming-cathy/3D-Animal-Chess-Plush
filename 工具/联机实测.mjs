import {fixture,launch} from '../源码/browser.mjs'
import {openPhone} from '../源码/phone.mjs'
import {legal} from '../源码/rules.mjs'
import assert from 'node:assert/strict'
const {stopAll,link}=await openPhone({test:true,film:true})
const b=await launch()
let h,g
try{
 h=await fixture(b,{w:1152,h:720,url:link})
 const open=async f=>{await f.after(.183);await f.click('[data-go=playmates]');await f.click('[data-do=network]')}
 await open(h);await h.click('[data-do=host]')
 const wait=(f,fn,x)=>f.p.waitForFunction(fn,x,{timeout:43000})
 await wait(h,()=>window.film.now().room?.code)
 const id=(await h.now()).room.code
 await h.after(.4);await h.snap('lan-wait')
 assert.ok(/^\d{6}$/.test(id))
 console.log('Host ready and waiting')
 g=await fixture(b,{w:390,h:844,touch:true,url:link})
 await open(g);await g.snap('lan-join')
 await g.p.fill('#roomInput','000000');await g.click('[data-do=join]')
 await wait(g,()=>document.querySelector('#roomError')?.textContent)
 await g.p.fill('#roomInput',id);await g.click('[data-do=join]')
 for(const f of [g,h]){
   await wait(f,()=>window.film.now().room?.active)
   await f.after(.2)
   let x=await f.now()
   assert.equal(x.room.side,f===g?-1:1)
   assert.equal(x.page,'')
 }
 await g.tap(8);await g.after(.4);assert.equal((await g.now()).ply,0)
 console.log('Guest and host picked sides')
 const turns=process.argv.includes('--full')?500:6
 for(let i=1;i<=turns;i++){
    const current=i%2?h:g
    const s=await current.now()
    assert.equal(s.room.active,true)
    const moves=legal(s.board,s.side)
    const {a,b:z}=moves.find(m=>m.a!==m.b&&s.board[m.b])||moves.find(m=>m.a===m.b)||moves[0]
    await current.tap(a)
    if(a!==z)await current.tap(z)
    for(const f of [current,current===h?g:h]){
       await wait(f,i=>window.film.now().room?.ply>=i,i)
       await f.after(3.5)
       const v=await f.now()
       assert.equal(v.ply,i)
       if(i===5)await f.snap(f===h?'lan-pc':'lan-phone')
    }
    assert.deepEqual((await h.now()).board,(await g.now()).board)
    if(i===2){
       await g.p.reload({timeout:90000})
       await wait(g,()=>window.film?.now().room?.active)
       assert.deepEqual((await h.now()).board,(await g.now()).board)
       console.log('Same-tab reconnection with restored public moves passed')
    }
    if((await h.now()).result){
       for(const f of [g,h]){
          assert.equal((await f.now()).j.archive[0].mode,'lan')
          await f.click('[data-do=rematch]')
       }
       for(const f of [g,h]){await wait(f,()=>window.film.now().room.round===2);assert.equal((await f.now()).ply,0)}
       console.log('Rematched after',i,'plies');break
    }
 }
 await g.click('#exitRoom');await g.click('[data-do=depart]')
 await wait(h,()=>window.film.now().page==='lost')
 await h.click('[data-do=depart]')
 for(const f of [h,g]){assert.equal((await f.now()).place,'home');assert.deepEqual(f.errors,[])}
 console.log('OK two clients, no browser errors, graceful disconnection')
} catch(e){
 for(let f of [h,g])if(f){try{const x=await f.now();console.log(x.room,x.page,x.place,x.ply,x.anim);await f.snap(f===h?'lan-badPC':'lan-badMobile')}catch{}}
 throw e
}finally{stopAll();await b.close()}
