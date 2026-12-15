import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { height } from './terrain.js'
import { harvest } from './play.js'

// Bake little sculpted parts into one coloured mesh per moving joint.
const ball = new T.SphereGeometry(1, 9, 7)
const tiny = new T.SphereGeometry(1, 6, 4)
const box = new T.BoxGeometry(2, 2, 2)
const pipe = new T.CylinderGeometry(0.8, 1, 2, 10)
const cloth = new T.MeshLambertMaterial({ vertexColors: true })
export function sculpt(root, x = 0, y = 0, z = 0, base = ball, prepareUV) {
  const joint = new T.Bone()
  root.add(joint)
  joint.position.set(x, y, z)
  const parts = []
  function add(c, x, y, z, w, h = w, d = w, rx = 0, rz = 0, shape = base) {
    const geo = shape
      .clone()
      .scale(w, h, d)
      .rotateX(rx)
      .rotateZ(rz)
      .translate(x, y, z)
    const colors = new Float32Array(geo.attributes.position.count * 3)
    const color = new T.Color(c)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    if (prepareUV) prepareUV(geo)
    parts.push(geo)
  }
  add.geometry = (geometry) => parts.push(geometry)
  add.cylinder = (...args) => add(...args, pipe)
  add.block = (...args) => add(...args, box)
  add.done = () => {
    joint.add(new T.Mesh(mergeGeometries(parts), cloth))
    return joint
  }
  return add
}
// Rigid weights let all the joints share a single draw without vertex blending.
export function bindFigure(root, material = cloth) {
  const joints = [...root.children]
  const parts = joints.map((joint, index) => {
    const part = joint.children[0]
    if (!part) return null // A control bone can drive a material instead of a mesh.
    joint.remove(part)
    const geo = part.geometry
    geo.translate(...joint.position.toArray())
    const size = geo.attributes.position.count * 4
    const indices = new Uint16Array(size),
      weights = new Float32Array(size)
    for (let i = 0; i < size; i += 4) {
      indices[i] = index
      weights[i] = 1
    }
    geo.setAttribute('skinIndex', new T.BufferAttribute(indices, 4))
    geo.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
    return geo
  })
  const model = new T.SkinnedMesh(mergeGeometries(parts.filter(Boolean)), material)
  root.add(model)
  root.updateMatrixWorld(true)
  model.bind(new T.Skeleton(joints))
  model.boundingSphere = new T.Sphere(new T.Vector3(0, 0.82, 0), 1.6)
}
function collectible(kind) {
  const root = new T.Group(),
    m = sculpt(
      root,
      0,
      0,
      0,
      kind === 'apple' || kind === 'mushroom' ? ball : tiny,
    )
  if (kind === 'apple') {
    m(0xd13316, 0, 0.135, 0, 0.153, 0.143, 0.148)
    m(0x773915, 0, 0.277, 0, 0.014, 0.074, 0.013, 0, 0.24)
    m(0x73962d, 0.065, 0.313, 0, 0.097, 0.022, 0.048, 0, 0.31)
  } else if (kind === 'honey') {
    m(0xe09313, 0, 0.179, 0, 0.16, 0.17, 0.16)
    m.cylinder(0x935127, 0, 0.345, 0, 0.112, 0.045, 0.112, 0, 0)
    m.cylinder(0xffdf98, 0, 0.277, 0, 0.13, 0.017, 0.13, 0, 0)
    m(0xfff0ac, 0.057, 0.218, 0.14, 0.026, 0.057, 0.014)
  } else if (kind === 'mint') {
    m.cylinder(0x518533, 0, 0.21, 0, 0.018, 0.22, 0.018, 0, 0)
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4
      m(
        j % 2 ? 0x71b438 : 0x438e36,
        0.093 * Math.cos(a),
        0.16 + j * 0.05,
        0.09 * Math.sin(a),
        0.094,
        0.139,
        0.058,
        Math.sin(a),
        -Math.cos(a),
      )
    }
  } else if (kind === 'mushroom') {
    m(0xffe6be, 0, 0.131, 0, 0.083, 0.162, 0.083)
    m(0xb24b21, 0, 0.26, 0, 0.193, 0.111, 0.193)
    m(0xffdaa4, 0, 0.208, 0, 0.166, 0.064, 0.166)
  } else {
    const count = kind === 'lavender' ? 5 : 3
    for (let i = 0; i < count; i++) {
      const a = 2.4 * i,
        x = 0.105 * Math.cos(a),
        z = 0.105 * Math.sin(a),
        h = 0.41 + 0.092 * Math.cos(a)
      m(0x598339, x, h / 2, z, 0.012, h * 0.54, 0.013)
      m(0x6a9c35, x + 0.03, 0.17, z, 0.036, 0.13, 0.019, 0, -0.8)
      if (kind === 'lavender') {
        for (let j = 0; j < 5; j++)
          m(
            j % 2 ? 0x8760cf : 0xb38af5,
            x + 0.016 * Math.cos(j * 3),
            h + 0.04 * j,
            z,
            0.037,
            0.048,
            0.042,
          )
      } else {
        const poppy = kind === 'poppy',
          n = poppy ? 5 : 10
        for (let j = 0; j < n; j++) {
          const t = (j * 2 * Math.PI) / n
          m(
            poppy ? 0xf24124 : 0xfffcee,
            x + 0.064 * Math.sin(t),
            h + 0.028 * Math.cos(t),
            z + 0.056 * Math.cos(t),
            poppy ? 0.062 : 0.033,
            poppy ? 0.046 : 0.022,
            poppy ? 0.058 : 0.036,
          )
        }
        m(poppy ? 0x502618 : 0xffbb1d, x, h + 0.013, z, 0.047, 0.034, 0.048)
      }
    }
  }
  return m.done().children[0].geometry
}
export function gatherings(scene) {
  const groups = []
  for (const kind of new Set(harvest.map((o) => o.kind))) {
    const entries = harvest.filter((o) => o.kind === kind)
    const mesh = new T.InstancedMesh(collectible(kind), cloth, entries.length)
    mesh.name = 'harvest-' + kind
    scene.add(mesh)
    groups.push({ mesh, entries })
  }
  const starGeometry = new T.OctahedronGeometry(1)
  const stars = new T.InstancedMesh(
    starGeometry,
    new T.MeshBasicMaterial({ color: 0xffeb9c }),
    harvest.length,
  )
  stars.frustumCulled = false
  scene.add(stars)
  const matrix = new T.Matrix4()
  return function update(save, p, time) {
    let j = 0
    for (const { mesh, entries } of groups) {
      let i = 0
      for (const obj of entries) {
        const { x, z, kind } = obj
        if (
          save.until[obj.id] > time ||
          (p.x - x) ** 2 + (p.z - z) ** 2 > 13 ** 2
        )
          continue
        const y = height(x, z)
        mesh.setMatrixAt(i++, matrix.makeTranslation(x, y, z))
        const s = 0.032 + 0.013 * Math.sin(time * 0.003 + x)
        stars.setMatrixAt(
          j++,
          matrix
            .makeScale(s, s * 2, s)
            .setPosition(
              x,
              y + (kind === 'apple' || kind === 'mushroom' ? 0.56 : 0.85),
              z,
            ),
        )
      }
      mesh.count = i
      mesh.instanceMatrix.needsUpdate = true
      mesh.frustumCulled = false
    }
    stars.count = j
    stars.instanceMatrix.needsUpdate = true
  }
}
