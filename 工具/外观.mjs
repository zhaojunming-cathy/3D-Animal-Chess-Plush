import {fixture,launch} from '../源码/browser.mjs'
import {trims} from '../源码/journey.mjs'
import assert from 'node:assert/strict'
const b=await launch()
try{
 const {p,now,after,click,snap,errors}=await fixture(b,{w:1248,h:780,touch:true,query:'mode=open&skip=1'})
 await after(.876)
 const option=async(k,v)=>{
   await click('#settings')
   await click('[data-do="option-'+k+'-'+v+'"]')
   await click('#dismiss');await after(.18)
 }
 const dye=id=>p.evaluate(id=>window.film.previewTrim(id),id)
 for(const t of trims){
    await dye(t.id);await after(.751);await snap('trim-'+t.id)
 }
 await option('season',1);await dye('honey');await after(.47);await snap('wood-sunset')
 await option('season',2);await dye('moon');await after(.321);await snap('wood-moon')
 await option('quality','high');await after(.4);await snap('wood-high')
 await p.setViewportSize({width:390,height:844});await after(.75)
 await snap('wood-moonPhone')
 await option('season',1);await after(.88);await snap('wood-trayPhone')
 await option('view',2);await after(.73);await snap('wood-down')
 await option('view',1);await option('season',0);await after(.933);await snap('wood-side')
 assert.deepEqual(errors,[]);console.log('OK skins, landscapes, quality settings and lens')
}finally{await b.close()}
