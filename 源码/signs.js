import * as T from 'three'
import {mesh,flat,step,clamp,lerp,pi,sin,cos,vec,group,grid} from './math.js'
import {slots,DEPTH} from './table.js'
export function hints(t){
 let visuals=[]
 const plane=new T.PlaneGeometry(4,DEPTH)
 const uniforms={time:{value:0}}
 for(const {x,z} of slots){
   const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{...uniforms,mode:{value:0},ink:{value:new T.Color(0xffe584)}},
    vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;
    uniform float mode,time;
    uniform vec3 ink;
    void main(){
      vec2 q=abs(2.*st-1.);
      vec2 d=q-vec2(.794);
      float edge=length(max(d,0.))+min(max(d.x,d.y),0.);
      float thin=1.-smoothstep(.018,.039,abs(edge-.128));
      float light=exp(-13.*abs(edge-.132));
      float masks=smoothstep(.316,.426,min(q.x,q.y));
      float opacity=(mode<1.5?1.:masks);
      float pulse=.84+.16*sin(time*4.53);
      float solid=(mode<1.5?.134:0.)*(1.-smoothstep(.15,.189,edge));
      vec3 tint=mix(ink,vec3(1.,.974,.61),.584*thin*step(mode,1.5));
      gl_FragColor=vec4(tint,(solid+opacity*(thin+.636*light))*pulse);
      #include <colorspace_fragment>
    }`})
   const m=mesh(t.scene,plane,material,x,.026,z,false,false)
   m.rotation.x=-pi/2;m.visible=false;m.renderOrder=1;visuals.push(m)
 }
 let modes=[]
 function set(a){modes=a}
 function animate(time,hidden){
    uniforms.time.value=time
    for(let i=0;i<16;i++){
      const m=visuals[i],v=modes[i]
      m.visible=!!v&&!hidden
      if(m.visible){
        m.material.uniforms.mode.value=v[0];m.material.uniforms.ink.value.set(v[1])
      }
    }
 }
 return {animate,set}
}
