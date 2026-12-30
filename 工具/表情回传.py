"""Sample the two facial rigs from any copy of the native scene. Never save the .blend."""
import bpy, math, json, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
d=bpy.data
sc=bpy.context.scene
out=root/'检查'
out.mkdir(exist_ok=True)
src=root/'源码'/'遇见.json'
take=json.loads(src.read_text(encoding='utf-8'))
moods=('Joy','Curious','Drowsy','Proud','Puff','Surprise','Fear','Upset','Roar','Blink','Laugh','Listen')
actors=('Lion','Tiger')
fps=take['fps']
total=take['last']
if abs(sc.render.fps/sc.render.fps_base-fps)>.001 or sc.frame_start>1 or sc.frame_end<total:
    raise ValueError('需要 30 fps，并包含第 1 至 210 帧')
faces={name:d.objects[name+'Expression'].data.shape_keys for name in actors}
for obj in faces.values():
    if any(key not in obj.key_blocks for key in moods):raise ValueError('表情键名与原生工程不一致')
def clamped(n):
    if not math.isfinite(n):raise ValueError('出现无效权重')
    return round(max(0.0,min(1.0,n)),5)
def sample():
    samples={name:{key:[] for key in moods} for name in actors}
    for frame in range(1,total+1):
        sc.frame_set(frame)
        for who,rig in faces.items():
            for key in moods:
                w=rig.key_blocks[key]
                samples[who][key].append(clamped(0 if w.mute else w.value))
    return samples
def differences(values):
    changed=[];peak=0.
    for who,track in values.items():
        for key,samples in track.items():
            assert len(samples)==len(take[who][key])==total
            off=[abs(a-b) for a,b in zip(take[who][key],samples)]
            peak=max(peak,max(off))
            changed.extend([who,key,i+1] for i,x in enumerate(off) if x>1.1e-5)
    return changed,peak
samples=sample()
changed,peak=differences(samples)
summary={'actors':len(actors),'channels':len(moods),'samples':len(actors)*len(moods)*total,
         'different':len(changed),'peak':round(peak,6),'first':changed[:8]}
print('FACE SYNC',json.dumps(summary,ensure_ascii=False))
if '--test' in argv:
    assert not changed,summary
    # Edit an in-memory duplicate key and confirm a real Blender evaluation reads it.
    # The scene is never saved and the output candidate remains the original motion.
    sc.frame_set(37)
    key=faces['Tiger'].key_blocks['Joy'];old=key.value
    target=.316 if old>.5 else .834
    key.value=target;key.keyframe_insert(data_path='value',frame=37)
    sc.frame_set(1);sc.frame_set(37)
    assert abs(key.value-target)<.0001 and abs(old-key.value)>.1
    altered=sample()
    assert abs(altered['Tiger']['Joy'][36]-target)<.0001
    assert altered['Lion']==samples['Lion']
    assert all(altered['Tiger'][k]==samples['Tiger'][k] for k in moods if k!='Joy')
    summary['editCheck']='pass'
    print('PASS isolated Tiger.Joy change at frame 37')
for who,track in samples.items():
    for key,values in track.items():take[who][key]=values
(out/'表情回传.json').write_text(json.dumps(take,separators=(',',':')),encoding='utf-8')
(out/'回传摘要.json').write_text(json.dumps(summary,indent=2,ensure_ascii=False),encoding='utf-8')
