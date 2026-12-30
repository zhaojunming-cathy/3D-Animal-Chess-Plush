import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as T from 'three'
import fs from 'node:fs'
export function readGLB(label, p = '素材/') {
  const b = fs.readFileSync(p + label + '.glb'),
    n = b.readUInt32LE(12)
  return { doc: JSON.parse(b.subarray(20, 20 + n)), bytes: b.subarray(28 + n) }
}
export function writeGLB(doc, bytes) {
  const json = Buffer.from(JSON.stringify(doc)),
    aligned = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32)
  json.copy(aligned)
  const h = Buffer.alloc(20)
  h.write('glTF')
  h.writeUInt32LE(2, 4)
  const tail = Buffer.alloc(8)
  const padded = Buffer.alloc(Math.ceil(bytes.length / 4) * 4)
  bytes.copy(padded)
  h.writeUInt32LE(28 + padded.length + aligned.length, 8)
  h.writeUInt32LE(aligned.length, 12)
  h.write('JSON', 16)
  tail.writeUInt32LE(padded.length)
  tail.write('BIN', 4)
  return Buffer.concat([h, aligned, tail, padded])
}
import {actor} from '../源码/actors.js'
import {names as types} from '../源码/spirit.js'
import assert from 'node:assert/strict'
export async function parseGLB(label,p='素材/'){
  const {doc,bytes}=readGLB(label,p)
  const g=structuredClone(doc)
  delete g.images;delete g.textures;delete g.samplers;delete g.materials
  for(const mesh of g.meshes)for(const prim of mesh.primitives)delete prim.material
  global.self=global
  const b=writeGLB(g,bytes)
  const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
  return {doc,bytes,gltf}
}
export async function original(k){
 const id=types[k]
 const {doc,bytes,gltf}=await parseGLB(id.toLowerCase(),'美术/会动的八兽/')
 const byNode=new Map()
 gltf.scene.traverse(o=>{
   const j=gltf.parser.associations.get(o)?.nodes
   if(j!==undefined)byNode.set(o,j)
 })
 assert.equal(byNode.size,doc.nodes.length)
 const stage=new T.Group()
 const rig=actor(stage,gltf.scene,id)
 const meter=new T.Group()
 meter.name=id+'_Mount'
 meter.scale.setScalar(.025)
 meter.add(stage)
 stage.name=id+'_Actor'
 rig.pose(0,{breathe:0})
 meter.updateMatrixWorld(true)
 return {doc,bytes,gltf,byNode,meter,stage,rig,id,k}
}
export function bounds(stage){
 const box=new T.Box3().setFromObject(stage,true)
 return [box.min.toArray(),box.max.toArray(),box.getCenter(new T.Vector3()).toArray()].map(a=>a.map(n=>n.toFixed(3)).join(' ')).join(' / ')
}
