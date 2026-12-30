// Checkpoints contain plain data only. Every move is replayed under the active rules
// before being admitted. Never import network seats, preferences or live room state.
import {initial,savedDeal,OPENINGS} from './rules.mjs'
import {LEVELS,getLevel,advance} from './levels.mjs'
import {puzzle,dayCode} from './daily.mjs'
import {cleanProfile,syncStars} from './journey.mjs'
export const LIMIT=1024*1024
export const family='zhuying.woodland'
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const stamp=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&new Date(x+'T12:00:00Z').toJSON()?.slice(0,10)===x
const levelId=n=>Number.isInteger(n)&&!!getLevel(n)
const outcome=(ok,msg='存档内容有误，原进度已保留')=>{if(!ok)throw Error(msg)}
const isKey=k=>typeof k==='string'&&/^[a-z0-9._-]{1,83}$/.test(k)
const legalModes=[...OPENINGS,'daily','quest']
function match(row,mode,record=false){
  outcome(object(row)&&isKey(row.key)&&[0,1,2].includes(row.difficulty))
  outcome(legalModes.includes(mode)||record&&mode==='lan')
  const code=row.code,id=record?row.level:row.id
  outcome(Number.isInteger(id)&&(
    mode==='daily'?id>1000&&stamp(code):mode==='quest'?levelId(id)&&code==='':id===0&&code===''))
  const level=puzzle(id,code)
  outcome(!id||level)
  const d=level?level.deal:savedDeal(mode==='lan'?'duo':mode,row.deck)
  outcome(Array.isArray(row.deck)&&row.deck.length===16&&row.deck.every((n,i)=>n===d.reserve[i]))
  outcome(Array.isArray(row.moves)&&row.moves.length<=920)
  let state=initial(d)
  const moves=row.moves.map(move=>{
    outcome(record?Array.isArray(move)&&move.length===2:object(move))
    const [a,b]=record?move:[move.a,move.b]
    // Guidance always opens these two eggs, unless the player left the tutorial.
    if(mode==='lesson'&&!record&&!row.lessonOff&&state.ply<3){
      const t=[[13,13],[14,14],[13,14]][state.ply]
      outcome(t[0]===a&&t[1]===b)
    }
    state=advance(state,{a,b},d,level)
    return record?[a,b]:{a,b}
  })
  const data={code,key:row.key,deck:[...d.reserve],moves,difficulty:row.difficulty,assisted:row.assisted===true}
  if(record){
     outcome(state.result&&state.result.win===row.win&&stamp(row.date)&&[1,-1].includes(row.side)&&[0,1,2,3].includes(row.stars))
     return {...data,mode,side:row.side,level:id,win:row.win,date:row.date,stars:row.stars}
  }
  outcome(!!state.result===row.ended)
  return {...data,id,ended:!!state.result,lessonOff:row.lessonOff===true||mode==='lesson'&&moves.length>=3}
}
export function checkpoint(saved,strict=false){
  outcome(object(saved))
  if(strict)outcome(object(saved.j)&&object(saved.slots)&&object(saved.progress)&&OPENINGS.includes(saved.back)&&
    typeof saved.j.nick==='string'&&Array.isArray(saved.j.archive)&&saved.j.archive.length<=16&&Number.isSafeInteger(saved.j.xp)&&Number.isSafeInteger(saved.j.leaves))
  const j=cleanProfile(saved.j),back=OPENINGS.includes(saved.back)?saved.back:'ai'
  const progress={},slots={}
  let recent=null
  function check(task){
    try{task()}catch{if(strict)throw Error('棋谱或进度没有通过校验，原存档已保留')}
  }
  if(strict)outcome(j.archive.length===saved.j.archive.length&&j.nick===saved.j.nick&&j.leaves===saved.j.leaves&&j.xp===saved.j.xp)
  const archive=[]
  for(const a of j.archive)check(()=>archive.push(match(a,a.mode,true)))
  j.archive=archive
  j.dates=j.dates.filter(stamp)
  for(let l of LEVELS){
     const rec=saved.progress?.[l.id]
     if(!rec)continue
     check(()=>{
        outcome([1,2,3].includes(rec.stars)&&Number.isInteger(rec.turns)&&rec.turns>=1&&rec.turns<=l.limit)
        progress[l.id]={stars:rec.stars,turns:rec.turns}
     })
  }
  syncStars(j,progress)
  if(levelId(saved.slots?.quest?.id))slots.quest={id:saved.slots.quest.id}
  for(let key of [...OPENINGS,'daily',...LEVELS.map(l=>'quest'+l.id)]){
     const v=saved.slots?.[key]
     if(!v)continue
     check(()=>{
       const mode=key.startsWith('quest')?'quest':key
       outcome(mode!=='quest'||key==='quest'+v.id)
       slots[key]=match(v,mode)
     })
  }
  if(strict)outcome(Object.keys(slots).length===Object.keys(saved.slots).length&&Object.keys(progress).length===Object.keys(saved.progress).length)
  if(object(saved.recent))check(()=>{
     const {slot,mode,id}=saved.recent
     outcome(legalModes.includes(mode)&&slot===(mode==='quest'?'quest'+id:mode)&&slots[slot]?.id===id)
     if(!slots[slot].ended&&slots[slot].moves.length)recent={slot,mode,id}
  })
  return {j,back,progress,slots,recent}
}
export function backup(data){
  return JSON.stringify({game:family,version:1,date:dayCode(),data:checkpoint(data,true)})
}
export function unpack(text){
  outcome(typeof text==='string'&&text.length<=LIMIT,'请选择小于 1 MB 的棋谷存档')
  let row
  try{row=JSON.parse(text)}catch{throw Error('文件无法读取，请选择导出的 JSON 存档')}
  outcome(object(row)&&row.game===family&&row.version===1&&stamp(row.date),'这不是当前版本的棋谷存档')
  return {date:row.date,body:checkpoint(row.data,true)}
}
export function download(blob,name){
  const a=document.createElement('a'),url=URL.createObjectURL(blob)
  a.href=url;a.download=name;a.hidden=true
  document.body.append(a)
  try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
}
