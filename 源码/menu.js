import {NAMES,TYPE,SHORT,COVER,beats,team,sideName,name,describe,positionName,initial} from './rules.mjs'
import {CHAPTERS,LEVELS,getLevel,goalText,notation,mark} from './levels.mjs'
import {paths} from './paths.mjs'
import {icon,$,tag,face,MODES} from './hud.js'
const stars=(n,big=false)=>'<div aria-label="'+n+' 颗星" class="stars'+(big?' big':'')+'">'+[1,2,3].map(j=>'<svg class="'+(j<=n?'won':'')+'"><use href="#star"/></svg>').join('')+'</div>'
const button=(arg,text,primary=false)=>'<button class="action'+(primary?' strong':'')+'" data-do="'+arg+'">'+text+'</button>'
const dock=(...a)=>'<div class="dock">'+a.join('')+'</div>'
const choice=(act,glyph,title,small,sel=false)=>'<button class="choice'+(sel?' selected':'')+'" data-do="'+act+'">'+icon(glyph)+'<span><b>'+title+'</b><small>'+small+'</small></span>'+icon('arrow')+'</button>'
const tab=(act,label,selected)=>'<button class="tab'+(selected?' selected':'')+'" data-do="'+act+'">'+label+'</button>'
import {onLan,returnSeat} from './link.js'
import {rivals,rivalNames} from './rival.mjs'
import {daily,dayCode} from './daily.mjs'
import {LIMIT,unpack,download} from './checkpoint.mjs'
import {markDaily,trims,rankFor,ranks as rankTitles,xpBars,badges} from './journey.mjs'
function ranks(s,side){
 return '<div class="ranks">'+TYPE.map(k=>{
   const p=side*k,closed=s?.hidden[p]===1,up=s?.board.includes(p)
   const status=side?(up?'在场':closed?'蛋中':'退场'):''
   return '<button data-do="gallery-'+k+'" class="rank'+(status==='退场'?' out':'')+'">'+face(k)+'<b>'+k+' '+SHORT[k]+'</b><em>'+status+'</em></button>'
 }).join('')+'</div>'
}
function miniature(l){
 const cells=l.deal.grid,targets=mark(initial(l.deal),l)
 const rim=s=>'<i>'+s+'</i>'
 let html='<div class="diagram" aria-label="本关开局图">'+rim('')+Array.from('ABCD',rim).join('')
 for(let r=0;r<4;r++){
   html+=rim(r+1)
   for(let x=0;x<4;x++){
      const i=x+4*r,p=cells[i]
      let a=p===9?'<b class="egg">'+icon('egg')+'</b>':p?'<b class="'+(p<0?'jade':'')+'">'+SHORT[Math.abs(p)]+'</b>':''
      let target=targets.includes(i)
      html+='<span class="'+(target?'starred':'')+'">'+a+(target?icon('flag'):'')+'</span>'
   }
 }
 return html+'</div>'
}
const categories={duel:'指定吃子',guard:'守护',trade:'兑子',reach:'护送',sweep:'清场',clean:'无损',pair:'双目标'}
export function menu(read,command){
 const dialog=$('sheet'),body=$('sheetBody')
 let page='',lastFocus,incoming=null,readCount=0
 const rules='<p>两边各有象、狮、虎、豹、狼、狗、猫、鼠各一只。红方先走，每回合只做一件事。</p><p><strong>翻蛋</strong>　选任意一枚蛋，可能翻出对方的棋子。这一手到此结束。</p><p><strong>互动</strong>　按住已经翻开的动物可以摸摸它，不用掉这一步。在「八兽谱」里点耳朵、鼻尖、尾巴和爪子，各有不同反应。</p><p><strong>走棋</strong>　选己方动物，再点爪印或直接拖到相邻格。只走上下左右一格，不能斜走、跳过棋子或踩到蛋上。</p><p><strong>吃子</strong>　小数字可吃大数字，可以跨级。鼠吃象，象不能吃鼠。同级相碰，两枚一起退场。</p>'
 function close(){
    if(dialog.open)dialog.close()
    if(page==='postcard')body.replaceChildren()
    page='';incoming=null;readCount++
    if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true})
    command('closed')
 }
 function show(key,value=0){
    let {level,mode,s,states,progress,pref,back,marks,slots,j,place,difficulty,prize,room,localOK,exhibit}=read()
    if(room){
       if(key==='new'||key==='levels'||key==='goal'||key==='today')key='network'
    }
    let title='',content='',wide=false
    let score=Object.values(progress).reduce((t,o)=>t+o.stars,0)
    let chapter=Number(value)
    page=key;readCount++
    if(key!=='importPreview')incoming=null
    switch(key){
     case 'network':{
        title='同网对战'
        if(room){
           const you=sideName(room.side),waiting=!room.seated
           const status=room.ended?'房间已关闭':room.offline?'连接中断，正在重连':waiting?'等待好友输入房间号':room.quiet?'好友暂时离线':room.again?'等待好友再来一局':room.otherAgain?'好友想再来一局':'两位棋手已到齐'
           content='<div class="tableCode"><small>房间号　·　你是'+you+'</small><b>'+room.code+'</b><span>'+status+'</span></div>'+
             '<div class="opponents">'+[1,-1].map(n=>'<div>'+face(room.avatars[n])+'<b>'+room.names[n]+'</b><small>'+sideName(n)+'</small></div>').join('<i>对</i>')+'</div>'+
             (waiting?'<p class="subtle">请好友扫电脑上同一个二维码，选「好友对战」→「同网对战」，输入上方六位数字。</p>':'<small>同网模式不提供提示和悔棋。短暂断线时，在原标签页中可重新连接。</small>')+
             dock(button(s.result||room.ended?'depart':'leave','离开房间'),button('close','回到棋盘',true))
        }else if(!onLan){
           content='<div class="networkArt">'+icon('network')+'</div><h3 class="textCenter">两台设备，同一局棋</h3><ol class="linkGuide"><li>电脑和手机连到同一个可信的 Wi-Fi。</li>'+
             '<li>电脑上打开游戏包里的「手机扫码与联机」，用手机扫电脑显示的二维码。</li>'+
             '<li>电脑点「本机也玩一局」。两边都选「好友对战」里的「同网对战」，一人开房，另一人输入房间号。</li></ol>'+
             '<small>当前页面是单机版。两人也可以直接在这台设备上轮流下棋。</small>'+dock(button('close','知道了'),button('playmates','同屏对战',true))
        }else{
           const previous=returnSeat()
           content=(previous?choice('reconnect','network','回到房间 '+previous.room,'原设备正在对局中。',true):'')+
             choice('host','house','开一间房','创建六位房间号，你执红先走。')+
             '<p class="subhead">加入好友的房间</p><div class="joinBar"><input id="roomInput" class="roomInput" inputmode="numeric" pattern="[0-9]{6}" autocomplete="off" placeholder="六位房间号" aria-label="六位房间号" maxlength="6">'+button('join','加入',true)+'</div>'+
             '<p id="roomError" role="status"></p><small>两台设备需从同一台电脑的扫码页进入。只在可信的局域网内游玩，电脑与终端要保持开启。对方会看到你的昵称和头像。</small>'
        }
        break
     }
     case 'joining':
        title='同网对战'
        content='<div class="networkArt">'+icon('network')+'</div><p class="textCenter">正在连接棋盘…</p>'+dock(button('close','取消'))
        break
     case 'lost':
        title='房间已结束'
        content='<p>对方已离开，或房间已关闭。'+(s.result?'这局棋谱已经记入棋局簿。':'未完成的对局不计胜负。')+'</p>'+dock(button('depart','回到大厅',true))
        break
     case 'leave':
        title='离开房间？'
        content='<p>双方的连接将会结束。'+(s.result?'本局已记入棋局簿。':'未下完的棋局不会计入胜负或发放奖励。')+'</p>'+dock(button('depart','离开房间'),button('close','留在棋局',true))
        break
     case 'postcard':{
        title='木灵明信片'
        wide=true
        content='<img class="postcardPhoto" alt="当前木灵表演的纪念明信片">'+
          '<small class="textCenter">在手机上也可以长按图片，保存到相册。</small>'+
          dock(button('close','返回'),button('saveImage','保存图片',true))
        break
     }
     case 'rivals':{
        const k=exhibit?.k||3
        title='对阵试演'
        content='<div class="subhead">'+icon('pair')+' 红方派出 '+k+' · '+NAMES[k]+'，选一只青方木灵</div>'+
          '<div class="chooseRival">'+TYPE.map(n=>{
             const equal=k===n,winning=beats(k,-n),rare=(k===1&&n===8||k===8&&n===1)
             return '<button data-do="spar-'+n+'" class="'+(equal?'trade':winning?'attack':'defend')+'">'+face(n)+'<b>'+n+' '+SHORT[n]+'</b><small>'+
               (rare?'鼠吃象':equal?'兑子':winning?'红方吃':'青方吃')+'</small></button>'
          }).join('')+'</div>'+
          '<p class="subtle">这里会演示双方相邻时谁能吃谁。小数字吃大数字，鼠能吃象，同级则一起退场。试演不会改变棋盘和战绩。</p>'+dock(button('close','返回八兽谱',true))
        break
     }
     case 'solo':{
        title='人机对弈'
        const skill=['偶尔会错过吃子的机会，适合熟悉规则。','权衡吃子与逃生，也会预判反击。','推演多个回合，把小鼠能克制大象也算进去。']
        content='<div class="tabs">'+rivals.map((r,i)=>tab('skill-'+i,r,pref.difficulty===i)).join('')+'</div><p class="subtle">'+rivalNames[pref.difficulty]+' · '+skill[pref.difficulty]+'</p>'
        const play=(k,g,t,d)=>'<div class="matchpick">'+choice('play-'+k,g,t,d)+(slots[k]?.moves?.length&&!slots[k].ended?tab('resumeMode-'+k,'续局',true):'')+'</div>'
        content+=play('ai','egg','随机翻蛋','16 枚蛋打乱。红方先手，每次翻蛋或行棋一次。')+
          play('open','sun','明棋对弈','十六只动物全部亮相，直接走棋。')+
          play('lesson','paw','狮虎初遇','跟着提示敲蛋，亲自完成狮子吃虎。')+
          play('welcome','leaf','小鼠惊象','从固定布局开始，红鼠就在青象下方。')+
          '<small>电脑看不到蛋里的棋子。难度只影响新局，续局保留原难度。</small>'
        break
     }
     case 'playmates':{
        title='好友对战'
        content='<div class="subhead">'+icon('pair')+' 两人共用一台设备</div>'
        for(let [key,glyph,t,d] of [['duo','egg','双人翻蛋','一人一手，轮流唤醒混在一起的动物。'],['pair','sun','双人明棋','所有动物直接上场，红方先走。']]){
           content+='<div class="matchpick">'+choice('play-'+key,glyph,t,d)+(slots[key]?.moves?.length&&!slots[key].ended?tab('resumeMode-'+key,'续局',true):'')+'</div>'
        }
        content+='<div class="subhead">'+icon('network')+' 各用一台设备</div>'+choice('network','network','同网对战','同一局域网，房主执红，好友执青。')
        break
     }
     case 'today':{
        const l=level?.daily&&place==='play'?level:daily(),played=j.dates.includes(l.code)
        const stored=slots.daily,resume=stored?.code===l.code&&!stored.ended&&stored.moves?.length
        const active=level?.daily&&place==='play'&&!s.result
        title='每日一局'
        content='<div class="summary"><small>'+l.code+'　·　连续解开 '+markDaily(j)+' 天</small><h3>'+goalText(l)+'</h3>'+miniature(l)+
          '<p>'+l.story+'</p><p class="kicker">'+l.limit+' 步内完成　·　'+(played?'今日已完成':'首次通关得竹叶')+'</p>'+
          '<small>按设备本地日期每日更新。用提示最多两星，重复通关不再发放奖励。</small></div>'+
          dock(button('close','返回'),button(active?'restart':'daily-new',resume||played?'重新挑战':'开始挑战',!resume),
            ...(resume?[button(active?'close':'daily-resume','继续挑战',true)]:[]))
        break
     }
     case 'honors':{
        const ready=badges.filter(b=>b[3](j)&&!j.claimed.includes(b[0])).length
        title='成就 · '+badges.filter(b=>b[3](j)).length+' / '+badges.length
        content='<div class="balance">'+icon('leaf')+'竹叶 '+j.leaves+'<span></span>'+(ready?button('claimAll','领取全部',true):'<small>达成后可领竹叶</small>')+'</div>'+
          '<div class="badgeGrid">'+badges.map(([k,t,d,ok,n,g])=>{
             const collected=j.claimed.includes(k)
             return '<div class="oneBadge '+(ok(j)?'on':'')+'"><i>'+icon(g)+'</i><div><b>'+t+'</b><small>'+d+'</small></div>'+
             (ok(j)&&!collected?button('claim-'+k,'领 '+n,true):'<em>'+(collected?icon('tick')+' 已领':icon('leaf')+' '+n)+'</em>')+'</div>'
          }).join('')+'</div>'+dock(button('shop','木作铺'),button('close','完成',true))
        break
     }
     case 'shop':{
        title='木作铺'
        content='<div class="balance">'+icon('leaf')+'竹叶 '+j.leaves+'<span></span>'+tab('honors','领取成就',false)+'</div>'+
          '<small>完成对局、每日残局或成就可以获得竹叶。外观只改变画面，解锁后随时换用。</small><div class="shopList">'+
          trims.map(t=>{
             const owned=j.owned.includes(t.id),wear=j.wear===t.id
             return '<div class="woodskin'+(wear?' using':'')+'"><i style="--up:'+t.paint[0]+';--middle:'+t.paint[1]+';--down:'+t.paint[2]+'">'+icon(t.id==='moon'?'star':t.id==='peach'?'paw':t.id==='honey'?'sun':'leaf')+'</i><div><b>'+t.name+'</b><small>'+t.desc+'</small></div>'+
             (wear?'<em>'+icon('tick')+' 使用中</em>':owned?tab('dye-'+t.id,'换上',false):j.leaves<t.price?'<em>'+icon('leaf')+' '+t.price+'</em>':tab('buy-'+t.id,icon('leaf')+' '+t.price,true))+'</div>'
          }).join('')+'</div>'+dock(button('close','完成',true))
        break
     }
     case 'buy':{
        let t=trims.find(t=>t.id===value);if(!t)return
        title='换上'+t.name
        content='<p>'+t.desc+'。</p><div class="balance">'+icon('leaf')+'花费 '+t.price+' 竹叶<span></span><small>还剩 '+(j.leaves-t.price)+' 竹叶</small></div>'+dock(button('shop','先看看'),button('dye-'+t.id,'解锁并使用',true))
        break
     }
     case 'profile':{
        title='棋手档案'
        let lv=rankFor(j.xp),next=xpBars[lv+1],ratio=next?(j.xp-xpBars[lv])/(next-xpBars[lv]):1
        content='<div class="profileTop"><label class="profPic">'+face(j.avatar)+'</label><div><b>'+rankTitles[lv]+'</b><small>成长值 '+j.xp+(next?' / '+next:' · 满级')+'</small><progress value="'+ratio+'" max="1"></progress></div></div>'+
          '<label class="nick">名字<input id="nickname" maxlength="8" value="'+j.nick+'" placeholder="小满" autocomplete="off" spellcheck="false"></label>'+
          '<div class="avatarGrid">'+TYPE.map(k=>'<button data-do="avatar-'+k+'" aria-label="'+NAMES[k]+'头像" aria-pressed="'+(j.avatar===k)+'">'+face(k)+'</button>').join('')+'</div>'+
          '<div class="statistics">'+[['人机对弈',j.games],['胜 / 和 / 负',[j.wins,j.draws,j.lost].join(' / ')],['最高连胜',j.bestWin],['闯关星数',j.stars+' / 54'],['每日通关',j.solved],['收集动物',j.seen.length+' / 8']].map(([a,b])=>'<div><b>'+b+'</b><small>'+a+'</small></div>').join('')+'</div>'+
          '<small>人机统计只含随机翻蛋、明棋对弈。进度保存在此设备的当前浏览器。'+(localOK?'':'本次未能写入浏览器存储。')+'</small>'+
          (place==='home'&&!room?choice('transfer','scroll','存档管理','导出备份 · 在另一台设备上接着玩'):'')+
          dock(button('records','棋局簿'),button('honors','成就'),button('saveProfile','保存',true))
        break
     }
     case 'transfer':{
        title='存档管理'
        content='<div class="profileTop"><label class="profPic">'+face(j.avatar)+'</label><div><b>'+j.nick+'</b><small>'+j.stars+' 颗星 · '+j.leaves+' 竹叶 · '+j.archive.length+' 份棋谱</small></div></div>'+
          '<p>把备份文件保存到自己的手机或电脑。换设备后，打开「棋手档案 → 存档管理」，选择同一个文件。</p>'+
          choice('exportData','scroll','导出到文件','保存头像、战绩、奖励、棋谱和未完成的本地对局。')+
          choice('pickData','new','从文件恢复','先检查备份内容，确认后才会替换进度。')+
          '<input type="file" id="selectBackup" accept=".json,application/json" hidden>'+
          (command('previous')?choice('undoBackup','undo','撤回上次导入','查看导入前的备份，确认后恢复。'):'')+
          '<small>不会上传数据。声音和画质等设置、同网房间不会迁移。备份含未翻开的棋子信息，请妥善保管。</small>'+
          '<small id="backupStatus" class="transferText" role="status"></small>'+dock(button('profile','返回档案',true))
        break
     }
     case 'importPreview':{
        if(!incoming){show('transfer');return}
        title='确认恢复进度'
        const {j:other,slots}=incoming.body
        content='<div class="summary">'+face(other.avatar)+'<h3>'+other.nick+'</h3><p>'+rankTitles[rankFor(other.xp)]+' · '+incoming.date+'</p></div>'+
          '<div class="statistics">'+[['闯关星数',other.stars+' / 54'],['竹叶',other.leaves],['棋谱',other.archive.length],['成就',other.claimed.length],['外观',other.owned.length],['未完棋局',Object.values(slots).filter(r=>!r.ended&&r.moves?.length).length]].map(([a,b])=>'<div><b>'+b+'</b><small>'+a+'</small></div>').join('')+'</div>'+
          '<p>将替换「'+j.nick+'」在这个浏览器中的进度。两个存档不会合并。当前进度会保留一份，直到下一次导入。</p>'+
          '<small id="backupStatus" class="transferText" role="status"></small>'+dock(button('transfer','取消'),button('applyData','确认替换',true))
        break
     }
     case 'records':{
        title='棋局簿'
        content='<small>保留最近 16 局的终局棋谱，点开可逐手播放。</small>'
        if(!j.archive.length)content+='<div class="emptyLog">'+face(3)+'<h3>等你落下第一局</h3><p>下完一整局或挑战一关，就能回来看棋谱。</p></div>'
        content+=j.archive.map((r,i)=>{
            let title=r.mode==='daily'?'每日一局':r.mode==='quest'?getLevel(r.level)?.title:MODES[r.mode]
            let win=r.win===0?'和':r.mode==='duo'||r.mode==='pair'?r.win===1?'红':'青':r.win===r.side?'胜':'负'
            return '<button class="logrow" data-do="recall-'+i+'"><b class="badge '+(win==='负'||win==='青'?'jade':'')+'">'+win+'</b><span>'+title+'<small>'+r.date+' · '+r.moves.length+' 手'+(r.assisted?' · 辅助':'')+'</small></span>'+icon('arrow')+'</button>'
        }).join('')+dock(button('profile','棋手档案'),button('close','返回',true))
        break
     }

     case 'new':
        title='选一局棋'
        content='<small>红方拿圆牌，青方拿方牌。各玩法分别保存进度。</small>'
        if(level)content+=choice('restart','new','重试 · '+level.title,'回到本关的开局位置。')
        for(let [m,g,d] of [
          ['ai','egg','16 枚蛋全部打乱，和'+rivalNames[pref.difficulty]+'轮流翻蛋。'],
          ['lesson','paw','敲开第一枚蛋，跟随狮子熟悉走法。'],
          ['open','sun','双方各八只亮相，直接选子开战。'],
          ['welcome','leaf','固定布局，红鼠紧挨青象，能立即看特写。'],
          ['duo','pair','两人共用一块屏幕，轮流翻蛋和走棋。'],
          ['pair','pair','两人共用一块屏幕，16 枚棋全部明置。']
        ]){
           const saved=slots[m]&&slots[m].moves?.length&&m!==mode&&!slots[m].ended
           content+='<div class="matchpick">'+choice('play-'+m,g,MODES[m]+(m===mode?' · 重开':saved?' · 新开':''),d,mode===m)+(saved?tab('resumeMode-'+m,'续局',true):'')+'</div>'
        }
        content+=dock(button('home','大厅'),button('solo','难度'),button('levels','去闯关',true))
        break
     case 'confirm':
        title='重新开局'
        content='<p>将替换「'+MODES[value]+'」的棋谱。其他对局和关卡星星都会保留。</p>'+dock(button('new','返回'),button('fresh-'+value,'重新开局',true))
        break
     case 'help':
        title='怎么玩'
        content='<p class="kicker">一象 · 二狮 · 三虎 · 四豹<br>五狼 · 六狗 · 七猫 · 八鼠</p>'+ranks(s,0)+rules+'<p><strong>胜负</strong>　令对方全部退场或无棋可动即可获胜。双方同时耗尽、相同局面出现三次，或连续 24 手没有翻蛋和吃子，判为和棋。</p><p><strong>换个角度</strong>　点“视角”切换机位，也可以拖动棋盘外的空白处或用双指拖动棋盘。点头像查看双方的剩余动物。</p><small>' + (room?'同网对局结束后可以在大厅打开八兽谱。':'点动物图标进入八兽谱，查看单只木雕的动作。') + '</small>'+dock(button('close',place==='home'?'知道了':'回到棋盘',true))
        break
     case 'listing':
        title=sideName(value)+' · 余 '+s.counts[value]+' 枚'
        content=ranks(s,+value)+'<small>退场棋子按整副 16 枚来算，残局开始前已经离场的也计在内。'+(room?'':'点动物可以单独看动作。')+'</small>'+dock(button('listing-'+(-value),'看'+sideName(-value)),button('close','返回',true))
        break
     case 'settings':
        title='对局设置'
        function options(name,key,args){return '<div class="line">'+name+'<div class="options">'+args.map(([v,l])=>tab('option-'+key+'-'+v,l,pref[key]===v)).join('')+'</div></div>'}
        content=options('动画速度','speed',[[1,'正常'],[1.5,'1.5 倍'],[2,'2 倍']])+
          options('动作特写','drama',[['first','初遇'],['all','每次'],['fast','精简']])+
          '<small>选「初遇」保留引导和首次狮虎相遇。选「每次」可看所有孵化、吃子和兑子特写。同网对战使用短动画。</small>'+
          options('鼠吃象特写','feature',[[true,'开'],[false,'关']])+
          options('长按摸摸','touch',[[true,'开'],[false,'关']])+
          options('显示等级','labels',[[true,'开'],[false,'关']])+
          options('画质','quality',[['auto','自动'],['low','流畅'],['high','精致']])+
          options('视角','view',[[0,'立体'],[1,'侧看'],[2,'俯视']])+
          options('藏兽蛋','shell',[[0,'山芽'],[1,'溪流'],[2,'松果']])
        content+=level&&place==='play'?'<p class="subtle">当前关卡使用「'+CHAPTERS[level.chapter].name+'」场景。</p>':options('沙盘','season',[[0,'青岚'],[1,'叠山'],[2,'月涧']])
        content+=options('声音','sound',[[true,'开'],[false,'关']])+
          [['music','配乐'],['nature','山水'],['effects','音效']].map(([id,name])=>'<label class="meter"><span>'+name+'</span><input type="range" min="0" max="100" value="'+pref[id]+'" data-vol="'+id+'"><output>'+pref[id]+'%</output></label>').join('')+
          '<small>拖动棋盘外的空白处可以调整角度。外观不影响棋局。</small>'+dock(button('about','关于游戏'),button('close','完成',true))
        break
     case 'about':
        title='竹影木灵'
        content='<div class="summary">'+face(3)+'<h3>棋谷奇遇</h3><p>山间动物棋　·　1.0.0</p></div>'+
          '<p>敲开山芽蛋，和木灵们下一局棋。可以独自闯关，也可以邀请身边的朋友。</p>'+
          '<small>棋谱、设置、头像和成长进度保存在当前浏览器中。清理站点数据会一并清除。同网对战时昵称与对局会发送给同一网络内的房主设备。竹叶只在游戏内使用，无付费入口。</small>'+
          '<p class="subtle">美术制作　Blender<br>实时渲染　Three.js<br>资源解压　fflate</p>'+dock(button('settings','设置'),button('close','知道了',true))
        break
     case 'levels':
        title='十八关 · '+score+'/54 星';wide=true
        if(!Number.isInteger(chapter)||chapter<0||chapter>2)chapter=0
        content='<div class="tabs">'+CHAPTERS.map(({name},i)=>tab('chapter-'+i,name,chapter===i)).join('')+'</div><small>'+CHAPTERS[chapter].intro+'</small>'
        content+='<div class="route route'+chapter+'">'+LEVELS.filter(l=>l.chapter===chapter).map(l=>{
           const k=[8,3,8,2,7,8,6,1,4,4,3,1,8,7,2,5,7,1][l.id-1]
           return '<button data-do="goal-'+l.id+'" class="'+(level===l&&place==='play'?'now':'')+'"><em>'+tag(l.id)+' · '+l.limit+' 步</em>'+face(k)+'<b>'+l.title+'</b><small>'+categories[l.type]+'</small>'+stars(progress[l.id]?.stars||0)+'</button>'
        }).join('')+'</div><small>每关都可直接挑战。步数只计算红方操作，青方每次回应一手。</small>'
        content+=dock(button('close',place==='home'?'返回大厅':'继续下棋'),button('goal-'+(chapter*6+1+Math.max(0,LEVELS.slice(chapter*6,chapter*6+6).findIndex(l=>!progress[l.id]))),'挑战本章',true))
        break
     case 'goal':{
        let l=getLevel(value),n=l.id,p=progress[n],deck=l.deal
        title='第 '+tag(n)+' 关 · '+l.title
        const taken=16-deck.grid.filter(x=>x).length
        const eggs=deck.reserve.map((e,i)=>e?'<span class="'+(e<0?'enemy':'')+'">'+positionName(i)+' '+sideName(team(e))[0]+SHORT[Math.abs(e)]+'</span>':'').join('')
        const hint=level===l&&place==='play'
        content='<div class="summary"><small>'+CHAPTERS[l.chapter].name+' · '+(taken?'残局，已有 '+taken+' 枚退场':'双方各八枚')+'</small><h3>'+goalText(l)+'</h3>'+miniature(l)+'<p>'+l.story+'</p><p class="kicker">'+l.limit+' 步内完成 · '+paths[n-1].length+' 步三星</p>'
        if(eggs)content+='<small>本关的蛋位置固定</small><div class="eggs">'+eggs+'</div>'
        content+='<small>不使用走法提示，达成步数目标即可拿三星。使用提示最多两星。</small>'
        if(p)content+='<p>最佳 '+p.turns+' 步</p>'+stars(p.stars)
        if(hint)content+='<p class="subtle">'+l.clue+'</p>'
        const pending=slots['quest'+n]
        const resume=!hint&&!pending?.ended&&pending?.moves?.length
        content+='</div>'+dock(button('chapter-'+l.chapter,'选关'),
          ...(hint?[button('restart','重试')]:resume?[button('level-'+n,'重试')]:[]),
          button(hint?'close':(resume?'continue-':'level-')+n,hint?'返回对局':resume?'继续挑战':'开始挑战',true))
        break
     }
     case 'log':
        title=level?'关卡棋谱':'本局棋谱'
        content=room&&!s.result?'<small>这里显示打开时的棋谱。对局结束后可以逐手回放。</small>':'<small>点任意一手查看当时的棋盘。复盘不会改变当前进度。</small>'
        content+=states.map(({last:m,ply},i)=>'<button class="logrow" '+(room&&!s.result?'disabled':'data-do="review-'+i+'"')+'><b class="badge '+(m?.who<0?'jade':'')+'">'+i+'</b><span>'+(m?sideName(m.who)+' · '+describe(m):'开局棋盘')+'<small>'+(m?notation(m):'A1 在左上角，D4 在右下角')+'</small></span>'+icon('arrow')+'</button>').reverse().join('')
        content+=dock(button('close','回到棋局',true))
        break
     case 'end':{
        if(!s?.result)return
        const {win,why}=s.result,local=mode==='duo'||mode==='pair',won=win===(room?.side??1)
        title=level?won?'闯关成功':'再试一次':!win?'旗鼓相当':local?sideName(win)+'获胜':won?'你赢啦':'惜败一局'
        const n=level?.id
        let note=level?'红方用了 '+Math.ceil(s.ply/2)+' 步'+(won?level.daily?' · 每日挑战达成':' · 本关最佳 '+progress[n]?.turns+' 步':' · '+(level.clue||'再想想其他走法')):'共 '+s.ply+' 手 · 红方剩 '+s.counts[1]+' 枚 · 青方剩 '+s.counts[-1]+' 枚'
        content='<div class="summary">'+face(Math.abs(s.last?.actor||8))+(level&&won?stars(marks,true):'')+'<h3>'+(level?level.title:MODES[mode])+'</h3><p>'+why+'</p><small>'+note+'</small></div>'
        if(prize&&(prize.leaves||prize.xp))content+='<div class="earned">'+icon('leaf')+'竹叶 +'+prize.leaves+'<span></span>'+icon('rise')+'成长值 +'+prize.xp+'</div>'
        else if(level&&won)content+='<p class="subtle textCenter">已记录本局，重复成绩不再发放竹叶。</p>'
        const forward=level&&won&&!level.daily&&n!==18
        content+=dock(button(room?'depart':'home','大厅'),button('log','棋谱'),...(room?.ended?[]:[button(room?'rematch':'restart',room?.again?'等好友':room?.otherAgain?'接受再战':'再来一局',!forward)]),
          ...(forward?[button('goal-'+(n+1),'下一关',true)]:[]))
        break
     }
     default:return
    }
    $('sheetTitle').textContent=title
    dialog.classList.toggle('wide',wide)
    body.innerHTML=content;body.scrollTop=0
    dialog.classList.toggle('printSheet',key==='postcard')
    if(key==='postcard'){
       const image=body.querySelector('img')
       image.src=value.image
       image.dataset.title=value.name
    }
    if(!dialog.open){
       lastFocus=document.activeElement
       command('opened')
       dialog.showModal()
    }
    $('dismiss').focus({preventScroll:true})
 }
 $('dismiss').onclick=close
 const report=msg=>{
    const n=$('backupStatus')
    if(n){n.textContent=msg;n.scrollIntoView({block:'nearest'})}
 }
 body.addEventListener('change',async e=>{
   const file=e.target.id==='selectBackup'&&e.target.files?.[0]
   if(!file||page!=='transfer')return
   e.target.value=''
   if(file.size>LIMIT)return report('请选择小于 1 MB 的棋谷存档')
   const ticket=++readCount
   try{
     const text=await file.text()
     if(ticket!==readCount||page!=='transfer')return
     incoming=unpack(text);show('importPreview')
   }catch(err){if(ticket===readCount)report(err?.name==='Error'?err.message:'文件读取失败，原存档已保留')}
 })
 body.addEventListener('input',e=>{
   let n=e.target
   if(n.id==='roomInput')n.value=n.value.replace(/[^0-9]/g,'').slice(0,6)
   if(n.dataset.vol){
     n.nextElementSibling.value=n.value+'%'
     command('option',n.dataset.vol,+n.value)
   }
 })
 body.addEventListener('keydown',e=>{
   if(e.key==='Enter'&&e.target.id==='roomInput')body.querySelector('[data-do=join]').click()
   if(e.key==='Enter'&&e.target.id==='nickname'&&!e.isComposing)body.querySelector('[data-do=saveProfile]').click()
 })
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
 dialog.addEventListener('click',e=>{
    if(e.target===dialog){close();return}
    const code=e.target.closest('button[data-do]')?.dataset.do
    if(!code)return
    if(code==='close'){close();return}
    const split=code.indexOf('-'),key=split<0?code:code.slice(0,split),arg=code.slice(split+1)
    const stick=(target,...args)=>{const y=body.scrollTop;show(target,...args);body.scrollTop=y}
    if(['profile','honors','shop','records','today','network','solo','playmates','about','leave'].includes(key))return show(key)
    if(key==='join'||key==='host'||key==='reconnect'){
       const num=$('roomInput')?.value.trim()
       if(key==='join'&&!/^\d{6}$/.test(num)){$('roomError').textContent='请填入好友的六位房间号';$('roomInput').focus();return}
       command('connect',key==='join'?'join':key==='host'?'create':'sync',num);return
    }
    if(key==='saveImage'){
       const image=body.querySelector('img.postcardPhoto'),a=document.createElement('a')
       a.href=image.src;a.download=image.dataset.title
       a.hidden=true;body.append(a)
       try{a.click()}finally{a.remove()}
       return
    }
    if(key==='transfer')return show('transfer')
    if(key==='exportData'){
       const text=command('backup')
       if(!text)return report('存档检查失败，原进度已保留。')
       try{download(new Blob([text],{type:'application/json'}),'棋谷存档-'+dayCode()+'.json');report('请选择保存位置，或在浏览器下载列表中查看文件。')}
       catch{report('浏览器未允许下载，请更换浏览器重试')}
       return
    }
    if(key==='pickData'){$('selectBackup').click();return}
    if(key==='undoBackup'){
       incoming=command('undoBackup')
       return incoming?show('importPreview'):report('没有可用的上次备份')
    }
    if(key==='applyData'){
       if(incoming&&command('import',incoming.body)){close();return}
       report('未能保存到本机，原进度已保留。请检查浏览器的可用空间。')
       return
    }
    if(key==='buy')return show('buy',arg)
    if(key==='claim'||key==='claimAll'||key==='dye'){command(key,arg);return stick(key==='dye'?'shop':'honors')}
    if(key==='skill'){command('option','difficulty',+arg);return show('solo')}
    if(key==='avatar'){
       for(const b of body.querySelectorAll('.avatarGrid button'))b.setAttribute('aria-pressed',String(b.dataset.do===code))
       body.querySelector('.profPic').innerHTML=face(+arg)
       command('press');return
    }
    if(key==='saveProfile'){
       const txt=$('nickname').value,avatar=body.querySelector('.avatarGrid [aria-pressed=true]').dataset.do.slice(7)
       close();return command('pen',txt,avatar)
    }
    if(key==='gallery'&&read().room){show('network');return}
    if(key==='chapter')return show('levels',+arg)
    if(['log','new','settings','help','goal','listing','confirm'].includes(key))return show(key,+arg)
    if(key==='levels')return show(key,read().level?.chapter||0)
    if(key==='option'){
      const [p,v]=arg.split('-')
      command('option',p,['true','false'].includes(v)?v==='true':isNaN(+v)?v:+v)
      return stick('settings')
    }
    if(key==='play'&&read().slots[arg]?.moves?.length&&!read().slots[arg].ended)return show('confirm',arg)
    close()
    command(key==='fresh'?'play':key,arg)
 })
 return {show,close,get page(){return page}}
}
