"""Build a single watertight-colour face assembly with correspondence-preserving shape keys.
Run with Blender in background via 表演工坊.py. Units here are millimetres in the carving."""
from math import sin,cos,pi,sqrt,exp,hypot
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import bpy
T=pi*2
def linear(c):
    if not isinstance(c,str):return c
    def ch(v):
        v=int(v,16)/255.
        return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
    return tuple(ch(c[i:i+2]) for i in (0,2,4))
def grad(a,b,w):
    t=max(0,min(1,w))
    return tuple(x*(1-t)+y*t for x,y in zip(linear(a),linear(b)))
def colour_mat(name):
    m=bpy.data.materials.get(name)
    if m:return m
    m=bpy.data.materials.new(name);m.use_nodes=True
    N=m.node_tree.nodes
    bs=next(o for o in N if o.type=='BSDF_PRINCIPLED')
    c=N.new('ShaderNodeVertexColor')
    c.layer_name='Pigment'; c.location=(-520,180)
    m.node_tree.links.new(c.outputs[0],bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=.32
    bs.inputs['Specular IOR Level'].default_value=.31
    return m
def obj(n,vs,fs,cs):
    mesh=bpy.data.meshes.new(n)
    mesh.from_pydata(vs,[],fs);mesh.update()
    color=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    for row,col in zip(color.data,cs):row.color=(*linear(col),1.)
    mesh.materials.append(colour_mat('琥珀 · 眼与唇'))
    for p in mesh.polygons:p.use_smooth=True
    ob=bpy.data.objects.new(n,mesh);bpy.context.collection.objects.link(ob)
    return ob

class Mask:
    def __init__(self,unit):
        self.v=[];self.f=[];self.c=[];self.unit=unit
    def bean(self,pt,col,n=16,k=10):
        rows=[]
        for i in range(k+1):
            phi=pi*(i/k-.5);r=cos(phi);q=[]
            for j in range(n if 0<i<k else 1):
                a=T*j/n
                u,v,w=r*cos(a),sin(phi),r*sin(a)
                x,d,z=pt(u,v,w)
                q.append(len(self.v));self.v.append((x/self.unit,-d/self.unit,z/self.unit))
                self.c.append(col(u,v,w) if callable(col) else col)
            if rows:
                p=rows[-1]
                for j in range(n):
                    a=p[j%len(p)];b=q[j%len(q)];c=q[(j+1)%len(q)];d=p[(j+1)%len(p)]
                    self.f.append(tuple(dict.fromkeys([a,b,c,d])))
            rows.append(q)
# Per pose – eyelid size, upper arc, slant, eye lift, brow lift/slope/arc,
# mouth width, height, centre, lip bend, taper, flesh, teeth, and droplet.
spec={
'Base':     (2.75,3.42, .12, .0,.00,10.80, .1,.61, 4.38,2.68,-4.32, 1.48,.23,.93,.90,0),
'Joy':      (4.85,1.21,2.63,-.1,.32,10.53,-.2,.84, 6.59,5.88,-6.13, 1.80,.27,1,1,0),
'Curious':  (2.90,3.74, .05, .0,.26,11.43,-.7,.52, 2.33,2.61,-4.97, .1,.05,.67,0,0),
'Drowsy':   (3.72,.80,-.97,-.2,-.95,9.22,-.3,.63, 3.60,4.06,-5.57,-.23,.01,.45,.64,0),
'Proud':    (2.89,3.38,.34, .4,.44,10.93,1.1,.27, 5.26,2.30,-4.08, 1.55,.19,.91,.82,0),
'Puff':     (3.01,2.12,.18, 1.1,-.15,9.7,1.42,.03, 1.89,1.22,-4.03,-.03,.0,.0,.0,0),
'Surprise': (3.39,4.04,.03,.01,.32,12.78,-.6,.48, 3.76,4.26,-5.44,-.10,.04,.85,.86,0),
'Fear':     (3.14,3.65,.01,-.05,-.2,10.7,-1.38,-.47, 4.69,3.02,-4.30,-1.48,-.13,.95,.98,1),
'Upset':    (2.79,3.62,.08,-.14,-.7,9.83,-1.66,-.33, 3.74,.82,-5.48,-1.46,.0,.0,.0,.38),
'Roar':     (4.30,1.07,-1.82,1.19,.0,9.21,1.95,.36, 7.04,7.03,-6.48,.28,.16,1,1,0),
'Blink':    (3.51,.69,-.44,.0,-.03,10.6,-.02,.6, 4.38,2.68,-4.32,1.48,.23,.93,.76,0),
'Laugh':    (4.11,1.15,2.19,.2,.09,10.38,.92,1.05, 4.98,1.10,-4.42,2.12,.03,0,0,0),
'Listen':   (2.58,3.09,.08,.0,-.07,10.45,-.27,.22, 2.45,1.22,-4.68,-.16,.1,.20,.20,0)
}
def sculpt(pose,depth,unit=1000,kind='Tiger',eyesOnly=False,anchors=None,brows=True):
    a=Mask(unit)
    W,H,A,S,L,B,Tilt,C,X,Z,F,K,R,J,E,D=spec[pose]
    for s in (-1,1):
        ox,oz,mult=(s*12.06,4.91,1) if not anchors else anchors[s]
        w,h,arc,slant,lift,br,inc,ca=W,H,A,S,L,B,Tilt,C
        if pose=='Proud' and s>0:w,h,arc,slant,br,inc=4.50,1.03,1.78,.58,10.1,.25
        if pose=='Curious':br+=s*1.20;inc+=.48*s
        if pose=='Listen':br+=s*.51;inc-=.44*s
        if pose in ('Fear','Upset'):br+=s*.19
        if kind in ('Wolf','Leopard'):
            # The cool-headed pair retain an almond-shaped ivory socket.
            calm=pose in ('Base','Proud','Puff','Listen')
            seeing=min(1,max(.01,(h-1.22)/1.62))
            angle=1.97 if calm else .64 if pose in ('Joy','Laugh','Roar') else .22
            if calm:
                br-=.84;inc+=.96;ca+=.15
                h*=.90;w*=.93;slant+=.35
            for edge in (True,False):
                def globe(u,v,t):
                    breadth=(5.85 if edge else 5.52)*seeing
                    half=(2.85 if calm else 3.69)+(.44 if edge else .04)
                    x=ox+mult*(u*breadth)
                    z=oz+mult*(lift+seeing*(v*half*(1+.11*s*u)+angle*s*u))
                    return x,depth(x,z)+mult*((.33 if edge else .46)+(.54 if edge else .68)*t-2*(1-seeing)),z
                a.bean(globe,'351d1e' if edge else 'ffefd5',20,12)
        if kind=='Elephant' and pose in ('Base','Listen','Fear','Upset'):
            inc-=.79;ca-=.36;br+=.32
        # rounded inlay follows the local head profile in both axes
        def eye(u,v,t,extra=0):
            x=ox+mult*(w*u+(-.49 if pose in ('Listen','Fear','Surprise') else .36 if pose=='Puff' else 0))
            z=oz+mult*(lift+h*v+arc*(.48-u*u)+s*slant*u)
            socket=.85*seeing if kind in ('Wolf','Leopard') else 0
            return x,depth(x,z)+mult*(.31+(.39+.333*h)*t+extra+socket),z
        a.bean(eye,lambda u,v,t:grad('171016','582d1d',max(0,-v-.15)**1.6),20,13)
        # Primary and reflected catchlights, shrink inside the lacquer when the lid closes.
        closed=max(0,min(1,(h-1.15)/1.01))
        for px,pz,rr,tint in [(-.34,.40,.258,'fff7dc'),(.33,-.35,.116,'ffce83')]:
            def glint(u,v,t):
                x=px+rr*closed*u;z=pz+.87*rr*closed*v
                high=sqrt(max(0,1-x*x-z*z))
                return eye(x,z,high, .059+.19*closed*t-1.10*(1-closed))
            a.bean(glint,tint,10,6)
        if brows:
            def brow(u,v,t):
                x=ox+mult*(-s*.89+2.88*u)
                z=oz+mult*(br-4.91+.82*v+inc*s*u+ca*(.54-u*u))
                return x,depth(x,z)+mult*(.35+.66*t),z
            a.bean(brow,{'Wolf':'eed5ac','Leopard':'50211a','Elephant':'563429','Mouse':'663c30'}.get(kind,'63311f'),18,7)
    if not eyesOnly:
        # A thin lacquer rim, mouth, tongue and paired milk fangs all share the lip warp.
        def lip(x,z,y):
            xx=X*x*(1+R*z)
            zz=F+Z*z+K*x*x+(.88*x if pose=='Proud' else 0)
            return xx,depth(xx,zz)+y,zz
        a.bean(lambda u,v,t:lip(u*1.056,v*1.063,.103+.279*t), '8e4728',24,14)
        a.bean(lambda u,v,t:lip(u,v,.278+.34*t),lambda u,v,t:grad('982e21','3d131b',.67+v*.55),24,14)
        def tongue(u,v,t):
            x=u*.71*(1+.14*v)*max(.05,J)
            z=-.549+(.37*v+.047)*max(.05,J)
            return lip(x,z,.70+.145*t-.55*(1-J))
        a.bean(tongue,lambda u,v,t:grad('d64537','ff9280',.57+.56*v),18,9)
        for s in [-1,1]:
            def fang(u,v,t):
                fang=E*(.03 if s<0 and pose in ('Fear','Surprise','Listen') else 1)
                x=s*(.453+.031*v)+.16*max(.03,fang)*u*(1+.25*v)
                z=.756+max(.03,fang)*.267*v
                return lip(x,z,.747+.37*t-.78*(1-fang))
            a.bean(fang,'fff0c7',12,8)
    def dew(u,v,t,spot=False):
        scale=max(.018,D)
        x=18.66+scale*(u*1.37*(1-.56*v)+.18*v)
        z=7.42+scale*(v*2.71+.8*v*v)
        if anchors:
            x=anchors[1][0]+(x-12.06)*anchors[1][2]
            z=anchors[1][1]+(z-4.91)*anchors[1][2]
        return x,depth(x,z)-1.66+D*(2.32+(1-.53*v)*t*.99+(.23 if spot else 0)),z
    a.bean(dew,lambda u,v,t:grad('63b8ba','dbfffd',max(.02,v*.64+.39)),12,9)
    a.bean(lambda u,v,t:dew(.20*u-.33,.21*v+.02,.89+.17*t,True),'fffff2',8,5)
    return a
def face_mask(kind,head,base,unit=1000,**kwargs):
    m=head.matrix_world.inverted()@base.matrix_world
    polys=[p.vertices[:] for p in base.data.polygons if base.data.materials[p.material_index].name.split('.')[0] in ('Limewood','FaceWood')]
    if unit!=1000:
        neighbors={}
        for poly in polys:
            for j in poly:neighbors.setdefault(j,set()).update(poly)
        keep=set()
        while neighbors:
            visit={next(iter(neighbors))};island=set()
            while visit:
                i=visit.pop()
                if i not in neighbors:continue
                island.add(i);visit.update(neighbors.pop(i))
            if len(island)>625:keep.update(island)
        polys=[p for p in polys if p[0] in keep]
    bvh=BVHTree.FromPolygons([m@v.co*unit for v in base.data.vertices],polys)
    def front(x,z):
        hit=bvh.ray_cast((x,-100,z),(0,1,0))[0]
        if hit is None:raise ValueError((kind,x,z))
        return -hit.y
    ob=None
    for pose in spec:
        a=sculpt(pose,front,unit,kind,**kwargs)
        if not ob:
            ob=obj(kind+'Expression',a.v,a.f,a.c)
            ob.shape_key_add(name='Basis',from_mix=False)
        else:
            key=ob.shape_key_add(name=pose,from_mix=False)
            key.data.foreach_set('co',[c for v in a.v for c in v])
    ob.data.shape_keys.name=kind+' · 木灵表情'
    return ob
def restore_carving(head,base):
    # Reverse the dent used by the original smile inlay. Work in head space.
    m=head.matrix_world.inverted()@base.matrix_world
    factors={}
    for v in base.data.vertices:
        point=m@v.co
        if point.y>-.014:continue
        x,z=point.x*40,point.z*40
        r=hypot(x/(.253+.31*max(-.21,min(.19,z+.222))),(z+.222)/.295)
        w=min(1,max(0,(1.44-r)*3.3))*min(1,max(0,(-z+.025)*12))
        w=max(w,min(1,max(0,(.238-hypot(abs(x)-.489,z-.2))*19))*.84)
        if w>0:factors[v.index]=(w,.972-.135*exp(-((z+.013)/.127)**2-(x/.31)**2))
        if r<.999:
            point.y-=.130*max(0,1-(r/.999)**2)**1.68/40
            v.co=m.inverted()@point
    for att in base.data.color_attributes:
        for i,c in enumerate(att.data):
            idx=i if att.domain=='POINT' else base.data.loops[i].vertex_index
            if idx not in factors: continue
            w,v=factors[idx]
            c.color=(*(x*(1-w)+w*max(x,v) for x in c.color[:3]),1)
    if base.data.has_custom_normals:
        bpy.context.view_layer.objects.active=base
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    base.data.update()
def export_mask(ob,file):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=ob;ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(file),use_selection=True,export_format='GLB',export_morph=True,export_morph_normal=True,export_animations=False,export_vertex_color='ACTIVE',export_yup=True,export_extras=False)
    ob.select_set(False)
