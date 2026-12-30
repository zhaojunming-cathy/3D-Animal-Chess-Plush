import {poseOf,shellPose} from './spirit.js'
import {performanceAt,accent} from './interaction.js'
import {hints} from './signs.js'
import {garden} from './landscape.js'
import {mobileLight} from './lacquer.js'
import {table,slots,ELEV} from './table.js'
import {signature,flourish} from './moves.js'
import {pieces,centre,tilt,scale,manner} from './pieces.js'
import {sparkles} from './spark.js'
import {sin,cos,pi,TAU,abs,gate,step,arc,bell,phase,clamp,wobble,curve,lerp} from './math.js'
import {duelLens,performDuel} from './spar.js'
import {cinema} from './director.js'
import {petFace,hatchFace,skillEmotion} from './expressions.js'
import {COVER} from './rules.mjs'

function dissolve(fx,t,x,y,z,r=1){
 fx.burst(t,x,y,z,{life:.63,rise:.926*r,spread:1.957*r,mode:'star',many:108})
 fx.burst(t+.022,x,y-.18,z+.24,{life:.51,rise:.46*r,spread:1.75*r,many:54,seed:29})
 fx.puff(t,x,y-.26,z,1.25*r,.41)
 fx.glow(x,y,z+.63,3.87*r,bell(t,-.13,.047,.301)*.92)
 fx.orbit(t+.43,x,y-.38,z,r*1.42,gate(t,-.19,-.04,.09,.34))
}
function land(fx,t,x,z,r=1){
 fx.puff(t,x,r*.26,z,.95*r,.28)
 fx.ring(t,x,.06,z,.99*r,1.97*r,.391)
 fx.burst(t,x,.196,z,{rise:.79*r,spread:1.71*r,life:.38,seed:71,many:44})
}
function hatch({P,fx,flash},u,{a,actor:p}){
 const k=abs(p),{x,z}=centre(a,k),t=2.65*u,d=a%4<2?1:-1
 const o=shellPose(t,d),v=poseOf(k,6,t)
 // The front cup remains while paws and eyes clear the rim. The upper
 // shell exits as one object and never produces sharp fragments.
 const lift=gate(t,.503,.876,1.06,1.471)
 P.bud(a,t,o,.98-.12*step(t,.24,.874),lerp(.876,.727,step(t,.291,.819)))
 P.pawn(p,a,t,{...v,x,z:z+v.z,baseX:x,baseZ:z,face:d*.134*lift,
   jump:v.jump*.813,body:v.body,baseScale:v.baseScale,
   expression:{Curious:lift,Drowsy:k===3?bell(t,1.26,1.475,1.87):0,Joy:gate(t,1.49,1.75,2.19,2.54)},
   look:tilt[k]+.046+.098*lift,pitch:-.11,roll:v.roll-.079*d*lift,
   baseContact:v.baseScale,contactPower:step(t,.74,1.516)})
 if(t<1.16){
   fx.ring(t-.386,x,.079,z,.734,1.748,.58,0xfecc7c)
   fx.glow(x,1.577,z+.737,2.712,.567*o.flash)
   fx.burst(t-.546,x,1.59,z,{life:.497,rise:.958,spread:1.716,many:23})
 }
 fx.point(x+d*.973,3.339,z+.231,.516,bell(t,1.356,1.811,2.121),1)
 flash.position.set(x,2.712,z+1.42);flash.intensity=o.flash*3.7
 signature(fx,k,(t-1.051)/1.01,x,1.634+v.jump*.57,z,.681,.621)
 land(fx,t-1.464,x,z,.812)
}
function stepPiece({P,fx},u,{a,b,actor:p}){
 const A=centre(a,p),B=centre(b,p),q=step(u,.08,.809),j=arc(u,.087,.793)
 const x=lerp(A.x,B.x,q),z=lerp(A.z,B.z,q),d=Math.sign(B.x-A.x)
 const lean=bell(u,0,.09,.24),land=bell(u,.708,.825,.976)
 const k=abs(p),bounds=[0,.428,.692,1.006,.517,.785,.927,.89,1.091]
 const bounce=arc(u,.786,.969)*[0,.02,.09,.151,.063,.098,.179,.147,.244][k]
 P.pawn(p,a,u*.53,{x,z,jump:j*bounds[k]+bounce,baseY:.176*j,
   baseTilt:-.115*j,baseSpin:pi*q,air:.756*j,face:d*.313*j,roll:-.114*j*d,
   flare:j,stretch:.059*j-.116*lean-.174*land,turn:d*.127*j,flap:.283*j,wave:.389*j,tailwag:.246*j,
   sniff:.413*j,nod:.128*land-.087*j,walk:sin(4*pi*u)*j,...flourish(k,u,.414)})
 fx.puff((u-.738)*.38,B.x,.16,B.z,.763,.169)
 fx.ring((u-.728)*.38,B.x,.087,B.z,.839,1.655,.16)
 fx.trail(v=>[lerp(A.x,x,v),.359+.444*sin(pi*v),lerp(A.z,z,v)],.061,.71*j,0xffe885,false)
}
function contest({P,fx,flash},u,{a,b,actor:p,victim:q,type}){
 const k=abs(p),clash=type==='clash',t=u*(clash?1.09:1.44)
 const A=centre(a,p),B=centre(b,q),C=centre(b,p),dx=B.x-A.x,dz=B.z-A.z
 const side=Math.sign(dx),dir=side||1,anticipate=bell(u,.005,.151,.262)
 const shout=gate(u,.164,.292,.427,.534),leap=arc(u,.201,.469),rush=step(u,.179,.434)
 const lunge=clash?.367:k===3?.506:k===1?.286:.384
 const strike=lunge*rush,follow=step(u,.45,.827),fly=arc(u,.447,.829),settle=bell(u,.782,.842,.951)
 const f=lerp(strike,1,follow),fx0=A.x+dx*f,fz0=lerp(A.z,C.z,f)
 const hit=bell(u,.285,.432,.568),appear=clash?1-step(u,.425,.562):1
 const base=clash?1-step(u,.331,.562):1
 const displacement=clash?strike:step(u,.461,.787)
 P.pawn(p,a,t,{x:fx0,z:fz0,body:appear,baseScale:base,
   baseX:lerp(A.x,C.x,displacement),baseZ:lerp(A.z,C.z,displacement),baseY:.146*fly,baseSpin:pi*displacement,
   jump:leap*(k===1?.359:.861)+.745*fly+hit*.18,air:leap+.748*fly,reach:shout,
   expression:{Puff:anticipate,Roar:shout,Proud:fly,Laugh:.69*settle},
   face:side*.529*(shout+.452*fly),roll:dir*(.128*anticipate-.233*leap+.195*fly),
   tilt:.098*hit,turn:side*.174*shout,stretch:-.21*anticipate+.087*leap-.134*hit-.16*settle,
   wave:k===3?1.2*shout:fly,flap:.284*shout+.36*wobble(u,.82,39,15),trumpet:k===1?shout:0,
   sniff:k===1?.618*anticipate:0,nod:-.063*shout+.14*settle,tailwag:.25*leap,walk:leap*sin(u*14),...flourish(k,phase(u,.08,.623),.981)
 })
 const startled=step(u,.276,.433),whirl=step(u,.39,.548)
 const size=1-step(u,.419,.554),move=clash?.367*rush:-(.074*startled+.101*whirl)
 const jump=clash?leap*.802+hit*.218:1.091*startled+.35*whirl
 P.pawn(q,b,t,{x:B.x-dx*move,z:B.z-dz*move,body:size,
    baseX:B.x-(clash?dx*move:0),baseZ:B.z-(clash?dz*move:0),baseScale:1-step(u,.335,.521),baseY:.231*whirl,
    face:-side*.351*shout,turn:-side*.126*shout,jump,shock:0,expression:{Joy:1-step(u,.13,.265),Surprise:bell(u,.116,.267,.389),Fear:step(u,.235,.374)},droop:startled,pawDrop:whirl,air:startled,flap:.53*startled,
    gaze:-side*.6,spin:dir*whirl*pi*1.257,roll:dir*.19*startled,stretch:-.121*anticipate+.082*leap,
    trumpet:abs(q)===1?.94*startled:0,tailwag:.418*startled,nod:-.119*startled},true)
 const hx=clash?(A.x+B.x)/2:B.x,hz=clash?(A.z+B.z)/2:B.z
 for(let n=0;n<3;n++){
   const y=1.36+n*.3
   const h=v=>{
      const w=clamp((u-.164)*4.56-(1-v)*.62)
      return [lerp(A.x,hx,w)+.412*sin(n*pi+v*pi),y+.312*sin(w*pi*2),lerp(A.z,hz,w)+.41*cos(n*pi+v*pi)]
   }
   fx.trail(h,.037+.008*n,gate(u,.17,.25,.39,.457),0xffe792,n%2===0)
 }
 signature(fx,k,(u-.168)/.489,lerp(fx0,hx,.37),1.556+leap*.742,lerp(fz0,hz,.37),.979)
 dissolve(fx,(u-.459)*1.4,hx,2.028,hz,clash?1.23:1.02)
 flash.position.set(hx,2.62,hz+1.19);flash.intensity=bell(u,.331,.452,.573)*6.7
 if(!clash)land(fx,(u-.825)*1.44,C.x,C.z,1.03)
}
function perspective({a,b},u){
 const A=slots[a],B=slots[b],dir=A.x===B.x?1:Math.sign(A.x-B.x)
 const yaw=A.x===B.x?-Math.sign(A.z-B.z)*pi*.5:0
 const zoom=gate(u,0,.169,.777,.991),jump=bell(u,.316,.424,.607)
 const follow=step(u,.572,.754)
 const roll=.019*wobble(u,.313,98,26)*zoom-.011*wobble(u,.726,88,31)*zoom
 const cx=(A.x+B.x)*.5,cz=(A.z+B.z)*.5
 return {a,b,zoom,dir,yaw,x:cx+(B.x-cx)*.668*follow,z:cz+(B.z-cz)*.668*follow,
   y:2.086+jump*.483-.414*follow,wide:10.136+jump*.68-2.634*follow,roll}
}
function surprise({P,fx,flash},u,{a,b,actor:p,victim:q},lens){
 // Use the actual pair of tiles. The lens pivots for a move along a file, and never swaps teams.
 const A=slots[a],B=slots[b],{zoom:zoom,dir:d,yaw}=lens
 const cx=(A.x+B.x)/2,cz=(A.z+B.z)/2,c=cos(yaw),s=sin(yaw)
 const project=(x,y,z)=>[cx+x*c+z*s,y,cz-x*s+z*c]
 const relative=(x,z,off=.681)=>{
   const [X,_,Z]=project(x,0,z)
   return {x:X,z:Z+off*(1-zoom)}
 }
 const t=u*2.66,L=Math.hypot(A.x-B.x,A.z-B.z)*.5
 const wind=bell(u,.09,.217,.296),crouch=bell(u,.141,.229,.286)
 const shriek=gate(u,.254,.312,.414,.49),launch=gate(u,.237,.31,.414,.519)
 const fright=gate(u,.298,.337,.511,.566),leap=gate(u,.333,.394,.468,.56)
 const turn=step(u,.452,.569),gone=1-step(u,.465,.562)
 const hop=arc(u,.578,.765),move=step(u,.577,.762),drive=step(u,.589,.746)
 const g=zoom,face=yaw*g
 for(let n=0;n<46;n++){
   const a=n*2.39996+u*.826,x=6.44*sin(a),y=-1.1+9*((n*.61+.231*u)%1)
   fx.point(...project(x,y,-1.8+sin(n*8)),.112+.246*sin(n*3.57)**2,zoom*(.46+.32*sin(n*7+u*7)),n%5===0?1:0)
 }
 const posE=relative(-d*(L+.29*leap+.546*turn),0)
 const baseE=relative(-d*L,0)
 const posM=relative(d*(L-.789*launch-2*L*move),.22*launch+.439*hop,.737)
 const baseM=relative(d*L*(1-2*drive),.146*hop,.737)
 const eY=1.093*leap+1.989*turn+.519*arc(u,.466,.56)
 P.pawn(q,b,t,{...posE,baseX:baseE.x,baseZ:baseE.z,baseScale:1-step(u,.49,.578),
   size:lerp(scale[1],.937,g),jump:eY,baseY:.278*arc(u,.477,.562),baseTilt:.298*turn,
   body:gone,face:face+d*g*(.416+.158*wind+.061*fright+turn*3.532),
   look:lerp(tilt[1],-.04+.128*wind-.077*fright,g),turn:d*.111*wind,tilt:d*(-.071*wind+.089*leap),
   roll:d*(.07*wind+.136*leap+.229*turn),spin:d*turn*TAU,
   gaze:d*.719,shock:fright,blink:bell(u,.153,.18,.199),air:leap+.321*turn,reach:.376*leap,
   sniff:.616*wind+.277*bell(u,.285,.312,.351),trumpet:gate(u,.307,.361,.464,.544),
   stretch:-.158*bell(u,.294,.321,.361)+.056*bell(u,.328,.356,.418),
   flap:.47*leap+.26*wobble(u,.356,85,12),tailwag:.456*leap},true)
 const settle=bell(u,.732,.781,.839),bow=bell(u,.533,.56,.595),victory=arc(u,.794,.906)
 const mY=1.104*launch+1.379*hop+.274*victory+.032*bell(u,.326,.371,.423)
 P.pawn(p,a,t,{...posM,baseX:baseM.x,baseZ:baseM.z,baseY:.16*hop,
   baseTilt:-.115*hop,baseSpin:TAU*drive,baseScale:1+.058*(1-move)*g,
   size:lerp(scale[8],.748+.117*move,g),jump:mY,face:face+d*g*(-.438+.228*crouch-.065*launch-.186*hop+.346*move),
   flipTail:d>0||g<.05,look:lerp(tilt[8],-.165-.145*shriek+.227*crouch+.119*bow-.041*hop,g),
   tilt:d*(.101*wind-.144*shriek+.138*wobble(u,.766,48,14)),roll:d*(-.211*crouch+.119*launch+.19*hop-.096*victory),
   air:launch+.86*hop+victory,reach:.67*shriek+.29*victory,wave:.819*shriek+victory,
   stretch:-.248*crouch+.119*bell(u,.237,.264,.308)-.132*bell(u,.475,.511,.534)-.212*bow-.187*settle+.074*hop,
   flap:.364*hop+.408*wobble(u,.239,73,16)+.341*wobble(u,.771,86,16),tailwag:-.411*launch-.262*hop+.192*sin(31*u)*step(u,.762,.873)})
 fx.puff(t-.645,A.x,.278,A.z,.859,.25);fx.puff(t-.896,B.x,.408,B.z,1.111,.402)
 fx.ring(t-.867,B.x,.365,B.z,.94,1.976,.476)
 fx.puff(t-1.551,A.x,.191,A.z,.893,.319)
 const badge=project(d*(L-.824*launch-1.15),mY+1.881,1.055)
 fx.accent(badge,shriek*(1.028+.082*sin(39*u)),d>0?-.85:pi+.21,yaw)
 for(let n=0;n<3;n++){
   const v=phase(u,.58,.762)
   fx.trail(w=>{
     const k=clamp(v-(1-w)*(.365+.05*n))
     return project(d*L*(1-2*step(k,0,1)),.516+4*k*(1-k)*1.388+.141*n,.11+.261*n)
   },.018+.003*n,.843*hop)
 }
 dissolve(fx,t-1.374,...project(-d*(L+.37),2.738,0),.952)
 fx.burst(t-1.38,B.x,.179,B.z,{rise:.733,spread:1.389,life:.518})
 land(fx,t-2.03,B.x,B.z,1.089)
 fx.point(...project(-d*(L-.81),3.11,.82),.696,bell(u,.768,.827,.881)*1.13,1)
 flash.position.set(...project(-d*(L+.274),2.659,1.567))
 flash.intensity=bell(u,.466,.525,.617)*5.341
}
import {breeze} from './breeze.js'
export function createStage(canvas,assets){
 const T=table(canvas,assets),P=pieces(T,assets),fx=sparkles(T.scene)
 const ctx={...T,P,fx},park=garden(T,assets),glints=hints(T)
 const movie=cinema(ctx),gardenAir=breeze(T)
 const gl=T.renderer
 gl.autoClear=false;gl.info.autoReset=false
 function draw(time){
    gardenAir.update(time);gl.info.reset();gl.clear();glints.animate(time,T.view.zoom>.001)
    if(T.view.zoom<.996){park.animate(time);park.render();gl.clearDepth()}
    T.draw()
 }
 function size(...args){
    T.size(...args)
    const {yaw,elevation}=T.view
    T.view.yaw=0;T.view.elevation=.92;T.aim()
    park.fit()
    Object.assign(T.view,{yaw,elevation});T.aim()
 }
 const materials=mobileLight(T)
 materials.set(assets.quick!==false)
 function gallery(k,time,angle=0,act=0,u=0,inputs){
   movie.props.begin()
   const print=inputs?.postcard
   const lens={zoom:1,y:2.032,wide:5.89,portrait:true,elevation:.222,printHeight:print?(act?6.54:5.98):0,frameY:act?.448:.406,frameX:.5}
   T.aim(lens)
   P.reset(-16,time);fx.begin(time,canvas.height,false)
   T.flash.intensity=0
   T.tiles[5].visible=true;T.tiles[5].position.set(-2,-.21,slots[5].z)
   const x=slots[5].x,z=slots[5].z
   const {a,second:t}=performanceAt(k,time,angle,act,u,inputs)
   a.expression=inputs?.expression||(act===1?hatchFace(k,t):act===2?skillEmotion(k,t):petFace(act,t))
   if(inputs?.expression)a.blink=0
   if(act===1&&t<1.462){
     const o=shellPose(t)
     P.bud(5,t,o,0,0)
     fx.glow(x,1.334,z+1.028,2.847,.711*o.flash)
     fx.burst(t-.551,x,1.242,z,{life:.81,rise:1.645,spread:2.174,many:33})
     T.flash.position.set(x,2.24,z+1.559);T.flash.intensity=o.flash*3.67
   }
   const size=k===1?.968:k===8?1.053:1.084
   if(a.body>.002){
      P.pawn(k,5,time,{...a,x:x+a.x,z:z+a.z,baseX:x+a.baseX,baseZ:z+a.baseZ,
        size,look:-.124,flipTail:false,jump:a.jump*size,baseContact:a.baseScale})
      if(act===1){
         land(fx,t-1.465,x,z,1.014)
         fx.burst(t-1.437,x,1.657,z,{mode:'star',life:.714,rise:1.871,spread:2.57,many:13})
         fx.point(x+1.211,3.427,z+.813,.764,bell(t,1.612,1.946,2.224),1)
      }else if(act===2){
         signature(fx,k,(t-.337)/1.617,x,1.818+a.jump,z,1.073)
         land(fx,t-1.112,x,z,.843)
      }else if(act){
         accent(fx,k,act,t,x,a.jump,z,a.face)
         if([8,9,10].includes(act))land(fx,t-.829,x,z,.87)
      }
   }
   T.cam.position.x+=x;T.cam.position.z+=z;T.cam.updateMatrixWorld()
   if(print){
     const limits=P.bounds(k)
     if(limits){
       const {l,r,t,b}=limits
       const factor=Math.min(1,.84/Math.max(.001,r-l),.778/Math.max(.001,b-t))
       lens.printHeight/=factor
       lens.frameX=clamp(.5,.078-(l-.5)*factor,.922-(r-.5)*factor)
       lens.frameY=clamp(lens.frameY,.089-(t-lens.frameY)*factor,.872-(b-lens.frameY)*factor)
       T.aim(lens);T.cam.position.x+=x;T.cam.position.z+=z;T.cam.updateMatrixWorld()
       if(__FILM__){
         const fit=P.bounds(k)
         if(!fit||fit.t<.085||fit.l<.073||fit.r>.93||fit.b>.878)throw Error('Camera crop '+JSON.stringify(fit))
       }
     }
   }
   P.end();fx.end();materials.before();draw(time)
 }
 function showClip(t,mode='story',offset=0,envTime=t){
    const u=clamp(t/7),last={a:5,b:6,actor:2,victim:-3,type:'take'}
    const home=mode==='home',lens=movie.pairLens(last,u,{clip:true,home})
    if(home){
       const port=T.view.w/T.view.h<1.08
       const ar=T.view.w/T.view.h,unit=Math.max(port?7.8:7.86,(port?9.22:13.54)/ar)
       lens.wide=unit*Math.min(1.28,ar)
       lens.frameX=port?.5:.673;lens.frameY=port?.411:.493
       lens.elevation=.222;lens.roll=0;lens.yaw+=offset
    }
    movie.props.begin()
    const drop=T.aim(lens)
    P.reset(drop,t);fx.begin(t,canvas.height,false);T.flash.intensity=0
    movie.duet(last,u,envTime,lens)
    P.end();fx.end();materials.before();draw(t)
 }
 function render(board,move=null,u=0,focus=-1,lift=0,feature=true,time=0,pet=null,preview=false){
   const type=move?.type,special=type==='upset'&&feature
   movie.props.begin()
   const duo=type==='take'&&abs(move.actor)===2&&abs(move.victim)===3&&move.scene
   const birth=type==='flip'&&move.scene
   const duel=move?.scene&&!duo&&!birth&&!special
   const lens=duel?duelLens(move,u,T.view,preview):duo?movie.pairLens(move,u):birth?movie.tapLens(move,u):special?perspective(move,u):{}
   if(preview){lens.zoom=1;lens.frameY=T.view.w/T.view.h<.8?.467:.489}
   const notice=move&&!special&&type!=='deal'?{spot:move.b,u,kind:type,actor:move.actor}:
     !move&&focus>=0&&u<1?{spot:focus,u,kind:'focus',actor:board[focus]}:null
   const drop=T.aim(lens);P.reset(drop,time)
   fx.begin(time,canvas.height,false)
   T.flash.intensity=0
   for(let i=0;i<16;i++){
     const p=board[i]
     if(!p)continue
     if(type==='deal')P.place(p,i,u,fx)
     else if(move&&(move.a===i||move.b===i))continue
     else if(pet&&pet.i===i&&!move&&abs(p)!==9){
       const k=abs(p),{x,z}=centre(i,k),a=poseOf(k,2,pet.t,pet.side||1)
       P.pawn(p,i,time,{...a,expression:petFace(3,pet.t),x,z,baseX:x,baseZ:z,look:tilt[k]+.089,face:T.view.yaw*.7+(1.5-i%4)*.071,pitch:-.075})
       fx.hearts(pet.t,x,2.736,z,.742)
     }else {
       P.still(p,i,i===focus?lift:0,notice)
       if(i===focus&&p!==9&&lift>.002&&!special){
          const {x,z}=centre(i,p)
          fx.orbit(time*.879,x,.356,z,1.532,lift*.868)
          signature(fx,abs(p),u,x,1.712,z,.732,.685)
       }
     }
   }
   if(birth)movie.birth(move,u,time,lens)
   else if(duo)movie.duet(move,u,time,lens)
   else if(duel)performDuel(ctx,movie,move,u,time,lens)
   else if(type==='flip')hatch(ctx,u,move)
   else if(type==='walk')stepPiece(ctx,u,move)
   else if(special){
       surprise(ctx,u,move,lens)
       const A=slots[move.a],B=slots[move.b],r=lens.yaw
       movie.air((x,y,z)=>[(A.x+B.x)/2+cos(r)*x+sin(r)*z,y,(A.z+B.z)/2-sin(r)*x+cos(r)*z],time,lens.zoom,r)
   }
   else if(type&&type!=='deal')contest(ctx,u,move)
   P.end();fx.end();materials.before();draw(time)
   return lens.zoom||0
 }
 return {showClip,trim:gardenAir.trim,partAt:P.partAt,shell:P.shell,compile:()=>T.renderer.compileAsync(T.scene,T.cam),quality:s=>{materials.set(s);P.quality(s)},signs:glints.set,gallery,render,size,disturb:park.disturb,theme:park.theme,refresh:park.refresh,view:T.view,projections:T.projections,T,info:()=>T.renderer.info.render}
}
