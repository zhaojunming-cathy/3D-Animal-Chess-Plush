import assert from 'node:assert/strict'
import {writeGLB} from './asset.js'
const dt=1/60
export function writer(d,bytes){
 const buffers=[bytes],timeline=new Map()
 let off=bytes.length
 function values(floats,type,limits=false,componentType=5126,target){
   const n=type==='SCALAR'?1:type==='VEC4'?4:type==='VEC2'?2:3
   const data=componentType===5123?new Uint16Array(floats):new Float32Array(floats)
   const buffer=Buffer.from(data.buffer)
   assert.ok(off%4===0&&data.every(Number.isFinite))
   const view=d.bufferViews.push({byteOffset:off,buffer:0,byteLength:buffer.byteLength,target})-1
   buffers.push(buffer);off+=buffer.byteLength
   if(off%4){const pad=4-off%4;buffers.push(Buffer.alloc(pad));off+=pad}
   const info={type,componentType,count:floats.length/n,bufferView:view}
   if(limits){
     info.min=Array(n).fill(Infinity);info.max=Array(n).fill(-Infinity)
     for(let i=0;i<data.length;i++){info.min[i%n]=Math.min(info.min[i%n],data[i]);info.max[i%n]=Math.max(info.max[i%n],data[i])}
   }
   return d.accessors.push(info)-1
 }
 function times(ids){
   const key=ids.join(',')
   if(!timeline.has(key))timeline.set(key,values(ids.map(i=>i*dt),'SCALAR',true))
   return timeline.get(key)
 }
 const meshes=new Map(),materials=new Map()
 function insert(o){
    const g=o.geometry,m=o.material
    if(!meshes.has(g)){
       const attributes={POSITION:values(g.attributes.position.array,'VEC3',true,5126,34962),NORMAL:values(g.attributes.normal.array,'VEC3',false,5126,34962)}
       const indices=values(g.index.array,'SCALAR',false,5123,34963)
       meshes.set(g,{attributes,indices})
    }
    if(!materials.has(m)){
       const def={pbrMetallicRoughness:{baseColorFactor:[...m.color.toArray(),1],metallicFactor:m.metalness,roughnessFactor:m.roughness}}
       materials.set(m,d.materials.push(def)-1)
    }
    return d.meshes.push({name:o.name,primitives:[{...meshes.get(g),material:materials.get(m)}]})-1
 }
 function bytesOut(){d.buffers[0].byteLength=off;return writeGLB(d,Buffer.concat(buffers))}
 return {values,times,insert,bytesOut}
}
