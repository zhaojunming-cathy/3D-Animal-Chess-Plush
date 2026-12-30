import {ffmpeg,root} from '../源码/packages.mjs'
import {cuts} from '../源码/score.mjs'
import {execFileSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
process.chdir(root);mkdirSync('声音/音效',{recursive:true})
for(const [name,key,start,end,db,tempo=1] of cuts){
 const length=(end-start)/tempo,long=length>8
 const stretch=tempo>2?`atempo=1.8,atempo=${tempo/1.8},`:tempo===1?'':`atempo=${tempo},`
 const fade=long?(key==='松溪'?1.33:.4):Math.min(.051,length*.147)
 let fx='atrim=start='+start+':end='+end+',asetpts=PTS-STARTPTS,'+stretch+'highpass=f='+(long?38:69)+',volume='+db+'dB,afade=t=in:st=0:d='+(long?fade*.57:.007)+',afade=t=out:st='+(length-fade)+':d='+fade+',alimiter=limit=0.93:attack=4:release=50:level=false'
 execFileSync(ffmpeg,['-v','error','-y','-threads','1','-i','声音/原始/'+key+'.wav','-af',fx,'-ar',long?'44100':'32000','-ac',long?'2':'1','-b:a',long?'112k':'80k','声音/音效/'+name+'.mp3'])
 console.log(name)
}
