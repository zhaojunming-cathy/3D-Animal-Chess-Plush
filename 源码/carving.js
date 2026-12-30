// Hand-cut diorama props. All dimensions are in local wood block units.
// Static parts are fused into a single vertex-painted mesh per landscape.
import * as T from 'three'
import {shadeFragment} from './sunlight.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {sin,cos,pi,TAU,group,grid,vec,mesh,mat,add,clamp,rand,lerp,step,canvasTex,flat} from './math.js'
const sphere=new T.SphereGeometry(1,16,11)
const tone=new T.Color()
const cloneEarth=(x,u=.85)=>new T.Color(x).multiplyScalar(u)
const pines=[0x97b16d,0xa5b76a,0x92b18b,0xb7c47e,0x819f6a,0xa5b076]
const dry=[0xc67f53,0xe0af51,0xb1ae70,0xc6894e,0xa99e58,0xd59558]
// Sun and skylight use the same directions as the game pieces. Flocked
// canopies and polished wood share an atlas but have distinct roughness.
function finish(root,tex){
 const geo=[]
 root.updateMatrixWorld(true)
 root.traverse(o=>{
   if(!o.isMesh||o.material.transparent)return
   let g=o.geometry.clone()
   if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
   const {position:p,normal:n,color:c,uv}=g.attributes
   const colors=[],details=[]
   for(let i=0;i<p.count;i++){
     const {color:m}=o.material
     let k=1
     if(o.geometry===sphere)k=.616+.392*step(p.getY(i),-.91,.5)
     colors.push(m.r*k*(c?c.getX(i):1),m.g*k*(c?c.getY(i):1),m.b*k*(c?c.getZ(i):1))
     details.push(o.userData.flock||0,o.userData.coat||0)
     if(c&&c.itemSize===4)throw Error('Unexpected painted component')
   }
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.setAttribute('surface',new T.Float32BufferAttribute(details,2))
   g.applyMatrix4(o.matrixWorld)
   if(o.matrixWorld.determinant()<0){
     const ix=g.index.array
     for(let i=0;i<ix.length;i+=3){let tmp=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=tmp}
   }
   g.clearGroups();geo.push(g)
 })
 const g=mergeGeometries(geo,false)
 const m=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:{uWood:{value:tex},night:{value:0}},
 vertexShader:`
 attribute vec2 surface;
 varying vec3 nw,p,col;
 varying vec2 vUv,sf;
 void main(){
    vec4 m=modelMatrix*vec4(position,1.);
    nw=normalize(mat3(modelMatrix)*normal);
    p=m.xyz;col=color;vUv=uv;sf=surface;
    gl_Position=projectionMatrix*viewMatrix*m;
 }`,
 fragmentShader:`
 ${shadeFragment}
 uniform sampler2D uWood;
 uniform float night;
 varying vec3 nw,p,col;
 varying vec2 vUv,sf;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
   vec3 n=normalize(nw)*(gl_FrontFacing?1.:-1.);
   vec3 key=normalize(vec3(-.73,1.,.36));
   vec3 rim=normalize(vec3(-.25,.43,-.95));
   vec3 v=normalize(vec3(0.,.61,.795));
   vec2 uv=vec2(vUv.x*1.72+.065*p.z,vUv.y*.844+.098*p.y);
   vec3 tex=texture2D(uWood,uv).rgb;
   vec3 c=col*mix(vec3(1.),tex,min(.995,.812+sf.x*.2));
   float wool=(hash(gl_FragCoord.xy)-.5)*sf.x;
   float lam=dot(n,key);
   float spec=pow(max(dot(n,normalize(key+v)),0.),13.);
   float edge=pow(clamp(1.-abs(dot(n,v)),0.,1.),2.);
   vec3 fill=vec3(.472,.466,.425)+vec3(.112,.117,.138)*n.y;
   vec3 dir=vec3(.645,.577,.546)*(.16+.84*max(0.,lam));
   vec3 back=vec3(1.,.923,.724)*pow(max(0.,dot(n,rim)),2.)*.37;
   vec3 shade=c*(fill+dir+back)*(1.+wool*.097);
   shade+=vec3(.99,.91,.72)*((.039-sf.x*.024)*spec+edge*(.026+sf.x*.037)*max(0.,lam+.56));
   shade=mix(shade,shade*vec3(.213,.335,.532)+.042*pow(max(0.,dot(n,rim)),2.),night);
   shade+=vec3(1.,.413,.079)*sf.y*(night*1.21+.025);
   vec2 ao=lightAt(p,n);
   shade*=1.-(ao.x*.298+ao.y*.347);
   gl_FragColor=vec4(shade,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`})
 const obj=new T.Mesh(g,m)
 obj.frustumCulled=false
 return obj
}

