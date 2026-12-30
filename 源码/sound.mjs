import {ffmpeg} from './packages.mjs'
import {score,durations,rate} from './foley.mjs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))

for(let i=0;i<durations.length;i++){
 const [l,r]=score(i,durations[i])
 const pcm=new Float32Array(l.length*2)
 for(let j=0;j<l.length;j++){pcm[j*2]=l[j];pcm[j*2+1]=r[j]}
 execFileSync(ffmpeg,['-loglevel','error','-nostdin','-y','-f','f32le','-ar',String(rate),'-ac','2','-i','-','-codec:a','libmp3lame','-b:a','112k','-map_metadata','-1','素材/effect-'+i+'.mp3'],{input:Buffer.from(pcm.buffer)})
}
