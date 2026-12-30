import * as T from 'three'
import {load} from './loading.js'
import {eggKit} from './egg.js'
import {actor} from './actors.js'
import {mat,group,mesh,sin,cos,step,arc,contact,bell,gate,pi} from './math.js'
import {mobileLight} from './lacquer.js'
import {manner} from './pieces.js'
load().then(assets=>{
 const c=document.getElementById('game'),w=innerWidth,h=innerHeight,a=w/h
 const renderer=new T.WebGLRenderer({canvas:c,alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.setSize(w,h)
 renderer.toneMapping=T.NeutralToneMapping
 renderer.toneMappingExposure=1.015
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-7,7,7/a,-7/a,.1,240)
 const flash=new T.PointLight(0xffad37,0,6.5,.95)
 const hemi=new T.HemisphereLight(0xfffaf5,0xffdcbe,.45)
 const key=new T.DirectionalLight(0xfff2dd,2.42),fill=new T.DirectionalLight(0xf2f6ff,.977),rim=new T.DirectionalLight(0xfff8ee,2.18)
 key.position.set(-7,9,4.2);rim.position.set(3,6,-6.62);fill.position.set(4,1,6);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-10,right:10,top:8,bottom:-8,near:.5,far:41})
 key.shadow.mapSize.setScalar(2048);key.shadow.intensity=.31;key.shadow.radius=4;key.shadow.normalBias=.014;key.shadow.bias=-.00049
 scene.add(key,fill,rim,hemi,flash)
 scene.environment=assets.lights;scene.environmentIntensity=.424
 scene.background=new T.Color(0xb2cfdf)
 scene.fog=new T.Fog(0xc0d7e4,33,47)
 const ground=mesh(scene,new T.PlaneGeometry(170,110),mat(0xfff3de,{roughness:.88}),0,-.065,-3,false,true)
 ground.rotation.x=-pi/2
 const lion=actor(scene,assets.cast[1].clone(true),'Lion')
 const eggs=[0,1,2].map(kind=>eggKit(assets.wood,assets.normal,kind).create(scene))
 const materials=mobileLight({scene,flash,renderer})
 window.frameAt=(i,t)=>{
   materials.set(i===10)
   let series=i%10===0
   const cx=0,dist=31,e=.124,V=series?14.14:5.88
   Object.assign(cam,{left:-V*.5,right:V*.5,top:V/a*.5,bottom:-V/a*.5})
   cam.position.set(0,1.878+dist*sin(e),dist*cos(e));cam.lookAt(0,1.878,0)
   cam.updateProjectionMatrix()
   if(series){
     lion.pose(0,{x:-4.815,face:-.248,turn:.086,tilt:.064,nod:-.046})
     lion.plate.color.set(0xadceae)
   }else lion.hide()
   eggs.forEach((egg,k)=>{
     egg.update(t,{hide:!series&&i!==k+1})
     egg.root.position.set(series?(k-.436)*3.345:0,0,0)
     egg.root.rotation.y=t
   })
   materials.before();renderer.render(scene,cam)
   return c.toDataURL().split(',')[1]
 }
}).catch(e=>{window.err=e.stack;console.error(e.stack)})
