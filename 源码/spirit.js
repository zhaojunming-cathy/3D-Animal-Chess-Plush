// Shared performance library. t is seconds, one modelling unit is 25 mm.
// Positive X screen right, +Z toward the viewer. All controls are local,
// so the same actions can be previewed and baked without the game camera.
import {sin,cos,abs,pi,TAU,clamp,bell,gate,step,arc,wobble,curve,lerp,phase} from './math.js'
export const unit=.025,tile=4.32
export const partners=[0,8,3,2,5,4,7,6,1]
export const inward=k=>[3,4,6,8].includes(k)?1:-1
export const names=['','Elephant','Lion','Tiger','Leopard','Wolf','Dog','Cat','Mouse']
export const motif=['','Trumpet','Roar','Pounce','Stalk','Howl','Shake','Beckon','Whirl']
export const title=['','长鼻喷水','金鬃狮吼','扑向蝴蝶','追风低扑','仰头长啸','摇头甩耳','招财挥爪','双叶旋风']
const lift=[0,.648,.933,1.212,.973,.863,1.152,.953,1.321]
const energy=[0,.832,.988,1.094,.942,.883,1.18,.867,1.241]
export function catalog(k){
 const win=[2,4,6,8].includes(k)
 const list=[
 ['Idle','呼吸张望',8,{loop:true}],['Select','抬头回应',1.2],['Pet','摸头蹭手',1.6],['Wave','挥爪招呼',1.65],
 ['EarFlick','抖抖耳朵',1.1],['TailWag','回头摇尾',1.45],['Hatch','破壳探头',2.65,{events:{tap:.114,release:.446,emerge:.58,land:1.466}}],
 ...[0,-1,1].map(i=>[['HopLeft','Hop','HopRight'][i+1],['向左跳','原地跳','向右跳'][i+1],1.8,{rootDeltaX:i*unit*tile,events:{takeoff:.222,land:.807}}]),
 ['Celebrate','开心连跳',2.4,{events:{land:.835,second:1.286}}],['Startled','受惊弹起',1.9],
 ['Sneeze','鼻尖发痒',2.1,{events:{sniff:.06,sneeze:.512,land:.884}}],
 [motif[k],title[k],2.4,{events:{accent:.799}}],
 ['HighFive',k===8||k===1?'长鼻碰爪':'默契击掌',3.4,{pair:true,events:{contact:1.336,land:1.94}}],
 ['Chase','追逐蝴蝶',5.4,{pair:true,events:{sneeze:2.325,pounce:3.066}}],
 ['Capture',win?'吃子占格':'惊跳退场',3.8,{pair:true,events:{roar:.777,startled:1.041,vanish:1.79,land:2.24},...(win?{rootDeltaX:tile*unit*inward(k)}:{hideAt:1.79})}]
 ]
 return list.map(([name,zh,duration,extra])=>({name,zh,duration,loop:false,...extra}))
}
export const shelves=names.map((_,k)=>k?catalog(k):null)
const rest={x:0,z:0,y:0,baseX:0,baseZ:0,baseY:0,baseTilt:0,baseSpin:0,baseScale:1,body:1,
  jump:0,tilt:0,roll:0,turn:0,face:0,pitch:0,nod:0,breathe:0,natural:0,stretch:0,air:0,reach:0,shock:0,gaze:0,
  blink:0,winkL:0,winkR:0,trumpet:0,sniff:0,noseTurn:0,flap:0,earL:0,earR:0,tailwag:0,tailTurn:0,walk:0,
  wave:0,handL:0,handR:0,palm:0,sprig:0,curl:0,mouth:0,fold:0}
