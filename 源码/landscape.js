import * as T from 'three'
import {pi,TAU,cos,sin,mat,flat,mesh,group,grid,add,vec,oval,turn,rand,step,lerp,clamp,copyMap} from './math.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {shoal} from './koi.js'
import {workshop} from './carving.js'
import {sunAtlas,shadeFragment} from './sunlight.js'
const pitch=.455,S=sin(pitch),C=cos(pitch),HILL=0,TRAY=1,MOON=2
const color=c=>new T.Color(c)
const skyColors=[['#99cbed','#fff1d7'],['#f1bea9','#fff0d8'],['#24365d','#92aec2']]
const peakColors=[
 ['#b0cbd7','#90babb','#7dacac','#9cb99c','#aec28d'],
 ['#ae9793','#99a0a1','#849598','#7f959b','#a3aa97'],
 ['#637f9d','#4e7085','#38566f','#33576a','#416961']
]
// Elevation uses a dedicated diorama lens. The board can rotate without
// putting the waterfall under a playing square or the trees on top of one.
function vista(scene,cam,W,H,rim,mode,port,rng,tex){
 const root=group(cam,0,H*.5,-115),night=mode===MOON,tray=mode===TRAY
 const horizon=tray?H:rim
 const sky=new T.PlaneGeometry(W+6,H+4,1,16)
 const skyCol=skyColors[mode].map(color),tint=[]
 for(let i=0;i<sky.attributes.position.count;i++){
   const {position:p}=sky.attributes
   const v=(H*.5-p.getY(i))/horizon
   tint.push(...skyCol[0].clone().lerp(skyCol[1],step(v,-.48,.81)).toArray())
 }
 sky.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 const shade=flat(0xffffff,{vertexColors:true})
 mesh(root,sky,shade,0,-H*.5,0,false)
 const sunSize=tray?2.6:clamp(rim*.165,1.22,2.14)
 const discX=tray?-.72:port?-.85:-5.21
 const discY=tray?2.92:rim*(port?.434:.386)
 const disc=oval(root,flat(night?0xfff8d4:tray?0xd97d50:0xffcc8c),[discX,-discY,1.1],[sunSize,sunSize,.389],false)
 disc.geometry=new T.SphereGeometry(1,38,17)
 const halo=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{col:{value:color(night?0xeefbff:0xffdda9)}},
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 st;uniform vec3 col;void main(){float d=2.*distance(st,vec2(.5));gl_FragColor=vec4(col,.57*pow(1.-smoothstep(.01,.97,d),3.));
 #include <colorspace_fragment>
 }`})
 if(!tray)mesh(root,new T.PlaneGeometry(sunSize*9,sunSize*7),halo,discX,-discY,.9,false)
 if(night){
    const dots=[]
    for(let j=0;j<72;j++)dots.push((rng()-.5)*W,-rng()*rim*.756,1.55)
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(dots,3))
    root.add(new T.Points(g,new T.PointsMaterial({size:1.76,color:0xffefc5,transparent:true,opacity:.88,sizeAttenuation:false})))
 }
 const peaks=peakColors[mode].map(color)
 const ridges=[]
 function shoulder(x,high,base,r,k,near,offset,skew){
   const geom=grid(44,5,(u,v)=>{
      const n=2*u-1
      const wave=1/(1+Math.pow((n+skew*n*n)*3.03,2))
      let h=base-(base-high)*v*(wave**.82)
      return [n*r+x,-h,near+.179*sin(pi*v)+.219*cos(2*pi*n)]
   },(u,v)=>{
      const bright=.985+.136*step(v,.66,.982)+.046*sin(5*u+offset)
      return peaks[k].clone().lerp(skyCol[1],.142*(1-v)).multiplyScalar(bright).toArray()
   })
   const m=flat(0xffffff,{map:tex,vertexColors:true,side:T.DoubleSide})
   m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec4 rockBase=diffuseColor;
#include <map_fragment>
diffuseColor=mix(rockBase,diffuseColor,.224);`)}
   const uv=geom.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3.12,uv.getY(i)*.72)
   ridges.push({geom,m})
 }
 if(!tray){
   for(let k=0;k<5;k++){
     const w=port?[7.26,6.33,8.49,6.14,8.84][k]:[12.77,9.65,11.65,10.31,12.9][k]
     for(let j=-Math.ceil(W*.589/w);j<=Math.ceil(W*.589/w);j++){
        const x=(j+[.414,-.281,.213,-.397,.176][k]+(rng()-.5)*.316)*w
        const h=rim*((port?.309:.118)+k*(port?.131:.176)+rng()*.139)
        shoulder(x,h,rim+.21,w*1.412,k,2.1+k*2.13+.307*(j%2),j*7,.247*sin(j*3.25+2.417*k))
     }
   }
 }
 if(ridges.length){
    mesh(root,mergeGeometries(ridges.map(v=>v.geom)),ridges[0].m,0,0,0,false,false)
    for(const r of ridges)r.geom.dispose()
 }
 const clouds=[]
 function cloud(x,v,s){
    const base=group(root,x,-v,13.3)
    base.scale.setScalar(s)
    const cotton=new T.MeshBasicMaterial({color:night?0x9aafc9:0xfff8ec})
    for(const [a,b,r,rh] of [[-.866,0,.751,.106],[-.378,.077,.704,.227],[.247,.145,.692,.349],[.858,.047,.819,.138],[0,.011,1.2,.177]]){
       const q=oval(base,cotton,[a,b,0],[r,rh,.146],false)
       q.rotation.z=a>0?-.104:.07
    }
    const puffs=base.children.map(ball=>{ball.updateMatrix();return ball.geometry.clone().applyMatrix4(ball.matrix)})
    base.clear();mesh(base,mergeGeometries(puffs),cotton,0,0,0,false,false)
    for(let g of puffs)g.dispose()
    clouds.push([base,x])
 }
 if(!tray){cloud(-W*.293,rim*(port?.294:.242),.717);cloud(W*.248,rim*.223,.966);cloud(W*.027,rim*.313,.493)}
 return {root,step(t,shift){
   root.position.x=shift*.194
   for(let [p,x] of clouds)p.position.x=x+sin(t*.111+x*.33)*.739
 }}
}
const vertexWater=`
 varying vec2 st; varying vec2 q;
 void main(){vec4 p=modelMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*viewMatrix*p;st=gl_Position.xy*.5+.5;q=p.xz;}`
