import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {pi,TAU,sin,cos,mat,flat,add,mesh,turn,group,oval,tube,copyMap,grid,canvasTex,rand,clamp,step,lerp} from './math.js'

export const ELEV=.919, FORESHORT=.9, WIDTH=18.36, AIM=-.28
export const DEPTH=4/FORESHORT
export const slots=Array.from({length:16},(_,i)=>({x:4*(i%4-1.5),z:DEPTH*((i>>2)-1.5)}))
export const bounds={x:.5-8/WIDTH,y:.5+(AIM*cos(ELEV)-8)/WIDTH,k:16/WIDTH}
const rounded=(w,h,r)=>{
 const a=w/2,b=h/2,p=new T.Shape()
 p.moveTo(-a+r,-b);p.lineTo(a-r,-b);p.absarc(a-r,-b+r,r,-pi/2,0)
 p.lineTo(a,b-r);p.absarc(a-r,b-r,r,0,pi/2)
 p.lineTo(-a+r,b);p.absarc(-a+r,b-r,r,pi/2,pi)
 p.lineTo(-a,-b+r);p.absarc(-a+r,-b+r,r,pi,pi*1.5)
 p.closePath();return p
}
export function collect(root,consume){
 root.updateMatrixWorld(true)
 const bins=new Map()
 root.traverseVisible(o=>{
   if(!o.isMesh||o.material.transparent||o.material.side===T.BackSide)return
   const geo=o.geometry.clone()
   geo.morphAttributes={};geo.morphTargetsRelative=false
   geo.applyMatrix4(o.matrixWorld)
   // Preserve triangle winding on mirrored carved details.
   if(o.matrixWorld.determinant()<0&&geo.index){
      const indices=geo.index.array
      for(let j=0;j<indices.length;j+=3){let k=indices[j];indices[j]=indices[j+2];indices[j+2]=k}
   }
   const id=[o.material.uuid,!!geo.index,Object.keys(geo.attributes).sort().join('.')].join('/')
   if(!bins.has(id))bins.set(id,{m:o.material,arr:[],caster:false})
   let bin=bins.get(id);bin.arr.push(geo);bin.caster=bin.caster||o.castShadow
 })
 for(let b of bins.values()){
   const geo=b.arr.length===1?b.arr[0]:mergeGeometries(b.arr,false)
   if(!geo)throw Error('Geometry merge failed '+b.m.name)
   consume(geo,b.m,b.caster)
 }
}
function latheFrame(p,m,w,h,r,height,y,bevel=.05,hole=0){
 const outline=rounded(w,h,r)
 if(hole)outline.holes.push(rounded(w-2*hole,h-2*hole,Math.max(.116,r-hole)))
 const geo=new T.ExtrudeGeometry(outline,{depth:height-bevel*2,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4,curveSegments:7})
 geo.rotateX(-pi/2)
 const pos=geo.attributes.position,uv=geo.attributes.uv
 for(let i=0;i<pos.count;i++)uv.setXY(i,(w/2+pos.getX(i))*.18,(h/2+pos.getZ(i)-pos.getY(i))*.26)
 return mesh(p,geo,m,0,y-height+bevel,0,false)
}
export function makeBoard(stage,wood,normal){
 const veneer=(c,h=1,v=1,r=.49,angle=.017)=>mat(c,{map:copyMap(wood,h,v,angle),normalMap:copyMap(normal,h,v,angle),normalScale:new T.Vector2(.288,.288),roughness:r})
 const walnut=veneer(0x9c6243,.613,1.17,.48,.069)
 const middle=veneer(0x98b49a,.732,1.1,.55),edge=veneer(0xe4b37d,1,1.38)
 const core=veneer(0x895738),rim=veneer(0x734028)
 const base=group(stage)
 base.name='WalnutCase'
 base.scale.z=1/FORESHORT
 // Narrow, three-ply ply edge with a shallow recessed field for the 16 tiles.
 latheFrame(base,core,16.05,16.05,.47,.161,-.247,.047)
 latheFrame(base,rim,16.22,16.22,.51,.225,-.253,.054)
 latheFrame(base,walnut,16.513,16.513,.574,.376,-.024,.067,.164)
 latheFrame(base,edge,16.519,16.519,.583,.082,-.359,.021)
 latheFrame(base,middle,16.545,16.545,.575,.487,-.42,.084)
 latheFrame(base,edge,16.476,16.476,.575,.268,-.852,.071)
 latheFrame(base,core,16.11,16.11,.539,.176,-1.076,.065)
 const tints=[0xffe1b9,0xffdfb8,0xffe4bf,0xffddb2]
 const tile=new RoundedBoxGeometry(3.961,.42,DEPTH-.056,3,.116)
 const cuts=tints.map((color,i)=>{
   const args=[1.09+i*.077,1.36+i*.074,pi/2+.061*sin(11*i),.254*i,.491*i]
   const m=mat(color,{map:copyMap(wood,...args),normalMap:copyMap(normal,...args),normalScale:new T.Vector2(.38,.38),roughness:.56})
   m.name="MapleTile"
   m.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec3 vTile;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTile=position;')
     shader.fragmentShader='varying vec3 vTile;\n'+shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 edge=abs(vTile.xz)/vec2(1.9845,${(DEPTH-.037)/2});
      float a=max(edge.x,edge.y);
      diffuseColor.rgb*=mix(vec3(1.015),vec3(.839,.723,.607),smoothstep(.887,1.,a));`)
   }
   return m
 })
 const tiles=slots.map(({x,z},i)=>{
   let o=mesh(stage,tile,cuts[((i>>2)*3+i%4)%4],x,-.21,z,false)
   o.rotation.y=pi*((i>>2)%2)
   return o
 })
 const flatTiles=group(stage)
 for(let material of cuts){
    const groupTiles=tiles.filter(tile=>tile.material===material)
    const sheet=add(flatTiles,new T.InstancedMesh(tile,material,groupTiles.length))
    groupTiles.forEach((o,i)=>{o.updateMatrix();sheet.setMatrixAt(i,o.matrix)})
    sheet.receiveShadow=true
 }
 const materials=[walnut,middle,edge,core,rim,...cuts]
 const original=materials.map(m=>m.color.clone())
 function tint(theme){
   for(let i=0;i<materials.length;i++)materials[i].color.copy(original[i])
   if(!theme||theme.id==='maple')return
   const [a,b,c]=theme.paint.map(hex=>new T.Color(hex))
   cuts.forEach((m,i)=>m.color.copy(a).lerp(original[i],.045).multiplyScalar(1.027-i*.019))
   walnut.color.copy(c).lerp(b,.295)
   middle.color.copy(b);edge.color.copy(a).lerp(b,.11);core.color.copy(c)
   rim.color.copy(c).multiplyScalar(.72)
 }
 return {tiles,base,tint,flatTiles}
}
export function table(canvas,assets){
 const {wood,normal,garden}=assets
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',premultipliedAlpha:true,preserveDrawingBuffer:__FILM__})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.38,240)
 scene.environment=assets.lights;scene.environmentIntensity=.394
 garden.colorSpace=T.SRGBColorSpace
 renderer.toneMapping=T.NeutralToneMapping
 renderer.toneMappingExposure=1.005
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 const key=new T.DirectionalLight(0xfff0db,2.415)
 key.position.set(-12,17,4.2);key.castShadow=true
 key.shadow.mapSize.setScalar(1024);key.shadow.intensity=.86;key.shadow.radius=3.4
 Object.assign(key.shadow.camera,{left:-14,right:14,bottom:-13,top:13,near:.5,far:52})
 key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.014;key.shadow.bias=-.00036
 const sun=new T.DirectionalLight(0xffe3ba,1.966);sun.position.set(-3.1,2.5,-6.62)
 const fill=new T.DirectionalLight(0xe5f1ff,.621);fill.position.set(5.7,2,4.5)
 const glint=new T.DirectionalLight(0xfff3dc,.31);glint.position.set(0,.3,6)
 const flash=new T.PointLight(0xffbe42,0,6.5,.95)
 scene.add(cam,key,sun,fill,glint,new T.HemisphereLight(0xfff6e8,0xffd1a3,.366),flash)
 const world=group(scene),{tiles,base,tint,flatTiles}=makeBoard(world,wood,normal)
 const view={yaw:0,elevation:ELEV,w:400,h:800,rect:{x:0,y:200,w:400,h:400},zoom:0,distance:71.34}
 const veil=flat(0xffffff,{transparent:true,opacity:0,map:garden,depthWrite:false})
 const ratio=garden.image.width/garden.image.height
 const backdrop=mesh(cam,new T.PlaneGeometry(1,1),veil,0,0,-33,false,false)
 backdrop.renderOrder=-20
 const pt=new T.Vector3(),ray=new T.Raycaster()
 // Cutaway used by the close-up and showcase.
 const foot=new T.Group()
 const walnut=mat(0x8d5539,{map:copyMap(wood,1,.63),roughness:.53}),beech=mat(0xe2ac72,{map:copyMap(wood,1,.9),roughness:.415})
 const jade=mat(0x82aa8c,{roughness:.56,map:copyMap(wood,1.4,.87)})
 for(const [w,h,z,y,coat,bevel] of [[3.962,.18,DEPTH-.059,-.265,walnut,.053],[3.921,.346,DEPTH-.117,-.466,jade,.088],[3.837,.153,DEPTH-.194,-.658,beech,.057]]){
   mesh(foot,new RoundedBoxGeometry(w,h,z,2,bevel),coat,0,y,0,false)
 }
 const packed=new T.Group()
 collect(foot,(g,m)=>mesh(packed,g,m,0,0,0,false))
 const stands=Array.from({length:2},()=>{const a=packed.clone();world.add(a);return a})

 function toScreen(x,y,z){
   pt.set(x,y,z).project(cam)
   return [(1+pt.x)*view.w*.5,(1-pt.y)*view.h*.5]
 }
 function trace(x,y,level=0){
   ray.setFromCamera({x:2*x/view.w-1,y:1-2*y/view.h},cam)
   const r=ray.ray
   return r.at((level-r.origin.y)/Math.min(-.0001,r.direction.y),new T.Vector3())
 }
 function frame(){
    const {rect,w,h,yaw:r,elevation:e,distance:d}=view
    let lo=1e3,hi=-1e3,bottom=1e3,top=-1e3
    // Fit the complete eight-corner hull of the case, the feet and all four back-row heads.
    for(const s of [-1,1])for(const n of [-1,1]){
       for(const [x0,y,z0] of [[8.391,.139,9.276],[8.31,-1.094,9.27],[8.18,-1.28,8.98],[7.759,3.915,6.447]]){
          const x=s*x0,z=n*z0,depth=x*sin(r)+z*cos(r)
          const mul=d/(d-y*sin(e)-depth*cos(e))
          const u=(x*cos(r)-z*sin(r))*mul,v=(y*cos(e)-depth*sin(e))*mul
          lo=Math.min(lo,u);hi=Math.max(hi,u);bottom=Math.min(bottom,v);top=Math.max(top,v)
       }
    }
    const tabletop=view.season===1&&w/h>1.154
    const density=Math.min(rect.w/(hi-lo),rect.h/(top-bottom))*(tabletop?.872:view.season===1?.923:1)
    return {height:h/density,px:rect.x+rect.w*.5-(hi+lo)*.5*density,py:rect.y+rect.h*(tabletop?.554:.5)+(top+bottom)*.5*density}
 }
 function aim({zoom=0,x=0,z=0,yaw=0,roll=0,y=1.98,wide=10.62,a=-1,b=-1,elevation=.276,portrait=false,frameX=.5,frameY=.5,plateZoom=1.15,printHeight=0}={}){
   const f=frame(),{w,h}=view,v=zoom,aspect=w/h
   view.zoom=v;view.gallery=portrait
   const angle=lerp(view.elevation,elevation,v),D=lerp(view.distance,portrait?11.2:16.8,v)
   const target=printHeight||(portrait?Math.max(9.449,wide/aspect):wide/Math.min(1.28,aspect))
   const height=lerp(f.height,target,v)
   const cx=x*v,cz=z*v,cy=y*v,r=lerp(view.yaw,yaw,v)
   cam.aspect=aspect
   cam.fov=360*Math.atan(.5*height/D)/pi
   cam.position.set(cx+D*sin(r)*cos(angle),cy+D*sin(angle),cz+D*cos(r)*cos(angle))
   cam.lookAt(cx,cy,cz);cam.rotateZ(roll)
   cam.updateProjectionMatrix()
   cam.projectionMatrix.elements[8]=(1-2*f.px/w)*(1-v)+(1-2*frameX)*v
   cam.projectionMatrix.elements[9]=(2*f.py/h-1)*(1-v)+(portrait&&!printHeight?(aspect<1.13?-.241:-.084):2*frameY-1)*v
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   cam.updateMatrixWorld()
   const sink=step(v,.054,.64)
   const mix=step(v,.053,.698)
   backdrop.visible=mix>.001
   if(backdrop.visible){
     const unit=height*33/D
     backdrop.position.x=unit*aspect*.5*cam.projectionMatrix.elements[8]
     backdrop.position.y=unit*.5*cam.projectionMatrix.elements[9]
     backdrop.scale.set(unit*aspect*plateZoom,unit*plateZoom,1)
     veil.opacity=mix
     garden.repeat.set(Math.min(1,aspect/ratio),Math.min(1,ratio/aspect))
     garden.offset.set((1-garden.repeat.x)*.5,(1-garden.repeat.y)*.5)
   }
   veil.color.set(view.season===2?0x80bfff:view.season===1?0xffbd80:0xffffff)
   for(let i=0;i<2;i++){
      const pos=portrait?(i?-1:5):i===0?a:b
      const platform=stands[i]
      platform.visible=pos>=0&&mix>.02
      if(platform.visible){
         platform.scale.y=Math.max(.01,step(v,.168,.786))
         platform.position.set(slots[pos].x,-.21,slots[pos].z)
      }
   }
   base.position.y=-16*sink
   base.visible=sink<.995
   flatTiles.visible=zoom<.0001
   for(let i=0;i<tiles.length;i++){
     const u=tiles[i],hero=i===a||i===b
     u.position.y=-.21-(hero?0:16*sink)
     u.visible=!flatTiles.visible&&(hero||sink<.995)
   }
   return base.position.y
 }
 function size(w,h,rect,pixelRatio=1){
   view.w=w;view.h=h;view.rect=rect
   const W=Math.round(w*pixelRatio),H=Math.round(h*pixelRatio)
   if(renderer.domElement.width!==W||renderer.domElement.height!==H)renderer.setSize(W,H,false)
   aim()
 }
 // Projected quadrilaterals follow exactly the same lens as the 3D mesh.
 function projections(){
   return slots.map(({x,z},i)=>{
     const dx=1.99,dz=DEPTH*.496
     const corners=[[-dx,-dz],[dx,-dz],[dx,dz],[-dx,dz]].map(([u,v])=>toScreen(x+u,.035,z+v))
     const mid=toScreen(x,0,z),head=toScreen(x,2.034,z+.41),badge=toScreen(x+1.436,.042,z+1.586)
     const edge=Math.hypot(corners[0][0]-corners[1][0],corners[0][1]-corners[1][1])
     return {corners,mid,head,badge,edge}
   })
 }
 return {scene,renderer,world,cam,aim,flash,size,trace,toScreen,projections,view,tiles,base,tint,draw(){renderer.render(scene,cam)}}
}
