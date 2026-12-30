import {LEVELS,advance,reply,solve,goalText,notation} from './levels.mjs'
import {initial,describe,positionName,validate} from './rules.mjs'
import fs from 'node:fs'
const solutions=[]
for(let level of LEVELS){
 const start=initial(level.deal)
 const begin=performance.now()
 let result=solve(start,level,+process.env.LIMIT||7900)
 console.log(level.id,level.title,goalText(level),Math.round(performance.now()-begin),result?.length||'NO',result?.map(notation).join(' / ')||'')
 let s=start,steps=[]
 for(let m of result||[]){
    s=advance(s,m,level.deal,level)
    steps.push('红'+describe(s.last))
    if(!s.result){
     const a=reply(s,level)
     s=advance(s,a,level.deal,level)
     steps.push('青'+describe(s.last))
    }
 }
 if(process.env.VERBOSE)console.log(steps.join(' '))
 solutions.push(result?.map(m=>[m.a,m.b])||[])
}
fs.writeFileSync(new URL('paths.mjs',import.meta.url),'// Shortest verified red routes against each level’s stable public-information opponent.\nexport const paths='+JSON.stringify(solutions)+'\n')
