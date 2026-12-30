// Record exactly the checked artifacts. Run after test:release, test:art,
// test:preview, test:movies, test:recovery and two test:balance seeds.
import {root} from '../源码/packages.mjs'
import {mkdirSync,readdirSync,readFileSync,writeFileSync,copyFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.chdir(root)
const output='验证记录'
const dir='检查/'+(process.env.VALLEY_TEST_RUN||'验收')
const load=f=>JSON.parse(readFileSync(f,'utf8'))
const hash=(...paths)=>{
 const h=createHash('sha256')
 for(const path of paths)h.update(readFileSync(path))
 return h.digest('hex')
}
const app='竹影木灵-棋谷奇遇.html',site='网页发行/index.html',film='检查/film.html'
const tested=load(dir+'/rules-art-interaction-network-shipping-wide.json')
assert.ok(tested.length===35&&tested.every(t=>t.passed))
const builds={game:hash(app),web:hash(site),fixture:hash(film)}
for(const row of tested){
 if(row.bundle){
    const kind=['工具/数据流实测.mjs','工具/离线验收.mjs'].includes(row.source)?'web':
      row.group==='shipping'||row.source==='源码/test-phone.mjs'?'game':'fixture'
    assert.equal(row.bundle,builds[kind],row.label+' · 请重新验证最新构建')
    row.build=kind
 }else if(row.group==='rules')row.engine='node'
 else if(row.source.endsWith('bundle.mjs'))row.engine='node'
}
const balance=['难度对弈-735101','难度对弈-918273'].map(n=>load('检查/'+n+'.json'))
for(const t of balance){
 assert.equal(t.source,hash('源码/rules.mjs','源码/mind.mjs','源码/rival.mjs'))
 assert.equal(t.table.length,3)
 assert.ok(t.table.every(row=>row.n===96&&row.points>.5))
}
const pair=balance[0].table.map((v,i)=>{
 const w=balance[1].table[i]
 assert.equal(v.name,w.name)
 return {match:v.name,played:v.n+w.n,won:v.w+w.w,drawn:v.d+w.d,lost:v.l+w.l,plies:v.plies+w.plies}
})
const art=load('检查/全部模型检查.json')
assert.equal(Object.keys(art).length,20)
assert.ok(Object.values(art).every(t=>!t.errors&&!t.warnings))
const native=load('检查/原生工程检查.json')
assert.equal(Object.keys(native).length,4)
assert.ok(Object.values(native).every(t=>t.missing.length===0))
const actors=load('检查/动作往返.json')
const pose=load('检查/工程确认.json')
const round=load('检查/回传摘要.json')
assert.ok(Object.values(actors).every(r=>!r.errors&&!r.warnings&&r.checked>0))
assert.ok(!round.different&&round.editCheck==='pass')
assert.ok(pose.frames===47&&!pose.errorCount&&!pose.absent.length)
const restore=load('检查/设备恢复-chromium.json')
assert.equal(restore.game,builds.game)
assert.ok(restore.items.length===6)
const v=load('检查/影片检查.json')
assert.equal(Object.keys(v).length,4)
for(const row of Object.values(v))assert.equal(row.sha256,hash(row.file))
const preview=load('检查/作品页验收.json')
const theatre=load('检查/表演台验收-chromium.json')
assert.ok(preview.videos===4&&theatre.clips===8&&theatre.playable)
const tests={artifacts:builds,results:tested}
const reviewed=[
 'GLB','全部模型检查','原生工程检查','动作往返','工程确认','回传摘要',
 '设备恢复-chromium','难度对弈-735101','难度对弈-918273','影片检查','作品页验收','表演台验收-chromium'
]
// Extra checks are available when an independent build, earlier release or
// graphics stress run was supplied. Reject stale evidence if present.
if(existsSync('检查/素材核对.json')){
 const ledger=load('检查/素材核对.json')
 assert.ok(ledger.unchanged===66&&ledger.mixes===27&&ledger.sounds===69)
 for(const asset of ledger.files)assert.equal(hash(asset.file),asset.sha256,asset.file)
 reviewed.push('素材核对')
}
if(existsSync('检查/美术对照.json')){
 const compare=load('检查/美术对照.json')
 assert.ok(compare.models===16&&compare.reports.length===5)
 for(const [path,digest] of Object.entries(compare.files))assert.equal(hash(path),digest,path)
 reviewed.push('美术对照')
}
if(existsSync('检查/原生单帧.json')){
 const rgb=load('检查/原生单帧.json')
 assert.equal(rgb.frame,80)
 assert.equal(rgb.blender,hash('美术/狮虎初遇.blend'))
 assert.equal(rgb.png,hash('预览/初遇-受惊.png'))
 assert.equal(rgb.channels,1280*720*3)
 assert.equal(rgb.different,0)
 reviewed.push('原生单帧')
}
if(existsSync('检查/网页升级.json')){
 const upgrade=load('检查/网页升级.json')
 assert.ok(upgrade.pendingBeforeClose&&upgrade.offline&&upgrade.preserved&&upgrade.activeCachesAfterUpgrade===1)
 assert.ok(readdirSync('网页发行').includes(upgrade.programs[1]))
 assert.ok(readdirSync('网页发行').includes(upgrade.assets[1]))
 assert.equal(upgrade.binaryFetches[1],Number(upgrade.assets[0]!==upgrade.assets[1]))
 reviewed.push('网页升级')
}
if(existsSync('检查/场景耐久.json')){
 const stress=load('检查/场景耐久.json')
 assert.equal(stress.bundle,builds.fixture)
 assert.ok(stress.cycles>=72&&!stress.errors.length)
 assert.deepEqual(stress.series.at(-1).counts,stress.series.at(-2).counts)
 reviewed.push('场景耐久')
}
for(const engine of ['chromium','webkit','firefox']){
 if(engine!=='chromium'&&existsSync('检查/设备恢复-'+engine+'.json')){
    const data=load('检查/设备恢复-'+engine+'.json')
    assert.equal(data.game,builds.game)
    assert.ok(data.items.length>=5)
    reviewed.push('设备恢复-'+engine)
 }
 const label='离线续局-'+engine
 if(existsSync('检查/'+label+'.json')){
    const e=load('检查/'+label+'.json')
    assert.equal(e.web,builds.web)
    assert.equal(e.engine,engine)
    assert.equal(e.input,'touch')
    assert.ok(e.manifest==='standalone'&&e.cached===8&&e.binaryDownloads===1&&e.offlinePageRequests===0&&e.resume&&e.continued&&e.daily)
    reviewed.push(label)
 }
 const start='首次点按-'+engine
 if(existsSync('检查/'+start+'.json')){
    const q=load('检查/'+start+'.json')
    assert.equal(q.game,builds.game)
    assert.equal(q.engine,engine)
    assert.deepEqual(q.trials.map(t=>t.entry),['menu','lesson','grid'])
    assert.ok(q.trials.every(t=>t.presses===1&&t.beds===2&&t.effects>0&&(t.entry==='grid'||t.clicks===1)))
    reviewed.push(start)
 }
 const cross='互联验收-'+engine
 if(existsSync('检查/'+cross+'.json')){
    const pair=load('检查/'+cross+'.json')
    for(const [file,digest] of Object.entries(pair.verified))assert.equal(hash(file),digest)
    assert.ok(pair.production&&pair.loopback&&pair.host==='chromium'&&pair.guest===engine)
    assert.deepEqual(pair.summaries,[0,1,2,2,3,4])
    assert.ok(pair.comparedCells===96&&pair.sameTabRestored&&pair.missedUpdate&&pair.continued&&pair.seatCleared&&!pair.errors.length)
    reviewed.push(cross)
 }
 const tag='试跑验收-'+engine
 if(!existsSync('检查/'+tag+'.json'))continue
 const check=load('检查/'+tag+'.json')
 assert.equal(check.build,builds.game)
 assert.equal(check.engine,engine)
 assert.equal(check.input,'touch')
 assert.ok(check.flow.length===3&&check.storageIsolated&&check.download)
 reviewed.push(tag)
}
const protect=content=>{
 assert.ok(!content.includes('/Users/')&&!content.includes('/private/tmp/')&&!content.includes('file:///'))
 return content
}
const write=(name,object)=>writeFileSync(output+'/'+name,protect(JSON.stringify(object,null,2))+'\n')
mkdirSync(output,{recursive:true})
write('游戏验收.json',tests)
write('难度汇总.json',pair)
for(let key of reviewed)write(key+'.json',load('检查/'+key+'.json'))
for(let engine of ['webkit','firefox']){
  const file='检查/表演台验收-'+engine+'.json'
  if(existsSync(file)){
     const review=load(file)
     assert.equal(review.engine,engine)
     assert.ok(review.clips===8&&review.values===96&&review.controls&&review.playable&&review.widths.length===11)
     write('表演台验收-'+engine+'.json',review)
  }
}
copyFileSync('检查/闯关路线.md',output+'/闯关路线（含解法）.md')
const paths=[app,'作品预览.html',...readdirSync('网页发行').filter(i=>!i.startsWith('.')).map(i=>'网页发行/'+i),
 ...Object.keys(native).map(i=>'美术/'+i+'.blend'),'美术/狮虎表演台.html',...Object.keys(art),
 ...Object.values(v).map(i=>i.file),'源码/遇见.json','美术/八兽动画/动作清单.json',
 ...readdirSync('预览').filter(n=>/^初遇-.*\.png$/.test(n)).map(i=>'预览/'+i),
 '工具/试跑面板.html','工具/真机试跑.mjs','手机扫码与联机.command','手机扫码与联机.cmd',
 '源码/phone.mjs','源码/rooms.mjs','源码/qrcode.mjs','源码/rules.mjs','源码/mind.mjs','源码/rival.mjs']
writeFileSync(output+'/文件指纹.txt',paths.map(p=>hash(p)+'  '+p).join('\n')+'\n')
console.log('Archived',tested.length,'tests and',paths.length,'hashes. Independent pair results',pair)
