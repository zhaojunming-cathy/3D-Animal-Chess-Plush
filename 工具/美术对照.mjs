// Compare a *separate*, newly built copy against a signed-off project.
// Native .blend files can contain build and packing metadata, so check those
// via the Blender reports. All generated GLBs and runtime data must match.
import {root} from '../源码/packages.mjs'
import {readFileSync,readdirSync,writeFileSync,realpathSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
if(!process.argv[2])throw Error('请指定单独生成的完整工作目录。')
const target=realpathSync(resolve(process.argv[2]))
assert.notEqual(realpathSync(root),target)
process.chdir(root)
const files={}
function check(file){
 const sum=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
 const digest=sum(file)
 assert.equal(digest,sum(resolve(target,file)),file)
 files[file]=digest
}
for(const type of ['会动的八兽','八兽动画']){
 const models=readdirSync('美术/'+type).filter(s=>s.endsWith('.glb')).sort()
 assert.equal(models.length,8)
 for(const f of models)check('美术/'+type+'/'+f)
}
check('美术/八兽动画/动作清单.json')
check('源码/遇见.json')
check('竹影木灵-棋谷奇遇.html')
for(const f of readdirSync('网页发行').filter(n=>/\.(js|html|webmanifest|bin)$/.test(n)))check('网页发行/'+f)
const reports=['工程确认','回传摘要','全部模型检查','动作往返','原生工程检查']
for(const file of reports){
  const name='检查/'+file+'.json',get=p=>JSON.parse(readFileSync(p,'utf8'))
  assert.deepEqual(get(name),get(resolve(target,name)),file)
}
writeFileSync('检查/美术对照.json',JSON.stringify({models:16,files,reports},null,2))
console.log('PASS independent art rebuild. Same 16 GLBs, 5 audits, motion data and runtime files.')
