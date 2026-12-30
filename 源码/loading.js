import {gunzipSync} from 'fflate'
import {materialise} from './web-data.js'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
const pack=__assetpack__
export const thinkCode=()=>pack.think
function unbase(str){
 const data=atob(str),b=new Uint8Array(data.length)
 for(let i=0;i<b.length;i++)b[i]=data.charCodeAt(i)
 return b
}
export function sound(index){return (__WEB__?pack.sounds[index].slice():unbase(pack.sounds[index])).buffer}
export async function load(report=()=>{},onAvailable){
 const garden=new T.TextureLoader().loadAsync(pack.garden?'data:image/jpeg;base64,'+pack.garden:document.getElementById('vistaPlate').src)
 if(__WEB__)await materialise(pack,report)
 onAvailable?.()
 const loader=new GLTFLoader()
 const pool=await Promise.all(pack.chunks.map(async s=>{
   let b=__WEB__?s.bytes:unbase(s.slice(1))
   if((__WEB__?s.kind:s[0])==='g'){
     if(typeof DecompressionStream==='undefined')return gunzipSync(b).buffer
     const stream=new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))
     return await new Response(stream).arrayBuffer()
   }
   return __WEB__?b:b.buffer
 }))
 const base=__WEB__?.44:.21
 report(base,'正在唤醒八兽')
 let loaded=0
 const cast=await Promise.all(pack.models.map(async (list,index)=>{
  const bin=await new Blob(list.map(i=>pool[i])).arrayBuffer()
  const {scene:s,parser}=await loader.parseAsync(bin,'')
  const lod=pack.lod[index]
  const indices=new Uint16Array(gunzipSync(__WEB__?lod.list:unbase(lod.list)).buffer)
  let bound=0
  s.traverse(o=>{
     if(!o.isMesh)return
     const a=parser.associations.get(o)
     const use=lod.head.find(([m,p])=>m===a?.meshes&&p===a?.primitives)
     if(use){o.geometry.userData.reduced=indices.subarray(use[2],use[2]+use[3]);bound++}
  })
  if(__FILM__&&bound<lod.head.length)console.warn('Partial board detail for model',index,bound,lod.head.length)
  report(base+(.603-base)*(++loaded)/8,'八兽入谷  '+loaded+' / 8')
  return s
 }))
 const raw=gunzipSync(__WEB__?pack.lights:unbase(pack.lights)),half=new Uint16Array(336*256*4)
 for(let i=0;i<336*256;i++){
   for(let j=0;j<3;j++)half[i*4+j]=T.DataUtils.toHalfFloat((raw[i*3+j]/36)**2)
   half[i*4+3]=15360
 }
 const lights=new T.DataTexture(half,336,256,T.RGBAFormat,T.HalfFloatType)
 lights.colorSpace=T.LinearSRGBColorSpace
 lights.mapping=T.CubeUVReflectionMapping
 lights.minFilter=lights.magFilter=T.LinearFilter
 lights.needsUpdate=true
 pack.chunks=pack.lights=pack.models=pack.lod=pack.garden=null
 let wood,normal
 cast[0].traverse(o=>{if(o.material?.map){wood=o.material.map;normal=o.material.normalMap}})
 return {lights,cast,wood,normal,garden:await garden}
}
