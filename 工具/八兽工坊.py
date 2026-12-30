"""Export eight editable character rigs. Stock joint hierarchies are retained for play."""
from pathlib import Path
import sys,math,bpy,bmesh
here=Path(__file__).resolve().parent;sys.path.insert(0,str(here))
from 表演工坊 import root,cast,remove,arrange,folder,face_mask,spec,export_mask,shader,stage,render,Vector,Matrix,args
from math import sqrt,exp
path=root/'美术'/'会动的八兽';path.mkdir(exist_ok=True)
kinds=['Elephant','Lion','Tiger','Leopard','Wolf','Dog','Cat','Mouse']
names=['一象','二狮','三虎','四豹','五狼','六狗','七猫','八鼠']
# All measurements are taken in the local head space of the original carvings.
anchors={'Elephant':(11.49,4.0,1.01),'Leopard':(12.33,3.67,1.01),'Wolf':(11.81,3.55,1.0),'Dog':(12.76,4.27,1),'Cat':(12.64,4.06,1.0),'Mouse':(11.92,7.43,.921)}
def prepare(n):
    main=bpy.data.objects[n]
    head=next(o for o in main.children_recursive if o.name.replace('.','')==n+'Head')
    base=next(o for o in head.children if o.type=='MESH' and 'Head' in o.name)
    for v in list(head.children):
        if v.name in ('BrowL','BrowR','EyeL','EyeR'):remove(v)
    # Hide the glued-on arcs on the mouse and the fixed brow inlays on the wolf.
    if n in ('Mouse','Wolf','Leopard'):
        m=head.matrix_world.inverted()@base.matrix_world
        for vert in base.data.vertices:vert.select=False
        delete=set()
        for p in base.data.polygons:
            p.select=False
            mat=base.data.materials[p.material_index].name.split('.')[0]
            if mat!='Ink':continue
            centre=m@p.center*25
            if (n=='Mouse' and centre.z>4.1 and abs(centre.x)>6.9) or (n=='Leopard' and centre.z>8.0) or n=='Wolf':
                delete.update(p.vertices)
        print('Old brows',n,len(delete))
        bpy.ops.object.select_all(action='DESELECT')
        bpy.context.view_layer.objects.active=base;base.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='DESELECT')
        bm=bmesh.from_edit_mesh(base.data)
        erase=[v for v in bm.verts if v.index in delete]
        bmesh.ops.delete(bm,geom=erase,context='VERTS')
        bmesh.update_edit_mesh(base.data);bpy.ops.object.mode_set(mode='OBJECT')
    bpy.context.view_layer.update()
    x,z,mult=anchors[n]
    face=face_mask(n,head,base,25,eyesOnly=True,anchors={s:(s*x,z,mult) for s in (-1,1)})
    face.parent=head
    if n!='Elephant':
        mouth(n,base,head)
        for ch in head.children_recursive:
            if ch.type=='MESH' and ('Tongue' in ch.name or 'Tongue' in ch.parent.name):mouth(n,ch,head,True)
    return main
def mouth(n,ob,head,tongue=False):
    ox,oz,rx,rz={'Mouse':(0,-4.73,6.68,6.36),'Cat':(0,-6.13,5.48,5.21),'Wolf':(0,-7.20,6.85,7.03),'Dog':(0,-7.13,7.0,7.31),'Leopard':(0,-5.36,7.68,2.32)}[n]
    m=head.matrix_world.inverted()@ob.matrix_world;inv=m.inverted()
    if not ob.data.shape_keys:ob.shape_key_add(name='Basis',from_mix=False)
    # The leopard has two narrow inlaid smile lines. Keep their measured corner
    # weights separate from the open muzzles on the cat, mouse, wolf and dog.
    shapes=[('LipRound',.67,.786,-.015,-.19),('LipSmall',.77,.375,.024,1.156),
            ('LipFrown',.88,.517,-.232,.66),('LipWide',1.045,1.055,.163,-.53)]
    if n=='Leopard':
        shapes[:3]=[('LipRound',.58,1.0,-.03,-.54),('LipSmall',.73,1.0,.024,1.034),
                    ('LipFrown',.833,1.0,-.374,.043)]
    for key,w,h,bend,shift in shapes:
        block=ob.shape_key_add(name=key,from_mix=False)
        for i,v in enumerate(ob.data.vertices):
            p=m@v.co*25;x,y,z=p
            if y> -12.5:continue
            u=x/rx;q=(z-oz)/rz
            if n=='Leopard':
                a=min(1,max(0,(1.28-abs(u))*3.4))*min(1,max(0,(1.12-abs(q)) * 3.9))
                if a<.001:continue
                # change the corner angle of the two inlaid smile strokes
                dz=(bend*u*u*5.96+shift*.55)*a
                dx=x*(w-1)*.62*a
            else:
                a=min(1,max(0,(1.67-abs(u))*2.1))*min(1,max(0,(1.68-abs(q))*1.94))
                if not tongue:
                    a*=min(1,max(0,(1.05-q)*2.08))*min(1,max(0,(-y-12.5)*.27))
                    if y<-23.5 and z>-2.1:a*=min(1,max(0,(-z+.2)*.435))
                if a<.001:continue
                dx=x*(w-1)*a
                dz=((z-oz)*(h-1)+shift+rz*bend*u*u)*a
            # Follow the curved head surface through the opening and closing lip.
            dy=(2*x*dx+dx*dx)*.013+(2*z*dz+dz*dz)*.017
            block.data[i].co=inv@(Vector((x+dx,y+dy,z+dz))/25)
def save(n):
    bpy.ops.object.select_all(action='DESELECT')
    if n in ('Lion','Tiger'):
        r=cast(n);main=r['root'];main.location=(0,0,0);main.rotation_euler.z=0
    else:
        bpy.ops.import_scene.gltf(filepath=str(root/'素材'/'关节'/(n.lower()+'.glb')),import_shading='NORMALS')
        main=prepare(n)
    bpy.context.view_layer.update()
    for ob in [main,*main.children_recursive]:ob.select_set(True)
    bpy.context.view_layer.objects.active=main
    bpy.ops.export_scene.gltf(filepath=str(path/(n.lower()+'.glb')),use_selection=True,export_format='GLB',export_morph=True,export_morph_normal=True,export_animations=False,export_vertex_color='ACTIVE',export_yup=True,export_extras=False,export_tangents=True,export_image_format='AUTO')
    print('DONE',n,len(main.children_recursive))
for n in kinds:
    if len(args)>0 and n not in args:continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    save(n)