const cycle=(s,turns,delay=0)=>sin(TAU*turns*(s-delay)/8)
function breathe(k,t,a){
 const q=t%8,v=energy[k],d=k*.217
 const b=cycle(q,k===1?3:k===6?7:4,d)
 const glance=gate(q,.68,1.41,2.044,2.718)-.915*gate(q,4.32,4.91,5.571,6.668)
 const delight=gate(q,2.57,3.155,3.811,4.59)
 const twitch=bell(q,5.882,6.03,6.31)
 const blink=bell(q,.375,.463,.551)+bell(q,2.241,2.309,2.416)+bell(q,5.377,5.455,5.549)
 Object.assign(a,{stretch:.015*b*v,turn:.166*glance+.042*cycle(q,2,d),gaze:.851*glance,
   blink,tilt:.067*cycle(q,2,d)+.097*glance,nod:.029*b-.043*cycle(q,3,d),
   earL:.039*cycle(q,5,d)+.289*twitch,earR:.062*cycle(q,4,d)-.093*twitch,
   tailwag:.094*cycle(q,4,d),curl:.526*cycle(q,4,d+.091),
   mouth:.169+.158*cycle(q,5,d),fold:.126-.093*cycle(q,4,d+.139)})
 switch(k){
  case 1:a.sniff=.641*delight;a.trumpet=.514*bell(q,6.112,6.807,7.574);a.noseTurn=.184*glance;a.flap=.26*delight+.061*b;break
  case 2:a.handR=.54*delight;a.wave=.32*delight;a.tilt+=.189*delight;a.nod-=.079*delight;break
  case 3:a.wave=delight*(.46+.644*sin(12*q));a.tilt-=.144*delight;a.turn+=.14*delight;break
  case 4:a.tailwag=.146*cycle(q,3,d);a.curl=.674*cycle(q,2,d);a.turn+=.202*glance;a.nod+=.177*delight;a.stretch-=.059*delight;a.sniff=.347*delight;break
  case 5:a.flap=.257*delight*sin(13*q);a.nod-=.257*delight;a.stretch+=.047*delight;a.mouth=.65*delight;break
  case 6:a.tailwag=.241*cycle(q,11,d);a.curl=.81*cycle(q,11,d+.084);a.tilt+=.19*delight;a.mouth=.47+.385*cycle(q,9,d);a.handR=.449*delight;a.fold+=.241*delight;break
  case 7:a.tilt-=.204*delight;a.wave+=.681*delight*sin(9.35*q);a.tailTurn-=.145*glance;a.winkR=.88*twitch;break
  case 8:a.jump=.165*arc(q,3.36,3.79);a.air=1.74*a.jump;a.flap=.072*cycle(q,7,d);a.sprig=.367*cycle(q,6,d);a.sniff=.689*delight*(.72+.277*cos(23*q));break
 }
}
export function shellPose(t,dir=1){
 const crack=bell(t,.256,.436,.691),rock=gate(t,.02,.118,.319,.534)
 const jump=step(t,.414,.898),slide=step(t,.673,1.193)
 const fade=step(t,.933,1.251),gone=step(t,1.101,1.451)
 return {shake:rock*(.7*sin(t*22.79)-.31*sin(t*36.52)),
   open:jump,crack,flash:crack*.84,lift:.073*arc(t,.132,.601),
   squash:-.072*bell(t,.069,.294,.467)+.051*bell(t,.321,.493,.627),
   lo:1-gone,cap:1-fade,cx:dir*(.208*jump+1.443*slide),
   cy:jump*2.143+.319*arc(t,.631,1.161)+.187*fade,
   cz:-.882*jump-.316*slide,rz:-dir*(.222*jump+1.128*slide),ry:dir*.427*slide,
   rx:-.217*jump,vanish:gone,hide:t>1.451}
}
function hatch(k,t,a){
 const v=energy[k],nested=gate(t,.507,.811,.961,1.356)
 const peek=step(t,.514,.868),leap=arc(t,.982,1.466)
 const grow=step(t,1.012,1.354),land=bell(t,1.383,1.511,1.663)
 const again=arc(t,1.551,1.939),greet=gate(t,1.401,1.693,2.079,2.469)
 a.body=(.575*peek+.425*grow);a.baseScale=step(t,1.005,1.359);a.baseSpin=-.398*(1-a.baseScale)
 a.z=.323*nested
 a.jump=(k===8?.337:.422)*peek*(1-step(t,.964,1.283))+.891*leap*lift[k]+.179*v*again
 // Use the deepest of the three cups as the clearance envelope. Sit back
 // until the paws clear its lip, then carry the body forward into the jump.
 if(k!==2&&k!==3){
   const seated=gate(t,.485,.762,1.06,1.394)
   a.z-=.362*seated
   a.jump+=.318*seated+.062*gate(t,.414,.596,.698,.918)
 }
 a.tilt=-.163*nested+.135*leap+.136*greet+.104*wobble(t,1.447,21,8)
 a.turn=.218*nested-.179*leap;a.gaze=.553*nested
 a.stretch=-.086*nested+.081*leap-.154*land-.066*bell(t,1.84,1.969,2.103)
 a.flap=.31*nested+.349*leap+.289*wobble(t,1.455,32,7)
 a.fold=.31*nested+.53*land
 a.blink=bell(t,.721,.807,.895)+bell(t,1.422,1.506,1.612)
 a.nod=.134*land-.171*leap
 a.air=.612*leap+.32*nested;a.reach=.493*nested
 a.handR=.314*nested+.81*greet;a.handL=.314*nested
 a.palm=greet*sin(16.11*t);a.wave=(k===7||k===3?1:.331)*a.palm
 a.curl=sin(t*8.7)*gate(t,.633,.804,1.98,2.601)
 a.sniff=.513*nested;a.trumpet=k===1?.923*leap:0;a.sprig=.61*wobble(t,.714,29,4)+.836*leap
 a.mouth=.898*greet
}
function hop(k,t,a,dir){
 const advance=step(t,.212,.811),fly=arc(t,.226,.802),crouch=bell(t,0,.18,.266),hit=bell(t,.737,.824,.957)
 const rebound=arc(t,.865,1.187)
 a.x=dir*tile*advance;a.baseX=dir*tile*step(t,.264,.778);a.baseSpin=dir*.263*fly
 a.baseY=.221*fly;a.baseTilt=-.114*fly
 a.jump=lift[k]*fly+.168*lift[k]*rebound
 a.roll=-dir*(.175*fly-.066*crouch+.096*wobble(t,.802,26,8))
 a.face=dir*.46*fly;a.turn=dir*.161*gate(t,0,.198,.523,1.047)
 a.flap=.33*fly+.378*wobble(t,.788,29,6);a.walk=dir*fly*.836*sin(11*t)
 a.air=.851*fly+.22*rebound;a.stretch=.084*fly-.129*crouch-.176*hit-.056*bell(t,1.131,1.202,1.311)
 a.nod=.126*hit-.157*fly;a.blink=.841*hit;a.trumpet=.73*fly;a.sprig=.68*fly+.593*wobble(t,.804,25,7)
 a.curl=sin(t*11)*fly;a.tailwag=-.193*fly;a.wave=.411*fly
}
export function sneeze(k,t,a){
 const inhale=bell(t,.014,.407,.543),puff=bell(t,.431,.528,.727)
 const fly=arc(t,.519,.884),down=bell(t,.796,.921,1.06),w=wobble(t,.886,23,6.17)
 a.sniff=.867*inhale*(.837+.163*cos(34.1*t))+.931*puff
 a.noseTurn=.158*inhale*sin(33*t)
 a.trumpet=.953*puff;a.nod=-.342*inhale+.382*puff-.123*fly+.107*w
 a.tilt=-.151*inhale+.111*fly;a.stretch=.072*inhale-.147*puff-.137*down+.051*w
 a.flap=.225*inhale-.429*puff+.493*wobble(t,.53,31,4.91)
 a.blink=gate(t,.254,.433,.607,.81)+bell(t,1.246,1.293,1.456)
 a.jump=.547*fly*lift[k];a.air=.74*fly;a.reach=.261*puff;a.tailwag=.235*fly-.127*w
 a.mouth=.923*puff;a.curl=.917*wobble(t,.48,16,4);a.sprig=.932*wobble(t,.517,17.338,3)
 a.fold=.631*puff+.36*down
}

