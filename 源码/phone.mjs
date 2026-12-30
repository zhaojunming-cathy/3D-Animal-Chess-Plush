// Only the game and its private room endpoint are available on the local subnet.
import {referee,serveGame} from './rooms.mjs'
import {networkInterfaces} from 'node:os'
import {createServer} from 'node:http'
import {isIPv4} from 'node:net'
import {randomBytes} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import * as zip from 'node:zlib'
import {spawn} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import qr from './qrcode.mjs'
function grayQR(mat){
 const unit=7,pad=4,count=mat.getModuleCount(),d=(count+pad*2)*unit
 const bytes=Buffer.alloc((d+1)*d,255)
 for(let row=0;row<d;row++){
   bytes[row*(d+1)]=0
   let i=Math.floor(row/unit)-pad
   if(i<0||i>=count)continue
   for(let j=0;j<count;j++)if(mat.isDark(i,j)){
     let offset=row*(d+1)+1+(j+pad)*unit
     bytes.fill(0,offset,offset+unit)
   }
 }
 const u32=v=>{let b=Buffer.alloc(4);b.writeUInt32BE(v);return b}
 function chunk(id,content){
   const data=Buffer.concat([Buffer.from(id),content])
   return Buffer.concat([u32(content.length),data,u32(zip.crc32(data))])
 }
 const header=Buffer.concat([u32(d),u32(d),Buffer.from([8,0,0,0,0])])
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zip.deflateSync(bytes)),chunk('IEND',Buffer.alloc(0))])
}
const privateIPv4=ip=>isIPv4(ip)&&/^(?:192\.168|10\.\d+|172\.(?:1[6-9]|2\d|3[01]))\./.test(ip)
const number=ip=>ip.split('.').reduce((n,s)=>(n<<8)+Number(s),0)
const local=ip=>ip==='127.0.0.1'
const pathToken=()=>randomBytes(18).toString('base64url')
const gamePath=fileURLToPath(new URL('../竹影木灵-棋谷奇遇.html',import.meta.url))
function choose(){
 const options=Object.entries(networkInterfaces()).flatMap(([name,addresses])=>addresses.filter(x=>!x.internal&&privateIPv4(x.address)&&!/^(?:utun|bridge|docker|br-|veth|tailscale|zt|tun|tap)/i.test(name)).map(x=>({...x,name})))
 const weight=s=>/^en\d+$/.test(s.name)?Number(s.name.slice(2)):/^wl|wi-?fi/i.test(s.name)?10:20
 return options.sort((a,b)=>weight(a)-weight(b))[0]
}
function listen(server,port,ip){
 return new Promise((resolve,reject)=>{
    const fail=e=>reject(e)
    server.once('error',fail)
    server.listen(port,ip,()=>{server.off('error',fail);resolve(server.address().port)})
 })
}
const challenge=()=>'/'+pathToken()
function reply(res,code,type,data='',extra={}){
 const payload=Buffer.isBuffer(data)?data:Buffer.from(data)
 res.writeHead(code,{'Content-Type':type,'Content-Length':payload.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',...extra})
 res.end(payload)
}
const html='text/html; charset=UTF-8',plain='text/plain; charset=UTF-8'
function statusPage(link,svg,stop,poster){
 const pageName='棋谷奇遇'
 const suggestion='两人对战时，在两台设备上都选「好友对战」→「同网对战」。一人开房，另一人输入六位房间号。'
 return `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>手机扫码 · ${pageName}</title><style>
 *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:linear-gradient(#f8f3de17,#c4e5dc44),#aecdc7 url(data:image/jpeg;base64,${poster}) center/cover;color:#213f37;font:16px/1.55 "PingFang SC",system-ui;text-align:center;padding:22px}
 main{max-width:432px;width:100%;padding:31px 29px 24px;background:#fffaf0f5;border-radius:30px;box-shadow:0 16px 60px #17312738;border:1px solid #fff9ee}
 h1{font:800 31px "Songti SC",serif;color:#224a3e;margin:4px 0 12px;letter-spacing:2px}
 p{margin:7px auto 14px}svg{display:block;margin:0 auto 18px;outline:1px solid #d3e3d7;border:6px solid white;border-radius:20px;max-width:274px;width:100%;height:auto}
 small{display:block;font-size:13px;color:#55726a;line-height:1.68}a,button{color:#25594e;font-size:14px;cursor:pointer;text-decoration:none;font-family:inherit}
 form{display:inline}button{color:#fffef4;background:#246759;border-radius:100px;border:0;padding:10px 22px}footer{margin-top:17px;border-top:1px solid #e0ddc9;padding-top:17px;display:flex;justify-content:space-around;align-items:center;gap:8px;flex-wrap:wrap}strong{font-size:13px;color:#b5552e;letter-spacing:2px}
 .idea{font-size:14px;background:#ebefdf;padding:10px;border-radius:12px}
 @media(max-height:700px){svg{max-width:236px}main{padding:16px 24px}body{padding:12px}footer{margin-top:12px;padding-top:12px}}
 </style></head><body><main><strong>竹影木灵 · 手机扫码</strong><h1>${pageName}</h1>
 <p>手机和电脑 连上同一个 Wi-Fi<br>用相机扫码，在浏览器中打开</p>
 ${svg}
 <p class="idea">${suggestion}</p>
 <small>同网对战请保持电脑和终端开启。<br>只在可信的家庭网络中分享二维码。<br>如连接失败，请检查局域网内设备能否互访。</small>
 <footer><a target="_blank" href="${link}" rel="noreferrer">本机也玩一局</a><form action="${stop}" method="post"><button type="submit">关闭试玩服务</button></form></footer>
 </main></body></html>`
}
export async function openPhone({auto=false,test=false,saveCode=false,film=false}={}){
 const chosen=test?{address:'127.0.0.1',netmask:'255.0.0.0'}:choose()
 if(!chosen)throw new Error('没有找到可用的局域网地址。让电脑先连上家庭 Wi-Fi，再重新打开。')
 const ip=chosen.address,mask=number(chosen.netmask)
 const tables=referee()
 const source=readFileSync(test&&film?new URL('../检查/film.html',import.meta.url):gamePath,'utf8')
 const media=Buffer.from(source.replace('<head>','<head><meta name="valley-peer" content="1">')),body=gzipSync(media,{level:4}),route=challenge(),control=challenge(),stop=challenge()
 let expire=null
 const stopAll=()=>{
   clearTimeout(expire);tables.clear()
   for(const server of [game,admin]){server.close();server.closeIdleConnections?.()}
 }
 const touch=()=>{clearTimeout(expire);expire=setTimeout(()=>{console.log('试玩服务已自动关闭。');stopAll()},2*60*60*1000)}
 const game=createServer((req,res)=>{
   const peer=req.socket.remoteAddress
   if(!isIPv4(peer)||((number(peer)&mask)!==(number(ip)&mask))||req.headers.host!==ip+':'+gamePort)return reply(res,404,plain)
   if(req.url===route+'/room')return serveGame(tables.handle,req,res,reply,touch)
   if(req.url!==route)return reply(res,404,plain)
   if(!['GET','HEAD'].includes(req.method))return reply(res,405,plain)
   const compressed=(req.headers['accept-encoding']||'').includes('gzip')
   touch()
   reply(res,200,html,compressed?body:media,compressed?{'Content-Encoding':'gzip','Vary':'Accept-Encoding'}:{})
 })
 let gamePort
 try{gamePort=await listen(game,test?0:48461,ip)}catch(e){if(e.code!=='EADDRINUSE')throw e;gamePort=await listen(game,0,ip)}
 const link='http://'+ip+':'+gamePort+route
 const mat=qr(0,'M')
 mat.addData(link);mat.make()
 const image=mat.createSvgTag({cellSize:9,margin:36,scalable:true,alt:'同一局域网内扫码打开'+'棋谷奇遇'})
 const poster=readFileSync(new URL('../素材/pond.jpg',import.meta.url)).toString('base64')
 const page=statusPage(link,image,stop,poster)
 const admin=createServer((req,res)=>{
   if(!local(req.socket.remoteAddress)||req.headers.host!=='127.0.0.1:'+adminPort)return reply(res,404,plain)
   if(req.method==='GET'&&req.url===control)return reply(res,200,html,page)
   if(req.method==='POST'&&req.url===stop){
     reply(res,200,html,'<!doctype html><meta charset="utf-8"><title>已关闭</title><p style="font:20px system-ui;text-align:center;padding:64px">手机试玩服务已关闭。单机对局可继续游玩，同网房间已经关闭。</p>')
     console.log('手机试玩已关闭。');stopAll();return
   }
   reply(res,404,plain)
 })
 let adminPort
 try{adminPort=await listen(admin,0,'127.0.0.1')}catch(e){game.close();throw e}
 const localLink='http://127.0.0.1:'+adminPort+control
 touch()
 if(saveCode){
   mkdirSync(new URL('../预览/',import.meta.url),{recursive:true})
   const label='手机扫码'
   if(zip.crc32)writeFileSync(new URL('../预览/'+label+'.png',import.meta.url),grayQR(mat))
   else writeFileSync(new URL('../预览/'+label+'.gif',import.meta.url),Buffer.from(mat.createDataURL(9,36).split(',')[1],'base64'))
   writeFileSync(new URL('../预览/扫码管理.html',import.meta.url),'<!doctype html><meta charset="utf-8"><title>手机试玩</title><meta http-equiv="refresh" content="0;url='+localLink+'"><a href="'+localLink+'">打开试玩管理页</a>')
 }
 if(auto){
   const windows=process.platform==='win32'
   const child=spawn(process.platform==='darwin'?'/usr/bin/open':windows?'explorer.exe':'xdg-open',[localLink],{stdio:'ignore',detached:true})
   child.on('error',()=>console.log('请在电脑浏览器打开上面的管理地址。'));child.unref()
 }
 return {stopAll,link,localLink,stop,route,pixels:mat.getModuleCount(),gamePort}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{
    const run=await openPhone({auto:!process.argv.includes('--quiet'),saveCode:process.argv.includes('--qr')})
    console.log('二维码已备好。请保持终端开启，用同一 Wi-Fi 下的手机扫码。')
    console.log('本机二维码页面  '+run.localLink)
    console.log('手机浏览器地址  '+run.link)
    console.log('按 Control + C 关闭。两小时没有新访问也会自动关闭。')
    for(let sig of ['SIGINT','SIGTERM','SIGHUP'])process.once(sig,run.stopAll)
  }catch(e){console.error(e.message);process.exitCode=1}
}
