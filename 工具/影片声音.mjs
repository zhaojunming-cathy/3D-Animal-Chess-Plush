import {execFileSync} from 'node:child_process'
import {ffmpeg,root} from '../源码/packages.mjs'
import {reelCues,touchNames,cuts,audioIndex} from '../源码/score.mjs'
import {existsSync,writeFileSync,renameSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
process.chdir(root)
const rate=48000,cache=new Map()
const filename=id=>id<24?'素材/effect-'+id+'.mp3':id<42?'素材/触碰/'+touchNames[id-24]+'.wav':'声音/音效/'+cuts[id-42][0]+'.mp3'
const ff=args=>execFileSync(ffmpeg,['-nostdin','-loglevel','error','-y','-threads','1',...args],{maxBuffer:70000000})
function buffer(id){
 if(!cache.has(id)){
    const bytes=ff(['-i',filename(id),'-f','f32le','-ar',String(rate),'-ac','2','pipe:1'])
    cache.set(id,new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4))
 }
 return cache.get(id)
}
const smooth=u=>u>=1?1:u<0?0:u*u*(3-2*u)
export function mix(path,seconds,cues,{music='bamboo',bg=.475,water=.33,offset=0,fade=.67}={}){
 const frames=Math.round(seconds*rate),out=new Float32Array(frames*2)
 function lay({t,id,col=1.5,speed=1,gain=1},bed=false,start=0){
   if(!Number.isInteger(id))throw Error('missing cue')
   const b=buffer(id),len=b.length/2
   const pan=Math.max(-.85,Math.min(.85,(col-1.5)*.22))
   const left=Math.sqrt(1-pan)*gain,right=Math.sqrt(1+pan)*gain
   const index=Math.round(t*rate),play=Math.min(frames-index,bed?frames:Math.floor((len-1)/speed))
   for(let i=0;i<play;i++){
      let x=(i*speed+start*rate)%(len-1),k=Math.floor(x),frac=x-k,j=k*2,dest=(i+index)*2
      let amp=bed?smooth(i/rate/.36)*smooth((play-i)/rate/fade):smooth(i/100)*smooth((play-i)/260)
      out[dest]+=amp*left*(b[j]+(b[j+2]-b[j])*frac)
      out[dest+1]+=amp*right*(b[j+1]+(b[j+3]-b[j+1])*frac)
   }
 }
 if(bg)lay({t:0,id:audioIndex[music],gain:bg},true,offset)
 if(water)lay({t:0,id:audioIndex.brook,gain:water},true)
 for(const q of cues)lay({...q,gain:(q.gain??1)*.874})
 let rms=0,peak=0
 for(let v of out){rms+=v*v;peak=Math.max(peak,Math.abs(v))}
 rms=Math.sqrt(rms/out.length)
 let scale=Math.min(3.2,.094/Math.max(.0001,rms))
 for(let i=0;i<out.length;i++){
   const x=out[i]*scale,mag=Math.abs(x)
   out[i]=Math.sign(x)*(mag<.6?mag:.6+.331*Math.tanh((mag-.6)/.331))*smooth((out.length-i)/rate/.071)
 }
 const raw=path+'.f32'
 writeFileSync(raw,Buffer.from(out.buffer))
 ff(['-f','f32le','-ar','48000','-ac','2','-i',raw,'-c:a','pcm_s16le',path])
 console.log('Audio',path,cues.length,'cues',seconds,'seconds',Math.round(20*Math.log10(rms*scale)),'dB RMS before soft ceiling')
}
export function redub(out,audio,count,fps){
 const tmp=out+'.new.mp4'
 ff(['-i',out,'-i',audio,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','180k','-ar','48000','-movflags','+faststart','-t',String(count/fps),tmp])
 renameSync(tmp,out);console.log('Dubbed',out)
}
export function encode(out,pattern,audio,fps,count,start=0,caption='棋谷奇遇'){
 const tmp=out+'.tmp.mp4'
 // The encoder reads the browser render or the finished Cycles frames in order, without interpolation.
 const width=pattern.match(/%0(\d)d/)[1]
 for(let i=start;i<start+count;i++)if(!existsSync(pattern.replace(/%0\dd/,String(i).padStart(+width,'0'))))throw Error('Missing frame '+i)
 ff(['-framerate',String(fps),'-start_number',String(start),'-i',pattern,'-i',audio,'-map','0:v:0','-map','1:a:0',
  '-vf','scale=iw:ih:out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
  '-c:v','libx264','-preset','fast','-crf','17','-threads','3','-g',String(fps*2),'-c:a','aac','-b:a','180k','-ar','48000','-movflags','+faststart',
  '-metadata','title=竹影木灵 · '+caption,'-t',String(count/fps),tmp])
 renameSync(tmp,out);console.log('Video',out)
}
if(import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const file='检查/小虎合声.wav'
 mix(file,7,reelCues,{music:'arrival',bg:.31,water:.29,offset:1.17,fade:1.03})
 if(!process.argv.includes('--sound'))encode('预览/狮虎初遇-Blender实渲.mp4','检查/小虎实渲/shot_%04d.png',file,30,210,1,'狮虎初遇')
}
