// A standalone clip implicitly uses each unanimated glTF node's bind pose.
// When the same property occurs in a different NLA strip, Blender can
// evaluate an uncovered location as zero or an uncovered scale as one.
// Only for Blender import, expand the affected channels to explicit holds.
import {readGLB} from './asset.js'
import {writer} from './writer.js'
import {names} from '../源码/spirit.js'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const folder='检查/编排/'
fs.mkdirSync(folder,{recursive:true})
for(const role of names.slice(1)){
  const {doc:d,bytes}=readGLB(role,'美术/八兽动画/')
  const {values,bytesOut}=writer(d,bytes)
  const key=t=>t.node+'|'+t.path
  const targets=new Map()
  for(let a of d.animations)for(let ch of a.channels)targets.set(key(ch.target),ch.target)
  const fixed=new Map()
  for(let a of d.animations){
    const seen=new Set(a.channels.map(ch=>key(ch.target)))
    let duration=Math.max(...a.samplers.map(s=>d.accessors[s.input].max[0]))
    const input=values([0,duration],'SCALAR',true)
    for(let [k,target] of targets){
       if(seen.has(k))continue
       const {node,path}=target,o=d.nodes[node]
       const def=path==='rotation'?[0,0,0,1]:path==='scale'?[1,1,1]:[0,0,0]
       const w=path==='weights'
       const vals=o[path]??(w?d.meshes[o.mesh].weights:def)
       if(!fixed.has(k))fixed.set(k,values([...vals,...vals],w?'SCALAR':path==='rotation'?'VEC4':'VEC3'))
       const sampler=a.samplers.push({input,output:fixed.get(k),interpolation:'LINEAR'})-1
       a.channels.push({target,sampler})
    }
  }
  fs.writeFileSync(folder+role+'.glb',bytesOut())
  console.log(role,targets.size,'channels per action')
}
