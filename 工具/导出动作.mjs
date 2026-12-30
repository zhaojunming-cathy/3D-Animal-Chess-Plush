import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {original,parseGLB} from './asset.js'
import {names,partners,unit,tile,shelves,inward,poseOf} from '../源码/spirit.js'
import {petFace,hatchFace,skillEmotion,sampleTake} from '../源码/expressions.js'
import {bell,gate} from '../源码/math.js'
import {fileURLToPath} from 'node:url'
import validator from 'gltf-validator'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const fps=60,dt=1/fps
const dst='美术/八兽动画/'
fs.mkdirSync(dst,{recursive:true});fs.mkdirSync('检查',{recursive:true})
const pairs=[[8,1],[3,2],[4,5],[6,7]]
const manifest={fps,unit:'m',up:'Y',forward:'+Z',origin:'centre bottom of base',metresPerSquare:tile*unit,
  pairOffsetX:{},pairs:pairs.map(p=>p.map(k=>names[k])),roles:{}}
import {writer} from './writer.js'
const equal=(a,b)=>a.length===b.length&&a.every((f,i)=>Math.abs(f-b[i])<1e-7)
function hierarchy(actor,write){
 const {doc:d,meter,rig,id,byNode}=actor
 const channels=[],all=[],taken=new Set()
 let seq=0
 function visit(o){
   const index=byNode.get(o)??(d.nodes.push({})-1)
   const data=d.nodes[index]
   let name=(o.name||'Joint_'+seq++).replace(/[^a-zA-Z0-9_]/g,'')
   if(!name.startsWith(id))name=id+'_'+name
   while(taken.has(name))name+='_'+seq++
   taken.add(name);o.name=data.name=name
   delete data.children;delete data.matrix
   if(o.isMesh&&data.mesh==null)data.mesh=write.insert(o)
   if(data.mesh!=null)d.meshes[data.mesh].name=name+'_Geo'
   const track=(path,from)=>{
      const bind=from()
      channels.push({node:index,path,from,bind})
      if(path!=='weights')data[path]=bind
   }
   track('translation',()=>o.position.toArray())
   track('rotation',()=>o.quaternion.toArray())
   track('scale',()=>o.scale.toArray())
   let morph=null
   if(data.mesh!=null&&d.meshes[data.mesh].weights){
     morph=o.isMesh?o:o.children.find(x=>x.morphTargetInfluences)
     assert(morph?.morphTargetInfluences,'No morph driver on '+name)
     track('weights',()=>morph.morphTargetInfluences.slice())
     d.meshes[data.mesh].weights=morph.morphTargetInfluences.slice()
   }
   all.push({index,name,o,morph})
   const children=o.children.filter(c=>data.mesh==null||byNode.has(c))
   if(children.length)data.children=children.map(visit)
   return index
 }
 const root=visit(meter)
 d.scenes=[{name:id+'_Stage',nodes:[root]}]
 d.scene=0
 assert.equal(all.length,d.nodes.length)
 return {all,channels}
}
function frames(items){
 const ids=[0]
 for(let j=1;j<items.length-1;j++){
   if(equal(items[j-1],items[j])&&equal(items[j],items[j+1]))continue
   ids.push(j)
 }
 ids.push(items.length-1)
 return ids
}
function perform(k,i,t){
 if(i===17){
   const loud=inward(k)<0
   const a=sampleTake(loud?'Lion':'Tiger',t*30+1)
   a.breathe=a.natural=0;a.turn*=-1
   a.face=(loud?-.201:.162)*gate(t,.01,.449,6.453,7)
   a.look=loud?.009:.017
   if(loud)a.air=0
   if(k===1){a.trumpet=gate(t,2.1,2.806,3.914,4.644);a.noseTurn=-.295*a.trumpet}
   if(k===8){a.sprig=a.jump*.639;a.wave*=1.91}
   return a
 }
 const a=poseOf(k,i,t)
 const action=[0,11,3,4,5,6,1,10,10,10,8,9,7,2,0,0,0][i]
 const x=action?petFace(action,t):null
 switch(i){
   case 0:a.expression={Curious:gate(t,.69,1.42,2.12,2.741),Joy:gate(t,2.72,3.24,3.81,4.526),Listen:gate(t,4.55,4.962,5.942,6.991)};break
   case 1:a.expression={Curious:gate(t,0,.161,.622,1.172)};break
   case 6:a.expression=hatchFace(k,t);break
   case 11:a.shock=0;a.expression={Surprise:bell(t,.077,.21,.357),Fear:gate(t,.188,.377,.679,.961),Upset:gate(t,.71,.9,1.196,1.84)};break
   case 13:a.expression=skillEmotion(k,t);break
   case 14:a.expression={Curious:bell(t,.1,.529,1.092),Joy:gate(t,.719,1.224,2,2.75),Proud:bell(t,2.2,2.76,3.35)};break
   case 15:a.expression={Listen:gate(t,.05,.59,1.432,2.121),Puff:bell(t,1.843,2.16,2.315),Surprise:bell(t,2.297,2.48,2.76),Joy:gate(t,2.831,3.461,4.16,5.341)};break
   case 16:{
     a.shock=0
     a.expression=inward(k)>0?{Puff:bell(t,.05,.351,.627),Roar:gate(t,.451,.727,.938,1.453),Proud:gate(t,1.75,2.3,2.694,3.114),Joy:bell(t,2.43,3.05,3.654)}:{Joy:bell(t,0,.387,.817),Surprise:bell(t,.61,.759,1.081),Fear:gate(t,.82,1.08,1.663,1.918)}
     break
   }
   default:a.expression=x||{}
 }
 return a
}
function sample(actor,i,t){actor.rig.pose(t,perform(actor.k,i,t))}
function record({doc:d,rig,k},index,clip,write,controls){
 const count=Math.round(clip.duration*fps)
 assert(Math.abs(count*dt-clip.duration)<1e-7)
 const sampler=[],links=[]
 for(const s of controls)s.frames=[]
 for(let i=0;i<=count;i++){
    const t=dt*i
    rig.pose(t,perform(k,index,t))
    for(const s of controls){
       let value=s.from()
       const prev=s.frames.at(-1)
       if(s.path==='rotation'&&prev&&value.reduce((a,x,j)=>a+x*prev[j],0)<0)value=value.map(n=>-n)
       if(s.path==='scale')assert(value.every(f=>f>0))
       s.frames.push(value)
    }
 }
 for(const {node,path,bind,frames:values} of controls){
   if(values.every(r=>equal(r,bind)))continue
   const ids=frames(values),type=path==='weights'?'SCALAR':path==='rotation'?'VEC4':'VEC3'
   const output=write.values(ids.flatMap(i=>values[i]),type)
   const j=sampler.push({input:write.times(ids),output,interpolation:'LINEAR'})-1
   links.push({sampler:j,target:{node,path}})
 }
 const {name,...extras}=clip
 d.animations.push({name,channels:links,samplers:sampler,extras})
}
async function validate(actor,objects){
 const {id,k,meter}=actor
 const {gltf}=await parseGLB(id,dst)
 const {scene,animations}=gltf
 assert.equal(animations.length,18)
 const other=objects.map(({name})=>{
   const ob=scene.getObjectByName(name)
   assert.ok(ob,'lost '+name)
   return {ob,m:ob.isMesh?ob:ob.children.find(c=>c.morphTargetInfluences)}
 })
 let worst=0,checked=0
 for(const [index,clip] of animations.entries()){
    const meta=manifest.roles[id][index]
    assert.equal(clip.name,meta.name)
    assert.ok(Math.abs(clip.duration-meta.duration)<.000001)
    const mixer=new T.AnimationMixer(scene)
    const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1)
    action.clampWhenFinished=true;action.play()
    for(let f of [0,.115,.274,.351,.413,.53,.74,.803,.956,1]){
       const t=Math.round(meta.duration*f*fps)/fps
       sample(actor,index,t);mixer.setTime(t)
       meter.updateMatrixWorld(true);scene.updateMatrixWorld(true)
       for(const [i,{o,morph,name}] of objects.entries()){
          const {ob,m}=other[i]
          const A=[...o.matrixWorld.elements,...(morph?.morphTargetInfluences||[])]
          const B=[...ob.matrixWorld.elements,...(m?.morphTargetInfluences||[])]
          const err=Math.max(...A.map((v,j)=>Math.abs(v-B[j])))
          worst=Math.max(worst,err)
          assert.ok(err<.00014,[id,clip.name,t,name,err].join(' '))
       }
       checked++
    }
    mixer.stopAllAction()
 }
 return {checked,worst}
}
const report={}
for(let k=1;k<=8;k++){
 const id=names[k]
 manifest.pairOffsetX[id]=-inward(k)*tile*.5*unit
 const clips=[...shelves[k],{name:'Encounter',zh:inward(k)>0?'招手与受惊':'蓄力与回应',duration:7,loop:false,pair:true,events:{freeze:2.236,roar:2.885,leap:3.424}}]
 manifest.roles[id]=clips
 const actor=await original(k),d=actor.doc
 const write=writer(d,actor.bytes)
 const {all,channels}=hierarchy(actor,write)
 d.animations=[]
 for(let [index,clip] of clips.entries())record(actor,index,clip,write,channels)
 d.asset.extras={project:'竹影木灵 · 棋谷奇遇',role:id,metresPerSquare:tile*unit,sourceFPS:fps,partner:names[partners[k]]}
 const out=write.bytesOut()
 fs.writeFileSync(dst+id+'.glb',out)
 const audit=await validator.validateBytes(new Uint8Array(out))
 if(audit.issues.numErrors||audit.issues.numWarnings)console.log(id,audit.issues.messages.filter(x=>x.severity<=1).slice(0,3))
 assert.equal(audit.issues.numErrors,0)
 const proof=await validate(actor,all)
 proof.warnings=audit.issues.numWarnings;proof.errors=audit.issues.numErrors
 console.log(id,clips.length,'clips',out.length,'bytes',proof)
 report[id]={nodes:d.nodes.length,tracks:d.animations.reduce((v,c)=>c.channels.length+v,0),...proof}
}
fs.writeFileSync(dst+'动作清单.json',JSON.stringify(manifest,null,2))
fs.writeFileSync('检查/动作往返.json',JSON.stringify(report,null,2))
