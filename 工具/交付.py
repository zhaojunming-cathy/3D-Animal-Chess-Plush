"""Create portable game, PWA, art and project archives from a positive file list."""
from pathlib import Path, PurePosixPath
import os, sys, zipfile, hashlib, re
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'交付'
OUT.mkdir(exist_ok=True)
PLAY='竹影木灵-即玩版'
WEB='竹影木灵-静态网站'
ART='竹影木灵-美术包'
SOURCE='竹影木灵-完整工程'
GAME='竹影木灵-棋谷奇遇.html'
LICENCE='第三方许可.txt'
EARLY='--early' in sys.argv
SKIP={'.DS_Store','__pycache__','node_modules','.git','检查','交付','扫码管理.html','手机扫码.png','手机扫码.gif'}
def accepted(file):
    return (file.is_file() and not file.is_symlink() and not any(x in SKIP or x.startswith('.') for x in file.relative_to(ROOT).parts)
        and not re.search(r'\.(blend\d+|pyc|dat|bak|tmp|log|f32|tmp\.mp4)$',file.name,re.I))
def files(paths):
    names=set()
    for name in paths:
        f=ROOT/name
        if f.is_dir():
            names.update(p.relative_to(ROOT).as_posix() for p in f.rglob('*') if accepted(p))
        elif accepted(f):
            names.add(f.relative_to(ROOT).as_posix())
        else:
            raise SystemExit('缺少交付文件  '+str(name))
    return sorted(names)
def phone():
    todo=['源码/phone.mjs']
    done=set()
    while todo:
        key=todo.pop()
        if key in done:continue
        done.add(key)
        path=ROOT/key
        for url in re.findall(r'''from\s*["'](\.[^'"]+\.mjs)['"]''',path.read_text(encoding='utf-8')):
            todo.append((path.parent/url).resolve().relative_to(ROOT).as_posix())
    return sorted(done)
def digest(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda:f.read(1024*1024),b''):
            h.update(block)
    return h.hexdigest()
def pack(group,withFiles):
    entries=files(withFiles)
    assert entries
    path=OUT/(group+'.zip')
    tmp=OUT/('.'+group+'.building')
    actual=set()
    with zipfile.ZipFile(tmp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6,allowZip64=True) as z:
        for name in entries:
            src=ROOT/name
            assert src.stat().st_size>0, name
            dest=group+'/'+name if group!=WEB else name.split('/',1)[-1]
            assert not dest.startswith('/') and '..' not in PurePosixPath(dest).parts
            assert dest.casefold() not in actual
            actual.add(dest.casefold())
            info=zipfile.ZipInfo.from_file(src,dest)
            info.create_system=3
            info.external_attr=(0o100755 if dest.endswith('.command') else 0o100644)<<16
            compressed=src.suffix.lower() in {'.mp4','.jpg','.png','.mp3','.blend','.bin','.wav'}
            z.writestr(info,src.read_bytes(),compress_type=zipfile.ZIP_STORED if compressed else zipfile.ZIP_DEFLATED,compresslevel=6)
    with zipfile.ZipFile(tmp) as z:
        if z.testzip() is not None:raise RuntimeError('CRC 校验失败')
        if len(z.namelist())!=len(entries):raise RuntimeError('文件数不符')
        if group in (SOURCE,PLAY):
            assert z.getinfo(group+'/手机扫码与联机.command').external_attr>>16&0o111
            assert all(group+'/'+p in z.namelist() for p in phone())
        if group==WEB:
            assert 'index.html' in z.namelist() and 'offline.js' in z.namelist()
            assert len([p for p in z.namelist() if p.endswith('.bin')])==1
            assert all('/' not in p for p in z.namelist())
    os.replace(tmp,path)
    print('OK',path.name,len(entries),'files',round(path.stat().st_size/2**20,2),'MiB',flush=True)
    return path
def pack_art():
    art=['美术',LICENCE,'预览/明信片','预览/狮虎初遇-Blender实渲.mp4','预览/八兽谱-八种绝招.mp4']
    art.extend(p for p in (ROOT/'预览').glob('*.png') if not p.name.startswith('手机扫码'))
    return pack(ART,art)
def create():
    if '--art' in sys.argv:
        artwork=pack_art()
        print('SHA-256',digest(artwork))
        return
    desk=[GAME,'手机扫码与联机.command','手机扫码与联机.cmd','素材/pond.jpg','先读我.txt',LICENCE,*phone()]
    archives=[pack(PLAY,desk),pack(WEB,['网页发行',LICENCE])]
    if not EARLY:
        archives.append(pack_art())
        project=desk+['作品预览.html','package.json','package-lock.json','README.md','验收报告.md','工具','源码','声音','素材','美术','预览','网页发行']
        if (ROOT/'验证记录').is_dir():project.append('验证记录')
        archives.append(pack(SOURCE,project))
    sums=''.join(digest(a)+'  '+a.name+'\n' for a in archives)
    checks=ROOT/'检查'/'首批校验.txt' if EARLY else OUT/'SHA256SUMS.txt'
    checks.parent.mkdir(exist_ok=True)
    checks.write_text(sums,encoding='utf-8')
    print('Verified all CRCs and SHA-256',len(archives),flush=True)
if __name__=='__main__':create()
