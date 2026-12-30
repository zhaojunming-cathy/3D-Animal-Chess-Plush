import * as T from 'three'
// Mobile material. It keeps the Blender AO, tangent-space wood grain and articulated mesh
// but shares one small lighting program across shell, bodies and tiles.
const vertexShader=`
  #include <common>
  #include <morphtarget_pars_vertex>
  attribute vec3 color;
  #ifndef USE_UV1
    attribute vec2 uv1;
  #endif
  uniform float painted;
  #ifdef RIG
    attribute vec4 hinge;
    uniform vec2 seen;
    uniform vec3 teamInk;
    #ifdef FACE_KEYS
      attribute vec2 blendWindow;
      uniform float weights[24];
      uniform highp sampler2D deltaPage;
    #endif
    varying vec2 properties;
    uniform mat4 pose[40];
  #endif

  uniform mat3 texMatrix;
  uniform float withInk;
  varying vec3 nWorld,pWorld,vDye,vLocal;
  varying vec2 st,decor;
  void main(){
    st=(texMatrix*vec3(uv,1.)).xy;
    decor=painted>.5?uv1:st;
    vDye=mix(vec3(1.),color,withInk);
    #ifdef USE_INSTANCING_COLOR
       vDye*=instanceColor;
    #endif
    vec3 transformed=position;
    vec3 objectNormal=normal;
    #include <morphnormal_vertex>
    #include <morphtarget_vertex>
    #ifdef RIG
      if((hinge.w>0.?seen.x:seen.y)<.5){gl_Position=vec4(3.,3.,3.,1.);return;}
      if(hinge.w== -1.)vDye*=teamInk;
      #ifdef FACE_KEYS
        for(int j=0;j<int(blendWindow.y);j++){
           int address=(int(blendWindow.x)+j)*2;
           ivec2 uvDelta=ivec2(address&1023,address>>10);
           vec4 delta=texelFetch(deltaPage,uvDelta,0);
           float w=weights[int(delta.w)];
           if(w>.0001){
              transformed+=delta.xyz*w;
              objectNormal+=texelFetch(deltaPage,uvDelta+ivec2(1,0),0).xyz*w;
           }
        }
      #endif
      mat4 local=pose[int(hinge.x+.5)];
      mat3 basis=mat3(local);
      vec3 norm=objectNormal / max(vec3(.0000001),vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
      nWorld=normalize(basis*norm);
      pWorld=(local*vec4(transformed,1.)).xyz;
      vLocal=position;
      properties=hinge.yz;
      gl_Position=projectionMatrix*viewMatrix*vec4(pWorld,1.);
    #else
    #include <defaultnormal_vertex>
    nWorld=normalize((vec4(transformedNormal,0.)*viewMatrix).xyz);
    vLocal=position;
    vec4 p=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      p=instanceMatrix*p;
    #endif
    p=modelMatrix*p;
    pWorld=p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;
    #endif
  }
`
const fragmentShader=`
  varying vec3 nWorld,pWorld,vDye,vLocal;
  varying vec2 st,decor;
  uniform vec3 dye,emit,lantern;
  uniform float glow,flame,carve;
  #ifdef RIG
    varying vec2 properties;
    #define rough properties.x
    #define metal properties.y
  #else
    uniform float rough,metal;
  #endif
  uniform sampler2D grain,bump;
  uniform vec2 relief;
  vec3 paint(vec3 dir,vec3 light,vec3 N,vec3 V,vec3 base,vec3 F){
    float NoL=max(dot(N,dir),0.);
    vec3 H=normalize(dir+V);
    float a2=pow(max(.245,rough),4.);
    float NoH=max(dot(N,H),0.);
    float d=1.-NoH*NoH*(1.-a2);
    float spec=min(8.,a2/max(.00021,d*d))*.29;
    return (.31831*NoL*light)*(base*(1.-metal)+F*spec);
  }
  void main(){
    vec3 n=normalize(nWorld);
    #if defined(DOUBLE_SIDED) && !defined(RIG)
     if(!gl_FrontFacing)n=-n;
    #endif
    vec3 du=dFdx(pWorld),dv=dFdy(pWorld);
    vec2 a=dFdx(st),b=dFdy(st);
    vec3 T=cross(dv,n)*a.x+cross(n,du)*b.x;
    vec3 B=cross(dv,n)*a.y+cross(n,du)*b.y;
    vec2 decal=(texture2D(bump,st).rg*2.-1.)*relief;
    n=normalize(n+(T*decal.x+B*decal.y)*inversesqrt(max(1e-18,max(dot(T,T),dot(B,B)))));
    vec3 base=texture2D(grain,decor).rgb*vDye*dye;
    if(carve>.5){
      float dist=max(abs(vLocal.x)*.506,abs(vLocal.z)*.456);
      base*=mix(vec3(1.015),vec3(.839,.723,.607),smoothstep(.879,1.,dist));
    }
    vec3 V=normalize(cameraPosition-pWorld);
    vec3 F=mix(vec3(.041),base,metal);
    vec3 col=(vec3(.366,.349,.34)+vec3(.047,.048,.036)*n.y)*base*(1.-metal*.71);
    col+=paint(normalize(vec3(-12,17,4.2)),vec3(2.398,2.162,1.782),n,V,base,F);
    col+=paint(normalize(vec3(-3.1,2.5,-6.62)),vec3(1.953,1.593,1.194),n,V,base,F);
    col+=paint(normalize(vec3(5.7,2,4.5)),vec3(.39,.457,.52),n,V,base,F);
    col+=paint(normalize(vec3(0,.3,6)),vec3(.314,.281,.219),n,V,base,F);
    float grazing=pow(1.-max(0.,dot(n,V)),4.);
    vec3 R=reflect(-V,n);
    float pane=pow(max(0.,dot(R,normalize(vec3(-.52,.76,.4)))),16.)+.68*pow(max(0.,dot(R,normalize(vec3(.74,.57,.26)))),36.);
    col+=F*(.273+.168*n.y+pane*1.251)+vec3(1.,.826,.611)*grazing*.119;
    vec3 delta=lantern-pWorld;
    col+=base*vec3(1.,.524,.08)*flame*max(dot(normalize(delta),n),0.)/(4.+3.624*length(delta));
    vec3 rimTint=vec3(.99,.7,.33);
    col+=rimTint*(.19*grazing+.11*pow(1.-max(0.,dot(n,V)),2.))*max(0.,dot(n,vec3(-.4,.61,-.61)));
    col+=base*.047;
    gl_FragColor=vec4(col+emit*glow,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
export function mobileLight(world){
 const {scene,flash,renderer}=world
 const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
 white.needsUpdate=true
 const flame={value:0},converted=new Map(),records=[]
 function compact(m){
    if(converted.has(m))return converted.get(m)
    const uv=m.map||m.normalMap||white
    uv.updateMatrix()
    const convert=new T.ShaderMaterial({vertexShader,fragmentShader,side:m.side,
      uniforms:{
        painted:{value:m.map?.channel===1?1:0},texMatrix:{value:uv.matrix},withInk:{value:m.vertexColors?1:0},grain:{value:m.map||white},bump:{value:m.normalMap||white},
        relief:{value:m.normalMap?m.normalScale:new T.Vector2()},
        dye:{value:m.color},emit:{value:m.emissive},glow:{value:m.emissiveIntensity},carve:{value:m.name==='MapleTile'?1:0},
        rough:{value:m.roughness},metal:{value:m.metalness},lantern:{value:flash.position},flame
      }})
    converted.set(m,convert);return convert
 }
 scene.traverse(o=>{
   if(o.isMesh&&o.material.isMeshStandardMaterial&&!o.material.transparent)records.push([o,o.material,compact(o.material)])
 })
 const env=scene.environment
 function set(fast){
    for(let [o,old,alt] of records)o.material=fast?alt:old
    renderer.shadowMap.enabled=!fast
    scene.environment=fast?null:env
 }
 return {set,before(){flame.value=flash.intensity}}
}

// Rigidly carved components share draws. For expressive vertices a sparse
// half-float texture contains only the deltas which affect that vertex. Both
// teams reuse the data and keep fully independent poses and shape weights.
export function puppets(world){
 const prototypes=new Map(),identity=new T.Matrix4(),nothing=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
 nothing.needsUpdate=true
 const unlit={value:0},flame={value:0},white={value:new T.Color(0xffffff)},all=[]
 function attribute(n,c){return new T.Float32BufferAttribute(n,c)}
 function make(bones,baseStart){
   const bins=new Map(),channels=new Map(),lookups=[]
   function channel(name,i,index){
      if(!channels.has(name)){
         channels.set(name,channels.size)
         lookups.push([i,index])
      }
      return channels.get(name)
   }
   bones.forEach((o,i)=>{
     const m=o.material,key=m.map?m.map.channel===1?m.name:'wood':'polished'
     if(!bins.has(key))bins.set(key,{m,xyz:[],uv:[],paint:[],nrm:[],h:[],col:[],idx:[],lite:[],ranges:[],deltas:[]})
     let b=bins.get(key),off=b.xyz.length/3
     const g=o.geometry,{position,normal,uv,uv1,color}=g.attributes
     const morph=Object.entries(o.morphTargetDictionary||{}).map(([name,id])=>{
        if(!g.morphTargetsRelative)throw Error('Expected relative blend shapes')
        return {c:channel(name,i,id),p:g.morphAttributes.position?.[id],n:g.morphAttributes.normal?.[id]}
     })
     const part=i<baseStart?1:m.name==='PlayerPlate'?-1:-2
     for(let k=0;k<position.count;k++){
       b.xyz.push(position.getX(k),position.getY(k),position.getZ(k))
       b.nrm.push(normal.getX(k),normal.getY(k),normal.getZ(k))
       b.uv.push(uv?.getX(k)||0,uv?.getY(k)||0)
       b.paint.push(uv1?.getX(k)||0,uv1?.getY(k)||0)
       b.h.push(i,m.roughness,m.metalness,part)
       if(m.vertexColors&&color)b.col.push(color.getX(k)*m.color.r,color.getY(k)*m.color.g,color.getZ(k)*m.color.b)
       else if(part===-1)b.col.push(1,1,1)
       else b.col.push(m.color.r,m.color.g,m.color.b)
       const start=b.deltas.length/8
       for(const {c,p,n} of morph){
          const dx=p?.getX(k)||0,dy=p?.getY(k)||0,dz=p?.getZ(k)||0
          const nx=n?.getX(k)||0,ny=n?.getY(k)||0,nz=n?.getZ(k)||0
          if(dx||dy||dz||nx||ny||nz)b.deltas.push(dx,dy,dz,c,nx,ny,nz,0)
       }
       b.ranges.push(start,b.deltas.length/8-start)
     }
     const compact=g.userData.reduced
     for(let k=0;k<(g.index?.count||position.count);k++){
       const id=(g.index?g.index.getX(k):k)+off
       b.idx.push(id);if(!compact)b.lite.push(id)
     }
     if(compact)for(let index of compact)b.lite.push(off+index)
   })
   if(channels.size>24)throw Error('Too many face channels')
   const meshes=[...bins.values()].map(({m,xyz,nrm,uv,paint,h,col,idx,lite,ranges,deltas})=>{
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',attribute(xyz,3));geo.setAttribute('normal',attribute(nrm,3))
      geo.setAttribute('uv',attribute(uv,2));geo.setAttribute('uv1',attribute(paint,2))
      geo.setAttribute('color',attribute(col,3));geo.setAttribute('hinge',attribute(h,4))
      geo.setIndex(idx)
      const reduced=new T.Uint16BufferAttribute(lite,1),full=geo.index
      if(xyz.length/3>65535)throw Error('Oversized carving')
      let page=null
      if(deltas.length){
         geo.setAttribute('blendWindow',attribute(ranges,2))
         const height=Math.ceil(deltas.length/4096)
         const data=new Uint16Array(4096*height)
         for(let i=0;i<deltas.length;i++)data[i]=T.DataUtils.toHalfFloat(deltas[i])
         page=new T.DataTexture(data,1024,height,T.RGBAFormat,T.HalfFloatType)
         page.needsUpdate=true
      }
      return {m,geo,full,reduced,page}
   })
   return {meshes,lookups}
 }
 function register(actor,type){
   const {outer,base,plate}=actor,bones=[]
   const gather=o=>{if(o.isMesh)bones.push(o)}
   outer.traverse(gather)
   const baseStart=bones.length
   base.traverse(gather)
   if(bones.length>40)throw new Error('Too many controls')
   if(!prototypes.has(type))prototypes.set(type,make(bones,baseStart))
   const {meshes,lookups}=prototypes.get(type)
   const palette=Array.from({length:40},(_,i)=>bones[i]?.matrixWorld||identity)
   const weights=new Float32Array(24),included=new T.Vector2(),parent=new T.Group()
   world.scene.add(parent)
   for(let {geo,m,page} of meshes){
     const uv=m.map||m.normalMap||nothing
     uv.updateMatrix()
     const uniforms={
       pose:{value:palette},painted:{value:m.map?.channel===1?1:0},texMatrix:{value:uv.matrix},withInk:{value:1},grain:{value:m.map||nothing},bump:{value:m.normalMap||nothing},
       relief:{value:m.normalMap?m.normalScale:new T.Vector2()},dye:white,emit:white,glow:unlit,carve:unlit,lantern:{value:world.flash.position},flame,
       seen:{value:included},teamInk:{value:plate.color},weights:{value:weights},deltaPage:{value:page}
     }
     const mat=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,defines:{RIG:1,...(page?{FACE_KEYS:1}:{})},uniforms})
     const o=new T.Mesh(geo,mat)
     o.frustumCulled=false;parent.add(o)
   }
   all.push({parent,outer,base,bones,weights,included,lookups})
   parent.visible=false
   for(let o of bones)o.layers.set(1)
 }
 let small=true,near=null
 function quality(lite){
   if(small===lite)return
   small=lite
   for(const {bones} of all)for(let b of bones)b.layers.set(small?1:0)
 }
 function update(){
   flame.value=world.flash.intensity
   const detailed=world.view.zoom>.04
   if(detailed!==near){
      near=detailed
      for(let {meshes} of prototypes.values())for(const part of meshes)part.geo.setIndex(near?part.full:part.reduced)
   }
   for(let {parent,outer,base,bones,weights,included,lookups} of all){
      parent.visible=small&&(outer.visible||base.visible)
      if(!parent.visible)continue
      included.set(+outer.visible,+base.visible)
      for(let i=0;i<lookups.length;i++){
        const [b,j]=lookups[i]
        weights[i]=bones[b].morphTargetInfluences[j]
      }
   }
 }
 return {register,update,quality}
}
