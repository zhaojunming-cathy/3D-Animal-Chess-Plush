// Decode each deliverable all the way to EOF. Record only media properties
// and hashes. The source recordings and temporary audio buffers remain local.
import {root,ffmpeg} from '../源码/packages.mjs'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {reelCues} from '../源码/score.mjs'
import assert from 'node:assert/strict'
process.chdir(root)
const draft=process.argv.includes('--draft')
const rows=[
 ['棋谷奇遇-电脑实机',1280,800,900,'pc-video'],
 ['棋谷奇遇-手机实机',780,1688,900,'phone-video'],
 ['八兽谱-八种绝招',780,1688,696,'album-video'],
 ['狮虎初遇-Blender实渲',1280,720,210,'']
]
let manifest={}
for(let [name,w,h,count,folder] of rows){
  const file='预览/'+name+'.mp4'
  if(draft&&!existsSync(file))continue
  const r=spawnSync(ffmpeg,['-nostdin','-hide_banner','-xerror','-v','info','-nostats','-progress','pipe:1','-threads','2','-i',file,'-map','0:v:0','-map','0:a:0','-af','volumedetect','-f','null','-'],{encoding:'utf8',maxBuffer:12*1024*1024})
  assert.equal(r.status,0,r.error?.message||r.stderr?.slice(-1024))
  const log=r.stderr
  assert.ok(log.includes('Video: h264')&&log.includes('Audio: aac')&&log.includes('yuv420p')&&log.includes('bt709'))
  assert.ok(log.includes('48000 Hz, stereo')&&log.includes(w+'x'+h+' ')&&log.includes('30 fps'))
  const actual=Number([...r.stdout.matchAll(/^frame=\s*(\d+)/gm)].at(-1)[1])
  const rms=Number(log.match(/mean_volume: ([-.0-9]+) dB/)[1])
  const peak=Number(log.match(/max_volume: ([-.0-9]+) dB/)[1])
  assert.ok(rms>-38&&rms< -8&&peak<=0)
  assert.equal(actual,count)
  assert.ok(/progress=end/.test(r.stdout))
  const entry=manifest[name]={file,size:[w,h],frames:actual,fps:30,seconds:actual/30,rmsDb:rms,peakDb:peak,sha256:createHash('sha256').update(readFileSync(file)).digest('hex')}
  const path='检查/'+folder+'/timeline.json'
  if(folder&&existsSync(path)){
     const sheet=JSON.parse(readFileSync(path,'utf8'))
     assert.equal(sheet.length,count)
     assert.ok(sheet.events.every(e=>e.t>=0&&e.t<actual/30&&Number.isInteger(e.id)))
     entry.events=sheet.events.length
     entry.transitions=sheet.records.length
     if(folder!=='album-video'){
        for(const type of ['flip','take','upset'])assert.ok(sheet.records.some(t=>t.phase[1]===type))
     }
  }
  if(!folder)entry.events=reelCues.length
  console.log('PASS',name,actual,'frames',w,h,rms,'dB RMS',peak,'dB peak')
}
if(!draft)assert.equal(Object.keys(manifest).length,4)
writeFileSync('检查/影片检查.json',JSON.stringify(manifest,null,2))
