import * as T from 'three'
import {pi,TAU,sin,cos,abs,clamp,step,phase,gate,lerp,rand,vec,add,group,flat,mat,mesh,canvasTex,turn,oval,tube,grid,gold} from './math.js'
const base=new T.Color(1,.616,.157)
function points(scene,count=1200){
 // Billboard glints are sized in world units, including distance and camera perspective.
 const buf=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*3),3)
 const shades=new T.BufferAttribute(new Float32Array(count*3),3)
 const data=new T.BufferAttribute(new Float32Array(count*3),3)
 buf.setAttribute('position',pos);buf.setAttribute('color',shades);buf.setAttribute('info',data)
 const m=new T.ShaderMaterial({
   depthWrite:false,transparent:true,blending:T.AdditiveBlending,toneMapped:false,
   uniforms:{pixels:{value:500}},vertexColors:true,
   vertexShader:`attribute vec3 info;uniform float pixels;
   varying vec3 tint;varying vec2 s;
   void main(){
     vec4 p=modelViewMatrix*vec4(position,1.0);
     gl_Position=projectionMatrix*p;
     gl_PointSize=clamp(info.x*pixels*projectionMatrix[1][1]*0.5/(projectionMatrix[3][3]>.5?1.:-p.z),1.,172.);
     tint=color;s=info.yz;
   }`,
   fragmentShader:`varying vec3 tint;varying vec2 s;
   void main(){
     vec2 q=abs(gl_PointCoord*2.0-1.0);
     float r=length(q);
     float a=(exp(-r*r*5.)*.34+exp(-r*r*48.)*1.18+exp(-r*r*148.)*1.1);
     float crossray=exp(-min(q.x,q.y)*51.)*(1.-smoothstep(.08,.98,r));
     a=mix(a,a*.52+crossray+.67*(1.-smoothstep(.035,.13,min(q.x,q.y)+q.x*q.y*5.+r*r*.072)),s.y);
     gl_FragColor=vec4(tint,a*s.x*(1.-smoothstep(.85,1.,r)));
   }`
 })
 const cloud=add(scene,new T.Points(buf,m));cloud.frustumCulled=false;cloud.renderOrder=8
 let n=0
 return {
  point(x,y,z,scale,alpha=1,sharp=0,col=base){
   if(n>=count||alpha<.002||scale<=0)return
   pos.setXYZ(n,x,y,z);shades.setXYZ(n,col.r,col.g,col.b);data.setXYZ(n++,scale,alpha,sharp)
  },
  start(h){n=0;m.uniforms.pixels.value=h},
  end(){buf.setDrawRange(0,n);pos.needsUpdate=data.needsUpdate=shades.needsUpdate=true}
 }
}
function chipGeo(){
 const shape=new T.Shape()
 shape.moveTo(-.115,-.111);shape.quadraticCurveTo(.11,-.186,.155,.014)
 shape.lineTo(.073,.126);shape.quadraticCurveTo(-.024,-.043,-.155,-.006);shape.closePath()
 return new T.ExtrudeGeometry(shape,{depth:.053,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.013,bevelThickness:.015})
}
function starGeo(){
 const path=new T.Shape()
 for(let i=0;i<10;i++){
   let a=TAU*i/10+pi/2,r=i%2?.078:.183
   path[i===0?'moveTo':'lineTo'](cos(a)*r,sin(a)*r)
 }
 path.closePath()
 return new T.ExtrudeGeometry(path,{depth:.053,bevelEnabled:true,bevelSegments:2,bevelSize:.019,bevelThickness:.016})
}
function soundAccent(scene){
 const p=group(scene)
 const core=mat(0xffc729,{roughness:.29,metalness:.35,emissive:0xd67208,emissiveIntensity:.62})
 for(let i=-1;i<=1;i++){
   const dash=group(p);dash.rotation.z=.37+.52*i
   const l=i?.38:.585
   const path=new T.LatheGeometry([[.001,-l*.57],[.061,-l*.45],[.077,-l*.35],[.058,-l*.05],[.029,l*.36],[.012,l*.47],[.001,l*.51]].map(a=>new T.Vector2(...a)),20)
   const stroke=mesh(dash,path,core,-l*.5-.10,0,0,false)
   stroke.rotation.z=-pi/2
   const glint=oval(dash,flat(0xfff6ba),[-l*.82,.024,.058],[.085,.014,.013],false)
 }
 return (at,a,r,yaw=0)=>{p.visible=a>.001;p.position.set(...at);p.scale.setScalar(Math.max(a,.001));p.rotation.set(0,yaw,r,'YXZ')}
}
export function sparkles(scene){
 const cloud=points(scene),{point}=cloud
 const rng=rand(428),ambient=Array.from({length:69},()=>[rng()*14-7,rng()*7.2-.2,-.57-rng()*4.4,rng()*TAU,.043+.119*rng()])
 const accent=soundAccent(scene)
 const chips=[],rings=[],stars=[],tails=[],puffs=[]
 const piece=chipGeo(),star=starGeo(),cream=mat(0xffe4ab,{emissive:0xff9f31,emissiveIntensity:.115}),starColor=mat(0xffc436,{emissive:0xffa317,emissiveIntensity:.63,metalness:.41})
 for(let i=0;i<13;i++){
   const c=mesh(scene,piece,cream,0,0,0,false)
   chips.push(c)
   stars.push(mesh(scene,star,starColor,0,0,0,false))
 }
 const smoke=mat(0xffe8c4,{transparent:true,depthWrite:false,opacity:.59,emissive:0xe29049,emissiveIntensity:.16,roughness:.79})
 for(let i=0;i<30;i++)puffs.push(mesh(scene,new T.IcosahedronGeometry(1,2),smoke,0,0,0,false,false))
 for(let i=0;i<6;i++){
   const ring=turn(scene,flat(0xffed9e,{transparent:true,depthWrite:false}),1,.012,[0,0,0],96)
   rings.push(ring)
 }
 for(let i=0;i<9;i++){
   const geom=grid(42,1,()=>[0,0,0])
   const trail=mesh(scene,geom,flat(0xffea9b,{side:T.DoubleSide,transparent:true,depthWrite:false}),0,0,0,false,false)
   trail.frustumCulled=false;tails.push(trail)
 }
 const heartShape=new T.Shape()
 for(let i=0;i<=40;i++){
   const a=i*TAU/40,x=sin(a)**3,y=(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16
   if(i===0)heartShape.moveTo(x,y);else heartShape.lineTo(x,y)
 }
 const heartG=new T.ExtrudeGeometry(heartShape,{depth:.166,bevelSize:.08,bevelThickness:.08,bevelSegments:2})
 const loves=Array.from({length:5},(_,i)=>mesh(scene,heartG,mat(i%2?0xff8e91:0xef5a65,{roughness:.46,emissive:0xb63639,emissiveIntensity:.233}),0,0,0,false))
 function hearts(t,x,y,z,r=1){
   for(let i=0;i<5;i++){
      const v=clamp((t-i*.173)/.898)
      if(v<.001||v>.999)continue
      const o=loves[i],d=i%2?1:-1
      o.visible=true
      o.scale.setScalar(r*(i%2?.176:.226)*gate(v,0,.211,.58,1))
      o.position.set(x+r*d*(.992+.546*v+.173*sin(6*v)),y+r*(v*1.437-.143+.26*sin(i*7)),z+.589*r)
      o.rotation.set(-.267,.344*sin(5*v+i),d*(-.441+.37*v))
   }
 }
 const pool=[...loves,...rings,...tails,...chips,...stars,...puffs]
 let ir=0,it=0,ip=0
 function begin(t,h,live=true){
  for(let o of pool)o.visible=false
  ir=it=ip=0;cloud.start(h);accent([0,0,0],0,0)
  if(live)for(let [x,y,z,a,s] of ambient){
    const p=.5+.5*sin(t*2.3+a*6.3)
    point(x+.11*cos(t*2+a),y+.195*sin(1.3*t+a),z,s*(1+p),.1+.61*p,a>.49?0:.42)
  }
 }
 function trail(f,width,alpha,col=0xffe697,vertical=true){
   if(alpha<.002||it>=tails.length)return
   let o=tails[it++];o.visible=true;o.material.opacity=alpha;o.material.color.set(col)
   const pos=o.geometry.attributes.position
   for(let i=0;i<=42;i++){
    const u=i/42,v=sin(pi*u)**.62*width,p=f(u)
    pos.setXYZ(i,p[0]-(vertical?0:v),p[1]-(vertical?v:0),p[2])
    pos.setXYZ(i+43,p[0]+(vertical?0:v),p[1]+(vertical?v:0),p[2])
   }
   pos.needsUpdate=true
 }
 function ring(t,x,y,z,r0=1,r1=2,d=.4,col=0xffefad,vertical=false){
  if(t<0||t>=d||ir>=rings.length)return
  let k=t/d,e=1-(1-k)**2
  const o=rings[ir++];o.visible=true;o.scale.setScalar(lerp(r0,r1,e));o.position.set(x,y,z)
  o.rotation.set(vertical?0:-pi/2,vertical?pi*.365:0,0)
  o.material.color.set(col);o.material.opacity=clamp((1-k)*1.3)
 }
 function glow(x,y,z,r,v){point(x,y,z,r,v,0,new T.Color(1,.53,.13))}
 function burst(t,x,y,z,{spread=2,rise=1.2,life=1,mode='dust',many=88,seed=12}={}){
   if(t<0||t>life*1.36)return
   const rnd=rand(seed),objects=mode==='shell'?chips:mode==='star'?stars:null
   for(let i=0;i<many;i++){
    const a=(i+rnd()*.34)*2.399963,dist=rnd()*.64+.42,height=rise*(.35+.78*rnd()),k=(t/life-.1*rnd())/(.64+.53*rnd()),s=rnd(),w=rnd(),swing=rnd()
    if(k<=0||k>=1)continue
    const r=spread*dist*(1-(1-k)**2),dx=x+sin(a)*r,dz=z+cos(a)*r*.66,dy=y+height*(3.6*k-3.87*k*k)-y*.51*k*k
    const alpha=gate(k,0,.085,.47,1),bright=alpha*(.63+.37*sin(k*14+s*21))
    if(objects&&i<objects.length){
       const c=objects[i];c.visible=true;c.position.set(dx,dy,dz);c.scale.setScalar((.55+.8*s)*alpha)
       c.rotation.set((mode==='star'?.32:2.3)*cos(a+k*8),k*w*6.5,k*swing*8+a)
       point(dx,dy,dz+.115,.49,.4*alpha)
    }else point(dx,dy,dz,.086+s**3*.41,1.15*bright,s>.83?.948:.04)
   }
 }
 function puff(t,x,y,z,r=1,d=.48){
   if(t<0||t>d)return
   const k=t/d
   for(let i=0;i<16&&ip<puffs.length;i++){
     const a=i*2.3999,f=.19+.81*abs(sin(i*9.3)),w=(.065+.107*f)*r*sin(Math.pow(k,.66)*pi)**.75
     const dist=(.56+.47*f)*r*(.74+.47*(1-(1-k)**2))
     const p=puffs[ip++];p.visible=true
     p.position.set(x+dist*sin(a),y+w*.53+.25*k*f*r,z+dist*.65*cos(a))
     p.scale.set(w*1.48,w*.87,w);p.rotation.set(a,k*3,a*2)
   }
 }
 function orbit(t,x,y,z,width=2,v=1){
   if(v<.001)return
   const a=t*5.01
   for(let i=0;i<2;i++){
     const f=u=>[x+width*cos(a+u*2.86+i*pi),y+.5*u+.12*i+.236*sin(a+u*2.86),z+width*.77*sin(a+u*2.86+i*pi)]
     trail(f,.011,.83*v)
     for(let j=0;j<36;j++){
       let [lx,ly,lz]=f(j/36)
       point(lx+.067*cos(j*78),ly+.048*sin(j*8.6),lz,(j%6===0?.32:.115),v*(.63+.36*cos(j*39+a*3)),j%6===0?.9:.1)
     }
     point(...f(.98),.54,v,1)
   }
 }
 return {begin,hearts,end:cloud.end,point,trail,orbit,accent,ring,burst,puff,glow}
}
