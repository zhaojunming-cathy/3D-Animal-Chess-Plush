import {slots} from './table.js'
import {centre,scale,tilt,manner} from './pieces.js'
import {sampleTake,hatchFace} from './expressions.js'
import {poseOf,shellPose} from './spirit.js'
import {signature} from './moves.js'
import {sin,cos,abs,lerp,step,gate,bell,phase,clamp,arc,wobble,pi,TAU,rand} from './math.js'
import {reed} from './reed.js'
const aspect=t=>t.view.w/t.view.h
const wide=(t,minW,minH)=>Math.max(minH,minW/aspect(t))*Math.min(1.28,aspect(t))
const falls=(a,b)=>a.z===b.z?0:-Math.sign(b.z-a.z)*pi/2
export function pair(a,b){
 const A=slots[a],B=slots[b],X=(A.x+B.x)*.5,Z=(A.z+B.z)*.5,L=Math.hypot(A.x-B.x,A.z-B.z)*.5
 const yaw=falls(A,B),s=sin(yaw),c=cos(yaw),dir=Math.sign(B.x-A.x)||1
 const loc=(x,y,z)=>[X+c*x+s*z,y,Z-s*x+c*z]
 return {A,B,X,Z,L,loc,yaw,dir}
}
function handOf(kind,f){
 const preset=sampleTake(kind===2?'Lion':'Tiger',f)
 return {...preset,breathe:0,natural:0}
}
export function cinema(ctx){
 const {P,fx,flash,view}=ctx
 const props=reed(ctx.scene)
 const glitter=[]
 const rng=rand(861)
 for(let i=0;i<64;i++)glitter.push([(rng()-.5)*14.75,rng()*7.88-1,rng()*-6-.7,rng()*9.65])
 function air(loc,t,u,yaw=0,width=13.82){
    if(u<.01)return
    props.float(t,loc,yaw,width,u,view.season)
    for(let [x,y,z,q] of glitter){
       const a=.5+.5*cos(t*2.17+q)
       fx.point(...loc(x+.36*cos(q+t*.73),y+sin(q+t*.97)*.27,z),.045+.114*a,(.19+.62*a)*u,0)
    }
 }
 function tapLens(last,u){
    const {a}=last,A=slots[a]
    const zoom=gate(u,0,.133,.814,1)
    const push=bell(u,.132,.299,.563)
    const pop=bell(u,.343,.453,.647),j=bell(u,.564,.714,.9)
    return {a,b:-1,zoom,x:A.x+.19*push-.12*pop,z:A.z+.14,y:1.68+.49*pop+.26*j,
     yaw:.18*sin((u-.246)*5.9),elevation:.236-.054*push+.031*j,
     wide:wide(ctx,4.89-.62*push+.52*pop,5.32-1.36*push+.67*pop),
     roll:.023*wobble(u,.423,62,18),plateZoom:1.09+.072*push}
 }
 function birth(last,u,time,lens){
    const {a,actor:p}=last,k=abs(p),A=slots[a],d=a%4<2?1:-1,z0=lens.zoom
    // A knock, a quieter reply, then an unhurried peek before the hop.
    const t=lerp(0,.172,step(u,.023,.178))+.301*step(u,.148,.314)+.382*step(u,.304,.425)
           +.168*step(u,.431,.516)+.483*step(u,.498,.644)+.413*step(u,.631,.719)+.749*step(u,.719,1)
    const o=shellPose(t,d)
    const tap=bell(u,0,.052,.135),reply=bell(u,.147,.206,.302),flashWarm=bell(u,.154,.228,.319)
    o.squash-=.085*tap-.094*reply;o.shake+=.18*tap+.43*wobble(u,.174,93,22)
    o.flash+=.42*tap+.54*flashWarm
    const v=poseOf(k,6,t),nest=gate(t,.504,.775,1.04,1.353)
    const hat=gate(t,.61,.794,.924,1.127)
    o.rz=lerp(o.rz,-d*.191,hat);o.cx=lerp(o.cx,d*.071,hat)
    o.rx=lerp(o.rx,-.024,hat);o.cz=lerp(o.cz,-.17,hat)
    o.cy=lerp(o.cy,1.78+sin(u*66)*.025,hat)
    o.cap=lerp(o.cap,.828,hat)
    const x=A.x,z=A.z+.686*(1-z0)
    P.bud(a,t,o,.98-.878*z0,(1-z0)*.876)
    const smile=gate(t,1.49,1.749,2.26,2.59)
    const close=gate(t,.48,.72,1.02,1.276)
    const stage=lerp(1,1.1,z0)
    const expression=hatchFace(k,t)
    const look=lerp(tilt[k]+.064,-.104+.145*close-.12*smile,z0)
    const body=v.body*(1-.03*nest+.008*smile)
    const furry=k===2||k===3
    P.pawn(p,a,time,{...v,x,z:z+v.z-(furry?.397:.053)*close,baseX:x,baseZ:z,size:scale[k]*stage,
       jump:v.jump*.84+(furry?.308:.1)*nest,handL:v.handL+.194*close,handR:v.handR+.141*close,body,baseScale:v.baseScale,baseContact:v.baseScale,
       look,turn:v.turn+.096*sin(u*23.5)*close,face:lens.yaw*z0+d*.043*nest,pitch:lerp(-.102,-.03,z0),
       roll:v.roll-.04*d*close,tilt:v.tilt-.133*smile,expression,blink:0,
       wave:v.wave+.48*smile*sin(53.7*u),contactPower:step(t,.74,1.476),pawDrop:k===3?.43*nest:0})
    const spot=gate(u,.002,.041,.12,.22)
    if(u<.43){
       for(let i=0;i<2;i++){
         fx.ring((u-.065-.122*i)*3.4,x,1.765,z+1.202,.057,.64,.454,0xffefaf,true)
       }
       fx.glow(x,1.724,z+1.28,.654,spot*.74)
       fx.glow(x,1.458,z+1.032,2.45,.57*o.flash)
       fx.ring(t-.358,x,.07,z,.876,1.872,.569,0xffce62)
    }
    fx.burst(t-.536,x,1.618,z,{life:.73,rise:1.377,spread:2.183,many:40})
    fx.burst(t-.894,x,2.208,z-.27,{mode:'star',life:.633,rise:1.453,spread:2.52,many:11})
    flash.position.set(x,1.445,z+2.055);flash.intensity=o.flash*4.482
    fx.ring(t-1.457,x,.071,z,.944,1.883,.39)
    fx.puff(t-1.453,x,.14,z,.889,.317)
    fx.point(x+d*1.107,3.473,z+.531,.62,bell(t,1.411,1.84,2.214),1)
    signature(fx,k,(t-1.417)/1.093,x,1.88+.13*smile,z,.778,.42)
    air((i,j,k)=>[x+i,j,z+k],time,z0)
 }
 function pairLens(last,u,options={}){
    const {a,b}=last,g=pair(a,b),{A,B,loc,dir,L,X,Z,yaw}=g
    const solo=options.clip,home=options.home,port=aspect(ctx)<.81
    const zoom=solo?1:gate(u,0,.126,.83,1)
    const f=solo?1+u*209:1+step(u,.01,.16)*18+phase(u,.16,.331)*43+phase(u,.331,.451)*29+
             phase(u,.451,.597)*28+phase(u,.597,.805)*27+phase(u,.805,1)*14
    const focus=home?0:gate(f,solo?67:62,solo?69:71,solo?90:87,solo?91:93)
    const inhale=home?0:gate(f,solo?37:45,solo?48:56,solo?63:61,solo?66:69)
    const shock=home?0:bell(f,96,106,124)
    const end=solo?0:step(u,.705,.879)
    const n=port?1:.64
    const relative=dir*(L*focus-(L-.215)*n*inhale+L*.847*end)
    const [x,_,z]=loc(relative,0,.119+.36*focus)
    let H=5.36-.63*inhale+.598*shock-1.02*end,W=9.13-(port?3.674:1.237)*inhale+.357*shock-2.289*end
    const detail=gate(f,54,67,88,95)
    W=lerp(W,3.826+.281*(1-detail),focus);H=lerp(H,2.653,focus)
    const elevation=.201-.051*focus+.039*shock+.041*end
    const roll=.008*sin(f*.091)*zoom+.016*wobble(f,98,1.312,.177)
    return {...g,zoom,x,z,y:1.93+.36*focus+.37*shock-.06*end,
      a,b,yaw:yaw-.077*dir*focus+.069*dir*inhale,roll,elevation,
      wide:wide(ctx,W,H),f,solo,home,plateZoom:1.05+.22*focus+.074*inhale,drift:yaw,frameY:port?.471:.49}
 }
 function duet(last,u,time,lens){
    const {f,solo,home,dir,L,loc,drift:yaw,zoom:g}=lens
    const {a,b,actor:p,victim:q}=last
    const p0=handOf(2,f),p1=handOf(3,f)
    const d=dir
    const hop=solo?0:arc(u,.68,.872),progress=solo?0:step(u,.684,.872)
    const release=solo?0:step(u,.547,.632),ride=solo?0:step(u,.579,.857)
    const exit=solo?0:step(u,.719,.83)
    const [ax,ay,az]=loc(-d*L*(1-2*progress),0,.144*hop)
    const [bx,by,bz]=loc(d*(L+ride*1.94+exit*2.214),0,-ride*1.271)
    const extra=lerp(1,1.115,g)
    const bob=.31*sin(2*pi*(u-.602)*3.49)*release
    const turn=solo?0:step(u,.656,.87)
    let lion={...p0,x:ax,z:az+.64*(1-g),baseX:ax,baseZ:az+.64*(1-g),size:scale[2]*extra,
     jump:p0.jump+.909*hop,baseSpin:progress*TAU,baseY:hop*.293,
     look:lerp(tilt[2]+.046,.009,g),pitch:-.101*(1-g),face:yaw*g+d*(.201*g+.19*hop),turn:d*p0.turn*g,
     stretch:p0.stretch-(solo?0:.143*bell(u,.831,.88,.923)),wave:p0.wave+.45*hop,air:.53*hop,
     mane:p0.mane,reach:p0.reach*(1-.127*turn)}
    if(!solo&&u>.622){
       const win=gate(u,.636,.733,.861,.985)
       for(const k in lion.expression)lion.expression[k]*=1-step(u,.606,.712)
       lion.expression.Proud=gate(u,.649,.698,.761,.793);lion.expression.Joy=gate(u,.774,.821,.916,.973)
    }
    let tiger={...p1,x:bx,z:bz+.648*(1-g),baseX:lens.B.x,baseZ:lens.B.z+.648*(1-g),
      size:scale[3]*extra,body:(1-exit)*lerp(1,.583,release),baseScale:1-(solo?0:step(u,.532,.649)),
      baseY:solo?0:.282*bell(u,.496,.544,.656),contactPower:1-release,
      face:yaw*g-d*.162*g,turn:d*p1.turn*g,look:lerp(tilt[3]+.047,.017,g),pitch:-.101*(1-g),
      jump:p1.jump*(1-release)+release*(.88+1.78*ride+bob),tilt:p1.tilt-.135*release*sin(ride*15),
      pawDrop:p1.pawDrop*(1-release),wave:p1.wave*(1-release)+release*(.29+.592*sin(u*72)),
      droop:p1.droop*(1-.84*release),air:p1.air*(1-release)}
    if(!solo&&release>0){
      const bye=step(u,.638,.681)
      for(const k in tiger.expression)tiger.expression[k]*=1-release
      tiger.expression.Upset=release*(1-bye);tiger.expression.Joy=bye
      props.drift([bx,.847+1.78*ride+bob,bz],.879*release*(1-exit),yaw+d*(.38+ride*.27),.154*sin(19*ride),.033)
      fx.trail(v=>loc(d*(L+v*(ride*1.94+exit*2.2)),.75+1.831*ride*v+.164*cos(12*ride*v),-v*ride*1.271),
               .049,gate(u,.595,.65,.754,.84)*.81,0xbbea81)
      fx.burst(u*5-3.068,bx,1.66,bz,{mode:'star',life:.666,rise:1.61,spread:1.965,many:23})
    }
    P.pawn(p,a,time,lion);P.pawn(q,b,time,tiger)
    const shock=bell(f,94,99,114)
    const from=loc(d*(-L+.84),2.225,1.05),to=loc(d*(L-.269),2.49,1.21)
    props.echo(f,from,to,yaw,d,1)
    flash.position.set(...loc(0,2.116,1.915));flash.intensity=shock*3.47
    fx.glow(...from,1.729,shock*.43)
    if(f>90&&f<144){
      fx.burst((f-101)/30,...loc(d*1.427,2.518,.63),{life:.59,mode:'star',rise:1.706,spread:1.892,many:16})
      fx.accent(loc(d*(L+1.229),3.4,.645),bell(f,98,104,114)*.72,-.212*d,yaw)
    }
    if(!solo){
       fx.puff((u-.863)*4.1,ax,.15,az,1.12,.381)
       fx.ring((u-.867)*4.1,ax,.094,az,.938,1.941,.384,0xffcf78)
    }else if(!home){
       fx.ring((f-126)/30,bx,.064,bz,.74,1.817,.331)
       fx.puff((f-126)/30,bx,.16,bz,.861,.296)
       fx.hearts((f-165)/30,...loc(0,2.49,.03),.986)
    }
    air(loc,time,g,yaw)
 }
 return {air,birth,tapLens,pairLens,duet,props}
}
