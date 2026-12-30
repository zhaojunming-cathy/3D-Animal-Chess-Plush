import * as T from 'three'
import {grid,pi,TAU,sin,cos,step,clamp,add} from './math.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// A school kept below the board's sightline. Horns of the caudal fin follow
// the body wave with a delay. A tap sends the fish darting briefly downstream.
function makeCarp(){
 const body=grid(38,22,(u,v)=>{
   const x=.787-1.557*u,round=Math.pow(Math.max(.00001,sin(pi*u)),.48)
   const r=(.339-.245*u)*round+.061*u
   return [x,r*.7*cos(TAU*v),r*sin(TAU*v)]
 },(u,v)=>{
   const z=sin(TAU*v),y=cos(TAU*v)
   const eye=Math.hypot((u-.134)*7.2,y-.34)
   if(eye<.188)return [.032,.072,.069]
   const spot=Math.min(Math.hypot((u-.137)*6,z*1.25),Math.hypot((u-.53)*8,z+.633),Math.hypot((u-.756)*8,z-.41))
   let [r,g,b]=spot<.879?[1,.143,.043]:[1,.902,.708]
   let tone=.735+.195*y+.054*z+.064*cos((u+z*.024)*109)
   return [r*tone,g*tone,b*tone]
 })
 const fins=[1,-1].flatMap(s=>[
    grid(9,6,(u,v)=>[.26-u*(.193+v*.325)-.161*v,.01+.041*u,.14*s+s*u*(.39-.216*v+.046*sin(pi*v))],
       (u,v)=>[1,.64+.181*sin(17*v),.293]),
    grid(13,7,(u,v)=>[-.676-u*(.409+.197*v),.038*s*v+.12*u*v,.041*s+s*u*(.073+v*.282)],
       (u,v)=>[1,.339+.34*u,.132+.147*sin(pi*u)])
 ])
 const merged=mergeGeometries([body,...fins])
 for(let g of [body,...fins])g.dispose()
 return merged
}
export function shoal(scene,{bottom,top,H,W,edge,port,Z,night}){
 const geo=makeCarp()
 const material=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,vertexColors:true,uniforms:{t:{value:0},dark:{value:+night}},
   vertexShader:`varying vec3 shade;uniform float t;
   void main(){
     vec3 p=position;
     float a=instanceMatrix[3].x*.38+instanceMatrix[3].z*.17;
     float tail=max(0.,.38-p.x);
     p.z+=.141*tail*tail*sin(5.01*t+a+4.27*p.x);
     p.y+=.029*sin(5.*t+a+4.18*p.x);
     vec4 world=instanceMatrix*vec4(p,1.);
     float glint=.71+.21*sin(11.*world.x+5.*world.z+3.*t);
     shade=color*glint;
     #ifdef USE_INSTANCING_COLOR
       shade*=instanceColor;
     #endif
     gl_Position=projectionMatrix*viewMatrix*world;
   }`,
   fragmentShader:`varying vec3 shade;uniform float dark;
   void main(){
     vec3 pigment=mix(shade,vec3(.075,.58,.497),.127)*mix(1.,.73,dark);
     gl_FragColor=vec4(pigment,.75);
     #include <colorspace_fragment>
   }`
 })
 const count=port?3:4
 const group=add(scene,new T.InstancedMesh(geo,material,count)),proxy=new T.Object3D()
 group.frustumCulled=false;group.renderOrder=1
 group.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const pool=clamp(H-bottom,.87,6.7)
 for(let i=0;i<count;i++)group.setColorAt(i,new T.Color([0xfffdf3,0xffcb5d,0xefffff,0xf5d591][i]))
 let last=null
 function path(i,q){
    const sign=i%2?1:-1
    const shift=(i>>1)*.84
    if(port){
       const front=i<2
       const max=front?W*.395:W*.276
       const y=front?bottom+.44*pool:top-1.528
       return [max*cos(q+shift),Z(y+(front?pool*.331:1.136)*sin(q)+.532*sin(1.6*q+shift))]
    }
    const x=sign*(edge+1.477+.136*(W*.5-edge))
    return [x+1.595*cos(q*1.059+shift),Z(top+(bottom-top)*.673+3.368*sin(q+shift))]
 }
 const find=(i,t)=>path(i,[2.1,4.16,2.62,5.75][i]+t*(port?.245:.312)*(1+.145*i))
 return (t,center)=>{
   material.uniforms.t.value=t
   for(let i=0;i<count;i++){
      const [x,z]=find(i,t),[u,v]=find(i,t+.05)
      const elapsed=t-center.z
      let angle=Math.atan2(z-v,u-x),panic=0
      if(elapsed>=0&&elapsed<1.9){
         const dist=Math.hypot(x-center.x,(z-center.y)*.62)
         panic=(1-step(dist,1.22,5.16))*step(elapsed,0,.23)*(1-step(elapsed,.324,1.871))
      }
      proxy.rotation.set(0,angle+.099*sin(t*4.6+i)+panic*.51,.018)
      const size=[.652,.5,.59,.47][i]*(port?.917:1.042)
      proxy.scale.setScalar(size)
      proxy.position.set(x+panic*1.585*cos(angle),.193,z-panic*1.585*sin(angle))
      proxy.updateMatrix();group.setMatrixAt(i,proxy.matrix)
   }
   group.instanceMatrix.needsUpdate=true
 }
}
