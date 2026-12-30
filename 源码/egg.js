import * as T from 'three'
import {pi,TAU,sin,cos,lerp,vec,clamp,step,add,group,mat,flat,tube,turn,mesh,grid,oval,copyMap,contact} from './math.js'
// All the cuts are surfaces of a common lathed profile. The cap and its
// liner follow the very same edge as the cup, including the mountain saddle.
const H=1.473,R=1.235
export const eggHeights=[1.398,1.565,1.392]
const extent=a=>R*cos(a)*(1-.162*sin(a))
const point=(a,t,offset=0)=>[(extent(a)+offset*cos(a))*sin(t),(H+offset)*sin(a),(extent(a)+offset*cos(a))*cos(t)]
const ridge=t=>-.157-.123*cos(4*t)-.02*sin(2*t)+.012*sin(t*4)
const join=t=>ridge(t)-Math.max(0, (.48-.099*cos(4*t))*sin(2*t)*Math.max(.1,cos(t)**2)**.36)
const white=new T.Color(1,1,1)
function paint(g,fn){
 const c=[],uv=g.attributes.uv
 for(let i=0;i<uv.count;i++)c.push(...fn(uv.getX(i),uv.getY(i)).toArray())
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 return g
}
function revolved(U,V,min,max,dr,fn){
 const coords=(u,v)=>{
   const t=(u-.5)*TAU
   const a=lerp(min(t),max(t),v)
   return [t,a,dr(t,v,a)]
 }
 const g=grid(U,V,(u,v)=>{
   const [t,a,d]=coords(u,v)
   return point(a,t,d)
 })
 const {normal,uv}=g.attributes
 const dark=new T.Color(.31,.215,.137)
 if(fn)paint(g,(u,v)=>{
    const [t,a]=coords(u,v)
    return white.clone().lerp(dark,.18*(1-sin(a))**2*.78).multiplyScalar(fn(t,v,a))
 })
 for(let i=0;i<uv.count;i++){
    const [t,a]=coords(uv.getX(i),uv.getY(i))
    const n=vec(H*cos(a)*sin(t),R*(sin(a)+.162*cos(2*a)),H*cos(a)*cos(t)).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
    uv.setXY(i,.5+t/TAU,.5+a/pi)
 }
 return g
}
function grain(wood,normal,c,repeat=[2.45,1.28],roughness=.54,extra={}){
 return mat(c,{map:copyMap(wood,...repeat),normalMap:copyMap(normal,...repeat),normalScale:new T.Vector2(.5,.5),roughness,...extra})
}
function leaf(top,side,m,shadow,light=false){
 const hinge=group(top,side*.018,H-.037,0)
 hinge.name=side<0?'BudLeafL':'BudLeafR'
 const blade=group(hinge)
 blade.rotation.z=-side*(side<0?1.053:.772)
 blade.rotation.x=side<0?.285:-.134
 // Rounded carved leaf with a central fold and a tapered stem.
 const l=side<0?.653:.73
 const pos=(u,v)=>{
    const r=(sin(pi*v**1.27))**.72*(.189-.027*v)+.034*(1-v)**2
    const t=u*TAU
    return [r*sin(t),v*l,r*.57*cos(t)+.09*sin(pi*v)-.052*v*v-.016*cos(t*2)*sin(pi*v)]
 }
 const g=grid(light?10:20,light?8:13,pos,(u,v)=>[.47+.53*v,.56+.44*v,.4+.6*v])
 mesh(blade,g,m)
 const pts=Array.from({length:12},(_,i)=>pos(0,i/15))
 tube(blade,shadow,pts,.008,10,false,5,false)
 return hinge
}
function sunDisk(parent,coat,rim,light=false){
 const y=.197,radius=.289
 // Inlay follows the egg surface, even at the two side edges.
 const pos=(u,v)=>{
   const rad=radius*(.001+.999*v),x=rad*sin(TAU*u),h=y+rad*cos(TAU*u)/H
   const a=Math.asin(h)
   return [x,H*h,Math.sqrt(extent(a)**2-x*x)+.05-.032*v**7]
 }
 mesh(parent,grid(light?22:40,light?3:5,pos),coat)
 tube(parent,rim,Array.from({length:40},(_,i)=>pos(i/40,1.008)),.016,light?24:40,true,light?4:6,false)
}
function river(parent,min,max,m){
 const g=grid(6,28,(u,v)=>{
   const a=lerp(min,max,v),t=-.443*sin(4.58*a+.65)+.144*a+(u-.5)*(.306+.075*cos(a*5))
   return point(a,t,.018+.012*sin(pi*u))
 })
 mesh(parent,g,m)
}
function acorn(parent,mats){
 for(let j=0;j<3;j++){
   const count=[12,10,7][j]
   for(let i=0;i<count;i++){
     const t=TAU*(i+(j===1?.46:0))/count
     const a=-.231-j*.38,r=extent(a)
     const hinge=group(parent,r*sin(t),H*sin(a),r*cos(t))
     hinge.rotation.y=t
     const p=oval(hinge,mats[(i+j*3)%mats.length],[0,-.026,.042],[.422-j*.028,.472-j*.061,.172])
     p.rotation.x=.17+j*.366
   }
 }
}
export function eggKit(wood,normal,kind=0,light=false){
 const Y=eggHeights[kind],bud=kind===0,water=kind===1
 const m=(c,r=.54,extra={})=>grain(wood,normal,c,[2.45,1.5],r,extra)
 const skin=m(bud?0xffe6c0:water?0xc5dad2:0xffbd68,.545,{vertexColors:true})
 const olive=m(0x9fb474,.59,{vertexColors:true}),teal=m(0x74a4a0,.55,{vertexColors:true})
 const twig=m(0x865038),oak=m(0xd19a58),brown=m(0xb6733d)
 const gold=m(0xffa53c,.412),rim=mat(0xc56a26)
 const ivory=m(0xffebc8,.5),cap=()=>pi/2-.0001,bottom=()=>-pi/2+.0001
 const interior=m(0xe4ad6a,.66,{side:T.BackSide})
 const edge=m(0xffcd85,.509,{side:T.DoubleSide})
 const lower=new T.Group(),upper=new T.Group()
 const seam=bud?ridge:water?()=>-.038:()=>-.017
 const tint=(t,v,a)=>.8+.2*step(v,.002,.09)
 const rev=(lo,hi,dr,fn)=>revolved(light?32:60,light?7:12,lo,hi,dr,fn)
 mesh(upper,rev(t=>seam(t)+.008,cap,(t,v)=>-.006*(1-v)**21,tint),skin)
 if(bud){
   // On the front and back the green ridge runs OVER the blue one.
   const gap=t=>join(t)-.001
   mesh(lower,rev(bottom,gap,(t,v)=>.024-.02*v**32,(t,v)=>1-.17*v**30),olive)
   mesh(lower,rev(gap,seam,()=>-.002,(t,v)=>.761+.21*sin(pi*v)**.242),teal)
   sunDisk(upper,gold,rim,light)
   const sprout=m(0x92af61,.552,{vertexColors:true})
   const stroke=m(0xbdd079)
   for(const side of [-1,1])leaf(upper,side,sprout,stroke,light)
 }else{
   mesh(lower,rev(bottom,seam,()=>0,(t,v)=>1-.23*v**21),water?skin:olive.clone(),0,0,0)
   if(water){
     river(upper,-.025,1.532,ivory);river(lower,-1.035,-.047,ivory)
     const c=mesh(upper,new T.CapsuleGeometry(.104,.282,5,16),oak,0,-.048,R+.048)
     c.rotation.z=pi/2
     const pad=mesh(lower,new T.CylinderGeometry(.782,.746,.221,40),oak,0,-1.413,0)
     turn(lower,oak,.724,.073,[0,-1.479,0],44)
     turn(lower,oak,.724,.073,[0,-1.347,0],44)
   }else{
     lower.children[0].material.color.set(0x713617)
     acorn(lower,[m(0x97512b),m(0xb46735),m(0xab5b30)])
     tube(upper,twig,[[0,H-.09,0],[0,H+.111,0],[.085,H+.309,-.07]],.124,12,false,12)
     oval(upper,twig,[.087,H+.304,-.067],[.126,.105,.128])
   }
 }
 for(const [proto,hi] of [[upper,true],[lower,false]]){
   mesh(proto,hi?rev(seam,cap,()=>-.103):rev(bottom,seam,()=>-.103),interior)
   mesh(proto,grid(light?32:60,1,(u,v)=>{const t=(u-.5)*TAU;return point(seam(t)+(hi?.008:0),t,-.102*v)}),edge)
 }
 const shadow=flat(0x734126,{side:T.DoubleSide})
 mesh(lower,grid(light?32:60,1,(u,v)=>{const t=(u-.5)*TAU;return point(seam(t)+.0099*(2*v-1),t,.005)}),shadow)
 const strip=grid(light?32:60,1,(u,v)=>{const t=(u-.5)*TAU;return point(seam(t)+.041*(2*v-1),t,.035)})
 function create(parent,x=0,z=0,size=1,simple=false){
   const root=group(parent,x,0,z);root.scale.setScalar(size)
   root.name=['MountainBud','RiverStone','PineNut'][kind]
   const bowl=group(root),dark=typeof document==='undefined'?()=>{}:contact(root),low=lower.clone(),high=upper.clone()
   bowl.name='Rock';low.name='Cup';high.name='Cap'
   add(bowl,low,0,Y,0);add(bowl,high,0,Y,0)
   const leaves=high.children.filter(o=>o.name.startsWith('BudLeaf'))
   const skinMat=simple?skin:skin.clone()
   for(const p of [low,high])p.traverse(o=>{if(o.material===skin)o.material=skinMat})
   const bright=flat(0xffdb75,{side:T.DoubleSide})
   const ring=mesh(bowl,strip,bright,0,Y,0,false,false);ring.visible=false
   const update=(t,o={})=>{
     const {open=0,depart=0,crack=0,shake=0,squash=0,lift=0,flash=0,lo=1,
       cap=1,cx=0,cy=0,cz=0,rz=0,rx=0,ry=0,vanish=0,hide=false}=o
     root.visible=!hide&&vanish<.999
     dark(.138,.134,1.542+.21*open,.59*(1-vanish)*(hide?0:1),.006)
     if(!root.visible)return
     bowl.rotation.set(0,.064*shake,.132*shake)
     bowl.scale.set(1-.5*squash,1+squash,1-.5*squash)
     bowl.position.set(0,lift,0)
     ring.visible=crack>.014
     bright.color.set(0xffb23f).lerp(new T.Color(0xffffee),clamp(crack))
     skinMat.emissive.set(0xffba47).multiplyScalar(flash*.42)
     low.position.y=Y*lo
     low.scale.set(1+.02*depart,Math.max(.001,lo),1+.02*depart)
     low.visible=lo>.008
     high.position.set(cx,Y+cy+crack*.054,cz)
     high.rotation.set(rx,ry,rz)
     high.scale.setScalar(Math.max(.001,cap));high.visible=cap>.008
     for(let i=0;i<leaves.length;i++){
       const dir=i===0?-1:1
       leaves[i].rotation.z=shake*.334+dir*(.436*crack-.201*open)
       leaves[i].rotation.x=shake*.272+sin(21*t)*open*.252
     }
   }
   update(0)
   return {root,bowl,low,high,leaves,ring,update,Y,kind}
 }
 return {create}
}
