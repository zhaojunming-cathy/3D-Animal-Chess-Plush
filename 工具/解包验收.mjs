// Test the extracted archives with no dependencies on the folders where the
// game was authored. Run only against packages you just built with 交付.py.
import {root} from '../源码/packages.mjs'
import {existsSync,readFileSync,readdirSync,mkdtempSync,statSync,writeFileSync} from 'node:fs'
import {join,resolve,dirname,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {launch,fixture} from '../源码/browser.mjs'
process.chdir(root)
const early=process.argv.includes('--early')
const dry=process.argv.includes('--files')
const dev=process.argv.includes('--rebuild')
const base=mkdtempSync(resolve('检查/解包-'))
const group=['竹影木灵-即玩版','竹影木灵-静态网站','竹影木灵-美术包','竹影木灵-完整工程']
const count=early?2:4
const folder=n=>join(base,group[n])
const summary={verified:[],sizes:{},status:[]}
const stamp=(state)=>{console.log('OK',state);summary.status.push(state)}
const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const table=Object.fromEntries(readFileSync(early?'检查/首批校验.txt':'交付/SHA256SUMS.txt','utf8').trim().split('\n').map(s=>s.split('  ').reverse()))
const run=(cmd,args,opts={})=>execFileSync(cmd,args,{stdio:'inherit',encoding:'utf8',...opts})
const extract=String.raw`import sys,pathlib,zipfile,os
p=pathlib.Path(sys.argv[2]).resolve()
with zipfile.ZipFile(sys.argv[1]) as z:
    assert z.testzip() is None
    for m in z.infolist():
        f=(p/m.filename).resolve()
        assert p in f.parents and not m.is_dir()
        assert not any(s.startswith('.') or s in ['node_modules','检查','交付','__pycache__'] for s in m.filename.split('/'))
        z.extract(m,p)
        if f.suffix=='.command': os.chmod(f,0o755)
`
for(let i=0;i<count;i++){
  const label=group[i],path='交付/'+label+'.zip'
  assert.equal(digest(path),table[label+'.zip'])
  run(process.env.PYTHON_BIN||'python3',['-c',extract,path,i===1?folder(1):base])
  stamp(label+' CRC + SHA256')
  summary.verified.push(label)
  summary.sizes[label]=statSync(path).size
}
const local=folder(0),site=folder(1),art=folder(2),source=folder(3)
const game='竹影木灵-棋谷奇遇.html'
const same=(a,b)=>assert.equal(digest(a),digest(b),b)
same(game,join(local,game))
if(process.platform!=='win32')assert.ok(statSync(join(local,'手机扫码与联机.command')).mode&0o111)
for(let file of readdirSync('网页发行'))same(join('网页发行',file),join(site,file))
if(!early){
 for(const scene of ['狮虎初遇','八兽表情工坊','八兽动作室','青岚溪谷']){
    const part='美术/'+scene+'.blend'
    same(part,join(art,part));same(part,join(source,part))
 }
 for(let file of readdirSync('预览').filter(x=>x.endsWith('.mp4')))same('预览/'+file,join(source,'预览',file))
 same(game,join(source,game))
 assert.equal(readdirSync(join(art,'美术','八兽动画')).filter(f=>f.endsWith('.glb')).length,8)
 assert.ok(!existsSync(join(source,'检查'))&&!existsSync(join(source,'node_modules')))
 stamp('Four native scenes, eight animated GLBs and all previews matched')
 // Local links in the art-only archive must resolve independently of the source.
 let linked=0,hashed=0
 const document=(root,name)=>{
    const file=join(root,name)
    const content=readFileSync(file,'utf8')
    for(const entry of content.matchAll(/\[[^\]]*\]\(([^)\n]+?)\)/g)){
       let target=entry[1].split(/[?#]/)[0]
       if(!target||/^https?:\/\//i.test(target))continue
       const full=resolve(dirname(file),decodeURIComponent(target))
       assert.ok(full.startsWith(root+sep)&&existsSync(full),name+' → '+target)
       ++linked
    }
 }
 document(art,'美术/使用说明.md')
 for(const path of ['美术/使用说明.md','README.md','源码/开发说明.md','源码/素材清单.md','验收报告.md'])document(source,path)
 for(const line of readFileSync(join(source,'验证记录/文件指纹.txt'),'utf8').trim().split('\n')){
    const [hash,rel]=line.split('  ')
    assert.equal(digest(join(source,rel)),hash,rel)
    hashed++
 }
 assert.ok(linked>35&&hashed>32)
 stamp(linked+' local documentation links and '+hashed+' shipped fingerprints')
 for(const part of ['狮虎初遇-Blender实渲','八兽谱-八种绝招']){
   same('预览/'+part+'.mp4',join(art,'预览',part+'.mp4'))
 }
 for(const name of ['招手','吸气','侧听','受惊','狮吼','跃起','委屈','和好']){
   const part='预览/初遇-'+name+'.png'
   same(part,join(art,part))
 }
 same('美术/狮虎表演台.html',join(art,'美术/狮虎表演台.html'))
 stamp('Art-only stage, eight selectable frames and two full movies')
 if(existsSync(join(source,'验证记录/素材核对.json'))){
   run(process.execPath,['工具/素材核对.mjs','--check'],{cwd:source})
   stamp('Every original model, sound, icon and visual source matched the material register')
 }
}
const {openPhone}=await import(pathToFileURL(join(local,'源码/phone.mjs')).href)
const server=await openPhone({test:true})
try{
 const scan=await fetch(server.localLink)
 const qr=await scan.text()
 assert.ok(qr.includes(server.link)&&qr.includes('<svg'))
 const body=await fetch(server.link)
 assert.ok(body.ok)
 const gameData=await body.text()
 assert.ok(gameData.includes('<meta name="valley-peer" content="1">'))
 assert.equal(gameData.replace('<meta name="valley-peer" content="1">','').length,readFileSync(game,'utf8').length)
 stamp('Extracted local launcher, game, room flag, QR and loopback-only control')
}finally{server.stopAll()}
if(!dry){
 const b=await launch()
 try{
    const url=pathToFileURL(join(local,game)).href
    const {p,click,errors}=await fixture(b,{w:1280,h:780,film:false,url})
    await click('[data-go=playmates]');await click('[data-do=play-duo]')
    const phase=n=>p.waitForFunction(n=>{const {phase,ply}=document.querySelector('#app').dataset;return phase==='turn'&&Number(ply)===n},n,{timeout:65000})
    await phase(0)
    await click('[data-index="6"]');await phase(1)
    const card=await p.locator('[data-index="6"]').getAttribute('aria-label')
    await p.reload({timeout:120000})
    await click('[data-go=return]');await phase(1)
    assert.equal(card,await p.locator('[data-index="6"]').getAttribute('aria-label'))
    await click('[data-index="7"]');await phase(2)
    assert.deepEqual(errors,[])
    stamp('File-only launch, hatch, reload, saved turn, second player')
 }finally{await b.close()}
 run(process.execPath,['工具/离线验收.mjs'],{env:{...process.env,WEB_ROOT:site}})
 stamp('Extracted offline PWA')
}
if(!early&&dev){
 const env={...process.env}
 const npm=process.platform==='win32'?'npm.cmd':'npm'
 const options={cwd:source,env,shell:process.platform==='win32'}
 run(npm,['ci','--no-audit','--no-fund','--ignore-scripts',...(process.argv.includes('--offline')?['--offline']:[])],options)
 run(npm,['run','build:web'],options)
 same(game,join(source,game))
 for(let file of readdirSync('网页发行').filter(f=>!f.endsWith('.png')))same(join('网页发行',file),join(source,'网页发行',file))
 stamp('Independent npm ci and byte-identical game, PWA code, manifest and assets')
 if(!dry){
    run(npm,['run','test:preview'],options)
    run(npm,['run','test:movies'],options)
    stamp('Extracted local preview and four fully decoded movies')
    run(npm,['run','test:art'],options)
    stamp('Standalone asset validation of unpacked sources')
    run(process.execPath,['工具/真机试跑.mjs'],options)
    assert.ok(existsSync(join(source,'检查/真机试跑',game)))
    stamp('The isolated device test build is reproducible')
 }
}
writeFileSync(resolve('检查',early?'首批解包.json':'成品解包.json'),JSON.stringify(summary,null,2))
console.log('Verified',count,'local release archives',base)
