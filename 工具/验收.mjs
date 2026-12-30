// Local verification. Only private loopback servers are used by these tests.
import {root} from '../源码/packages.mjs'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
process.chdir(root)
const dir='检查/'+(process.env.VALLEY_TEST_RUN||'验收'),report=[],fail=[]
mkdirSync(dir,{recursive:true})
const stamp=()=>new Date().toISOString()
const scripts=[
 ['rules','规则与关卡','源码/test-rules.mjs','--solve'],
 ['rules','每日与存档','工具/规则与存档.mjs'],
 ['rules','击掌对齐','工具/击掌实测.mjs','--verify'],
 ['rules','三星路线','源码/guide.mjs'],
 ['art','角色预览编译','源码/bundle.mjs','--lineup'],
 ['art','表情与网格','工具/验面.mjs'],
 ['interaction','棋盘落点','源码/input-test.mjs'],
 ['interaction','动物操作','源码/test-cast.mjs'],
 ['interaction','通关','源码/test-game.mjs'],
 ['interaction','大厅','工具/大厅.mjs'],
 ['interaction','功能','工具/玩法检查.mjs'],
 ['interaction','外观','工具/外观.mjs'],
 ['interaction','对阵','工具/对阵检查.mjs'],
 ['interaction','绘制统计','工具/溪谷检查.mjs'],
 ['interaction','照片','工具/明信片.mjs'],
 ['network','二维码','源码/test-phone.mjs'],
 ['network','双客户端','工具/联机实测.mjs','--full'],
 ['network','离线','工具/离线验收.mjs'],
 ['network','网页下载','工具/数据流实测.mjs'],
 ['shipping','完整游戏','源码/playtest.mjs'],
 ['shipping','电脑对手','工具/对手实测.mjs'],
 ['shipping','照片下载','工具/明信片.mjs','--production'],
 ['shipping','导出导入','工具/迁移存档.mjs'],
 ['wide','多引擎落点','源码/input-test.mjs'],
 ['wide','网页下载','工具/数据流实测.mjs']
]
const flag=process.argv.slice(2)
const tags=flag.length?flag:[...new Set(scripts.map(s=>s[0]))]
if(tags.some(tag=>!scripts.some(row=>row[0]===tag)))throw Error('Please select rules, art, interaction, network, shipping or wide')
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
const game='竹影木灵-棋谷奇遇.html'
const web=()=>hash('网页发行/index.html')
for(const [group,label,source,...args] of scripts){
 if(!tags.includes(group))continue
 const engines=group==='shipping'?(process.env.ENGINE?[process.env.ENGINE]:['chromium','webkit','firefox']):group==='wide'?['webkit','firefox']:['chromium']
 for(const engine of engines){
   const name=label+'-'+engine,begin=Date.now(),time=stamp()
   process.stdout.write('['+time+'] '+name+' ')
   const r=spawnSync(process.execPath,[resolve(source),...args],{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024,env:{...process.env,ENGINE:engine}})
   const log=(r.stdout||'')+'\n'+(r.stderr||'')+(r.error?.message||'')
   writeFileSync(dir+'/'+name+'.log',log)
   if(r.status!==0)fail.push(name)
   const item={group,label,engine,source,args,time,passed:r.status===0,seconds:(Date.now()-begin)/1000}
   report.push(item)
   if(group!=='rules'&&group!=='art')item.bundle=hash(group==='shipping'||source.endsWith('test-phone.mjs')||source.endsWith('离线验收.mjs')?game:'检查/film.html')
   if(['工具/数据流实测.mjs','工具/离线验收.mjs'].includes(source))item.bundle=web()
   if(source==='工具/明信片.mjs'&&group==='shipping')item.bundle=hash(game)
   console.log(item.passed?'PASS':'FAIL',item.seconds)
   if(!item.passed)console.log(log.slice(-623))
   writeFileSync(dir+'/'+tags.join('-')+'.json',JSON.stringify(report,null,2))
 }
}
if(fail.length){console.log('Failed',fail);process.exitCode=1}
else console.log('All',report.length,'checks passed',tags.join(' '))
