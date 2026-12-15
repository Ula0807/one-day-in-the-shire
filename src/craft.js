import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, PI } = Math
export const tau = 2 * PI
export const sides = [-1, 1]
export const finish = new T.MeshLambertMaterial({ vertexColors: true })
// One small sheet for the whole village. The first swatch stays white for
// untextured details. All other swatches modulate local vertex colour.
export function loadCraft() {
  if (finish.map) return
  const c = document.createElement('canvas'),
    s = 256
  c.width = c.height = 2 * s
  const g = c.getContext('2d')
  g.fillStyle = 'white'
  g.fillRect(0, 0, c.width, c.height)
  g.save()
  g.fillStyle = '#cee2a5'
  g.fillRect(32, 0, 222, 256)
  g.strokeStyle = '#ffffce'
  g.lineWidth = 7
  g.beginPath()
  g.moveTo(143, 247)
  g.lineTo(143, 8)
  g.stroke()
  g.lineWidth = 4
  for (const sign of sides)
    for (let y = 64; y < 247; y += 32) {
      g.beginPath()
      g.moveTo(143, y)
      g.quadraticCurveTo(143 + sign * 50, y - 35, 143 + sign * 105, y - 44)
      g.stroke()
    }
  g.restore()
  let seed = 105
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let tile = 1; tile < 4; tile++) {
    g.save()
    g.translate((tile % 2) * s, (tile >> 1) * s)
    g.beginPath()
    g.rect(0, 0, s, s)
    g.clip()
    for (let j = 0; j < 1250; j++) {
      const x = rand() * s,
        y = rand() * s
      g.strokeStyle = 'rgba(77,37,15,' + rand() * 0.16 + ')'
      g.lineWidth = 0.6 + rand() * 1.5
      g.beginPath()
      g.moveTo(x, y)
      if (tile === 1)
        g.bezierCurveTo(x + 8, y + 7, x - 8, y + 23, x - 3, y + 76)
      else if (tile === 2) g.arc(x, y, rand() * 7, 0, 5)
      else g.lineTo(x + 7, y - 1)
      g.stroke()
    }
    if (tile === 1)
      for (let i = 0; i < 12; i++) {
        g.fillStyle = '#45170069'
        g.fillRect((i * s) / 12, 0, 1.7, s)
      }
    if (tile === 3)
      for (let row = 0; row < 20; row++)
        for (let i = -1; i < 12; i++) {
          const x = (i * s) / 12 + ((row % 2) * s) / 24,
            y = (row * s) / 20
          const streak = g.createLinearGradient(x, y, x + s / 12, y + 4)
          ;['#824012ac', '#fff6c92b', '#ffeaad4a', '#70300b85'].forEach(
            (a, k) => streak.addColorStop(k / 3, a),
          )
          g.fillStyle = streak
          g.fillRect(x, y, s / 12, s / 20)
          g.fillStyle = '#6325059f'
          g.fillRect(x, y, s / 12, 2)
        }
    g.restore()
  }
  finish.map = new T.CanvasTexture(c)
  finish.map.colorSpace = T.SRGBColorSpace
}
export function swatch(geo, tile = 0) {
  const uv = geo.attributes.uv
  if (tile === 0 || tile === 4) {
    for (let i = 0; i < uv.count; i++) {
      if (tile === 0) uv.setXY(i, 0.028, 0.75)
      else uv.setXY(i, 0.07 + 0.419 * uv.getX(i), 0.51 + 0.48 * uv.getY(i))
    }
    return geo
  }
  for (let i = 0; i < uv.count; i++)
    uv.setXY(
      i,
      (tile % 2) * 0.5 + 0.009 + 0.482 * uv.getX(i),
      tile < 2 ? 0.509 + 0.482 * uv.getY(i) : 0.009 + 0.482 * uv.getY(i),
    )
  return geo
}
export function surface(pos, uv, index, colors, tile = 0) {
  const geo = new T.BufferGeometry()
  for (const [key, data, size] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['color', colors, 3],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(data, size))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return swatch(geo, tile)
}
// Cross sections [height, width radius, depth radius, forward offset, tint, lateral offset].
export function form(rows, tint, n = 12, tile = 0, shape) {
  const pos = [],
    uv = [],
    colors = [],
    index = []
  rows.forEach(([y, w, d = w, z = 0, c = tint, x = 0], j) => {
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        a = u * tau,
        t = j / (rows.length - 1)
      const p = new T.Vector3(x + w * sin(a), y, z + d * cos(a)),
        rgb = new T.Color(c)
      shape?.(p, rgb, a, t, j)
      pos.push(...p.toArray())
      colors.push(...rgb.toArray())
      uv.push(u, t)
      if (i && j) {
        const k = j * (n + 1) + i
        index.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
      }
    }
  })
  const geo = surface(pos, uv, index, colors, tile),
    normal = geo.attributes.normal
  for (let i = 0; i < normal.count; i += n + 1) {
    const v = new T.Vector3()
      .fromBufferAttribute(normal, i)
      .add(new T.Vector3().fromBufferAttribute(normal, i + n))
      .normalize()
    normal.setXYZ(i, v.x, v.y, v.z)
    normal.setXYZ(i + n, v.x, v.y, v.z)
  }
  return geo
}
export function tint(geo, c, tile = 0) {
  const arr = [],
    color = new T.Color(c)
  for (let i = 0; i < geo.attributes.position.count; i++)
    arr.push(...color.toArray())
  geo.setAttribute('color', new T.Float32BufferAttribute(arr, 3))
  return swatch(geo, tile)
}
export function arc(points, r, c, steps = 9, n = 5, end = 1) {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  const g = tint(new T.TubeGeometry(path, steps, r, n, false), c),
    p = g.attributes.position
  if (end !== 1)
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        q = path.getPointAt(t)
      for (let k = j * (n + 1); k < (j + 1) * (n + 1); k++) {
        const v = new T.Vector3()
          .fromBufferAttribute(p, k)
          .sub(q)
          .multiplyScalar(1 - t * t + end * t * t)
          .add(q)
        p.setXYZ(k, v.x, v.y, v.z)
      }
    }
  return g
}
export function combine(...parts) {
  return mergeGeometries(parts.flat())
}
