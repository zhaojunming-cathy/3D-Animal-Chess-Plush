// Immutable comparison of files supplied by the earlier project, authored
// assets and script outputs. Never writes back to any of the inputs.
import {root,ffmpeg} from '../源码/packages.mjs'
import {cuts,touchNames} from '../源码/score.mjs'
import {existsSync,readFileSync,readdirSync,writeFileSync,realpathSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.chdir(root)
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const purpose='内容比对和改动记录。文件指纹仅表明内容一致，不能代替素材商用或再分发的授权证明。'
const base='验证记录/素材核对.json'
const validate=record=>{
 assert.equal(record.purpose,purpose)
 assert.equal(record.unchanged,66)
 assert.equal(record.mixes,27)
 assert.equal(record.sounds,69)
 assert.equal(record.files.filter(x=>x.measurement).length,record.sounds)
 assert.equal(record.files.filter(x=>x.unchanged).length,record.unchanged)
 assert.equal(record.files.filter(x=>x.recreated).length,record.mixes)
 const seen=new Set()
 for(const x of record.files){
    assert.ok(!seen.has(x.file)&&!x.file.includes('..')&&/^(素材|美术|声音)\//.test(x.file))
    seen.add(x.file)
    assert.equal(hash(x.file),x.sha256,x.file)
    if(x.unchanged)assert.ok(x.previous&&x.sourceHash===x.sha256)
    if(x.measurement)assert.ok(x.measurement.seconds>0&&x.measurement.peakDb>-85&&x.measurement.peakDb<=0)
    if(x.recreated)assert.ok(x.origin&&x.end>x.start&&x.start>=0&&x.copyHash===x.sha256)
 }
 for(const x of record.files)if(x.origin)assert.ok(seen.has(x.origin))
 for(const part of ['素材','声音','美术']){
    for(const rel of readdirSync(part,{recursive:true,withFileTypes:true})){
       if(!rel.isFile()||!/\.(?:mp3|wav|glb|blend|jpg|png|bin|svg)$/i.test(rel.name)||rel.name.startsWith('.'))continue
       const file=join(rel.parentPath,rel.name).replaceAll('\\','/')
       assert.ok(seen.has(file),'未登记 '+file)
    }
 }
 console.log('PASS',seen.size,'files,',record.unchanged,'exact prior matches,',record.mixes,'independent remixes,',record.sounds,'in-game sounds')
}
if(process.argv[2]==='--check'){
 assert.ok(existsSync(base),'请先生成验证记录')
 validate(JSON.parse(readFileSync(base,'utf8')))
 process.exit(0)
}
if(!process.argv[2]||!process.argv[3])throw Error('请提供原版工程目录和独立重建音效的工作目录，或使用 --check 验证清单。')
const prev=realpathSync(resolve(process.argv[2])),mixed=realpathSync(resolve(process.argv[3]))
assert.ok(prev!==realpathSync(root)&&mixed!==realpathSync(root)&&prev!==mixed)
const files=[],all={purpose,previousProject:'竹影木灵-山间棋谷',unchanged:0,mixes:0,sounds:0,files}
function add(file,category,extra={}){
 const row={file,category,sha256:hash(file),...extra}
 files.push(row)
 return row
}
function reuse(file,category,previous=file){
 const row=add(file,category,{previous,sourceHash:hash(join(prev,previous)),unchanged:true})
 assert.equal(row.sha256,row.sourceHash,file)
 all.unchanged++
 return row
}
function sound(row){
 // Decode completely. The rate and volume below are for the validation
 // downmix only. The original audio and playback settings remain unchanged.
 const data=execFileSync(ffmpeg,['-nostdin','-xerror','-v','error','-threads','1','-i',row.file,'-map','0:a:0','-vn','-ar','16000','-ac','1','-f','s16le','pipe:1'],{maxBuffer:12*1024*1024})
 assert.ok(data.length>160&&data.length%2===0,row.file)
 let peak=0
 for(let i=0;i<data.length;i+=2)peak=Math.max(peak,Math.abs(data.readInt16LE(i)))
 assert.ok(peak>1,row.file+' 为静音')
 row.measurement={seconds:data.length/32000,peakDb:+(20*Math.log10(peak/32768)).toFixed(2),format:'16000 Hz · mono · s16le'}
 all.sounds++
}
const list=(dir,re)=>readdirSync(dir).filter(n=>!n.startsWith('.')&&re.test(n)).sort().map(f=>dir+'/'+f)
for(const f of list('素材',/^(?!灵眸).*\.glb$/))reuse(f,'木雕原型')
for(const f of list('素材/关节',/\.glb$/))reuse(f,'带关节的原型')
for(const f of list('素材',/\.(jpg|png|bin)$/))reuse(f,'背景、头像与光照')
for(let i=0;i<24;i++)sound(reuse('素材/effect-'+i+'.mp3','对局声音'))
for(const n of touchNames)sound(reuse('素材/触碰/'+n+'.wav','互动声音'))
for(const dir of ['藏兽蛋','搭档道具'])for(const f of list('美术/'+dir,/\.glb$/))reuse(f,'蛋和蝴蝶',f.replace('美术/','动画/'))
const previous='沙盘/青岚溪谷.blend'
add('美术/青岚溪谷.blend','原沙盘另存，已整理内嵌贴图路径',{previous,sourceHash:hash(join(prev,previous))})
for(const f of list('声音/原始',/\.wav$/)){
 const row=add(f,'本次新增的音频原料')
 assert.equal(hash(join(mixed,f)),row.sha256)
}
for(const [name,key,start,end,gainDb,tempo=1] of cuts){
 const file='声音/音效/'+name+'.mp3'
 const row=add(file,'游戏剪辑',{origin:'声音/原始/'+key+'.wav',start,end,gainDb,tempo,recreated:true,copyHash:hash(join(mixed,file))})
 assert.equal(row.copyHash,row.sha256,file)
 all.mixes++
 sound(row)
}
add('素材/棋谷图标.svg','应用图标源图')
add('素材/灵眸.glb','Blender 表情网格导出')
for(const dir of ['会动的八兽','八兽动画'])for(const f of list('美术/'+dir,/\.glb$/))add(f,dir)
for(const f of list('美术',/^(?!青岚溪谷).*\.blend$/))add(f,'本次建立的表情、动作或演出工程')
validate(all)
writeFileSync('检查/素材核对.json',JSON.stringify(all,null,2)+'\n')
