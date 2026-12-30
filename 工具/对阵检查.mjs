import {launch,fixture} from '../源码/browser.mjs'
import {beats,TYPE} from '../源码/rules.mjs'
import {theatreSeconds} from '../源码/score.mjs'
import assert from 'node:assert/strict'
const b=await launch()
try{
 const {p,click,now,after,errors,snap}=await fixture(b,{touch:true,w:390,h:844})
 await after(.27);await click('[data-go=cast]');await after(.22)
 await snap('duel-gallery');await click('#duelPick');await snap('duel-choose')
 await click('[data-do=spar-2]')
 let s=await after(2.16);assert.equal(s.duel.actor,-2);await snap('duel-3v2')
 await click('[data-go=pausetake]');let hold=await after(.39);assert.equal(hold.clip,s.clip)
 await click('[data-go=pausetake]');s=await after(4);await snap('duel-result')
 await click('[data-go=rivals]');assert.equal((await now()).page,'rivals')
 await click('#dismiss')
 for(let k of TYPE){
    await click('[data-rank="'+k+'"]')
    for(let n of TYPE){
       await click('#duelPick');await click('[data-do=spar-'+n+']')
       const len=theatreSeconds((await now()).duel)
       const x=await after(.39*len)
       assert.equal(x.duel.actor,beats(k,-n)?k:-n);assert.equal(x.duel.victim,beats(k,-n)?-n:k)
       assert.equal(x.place,'clip')
       assert.ok(x.stats.triangles>5000)
       if(k===n&&k===3||k===1&&n===8||k+1===n)await snap('duel-'+k+'v'+n)
       s=await after(.65*len);assert.equal(s.j.leaves,10);assert.equal(s.j.archive.length,0)
       if(k===4&&n===4)await snap('duel-equal-end')
       await click('[data-go=backstage]');s=await after(.03);assert.equal(s.album.k,k)
    }
    console.log('OK',k,'x 8')
 }
 await click('#exitAlbum');s=await after(.2);assert.equal(s.place,'home')
 await click('[data-go=playmates]');await click('[data-do=play-pair]');await after(1.3)
 await click('#settings');await click('[data-do=option-drama-all]');await click('#dismiss')
 const tap=async i=>p.touchscreen.tap(...(await now()).points[i].mid)
 await tap(8);await tap(4);s=await after(1.257);assert.equal(s.anim.scene,true)
 await snap('duel-vertical');s=await after(2.84);assert.equal(s.board[4],1)
 await click('#albumBtn');await click('#duelPick');await click('[data-do=spar-7]');await after(.52)
 await click('[data-go=backstage]');await click('#exitAlbum');s=await after(.1)
 assert.equal(s.board[4],1);assert.equal(s.ply,1);assert.equal(s.place,'play')
 assert.deepEqual(errors,[]);console.log('OK all 64 matchups, continuity, vertical preview, no game changes')
}finally{await b.close()}
