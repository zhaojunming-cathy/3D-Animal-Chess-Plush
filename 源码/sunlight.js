import * as T from 'three'
// Only the scenery needs these two depth captures. They are reused until
// the scene or its dimensions change. No new pass is run during idle play.
export function sunAtlas(renderer,geo,span){
 const resources=[]
 const uniforms={ridgeOffset:{value:new T.Vector3()}}
 const proxy=new T.Scene()
 const ink=new T.MeshBasicMaterial({side:T.DoubleSide})
 const caster=new T.Mesh(geo,ink)
 proxy.add(caster)
 function capture(x,y,z,id,size,vertical=1){
   const cam=new T.OrthographicCamera(-span,span,span*vertical,-span*vertical,.1,200)
   cam.position.set(x,y,z).normalize().multiplyScalar(100)
   cam.lookAt(0,0,0);cam.updateMatrixWorld()
   const tex=new T.DepthTexture(size,size,T.UnsignedIntType)
   tex.minFilter=tex.magFilter=T.NearestFilter
   const target=new T.WebGLRenderTarget(size,size,{depthBuffer:true,depthTexture:tex})
   const active=renderer.getRenderTarget()
   renderer.setRenderTarget(target);renderer.clear();renderer.render(proxy,cam);renderer.setRenderTarget(active)
   uniforms[id+'Map']={value:tex}
   uniforms[id+'VP']={value:new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)}
   resources.push(target)
 }
 capture(-.79,1.3,.582,'sun',1024)
 capture(.0005,1,.035,'cap',768)
 ink.dispose()
 return {uniforms,dispose(){for(const t of resources)t.dispose()}}
}
export const shadeFragment=`
 uniform sampler2D sunMap,capMap;
 uniform mat4 sunVP,capVP;
 uniform vec3 ridgeOffset;
 vec2 lightAt(vec3 surface,vec3 n){
   vec4 a=sunVP*vec4(surface-ridgeOffset+.022*n,1.);
   vec4 b=capVP*vec4(surface-ridgeOffset+.024*n,1.);
   vec3 s=a.xyz*.5+.5,v=b.xyz*.5+.5;
   float direct=0.,occlude=0.;
   vec2 r=vec2(.307,.289);
   mat2 turn=mat2(-.737,.676,-.676,-.737);
   float start=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28318;
   vec2 dir=vec2(cos(start),sin(start));
   for(int k=0;k<10;k++){
     float f=(float(k)+.42)*.1;
     dir=turn*dir;
     float diff=(s.z-texture2D(sunMap,clamp(s.xy+dir*.00262*f,.001,.999)).x)*199.9;
     direct+=smoothstep(.03,.059,diff-.179*f);
     float delta=(v.z-texture2D(capMap,clamp(v.xy+dir*.012*f,.001,.999)).x)*199.9;
     occlude+=smoothstep(.029,.184+f*.286,delta)*(1.-smoothstep(.7,5.,delta));
   }
   float ok=step(max(abs(s.x-.5),abs(s.y-.5)),.49);
   return vec2(direct*.1*ok,occlude*.1*step(max(abs(v.x-.5),abs(v.y-.5)),.49));
 }`

