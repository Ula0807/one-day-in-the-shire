"""Sculta construction in metres. X right, Y uphill, Z up. Origin at the pub door."""
from math import sin, cos, atan2, degrees, hypot, sqrt
from pathlib import Path
lines=[]
colors=dict(oak='89502b',walnut='542817',pine='ba7940',dark='361e18',gold='e3a34b',iron='362d25',plaster='ffdea1',glass='ffae42',door='96321a',sign='114532',stone='928373',smoke='625955',brick='ab492c',tile='74311e',lime='dcc399')
def part(name,mat,body,x,y,z,rx=0,rz=0):
    color=tuple(round((v/255)**2.2,4) for v in bytes.fromhex(colors[mat]))
    rot=f' | rotate({rx},0,{rz})' if rx or rz else ''
    lines.append(f'{name}_{mat}_{len(lines)} = {body}{rot} | move({x:.5f},{y:.5f},{z:.5f}) | mat("{mat}", color={color})')
def box(n,m,x,y,z,a,b,c,r=0):
    rotation = f" | rotate(0,{r},0)" if r else ""
    part(n,m,f"box({a},{b},{c})"+rotation,x,y,z)
def wheel(n,m,x,y,z,r,d,hole=0):
    cut=f' | cut(cyl({hole},1))' if hole else ''
    part(n,m,f'cyl({r},{d})'+cut,x,y,z,90)
def beam(m,x,z,u,v,y,w,d):
    box('beam',m,(x+u)/2,y,(z+v)/2,hypot(u-x,v-z),d,w,degrees(atan2(z-v,u-x)))
# round door, raised rim and mouldings
wheel('door','door',0,-.12,1.17,1.16,.19)
for r,t,y,m in [(1.37,.23,-.145,'walnut'),(1.308,.075,-.24,'oak'),(1.176,.038,-.27,'pine'),(1.06,.018,-.224,'gold'),(.17,.17,-.25,'iron'),(.125,.1,-.28,'gold')]:
    wheel('door',m,0,y,1.17,r,.055,r-t)
for i in range(-5,6):
    x=i*.19
    box('seam','dark',x,-.217,1.17,.012,.008,2*sqrt(1.14**2-x*x))
for s in [-1,1]:
    box('strap','iron',-.735,-.246,1.17+s*.46,.65,.044,.077)
    for x in [-.93,-.7,-.47]:
        wheel('rivet','gold',x,-.28,1.17+s*.46,.024,.026)
    x=s*2.714
    for r,t,y,m in [(.655,.16,-.16,'walnut'),(.58,.065,-.22,'pine'),(.518,.518,-.17,'glass'),(.48,.025,-.235,'gold')]:
        wheel('window',m,x,y,1.32,r,.1,r-t)
    for a in range(-2,3):
        q=a*.16
        length=sqrt(.49**2-q*q)
        for k in [-1,1]:
            beam('iron',(q-length)*.707+x,1.32+k*(q+length)*.707,(q+length)*.707+x,1.32+k*(q-length)*.707,-.245,.017,.024)
    for j in [0,90]:
        box('sash','walnut',x,-.27,1.32,1.04,.061,.055,j)
    box('sill','oak',x,-.31,.705,1.48,.54,.11)
    box('planter','walnut',x,-.36,.55,1.29,.43,.27)
    for z in [.45,.64]:
        box('trim','pine',x,-.36,z,1.36,.47,.035)
    # porch posts on stone plinths
    for u in [1.65,3.74]:
        x=s*u
        top=3.79-.297*u
        box('pillar','oak',x,-2,top/2,.21,.23,top)
        for z,w,h,m in [(.16,.4,.4,'stone'),(.39,.45,.095,'lime'),(.51,.28,.14,'walnut'),(.61,.26,.05,'pine'),(2.36,.29,.12,'walnut'),(2.46,.34,.08,'pine'),(2.55,.4,.13,'oak')]:
            box('capital',m,x,-2,z,w,w,h)
        for k in [-1,1]:
            if u<3 or k==-s:beam('oak',x,2.0,x+.66*k,2.7,-2,.12,.17)
    box('roof','tile',s*2.15,-.88,3.19,4.59,3.18,.16,s*16.5)
    beam('walnut',0,3.86,s*4.52,2.52,-2.46,.235,.22)
    beam('pine',0,3.84,s*4.55,2.49,-2.582,.037,.035)
    for j in range(1,8):
        x=j*.53*s
        box('truss','oak',x,-2,3.25-abs(x)*.148,.09,.16,max(.04,1.06-abs(x)*.296))
box('lintel','walnut',0,-2,2.72,8.35,.27,.22)
box('lintel','pine',0,-2.15,2.64,8.4,.04,.045)
for w,h,y,m in [(2.56,.86,-2.58,'walnut'),(2.45,.78,-2.66,'gold'),(2.41,.74,-2.69,'sign')]:
    box('board',m,0,y,3.12,w,.095,h)
for s in [-1,1]:
    box('clamp','iron',1.17*s,-2.75,3.12,.064,.043,.94)
    for k in [-1,1]:wheel('bolt','gold',1.17*s,-2.79,3.12+.32*k,.027,.035)
# bench and cask at the game's furniture coordinates
for k in [-1,1]:
    box('seat','pine',-2.87,-2.88+.12*k,.44,1.59,.216,.085)
    box('back','oak',-2.87,-2.66,.768+.1*k,1.62,.079,.173)
    for j in [-1,1]:
        box('foot','walnut',-2.87+.59*k,-2.88+j*.16,.18,.11,.11,.54)
    box('rail','walnut',-2.87+.59*k,-2.61,.62,.1,.09,.68)
    for z in [.668,.868]:wheel('peg','gold',-2.87+.59*k,-2.71,z,.019,.02)
for i in range(5):
    r=[.289,.319,.34,.319,.289][i]
    part('cask','oak',f'cyl({r},0.165)',3.14,-2.89,.081+i*.16)
    if i!=2:part('hoop','iron',f'cyl({r+.014},0.045)',3.14,-2.89,.081+i*.16)
part('lid','pine','cyl(0.269,0.02)',3.14,-2.89,.814)
# chimney
box('stack','lime',-2.024,1.15,3.91,.65,.64,2.21)
for z,w,m in [(4.8,.74,'brick'),(4.97,.83,'walnut'),(5.08,.76,'brick')]:
    box('cap',m,-2.024,1.15,z,w,w,.123)
for x in [-2.2,-1.85]:
    for z,r,h in [(5.31,.136,.4),(5.5,.165,.075)]:
        part('pot','brick',f'cyl({r},{h}) | cut(cyl(.097,1))',x,1.15,z)
Path('inn.sculta').write_text('\n'.join(lines)+'\n')
import json; Path("palette.json").write_text(json.dumps(colors))
