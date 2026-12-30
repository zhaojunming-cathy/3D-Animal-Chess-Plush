import assert from 'node:assert/strict'
import {root,fromModules} from '../源码/packages.mjs'
import {launch} from '../源码/browser.mjs'
import {resolve} from 'node:path'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
process.chdir(root)
const report={}
for(let k of ['elephant','lion','tiger','leopard','wolf','dog','cat','mouse']){
 const b=readFileSync('美术/会动的八兽/'+k+'.glb'),g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
 const validator=fromModules('gltf-validator')
 const r=await validator.validateBytes(new Uint8Array(b))
 report[k]={size:b.length,errors:r.issues.numErrors,warnings:r.issues.numWarnings,images:g.images.length,facial:g.meshes.find(m=>m.extras?.targetNames?.includes('Fear')).extras.targetNames}
 if(r.issues.numErrors)console.log(k,r.issues.messages.filter(m=>m.severity===0).slice(0,2))
 console.log(k,report[k].errors,report[k].warnings,report[k].images)
}
assert.ok(Object.values(report).every(r=>r.errors===0&&r.warnings===0&&r.facial.length===12))
writeFileSync('检查/GLB.json',JSON.stringify(report,null,2))
let b=await launch()
try{
 const errors=[]
 const p=await b.newPage({viewport:{width:1120,height:576}})
 p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,700))})
 await p.goto(pathToFileURL(resolve('检查/probe.html')).href,{timeout:160000})
 await p.waitForFunction(()=>!!window.poseAll||!!window.err,null,{timeout:176000})
 const error=await p.evaluate(()=>window.err)
 if(error)throw Error(error)
 for(let id of ['Base','Joy','Fear','Puff','Surprise','Proud','Roar','Upset','BaseHD']){
  const q=await p.evaluate(id=>window.poseAll(id.replace('HD',''),!id.includes('HD')),id)
  writeFileSync('检查/cast-'+id+'.png',Buffer.from(q,'base64'));console.log(id)
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
