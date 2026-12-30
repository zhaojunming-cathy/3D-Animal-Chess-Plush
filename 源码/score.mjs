// This is a shared cue sheet for the Web Audio mixer and the downloadable films.
export const cuts=[
 ['knock','木敲',.526,.79,8],['answer','木敲',1.228,1.626,12],['paw','木敲',2.754,3.104,31],
 ['lid','木敲',4.493,5.29,32],['clack','木敲',5.664,6.051,9],['chirp','小兽',.043,.444,8],
 ['yawn','小兽',1.588,2.99,-2],['bark','小兽',3.725,4.483,-7],['breath','小兽',5.11,6,27],
 ['purr','小兽',7.193,8.143,-5],['yelp','小兽',8.805,9.238,-3],['bye','小兽',9.812,10.34,5],
 ['bamboo','溪谷对弈',0,96,8],['brook','松溪',0,30,36],['arrival','晨光',0,30,3],
 ['cubRoar','狮吼',2.145,3.273,0],['chuff','狮吼',5.356,5.982,2],
 ['trumpet','小象',.395,1.85,-5],['toot','小象',2.28,3.187,2],
 ['howl','小狼',.24,3.82,5,1.86],['howlFast','小狼',.41,3.39,4,2.65],
 ['woof','小狗',.14,.83,2],['yip','小狗',1.064,1.413,2],['pup','小狗',2.303,2.611,1],
 ['mew','小猫',5.193,5.91,2],['meow','小猫',12.293,12.994,2],['snort','小猫',1.031,1.678,5]
]
export const audioIndex=Object.fromEntries(cuts.map(([k],i)=>[k,42+i]))
// Animal calls use separate takes, so a short ordinary capture has its own concise accent.
const voice=[null,['toot',1.16,.62],['cubRoar',1.32,.84],['bark',1.24,.89],['chuff',.87,.89],['howlFast',1.19,.73],['woof',1.04,.935],['mew',1.16,.918],['chirp',1.52,.89]]
const voiceCue=(k,time,col,level=1)=>{
 const [id,speed,gain]=voice[k]
 return q(time,id,col,speed,gain*level)
}
export function quickCues(m){
 const k=Math.abs(m.actor),a=m.a%4,b=m.b%4
 return [q(.014,'paw',a,1.075,.68),q(.159,'wind',a,1.1,.357),voiceCue(k,.176,a,.94),
   q(.494,'drop',b,.929,.47),q(.685,'clack',b,1.13,.916),q(.776,'shimmer',b,1.222,.43),q(.992,k===1||k===2?'landL':'landT',b,1.03,.689)]
}
export function flourishCues(k){
 const hit=[
   [],[q(.419,'trumpet',1.45,1.053,.78),q(.644,'wing',1.42,.836,.49),q(.81,'shimmer',1.8,1.282,.61)],
   [q(.048,'breath',1.43,1.43,1.19),q(.463,'cubRoar',1.49,1.027,.847),q(.675,'purr',1.42,1.051,.48),q(.83,'wind',1.46,.867,.46)],
   [q(.217,'wing',1.03,1.237,.57),q(.412,'leap',1.92,1.233,.675),q(.553,'bark',1.6,1.233,.96),q(.845,'wave',.96,1.14,.541)],
   [q(.261,'chuff',1.43,.813,1.06),q(.417,'wind',1.77,.989,.62),q(.686,'purr',1.21,1.43,.574)],
   [q(.376,'howl',1.5,1.079,.74),q(1.34,'jade',1.77,.774,.43)],
   [q(.313,'woof',1.26,1.019,.922),q(.461,'wave',1.19,1.292,.45),q(.787,'wave',1.86,1.283,.443),q(1.76,'pup',1.27,1.037,.668)],
   [q(.261,'wave',1.553,1.26,.67),q(.492,'meow',1.62,1.079,1.02),q(.791,'wave',1.518,1.166,.636),q(1.423,'jade',1.55,1.153,.55)],
   [q(.387,'leap',1.37,1.229,.641),q(.522,'chirp',1.164,1.57,.754),q(.678,'wind',1.875,1.44,.626),q(1.302,'chirp',1.547,1.686,.612),q(1.602,'drop',1.8,1.331,.663)]]
 return [q(.094,'paw',1.5,1.02,.64),...hit[k],q(1.117,k===1||k===2?'landL':'landT',1.5,.96+k*.023,k===5?.119:.593)].sort((a,b)=>a.t-b.t)
}
export const touchNames=['sneeze','inhale','shimmer','wave','clap','whoa','wind','pop','stars','jade','sniff','crack','leap','landL','landT','roar','wing','drop']
export const number=id=>typeof id==='number'?id:audioIndex[id]??24+touchNames.indexOf(id)
function q(t,id,col=1.5,speed=1,gain=1){return {t,id:number(id),col,speed,gain}}
export const reelCues=[
 q(.025,'yawn',2.55,1.29,.3),q(.36,'wave',2.5,1.1,.49),q(.64,'chirp',2.5,1.1,.82),
 q(1.024,'wave',2.55,1.14,.35),q(1.384,'jade',1.2,.955,.45),q(1.73,'breath',.54,.83,1.38),
 q(2.238,'pop',2.52,.83,.48),q(2.59,'drop',2.58,1.17,.552),q(2.885,'cubRoar',.53,1.179,.805),q(3.062,'purr',.63,1.25,.24),
 q(3.115,'wind',1.03,.82,.245),q(3.394,'yelp',2.55,1.021,1.126),q(3.618,'leap',2.45,.96,.52),
 q(4.158,'landT',2.61,.931,.722),q(4.31,'clack',2.59,1.04,.65),q(4.77,'paw',2.49,1,.87),
 q(4.865,'chuff',.48,1.182,.397),q(5.1,'chirp',.55,.86,.63),q(5.526,'bye',2.54,1.09,.82),q(5.92,'shimmer',1.53,1.07,.6),
 q(6.21,'landL',.51,1.02,.545),q(6.556,'jade',1.5,1.25,.474)
]
export function turnCues(m,seconds){
 const p=Math.abs(m.actor),a=m.a%4,b=m.b%4
 if(m.type==='flip')return [
    q(0,'knock',a),q(.132*seconds,'answer',a,.96,1.1),
    q(.202*seconds,'crack',a,1.1,.58),q(.304*seconds,'lid',a,.967,1.33),
    q(.384*seconds,'paw',a,1,1.24),q(.4*seconds,'pop',a,1.12,.53),
    q(.51*seconds,'leap',a,1.07,.65),q(.532*seconds,'shimmer',a,1.04,.5),
    q(.609*seconds,p===2?'landL':'landT',a,1,.7),
    p===2||p===3||p===8?q(.635*seconds,p===3?'yawn':'chirp',a,p===3?1.37:.86+p*.043,.774):voiceCue(p,.635*seconds,a,.784),
    q(.778*seconds,'wave',a,1.098,.6),q(.82*seconds,'jade',a,.96,.51)]
 return [q(.112*seconds,'chirp',b,1.18,.7),q(.184*seconds,'wave',b,1.16,.54),
    q(.252*seconds,'breath',a,1.074,1.35),q(.35*seconds,'pop',b,.97,.44),
    q(.398*seconds,'drop',b,1.19,.73),q(.404*seconds,'cubRoar',a,1.274,.768),q(.448*seconds,'purr',a,1.083,.222),
    q(.472*seconds,'wind',a,.98,.387),q(.504*seconds,'yelp',b,1.12,.84),q(.561*seconds,'leap',b,1.184,.55),
    q(.609*seconds,'wing',b,1.13,.633),q(.67*seconds,'bye',b,1.09,.86),q(.705*seconds,'leap',a,.893,.537),
    q(.749*seconds,'shimmer',b,.84,.52),q(.856*seconds,'landL',b,.88,.94),q(.892*seconds,'clack',b,.759,.88)]
}
export const lionTiger=m=>m.type==='take'&&Math.abs(m.actor)===2&&Math.abs(m.victim)===3
export const theatreSeconds=m=>m.type==='flip'?4.17:lionTiger(m)?5.36:m.type==='clash'?2.59:m.type==='upset'?2.66:3.14
export function stagedCues(m,d=theatreSeconds(m)){
 if(m.type==='flip'||lionTiger(m))return turnCues(m,d)
 const k=Math.abs(m.actor),a=m.a%4,b=m.b%4
 if(m.type==='upset')return [q(0,8),q(.902,'drop',b,1.08,.47),q(1.4,'pop',b,.87,.49),q(2.036,'landT',b,.92,.43)]
 return [q(.046*d,'paw',a,1,.76),q(.174*d,'breath',a,1.31,.66),q(.245*d,'wind',a,1.04,.35),
    voiceCue(k,.27*d,a,.921),
    q(.349*d,'drop',b,1.16,.51),q(.412*d,'whoa',b,1.19,.592),q(.466*d,m.type==='clash'?7:'clack',b,.978,.777),
    q(.512*d,'pop',b,1.15,.36),q(.553*d,'shimmer',b,1.242,.578),
    ...(m.type==='clash'?[q(.72*d,'bye',a,1.255,.65)]:[q(.645*d,'leap',a,.94,.51),q(.807*d,'landL',b,1.018,.826),q(.863*d,'jade',b,1.13,.52)])]
}