const noiseGL=`
 float hs(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float wave(vec2 p){
   vec2 n=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hs(n),hs(n+vec2(1.,0.)),f.x),mix(hs(n+vec2(0.,1.)),hs(n+1.),f.x),f.y);
 }
 `
function riverBed(scene,W,H,rim,mode,Z){
 const night=mode===MOON,tray=mode===TRAY
 const uniforms={touch:{value:new T.Vector3(0,0,-100)},t:{value:0},a:{value:new T.Vector2()},b:{value:new T.Vector2()},c:{value:new T.Vector2()},d:{value:new T.Vector2()},screen:{value:new T.Vector2(W,H)},horizon:{value:rim},dusk:{value:night?1:0},dry:{value:tray?1:0}}
 const material=new T.ShaderMaterial({uniforms,vertexShader:vertexWater,fragmentShader:`
 varying vec2 st,q;uniform vec2 screen,a,b,c,d;uniform float t,horizon,dusk,dry;uniform vec3 touch;
 ${noiseGL}
 ${shadeFragment}
 float line(vec2 p,vec2 a,vec2 b){vec2 e=normalize(b-a);return dot(p-a,vec2(e.y,-e.x));}
 void main(){
   vec2 p=screen*vec2(st.x,1.-st.y);
   float k=max(max(line(p,a,b),line(p,b,c)),max(line(p,c,d),line(p,d,a)));
   if(dry<.5&&p.y<horizon)discard;
   vec2 x=q*vec2(.612,1.96);
   float s=wave(x*.73+t*.079);
   float m=wave(x+vec2(-.138*t,.334*t)+.96*s);
   float rip=wave(x*vec2(1.87,2.92)+vec2(.253*t,-.313*t)+m*.75);
   float fine=wave(x*vec2(3.22,4.21)+vec2(-.213*t,.29*t)+s*.612);
   float h=.743*m+.178*rip+.079*fine;
   float caustic=pow(1.-smoothstep(.0,.076,abs(h-.392)),2.);
   float shimmer=pow(smoothstep(.615,.841,.66*fine+.34*rip),1.7);
   float light=exp(-.049*pow(q.x+1.25,2.));
   vec3 mint=vec3(.171,.468,.48);
   vec3 pale=vec3(.616,.841,.739);
   vec3 pool=mix(mint,pale,h*.69+light*.178);
   pool+=vec3(.736,.775,.698)*(.179*caustic+.256*shimmer);
   pool+=vec3(.753,.58,.31)*light*shimmer*(.972-.25*st.y);
   pool=mix(pool,vec3(.75,.814,.727),.4*(1.-smoothstep(0.,2.,p.y-horizon)));
   pool=mix(pool,pool*vec3(.091,.235,.304)+vec3(.216,.256,.262)*light*shimmer,dusk);
   if(dry>.5){
     pool=mix(vec3(1.,.798,.627),vec3(.855,.543,.476),st.x*.21+st.y*.58);
     pool+=.031*(fine-.5);
   }
   float dt=t-touch.z;
   if(dry<.5&&dt>=0.&&dt<1.46){
     float radius=distance(q,touch.xy);
     float peak=radius-4.51*dt;
     float crest=exp(-abs(peak)*8.5)+.4*exp(-abs(peak+1.07)*10.);
     pool=mix(pool,vec3(.989,.98,.786),crest*(1.-smoothstep(.021,1.46,dt)));
   }
   float dark=exp(-max(k,0.)*1.89);
   vec2 ao=lightAt(vec3(q.x,.018,q.y),vec3(0.,1.,0.));
   pool*=1.-ao.x*.31-ao.y*.39;
   pool*=mix(vec3(1.),vec3(.366,.424,.373),dark*.925);
   pool+=vec3(.102,.127,.161)*(1.-smoothstep(.021,.122,abs(k-.047*sin(q.x*4.633)-.176)))*(1.-dry);
   gl_FragColor=vec4(pool,1.);
   #include <colorspace_fragment>
 }`})
 const pane=mesh(scene,new T.PlaneGeometry(W*1.5,H*3.15),material,0,0,0,false,false)
 pane.rotation.x=-pi*.5
 const flow=(t,project)=>{
   uniforms.t.value=t
   let i=0
   for(let [x,z] of [[-8.27,-9.18],[8.27,-9.18],[8.27,9.18],[-8.27,9.18]]){
     uniforms['abcd'[i++]].value.set(...project(x,-1.08,z))
   }
 }
 flow.uniforms=uniforms
 return flow
}


