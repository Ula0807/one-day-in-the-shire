import {
  paintUV,
  carved,
  beam,
  boards,
  walnut,
  steel,
  lime,
} from './finishes.js'
import { tankard } from './cooperage.js'
import { shapeTree, treeMaterials } from './tavernTrees.js'
import * as T from 'three'
import { height } from './terrain.js'
import { garden } from './tavernGarden.js'

const palette = [
  0xac693d, 0x68351f, 0xd59956, 0x42241b, 0xffc159, 0x382a22, 0xa5351b,
  0x114532, 0x978877, 0xb64d32, 0x963c21, 0xe9cc9e, 0x6a462a,
].map((c) => new T.Color(c))
const anchors = [
  [-5, -10],
  [6, -13],
  [2.58, -17.63],
]
let model

// Offsets are measured from the door. Keep the bench and cask on the game's slope.
export function unpackTavern(bytes) {
  const view = new DataView(bytes)
  let cursor = 0
  function uint() {
    const n = view.getUint32(cursor, true)
    cursor += 4
    return n
  }
  function point() {
    const v = [0, 2, 4].map((d) => view.getInt16(cursor + d, true) / 1000)
    cursor += 6
    return v
  }
  function mesh(offsets = [0]) {
    const count = uint(),
      size = uint()
    const pos = new Float32Array(count * 3),
      colors = new Float32Array(count * 3)
    const uv = new T.BufferAttribute(new Float32Array(count * 2), 2)
    const parts = new Uint8Array(count)
    for (let i = 0; i < count; i++) {
      const [x, y, z] = point()
      const pigment = view.getUint8(cursor++),
        part = view.getUint8(cursor++)
      pos.set([x, y + offsets[part], z], i * 3)
      palette[pigment].toArray(colors, i * 3)
      if (offsets.length === 1) continue
      parts[i] = part
      // The posts are vertical. The gable follows the pitch of the roof.
      const axis = Math.abs(x) < 2.7 ? 1.65 : 3.74
      const post =
        Math.abs(Math.abs(x) - axis) < 0.24 &&
        y <= 2.72 &&
        Math.abs(z - 2) < 0.24
      const tile =
        pigment === 4 || pigment === 5
          ? steel
          : pigment === 8 || pigment === 11 || pigment === 9
            ? lime
            : pigment === 6
              ? boards
              : pigment === 0 || pigment === 1 || pigment === 2
                ? beam
                : walnut
      let u = 0.5 + x * 0.105 + z * 0.014,
        v = 0.1 + y * 0.15
      if (tile === boards) {
        u = 0.5 + x * 0.41
        v = 0.1 + y * 0.34
      } else if (post) {
        u = 0.038 + y * 0.336
        v =
          (axis === 1.65 ? 0.461 : 0.68) +
          (Math.abs(x) - axis) * 0.32 +
          (z - 2) * 0.255
      } else if (y > 2.36 && z > 0) {
        u = 0.5 + x * 0.102
        v = 0.48 + (y + 0.297 * Math.abs(x) - 3.8) * 0.16 + z * 0.04
      }
      paintUV(uv, i, tile, u, v)
    }
    const geo = new T.BufferGeometry()
    geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes, cursor, size), 1))
    cursor += size * 2
    geo.setAttribute('position', new T.BufferAttribute(pos, 3))
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    geo.setAttribute('uv', uv)
    geo.computeVertexNormals()
    geo.computeBoundingBox()
    if (offsets.length > 1) geo.userData.parts = parts
    return geo
  }
  const base = height(0, -14) - 0.1
  const inn = mesh([
    0,
    height(-2.87, -11.12) - base,
    height(3.14, -11.11) - base,
  ])
  const trees = anchors.map(([x, z], species) => {
    const geo = mesh()
    const count = view.getUint16(cursor, true)
    cursor += 2
    const tips = Array.from({ length: count }, point)
    return { geo: shapeTree(geo, x, z, tips, species), x, z, tips }
  })
  if (cursor !== bytes.byteLength) throw Error('Повреждён файл таверны')
  return { inn, trees }
}

export async function loadTavern() {
  const result = await fetch(new URL('./tavern.bin', import.meta.url))
  if (!result.ok) throw Error('Таверна: ' + result.status)
  model = unpackTavern(await result.arrayBuffer())
}

export function tavern(scene, b, x, y, z) {
  const material = carved
  function place(geometry, name, x, y, z, finish) {
    const mesh = new T.Mesh(geometry, finish?.regular ?? material)
    if (finish) mesh.userData.finish = finish
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = name
    scene.add(mesh)
  }
  place(facade(model.inn), 'green-dragon', x, y, z)
  const bark = treeMaterials()
  for (const tree of model.trees)
    place(
      tree.geo,
      'tavern-tree',
      tree.x,
      height(tree.x, tree.z) - 0.09,
      tree.z,
      bark,
    )
  garden(scene, model.trees, y, z)
  b.put('knob', 0xffc152, 0, 1.17, 0.368, 0.096)
  // Edge the existing fence only, leaving both routes and pickups open.
  for (let j = 0; j < 11; j++) {
    const u = 3.08 + j * 0.356
    const v = 5 + (u - 3) * 0.25
    const h = height(u, z + v) - y
    b.put(
      'rock',
      j % 3 ? 0xb9a68c : 0x918479,
      u,
      h + 0.09,
      v,
      0.252,
      0.225,
      0.21,
      0,
      j * 0.63,
      j * 0.19,
    )
  }
  const top = height(3.14, -11.11) - y + 0.883
  b.model('tankard', tankard, 3.14, top, 2.89, 1.16, -0.31)
}

// Sculta stores the original bench and cask as interleaved parts 1 and 2.
// Keep the source intact for loading tests and use the village props instead.
export function facade(inn) {
  const g = new T.BufferGeometry()
  for (const [key, attr] of Object.entries(inn.attributes))
    g.setAttribute(key, attr)
  const parts = inn.userData.parts
  g.setIndex(
    new T.BufferAttribute(
      inn.index.array.filter((i) => parts[i] === 0),
      1,
    ),
  )
  return g
}
