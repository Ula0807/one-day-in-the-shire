"""Run in the tavern experiment directory. Reuse the exact original shot."""
from pathlib import Path
import hashlib
base = Path('render.py').read_bytes()
assert hashlib.sha256(base).hexdigest() == '20eddc73d48de2d48b554d80825ac79c42b7821dcd4846cb169534f792b12fcb', 'Check source scene before replacing vegetation'
before, rest = base.decode().split('# Foliage and flowers')
after = 'for k,(v,f) in batch.items():' + rest.split('for k,(v,f) in batch.items():')[1]
exec(before)
import numpy as np
random.seed(707)

def load(name):
    return json.loads(Path(name+'.json').read_text())
def foliage(k,glow=.085):
    return mat(k,k,0,glow)

def leaf(k,p,d,w,fold=.3):
    p=V(p)
    d=V(d)
    l=d.cross(V((.15,-.25,1))).normalized()*w
    mid=p+d*.46
    add(k,[p,mid+l,mid-l,p+d,mid+V((0,-.09,fold))*w],
        [(0,1,4),(1,3,4),(3,2,4),(2,0,4)])

greens='193b20 275327 3b6528 638634 436520 7b9624 9caf35 b7ba41'.split()
for k in greens:foliage(k)
# From Three's y-up coordinates to Blender. Use each EZ-Tree leaf quad
# as a twig anchor, expanding into folded leaves rather than flat cards.
def tree(number,x,y,h,angle,far=False):
    data=load('tree'+str(number))
    scale=h/max(data['v'][1::3])
    rot=Matrix.Rotation(angle,3,'Z')
    origin=V((x,y,height(x,y)-.12))
    def coord(a,b,c):
        return origin+rot@V((a*scale,-c*scale,b*scale))
    wood=[coord(*q) for q in zip(*[iter(data['v'])]*3)]
    add('bark',wood,list(zip(*[iter(data['f'])]*3)))
    if not far:
        for i in range(7):
            a=i*tau/7
            stick('bark',origin+V((0,0,.61)),origin+V((.57*cos(a),.57*sin(a),.03)),.146,.045)
    leaves=data['l']
    for i in range(0,len(leaves),12):
        pts=[coord(*leaves[j:j+3]) for j in range(i,i+12,3)]
        start=(pts[1]+pts[2])*.5
        end=(pts[0]+pts[3])*.5
        if far:
            if R(0,1)<.70:continue
            u,v,t=end
            blob(P(['577549','74924b','97ab56','5a7443']),u,v,t,.47,.47,.35,4,.3)
            continue
        axis=(end-start).normalized()
        end=start+axis*min(.52,max(.215,(end-start).length))
        stick('4a5020',start,end,.008,.002,3)
        tone=int(max(1,min(6,1+5*(end.z/h-.36)+R(-.7,1.4)-.52*axis.y)))
        for j in range(9):
            a=2.4*j+i
            vec=V((cos(a),sin(a),R(-.98,.51)))+.54*axis
            leaf(greens[tone+P([-1,0,0,1])],start.lerp(end,(j+1)*.1),
                 vec.normalized()*R(.133,.216),R(.043,.079))
tree(0,-5,-4,7.21,2.77)
tree(1,6,-1,7.69,-1.97)
tree(2,2.58,3.63,9.68,2.63)
for i in range(14):
    tree(i%4,-21+3.1*i,R(10,17),R(3.2,6.55),i,True)
# GrassLayer exports its real instanced blade mesh and transforms. Project
# them on the original turf, avoid the road and taper along its edges.
straw='466619 67831c 90a12a a5ac32 b4b345 c5bc55'.split()
for k in straw:foliage(k)
blade=load('blade')
local=np.array(blade['v']).reshape(-1,3)
faces=np.array(blade['f']).reshape(-1,3)
matrices=np.fromfile('grass.bin',dtype='<f4').reshape(-1,4,4)
field=local@matrices[:,:3,:3]
def patch(x,y):
    return .44*sin(1.7*x-.75*y)+.24*sin(4*y+x)+.16*sin(x*5-3*y)+.1*cos(9*x+5*y)
