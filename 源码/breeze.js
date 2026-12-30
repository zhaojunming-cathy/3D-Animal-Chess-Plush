// Border details stay in the 3D scene. Two instanced draws cover the entire table.
import * as T from 'three'
import {grid,rand,sin,cos,pi,TAU,gate,step,flat} from './math.js'
import {trims} from './journey.mjs'
export function breeze(board){
  const {scene,view}=board
  const random=rand(4001),n=42
  const seeds=Array.from({length:n},(_,i)=>({a:random(),b:random(),k:random(),c:random(),p:TAU*random(),w:random()*.089+.071,side:i%2?1:-1}))
  const leaf=grid(8,4,(u,v)=>{
    const x=u*2-1,z=(v*2-1)*Math.pow(1.00001-x*x,.64)
    return [x,.38*x*x+.31*z*z,z*.54]
  },(u,v)=>[.7+.3*u,.84+.15*cos(v*pi),.78+.22*u])
  const petal=grid(7,5,(u,v)=>{
    const x=u*2-1,z=(v*2-1)*Math.pow(1.00001-x*x,.52)*(1+.24*x)
    return [x-.17*u*u*Math.exp(-42*z*z),.28*x*x+.51*z*z,z*.743]
  },(u,v)=>[1,.785+u*.21,.84+.16*u])
  const sheet=new T.InstancedMesh(leaf,flat(0xffffff,{side:T.DoubleSide,vertexColors:true}),n)
  const dustMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{cool:{value:0}},
    vertexShader:`varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float cool;void main(){
      float d=length(v),star=exp(-abs(v.x*v.y)*115.)*pow(max(0.,1.-d),3.);
      vec3 rgb=mix(vec3(1.,.81,.245),vec3(.55,.85,1.),cool);
      float light=exp(-d*d*148.);
      gl_FragColor=vec4(mix(rgb,vec3(1.),light),min(1.,.39*exp(-d*d*6.)+light+.97*star));
    }`
  })
  const dust=new T.InstancedMesh(new T.PlaneGeometry(2,2),dustMat,n)
  const scratch=new T.Object3D(),tint=new T.Color()
  for(const mesh of [sheet,dust]){
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false
    mesh.visible=false;scene.add(mesh)
  }
  let current=''
  function trim(id){
    const theme=trims.find(t=>t.id===id)||trims[0]
    if(current===theme.id)return
    board.tint(theme);current=theme.id
    sheet.geometry=id==='peach'?petal:leaf
    dustMat.uniforms.cool.value=+(id==='moon')
    const paint=id==='peach'?[0xffc6cc,0xfff2ed,0xffa2a1]:[0x97c453,0xc9da70,0x52aa75]
    for(let i=0;i<n;i++)sheet.setColorAt(i,tint.setHex(paint[i%3]))
    sheet.instanceColor.needsUpdate=true
  }
  function update(t){
    const glow=current==='moon'||current==='honey'
    const on=current&&current!=='maple'&&view.zoom<.84
    const m=glow?dust:sheet
    sheet.visible=!!on&&!glow;dust.visible=!!on&&glow
    if(!on)return
    const count=glow?n:26
    m.count=count
    for(let i=0;i<count;i++){
      const {a,b,k,c,w,p,side}=seeds[i]
      const phase=(a+t*(.05+.043*k))%1
      const near=i%3===0
      let x=near?(b-.5)*19:side*(8.83+b*4.57),z=near?(i%2?1:-1)*(9.65+3*c):(c-.5)*21.4
      const fade=gate(phase,0,.17,.79,1)*(1-step(view.zoom,.015,.84))
      if(glow){
        x+=.76*sin(t*.474+p);z+=.57*cos(t*.484+p)
        scratch.position.set(x,.07+1.31*cos(p+t*.533)+phase*2.76,z)
        scratch.quaternion.copy(board.cam.quaternion)
        scratch.scale.setScalar(fade*w*(2.45+1.78*sin(p+t*(1+2*k))))
      }else{
        const drift=t*(.793+.52*c)+p
        x+=1.04*sin(drift)+(phase-.5)*3.64
        z+=.72*cos(p+t*.755)
        const y=9.16-10.42*phase+.242*sin(drift*1.76)
        scratch.position.set(x,y,z)
        scratch.rotation.set(.4+sin(drift*1.42),drift,p+.92*cos(drift*1.43))
        scratch.scale.setScalar(fade*w*(current==='peach'?1.297:1.646))
      }
      scratch.updateMatrix();m.setMatrixAt(i,scratch.matrix)
    }
    m.instanceMatrix.needsUpdate=true
  }
  return {trim,update}
}