function flourish(k,t,a){
 const u=gate(t,.246,.677,1.252,1.968),spring=arc(t,.475,1.119),pre=bell(t,0,.333,.563),land=bell(t,1,1.139,1.239)
 const w=wobble(t,1.132,19,5)
 a.stretch=-.133*pre+.064*spring-.113*land
 a.blink=bell(t,.191,.247,.32)+.77*land;a.fold=.49*pre+.391*land
 a.tailwag=-.148*spring+.107*w;a.mouth=.83*u
 switch(k){
   case 1:{
     a.trumpet=gate(t,.319,.727,1.236,1.884);a.sniff=.947*pre
     a.noseTurn=.221*u*sin(t*5.38);a.flap=.391*u+.218*w
     a.nod=.239*pre-.266*u+.089*w;a.turn=-.251*u*cos(t*4.43)
     a.jump=.23*spring;a.air=.419*spring;a.gaze=sin(t*3.69)*u
     a.reach=.332*u;break
   }
   case 2:{
     a.nod=.318*pre-.416*u+.101*w;a.reach=.906*u;a.handR=.381*u
     a.wave=.685*u;a.flap=.483*u*sin(t*21);a.tilt=.177*u
     a.jump=.486*spring;a.air=.398*spring;break
   }
   case 3:case 4:{
     const paw=gate(t,.351,.564,.834,1.089)
     a.nod=.274*pre-.153*spring+.159*land;a.pitch=.17*pre-.156*spring+.053*w
     a.jump=lift[k]*.991*spring;a.z=.788*spring;a.x=-.318*spring
     a.stretch-=.089*pre;a.face=-.418*paw+.23*pre;a.roll=-.16*paw
     a.turn=.319*spring-.287*pre;a.tilt=-.084*paw
     a.handL=.468*paw;a.wave=k===3?1.371*paw:.1
     a.reach=.628*spring;a.air=.782*spring;a.flap=.132*w-.194*u
     a.curl=.973*pre-.683*paw;a.tailTurn=.221*u;a.gaze=-.936*u;break
   }
   case 5:{
     a.turn=-.175*u;a.stretch+=.101*u;a.nod=.164*pre-.542*u+.041*sin(22*t)*u
     a.blink+=.978*gate(t,.482,.604,1.175,1.466);a.flap=.44*u+.28*w
     a.earL=.316*wobble(t,.768,24,4);a.earR=.316*wobble(t,.817,24,4)
     a.handL=.557*u;a.handR=.233*u;a.curl=.84*u*sin(t*8.6);break
   }
   case 6:{
     const wag=gate(t,.119,.452,1.227,1.758)
     const flap=sin(t*19.84)
     a.turn=.333*sin(t*19.84)*wag;a.tilt=.195*cos(t*19.84)*wag-.186*bell(t,1.531,1.923,2.35)
     a.nod=.155*pre+.143*wag*sin(t*13.71)
     a.earL=.705*wag*sin(t*19.84-1.29);a.earR=-.72*wag*sin(t*19.84-1.46)
     a.curl=wag*sin(t*15.29);a.tailwag=.377*wag*sin(t*15.29+.718)
     a.handR=.677*u;a.handL=.138*u;a.fold=wag*abs(flap);a.mouth=u*(.75+.245*sin(t*17.23));a.jump=.176*spring;break
   }
   case 7:{
     a.nod=.174*pre;a.turn=.154*u;a.tilt=-.242*u+.063*cos(t*15)*u
     a.wave=1.339*sin((t-.182)*11.14)*gate(t,.035,.317,1.573,2.111)
     a.earR=.471*wobble(t,.281,19,2.411);a.tailTurn=.167*u;a.curl=.811*sin(t*6.5)*u
     a.blink=bell(t,.431,.596,.723);a.jump=.161*arc(t,.471,1.11);a.mouth=.478*u;break
   }
   case 8:{
     a.jump=1.309*spring+.388*arc(t,1.164,1.621);a.air=.778*spring;a.wave=.696*spring
     a.face=TAU*step(t,.471,1.106);a.roll=.198*spring+.171*w;a.sprig=.924*sin(t*23)*u
     a.nod=-.143*spring+.262*land;a.sniff=u*(.49+.417*sin(t*18.84))
     a.flap=.308*spring+.483*w;a.curl=.868*spring;break
   }
 }
}
// Inside hands move towards a common mark. Extra placements keep the dog
// and wolf paws level with the cat and leopard paws. Measured from the
// baked fingertip vertices by 工具/击掌实测.mjs.
export const contactOffset={1:[-.5591,0,-.412],2:[.0357,0,-.4052],3:[-.1999,.2027,.4052],4:[-.1342,0,-.0506],5:[.0418,.0015,.0506],6:[-.0418,0,0],7:[.0418,0,0],8:[.3481,.3622,.412]}
function highFive(k,t,a){
 const d=inward(k),ele=k===1,mouse=k===8
 const turn=gate(t,.121,.647,2.103,2.755)
 const reach=gate(t,.767,1.319,1.376,1.847)
 const prep=bell(t,.452,.851,1.049)
 const jump=arc(t,.912,1.939),land=bell(t,1.866,1.982,2.117)
 const hit=bell(t,1.23,1.356,1.497),settle=wobble(t,1.936,19,5)
 const rise=gate(t,.871,1.322,1.386,1.937)
 a.face=d*(ele?.762:.83)*turn
 a.turn=d*(.114*turn-.163*reach)
 a.tilt=d*(.132*turn-.193*reach+.116*settle)
 a.gaze=.78*d*turn
 a.nod=.126*prep-.184*jump+.178*land
 a.flap=.261*jump+.28*wobble(t,1.339,27,6.4)+.336*settle
 a.fold=.459*land+.31*hit
 a.jump=rise*(ele?.046:mouse?.785:.34)
 a.roll=d*(.109*prep-.053*reach+.114*settle)
 a.stretch=-.113*prep+.041*jump-.061*hit-.11*land
 a.air=ele?0:.115*jump
 a[d===1?'handR':'handL']=ele?.251*reach:reach
 a.palm=.411*reach
 a.baseX=a.baseZ=0
 a.x=d*(ele?.182:.512)*rise;a.z=(ele?-.272:.173)*rise
 a.trumpet=ele?.476*reach:0;a.noseTurn=ele?-.16*reach:0
 a.curl=.79*sin(t*7.76)*turn;a.blink=bell(t,.435,.549,.657)+bell(t,1.318,1.397,1.511)
 a.tailwag=.13*jump;a.mouth=.756*rise;a.sprig=.87*settle
 const [x,y,z]=contactOffset[k]||[0,0,0]
 a.x+=x*reach;a.jump+=y*reach;a.z+=z*reach
}
export function flutter(t){
 const x=curve(t,0,-5.7,.63,-2.4,1.317,1.039,1.949,1.875,2.342,1.87,2.849,-.23,3.43,-1.372,4.177,.65,4.873,3.523,5.4,5.95)
 const y=curve(t,0,4.219,.57,3.87,1.017,4.587,1.901,2.504,2.302,2.424,2.682,3.792,3.523,3.951,4.129,4.711,4.732,3.953,5.4,5.337)
 return [x,y+.123*sin(t*11.766)*(1-gate(t,1.533,1.972,2.353,2.846)),.92+.638*gate(t,.615,1.672,2.489,3.067)]
}
function chase(k,t,a){
 const d=inward(k),hunter=d>0
 const [x,y]=flutter(t),v=gate(t,0,.343,4.492,5.362)
 const turn=clamp((x+tile*.5*d)*.266,-1,1)*v
 const witness=bell(t,2.275,2.523,2.92)
 const float=arc(t,3.066,3.773),lunge=gate(t,2.929,3.378,3.507,3.967)
 const anticipate=bell(t,2.537,2.929,3.13),land=bell(t,3.658,3.825,4.019)
 if(!hunter&&t>=1.813&&t<3.901)sneeze(k,t-1.813,a)
 a.gaze=turn;a.face+=.198*turn;a.turn+=turn*.466
 a.tilt+=.103*turn;a.nod-=clamp((y-2.577)*.154,-.273,.39)*v
 a.curl+=.631*sin(t*5.379)*v
 if(hunter){
   a.x=.686*lunge;a.z=.52*lunge;a.jump=1.163*lift[k]*float+.37*witness
   a.roll=-.281*lunge-.097*witness;a.flap=.329*float+.156*witness+.428*wobble(t,3.752,22,6)
   a.handR=.912*lunge;a.handL=.219*lunge;a.reach=.498*lunge
   a.stretch=.07*float-.17*anticipate-.117*land;a.nod+=.226*anticipate+.184*land
   a.air=.643*float;a.blink=.91*witness+.748*land;a.sprig=.66*float
 }else{
   a.flap+=.244*lunge;a.handL+=.413*lunge;a.trumpet+=.438*lunge
 }
}
function capture(k,t,a){
 const d=inward(k),win=[2,4,6,8].includes(k),v=gate(t,.1,.514,1.341,2.426)
 const hold=bell(t,.173,.52,.708),strike=gate(t,.46,.815,.95,1.362)
 const scare=gate(t,.906,1.083,1.356,1.711),land=bell(t,2.129,2.289,2.472)
 const spring=arc(t,1.568,2.238),drive=step(t,1.593,2.244)
 a.face=.691*d*v;a.gaze=d*v;a.turn=d*.194*v
 if(win){
   a.x=d*(.552*strike+drive*tile);a.baseX=d*tile*step(t,1.68,2.207)
   a.baseY=.189*spring;a.baseTilt=-.076*spring;a.baseSpin=d*.658*spring
   a.air=.627*strike+.606*spring;a.jump=lift[k]*(.694*strike+.78*spring)
   a.reach=.694*strike;a.wave=.571*strike;a.nod=.216*hold-.204*strike+.149*land
   a.stretch=-.174*hold+.039*spring-.156*land;a.roll=d*(.124*hold-.166*strike)
   a.flap=.281*strike+.281*wobble(t,2.241,24,4.29);a.curl=.918*sin(13*t)*strike
   a.tailwag=.227*spring;a.sprig=.934*strike*sin(t*16.1);a.mouth=.924*strike
   a.handR=.89*gate(t,2.411,2.761,3.163,3.619);a.palm=.991*a.handR*sin(t*14.831)
   a.tilt=.219*bell(t,2.452,2.959,3.63);a.blink=bell(t,2.633,2.834,3.035)
 }else{
   const gone=step(t,1.366,1.782)
   a.x=-d*(1.058*gone+.213*scare);a.baseX=0
   a.jump=1.166*scare+2.143*gone;a.air=.932*scare;a.shock=scare
   a.trumpet=scare;a.flap=.53*scare;a.nod=-.131*scare
   a.body=1-gone;a.baseScale=1-step(t,1.247,1.734)
   a.roll=-d*(.191*scare+.62*gone);a.tilt=-.16*scare;a.face+=d*3.08*gone
   a.stretch=.07*scare-.149*bell(t,.797,.958,1.091)
   a.tailwag=.313*scare;a.tailTurn=.506*scare
 }
}