for i,m in enumerate(matrices):
    x,y=float(m[3,0]),-float(m[3,2])-2
    if y>=0:
        z=ground(x,y)
        length=.85
    else:
        z=height(x,y)
        gap=abs(x-path(y))-(1.14+.13*sin(y*3)+.095*cos(y*5)-.04*y)
        if gap<R(-.149,.068):continue
        length=min(1,gap+.52)
        if y>-3.24 and abs(x)<3.8:length*=.37
        if -.45<y and abs(x)<5.05 and R(0,1)<.71:
            z=roof(x,0)+.196*sqrt(max(.0,1-((y+.06)/.415)**2))
            length=.87
    n=patch(x,y)
    length*=1.08+.28*n
    col=straw[max(0,min(5,int(2.4+n*2.7+R(-1.55,1.55))))]
    vs=[(x+1.32*u+.17*v*length,y-1.32*w,z-.014+v*length) for u,v,w in field[i]]
    add(col,vs,faces)
    if i%16==0 and length>.8:
        tip=(x+.1,y+.045,z+.3*length)
        stick('a69435',(x,y,z),tip,.003,n=3)
        stick('d3b451',tip,(x+.155,y+.055,z+.3*length+.08),.013,.002,4)
# Branching garden perennials. Petal geometry derived from the Floraison
# presets, kept low resolution to show hundreds of blossoms at once.
presets=load('blossoms')
purple='5647a5 7757ce a380d9 bda3fd'.split()
pinks='a6133b d82549 f4425e ff8091 ffb0ad'.split()
golden='e26415 ff9314 ffbb15 ffd446'.split()
for k in purple+pinks+golden+['fff3da','fffdf3','fff5ad']:foliage(k,.21)
def flower(p,r,name,palette,up=.7):
    spec=presets[name]
    petal=spec['petal']
    whorl=spec['diagram']['petal_whorls'][0]
    count=whorl['count']
    w=petal['width']/petal['length']
    normal=V((R(-.67,.67),R(-1,-.28),up)).normalized()
    u=normal.orthogonal().normalized()
    v=normal.cross(u)
    phase=R(0,tau)
    p=V(p)
    rose=name=='Rose'
    daisy=name=='Daisy'
    for i in range(count):
        q=i/count
        a=phase+(2.4*i if rose else q*tau)+R(-.09,.09)
        d=cos(a)*u+sin(a)*v
        cross=normal.cross(d)
        length=r*R(.87,1.07)*(1-.9*q if rose else 1)
        curl=petal['curl']*(.34+q*.81 if rose else .52)
        axis=d*length+normal*r*(curl+R(.025,.25))
        side=cross*(length*w*.625)
        b0=p+axis*.67-normal*(.12*r)
        top=p+axis
        k=palette[min(len(palette)-1,max(0,int((1-q)*len(palette))))] if rose else P(palette)
        add(k,[p,b0-side,b0+side,top-side*.57,top+side*.57,b0+normal*r*.11],
            [(0,1,5),(0,5,2),(1,3,5),(3,4,5),(5,4,2)])
    if not rose:
        c=p+normal*r*.099
        blob('e6920c' if daisy else 'ffc924',*c,r*.298,r*.289,r*.232,6,.12)
def spray(p,h,k=None):
    for j in range(13):
        a=j*2.4
        reach=R(.42,1)*h
        leaf(k or P(greens[:6]),p,(reach*cos(a),reach*sin(a),R(.12,1)*h),.18*h)
def stem(x,y,z,h):
    p=V((x,y,z))
    top=p+V((R(-.19,.19)*h,R(-.16,.16)*h,h))
    stick('527122',p,top,.008,.004,4)
    for i in range(6):
        a=i*2.4
        leaf(P(greens[1:6]),p.lerp(top,.1+i*.133),(.118*cos(a),.118*sin(a),R(.04,.137)),.03)
    return top
def spikes(x,y,z,h,pal):
    top=stem(x,y,z,h)
    for i in range(18):
        t=i/18
        a=i*2.4
        radius=.081*(1-t*.58)
        p=V((x,y,z)).lerp(top,.43+.57*t)+V((cos(a),sin(a),0))*radius*.67
        flower(p,radius,'Lavender Spike',pal[:2] if t<.4 else pal[1:],R(0,.66))
def daisies(x,y,z,h,count,sz,pal):
    for j in range(count):
        u,v=x+R(-.23,.23),y+R(-.18,.18)
        p=stem(u,v,z,h*R(.57,1.1))
        flower(p,sz*R(.67,1.12),'Daisy',pal,R(.43,1.73))