// The cascade is a ruled 3D surface, bending over the lip. The grain of
// the spray travels downstream, and contact foam floats above the pool.
function waterfall(parent,x,z,w,h,night,rng){
 const fall=group(parent,x,0,z)
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:{value:0},night:{value:night?1:0}},
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float t,night;varying vec2 st;
 ${noiseGL}
 void main(){
   float r=wave(st*vec2(13.,2.4)-vec2(0.,1.62*t));
   float stream=wave(st*vec2(36.,2.16)-vec2(0.,1.29*t)+r*.14);
   float gleam=smoothstep(.48,.74,stream)+.3*pow(sin(3.14*st.y),8.);
   vec3 c=mix(vec3(.26,.691,.74),vec3(.935,1.,.953),.38*r+.467*gleam+.184*st.y);
   c=mix(c,vec3(.95,.992,1.),pow(abs(st.x*2.-1.),7.));
   gl_FragColor=vec4(c*mix(vec3(1.),vec3(.28,.47,.73),night),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`})
 const path=v=>{
   if(v<.294)return [h,-1.56+v*1.56/.294]
   const y=(v-.294)/.706
   if(y<.34)return [h-.56*(1-cos(y*pi/.68)),.56*sin(y*pi/.68)]
   return [lerp(h-.56,.018,(y-.34)/.66),.56+.329*(y-.34)]
 }
 const ribbon=grid(16,42,(u,v)=>{
    const [y,z]=path(v)
    return [w*(u-.5)*(1+.154*v**3),y+.015*sin(u*14),z+.166*(2*u-1)**2]
 })
 mesh(fall,ribbon,mat,0,0,0,false,false)
 const foam=flat(night?0xb0d2df:0xfff9ec),bubbles=[]
 const froth=add(fall,new T.InstancedMesh(new T.SphereGeometry(1,10,7),foam,23))
 froth.instanceMatrix.setUsage(T.DynamicDrawUsage);froth.frustumCulled=false
 for(let i=0;i<23;i++){
   const x=(rng()-.5)*(w+1.29),s=(.113+.292*rng())*(1-.36*Math.abs(x/w))
   const o=new T.Object3D()
   o.position.set(x,.091,.873+rng()*.436);o.scale.set(s,s*.836,s)
   bubbles.push([o,s])
 }
 const ripples=[]
 for(let j=0;j<3;j++){
   const m=flat(night?0x95d2f3:0xfffff3,{transparent:true,depthWrite:false,opacity:.63})
   const o=turn(fall,m,1,.021,[0,.042,1.16],54)
   ripples.push(o)
 }
 return t=>{
   mat.uniforms.t.value=t
   bubbles.forEach(([b,s],i)=>{
      b.position.y=.083+.147*sin(t*4.91+i*2.13)*s
      b.updateMatrix();froth.setMatrixAt(i,b.matrix)
   })
   froth.instanceMatrix.needsUpdate=true
   ripples.forEach((o,i)=>{const n=(t*.479+i/3)%1;o.scale.set(.91+n*1.02,.31+n*.586,1);o.material.opacity=.57*sin(n*pi)})
 }
}
function diorama(world,mode,tex){
 const {view,toScreen}=world,{w,h,rect}=view,aspect=w/h,port=aspect<=1.154
 const px=Math.min(rect.w/18.44,rect.h/16.48)
 const W=w/px,H=h/px,Z=(v,y=0)=>(v-H*.5+C*y)/S
 const project=(x,y,z)=>toScreen(x,y,z).map(v=>v/px)
 const edge=project(8.3,0,0)[0]-W/2
 const top=project(0,0,-9.18)[1],bt=project(0,-1.23,9.18)[1]
 const rim=port?clamp(top*.622,2.21,12.8):clamp(top+2.08,3.64,6.15)
 const night=mode===MOON,tray=mode===TRAY
 const rng=rand(44726)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-W/2,W/2,H/2,-H/2,.01,192)
 cam.position.set(0,66*S,66*C);cam.lookAt(0,0,0);cam.updateMatrixWorld();scene.add(cam)
 const sky=vista(scene,cam,W,H,rim,mode,port,rng,tex)
 const wet=riverBed(scene,W,H,rim,mode,Z)
 const carp=tray?null:shoal(scene,{bottom:bt,top,H,W,edge,port,Z,night})
 const studio=workshop(tex,tray,7459)
 const {wood,tree,bank,pebbles,cottage,arch,pad,ball,block,stem,put,penumbra}=studio
 const level=group(scene)
 const movers=[]
 const bankAt=(x,v,w,depth,height,n=0,o)=>bank(wood,x,Z(v),w,depth/S,height,n,o)
 const pads=(x,v,s=1)=>{
   pad(wood,x,Z(v),.571*s,.826)
   pad(wood,x-.87*s,Z(v+.515*s),.372*s,2.284)
   pad(wood,x+.515*s,Z(v+.67*s),.279*s,-.126)
 }
 const screenSide=W*.5
 const s=port?clamp(top/12,.382,1.12):clamp((W*.5-edge)/7.85,.539,1.36)
 const X=port?W*.303:edge+(W*.5-edge)*.467
 if(tray){
   // The second landscape is a freestanding trilaminate tabletop diorama.
   const rw=edge+(port?.56:3.111*s),depth=bt-top
   function trayLayer(y,expand,tone){
     const p=bankAt(0,(bt+top)*.5+.697,rw+expand,depth*.486+expand,y,.89,
       {shape:.527,jitter:.071,dry:true,paint:tone,N:113})
     return p
   }
   trayLayer(.246,.633,0x617782)
   trayLayer(.584,.339,0xd6a779)
   trayLayer(.778,.172,0x86969b)
   const plane=trayLayer(.965,0,0xf0c894)
   const tableZ=Z(top+(port?1.876:2.139))
   const y=port?Math.min(top-1.222,7.85):top-.224
   for(let [x,h,r,z,c] of [[-3.69,y*.865,4.88,-.87,0x9fa9aa],[1.282,y,5.706,-.122,0x6a828e],[4.752,y*.691,4.295,.022,0x8c9c9a]]){
      const g=grid(57,19,(u,v)=>{
         const a=u*TAU,run=sin(pi*(1-v)*.5)
         return [r*run*sin(a),h*1.097*(1-run**1.52),.761*run*cos(a)]
      })
      put(wood,g,c,x,.91,tableZ+z)
   }
   const disc=ball(wood,0xdc7d4b,-1.611,(port?.884:.662)+y*(port?.683:.741),tableZ-.643,1.673,1.673,.29)
   const layer=(x,v,r)=>{
     const o=group(wood,x,v,tableZ+1.028)
     o.scale.setScalar(r)
     for(let [x,y,w] of [[-.52,0,1.451],[.57,.333,1.936],[-.176,.665,1.655]]){
        block(o,0xffedd1,x,y,0,w,.329,.372,.162)
     }
   }
   layer(-4.146,1.325+y*.637,.981);layer(3.812,1.316+y*.634,1.1)
   if(port){
      tree(wood,-Math.min(7.346,edge-.12),1,Z(top+2.543),Math.max(.691,s)*1.084,-.026)
      tree(wood,Math.min(7.514,edge-.153),1,Z(top+2.672),Math.max(.738,s)*1.068,2.881)
      arch(wood,4.766,.687,Z(bt+1.46),.742,.281,true)
   }else{
      tree(wood,-edge-1.437*s,1.01,Z(top+2.548*s),.856*s,.325)
      tree(wood,edge+1.192*s,.956,Z(top+2.168*s),.812*s,-.64)
      arch(wood,edge+1.616*s,.877,Z(bt-1.459*s),.824*s,.952,true)
   }
 }else if(port){
    // The miniature props move above the first row for a one-hand phone view.
    const base=top-1.72*s,bridgeY=base-.451*s
    const ledge=bankAt(-X-4.299*s,bridgeY-.22*s,3.279*s,2.479*s,.669*s,1.54)
    tree(ledge,2.395*s,0,-2.83*s,s*1.14,.237,2)
    const footing=bankAt(-X+2.772*s,bridgeY-.429*s,1.222*s,.788*s,.736*s,3.11)
    pebbles(footing,.453*s,.034,-.408*s,.524*s,4,true)
    arch(wood,-X+.397*s,.779*s,Z(bridgeY),s*.913,.493)
    const front=bankAt(-X-3.833*s,base+1.644*s,3.293*s,1.266*s,.777*s,1.91)
    pebbles(front,.661*s,.017,-.552*s,.872*s,4,true)
    pebbles(wood,-X+.578*s,.027,Z(base+.509*s),.456*s,4)
    const rear=bankAt(X+.467*s,base-1.429*s,3.987*s,1.836*s,2.16*s,4.347)
    cottage(rear,-.043*s,.021,.126*s,.928*s,-.62)
    tree(rear,-2.592*s,.025,-.854*s,.861*s,.43,4)
    const bank2=bankAt(X+1.163*s,base-.978*s,3.278*s,1.19*s,1.603*s,.445)
    pebbles(bank2,-1.762*s,.036,0,.839*s,3,true)
    bankAt(X+2.645*s,base+.063*s,1.799*s,1.317*s,1.813*s,3.651)
    const lip=bankAt(X-2.078*s,base-.488*s,1.433*s,1.258*s,.683*s,2.011)
    pebbles(lip,-.112*s,.03,0,.757*s,4,true)
    pebbles(wood,X-.614*s,.015,Z(base+.841*s),.476*s,5)
    movers.push(waterfall(level,X+.102*s,Z(base+.339*s),1.698*s,1.733*s+.137,night,rng))
    pads(-W*.196,bt+1.582,1.097);pads(W*.236,bt+2.923,.89)
    for(let sign of [-1,1]){
       let v=H-2.59+(sign===1?-.517:.393)
       const f=bankAt(sign*(screenSide-.663),v+1.63,4.039,2.325,1.313,3.672+sign)
       pebbles(f,-sign*1.37,.023,.146,1.03,4,true)
       pebbles(wood,sign*(screenSide-2.166),.031,Z(v-.769),.756,3)
       if(sign===1)tree(f,-.885,0,1.16,.946,2.629)
    }
 }else{
    const creek=top+8.973,base=top+5.638
    const rear=bankAt(-X-1.74*s,base-.941*s,4.208*s,2.719*s,1.411*s,.716)
    tree(rear,1.366*s,.03,-.216*s,1.143*s,.495,1)
    pebbles(rear,-.811*s,.032,1.071*s,.74*s,4,true)
    pebbles(wood,-X+2.979*s,.052,Z(base+.639*s),.682*s,4)
    const ledge=bankAt(-X-3.665*s,creek+1.615*s,2.282*s,1.886*s,.87*s,.945)
    pebbles(ledge,.519*s,.048,0,1.062*s,3,true)
    bankAt(-X+3.614*s,creek-.472*s,1.616*s,2.664*s,.838*s,1.781)
    arch(wood,-X+.115*s,.989*s,Z(creek),1.145*s,.473)
    pebbles(wood,-X-1.391*s,.02,Z(creek-1.755*s),.433*s,4)
    const high=bankAt(X+.876*s,base-.574*s,4.371*s,2.444*s,2.416*s,.035)
    tree(high,-2.303*s,.095,-.771*s,.97*s,-.297,3)
    cottage(high,.509*s,.015,.231*s,1.086*s,-.661)
    pebbles(high,2.517*s,.05,1.161*s,.839*s,4,true)
    const mid=bankAt(X+1.573*s,base+1.767*s,4.058*s,1.519*s,1.741*s,1.432)
    pebbles(mid,-2.13*s,.032,-.309*s,.961*s,4,true)
    const apron=bankAt(X+3.55*s,base+4.547*s,2.371*s,1.97*s,2.045*s,3.813)
    pebbles(apron,-.889*s,.04,-.043*s,.712*s,3,true)
    movers.push(waterfall(level,X+.125*s,Z(base+3.377*s),2.044*s,1.823*s+.101,night,rng))
    pebbles(wood,X-1.335*s,.031,Z(base+4.137*s),.616*s,3)
    pebbles(wood,X+1.773*s,.013,Z(base+4.866*s),.611*s,4)
    for(let dir of [-1,1]){
       let v=bt-.083*s+(dir>0?-.694:1.241)*s
       const f=bankAt(dir*(X+2.49*s),v,4.233*s,3.731*s,1.127*s,dir*2.437)
       pebbles(f,-dir*.36*s,.076,-1.153*s,1.076*s,3,true)
       pebbles(wood,dir*(X-1.243*s),.024,Z(v-2.133*s),.612*s,4)
       if(dir===1)tree(f,.333*s,.037,.339*s,1.019*s,2.881,0)
       const near=bankAt(dir*(X+.5*s),bt+3.827*s,5.43*s,3.336*s,1.387*s,dir*.889)
       pebbles(near,-dir*1.645*s,.107,-2.343*s,1.121*s,3,true)
       pads(dir*(edge+1.403*s),bt-1.192*s,1.031*s)
    }
 }
 const props=studio.done();props.material.uniforms.night.value=night?1:0
 level.add(props)
 const bake=sunAtlas(world.renderer,props.geometry,Math.max(24,W*.529,H*.981))
 Object.assign(props.material.uniforms,bake.uniforms)
 Object.assign(wet.uniforms,bake.uniforms)
 const dust=new T.BufferGeometry(),dots=new Float32Array((night?41:14)*3)
 dust.setAttribute('position',new T.BufferAttribute(dots,3))
 const sparkle=new T.Points(dust,new T.PointsMaterial({size:night?2.3:1.532,transparent:true,opacity:night?.87:.71,depthWrite:false,sizeAttenuation:false,color:night?0xffdf80:0xfffbe9}))
 sparkle.frustumCulled=false
 scene.add(sparkle)
 function animate(t){
    const shift=-1.15*sin(view.yaw)
    level.position.set(shift,.362*(view.elevation-.92),0)
    bake.uniforms.ridgeOffset.value.copy(level.position)
    sky.step(t,shift)
    wet(t,project)
    if(carp)carp(t,wet.uniforms.touch.value)
    for(let play of movers)play(t)
    for(let j=0;j<dots.length/3;j++){
      dots[j*3]=(j%2?1:-1)*(1.211+((j*6.732)%screenSide))+.626*sin(t*.574+j)
      dots[j*3+1]=.072+(night?1.066+.29*sin(t*.7+j):.068*sin(t*1.6+j))
      dots[j*3+2]=Z(rim+1.25+((j*7.973)%(H-rim-1.38))+.461*cos(t*.337+j*2.23))
    }
    dust.attributes.position.needsUpdate=true
 }
 return {scene,cam,animate,props,disturb(x,y,t){
    if(!carp||y/px<rim)return false
    wet.uniforms.touch.value.set((x-w/2)/px,Z(y/px),t)
    return true
 },dispose(){
    bake.dispose()
    scene.traverse(o=>{if(o.isMesh||o.isPoints){if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()}})
 }}
}

export function garden(world,assets){
 let obj,mode=0,key=''
 const tex=copyMap(assets.wood,1,1)
 const fit=()=>{
   const {w,h,rect}=world.view
   const next=[w,h,rect.w,rect.h,rect.y,mode].join('.')
   if(key===next)return
   key=next
   obj?.dispose()
   const {yaw,elevation}=world.view
   world.view.yaw=0;world.view.elevation=.92;world.aim()
   obj=diorama(world,mode,tex)
   Object.assign(world.view,{yaw,elevation});world.aim()
 }
 const theme=i=>{world.view.season=mode=i;fit()}
 return {fit,theme,disturb:(...p)=>obj.disturb(...p),animate(t){obj.animate(t)},render(){world.renderer.render(obj.scene,obj.cam)},refresh(){},get props(){return obj.props}}
}
