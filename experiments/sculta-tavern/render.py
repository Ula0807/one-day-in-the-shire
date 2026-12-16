"""Offline look development. Run from this directory with Blender 4.3."""
import bpy as b, os, random, json
from mathutils import Vector as V, Matrix
from math import *
from pathlib import Path
from collections import defaultdict
random.seed(277)
R=random.uniform
P=random.choice
tau=pi*2
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=int(os.getenv('SAMPLES','3'))
sc.cycles.max_bounces=3
sc.cycles.use_denoising=False
sc.render.resolution_x=int(os.getenv('SIZE','800'))
sc.render.resolution_y=int(sc.render.resolution_x*.6)
sc.render.resolution_percentage=100
sc.view_settings.look='AgX - Medium High Contrast'
sc.render.filepath=os.path.abspath(os.getenv('OUT','view.png'))
sc.world=b.data.worlds.new('Morning')
sc.world.use_nodes=True
world=sc.world.node_tree
bg=world.nodes.get('Background')
bg.inputs[0].default_value=(.51,.7,1,1)
bg.inputs[1].default_value=.84
def color(h):return tuple((v/255)**2.2 for v in bytes.fromhex(h))+(1,)
mats={}
def mat(k,h=None,scale=0,emit=0,metal=0):
    if k in mats:return mats[k]
    m=mats[k]=b.data.materials.new(k)
    m.use_nodes=True
    g=m.node_tree
    def node(t):return g.nodes.new('ShaderNode'+t)
    bs=g.nodes.get('Principled BSDF')
    c=color(h or k)
    bs.inputs['Base Color'].default_value=c
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=.34 if metal else .73
    if emit:
        bs.inputs['Emission Color'].default_value=c
        bs.inputs['Emission Strength'].default_value=emit
    if scale:
        noise=node('TexNoise')
        noise.inputs['Scale'].default_value=scale
        noise.inputs['Detail'].default_value=5
        a=node('TexCoord')
        v=node('VectorMath')
        v.operation='MULTIPLY'
        v.inputs[1].default_value=(1,3,7) if k in ['oak','pine','walnut','dark'] else (6,1,1) if k=='door' else (1,1,1)
        g.links.new(a.outputs['Object'],v.inputs[0])
        g.links.new(v.outputs[0],noise.inputs[0])
        ramp=node('ValToRGB')
        for el,f,t in zip(ramp.color_ramp.elements,[.32,1.42],[.27,.71]):
            el.position=t
            el.color=tuple(x*f for x in c[:3])+(1,)
        g.links.new(noise.outputs[0],ramp.inputs[0])
        g.links.new(ramp.outputs[0],bs.inputs['Base Color'])
        bump=node('Bump')
        bump.inputs['Strength'].default_value=.48
        bump.inputs['Distance'].default_value=.065 if scale<6 else .023
        g.links.new(noise.outputs[0],bump.inputs['Height'])
        g.links.new(bump.outputs[0],bs.inputs['Normal'])
    return m
palette=json.loads(Path('palette.json').read_text())
for k,h in palette.items():mat(k,h,0 if k in ('gold','glass') else 5,2.5 if k=='glass' else .14 if k=='gold' else 0,.52 if k in ('gold','iron') else 0)
mat('lit','ffba4a',0,8)
mat('grass','83a132',2)
mat('road','c89460',4)
mat('bark','53351f',9)
rocks='817565 9e8a70 ae9b7c 736955 c1a280 887866'.split()
for k in rocks:mat(k,k,9)
b.ops.import_scene.gltf(filepath=os.path.abspath('inn.glb'))
for o in list(sc.objects):
    k=o.name.split('_')[1]
    o.data.materials.clear()
    o.data.materials.append(mat(k))
    mod=o.modifiers.new('Worn edges','BEVEL')
    mod.width=min(.016,min(o.dimensions)*.14)
    mod.segments=2
    mod.harden_normals=True
# Batch by material. Irregular stones, small timbers and botanical details.
batch=defaultdict(lambda:([],[]))
def add(k,vs,fs):
    v,f=batch[k]
    l=len(v)
    v.extend(vs)
    f.extend(tuple(l+i for i in face) for face in fs)