cream=['fff3da','fffdf3']
for s in [-1,1]:
    # Dwarf marigolds, trailing leaves and roses in the window boxes.
    for j in range(15):
        x=s*(2.11+j*.085)
        spray((x,-.45,.64),.25)
        for i in range(2):
            flower((x,-.59+R(-.065,.07),R(.717,.925)),R(.075,.112),'Rose',pinks if j<6 or j>10 else golden)
        if j%3==0:
            for i in range(12):
                leaf(P(greens[:6]),(x,-.612,.78-.041*i),(.084*(-1)**i,-.028,-.09),.045)
    # Tall borders and mixed drifts
    for j in range(70):
        x=s*R(3.75,5.62)
        y=R(-2.87,-.47)
        z=height(x,y)
        spray((x,y,z),R(.29,.64))
        if j%2==0:
            spikes(x,y,z,R(.83,2.1)*min(1.0,1.17+.16*y),purple if abs(x)<4.58 else pinks)
    for j in range(55):
        x=s*R(2.1,4.36)
        y=R(-1.6,-.6)
        z=height(x,y)
        spray((x,y,z),.38)
        if j%3==0:
            daisies(x,y,z,.48,5,.075,golden if j%2 else cream)
    # Stone border in foreground. The path stays clear.
    for i in range(53):
        x=s*R(1.71,5.6)+.76
        y=-5.95+.27*(abs(x)-2)+.18*sin(x*2)+R(-.38,.34)
        if abs(x-path(y))<1.46:continue
        z=height(x,y)
        spray((x,y,z),R(.23,.41))
        if i%3==0:
            daisies(x,y,z,R(.32,.68),6,.072,cream if i%2 else golden)
        if i%4==0:spikes(x,y,z,R(.51,1.03),purple)
        if i%5==0:
            for j in range(5):
                flower(stem(x+R(-.12,.12),y,z,R(.41,.78)),.092,'Cherry Umbel',pinks[:3])
    # Rambling roses trained up outer columns. Drooping, variable ivy lengths.
    for i in range(285):
        t=i/284
        if t<.53:
            x=s*(3.81+.12*sin(38*t))
            y=-2.17-.38*(t/.53)**6
            z=.18+4.83*t
        else:
            x=s*(3.85-4.98*(t-.53))
            y=-2.59
            z=3.92-.297*abs(x)+.077*sin(t*49)
        p=V((x,y,z))
        if i:stick('40481a',last,p,.015,n=4)
        last=p
        if i%29==0:
            for j in range(int(R(4,17))):
                leaf(P(greens[:6]),p+V((sin(j*.5)*.064,-.09,-j*.042)),(.079*(-1)**j,-.028,-.12),.054)
        for j in range(4):
            leaf(P(greens[:6]),p,(R(-.244,.244),R(-.174,.043),R(-.246,.188)),.071)
        if i%23<4 and R(0,1)>.14:
            flower(p+V((R(-.12,.12),-.186,R(-.13,.14))),R(.061,.108),'Rose',pinks,R(-.35,.67))
    for j in range(19):
        x=s*R(1.42,4.63)
        y=R(-4.65,-3.3)
        if abs(x-path(y))<1.33:continue
        daisies(x,y,height(x,y),.22,4,.041,cream)
# Clover and tiny daisies at roof edge
for j in range(154):
    x=R(-4.65,4.65)
    y=R(-.32,.67)
    z=roof(x,y) if y>0 else roof(x,0)+.16
    p=stem(x,y,z,R(.217,.386))
    flower(p,.053,'Cherry Umbel',cream if j%3 else golden)
# Fringes on the lip of the turf and small clumps along the road.
def tuft(x,y,z,h,count,trail=False):
    for j in range(count):
        a=R(0,tau)
        dx,dy=cos(a),sin(a)
        reach=h*R(.12,.76)
        p=V((x+dx*.032,y+dy*.032,z))
        d=V((reach*dx+.15*h,reach*dy,h*R(.43,1.14)))
        if trail:
            d.y=-abs(d.y)-.055
            d.z*=-1
        side=V((-dy,dx,0))*R(.006,.019)
        mid=p+d*.53+V((0,0,.033))
        add(P(straw[:5]),[p-side,p+side,mid+side*.65,mid-side*.65,p+d],[(0,1,2,3),(3,2,4)])
for j in range(2100):
    x=R(-4.99,4.99)
    y=R(-.44,-.05)
    z=roof(x,0)+.204*sqrt(max(0,1-((y+.065)/.414)**2))
    tuft(x,y,z,R(.084,.27)*(.91+.24*sin(x*6)+.14*cos(11*x)),8,y<-.371 and R(0,1)<.47+.4*sin(x*5))
for j in range(1300):
    y=R(-7.3,-1.22)
    s=P([-1,1])
    x=path(y)+s*(1.14+.13*sin(y*3)+.095*cos(y*5)-.04*y+R(-.11,1.61))
    if abs(x)>1.12:tuft(x,y,height(x,y)-.014,R(.09,.234),9)
for j in range(670):
    x=R(-4.35,4.35)
    y=R(-2.39,-.66)
    z=4.0-.296*abs(x)
    tuft(x,y,z,R(.125,.255),9)
# Smooth tree trunks only, retain crisp folds of leaves.
exec(after.replace("['grass','road','gold']","['grass','road','gold','bark']"))
