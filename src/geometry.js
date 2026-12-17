import {
  joinery,
  fittings,
  carved,
  glazing,
  finishedShape,
} from './finishes.js'
import { apple } from './botany.js'
import { finish as craft } from './craft.js'
import { surfaces } from './materials.js'
import * as T from 'three'
const shapes = {
  ball: new T.SphereGeometry(1, 12, 9),
  leaf: new T.IcosahedronGeometry(1, 1),
  bud: new T.IcosahedronGeometry(1, 0),
  box: new T.BoxGeometry(),
  log: new T.CylinderGeometry(0.85, 1, 1, 9),
  post: new T.CylinderGeometry(1, 1, 1, 16),
  ring: new T.TorusGeometry(1, 0.095, 6, 36),
  turf: new T.SphereGeometry(1, 32, 12, Math.PI, Math.PI, 0, Math.PI / 2),
  arch: new T.TorusGeometry(1, 0.09, 7, 32, Math.PI),
  disc: new T.CircleGeometry(1, 40),
}
shapes.limb = new T.CylinderGeometry(0.41, 1, 1, 6)
shapes.apple = apple()
shapes.cask = new T.LatheGeometry(
  [
    [0, -0.5],
    [0.83, -0.5],
    [0.98, -0.19],
    [1, 0],
    [0.98, 0.19],
    [0.83, 0.5],
    [0, 0.5],
  ].map((p) => new T.Vector2(...p)),
  14,
)
shapes.rock = new T.DodecahedronGeometry(1, 0)
shapes.step = shapes.ball
shapes.pebble = shapes.bud
shapes.masonry = shapes.box
shapes.pane = shapes.disc
const simple = {
  knob: new T.SphereGeometry(1, 7, 5),
  rim: new T.TorusGeometry(1, 0.095, 4, 24),
  ball: new T.SphereGeometry(1, 8, 6),
  post: new T.CylinderGeometry(1, 1, 1, 8),
  limb: new T.CylinderGeometry(0.41, 1, 1, 5, 1, true),
  log: new T.CylinderGeometry(0.85, 1, 1, 7),
}
function gradient(geo, bottom, top) {
  const p = geo.attributes.position,
    colors = []
  for (let i = 0; i < p.count; i++) {
    const k = (p.getY(i) + 1) * 0.5
    colors.push(...new T.Color(bottom).lerp(new T.Color(top), k).toArray())
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
}

shapes.pane = shapes.disc.clone()
gradient(shapes.pane, 0xff9b37, 0xffebad)

shapes.band = new T.CylinderGeometry(1, 1, 1, 14, 1, true)
shapes.door = shapes.plank = shapes.disc
shapes.iron = shapes.stack = shapes.box
shapes.lantern = new T.CylinderGeometry(1, 1, 2, 6)
shapes.knob = shapes.ball
shapes.rim = shapes.ring
shapes.sod = shapes.arch
shapes.hoop = shapes.ring
export const V = T.Vector3
export function builder(scene) {
  let seed = 718
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const batches = new Map(),
    dummy = new T.Object3D()
  let basis = new T.Matrix4()
  function frame(x = 0, y = 0, z = 0, a = 0) {
    basis.makeRotationY(a).setPosition(x, y, z)
  }
  function put(shape, col, x, y, z, w, h = w, d = w, ax = 0, ay = 0, az = 0) {
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    if (ax.isQuaternion) dummy.quaternion.copy(ax)
    else dummy.rotation.set(ax, ay, az, 'YXZ')
    // Use the long dimension for the grain, including upright mullions
    // and ceiling joists. Rotate the unit cube without changing its bounds.
    if (shape === 'box' && h > w && h > d) {
      dummy.rotateZ(Math.PI / 2)
      dummy.scale.set(h, w, d)
    } else if (shape === 'box' && d > w && d > h) {
      dummy.rotateY(Math.PI / 2)
      dummy.scale.set(d, h, w)
    }
    dummy.updateMatrix()
    // Group foliage spatially so offscreen trees can be culled together.
    if (shape === 'leaf')
      shape += ':' + Math.floor(x / 12) + ':' + Math.floor(z / 12)
    if (!batches.has(shape)) batches.set(shape, [])
    batches
      .get(shape)
      .push([dummy.matrix.clone().premultiply(basis), new T.Color(col)])
  }
  function stick(col, start, end, r, type = 'log') {
    const a = new V(...start),
      b = new V(...end),
      mid = a.clone().lerp(b, 0.5)
    put(
      type,
      col,
      ...mid,
      r,
      a.distanceTo(b),
      r,
      new T.Quaternion().setFromUnitVectors(
        new V(0, 1, 0),
        b.sub(a).normalize(),
      ),
    )
  }
  function outdoorPalette() {
    const { bark, wall, stone, roof, brick } = surfaces()
    const wood = joinery,
      metal = fittings
    const apple = new T.MeshPhongMaterial({
      vertexColors: true,
      shininess: 18,
      specular: 0x49332b,
    })
    const pane = glazing()
    return {
      masonry: joinery,
      pane,
      lantern: new T.MeshLambertMaterial({
        emissive: 0xffb335,
        emissiveIntensity: 0,
      }),
      apple,
      limb: bark,
      log: wood,
      box: wood,
      turf: roof,
      sod: joinery,
      arch: joinery,
      disc: wall,
      ring: wood,
      door: wood,
      plank: wood,
      iron: metal,
      knob: metal,
      band: metal,
      rim: metal,
      stack: brick,
      rock: stone,
      step: stone,
      pebble: new T.MeshLambertMaterial({
        map: stone.map,
        color: new T.Color().setScalar(4),
      }),
      cask: wood,
      hoop: wood,
    }
  }
  const props = new Map()
  function model(key, create, x, y, z, k = 1, angle = 0, pitch = 0) {
    if (!props.has(key)) props.set(key, create())
    put(key, 0xffffff, x, y, z, k, k, k, pitch, angle)
  }
  function finish(palette, forms) {
    const assigned = palette || outdoorPalette()
    const mat = new T.MeshLambertMaterial()
    for (const [key, items] of batches) {
      const [shape, cx, cz] = key.split(':')
      const source = props.get(shape) || forms?.[shape] || shapes[shape]
      const material = source.userData.carved
        ? carved
        : props.has(shape)
          ? assigned[shape] || craft
          : assigned[shape] || mat
      const finishShape = (g) =>
        material === joinery || material === fittings
          ? finishedShape(g, shape, !!forms)
          : g
      const geo = finishShape(source),
        detail = ['bud', 'apple'].includes(key)
      const mesh = new T.InstancedMesh(geo, material, items.length)
      items.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, c)
      })
      mesh.castShadow = !detail
      mesh.receiveShadow = true
      mesh.name = key
      if (simple[shape])
        mesh.userData.detail = { normal: finishShape(simple[shape]), high: geo }
      if (shape === 'leaf') {
        const lod = new T.LOD()
        lod.position.set((Number(cx) + 0.5) * 12, 2, (Number(cz) + 0.5) * 12)
        mesh.position.copy(lod.position).negate()
        const distant = new T.InstancedMesh(shapes.bud, mat, items.length)
        distant.instanceMatrix = mesh.instanceMatrix
        distant.instanceColor = mesh.instanceColor
        distant.position.copy(mesh.position)
        distant.castShadow = distant.receiveShadow = true
        lod.addLevel(mesh, 0)
        lod.addLevel(distant, 18, 0.1)
        scene.add(lod)
      } else scene.add(mesh)
    }
    batches.clear()
  }
  return { rand, pick, put, frame, stick, finish, model }
}