def face(k,*v):add(k,v,[range(len(v))])
def stick(k,a,b,r,t=None,n=7):
    a,b=V(a),V(b)
    d=(b-a).normalized()
    u=d.orthogonal().normalized()
    v=d.cross(u)
    arr=[u*cos(i*tau/n)+v*sin(i*tau/n) for i in range(n)]
    add(k,[p+q*w for p,w in [(a,r),(b,t if t!=None else r)] for q in arr],[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(reversed(range(n))),tuple(range(n,2*n))])
def blob(k,x,y,z,a,d,h,n=7,rough=.16,sq=1):
    vs=[]
    fs=[]
    q=R(0,6)
    def pw(x):return copysign(abs(x)**sq,x)
    for j in range(5):
        e=-1.52+j*.76
        for i in range(n):
            t=tau*i/n+q
            r=pw(cos(e))*R(1-rough,1+rough)
            vs.append((x+a*r*pw(cos(t)),y+d*r*pw(sin(t)),z+h*pw(sin(e))*R(1-rough,1+rough)))
            if j:
                p=(j-1)*n+i
                l=(j-1)*n+(i+1)%n
                fs.append((p,l,l+n,p+n))
    add(k,vs,fs+[tuple(reversed(range(n))),tuple(range(4*n,5*n))])
