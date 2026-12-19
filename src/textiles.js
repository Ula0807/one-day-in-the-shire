import * as T from 'three'
import { maps } from './materials.js'
import { combine, finish } from './craft.js'

export function fabric(key, power = 2, vertices = false) {
  return new T.MeshLambertMaterial({
    map: maps[key] || null,
    color: new T.Color().setScalar(power),
    vertexColors: vertices,
    side: T.DoubleSide,
  })
}

// Original craft details and freshly upholstered panels share a single frame.
export function upholstered(parts) {
  const groups = [[], [], []]
  for (const part of parts) groups[part.userData.panel || 0].push(part)
  const g = combine(groups.flat())
  let start = 0
  groups.forEach((list, k) => {
    const size = list.reduce((n, p) => n + p.index.count, 0)
    g.addGroup(start, size, k)
    start += size
  })
  return g
}
export function armMaterials() {
  const jacquard = fabric('quatrefoil_jacquard_fabric', 2.48, true)
  jacquard.bumpMap = maps.quatrefoil_jacquard_fabric || null
  jacquard.bumpScale = 0.016
  return [finish, fabric('wool_boucle', 1.72, true), jacquard]
}
export function pillow() {
  const g = new T.SphereGeometry(1, 32, 18)
  const { position: p, uv } = g.attributes
  const bend = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.4)
  for (let i = 0; i < p.count; i++) {
    const x = bend(p.getX(i)),
      z = bend(p.getZ(i)),
      y = bend(p.getY(i))
    p.setXYZ(i, x * 0.5, y * 0.5 - 0.07 * (1 - x * x) * (1 - z * z), z * 0.5)
    uv.setXY(i, x * 0.5 + 0.5, z * 0.5 + 0.5)
  }
  g.computeVertexNormals()
  return g
}
export function curtains() {
  const pieces = []
  for (const s of [-1, 1]) {
    const g = new T.PlaneGeometry(1, 1, 80, 16)
    const { position: p, uv } = g.attributes
    const colors = []
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i),
        a = u * 17 * Math.PI + 0.4 * v
      const pull = Math.pow(Math.sin(Math.PI * v), 2)
      p.setXYZ(
        i,
        s * (2.08 * u + (1 - u) * (0.015 + 0.27 * pull)),
        0.39 + 2.55 * v + 0.048 * Math.sin(a) * (1 - v),
        -0.72 + (0.106 + 0.023 * pull) * Math.cos(a),
      )
      const tone = 0.71 + 0.27 * Math.cos(a)
      colors.push(tone, tone, tone)
      uv.setXY(i, u * 1.6, v * 2)
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    // Mirror the winding on the left panel.
    if (s < 0) {
      const ix = g.index.array
      for (let i = 0; i < ix.length; i += 3)
        [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]
    }
    g.computeVertexNormals()
    pieces.push(g)
  }
  return combine(pieces)
}
export function runner() {
  const g = new T.PlaneGeometry(1, 1, 24, 64)
  const { position: p, uv } = g.attributes,
    colors = []
  for (let i = 0; i < p.count; i++) {
    const x = uv.getX(i) - 0.5,
      t = (0.5 - uv.getY(i)) * 2.76
    const drop = Math.max(0, Math.abs(t) - 0.92)
    const fold = Math.cos(x * 31) * drop
    p.setXYZ(
      i,
      x * 0.584,
      0.02 - drop + 0.024 * fold,
      Math.sign(t) *
        (Math.min(0.92, Math.abs(t)) +
          Math.min(0.061, drop * 1.65) +
          fold * 0.044),
    )
    const edge =
      (Math.abs(x) > 0.39 && Math.abs(x) < 0.46) ||
      (Math.abs(t) > 1.24 && Math.abs(t) < 1.33)
    colors.push(...new T.Color(edge ? 0x784320 : 0xd9b378).toArray())
    uv.setY(i, uv.getY(i) * 3)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}
