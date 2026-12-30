import * as T from 'three'
import {puppets} from './lacquer.js'
import {actor} from './actors.js'
import {eggKit} from './egg.js'
import {partPicker} from './interaction.js'
import {poseOf} from './spirit.js'
import {collect,slots} from './table.js'
import {pi,step,sin,cos,arc,rand,bell,phase,wobble,group,contact,add,gate,clamp} from './math.js'
export const types=[null,'Elephant','Lion','Tiger','Leopard','Wolf','Dog','Cat','Mouse']
export const scale=[0,.801,.868,.893,.93,.876,.949,.89,.811,.921]
const rise=[0,.66,.64,.651,.66,.644,.623,.62,.692,.876]
export const tilt=[0,-.62,-.601,-.594,-.589,-.586,-.621,-.601,-.618]
const red=new T.Color(0xb74731),teal=new T.Color(0x28655f),white=new T.Color(0xffffff)
const teamTint=p=>p>0?red:teal
export const centre=(i,k)=>({x:slots[i].x,z:slots[i].z+rise[Math.abs(k)]})
export const order=[0,3,1,2,7,4,6,5,8,11,9,10,15,12,14,13]
function plant(egg,k=1){
 const w=-.668*k
 egg.bowl.rotation.x=w
 egg.bowl.position.y+=egg.Y*(1-cos(w))-.063*k
 egg.bowl.position.z=-egg.Y*sin(w)-.235*k
}
function stamps(scene,obj,capacity){
 const instances=[]
 collect(obj,(geo,m,cast)=>{
   const o=add(scene,new T.InstancedMesh(geo,m,capacity))
   o.frustumCulled=false;o.castShadow=cast&&geo.attributes.position.count>153;o.receiveShadow=true
   o.instanceMatrix.setUsage(T.DynamicDrawUsage)
   if(m.name==='PlayerPlate')o.setColorAt(0,white)
   instances.push(o)
 })
 let n=0
 return {
    clear(){n=0},
    put(matrix,p){
     for(const o of instances){
       o.setMatrixAt(n,matrix)
       if(o.instanceColor)o.setColorAt(n,teamTint(p))
     }
     n++
    },
    end(){
      for(const o of instances){
        o.count=n;o.visible=!!n
        if(n){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}
      }
    }
 }
}
// Overlapping facial, limb and tail beats. The two colours never share a phase.
export function manner(k,t,focus=0){
 const v=focus,a=t*(.87+k*.018),b=a%4.57
 const blink=bell(b,.23,.312,.392)+bell(b,2.47,2.533,2.61)
 const sniff=bell(b,1.2,1.93,2.54),hop=arc(b,3.16,3.654)
 const tilt=.048*sin(2.516*a)+.08*v*sin(t*4.8),bob=.027*sin(3.54*a)
 let m={turn:.095*sin(a*1.74)+.075*v*sin(3.6*t),nod:bob-.045*v,tilt,air:0,blink,gaze:sin(a*1.88),jump:.157*v,
   flap:.039*sin(t*3.6)+.078*v,tailwag:.064*sin(t*3)+.12*v,wave:.16*v,stretch:.023*v}
 if(k===1){m.sniff=.57*sniff+.422*v;m.trumpet=.566*hop+.32*v;m.flap+=.245*sniff+.171*v*sin(t*7);m.nod+=.084*sniff}
 if(k===2){m.wave+=.305*sniff+.244*v;m.tilt+=.116*sniff;m.nod-=.144*hop;m.reach=.178*hop+.168*v}
 if(k===3){m.wave+=.623*sniff*sin(t*7)+v*.6*(.731+.373*sin(t*8));m.turn+=.15*hop;m.tilt-=.173*sniff}
 if(k===4){m.turn+=.238*sniff-.151*hop;m.nod+=.116*sniff;m.tailwag+=.139*sin(a*3.56);m.stretch-=.043*sniff;m.roll=.047*sin(a*2.133)}
 if(k===5){m.flap+=.251*sniff*sin(t*11);m.turn-=.145*hop;m.nod-=.193*sniff;m.stretch+=.05*sniff;m.reach=.198*v}
 if(k===6){m.tilt+=.206*sniff-.174*hop;m.jump+=.11*hop;m.wave+=.45*v;m.stretch+=.026*sin(a*7.64);m.flap+=.139*hop;m.tailwag+=.149*sin(a*10.27)}
 if(k===7){m.tilt-=.136*sniff;m.wave+=.566*sniff*sin(9*a)+.586*v*sin(8.13*t);m.flap+=.14*hop;m.turn+=.117*sniff}
 if(k===8){m.jump+=hop*.173;m.air=.325*hop+.294*v;m.stretch+=.08*hop-.044*sniff;m.flap+=.094*sin(8*a);m.nod+=.1*sniff}
 return m
}
export function pieces(world,{cast,wood,normal}){
 const {scene}=world,bind=puppets(world)
 const rigs={},assembly=group(scene)
 const shadow=Array.from({length:16},()=>contact(assembly))
 const forms=[0,1,2].map(kind=>{
   const kit=eggKit(wood,normal,kind),egg=kit.create(scene)
   const parent=new T.Group(),stub=eggKit(wood,normal,kind,true).create(parent,0,0,1,true)
   plant(stub,.98);egg.update(0,{hide:true})
   const stock=stamps(assembly,parent,16)
   stock.clear();stock.end()
   return {egg,stock}
 })
 let {egg,stock}=forms[0]
 function shell(kind){
   egg.update(0,{hide:true});stock.clear();stock.end()
   egg=forms[kind].egg;stock=forms[kind].stock
 }
 for(let k=1;k<=8;k++){
   for(let p of [k,-k]){
     let a=actor(scene,cast[k-1].clone(true),types[k])
     a.plate.color.copy(teamTint(p))
     rigs[p]=a;bind.register(a,k);a.hide()
   }
 }
 const dummy=new T.Object3D()
 let sink=0,time=0
 function reset(sinkY=0,t=0){
   sink=sinkY;time=t
   assembly.position.y=sinkY
   assembly.visible=sinkY>-15.95
   stock.clear()
   for(const a of Object.values(rigs))a.hide()
   for(const s of shadow)s(0,0,0,0)
   egg.update(0,{hide:true})
 }
 function end(){stock.end();bind.update()}
 function pawn(p,i,t,opt={}){
    const k=Math.abs(p),a=rigs[p]
    const {yaw=0,elevation=.935}=world.view||{}
    const bias=.64*(elevation-.935)+.063*((i>>2)-1.5)
    let angle=(1.5-i%4)*.071+yaw*.6
    a.pose(t,{...centre(i,k),size:scale[k],look:tilt[k]-bias+.073,pitch:-.102,face:angle,flipTail:k===8,breathe:1,...opt})
 }
 // Nearby figures follow the action with a small head turn. They stay on their
 // own bases, and react after the shell or the impact, not in lockstep.
 function watch(m,p,i,event){
    const {spot,u,kind,actor}=event
    const dx=(spot%4)-(i%4),dz=(spot>>2)-(i>>2)
    if((!dx&&!dz)||Math.abs(dx)>1||Math.abs(dz)>1)return
    const k=Math.abs(p),phase=u-((k*7+i)%5)*.016
    const diagonal=dx&&dz?.53:1
    const hit=kind==='take'||kind==='clash',birth=kind==='flip'
    const interest=gate(phase,.008,.236,.581,.911)*diagonal
    if(interest<=0)return
    const wave=bell(phase,hit?.348:birth?.287:.21,hit?.494:birth?.468:.394,.76)*diagonal
    const yaw=world.view.yaw*.6+(1.5-i%4)*.071
    const side=clamp(dx*cos(yaw)-dz*sin(yaw),-1,1)
    const fore=clamp(dx*sin(yaw)+dz*cos(yaw),-1,1)
    const pleased=(kind==='take'||birth)&&p*actor>0
    const force=hit||birth?1:kind==='walk'?.64:.545
    m.turn+=side*.324*interest*force
    m.tilt+=side*.073*interest
    m.nod+=force*(fore*.131*interest-.102*wave)
    m.gaze+=side*.413*interest
    if(!hit&&!birth)return
    m.flap+=.147*wave
    m.jump+=wave*(pleased?.152:.083)*(k===1?.56:1)
    m.air+=wave*(pleased?.203:.122)
    if(pleased)m.wave+=.344*wave
    else m.stretch+=wave*.033
    m.expression=pleased?{Joy:interest,Curious:.26*wave}:{Curious:.8*interest,Surprise:wave}
    m.stretch-=.047*bell(phase,.606,.731,.862)*diagonal
 }
 function still(p,i,v=0,event=null){
   if(sink<-15.94)return
   const k=Math.abs(p),{x,z}=centre(i,k),s=scale[k]
   const t=time+2.63*k+(p>0?.49:3.81)
   if(k!==9){
     const m=manner(k,t,v),life=poseOf(k,0,(t+11)%8)
     for(let key of ['earL','earR','curl','sprig','mouth','fold','noseTurn'])m[key]=life[key]
     m.handL=life.handL*.72;m.handR=life.handR*.773
     m.sniff=(m.sniff||0)+life.sniff*.47
     m.interest=.68*v
     // Stagger squints and smiles so similar pieces on the two teams keep eye contact.
     const beat=(t*(.824+.021*k))%9.38
     const greeting=bell(beat,1.02,2.314,3.761),merry=bell(beat,6.01,6.77,8.83)
     m.expression={Joy:clamp((k===3||k===7||k===8?.178:.042)+.742*greeting+
          merry*(k===4||k===5?.178:.54)+.331*v),
          Curious:.65*v+.298*bell(beat,4.241,4.965,5.552),
          Proud:(k===2||k===4||k===5?.403:.16)*merry,
          Listen:.176*bell(beat,3.764,4.17,4.74)}
     if(k===3)m.wave+=greeting*.334
     if(event)watch(m,p,i,event)
     if(v>.005&&event?.kind==='focus'){
        const lift=poseOf(k,1,event.u*1.2)
        for(let key of ['handR','handL','nod','turn','flap','sprig','fold','jump'])m[key]=(m[key]||0)+lift[key]*.712
     }
     pawn(p,i,t,{...m,baseY:sink+v*.064,y:sink,baseContact:sink<-.15?0:1,contactPower:sink<-.15?0:1})
     return
   }
   const u=time*1.072+i*4.714,wait=bell(u%7.77,1.21,1.56,2.29)
   dummy.position.set(x,.038*wait,z)
   dummy.rotation.set(0,.111*sin(u)+.14*world.view.yaw,.069*wait*sin(u*12))
   dummy.scale.set(s,s*(1+.012*sin(u*2.47)+.02*wait),s)
   dummy.updateMatrix();stock.put(dummy.matrix,p)
   shadow[i](x+.075,z-.074,1.71*s,.57)
 }
 function place(p,i,t,fx){
   if(p!==9){
     let b=t*1.22-order.indexOf(i)*.036-.029,v=step(b,0,.25),j=arc(b,.1,.47)
     if(!v)return
     const k=Math.abs(p)
     pawn(p,i,time,{...manner(k,time+k),body:v,baseScale:v,jump:.86*j,baseY:.19*j,air:.576*j,stretch:-.161*bell(b,.416,.473,.568),wave:.69*j,flap:.24*j})
     const {x,z}=centre(i,k)
     fx.ring(b-.448,x,.07,z,.81,1.737,.37)
     return
   }
   const u=t*1.22-order.indexOf(i)*.045
   if(u<0)return
   const {x,z}=centre(i,p),b=u-.29,v=step(u,0,.212),fall=phase(u,.041,.29)
   const jump=(1-fall*fall)*2.78+arc(b,0,.136)*.318+arc(b,.136,.204)*.05
   const stretch=-.21*bell(b,-.036,.036,.092)+.047*bell(b,.057,.107,.158)
   const s=scale[9]*v
   dummy.position.set(x,jump,z)
   dummy.rotation.set(.16*(1-fall),1.47*(1-v)*(i%2?1:-1),.114*wobble(b,0,33,19))
   dummy.scale.set(s*(1-.41*stretch),s*(1+stretch),s*(1-.41*stretch));dummy.updateMatrix()
   stock.put(dummy.matrix,p)
   shadow[i](x,z,s*1.88,.84/(1+1.46*jump))
   fx.ring(b,x,.065,z,.69,1.612,.294)
   fx.burst(b,x,.211,z,{life:.25,many:17,spread:1.501,rise:.573,seed:i+2})
   fx.point(x+.29,2.716,z+.136,.84,bell(b,.04,.18,.361),1)
 }
 function bud(i,t,attr,u,offset){
   const {x,z}=centre(i,9)
   egg.root.position.set(x,0,offset==null?z:slots[i].z+offset)
   egg.root.scale.setScalar(scale[9])
   egg.update(t,attr)
   plant(egg,u)
 }
 // Used only for a still photograph. Evaluate every vertex AFTER the
 // expression and hinge animation, in the projection of the print camera.
 const vertex=new T.Vector3(),vp=new T.Matrix4(),mvp=new T.Matrix4()
 function bounds(k){
    const {cam}=world
    vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
    for(const root of [rigs[k].outer,rigs[k].base]){
      root.updateWorldMatrix(true,true)
      root.traverseVisible(o=>{
        if(!o.isMesh)return
        mvp.multiplyMatrices(vp,o.matrixWorld)
        const count=o.geometry.attributes.position.count
        for(let i=0;i<count;i++){
          o.getVertexPosition(i,vertex).applyMatrix4(mvp)
          const x=(vertex.x+1)*.5,y=(1-vertex.y)*.5
          l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b)
        }
      })
    }
    return l===Infinity?null:{l,r,t,b}
 }
 return {reset,still,pawn,bud,end,place,shell,bounds,partAt:partPicker(world,rigs),quality:bind.quality}
}
