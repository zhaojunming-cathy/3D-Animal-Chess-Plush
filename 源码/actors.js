import * as T from 'three'
import {expressionWeights} from './expressions.js'
import {sin,cos,pi,clamp,lerp,step,bell,vec,add,group,mat,oval,mesh,contact,grid} from './math.js'
const sides=[[-1,'L'],[1,'R']]
const names={Elephant:[1,.417,1.47],Mouse:[1,.326,1.372],Tiger:[1,.35,1.47],Lion:[1,.354,1.47],Leopard:[1,.35,1.47],Wolf:[1,.35,1.47],Dog:[1,.35,1.47],Cat:[1,.35,1.47]}
function expression(head,find){
  const ivory=mat(0xfff9e6,{roughness:.3}),outline=mat(0x623126)
  const eyes=sides.map(([s,l])=>{
    const pupil=find('Eye'+l),brow=find('Brow'+l),origin=pupil.position.clone(),bp=brow.position.clone()
    const socket=group(head,...origin.toArray())
    socket.rotation.set(-.157,.396*s,0,'YXZ')
    oval(socket,outline,[0,0,-.03],[.243,.296,.114],false)
    oval(socket,ivory,[0,0,-.009],[.235,.28,.137],false)
    return (amount,blink,gaze)=>{
      socket.visible=amount>.004
      socket.scale.setScalar(Math.max(.001,amount))
      pupil.position.copy(origin).add(vec(.026*gaze+.061*amount*gaze,.002*amount,.13*amount-.009*s*gaze))
      pupil.scale.set(1-.37*amount,(1-.44*amount)*(1-.95*blink),1-.09*amount)
      brow.position.copy(bp).add(vec(-s*.027*amount,.13*amount,-.059*amount))
      brow.rotation.z=.49*amount*s
      brow.rotation.x=-.125*amount
      brow.rotation.y=.02*amount*s
    }
  })
  const mouth=group(head,0,-.464,.905)
  mouth.rotation.x=.43
  oval(mouth,mat(0x96503c),[0,0,-.01],[.268,.299,.076],false)
  oval(mouth,mat(0x4a1617),[0,0,.011],[.243,.277,.079],false)
  oval(mouth,mat(0xff705e),[0,-.139,.061],[.166,.105,.042],false)
  return (a,b,g)=>{
    for(const f of eyes)f(a,b,g)
    mouth.visible=a>.07
    mouth.scale.set(.36+.64*a,Math.max(.0001,a),Math.max(.0001,a))
  }
}
export function actor(scene,model,name){
 const mouse=name==='Mouse',ele=name==='Elephant',tiger=name==='Tiger',lion=name==='Lion',cat=name==='Cat',dog=name==='Dog',wolf=name==='Wolf',leo=name==='Leopard',mane=tiger||lion
 const [ratio,H,rad]=names[name],sole=H*ratio
 const shapeBank=new Map()
 model.traverse(o=>{
   if(!o.isMesh||!o.morphTargetDictionary)return
   for(const [key,index] of Object.entries(o.morphTargetDictionary)){
     if(!shapeBank.has(key))shapeBank.set(key,[])
     shapeBank.get(key).push([o,index])
   }
 })
 const deform=(key,n)=>{const p=shapeBank.get(key);if(p)for(const [m,i] of p)m.morphTargetInfluences[i]=clamp(n)}
 const find=n=>model.getObjectByName(n.replaceAll('.',''))
 const base=find(name+'Base'),head=find(name+'Head'),tail=find(name+'Tail'),charm=find(mane?name+'Jade':'Charm')
 const outer=group(scene),pivot=group(outer),pedestal=group(scene)
 outer.name=name+'_flight';pedestal.name=name+'_piece'
 model.traverse(o=>{
  if(!o.isMesh)return
  o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true
  if(o.material.normalMap)o.material.normalScale.setScalar(.61)
  if(o.material.map){o.material.map.anisotropy=4}
  if(o.material.name==='Lacquer'){o.material.roughness=.418}
  if(o.material.name==='Brass'){o.material.metalness=.68;o.material.roughness=.24}
 })
 // Only the plate is team-coloured. The tiger's painted face can also share its original lacquer.
 const plate=mat(0xffffff,{roughness:.545,metalness:.029})
 plate.name='PlayerPlate'
 base.traverse(o=>{if(o.isMesh&&o.material.name!=='Brass')o.material=plate})
 const bodyT=group(pivot,0,-1.48-sole,0)
 bodyT.add(model)
 const baseSize=group(pedestal);baseSize.scale.setScalar(mane?40:ratio);baseSize.add(base)
 const shade=typeof document==='undefined'?()=>()=>{}:contact
 const shadow=shade(scene),landing=shade(scene)
 // Both eye centres must be evaluated in the assembled hierarchy. The
 // first pupil otherwise sees the pre-parenting matrix on a fresh clone.
 model.updateWorldMatrix(true,true)
 const hw=head.quaternion.clone(),tw=tail.quaternion.clone()
 const ears=sides.map(([s,k])=>{
   const e=find(name+'Ear'+k),q=e.quaternion.clone(),p=e.position.clone()
   const arm=find((mane?name+'Fore':'Arm')+k),a=arm.quaternion.clone(),ap=arm.position.clone()
   const leg=find((mane?name+'Hip':mouse?'MousePaw':'Leg')+k),l=leg.quaternion.clone()
   const palm=mane?find(name+'Paw'+k):find('Paw'+k),pq=palm?.quaternion.clone()
   const pupil=!ele&&!mouse&&!shapeBank.has('Joy')?find((mane?name:'')+'Eye'+k):null
   // The lion and tiger have their eye control at the head origin. Preserve the pupil centre.
   const eyeY=pupil&&mane?new T.Box3().setFromObject(pupil,true).getCenter(new T.Vector3()):null
   if(eyeY)pupil.worldToLocal(eyeY)
   const pupilPos=pupil?.position.clone()
   return (flap,air,reach,wave,blink,gaze,walk,pant,hand,curve,droop,pawDrop)=>{
     e.quaternion.copy(q)
     e.rotateY(s*flap*.7);e.rotateZ(s*flap*.31)
     e.position.copy(p)
     if(tiger){
        e.scale.set(1+.094*droop,1-.34*droop,1-.14*droop)
        e.position.add(vec(s*.00417*droop,-.0149*droop,.0052*droop))
        e.rotateX(-.81*droop);e.rotateZ(-s*.63*droop)
     }
     if(ele||mouse){e.position.z-=Math.sin(flap)*.344;e.position.y+=Math.sin(flap)*.19}
     if(dog){e.rotateZ(s*(.68*air+.33*wave));e.rotateX(.23*sin(pant)+air*.28)}
     if(pupil){
       const sy=1-(cat||tiger?.43:leo||wolf?.782:.916)*clamp(blink)
       pupil.scale.y=sy
       pupil.position.copy(pupilPos)
       if(eyeY)pupil.position.y+=eyeY.y*(1-sy)
       if(dog){pupil.position.x+=gaze*.021;pupil.position.z-=gaze*.009*s}
     }
     arm.quaternion.copy(a);leg.quaternion.copy(l)
     arm.rotateX(walk*s*.255)
     leg.rotateX(-walk*s*.179)
     if(ele){
       arm.rotateY(s*(air*.551+reach*.207));arm.rotateX(-air*.979-reach*.573);arm.rotateZ(s*air*.218)
       leg.rotateX(-air*.59);leg.rotateZ(s*air*.18)
     }else if(mouse){
       arm.position.copy(ap).add(vec(s*.134*air,-.037*air,.087*air))
       arm.scale.z=1+.61*air
       arm.rotateX(-.289*air-.128*reach)
       arm.rotateZ(s*(air*(s<0?.591:.14)+reach*.144+(s<0?wave*.211:.017)))
       arm.rotateY(s*(air*1.329+reach*.181))
       leg.rotateX(-air*.56);leg.rotateZ(s*air*.29)
     }else if(tiger){
       palm.quaternion.copy(pq)
       if(s>0){
         arm.rotateX(.53*pawDrop);arm.rotateY(-.17*air-.14*pawDrop)
         arm.rotateZ(.42*wave+.23*air-.958*pawDrop)
         palm.rotateX(.27*pawDrop);palm.rotateZ(.35*wave-.19*pawDrop)
       }
       else{arm.rotateX(-.97*air);arm.rotateZ(-.37*air);palm.rotateX(.36*air)}
       leg.rotateX(-.37*air)
     }else{
       const lifted=cat&&s>0
       if(lifted){
          arm.rotateZ(-wave*.33+.173*air);arm.rotateX(-reach*.28-.16*air)
          palm.quaternion.copy(pq);palm.rotateX(wave*.6+air*.23);palm.rotateZ(wave*.24)
       }else{
          const ask=wave*(s>0?.72:.14)
          arm.rotateX(-.739*air-ask-.62*reach)
          arm.rotateZ(s*(.26*air+.087*reach+.141*ask))
          if(palm){palm.quaternion.copy(pq);palm.rotateX(.244*air+.333*ask)}
       }
       leg.rotateX(-.3*air);leg.rotateZ(s*.173*air)
     }
     if(hand){
       if((cat||tiger)&&s>0){
          arm.rotateZ(-hand*.348);arm.rotateY(hand*.388)
          arm.rotateX(.26*hand)
       }else if(mouse){
          arm.rotateZ(s*hand*.891);arm.rotateY(s*hand*.841)
          arm.rotateX(-.418*hand);arm.scale.z+=.55*hand
       }else{
          arm.rotateY(s*hand*.539)
          arm.rotateZ(s*hand*.528);arm.rotateX(-1.109*hand)
       }
       if(palm){
         palm.quaternion.copy(pq)
         palm.rotateZ(s*(curve*.473+hand*.21))
         palm.rotateX(.174*hand+.359*curve)
       }
     }
   }
 })
 const sprout=mouse?find('MouseSprout'):null
 const tongue=find('Tongue'),nose=find('Nose'),frill=find('LionMane')
 const blades=mouse?[find('Leaf'),find('Leaf001')].filter(Boolean).map(o=>[o,o.quaternion.clone()]):[]
 const snout=ele?find('ElephantTrunk'):null
 let trunk,eyes
 if(ele){
   snout.traverse(o=>{if(o.isMesh)trunk=o})
   if(trunk?.morphTargetDictionary?.Trumpet===undefined)throw Error('Missing trunk shape')
   if(!shapeBank.has('Joy'))eyes=expression(head,find)
 }
 function pose(t,o={}){
  const {x=0,y=0,z=0,face=0,pitch=0,roll=0,tilt=0,look=0,turn=0,
     stretch=0,jump=0,air=0,reach=0,shock=0,gaze=0,blink=0,trumpet=0,sniff=0,
     wave=0,flap=0,tailwag=0,walk=0,nod=0,breathe=1,spin=0,
     natural=breathe,earL=0,earR=0,winkL=0,winkR=0,handL=0,handR=0,palm=0,
     curl=0,mouth=0,fold=0,noseTurn=0,sprig=0,tailTurn=0,
     size=1,baseX=x,baseZ=z,baseY=0,baseScale=1,baseTilt=0,baseSpin=0,
     platform=1,baseOpacity=1,flipTail=false,baseContact=1,contactPower=1,body=1}=o
  const h=1.48
  const mood=shapeBank.has('Joy')?expressionWeights(name,t,o):null
  if(mood){
    for(let k in mood)deform(k,mood[k])
    const round=mood.Curious*.83+mood.Surprise+mood.Drowsy*.54
    const narrow=mood.Puff+mood.Listen*.8+mood.Blink*.22+mood.Laugh*.58
    const frown=mood.Fear+mood.Upset
    const grin=mood.Roar+mood.Joy*.71+mood.Proud*.61
    deform('LipRound',round);deform('LipSmall',narrow)
    deform('LipFrown',frown);deform('LipWide',grin)
  }
  const droop=o.droop??((mood?.Fear||0)*.87+(mood?.Upset||0)*.59)
  const pawDrop=o.pawDrop??((mood?.Upset||0)*.74)
  const k=size*body
  // The user's moves can send the creature off its own stationary coloured tile.
  const baseK=size*baseScale*platform
  pedestal.visible=baseK>.006&&baseOpacity>.01
  pedestal.position.set(baseX,baseY,baseZ)
  pedestal.scale.setScalar(Math.max(.001,baseK))
  pedestal.rotation.set(baseTilt,baseSpin,baseTilt*.45)
  shadow(baseX,baseZ,rad*ratio*baseK*(1.68+.17*baseY),1.15*baseContact/(1+baseY*2.35)*Number(pedestal.visible))
  outer.visible=k>.007
  const breath=.012*breathe*sin(4.51*t+(mouse?.4:1.2))
  const sy=1+stretch+breath
  outer.position.set(x,y+jump+sole*size*baseScale,z)
  outer.scale.setScalar(Math.max(k,.001))
  pivot.position.y=h*sy
  pivot.scale.set(1/Math.sqrt(sy),sy,1/Math.sqrt(sy))
  pivot.rotation.set(pitch,face,roll+spin,'ZXY')
  head.quaternion.copy(hw)
  head.rotateY(turn+.025*breathe*sin(3.18*t))
  head.rotateX(look+nod-breath*.91)
  head.rotateZ(tilt+.018*breathe*sin(3*t))
  tail.quaternion.copy(tw);tail.scale.x=flipTail?-1:1
  tail.rotateZ((mouse?.12:dog?.17:.049)*sin(t*6.31)*natural+tailwag)
  tail.rotateY((dog?.276:.097)*sin(t*(dog?9:4))*natural+.19*air+tailTurn)
  const tip=clamp(curl+sin(t*(dog?9.37:4.32))*natural*(dog?.62:.196)+.37*tailwag,-1,1)
  deform('TipForward',tip);deform('TipBack',-tip)
  deform('SoftEar',fold+.732*Math.abs(flap)+.19*air+.06*natural*(1+sin(t*3.18)))
  deform('SeeLeft',-gaze);deform('SeeRight',gaze)
  deform('Pant',(1-(mood?.Fear||0)-(mood?.Upset||0)-(mood?.Puff||0))*(mouth+.27*reach+natural*(dog?.46:.126)*(1+sin(t*(dog?10.7:5.26)))))
  deform('BlinkL',blink+winkL);deform('BlinkR',blink+winkR)
  deform('Snuffle',Math.max(sniff,.171*natural*(1+sin(t*10.5))))
  charm.rotation.z=.069*sin(t*6.17)*natural+.37*roll+.14*wave+.051*(handL-handR)
  charm.rotation.x=-.28*air
  if(tongue){tongue.rotation.x=.14*sin(t*(dog?10.2:4.3))*natural-.4*reach+.287*mouth;tongue.scale.y=1+.16*wave;tongue.scale.z=1+.21*reach}
  if(frill){frill.rotation.z=.053*sin(t*5.2)*natural+.24*wave+.16*air;frill.scale.setScalar(1+(o.mane??(.057*reach+.033*air))+breath)}
  if(nose)nose.scale.setScalar(1+.021*sin(t*9)*natural+.145*sniff)
  for(let j=0;j<2;j++)ears[j](flap+(j?earR:earL)+.033*sin(t*5.89)*natural,air,reach,wave,blink+(j?winkR:winkL),gaze,walk,t*5.8*natural,j?handR:handL,palm,droop,pawDrop)
  if(ele){
   eyes?.(shock,blink,gaze)
   trunk.morphTargetInfluences[0]=clamp(sniff)*(1-trumpet)
   trunk.morphTargetInfluences[1]=clamp(trumpet)
   snout.rotation.set(-.035*sin(t*5.6)*natural,-.041*sin(t*5.3)*natural+.08*sniff+noseTurn,.073*sin(t*5.2)*natural+.08*shock)
  }
  if(mouse){
    sprout.rotation.set(.091*sin(t*5.4)*natural+.19*air+.16*sprig,.215*sprig,.18*sin(t*5.6)*natural+.43*flap-.22*roll+.26*sprig)
    blades.forEach(([o,q],i)=>{o.quaternion.copy(q);o.rotateX(-.138*sprig);o.rotateZ((i?1:-1)*(.163*sprig+.173*air))})
  }
  landing(x,z,(rad*.96+Math.max(jump,0)*.16)*size,.49*clamp(body)*contactPower/(1+Math.max(.1,jump)*1.36))
 }
 return {plate,model,outer,base:pedestal,pose,hide(){outer.visible=false;pedestal.visible=false;shadow(0,0,0,0);landing(0,0,0,0)},head,sprout,snout,trunk}
}
