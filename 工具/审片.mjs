import {launch,fixture} from '../源码/browser.mjs'
import {root} from '../源码/packages.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
process.chdir(root)
const b=await launch()
try{
const cases=process.argv.slice(2)
for(let [w,h,device] of [[880,495,'land'],[412,892,'tall'],[1152,700,'desk']]){
 if(cases.length&&!cases.includes(device))continue
 const {p,at,now,errors}=await fixture(b,{w,h,query:'mode=duo&seed=126',touch:device==='tall'})
 await at(1.5)
 const snaps=async(name,opt)=>{
   const s=await p.evaluate(([name,opt])=>{
     if(name.startsWith('intro')||name.startsWith('home'))window.film.showcase(opt/30,name.startsWith('home')?'home':'story')
     else{
       let [a,b]=name.includes('vert')?[5,9]:name.includes('left')?[10,9]:[13,14]
       let last=name.startsWith('egg')?{a,b:a,type:'flip',actor:2}:{a,b,type:'take',actor:2,victim:-3}
       window.film.inspectShot(last,opt)
     }
     return window.film.image()
   },[name,opt])
   writeFileSync('检查/'+device+'-'+name+'-'+opt+'.jpg',Buffer.from(s,'base64'));console.log(device,name,opt)
 }
 for(const [key,fr] of Object.entries(device==='desk'?{home:[29,85],intro:[82,110]}:device==='land'?{intro:[26,84,100,114],egg:[.27,.408,.54,.77],take:[.212,.43,.525,.687,.774,.897],vert:[.53],left:[.42],home:[28]}:{intro:[29,84,101],take:[.687,.82],vert:[.46,.83],egg:[.417,.72],home:[24]})){
  for(let i of fr)await snaps(key,i)
 }
 assert.deepEqual(errors,[])
 await p.close()
}
}finally{await b.close()}
