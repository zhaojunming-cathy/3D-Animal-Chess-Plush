// Geometry shared by the drifting leaves, a little folded ferry and the rings of a roar.
import * as T from 'three'
import {group,mesh,mat,flat,grid,tube,rand,step,gate,clamp,sin,cos,pi,TAU,lerp} from './math.js'

export function reed(scene){
 const root=group(scene),boat=group(root),green=mat(0xa1c74e,{side:T.DoubleSide,roughness:.66}),light=mat(0xe9db7e)
 const shape=(u,v)=>{
   const p=u*2-1,q=v*2-1
   return [p*1.66,.085+.34*p*p+.22*q*q*(1-p*p)-.071*p+.058*sin(3*p)*(1-.7*Math.abs(q)),q*.856*Math.pow(Math.max(.0001,1-p*p),.68)*(1-.16*p)]
 }
 const sheet=grid(28,14,shape,(u,v)=>[(.729+.3*u),.886+.114*cos(2*pi*(v-.5)),.63+.29*u])
 sheet.computeVertexNormals();green.vertexColors=true
 mesh(boat,sheet,green)
 const stem=Array.from({length:19},(_,i)=>shape(i/18,.5))
 stem.push([1.851,.448,0],[1.93,.57,0])
 tube(boat,light,stem,.033,35,false,8)
 for(let d of [-1,1]){
    for(let j=0;j<5;j++){
      const pts=Array.from({length:8},(_,i)=>{let [x,y,z]=shape(.126+.137*j+i*.025,.5+.063*d*i);return [x,y+.006,z]})
      tube(boat,light,pts,.011,12,false,5)
    }
 }
 const rng=rand(74),leaves=[]
 const colors=[0x7fa94a,0xf7b254,0xd2d950,0xe89168,0x74ad79]
 for(let i=0;i<18;i++){
    let o=mesh(root,sheet,mat(colors[i%colors.length],{side:T.DoubleSide,roughness:.76}),0,0,0,false,false)
    leaves.push({o,x:rng(),y:rng(),z:rng(),p:rng()*TAU,d:9+rng()*8.2,r:.038+rng()*.072})
 }
 const rings=Array.from({length:4},(_,i)=>{
   const material=flat(i%2?0xffcf67:0xfff6b0,{transparent:true,opacity:0,depthWrite:false})
   return mesh(root,new T.TorusGeometry(1,i%2?.032:.043,9,64),material,0,0,0,false,false)
 })
 function begin(){
   root.visible=false;boat.visible=false
   for(const {o} of leaves)o.visible=false
   for(const o of rings)o.visible=false
 }
 function float(t,loc,yaw=0,w=12,opacity=1,season=0){
   if(opacity<=.004)return
   root.visible=true
   for(const [i,{o,x,y,z,p,d,r}] of leaves.entries()){
     let u=(t/d+x)%1
     const [a,b,c]=loc(w*(u-.47)+.57*cos(6*u+p),(.8+y*4.7)-u*1.7+.28*cos(p+u*13),i%7===0?2.96+z*1.66:-.74-z*4.6)
     o.visible=true;o.position.set(a,b,c)
     o.scale.setScalar(r*gate(u,.003,.122,.831,.993)*opacity*(i%7===0?1.08:.89))
     o.rotation.set(p+u*11,yaw+u*9.31+p,.44*cos(p+u*23.56)-.69)
     ;(o.material.color||o.material.uniforms.dye.value).set(season===1?[0xfac341,0xcf6439,0xf1873c][i%3]:season===2?[0x7ad1aa,0xffb86c,0xffe194][i%3]:colors[i%5])
   }
 }
 function drift(pos,scale,yaw,roll,pitch){
   if(scale<.012)return
   root.visible=boat.visible=true
   boat.position.set(...pos);boat.scale.setScalar(scale)
   boat.rotation.set(pitch,yaw,roll,'YXZ')
 }
 function echo(f,from,to,yaw,dir=1,strength=1){
   if(strength<.012)return
   root.visible=true
   for(let i=0;i<rings.length;i++){
     const u=(f-92-i*3.05)/13.7
     if(u<0||u>=1)continue
     const ring=rings[i]
     ring.visible=true
     ring.position.set(...from.map((a,j)=>lerp(a,to[j],u)))
     ring.rotation.set(.021,yaw+dir*(1.112+.095*i),.085*dir,'YXZ')
     ring.scale.setScalar((.258+.74*u+.14*i)*strength)
     ring.material.opacity=gate(u,0,.13,.55,1)*.86
   }
 }
 begin()
 return {begin,float,drift,echo}
}
