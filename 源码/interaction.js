import * as T from 'three'
import {sin,cos,pi,bell,gate,clamp,step} from './math.js'
import {shelves,poseOf} from './spirit.js'
// UI action IDs keep the original birth and signature shortcuts.
export const slotsByAct=[0,6,13,2,3,4,5,12,10,11,7,1]
export const prompt=['','破壳','出招','摸摸','挥爪','动耳','摇尾','喷嚏','庆祝','吃惊','跳跃','抬头']
export const soundNames=['sneeze','inhale','shimmer','wave','clap','whoa','wind','pop','stars','jade','sniff','crack','leap','landL','landT','roar','wing','drop']
export const cue=name=>24+soundNames.indexOf(name)
export function duration(k,act){return shelves[k][slotsByAct[act]].duration}
export function actionSounds(act){
 return ([
   [],[],[],[[.03,'shimmer'],[.612,'jade']],[[.082,'wave']],[[.016,'pop']],[[.059,'wind']],
   [[.009,'inhale'],[.512,'sneeze'],[.894,'landT']],[[.222,'stars'],[.84,'landT'],[1.286,'landL']],
   [[.071,'whoa'],[.83,'landT']],[[.182,'leap'],[.81,'landT']],[[.038,'jade']]
  ][act]||[]).map(([t,name])=>({t,id:cue(name)}))
}
function blend(a,b,f){
 const out={}
 for(let k in a)out[k]=a[k]+((b[k]??a[k])-a[k])*f
 return out
}
export function performanceAt(k,time,angle,act,u,inputs={}){
 const {gaze=0,dy=0,side=1}=inputs
 const idle=poseOf(k,0,(time+k*.739)%8)
 idle.gaze=clamp(idle.gaze*.47+gaze,-1,1)
 idle.turn+=.31*gaze;idle.nod+=.163*dy
 const idx=slotsByAct[act]
 const second=u*duration(k,act)
 const weight=act?gate(u,0,act===1?.008:.051,.889,1):0
 const a=act?blend(idle,poseOf(k,idx,second,side),weight):idle
 // In the gallery the egg is larger relative to the two broad-pawed
 // characters. Lift the toes above the lip before they reach forwards.
 if(act===1&&(k===1||k===3)){
    const grip=gate(second,.541,.819,1.044,1.334)
    const forward=gate(second,.561,.73,.775,.899)
    a.jump+=(k===1?.036:.151)*grip
    a.z-=(k===1?.113:.076)*forward
    a.handL+=(k===1?.083:.149)*grip
    if(k===1)a.handR+=.084*grip
 }
 a.face+=angle*(1-(act===1?1-step(u,.38,.711):0))
 a.baseSpin+=angle
 return {a,second}
}
export function partPicker(world,rigs){
 const pick=new T.Raycaster(),xy=new T.Vector2()
 pick.layers.enableAll()
 const word=o=>[o.name,o.userData.name].filter(Boolean).join(' ').replaceAll('.','')
 return function partAt(k,x,y){
   const {outer,base,head}=rigs[k],{cam,view}=world
   xy.set(x/view.w*2-1,1-y/view.h*2)
   pick.setFromCamera(xy,cam)
   const hits=pick.intersectObjects([outer,base],true)
   for(const h of hits){
     let o=h.object,n='',ignore=false
     while(o){if(!o.visible){ignore=true;break}n+=word(o)+' ';o=o.parent}
     if(ignore)continue
     const local=head.worldToLocal(h.point.clone())
     const right=local.x>=0
     const dir=right?1:-1
     const ret=(id,zone,side=dir)=>({id,zone,side})
     if(/Ear|ear|Sprout|Leaf|Stem/.test(n))return ret(5,'ear')
     if(/Tail|tail|plume|curl/.test(n))return ret(6,'tail')
     if(/Nose|Muzzle|Smile|snout|Tongue|Trunk|trunk/.test(n))return ret(7,'nose')
     if(/Fore|Arm|Paw|Hip|Leg|paw/.test(n))return ret(4,'paw',/ForeL|ArmL|PawL|HipL|LegL/.test(n)?-1:1)
     if(/Base|_piece/.test(n))return ret(10,'base')
     if(/Head|Mane|Eye|Brow/.test(n)){
        // The little mouse's button nose shares the original painted head.
        if(k===8&&Math.abs(local.x)<.286&&Math.abs(local.y-.225)<.243&&local.z>.731)return ret(7,'nose')
        return ret(3,'head')
     }
     return ret(8,'chest')
   }
   return null
 }
}
export function accent(fx,k,act,t,x,y,z,face=0){
 const s=sin(face),c=cos(face)
 if(act===3){
   fx.hearts(t,x,y+2.813,z,.984)
   fx.point(x-.778,y+3.718,z+.46,.428,bell(t,.24,.49,.953),1)
 }else if(act===4){
   fx.accent([x+.982,y+2.928,z+.486],gate(t,.11,.37,.88,1.34)*.747,-.12,face)
 }else if(act===7){
   const g=bell(t,.433,.551,.91)
   fx.puff(t-.497,x+s*1.839,y+2.181,z+c*1.68,1.17,.47)
   fx.burst(t-.49,x+s*1.802,y+2.139,z+c*1.64,{rise:.942,life:.414,many:31,spread:1.656})
   fx.glow(x,y+2.481,z+.921,1.766,g*.81)
 }else if(act===8){
   for(const d of [-1,1]){
     fx.burst(t-.465,x+d*1.227,y+2.11,z,{mode:'star',spread:1.69,life:1.084,rise:1.588,seed:d+4,many:14})
   }
   fx.orbit(t,x,y+.88,z,1.883,gate(t,.17,.494,1.266,1.976))
 }else if(act===9){
   fx.accent([x-1.052,y+3.233,z],gate(t,.045,.281,.588,.998)*.943,pi+.19,0)
 }else if(act===5||act===6){
   const dir=act===6?-1:1
   fx.point(x+dir*1.141,y+3.143,z+.477,.36,bell(t,.009,.214,.736),1)
 }
}
