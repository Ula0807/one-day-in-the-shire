"""Pack the approved Sculta GLB and the EZ-Tree meshes. See docs/tavern.md."""
import json, math, struct, sys
from pathlib import Path

source = Path(sys.argv[1])
raw = (source/'inn.glb').read_bytes()
length, = struct.unpack_from('<I', raw, 12)
doc = json.loads(raw[20:20+length])

def accessor(i):
    a = doc['accessors'][i]
    view = doc['bufferViews'][a['bufferView']]
    fmt = {5126:'3f', 5123:'H', 5125:'I'}[a['componentType']]
    pos = 28+length+view.get('byteOffset',0)+a.get('byteOffset',0)
    return list(struct.iter_unpack('<'+fmt,raw[pos:pos+view['byteLength']]))

def pack(points,indices):
    assert len(points)<65536
    print(len(points),'vertices,',len(indices)//3,'triangles')
    return (struct.pack('<II',len(points),len(indices))+
            b''.join(struct.pack('<hhhBB',*(round(x*1000) for x in p),color,part)
                     for p,color,part in points)+struct.pack(f'<{len(indices)}H',*indices))

# Panel, lamp and window illumination are handled by the game's day cycle.
palette = 'oak walnut pine dark gold iron door sign stone brick tile lime'.split()
vertices, faces = [], []
def position(node, p):
    def cross(a,b):
        x,y,z=a
        u,v,w=b
        return y*w-z*v,z*u-x*w,x*v-y*u
    v = [a*b for a,b in zip(p,node.get('scale',(1,1,1)))]
    x,y,z,w = node.get('rotation',(0,0,0,1))
    q = x,y,z
    t = cross(q,v)
    return tuple(a+2*(w*b+c)+d for a,b,c,d in zip(v,t,cross(q,t),node.get('translation',(0,0,0))))

for node in doc['nodes']:
    mesh = doc['meshes'][node['mesh']]
    shape, tint, _ = node['name'].split('_')
    if tint == 'glass':
        continue
    part = 1 if shape in ('seat','foot','back','peg','rail') else 2 if shape in ('cask','hoop','lid') else 0
    primitive, = mesh['primitives']
    base = len(vertices)
    vertices.extend((position(node,p),palette.index(tint),part) for p in accessor(primitive['attributes']['POSITION']))
    faces.extend(base+i for i, in accessor(primitive['indices']))
out = pack(vertices,faces)

# Keep the connected trunk and large limbs. Group leaf origins into
# clusters instead of exporting thousands of individual leaves.
def tree(number, height, angle):
    data = json.loads((source/f'tree{number}.json').read_text())
    scale = height/max(data['v'][1::3])
    def transform(x,y,z):
        # Raise the two low crowns above the orbit camera and rose trellis.
        up=y*scale
        if number<2:
            up+=min(1.37,max(0,up*.86))
        return ((x*math.cos(angle)+z*math.sin(angle))*scale,up,
                (z*math.cos(angle)-x*math.sin(angle))*scale)
    xyz = [transform(*p) for p in zip(*[iter(data['v'])]*3)]
    idx = data['f']
    points,triangles,used = [],[],{}
    i = 0
    while i<len(idx):
        start = idx[i]
        n = idx[i+1]-start-1
        radius = math.dist(xyz[start],xyz[start+n//2])/2
        if radius>.033 or min(xyz[start][1],xyz[start+n+1][1])<2:
            for j in idx[i:i+6*n]:
                if j not in used:
                    used[j]=len(points)
                    points.append((xyz[j],12,0))
                triangles.append(used[j])
        i+=6*n
    clusters={}
    for q in zip(*[iter(data['l'])]*12):
        p = transform(*[(q[k]+q[k+3])*.5 for k in (3,4,5)])
        key = tuple(round(v/.69) for v in p)
        clusters.setdefault(key,[]).append(p)
    centers=[tuple(round(1000*sum(a)/len(a)) for a in zip(*group)) for group in clusters.values()]
    print(len(centers),'clusters')
    return pack(points,triangles)+struct.pack('<H',len(centers))+b''.join(struct.pack('<hhh',*p) for p in centers)

out += tree(0,7.21,2.77)+tree(1,7.69,-1.97)+tree(2,9.68,2.63)
Path('src/tavern.bin').write_bytes(out)
