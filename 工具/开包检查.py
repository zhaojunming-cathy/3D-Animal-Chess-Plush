"""Read-only audit of the four native scenes. No save and no file relinking."""
from pathlib import Path
import bpy, json
root=Path(__file__).resolve().parents[1]
out=root/'检查'
out.mkdir(exist_ok=True)
index={}
for tag in ['青岚溪谷','八兽表情工坊','狮虎初遇','八兽动作室']:
    bpy.ops.wm.open_mainfile(filepath=str(root/'美术'/(tag+'.blend')),load_ui=False,use_scripts=False)
    sc=bpy.context.scene
    d=bpy.data
    missing=[i.name for i in d.images if i.source in {'FILE','SEQUENCE','MOVIE','TILED'} and i.filepath and not i.packed_file]
    missing.extend(i.name for i in d.libraries if not i.packed_file)
    for arr in [d.sounds, d.fonts, d.movieclips]:
        missing.extend(i.name for i in arr if i.filepath and i.filepath!='<builtin>' and not getattr(i,'packed_file',None))
    markers={i.name:i.frame for i in sorted(sc.timeline_markers,key=lambda i:i.frame)}
    row={'scene':sc.name,'fps':sc.render.fps,'end':sc.frame_end,'objects':len(d.objects),'meshes':len(d.meshes),
         'images':len(d.images),'packed':len([i for i in d.images if i.packed_file]),'keys':len(d.shape_keys),
         'actions':len(d.actions),'markers':markers,'missing':missing}
    index[tag]=row
    print('AUDIT',tag,json.dumps({k:v for k,v in row.items() if k!='markers'},ensure_ascii=False))
    assert len(d.meshes)>0 and not missing, (tag,missing)
    if tag=='狮虎初遇':
        assert sc.frame_end==210 and sc.render.fps==30 and sc.camera
        assert sum(1 for f in markers.values() if 1<=f<=210)==14 and 240 in markers.values()
        review=[]
        for frame,who,pose in [(37,'Tiger','Joy'),(79,'Tiger','Surprise'),(85,'Tiger','Fear'),
                               (96,'Lion','Roar'),(111,'Tiger','Fear'),(141,'Tiger','Upset'),(184,'Tiger','Joy')]:
            sc.frame_set(frame)
            v=d.objects[who+'Expression'].data.shape_keys.key_blocks[pose].value
            review.append([frame,who,pose,round(v,4)])
            print('FACE',review[-1])
            assert v>.95,(frame,pose,v)
        row['poses']=review
    if tag=='八兽表情工坊':
        assert sc.frame_end==312 and len(markers)==13 and sc.camera
        assert sum(1 for key in d.shape_keys if 'Fear' in key.key_blocks and 'Joy' in key.key_blocks)>=8
    if tag=='八兽动作室':
        assert sc.frame_end==3105 and sc.render.fps==60 and len(markers)==18 and sc.camera
        assert sorted(markers.values())==sorted(json.loads(sc['片段表']).values())
        labels=['呼吸张望','选中回应','摸头蹭手','挥爪招呼','耳朵轻颤','回头摇尾','山芽破壳','原地跳',
                '向左一格','向右归位','开心庆祝','吃惊','打喷嚏','各显神通','碰个爪','追蝴蝶','吃子占格','招手与受惊']
        starts=json.loads(sc['片段表'])
        audit={'frames':sc.frame_end,'rate':sc.render.fps,'begin':{j:starts[t] for j,t in enumerate(labels)}}
        (out/'复核帧表.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
(out/'原生工程检查.json').write_text(json.dumps(index,ensure_ascii=False,indent=2),encoding='utf-8')
print('PASS',len(index),'native scenes')
