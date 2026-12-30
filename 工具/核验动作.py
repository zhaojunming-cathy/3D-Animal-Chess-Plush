import bpy, json
from mathutils import Matrix,Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
lab=root/'检查'
key=json.loads((lab/'关键姿态.json').read_text())
idx=json.loads((lab/('复核帧表.json' if (lab/'复核帧表.json').exists() else '工程索引.json')).read_text(encoding='utf-8'))
m=json.loads((root/'美术/八兽动画/动作清单.json').read_text())
cn=dict(zip(list(m['roles']),['一象','二狮','三虎','四豹','五狼','六狗','七猫','八鼠']))
sc=bpy.context.scene
D=bpy.data
assert sc.frame_end==idx['frames'] and sc.render.fps==60
assert len(sc.timeline_markers)==18
assert all(i.packed_file for i in D.images if i.source=='FILE')
rot=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
inv=rot.transposed()
cases=0
by={};err=[];absent=set()
for frame,states in key.items():
   sc.frame_set(int(frame))
   for role,rows in states.items():
      tag=cn[role]
      pivot=D.objects[tag+' · 整体']
      offset=pivot.matrix_world.inverted()
      worst=by.setdefault(role,{'matrix':0,'shape':0,'cases':0})
      for name,(mat,weights) in rows.items():
          ob=D.objects.get(tag+' · '+name)
          if ob is None:
              absent.add(tag+' · '+name)
              continue
          M=offset@ob.matrix_world
          expected=rot@Matrix([mat[s:s+4] for s in range(0,16,4)]).transposed()@inv
          residual=max(abs(M[x][y]-expected[x][y]) for x in range(4) for y in range(4))
          morph=0
          if weights:
              shape=ob.data.shape_keys
              values=[k.value for k in shape.key_blocks][1:]
              assert len(values)==len(weights),(tag,name,len(values),len(weights))
              morph=max(abs(a-b) for a,b in zip(weights,values))
          cases+=1
          worst['matrix']=max(worst['matrix'],residual)
          worst['shape']=max(worst['shape'],morph)
          worst['cases']+=1
          if residual>.00021 or morph>.00021:err.append([frame,role,name,round(residual,6),round(morph,6)])
print('COMPARE',cases,'skipped',len(absent),'errors',len(err),list(absent)[:8],err[:9])
(lab/'工程确认.json').write_text(json.dumps({'byRole':by,'total':cases,'frames':len(key),'absent':list(absent),'errors':err[:100],'errorCount':len(err)},indent=2,ensure_ascii=False))
assert not absent and not err
assert not absent and not err,(len(absent),err[:1])
assert cases>14000 and all(m['shape']<.00021 and m['matrix']<.00021 for m in by.values())
