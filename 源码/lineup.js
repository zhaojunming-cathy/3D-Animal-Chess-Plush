import * as T from 'three'
import {load} from './loading.js'
import {moods} from './expressions.js'
import {mobileLight} from './lacquer.js'
import {mat,flat,mesh,group,contact} from './math.js'
load().then(assets=>{
 const canvas=document.getElementById('game')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})
 renderer.setSize(innerWidth,innerHeight)
 renderer.toneMapping=T.NeutralToneMapping
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-8.6,8.6,4.42,-4.42,.2,90)
 scene.background=new T.Color(0xffefcf)
 scene.environment=assets.lights;scene.environmentIntensity=.43
 cam.position.set(0,2,32)
 cam.lookAt(0,0,0)
 const sun=new T.DirectionalLight(0xffe9b7,2.5);sun.position.set(-10,14,12)
 const edge=new T.DirectionalLight(0xfff6da,2.3);edge.position.set(4.2,12,-9)
 const fill=new T.DirectionalLight(0xffecda,.64);fill.position.set(5,-1,4)
 const flash=new T.PointLight(0xffda90,0)
 scene.add(sun,edge,fill,flash,new T.HemisphereLight(0xffffff,0xffb991,.31))
 let collection=assets.cast.map((m,i)=>{
    let p=group(scene,(i%4-1.5)*4.29,i<4?.21:-4.127,0)
    p.add(m);m.updateMatrixWorld(true)
    console.log(i,new T.Box3().setFromObject(m,true).getSize(new T.Vector3()).toArray().join(' '))
    return m
 })
 let lamps=mobileLight({scene,renderer,flash})
 window.poseAll=(k,fast=true)=>{
   for(const [ix,m] of collection.entries()){
     const key=Array.isArray(k)?k[ix]:k
     const extra={Surprise:'LipRound',Curious:'LipRound',Puff:'LipSmall',Listen:'LipSmall',Fear:'LipFrown',Upset:'LipFrown',Joy:'LipWide',Proud:'LipWide',Roar:'LipWide'}[key]
     m.traverse(o=>{
       const d=o.morphTargetDictionary
       if(!d)return
       for(const [name,id] of Object.entries(d))o.morphTargetInfluences[id]=+(name===key||name===extra)
     })
   }
   return window.frameAt(fast?1:0,0)
 }
 window.frameAt=(i,t)=>{
   if(i===2){
     const units=186
     renderer.setSize(units*4,units*2);renderer.autoClear=false
     scene.background=null;renderer.setClearColor(0x000000,0);renderer.clear()
     lamps.set(true)
     Object.assign(cam,{left:-1.796,right:1.796,top:1.79,bottom:-1.79})
     cam.position.set(0,3.32,18);cam.lookAt(0,0,0);cam.updateProjectionMatrix()
     for(let [j,m] of collection.entries()){
       renderer.setViewport(j%4*units,(1-Math.floor(j/4))*units,units,units)
       for(let o of collection)o.visible=o===m
       m.parent.position.set(0,-2.415,0)
       let factor=[.83,1,1.03,1.01,.99,1.053,1.037,1][j]
       m.parent.scale.setScalar(factor)
       m.parent.position.y*=factor
       renderer.render(scene,cam)
     }
     return canvas.toDataURL().split(',')[1]
   }
   lamps.set(i!==0)
   for(const m of collection){m.rotation.y=t}
   renderer.render(scene,cam)
   return canvas.toDataURL().split(',')[1]
 }
}).catch(e=>{console.error(e);window.err=e.stack})
