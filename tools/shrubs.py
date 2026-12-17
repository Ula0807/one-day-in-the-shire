"""Pack Bush-01..04 from Shapespark's CC0 exterior glTF. See ASSET_LICENSES.md."""
import base64
import hashlib
import io
import json
from pathlib import Path
import struct
import sys

from PIL import Image

# The material / image indices below belong to this particular release.
source = Path(sys.argv[1]).read_bytes()
if hashlib.sha256(source).hexdigest() != 'ac33eec69ab0ace22817af29a40a8cf3a4bdf5e560ffdd060a5cd9c4b9b7a2b7':
    raise ValueError('Expected the Shapespark low-poly exterior kit listed in ASSET_LICENSES.md')
data = json.loads(source)
buf = base64.b64decode(data['buffers'][0]['uri'].split(',')[1])


def view(index):
    desc = data['bufferViews'][index]
    offset = desc.get('byteOffset', 0)
    return buf[offset:offset + desc['byteLength']]


def read(index):
    accessor = data['accessors'][index]
    fmt = {5126: 'f', 5123: 'H', 5125: 'I'}[accessor['componentType']]
    dim = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1}[accessor['type']]
    return struct.iter_unpack('<' + fmt * dim, view(accessor['bufferView']))


ids = [1, 2, 9, 10, 11, 12]
size = 512
atlas = Image.new('RGBA', (3 * size, 2 * size))
for i, n in enumerate(ids):
    im = Image.open(io.BytesIO(view(data['images'][n]['bufferView'])))
    tile = im.convert('RGBA').resize((size, size), Image.Resampling.LANCZOS)
    atlas.paste(tile, (i % 3 * size, i // 3 * size))
atlas.save('src/shrubs.webp', quality=90, method=6)

out = bytearray()
for node in data['nodes'][13:17]:
    positions, indices = [], []
    for part in data['meshes'][node['mesh']]['primitives']:
        cell = ids.index(part['material'])
        indices.extend(len(positions) + i for i, in read(part['indices']))
        uv = read(part['attributes']['TEXCOORD_0'])
        for xyz, (u, v) in zip(read(part['attributes']['POSITION']), uv):
            positions.append((*xyz, (cell % 3 + u) / 3, (cell // 3 + v) / 2))
    out += struct.pack('<HH', len(positions), len(indices))
    for row in positions:
        out += struct.pack('<5f', *row)
    out += struct.pack('<%dH' % len(indices), *indices)
Path('src/shrubs.bin').write_bytes(out)
