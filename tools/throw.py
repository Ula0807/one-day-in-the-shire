"""blender -b -t 2 -P tools/throw.py  (Blender 4.3, from project root)."""
import bpy
import math
from pathlib import Path
from mathutils import Vector

# Tailor across the rolled back, down the left side of the cushion and
# over the front edge. Each station is height, depth, centre, half width.
stations = [
    (1.14,-.685,-.24,.23), (1.38,-.685,-.25,.214),
    (1.61,-.657,-.247,.21), (1.659,-.6,-.235,.218),
    (1.666,-.48,-.23,.225), (1.639,-.344,-.212,.228),
    (1.576,-.245,-.205,.219), (1.49,-.175,-.194,.211),
    (1.33,-.148,-.193,.196), (1.12,-.106,-.22,.177),
    (.95,-.083,-.24,.135), (.78,-.056,-.249,.121),
    (.61,-.037,-.245,.124), (.568,.043,-.232,.13),
    (.563,.181,-.224,.134), (.571,.36,-.208,.147),
    (.539,.50,-.202,.162), (.484,.548,-.194,.176),
    (.392,.567,-.19,.186), (.21,.566,-.186,.2),
    (.184,.565,-.184,.203), (.165,.564,-.183,.205),
    (.153,.563,-.182,.206), (.14,.56,-.18,.208),
]
bpy.ops.wm.read_factory_settings(use_empty=True)
verts, faces, coords, colors = [], [], [], []
length = 0
N = 22
for j, (y,z,c,w) in enumerate(stations):
    if j:
        length += math.dist((y,z), stations[j-1][:2])
    tangent = Vector(stations[min(j+1,len(stations)-1)][:2]) - Vector(stations[max(j-1,0)][:2])
    dy,dz = tangent.normalized()
    free = max(0, 1-j/3, min(1,(j-16)/4))
    for i in range(N+1):
        u = 2*i/N-1
        phase = 10*u + .95*math.sin(4*length+u) + length
        fold = math.sin(phase) + .42*math.cos(1.7*phase+length)
        lift = (.012+.013*free) * (1.34+fold)
        sag = free*(.052*u+.02*math.sin(4*u+length))
        verts.append((c+u*w*(1+.33*free+.15*math.sin(3*length))+ .047*math.sin(4*length), -(z-dy*lift), y+dz*lift+sag))
        coords.append(((u+1)*.39,length*1.78))
        border = j in (19,21) or i in (1,N-1)
        tint = (.94,.55,.23,1) if border else (.52,.112,.049,1)
        colors.append(tint)
        k = len(verts)-1
        if i and j:
            faces.append((k-N-2,k-1,k,k-N-1))
mesh = bpy.data.meshes.new("Herringbone")
mesh.from_pydata(verts,[],faces)
uv = mesh.uv_layers.new()
for loop in mesh.loops:
    uv.data[loop.index].uv = coords[loop.vertex_index]
color = mesh.color_attributes.new("Dye","FLOAT_COLOR","POINT")
for i, rgba in enumerate(colors):
    color.data[i].color = rgba
obj = bpy.data.objects.new("Throw",mesh)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
bpy.ops.object.shade_smooth()
mod = obj.modifiers.new("Soft folds","SUBSURF")
mod.levels = mod.render_levels = 1
mat = bpy.data.materials.new("Wool")
mat.roughness = .97
mesh.materials.append(mat)
bpy.ops.export_scene.gltf(filepath=str(Path.cwd()/"src/throw.glb"),export_apply=True,
    export_vertex_color="ACTIVE", export_normals=True, export_texcoords=True)
