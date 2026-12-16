"""Bake the original chestnut pony from millimetre cross-sections.
Run from project root with Python, numpy, scipy, scikit-image, trimesh
and fast-simplification. None of these are needed by the browser.
"""
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes
from trimesh import Trimesh
from fast_simplification import simplify

step = 7
origin = [-350, -42, -819]
x, y, z = np.ogrid[-350:351:7, -42:1624:7, -819:1281:7]
x, y, z = [v.astype('f') for v in (x, y, z)]
x = abs(x)


def union(a,b,k):
    return np.minimum(a,b)-np.maximum(k-abs(a-b),0)**2/(4*k)


def loft(axis,u,v,rows):
    # Station, centre, width and depth radii.
    t,c,w,d=np.array(rows).T
    center,width,depth = PchipInterpolator(t,np.stack([c,w,d]),axis=1)(axis.clip(t[0],t[-1])).astype('f')
    side=(np.sqrt((u/width)**2+((v-center)/depth)**2)-1)*np.minimum(width,depth)
    return np.maximum(side,np.maximum(t[0]-axis,axis-t[-1]))


def muscle(a,b,c,rx,ry,rz,tilt=0):
    m,n=np.cos(tilt),np.sin(tilt)
    return (np.sqrt(((x-a)/rx)**2+(((y-b)*m+(z-c)*n)/ry)**2+
                    (((z-c)*m-(y-b)*n)/rz)**2)-1)*min(rx,ry,rz)


body=loft(z,x,y,[
    (-718,916,12,16),(-680,906,159,153),(-589,891,220,239),(-461,887,241,269),
    (-315,872,229,251),(-162,846,226,240),(27,836,262,272),(154,846,266,280),
    (305,859,243,291),(423,875,210,276),(528,865,163,204),(581,879,102,122),(606,869,10,12)])
body=union(body,muscle(128,869,364,106,261,123,-.43),44)
body=union(body,muscle(0,1082,309,94,83,197,.03),35)
neck=loft(y,x,z,[(744,455,39,57),(880,461,154,168),(1004,453,183,236),
    (1120,493,164,217),(1220,566,133,177),(1331,679,102,148),
    (1416,755,87,113),(1470,786,54,67),(1484,798,10,10)])
neck=union(neck,muscle(77,1147,542,73,314,117,.61),29)
body=union(body,neck,91)

# Skull coordinates along the nasal bridge and perpendicular to the face.
def local(y,z):
    return .6*(z-824)-.8*(y-1355),.8*(z-824)+.6*(y-1355)


a,b=local(y,z)
skull=loft(a,x,b,[(-125,-18,6,12),(-96,-12,74,86),(-53,-8,102,118),
  (5,-11,123,136),(68,-21,128,138),(120,-26,110,126),(185,-24,104,111),
  (259,-15,96,98),(315,-7,93,91),(369,4,94,87),(407,3,95,84),
  (439,5,84,66),(460,12,59,48),(471,21,5,7)])
skull=union(skull,muscle(65,1261,823,68,99,105,.18),22)
skull=union(skull,muscle(100,1360,907,22,44,55,.64),15)
skull=union(skull,muscle(70,1071,1091,36,49,39,.2),11)
# Recess the nostrils, eye sockets, and the hollow below the cheekbone.
skull=-union(-skull,muscle(97,1072,1111,24,31,24,.29),7)
skull=-union(-skull,muscle(120,1361,914,20,23,30),7)
skull=-union(-skull,muscle(144,1225,957,36,64,70,-.58),12)
body=union(body,skull,36)

fore=loft(y,x-145,z,[(30,424,45,48),(96,406,41,46),(148,392,44,46),
    (207,394,29,34),(352,400,33,40),(413,410,47,55),(472,397,42,49),
    (584,377,66,79),(693,355,79,103),(808,392,81,120),(940,407,49,62)])
hind=loft(y,x-156,z,[(32,-416,47,51),(93,-441,40,49),(145,-458,44,47),
    (205,-466,31,36),(331,-487,36,43),(409,-492,50,66),(470,-455,52,84),
    (577,-416,76,122),(699,-411,99,161),(807,-448,104,181),
    (945,-461,84,158),(1064,-460,39,87)])
body=union(union(body,fore,52),hind,80)
body=union(body,muscle(153,780,-543,83,251,119,-.21),54)
body=union(body,muscle(156,665,-351,75,139,112,-.3),48)
body=gaussian_filter(body,1.05)
v,f,_,_=marching_cubes(body,0)
v,f=simplify(v,f,target_count=13400,agg=5)
mesh=Trimesh(v*step+origin,f)
mesh.fix_normals()
v=mesh.vertices
normals=mesh.vertex_normals
assert mesh.is_watertight and len(mesh.split())==1
x,y,z=v.T
x=abs(x)
a,b=local(y,z)


def smooth(x,l,r):
    t=np.clip((x-l)/(r-l),0,1)
    return t*t*(3-2*t)


def paint(rgb,t):
    t=np.asarray(t)[:,None]
    col[:]=col*(1-t)+np.array(rgb)*t


# Chestnut points, muzzle, stockings and baked occlusion between limbs.
col=np.tile([160.,78.,44.],(len(v),1))
paint([102,40,19],smooth(y,870,1160)*.62)
paint([216,133,75],smooth(y,900,570)*.64)
paint([79,36,23],smooth(y,610,140))
paint([236,222,193],smooth(y+12*np.sin(z*.097)+9*np.sin(x*.07),202,170))
face=(z>760)&(y>820)
paint([76,49,40],smooth(a,238,394)*face)
paint([46,26,19],smooth(np.hypot(y-1361,z-914),76,28)*smooth(x,55,96))
paint([34,19,17],smooth(np.hypot(y-1072,z-1111),45,17)*smooth(x,47,86))
# Directional samples from the signed distance field.
ao=np.zeros(len(v))
for length in [20,48,100,170]:
    d=map_coordinates(body,((v+length*normals-origin)/step).T,order=1,mode='constant',cval=length)
    ao+=np.clip(1-d/length,0,1)*.135
col*=((1-ao)*(.76+.24*smooth(normals[:,1],-.95,.5)))[:,None]
# Packed little-endian arrays: vertex count, xyz, normals, sRGB, indices.
out=Path('src/pony.bin')
with out.open('wb') as stream:
    for array in [np.array([len(v)],'<u4'),np.round(v*10).astype('<i2'),
                  np.round(normals*127).astype('i1'),col.clip(0,255).astype('u1'),mesh.faces.astype('<u2')]:
        stream.write(array.tobytes())
print(len(v),len(mesh.faces),out.stat().st_size)
