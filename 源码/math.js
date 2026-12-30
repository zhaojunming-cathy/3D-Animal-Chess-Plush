import * as T from 'three'
export const {sin,cos,abs,exp,pow,PI:pi}=Math,TAU=2*pi
export const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x))
export const lerp=(a,b,t)=>a+(b-a)*t
export const phase=(t,a,b)=>clamp((t-a)/(b-a))
export function step(t,a,b){let u=phase(t,a,b);return u*u*(3-2*u)}
export function gate(t,a,b,c,d){return step(t,a,b)*(1-step(t,c,d))}
export function bell(t,a,b,c){return step(t,a,b)*(1-step(t,b,c))}
export function arc(t,a,b){const p=phase(t,a,b);return 4*p*(1-p)}
export function wobble(t,a,f=17,d=6){const k=Math.max(0,t-a);return sin(k*f)*exp(-k*d)}
export function curve(t,...keys){
  for(let i=2;i<keys.length;i+=2)if(t<keys[i])return lerp(keys[i-1],keys[i+1],step(t,keys[i-2],keys[i]))
  return keys.at(-1)
}
export function rand(seed=11){let s=seed;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}}
export const vec=(...v)=>new T.Vector3(...v)
export const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.48,...extra})
export const flat=(color,extra={})=>new T.MeshBasicMaterial({color,toneMapped:false,...extra})
export const add=(parent,o,x=0,y=0,z=0)=>{parent.add(o);o.position.set(x,y,z);return o}
export const group=(parent,...args)=>add(parent,new T.Group(),...args)
export function mesh(parent,geo,material,x=0,y=0,z=0,cast=true,receive=true){
 const ob=add(parent,new T.Mesh(geo,material),x,y,z)
 ob.castShadow=cast;ob.receiveShadow=receive
 return ob
}
export const sphere=new T.SphereGeometry(1,15,10)
export function oval(p,m,pos,scale,cast=true){const o=mesh(p,sphere,m,...pos,cast);o.scale.set(...scale);return o}
export function tube(p,m,points,r=.02,detail=30,closed=false,n=8,cast=true){
 const curve=new T.CatmullRomCurve3(points.map(v=>v.isVector3?v:vec(...v)),closed)
 return mesh(p,new T.TubeGeometry(curve,detail,r,n,closed),m,0,0,0,cast)
}
export function turn(p,m,r,w,pos=[0,0,0],n=92){
 const o=mesh(p,new T.TorusGeometry(r,w,8,n),m,...pos,false)
 o.rotation.x=-pi/2
 return o
}
export function canvasTex(w,h,cb){
 let c=document.createElement('canvas');c.width=w;c.height=h
 cb(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return map
}
const contactPools=new WeakMap()
let contactMap=null
export function contact(parent){
 if(!contactMap)contactMap=canvasTex(128,128,(c,d)=>{
   const r=d/2,g=c.createRadialGradient(r,r,0,r,r,r)
   for(const [s,a] of [[0,1],[.45,.8],[.61,.55],[.78,.15],[1,0]])g.addColorStop(s,'rgba(255,255,255,'+a+')')
   c.fillStyle=g;c.fillRect(0,0,d,d)
 })
 let pool=contactPools.get(parent)
 if(!pool){
   const material=flat(0x5b2306,{depthWrite:false,transparent:true,map:contactMap})
   material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','diffuseColor.a*=vColor.r;')
   }
   const mesh=add(parent,new T.InstancedMesh(new T.PlaneGeometry(1,1),material,48))
   mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   pool={mesh,next:0,live:0};contactPools.set(parent,pool)
 }
 const {mesh:o}=pool,i=pool.next++,local=new T.Object3D(),alpha=new T.Color()
 if(i>=48)throw Error('Contact shadow pool exhausted')
 o.count=pool.next;local.rotation.x=-pi/2
 local.scale.setScalar(0);local.updateMatrix();o.setMatrixAt(i,local.matrix)
 o.setColorAt(i,alpha.setRGB(0,0,0));o.visible=!!pool.live
 let shown=false
 return (x,z,r,opacity,y=.004)=>{
    const wanted=opacity>.005&&r>0
    if(!shown&&!wanted)return
    if(shown!==wanted){pool.live+=wanted?1:-1;o.visible=pool.live>0;shown=wanted}
    local.position.set(x,y,z);local.scale.set(wanted?2*r:0,wanted?2*r:0,1)
    local.updateMatrix()
    o.setMatrixAt(i,local.matrix);o.setColorAt(i,alpha.setRGB(opacity,opacity,opacity))
    o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true
 }
}
export function grid(U,V,pos,col){
 const xyz=[],uv=[],colors=[],ix=[]
 for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
  const u=i/U,v=j/V,idx=j*(U+1)+i
  xyz.push(...pos(u,v));uv.push(u,v)
  if(col)colors.push(...col(u,v))
  if(i<U&&j<V)ix.push(idx,idx+1,idx+U+2,idx,idx+U+2,idx+U+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 if(col)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(ix);g.computeVertexNormals()
 return g
}
export const gold=mat(0xffbf4a,{roughness:.265,metalness:.72})
export const bright=flat(0xffec99)
export function copyMap(map,x,y,r=0,ox=0,oy=0){
 const m=map.clone();m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(x,y);m.rotation=r;m.offset.set(ox,oy);m.anisotropy=4;m.needsUpdate=true;return m
}