export function poseOf(k,slot,t,dir=1){
 const a={...rest},e=energy[k],clip=shelves[k][slot]
 t=clamp(t,0,clip.duration)
 const stepper=(i,j,m,n)=>gate(t,i,j,m,n)
 const bounce=(i,j,m)=>bell(t,i,j,m)
 const ring=(at,f=19,d=6.714)=>wobble(t,at,f,d)
 switch(slot){
   case 0:breathe(k,t,a);return a
   case 1:{
     const u=stepper(.001,.229,.571,1.037)
     a.jump=.236*e*arc(t,.076,.425);a.stretch=.052*u-.091*bounce(.301,.432,.554)
     a.nod=-.168*u;a.turn=.166*dir*u;a.tilt=.123*dir*u;a.air=.259*u;a.handR=.336*u;a.gaze=.48*dir*u
     a.flap=.267*u+.36*ring(.336);a.trumpet=.573*u;a.blink=bounce(.166,.232,.323)
     a.sprig=ring(.1,18,4);break
   }
   case 2:{
     const u=stepper(.003,.327,1.128,1.522),rub=sin(t*8.001+.245)
     a.turn=dir*.233*u*rub;a.tilt=-dir*(.21+.139*rub)*u;a.roll=-dir*.077*u
     a.nod=(-.169+.093*cos(t*8.001))*u;a.stretch=-.062*u+.023*u*sin(t*10.29)
     a.blink=stepper(.114,.265,1.057,1.32);a.winkL=.891*bounce(1.229,1.362,1.542)
     a.earL=.29*ring(.136,22,3.6);a.earR=.35*ring(.251,23,3.43)
     a.fold=.621*u;a.curl=.846*u*sin(t*(k===6?18.1:9));a.tailwag=(k===6?.364:.142)*u*sin(t*(k===6?17.62:7.142))
     a.sniff=.403*u;a.noseTurn=.281*rub*u;a.sprig=.71*u*sin(t*8.53);a.mouth=.694*u
     a.handR=.39*u;a.wave=.293*u*rub;break
   }
   case 3:{
     const u=stepper(0,.301,1.226,1.548),r=sin(t*15.253),high=k===7||k===3
     a[dir<0?'handL':'handR']=(high&&dir>0?.226:.926)*u
     a.wave=high?u*(.309+.881*r):.171*r*u
     a.palm=.916*u*r;a.roll=.075*dir*u;a.tilt=.219*dir*u-.041*r*u;a.turn=.14*dir*u
     a.flap=.132*u*sin(t*12.1);a.air=.08*u;a.mouth=.731*u;a.curl=.698*r*u
     a.winkR=.994*bounce(.421,.586,.745);a.trumpet=.719*u;a.noseTurn=.248*r*u
     a.sprig=.58*r*u;a.sniff=.232*u;break
   }
   case 4:{
     const ping=ring(.018,24.82,4.222),echo=ring(.143,22.22,5.73)
     a.earL=(dir>0?.618*echo:.801*ping);a.earR=(dir>0?.801*ping:.618*echo)
     a.tilt=-dir*.217*bounce(0,.174,.833);a.fold=abs(ping)*.788
     a[dir>0?'winkR':'winkL']=stepper(.084,.126,.266,.367)
     a.sprig=.72*echo;a.curl=-.37*ping;a.gaze=.211*dir*ping;break
   }
   case 5:{
     const tail=[0,1,1,-1,1,-1,-1,-1,-1][k],w=stepper(0,.212,.864,1.363)
     const rate=k===6?18.4:10.69
     a.face=.385*tail*w;a.turn=.53*tail*w;a.tilt=-.211*tail*w
     a.tailwag=(k===6?.414:k===1?.536:.218)*sin(t*rate)*w
     a.curl=sin(t*rate-1.056)*w;a.tailTurn=.326*w*cos(t*rate)
     a.gaze=tail*w;a.earR=.313*ring(.247,16,5.67);a.handL=.171*w;break
   }
   case 6:hatch(k,t,a);break
   case 7:case 8:case 9:hop(k,t,a,slot===7?0:slot===8?-1:1);break
   case 10:{
     const up=arc(t,.269,.835),again=arc(t,.919,1.286),u=up+.707*again
     const down=bounce(.758,.86,.981)+.78*bounce(1.214,1.332,1.446)
     a.jump=lift[k]*u;a.roll=.161*up-.17*again+.061*ring(1.326)
     a.tilt=.229*dir*bounce(1.343,1.749,2.296)
     a.stretch=-.142*bounce(0,.169,.286)+.067*u-.15*down
     a.air=.714*u;a.wave=.702*u;a.reach=.368*u;a.nod=-.18*u+.161*down
     a.flap=.278*u+.282*(ring(.813)+ring(1.269));a.fold=.66*down
     a.blink=down;a.trumpet=up+.386*again;a.mouth=u;a.sprig=.94*ring(1.303)+.72*u
     a.curl=.82*sin(11*t)*stepper(0,.37,1.813,2.343)
     a.handR=.836*stepper(1.395,1.624,1.967,2.331);a.palm=a.handR*sin(t*15.403);break
   }
   case 11:{
     const up=arc(t,.169,.823),w=stepper(.08,.24,.631,1.107),down=bounce(.733,.86,.979)
     a.jump=1.113*lift[k]*up;a.flap=.43*up+.514*ring(.27,31,5.321)+.216*ring(.831)
     a.air=.99*w;a.shock=w;a.nod=-.203*up+.167*down;a.stretch=.089*up-.171*down
     a.turn=-.189*dir*w;a.roll=-.151*dir*up+.089*ring(.837)
     a.tailwag=.253*up;a.trumpet=w;a.blink=down;a.curl=.939*up;a.sprig=up+.671*ring(.809);break
   }
   case 12:sneeze(k,t,a);break
   case 13:flourish(k,t,a);break
   case 14:highFive(k,t,a);break
   case 15:chase(k,t,a);break
   case 16:capture(k,t,a);if(clip.hideAt&&t>=clip.hideAt)return a;break
 }
 // Ease secondary motion back to its bind state, retaining root travel.
 const end=step(t,clip.duration-.156,clip.duration)
 if(end>0){
    for(const key in a){
      const target=(key==='x'||key==='baseX')?(clip.rootDeltaX||0)/unit:
         key==='face'&&k===8&&slot===13?TAU:rest[key]
      a[key]=lerp(a[key],target??0,end)
    }
 }
 return a
}
