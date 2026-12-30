import fs from 'node:fs'
import {parseGLB} from './asset.js'
import * as T from 'three'
import {names} from '../源码/spirit.js'
const tests=JSON.parse(fs.readFileSync(fs.existsSync('检查/复核帧表.json')?'检查/复核帧表.json':'检查/工程索引.json')).begin
const report={}
for(let role of names.slice(1)){
 const {doc,gltf}=await parseGLB(role,'美术/八兽动画/')
 const mixer=new T.AnimationMixer(gltf.scene)
 const names=new Map()
 gltf.scene.traverse(o=>{
   const idx=gltf.parser.associations.get(o)?.nodes
   if(idx!=null)names.set(doc.nodes[idx].name,o)
 })
 for(let [j,clip] of gltf.animations.entries()){
    const action=mixer.clipAction(clip)
    action.reset().setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play()
    const samples=new Set(j===17?[2,78,138,158,191,220,320,413]:j===14?[43,80,117]:j===6?[0,49,84,129]:j===16?[34,81,182]:j===15?[54,127,205]:[Math.round(clip.duration*23), Math.round(clip.duration*39)])
    for(let n of samples){
       mixer.setTime(n/60);gltf.scene.updateMatrixWorld(true)
       const fr=tests[j]+n
       report[fr]??={};report[fr][role]={}
       for(let [key,o] of names){
          const mid=gltf.parser.associations.get(o)?.nodes
          const probe=doc.nodes[mid].mesh
          const morph=probe==null?null:o.isMesh?o:o.children.find(m=>m.morphTargetInfluences)
          report[fr][role][key]=[o.matrixWorld.toArray(),morph?.morphTargetInfluences?.slice()||[]]
       }
    }
    mixer.stopAllAction()
 }
}
fs.writeFileSync('检查/关键姿态.json',JSON.stringify(report))
console.log('Standalone GLB samples',Object.keys(report).length)
