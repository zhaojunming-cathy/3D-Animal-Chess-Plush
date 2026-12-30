import * as T from 'three'
import {original,bounds} from './asset.js'
import {poseOf,inward,shelves,partners,contactOffset} from '../源码/spirit.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const verify=process.argv.includes('--verify')
const final=[]
const fmt=v=>v.toArray().map(p=>Number(p.toFixed(4)))
export async function hand(k){
 const {rig,meter}=await original(k)
 const d=inward(k),root=rig.model.getObjectByName(k===2?'LionPawL':k===3?'TigerPawR':k===1?'ElephantTrunk':k===8?'ArmR':d>0?'PawR':'PawL')
 function sample(t){
   const a=poseOf(k,14,t);rig.pose(t,a)
   meter.scale.setScalar(1);meter.position.set(-2.16*d,0,0)
   meter.updateMatrixWorld(true)
   const points=[]
   root.traverse(o=>{
     if(!o.isMesh)return
     for(let i=0;i<o.geometry.attributes.position.count;i++)points.push(o.getVertexPosition(i,new T.Vector3()).applyMatrix4(o.matrixWorld))
   })
   points.sort((a,b)=>d*(b.x-a.x))
   const first=points[0],cap=points.filter(p=>Math.abs(p.x-first.x)<.022)
   const mid=cap.reduce((s,p)=>s.add(p),new T.Vector3()).multiplyScalar(1/cap.length)
   mid.x=first.x
   return {k,d,points,mid,head:new T.Box3().setFromObject(rig.head,true),base:new T.Box3().setFromObject(rig.base,true)}
 }
 return sample
}
for(let i of [8,3,4,6]){
 const j=partners[i]
 const a=await hand(i),b=await hand(j)
 const t=1.336,l=a(t),r=b(t)
 console.log(i,j,fmt(l.mid),fmt(r.mid),'head gap at x',Number((r.head.min.x-l.head.max.x).toFixed(4)))
 const y=Math.max(l.mid.y,r.mid.y),z=(l.mid.z+r.mid.z)*.5
 for(let s of [l,r]){
    let delta=new T.Vector3(.007*s.d,y,z).sub(s.mid).add(new T.Vector3(...(contactOffset[s.k]||[0,0,0])))
    console.log(s.k,'offset',fmt(delta))
 }
 const residual=r.mid.distanceTo(l.mid)
 let worstGap=Infinity,minChest=Infinity
 for(let frame=30;frame<=132;frame++){
   const f=frame/60
   const l=a(f),r=b(f)
   worstGap=Math.min(worstGap,r.mid.x-l.mid.x)
   minChest=Math.min(minChest,r.base.min.x-l.base.max.x)
 }
 console.log('gap minimum',worstGap.toFixed(4),'base separation',minChest.toFixed(4))
 final.push({pair:[i,j],time:t,left:fmt(l.mid),right:fmt(r.mid),residual,minimumHandGap:worstGap,baseGap:minChest})
 if(verify)assert(residual<.035&&worstGap>-.085&&minChest>1)
}
if(verify)fs.writeFileSync('检查/碰爪实测.json',JSON.stringify(final,null,2))
