// Deterministic physical cues for both the offline reels and the interactive Web Audio player.
const TAU=2*Math.PI,{sin,cos,exp,abs,pow}=Math
export const rate=48000
const sat=t=>Math.max(0,Math.min(1,t))
const smooth=t=>sat(t)**2*(3-2*sat(t))
export function score(id,seconds){
 const frames=Math.round(rate*seconds)
 const L=new Float32Array(frames),R=new Float32Array(frames)
 const species=id>=13?[2,4,5,6,7,2,4,5,6,7,8][id-13]:0
 if(id>=13)id=id<=17?2:6
 let seed=17+id*83+species*37
 const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 function play(at,d,p,g,synth){
   const n=Math.round(at*rate),end=Math.min(Math.round(d*rate),frames-n)
   const left=Math.sqrt((1-p)*.5)*g,right=Math.sqrt((1+p)*.5)*g
   for(let i=Math.max(0,-n);i<end;i++){
     const y=synth(i/rate,i/(d*rate),i)*smooth(i/59)*smooth((end-i)/290)
     L[n+i]+=y*left;R[n+i]+=y*right
   }
 }
 function knock(at,hz,vol=.24,p=0,weight=1){
   play(at,.16*weight,p,vol,(t,u)=>{
     let x=TAU*hz*(t+.00129*(1-exp(-278*t)))
     return sin(x)*exp(-u*5.8)+.64*sin(1.83*x)*exp(-u*8.417)+.31*sin(3.424*x)*exp(-u*13.34)+.231*(2*rnd()-1)*exp(-u*29.3)
   })
 }
 function pluck(at,hz,vol=.14,p=0,d=.692){
   play(at,d,p,vol,(t,u)=>{
     let x=TAU*hz*t
     return (sin(x)*.78+sin(x*1.0043)*.22+.316*sin(2.033*x)*exp(-u*4.156)+.092*sin(4.157*x)*exp(-u*14.1))*exp(-u*5.33)*smooth(t/.0037)
   })
 }
 function air(at,d,g=.1,p=0,high=2400,low=463){
   let a=0,b=0
   const hi=TAU*high/rate,lo=TAU*low/rate
   play(at,d,p,g,(t,u)=>{
     const x=rnd()*2-1
     a+=(x-a)*hi*(1-.52*u)
     b+=(x-b)*lo
     return (a-b)*sin(Math.PI*u)**1.38
   })
 }
 function voice(at,d,freq,v,p,timbre){
   let ph=0
   play(at,d,p,v,(t,u)=>{
     ph+=TAU*freq(t,u)/rate
     return (sin(ph)+timbre*(.37*sin(2*ph)+.29*sin(3*ph)+.141*sin(4*ph)+.079*sin(6*ph)))*smooth(t/.023)*smooth((1-u)*4.1)
   })
 }
 function squeak(at,p=.22){
   voice(at,.14,(t,u)=>1015+745*sin(2.317*u)+62*sin(80*t),.086,p,.33)
   voice(at+.144,.161,(t,u)=>1225+550*sin(3.345*u)-244*u,.081,p,.27)
   air(at-.057,.393,.088,p,3740,1477)
 }
 function trumpet(at,p=-.28,d=.484,down=false){
   air(at-.078,d+.178,.159,p,2234,248)
   voice(at,d,(t,u)=>down?191+149*sin(u*3.5)+6*sin(t*69):263+198*sin(u*2.67)+14*sin(t*64),.101,p,1.52)
   voice(at+.024,d-.02,(t,u)=>down?94+75*sin(u*3.5):135+99*sin(u*2.71),.097,p,.9)
 }
 function bounce(at,p=.1,vol=.198,hz=212){
   knock(at,hz,vol,p,1.26)
   voice(at+.01,.187,(t,u)=>hz*.816+hz*.56*sin(u*2.47),vol*.351,p,.213)
   air(at-.049,.129,.167,p,1528,284)
 }
 function shimmer(at,p=0,vol=.071){
   const notes=[987.767,1174.66,1318.51,1760,1975.53,2637.02,2349.32]
   for(let i=0;i<notes.length;i++)pluck(at+.063*i+rnd()*.034,notes[i],vol*(1-i*.095),p+(rnd()-.5)*.41,.498+.14*rnd())
 }
 function vanish(at,p){
   air(at-.317,.431,.224,p,3842,427)
   voice(at-.388,.36,(t,u)=>479+387*u+41*sin(56*t),.05,p,.596)
   knock(at,502,.236,p);knock(at+.016,329,.117,p)
   shimmer(at-.012,p,.103)
 }
 function result(at,p,base){
   bounce(at,p,.311,base)
   pluck(at+.071,493.884,.113,p)
   pluck(at+.188,659.255,.126,p-.044)
   pluck(at+.339,987.766,.097,p+.097,.789)
 }
 function motif(k,at){
   switch(k){
    case 2:
     voice(at,.321,(t,u)=>154+67*sin(u*4.794)+8*sin(146*t),.105,.05,1.27)
     voice(at+.04,.358,(t,u)=>86+38*sin(u*4.46),.079,-.047,1.48)
     pluck(at+.176,293.66,.064,-.15);pluck(at+.281,440,.061,.17);break
    case 4:
     for(let j=0;j<3;j++){
       let x=at+j*.066
       air(x,.178,.153,.17*(j-1),4671,990)
       knock(x+.033,721+j*127,.136,.16*(j-1),.41)
     }
     voice(at+.03,.196,(t,u)=>465+148*sin(u*4.3),.059,.02,.732)
     break
    case 5:
     voice(at,.414,(t,u)=>377+176*sin(u*2.41)-121*u+5*sin(t*53),.101,-.069,.698)
     voice(at+.05,.353,(t,u)=>188+88*sin(u*2.45)-61*u,.056,.066,.657)
     pluck(at+.236,739.99,.047,.26)
     break
    case 6:
     for(let j of [0,1]){const a=at+.153*j
       voice(a,.134,(t,u)=>352+238*sin(u*3.69)-91*j,.097,j*.18-.09,1.418)
       air(a+.019,.137,.074,.07,1807,548)
     }
     break
    case 7:
     voice(at,.347,(t,u)=>558+286*sin(u*3.66)+8*sin(t*79),.088,.02,.848)
     pluck(at+.055,1318.51,.051,-.224);pluck(at+.173,1760,.061,.152)
     break
    case 8:squeak(at,-.15);break
   }
 }
 // The sound clock follows the board's animation clock. Pan is applied per tile in the browser.
 if(id===0){
   for(let i=0;i<16;i++){
     const at=.29+i*.045,k=[0,3,1,2,7,4,6,5,8,11,9,10,15,12,14,13][i]
     const p=(k%4-1.5)*.29
     knock(at,274+i*9,.181,p,.78)
     if(i%2)pluck(at+.016,[369.99,440,493.88,587.33,659.25,739.99,880,987.77][i>>1],.083,p,.345)
   }
   air(.07,.776,.144,.03,1477,348);pluck(.985,1174.66,.074,0)
 }else if(id<=3){
   knock(.01,523,.245,-.043,.73);knock(.157,765,.133,.04,.68)
   for(let j=0;j<7;j++)knock(.219+.025*j+rnd()*.013,939+rnd()*632,.054+rnd()*.055,rnd()*.54-.27,.62)
   air(.115,.414,.211,.04,3318,681);bounce(.281,.04,.174,274)
   if(id===1)trumpet(.384,.028,.328,true)
   if(species)motif(species,.353)
   else if(id===2)voice(.397,.294,(t,u)=>243+182*sin(2.699*u)+14*sin(t*138),.094,.052,1.122)
   if(id===3)squeak(.363,.01)
   shimmer(.347,0,.048)
   bounce(.784,.02,.261,[0,147,227,372][id]);pluck(.871,987.77,.078,0,.412)
 }else if(id===4){
   knock(.005,479,.15,.027,.67);air(.05,.32,.142,-.057);bounce(.416,.013,.269,235)
 }else if(id===5||id===6){
   knock(.023,472,.127,-.032,.816)
   air(.162,.638,.213,-.051,2955,432)
   if(id===5)trumpet(.272,.072,.344)
   else if(species)motif(species,.249)
   else voice(.271,.294,(t,u)=>211+227*sin(2.972*u)+17*sin(129*t),.103,-.076,1.31)
   bounce(.521,.04,.229,274);vanish(.683,.037)
   air(.791,.411,.217,.005);bounce(1.191,.05,.293,id===5?165:246);pluck(1.249,880,.108,.059,.483)
 }else if(id===7){
   air(.092,.51,.172,-.087);knock(.219,375,.177,-.07);knock(.228,472,.163,.082)
   bounce(.435,.031,.187,184);vanish(.519,.053)
   pluck(.763,493.88,.097,.025,.53)
 }else if(id===8){
   air(.02,.497,.167,.04,2701,333);knock(.193,614,.164,.177)
   voice(.355,.247,(t,u)=>372-139*u,.055,.211,.64)
   bounce(.651,.216,.171,432);squeak(.758,.187)
   bounce(.866,-.253,.256,162);trumpet(.921,-.257,.351)
   air(1.084,.395,.173,-.152);vanish(1.374,-.162)
   bounce(1.506,.212,.133,382);air(1.531,.53,.227,.113)
   result(2.035,-.124,247);bounce(2.361,-.166,.087,368)
 }else if(id===9){
   knock(.006,487,.144,.01,.682);pluck(.028,830.61,.063,.03,.217)
 }else if(id===10){
   knock(.003,193,.107,-.022,.78);knock(.09,163,.098,.018,.69)
 }else if(id===11){
   for(let j=0;j<5;j++)pluck(.057+.121*j,[493.884,587.33,739.99,987.767,1174.66][j],.173,0,.86)
   shimmer(.218,0,.072)
 }else if(id===12){
   for(let j=0;j<4;j++)pluck(.041+.153*j,[587.33,493.88,440,293.66][j],.142,0,.872)
 }
 // Early reflections in the hard wood and a short still-water echo.
 for(let i=0;i<frames;i++){
    const left=L[i],right=R[i]
    L[i]=Math.tanh(1.24*(left+(R[i-1271]||0)*.143+(L[i-4731]||0)*.123+(R[i-8441]||0)*.062))
    R[i]=Math.tanh(1.24*(right+(L[i-1871]||0)*.128+(R[i-4093]||0)*.127+(L[i-8341]||0)*.065))
 }
 for(let j=0;j<Math.min(4211,frames);j++){let i=frames-j-1;L[i]*=j/4211;R[i]*=j/4211}
 return [L,R]
}

export const durations=[1.62,1.26,1.26,1.26,.593,1.728,1.728,1.36,3.02,.244,.275,1.54,1.48,...Array(5).fill(1.34),...Array(6).fill(1.712)]
