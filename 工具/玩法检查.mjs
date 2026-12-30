import {launch,fixture} from '../源码/browser.mjs'
import {daily} from '../源码/daily.mjs'
import {paths} from '../源码/paths.mjs'
import assert from 'node:assert/strict'
const b=await launch()
try{
 const {p,now,after,snap,click,tap,errors}=await fixture(b,{w:390,h:844,touch:true})
 const go=id=>click('[data-go="'+id+'"]')
 const act=id=>click('[data-do="'+id+'"]')
 const close=()=>click('#dismiss')
 const check=async(name,{take=true}={})=>{
   const s=await now();assert.equal(s.page,name)
   const dims=await p.evaluate(()=>{let a=document.querySelector('#sheetBody');return [a.clientWidth,a.scrollWidth,a.clientHeight,a.scrollHeight]})
   console.log(name,dims.join(' '));assert.ok(dims[0]>=dims[1]-1,name+' too wide')
   if(take)await snap('menu-'+name)
 }
 const settle=async()=>{
   for(let i=0;i<5;i++){
      const s=await now()
      if(!s.anim&&!s.bot||s.page)return s
      await after(s.anim?7.5:1.02)
   }
   throw Error('turn timed out')
 }
 await after(.7)
 for(const id of ['profile','honors','shop','records','playmates','solo','settings','help','levels','today']){
    await go(id);await check(id);await close()
 }
 await go('profile');await p.fill('#nickname','青山踏浪寻好友');await act('avatar-8');await act('saveProfile')
 let s=await after(.1);assert.equal(s.j.avatar,8);assert.equal(s.j.nick,'青山踏浪寻好友')
 await go('settings');await act('option-drama-fast');await act('option-shell-2');await act('option-labels-false')
 await p.locator('[data-vol=music]').press('ArrowLeft')
 await close()
 s=await now();assert.equal(s.pref.music,47);assert.equal(s.pref.drama,'fast');assert.equal(s.pref.shell,2);assert.equal(s.pref.labels,false)
 await go('solo');await act('skill-2');await act('play-open');s=await settle();assert.equal(s.mode,'open');assert.equal(s.difficulty,2);await snap('menu-maxname')
 await click('#toHome');await go('levels');await act('goal-1');await check('goal')
 await act('level-1');await settle()
 for(const [a,z] of paths[0]){await tap(a);if(a!==z)await tap(z);s=await settle()}
 assert.equal(s.j.stars,3);await check('end')
 await act('home');s=await after(.1);assert.equal(s.j.leaves,19)
 await go('shop');await act('buy-jade');await check('buy');await act('dye-jade');await close()
 s=await after(.15);assert.equal(s.j.wear,'jade');assert.equal(s.j.leaves,1);await snap('menu-jade')
 await go('today');await act('daily-new');s=await settle()
 assert.equal(s.mode,'daily');await snap('menu-daily')
 for(const [a,z] of daily().route){await tap(a);if(a!==z)await tap(z);s=await settle()}
 assert.equal(s.j.solved,1);await check('end',{take:false});await snap('menu-dailywon')
 await act('home');await go('honors');await act('claimAll');s=await now();assert.ok(s.j.claimed.includes('daily'));await close()
 await go('records');await snap('menu-archive');await act('recall-0');s=await after(.2);assert.equal(s.review,0)
 await click('#revPlay');s=await after(1.1);assert.equal(s.review,1);await snap('menu-review')
 await click('#resume');await check('records',{take:false});await close();assert.equal((await now()).place,'home')
 await go('show');s=await after(1.06);assert.equal(s.place,'clip');await go('pausetake');let t=s.clip
 s=await after(.35);assert.equal(s.clip,t);await go('pausetake');s=await after(1.807);await snap('menu-film')
 await after(5);await go('replay');s=await after(.3);assert.equal(s.place,'clip')
 await go('backstage');s=await after(.3);assert.equal(s.place,'home')
 assert.deepEqual(errors,[]);console.log('OK navigation, settings, profile, shopping, puzzles, earned currency, replay and theater')
}finally{await b.close()}
