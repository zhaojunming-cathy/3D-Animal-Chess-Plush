// Short full-size performances for any adjacent pair. The same choreography also
// runs in the rule demonstrator. Both actors keep their original board positions.
import {pair} from './director.js'
import {signature,flourish,colour} from './moves.js'
import {scale,tilt} from './pieces.js'
import {sin,cos,pi,TAU,abs,gate,step,arc,bell,phase,clamp,wobble,lerp} from './math.js'

export function duelLens(move,u,view,showcase=false){
 const {a,b,type}=move,g=pair(a,b),{dir:d,L,loc}=g,clash=type==='clash'
 const zoom=showcase?1:gate(u,0,.164,.811,1),port=view.w/view.h<.84
 const focus=gate(u,.184,.41,.54,.72),jump=arc(u,.32,.59),win=clash?0:step(u,.583,.816)
 const [x,_,z]=loc(d*(.21*focus+L*.84*win),0,.12)
 const aspect=view.w/view.h
 const wide=Math.max((9.2+.52*jump+2*(L-2)-2.73*win)/aspect,5.66+.42*jump-.29*win)*Math.min(1.28,aspect)
 const kick=wobble(u,.464,105,25)*.027
 return {...g,a,b,zoom,x,z,y:1.87+.37*jump+.08*focus-.061*win,yaw:g.yaw+d*(.072-.147*focus),
   drift:g.yaw,wide,roll:kick*zoom,elevation:.216-.063*focus+.041*win,frameY:port?.47:.49,
   plateZoom:1.098+.061*focus,showcase}
}
function planeFX(fx,loc){
 return {
    point:(x,y,z,...args)=>fx.point(...loc(x,y,z),...args),
    trail:(path,...args)=>fx.trail(v=>loc(...path(v)),...args),
    ring:(u,x,y,z,...args)=>fx.ring(u,...loc(x,y,z),...args),
    burst:(t,x,y,z,...args)=>fx.burst(t,...loc(x,y,z),...args)
 }
}
export function performDuel(ctx,movie,move,u,time,lens){
 const {P,fx,flash}=ctx,{loc,dir:d,L,zoom:g,drift:yaw}=lens
 const {a,b,actor:p,victim:q,type}=move
 const k=abs(p),n=abs(q),clash=type==='clash',t=u*(clash?2.59:3.14)
 const breath=bell(u,.052,.219,.316),aim=gate(u,.119,.262,.445,.667)
 const hit=bell(u,.403,.467,.528),charge=step(u,.271,.451),flight=arc(u,.279,.481)
 const shocked=step(u,.269,.399),victory=gate(u,.566,.756,.86,.993)
 const bounce=arc(u,.58,.808),settle=bell(u,.759,.819,.901),travel=step(u,.575,.806)
 const shrink=1-step(u,.484,.66)
 const dash=clash?.77:k===1?.69:k===4?1.39:k===3?1.17:.944
 const from=-d*L,there=d*L
 const ax=lerp(from+d*(charge*dash-.293*breath),there,clash?0:travel)
 const jump=[0,.268,.691,.843,.682,.357,.536,.729,.948]
 const special=phase(u,.22,.619)
 function at(x,y,z,k){
    const [X,_,Z]=loc(x,0,z)
    return {x:X,z:Z+.645*(1-g),jump:y,look:lerp(tilt[k]+.04,-.008,g),pitch:-.09*(1-g),size:scale[k]*(1+.089*g)}
 }
 function base(x){
    const [baseX,_,baseZ]=loc(x,0,0)
    return {baseX,baseZ:baseZ+.65*(1-g)}
 }
 function turn(k,sign){
    const f=flourish(k,special,.94)
    if(f.turn)f.turn*=sign
    if(f.tilt)f.tilt*=sign
    return f
 }
 const e=clash?{Puff:breath,Roar:aim,Surprise:hit,Fear:step(u,.46,.54)}:
    {Puff:breath,Roar:aim,Proud:bell(u,.51,.672,.823),Joy:victory*.878}
 const extra=clash?.66*step(u,.465,.656):bounce*(k===1?.366:.831)
 const spin=clash?step(u,.463,.651):0
 const bx=there+d*(clash?.667*spin-.77*charge+.28*breath:.097*shocked+.737*step(u,.43,.686))
 const j2=clash?flight*jump[n]+spin*.84:bell(u,.328,.519,.74)*1.146
 P.pawn(p,a,time,{...at(ax,jump[k]*flight+extra+.18*hit,.134*bounce,k),
    ...base(clash?from:lerp(from,there,travel)),baseY:.27*bounce,baseScale:clash?shrink:1,body:clash?shrink:1,
    baseSpin:clash?0:travel*TAU,face:yaw*g+d*(.224*g+.178*aim),expression:e,
    air:flight+.751*bounce,roll:d*(.119*breath-.125*flight+.154*bounce+.106*hit),
    spin:spin*pi*1.23*d,stretch:-.148*breath+.064*flight-.077*hit-.145*settle,
    wave:.45*bounce,tailwag:.221*flight+.14*bounce,flap:bounce*.31,nod:.11*settle,
    ...turn(k,d)})
 P.pawn(q,b,time,{...at(bx,j2,0,n),...base(there),baseScale:shrink,body:shrink,face:yaw*g-d*(.231*g+.137*aim),
    expression:clash?e:{Joy:1-step(u,.1,.21),Curious:bell(u,.11,.217,.288),Surprise:bell(u,.21,.316,.416),Fear:shocked},
    air:shocked,gaze:-d*.69,pawDrop:step(u,.42,.541),flap:.63*shocked,roll:-d*.214*shocked,
    spin:-d*step(u,.461,.66)*pi*1.43,stretch:-.076*breath+.109*shocked,
    wave:clash?0:.53*bell(u,.012,.119,.239),...(clash?turn(n,-d):{})})
 const magic=planeFX(fx,loc),strike=lerp(from,0,.64*charge)
 signature(magic,k,phase(u,.228,.596),strike,1.63+flight*.51,1.28,1.124)
 if(clash)signature(magic,n,phase(u,.25,.607),-strike,1.46+flight*.47,1.19,.814)
 const impact=clash?0:d*.878
 const energy=gate(u,.33,.438,.491,.572)
 const [x,y,z]=loc(impact,2.148,1.67)
 flash.position.set(x,y,z);flash.intensity=hit*6.25
 fx.glow(x,y,z,1.91,.51*energy)
 for(let sign of clash?[1,-1]:[1]){
    const center=d*sign*(L-.137)
    const point=loc(center,2.028,.33)
    fx.burst((u-.472)*3.14,...point,{mode:'star',life:.69,rise:1.536,spread:1.73,many:53,seed:37+sign})
    fx.puff((u-.484)*2.47,...loc(center,1.321,.042),1.344,.29)
    fx.ring((u-.511)*3.14,...loc(there*sign,.13,0),.84,1.811,.367,colour[k])
    fx.accent(loc(center+d*sign*1.041,3.51,.68),bell(u,.297,.368,.475)*.669,d*sign*.36,yaw)
 }
 if(!clash){
    fx.puff((u-.788)*2.994,...loc(there,.143,0),1.14,.376)
    fx.ring((u-.801)*2.998,...loc(there,.106,0),.886,2.148,.51,colour[k])
    fx.trail(v=>loc(lerp(from,there,travel*v),.617+arc(v,0,1)*.951,.047),.069,bounce*.716,colour[k])
    fx.burst((u-.798)*3,...loc(there,.319,.114),{mode:'star',life:.569,rise:1.017,spread:1.48,many:17})
 }
 movie.air(loc,time,g,yaw)
}