export function workshop(tex,autumn=false,seed=781){
 const random=rand(seed)
 const wood=new T.Group(),smudges=[]
 const maple=0xe8af71,honey=0xc58252,pale=0xffd6a0,bark=0x8a5437
 const leaf=i=>(autumn?dry:pines)[i%6]
 const bases=new Map()
 function put(p,g,c,x=0,y=0,z=0,flock=0,coat=0){
   const key=c.isColor?c.getHex():c
   if(!bases.has(key))bases.set(key,mat(c))
   const b=mesh(p,g,bases.get(key),x,y,z,false)
   b.userData.flock=flock;b.userData.coat=coat
   return b
 }
 function ball(p,c,x,y,z,rx,ry=rx,rz=rx,flock=0){
   const b=put(p,sphere,c,x,y,z,flock)
   b.scale.set(rx,ry,rz)
   return b
 }
 function block(p,c,x,y,z,w,h,d,r=.062,glow=0){
   return put(p,new RoundedBoxGeometry(w,h,d,1,Math.min(r,w*.48,h*.48,d*.48)),c,x,y,z,0,glow)
 }
 function peg(p,c,x,y,z,r,h,r2=r,stops=20){
   return put(p,new T.CylinderGeometry(r2,r,h,stops),c,x,y,z)
 }
 function stem(p,c,path,r0,r1=r0,n=20,k=9){
   const spline=new T.CatmullRomCurve3(path.map(v=>vec(...v)))
   const g=new T.TubeGeometry(spline,n,1,k,false)
   const q=g.attributes.position
   for(let j=0;j<=n;j++){
     const a=spline.getPointAt(j/n),r=lerp(r0,r1,j/n)
     for(let i=0;i<=k;i++){
        const v=j*(k+1)+i
        q.setXYZ(v,a.x+(q.getX(v)-a.x)*r,a.y+(q.getY(v)-a.y)*r,a.z+(q.getZ(v)-a.z)*r)
     }
   }
   return put(p,g,c)
 }
 function penumbra(p,x,y,z,rx,rz,k=.38){
   const a=group(p,x,y,z);a.scale.set(rx,1,rz)
   smudges.push([a,k])
 }
 function tree(p,x,y,z,size=1,rotation=.14,index=0){
   const trunk=group(p,x,y,z)
   trunk.name='WindPine'
   trunk.scale.setScalar(size)
   trunk.rotation.y=rotation
   const twig=(path,r0,r1)=>stem(trunk,bark,path,r0,r1,26,12)
   twig([[0,-.1,0],[-.119,.501,0],[-.015,.947,.12],[.514,1.528,.123],[.425,2.012,-.048],[.55,2.726,-.182]],.333,.132)
   twig([[.21,1.267,.136],[.563,1.154,.246],[1.023,1.07,.223],[1.441,1.204,.061],[1.676,1.558,0]],.172,.074)
   twig([[.515,1.902,-.053],[.077,1.874,.079],[-.469,1.923,.058],[-.849,2.392,.078]],.148,.076)
   twig([[.087,1.861,0],[-.098,2.329,.091],[-.249,2.482,.112]],.084,.052)
   const foliage=(x,y,z,s,j)=>{
      const a=ball(trunk,leaf(index+j),x,y,z,1.01*s,.565*s,.838*s,1)
      a.rotation.z=(random()-.5)*.337
      return a
   }
   foliage(.46,2.824,-.076,1.113,1)
   foliage(-.775,2.377,.189,.891,0)
   foliage(1.551,1.64,.117,.774,2)
   foliage(.954,2.702,-.281,.699,5)
   penumbra(trunk,.201,.031,.026,1.89,1.099,.523)
   pebbles(trunk,-.338,.007,.077,.547,3,true)
   pebbles(trunk,.486,.012,.067,.357,2,true)
   return trunk
 }
 function pebbles(p,x,y,z,size=1,count=3,bush=false){
   for(let i=0;i<count;i++){
     const a=i*2.443,r=i===0?0:(.85+.293*random())*size
     const dx=x+cos(a)*r,dz=z+sin(a)*r
     const s=size*(i===0?.96:.29+.37*random()),h=s*(bush?.524:.34)
     const c=bush?leaf(~~(random()*6)):[0xf7e3c9,0xd9c6ae,0xf6e7d0,0xdadbd1][~~(random()*4)]
     const b=ball(p,c,dx,y+.035*s,dz,s*.793,h*1.218,s*.708,bush?.979:.212)
     b.rotation.y=random()*pi
     penumbra(p,dx+.048,y+.021,dz,s*1.39,s*1.119,.437)
   }
 }
 // A section of birch ply with a continuous contour through every veneer.
 function bank(parent,x,z,w,d,h,phase=0,options={}){
   const {jitter=.116,shape=1,rim=.144,dry=false}=options
   const p=group(parent,x,0,z)
   p.name='Contour'
   const N=options.N||52
   const knot=(u,edge)=>{
     const a=TAU*u
     const ripple=1+jitter*(cos(3*a+phase)+.63*sin(5*a+.414*phase)+.339*cos(2*a-.921*phase))
     const power=q=>Math.sign(q)*Math.pow(Math.abs(q),shape)
     return [power(sin(a))*(ripple*w-edge),power(cos(a))*(ripple*d-edge)]
   }
   function band(height,c,flock=0){
     const g=grid(N,height.length-1,(u,v)=>{
        const [y,r]=height[Math.round(v*(height.length-1))]
        const [x,z]=knot(u,r)
        return [x,y,z]
     },(u,v)=>{
       const [y,r,shade=1]=height[Math.round(v*(height.length-1))]
       return [shade,shade,shade]
     })
     const uv=g.attributes.uv
     for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(w,d)*1.07,g.attributes.position.getY(i)*.614)
     put(p,g,c,0,0,0,flock)
   }
   const cap=(y,over,c,flock)=>{
     const g=grid(N,5,(u,v)=>{
       const [x,z]=knot(u,over)
       return [x*(1-v),y+.035*sin(v*pi),z*(1-v)]
     },(u,v)=>[.92+v*.08,.92+v*.08,.92+v*.08])
     const uv=g.attributes.uv
     for(let i=0;i<uv.count;i++)uv.setXY(i,g.attributes.position.getX(i)*.367,g.attributes.position.getZ(i)*.344)
     put(p,g,c,0,0,0,flock)
   }
   if(!dry){
      const t=Math.min(h*.39,rim*1.68),Y=h-t
      band([[-.523,.09,.61],[0,.039,.59],[.082,.014,.681],[Y*.571,.006,1],[Y,0,.932]],0xcd925f)
      band([[Y,.005,.88],[Y+.021,-.012],[Y+t*.456,-.022,.957],[Y+t*.481,-.021,.773],[Y+t*.55,-.023],[h-.048,-.012],[h-.023,0],[h,.059]],0xf2be81)
      const green=autumn?0xcaaa73:0xb4be82
      band([[h-.011,.061],[h+.024,.117],[h+.034,.212]],green,.737)
      cap(h+.034,.212,green,.737)
   }else{
      const col=options.paint||0x6d8491
      band([[-.608,.122,.51],[-.441,.011],[-.228,0],[h-.105,.006],[h-.03,.022],[h,.095]],col)
      cap(h,.095,col,.015)
   }
   penumbra(p,.069,.014,.046,w*1.58,d*1.59,.417)
   return group(p,0,h+(dry?.01:.046),0)
 }
 function arch(p,x,y,z,s=1,angle=-.48,bold=false){
   const b=group(p,x,y,z)
   b.name='FootBridge'
   b.rotation.y=angle;b.scale.setScalar(s)
   const rail=bold?0xb94b30:0xe5af73,edge=bold?0x9c3923:0xc0804c
   for(let j=0;j<15;j++){
     const u=(j-7)/7.5,X=u*2.27
     const plank=block(b,j%3===0?maple:pale,X,1.029*(1-u*u),0,.346,.21,1.98,.056)
     plank.rotation.z=Math.atan(-2*1.029*u/2.27)
   }
   for(let side of [-1,1]){
     const z0=side*.947
     for(let [y0,h,w,m] of [[-.196,.442,.158,edge],[.133,.148,.19,rail],[.854,.186,.196,rail]]){
       const bend=q=>Math.sign(q)*Math.pow(Math.abs(q),.495)
       const g=grid(32,16,(u,v)=>{
          const X=(u*2-1)*2.357, a=v*TAU
          return [X,1.029*(1-(X/2.357)**2)+.5*h*bend(sin(a)),.5*w*bend(cos(a))]
       })
       put(b,g,m,0,y0,z0)
     }
     for(let j=-3;j<=3;j++){
       const u=j/3,r=Math.abs(j)===3?.24:.126
       block(b,rail,u*2.297,.406+1.029*(1-u*u),z0,r,Math.abs(j)===3?1.316:.87,r,.041)
     }
     for(let side2 of [-1,1])block(b,edge,side2*2.289,-.244,z0,.344,.719,.399,.052)
   }
   penumbra(b,.237,-y/s+.034,.156,3.788,1.996,.559)
   return b
 }

 function cottage(p,x,y,z,s=1,rot=-.574){
   const roof=0x515869,beam=0x994f25
   const house=group(p,x,y,z)
   house.name='TeaHouse'
   house.scale.setScalar(s);house.rotation.y=rot
   block(house,maple,0,.111,0,2.53,.238,2.28,.074)
   block(house,0xffddac,0,.98,0,2.348,1.718,2.128,.105)
   block(house,beam,0,1.793,0,2.553,.135,2.293,.057)
   for(let side of [-1,1]){
     const wall=group(house,0,1.013,1.07*side)
     wall.rotation.y=side===-1?pi:0
     const circle=peg(wall,0x683616,0,0,.001,.526,.045,.526,40)
     circle.rotation.x=pi*.5
     const glass=peg(wall,0xefad54,0,0,.028,.436,.052,.436,40)
     glass.rotation.x=pi*.5;glass.userData.coat=1
     const frame=put(wall,new T.TorusGeometry(.484,.05,8,38),honey,0,0,.071)
     block(wall,beam,0,0,.104,.081,.963,.082,.02)
     block(wall,beam,0,0,.114,.964,.08,.077,.02)
     const sidewall=group(house,1.177*side,0,0)
     sidewall.rotation.y=side*pi*.5
     block(sidewall,0x733f24,0,.643,.026,.679,.903,.109,.087)
     const top=peg(sidewall,0x733f24,0,1.009,.026,.341,.106,.341,22)
     top.rotation.x=pi*.5
     for(let i=0;i<3;i++)block(sidewall,0x8e5230,(i-1)*.201,.686,.081,.162,1.041,.023,.011)
     ball(sidewall,0xffbd62,.168,.674,.126,.058)
     block(sidewall,pale,0,.103,.373,1.058,.204,.62,.059)
     block(sidewall,maple,0,.075,.728,1.193,.147,.395,.035)
   }
   // Four gently concave roofs with ridges that sweep up at the corners.
   for(let j=0;j<4;j++){
     const side=group(house);side.rotation.y=j*pi*.5
     const roofPt=(k,v,offset=0)=>{
       const r=.155+1.331*v
       return [k*r,1.905+.892*(1-v)**1.77+.274*k*k*v*v+offset,r]
     }
     const sheet=grid(14,13,(u,v)=>roofPt(2*u-1,1-v))
     put(side,sheet,roof)
     for(let k of [-1,-.62,-.31,0,.31,.62,1]){
       const path=Array.from({length:8},(_,n)=>roofPt(k,n/7,.026))
       stem(side,0x687180,path,Math.abs(k)===1?.061:.028,Math.abs(k)===1?.066:.037,15,8)
     }
     const eave=Array.from({length:11},(_,i)=>roofPt(i*.2-1,1,-.043))
     stem(side,roof,eave,.126,.113,22,10)
   }
   peg(house,roof,0,2.819,0,.282,.142,.227)
   ball(house,0xb6693c,0,2.975,0,.228,.186,.228)
   penumbra(house,.07,.023,.118,2.564,2.13,.594)
   return house
 }
 function pad(p,x,z,s,r){
    const root=group(p,x,.037,z)
    root.rotation.y=r;root.scale.setScalar(s)
    const petal=(u,v)=>{
       const t=u*(TAU-.303)
       return [v*cos(t),.056*v*v-.048*v+sin(t)*.029,v*sin(t)]
    }
    const f=grid(28,6,petal)
    put(root,f,0x9eb967)
    stem(root,0xd4d690,[petal(.496,0),petal(.496,.39),petal(.496,.877)],.016,.003,6,5)
    penumbra(root,0,-.016,0,1.33,1.296,.42)
 }
 function done(){
    const result=finish(wood,tex)
    const shadowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,
      vertexShader:`varying vec2 st;varying float amount;void main(){st=uv;amount=color.r;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 st;varying float amount;void main(){float r=2.*length(st-.5);
        gl_FragColor=vec4(.114,.115,.054,amount*(1.-smoothstep(.13,1.,r)));
        #include <colorspace_fragment>
      }`})
    const smears=smudges.map(([o,k])=>{
       let g=new T.PlaneGeometry(2,2,1,1)
       g.rotateX(-pi/2);g.applyMatrix4(o.matrixWorld)
       g.setAttribute('color',new T.Float32BufferAttribute(new Array(12).fill(k),3))
       return g
    })
    const shadows=new T.Mesh(mergeGeometries(smears,false),shadowMat)
    shadows.renderOrder=1
    result.add(shadows)
    return result
 }
 return {wood,leaf,tree,bank,pebbles,cottage,arch,pad,penumbra,ball,stem,block,peg,put,done}
}
