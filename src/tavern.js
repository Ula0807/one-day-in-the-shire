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
    const uv = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      const [x, y, z] = point()
      const pigment = view.getUint8(cursor++),
        part = view.getUint8(cursor++)
      pos.set([x, y + offsets[part], z], i * 3)
      palette[pigment].toArray(colors, i * 3)
      // Grain follows the door planks and posts. Negative U marks unpainted metal.
      const grain = pigment < 4 || pigment === 6 || pigment === 12
      uv.set(grain ? [x * 0.63 + z * 0.31 + 8, y * 0.17] : [-1, 0], i * 2)
    }
    const geo = new T.BufferGeometry()
    geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes, cursor, size), 1))
    cursor += size * 2
    geo.setAttribute('position', new T.BufferAttribute(pos, 3))
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
    geo.computeVertexNormals()
    geo.computeBoundingBox()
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
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 timber;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n timber=uv;',
      )
    shader.fragmentShader =
      'varying vec2 timber;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      if(timber.x>0.){
        float band=timber.x*163.+sin(timber.y*15.+timber.x*21.)*1.35;
        diffuseColor.rgb*=.94+.08*sin(band)+.045*sin(band*2.7);
      }`,
      )
  }
  function place(geometry, name, x, y, z, finish) {
    const mesh = new T.Mesh(geometry, finish?.regular ?? material)
    if (finish) mesh.userData.finish = finish
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = name
    scene.add(mesh)
  }
  place(model.inn, 'green-dragon', x, y, z)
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
  // Small tankard on the cask. Reuse the game's existing material batches.
  const top = height(3.14, -11.11) - y + 0.825
  b.put('post', 0xcf8145, 3.17, top + 0.11, 2.91, 0.094, 0.22, 0.094)
  for (const dy of [0.027, 0.194])
    b.put('band', 0xffc364, 3.17, top + dy, 2.91, 0.098, 0.021, 0.098)
  b.put('rim', 0xffc364, 3.254, top + 0.11, 2.91, 0.072, 0.077, 0.14)
}