def cube(k,x,y,z,w,d,h,tilt=0):
    rot=Matrix.Rotation(tilt,3,'Y')
    add(k,[V((x,y,z))+rot@V((i*w/2,j*d/2,l*h/2)) for l in [-1,1] for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
def grid(k,n,m,fn):
    add(k,[fn(i/n,j/m) for j in range(m+1) for i in range(n+1)],[(p,p+1,p+n+2,p+n+1) for j in range(m) for i in range(n) for p in [i+j*(n+1)]])
# Hill with a cut face
def height(x,y):
    return -.018+.024*sin(2*x+y)*sin(y)+max(0,abs(x)-3.8)*.16+max(0,y)*.125+.64*sin(x*.62+y*.37)*min(1,max(0,(hypot(x,y)-5)*.24))
def roof(x,y):
    return 4.43*sqrt(max(.001,1-(x/5.24)**2-((y-1.6)/5.45)**2))+.067*sin(2*x+y)+.05*cos(3*y-x)
def ground(x,y):
    return max(.06,height(x,y)) if y<0 else max(height(x,y),roof(x,y))
grid('grass',165,148,lambda u,v:(u*48-24,v*40-12,height(u*48-24,v*40-12)))
grid('grass',96,60,lambda u,v:(u*11-5.5,v*7.5,roof(u*11-5.5,v*7.5)))
for j in range(100):
    x=-5.25+j*.105
    face('plaster',(x,0,-.2),(x+.105,0,-.2),(x+.105,0,roof(x+.105,0)),(x,0,roof(x,0)))
for s in (-1,1):
    for i in range(24):
        x=s*(i*.22)
        z=roof(x,0)
        blob('grass',x,-.06,z,.38,.42,.23)
    for i in range(11):
        x=s*(1.4+i*.305)
        for j in range(2):
            blob(P(rocks),x,-.089,.066+j*.206,.176,.176,.13,7,.13,.52)
    for i in range(8):
        x=s*(4.15+R(0,.8))
        blob('grass',x,-.04,.26,.61,.52,R(.65,1.45))
# stone door surround, handle and lamps
for i in range(-10,11):
    t=i*.157
    cube(P(['lime','c1a280','ae9b7c']),1.486*sin(t),-.105,1.17+1.486*cos(t),.215,.264,.245 if i else .34,t)
blob('gold',0,-.367,1.17,.094,.1,.094,16,0)
for x in [-1.87,1.87]:
    stick('iron',(x,0,2.1),(x,-.49,2.1),.033)
    stick('iron',(x,-.45,2.1),(x,-.45,1.61),.02)
    stick('lit',(x,-.45,1.65),(x,-.45,1.94),.102,n=6)
    for z,a,d in [(1.59,.066,.148),(1.93,.164,.04)]:
        stick('iron',(x,-.45,z),(x,-.45,z+.086),a,d,6)
    for i in range(6):
        u=x+.108*cos(i*pi/3)
        v=-.45+.108*sin(i*pi/3)
        stick('iron',(u,v,1.635),(u,v,1.95),.012)
    b.ops.object.light_add(type='POINT',location=(x,-.65,1.79))
    L=b.context.object.data
    L.energy=27
    L.color=(1,.43,.09)
    L.shadow_soft_size=.3
for j in range(3):
    blob('ae9b7c',0,-.32-j*.38,.116-.046*j,1.08-.076*j,.369,.09,13,.08,.54)
for j in range(24):
    cube('brick',-2.024+R(-.26,.26),.827,R(4.25,4.76),R(.13,.25),.026,.087)
# sign lettering and original emblem from src/houses.js
def lettering():
    b.ops.object.text_add(location=(.244,-2.747,3.123),rotation=(pi/2,0,0))
    o=b.context.object
    c=o.data
    c.font=b.data.fonts.load(os.getenv('FONT','/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'))
    c.align_x='CENTER'
    c.align_y='CENTER'
    c.body='Зелёный дракон'
    c.extrude=.013
    c.bevel_depth=.003
    c.materials.append(mat('gold'))
    b.context.view_layer.update()
    o.scale=(1.68/o.dimensions.x,.243/o.dimensions.z if o.dimensions.z>.1 else .27,1)
    for h in [-.19,.19]:cube('gold',.25,-2.748,3.12+h,1.54,.014,.012)
    pts=[(116,149),(98,123),(103,83),(117,92),(132,90),(136,72),(113,57),(115,46),(94,47),(64,21),(70,46),(44,38),(58,60),(33,56),(49,72),(26,86),(48,86),(30,110),(55,105),(68,135)]
    face('gold',*[(x*.0042-1.18,-2.756,3.48-y*.0042) for x,y in pts])
    blob('sign',-.764,-2.764,3.218,.014,.009,.012)
lettering()
# Soft morning sky
coord=world.nodes.new('ShaderNodeTexCoord')
split=world.nodes.new('ShaderNodeSeparateXYZ')
sky=world.nodes.new('ShaderNodeValToRGB')
world.links.new(coord.outputs['Normal'],split.inputs[0])
world.links.new(split.outputs[2],sky.inputs[0])
for el,t,c in zip(sky.color_ramp.elements,[.01,.26],[(1.43,1.89,2.39,1),(.18,.59,1.35,1)]):
    el.position=t
    el.color=c
world.links.new(sky.outputs[0],bg.inputs[0])
b.ops.object.light_add(type='AREA',location=(-.45,-4.2,2.8))
lamp=b.context.object
lamp.data.energy=85
lamp.data.shape='DISK'
lamp.data.size=4
lamp.data.color=(1,.72,.44)
lamp.rotation_euler=(V((0,0,1.2))-lamp.location).to_track_quat('-Z','Y').to_euler()
# Cobble and packed earth
def path(y):return 1.22*sin(y*.75)*min(1,abs(y)*.19)+.11
def track(u,v):
    y=v*11-11
    x=path(y)+(u-.5)*(2.29+.26*sin(y*3)+.19*cos(y*5)-.08*y)
    return x,y,height(x,y)+.021
grid('road',36,145,track)
for i in range(430):
    y=R(-8,-1.34)
    x=path(y)+R(-1.5,1.5)
    w=R(.02,.128)
    blob(P(rocks),x,y,height(x,y)+.012,w,w*.69,.026,5)
for j in range(6):
    y=-1.52-j*.39
    for i in [-1,0,1]:
        x=i*.51+R(-.12,.12)+path(y)
        blob(P(rocks),x,y,height(x,y)+.012,R(.215,.284),.203,.049,8,.12,.59)
# Fence on the right, and dry stone edging
for i in range(12):
    x=3+i*.374
    y=-5-(x-3)*.25
    z=height(x,y)
    cube('pine',x,y,z+.38,.222,.098,.84+R(-.04,.04),R(-.07,.07))
    if i%4==0:cube('walnut',x,y,z+.45,.162,.169,1.08)
    if i<11:
        for h in [.22,.61]:stick('oak',(x,y+.063,z+h),(x+.38,y-.032,height(x+.38,y-.095)+h),.059,n=4)
for s in [-1,1]:
    for j in range(3):
        for i in range(14):
            x=s*(2.76+i*.467+(j%2)*.22)+.73
            y=-5.81+.27*(abs(x)-2)+.18*sin(x*2)
            z=height(x,y)+.06+j*.198
            blob(P(rocks),x,y,z,.27,.25,.153,7,.17,.63)
            if j==2 and R(0,1)<.7:blob('768327',x,y,z+.118,.21,.18,.062)
# Timber staves, tankard, eaves tiles
for i in range(18):
    a=tau*i/18
    pts=[(3.14+r*cos(a),-2.89+r*sin(a),h) for r,h in [(.29,.012),(.322,.184),(.344,.39),(.322,.64),(.29,.8)]]
    for u,v in zip(pts,pts[1:]):stick('dark',u,v,.005)
stick('pine',(3.17,-2.91,.826),(3.17,-2.91,1.041),.079,.088,12)
for h in [.85,1.02]:stick('gold',(3.17,-2.91,h),(3.17,-2.91,h+.018),.091,n=12)
for i in range(9):
    a=i*pi/9
    stick('gold',(3.24+.076*sin(a),-2.91,.936+.074*cos(a)),(3.24+.076*sin(a+pi/9),-2.91,.936+.074*cos(a+pi/9)),.013)
for s in [-1,1]:
    for j in range(15):
        for i in range(10):
            x=s*(.158+j*.297)
            cube(P(['813a21','a34c27','903e22','brick']),x,-2.428+.312*i,3.951-abs(x)*.297+R(-.01,.01),.34,.302,.073,s*.32)
# Foliage and flowers
leaves='344919 52651c 668528 8caa30 304e20 55731e'.split()
grasses='99ab35 6a9426 7b9b27 bbc74e 587822 a5aa32'.split()
flowers='ed3952 fff5ce ffba10 ee6536 d95b93 c23347 9781de'.split()
def leaf(k,p,d,w):
    p=V(p)
    d=V(d)
    l=V((-d.y,d.x,.01)).normalized()*w
    mid=p+d*.46
    add(k,[p,mid+l,mid-l,p+d,mid+V((0,-.015,.026))],[(0,1,4),(1,3,4),(3,2,4),(2,0,4)])
def tuft(x,y,z,h,k):
    for j in range(6):
        a=R(0,tau)
        dx,dy=cos(a),sin(a)
        u=R(.15,.83)*h
        x1=x+dx*h*.15
        y1=y+dy*h*.15
        w=h*R(.047,.14)
        face(k,(x1+dy*w,y1-dx*w,z),(x1-dy*w,y1+dx*w,z),(x1+dx*u,y1+dy*u,z+h*R(.52,1.22)))
def bloom(x,y,z,k,r):
    for i in range(5):
        a=i*tau/5
        u=cos(a)*r
        v=sin(a)*r
        face(k,(x,y,z),(x+u*.57-v*.4,y+v*.45-.3*r,z+v*.57+u*.4),(x+u,y+.31*v-.27*r,z+v),(x+u*.58+v*.4,y+v*.49-.2*r,z+v*.58-u*.4))
    blob('ffae17',x,y-r*.21,z,r*.26,r*.23,r*.26,4)
def bush(x,y,z,h,n,petal=None):
    for i in range(n):
        a=R(0,tau)
        dx,dy=cos(a)*h,sin(a)*h
        leaf(P(leaves),(x,y,z),(dx*R(.16,.76),dy*R(.16,.76),R(.25,1)*h),.114*h)
        if petal and i%4==0:
            end=(x+dx*.44,y+dy*.44,z+h*R(.68,1.24))
            stick('52651c',(x,y,z),end,.008,n=3)
            bloom(*end,petal,R(.039,.08))
for i in range(7300):
    x,y=R(-9,9),R(-8,3)
    if y>0:
        z=ground(x,y)
    else:
        z=height(x,y)
        if abs(x-path(y))<R(1.05,1.72) or abs(x)<3.64 and y>-3.28:continue
    h=R(.08,.31)
    tuft(x,y,z-.025,h,P(grasses))
    if i%16==0:bloom(x,y,z+h*.66,P(['fff5ce','ffc515']),R(.021,.049))
for s in [-1,1]:
    for j in range(6):
        bush(s*(2.18+.207*j),-.48,.635,.289,26,P(flowers[:5]))
    for j in range(28):
        x=s*R(2.12,4.29)
        y=R(-1.73,-.51)
        bush(x,y,height(x,y),R(.34,.74),25,P(flowers))
    for j in range(26):
        x=s*R(1.95,6.6)+.73
        y=R(-6.48,-5.75)+.27*(abs(x)-2)
        bush(x,y,height(x,y),R(.2,.52),22,P(flowers[:4]))
    for i in range(23):
        x=s*R(3.96,5.46)
        y=R(-2.87,-.86)
        h=R(.76,2.18)
        k=P(['ed3952','ffc4ba','d95b93','9781de'])
        stick('52651c',(x,y,0),(x,y,h),.014)
        for j in range(13):
            a=2.4*j
            leaf(P(leaves),(x,y,j*h*.068),(.22*cos(a),.22*sin(a),.136),.07)
            if j>5:bloom(x+.06*cos(a),y+.06*sin(a),j*h*.081,k,.08-j*.002)
    # Ivy across eaves and supports
    for i in range(49):
        x=s*(1.34+i*.063)
        z=3.965-.297*abs(x)
        length=.11+.32*(.5+.5*sin(x*5))**3+R(0,.12)
        for j in range(int(length*26)):
            a=R(0,tau)
            leaf(P(leaves),(x+.04*sin(j),-2.59,z-j*.04),(.122*cos(a),-.075,-.12+.071*sin(a)),.067)
            if j==2 and i%5==1:bloom(x,-2.676,z-.118,'fff5ce',.042)
    for i in range(104):
        x=s*R(1.2,4.25)
        y=R(-2.5,-.06)
        tuft(x,y,3.97-abs(x)*.297,R(.12,.29),P(grasses))
# Orchard trees placed relative to the project entrance
def tree(x,y,h):
    z=height(x,y)-.25
    stick('bark',(x,y,z),(x-.24,y,z+h*.66),h*.067,h*.043,10)
    for j in range(14):
        a=j*2.4
        r=h*R(.065,.345)
        u=x+r*cos(a)
        v=y+r*sin(a)
        w=z+h*R(.75,1.04)-r*.46
        stick('bark',(x-.19,y,z+h*R(.33,.63)),(u,v,w),.19,.041)
        k=P(leaves)
        blob(k,u,v,w,h*.165,h*.153,h*.146,8,.28)
        for i in range(46):
            a=R(0,tau)
            t=R(-1,1)
            d=sqrt(1-t*t)*h*.18
            p=(u+d*cos(a),v+d*sin(a),w+t*h*.156)
            blob(P(leaves),*p,.32,.34,.23,5,.36)
            for l in range(20):
                leaf(P(leaves),p,(R(-.52,.52),R(-.56,.54),R(-.49,.46)),.078)
tree(-5,-4,6.08)
tree(6,-1,6.47)
tree(2.58,3.63,8.74)
for j in range(32):
    x=R(-21,21)
    y=R(7,17)
    blob(P(['57774e','779456','6e8b57']),x,y,height(x,y)+1.4,2.5,2,R(1,2.73),16,.052)
for i in range(1650):
    x=R(-5.1,5.1)
    y=R(.02,1.9)
    z=roof(x,y)
    tuft(x,y,z-.03,R(.11,.33),P(grasses))
    if i%20==1:bloom(x,y,z+.13,P(['fff5ce','ffc515']),.037)
for s in [-1,1]:
    for j in range(45):
        x=s*R(2,4.5)
        y=R(-3.87,-2.14)
        if abs(x)>3.64 or y<-3.34:tuft(x,y,height(x,y)-.027,R(.13,.28),P(grasses))
for i in range(1200):
    x=R(-4.65,4.65)
    y=R(-.38,0)
    z=roof(x,0)+.16*sqrt(1-(y/.42)**2)
    tuft(x,y,z-.05,R(.12,.34),P(grasses))
    if i%24==0:bloom(x,y,z+.13,P(['fff5ce','ffc515']),.04)
for k,(v,f) in batch.items():
    mesh=b.data.meshes.new(k)
    mesh.from_pydata(v,[],f)
    mesh.materials.append(mat(k))
    o=b.data.objects.new(k,mesh)
    sc.collection.objects.link(o)
    if k in rocks or k in ['grass','road','gold']:
        for p in mesh.polygons:p.use_smooth=True
def aim(o,t):o.rotation_euler=(V(t)-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.light_add(type='SUN',location=(-2.7,-5,8))
sun=b.context.object
aim(sun,(0,0,0))
sun.data.energy=7.6
sun.data.angle=.13
sun.data.color=(1,.81,.56)
b.ops.object.camera_add(location=(2.12,-15.65,3.77))
cam=sc.camera=b.context.object
aim(cam,(0,-.8,2.16))
cam.data.lens=39
cam.data.dof.use_dof=True
cam.data.dof.focus_distance=14.1
cam.data.dof.aperture_fstop=.36
b.ops.render.render(write_still=True)
