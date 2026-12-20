import * as T from 'three'
import { combine, tint } from './craft.js'
import { barrel, bead } from './goods.js'
import { wrap, boards, steel } from './finishes.js'

function lathe(profile, n, color, tile) {
  const geo = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    n,
  )
  wrap(geo, tile)
  const colors = []
  for (let i = 0; i < geo.attributes.position.count; i++) {
    const j = i % profile.length
    const c = new T.Color(profile[j][2] ?? color)
    colors.push(...c.toArray())
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return geo
}
function hardware(geo, color) {
  // Metal parts retain the UVs of their parametric surface.
  const uv = geo.attributes.uv.clone()
  tint(geo, color)
  geo.setAttribute('uv', uv)
  return wrap(geo, steel)
}
function finished(parts) {
  const geo = combine(parts)
  geo.userData.carved = true
  return geo
}
export function bands() {
  const parts = []
  for (const s of [-1, 1])
    for (const [h, r] of [
      [0.391, 0.387],
      [0.19, 0.416],
    ]) {
      const y = h * s
      parts.push(
        lathe(
          [
            [r, y - 0.034],
            [r + 0.011, y - 0.026],
            [r + 0.011, y + 0.024],
            [r, y + 0.033],
          ],
          24,
          0x645651,
          steel,
        ),
      )
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * i) / 4
        parts.push(
          hardware(new T.SphereGeometry(0.012, 4, 3), 0xae8b61).translate(
            (r + 0.012) * Math.sin(a),
            y,
            (r + 0.012) * Math.cos(a),
          ),
        )
      }
    }
  return finished(parts)
}
export function placeBarrel(b, x, y, z, k = 1, angle = 0, pitch = 0) {
  b.model('oak-barrel', barrel, x, y, z, k, angle, pitch)
  b.model('barrel-bands', bands, x, y, z, k, angle, pitch)
}
// A shallow channel at each stave joint continues around the lip and down the
// inner wall. Leave the centre open, including in the hand-held instance.
export function tankard(foam = false) {
  const parts = []
  const shell = lathe(
    [
      [0, 0],
      [0.087, 0],
      [0.097, 0.006],
      [0.102, 0.038],
      [0.107, 0.099],
      [0.105, 0.153],
      [0.099, 0.215],
      [0.097, 0.222, 0xb47b4e],
      [0.093, 0.225, 0xe5b37c],
      [0.083, 0.225, 0xd5945e],
      [0.079, 0.221, 0xb77749],
      [0.081, 0.194, 0x805132],
      [0.086, 0.136, 0x5b351e],
      [0.082, 0.026, 0x351f14],
      [0, 0.026, 0x2e1b11],
    ],
    60,
    0x995630,
    boards,
  )
  const p = shell.attributes.position,
    c = shell.attributes.color
  for (let i = 0; i < p.count; i++) {
    const j = Math.floor(i / 15),
      a = (j * Math.PI) / 30
    const k =
      j % 5 === 0 ? 0.72 : 0.96 + 0.11 * Math.sin(Math.floor((j % 60) / 5) * 4)
    const r = (j % 5 === 0 ? 0.977 : 1) + 0.009 * Math.sin(a * 3)
    p.setXYZ(
      i,
      p.getX(i) * r,
      p.getY(i) + (0.00087 * Math.sin(a * 7) * p.getY(i)) / 0.225,
      p.getZ(i) * r,
    )
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k)
  }
  shell.computeVertexNormals()
  parts.push(shell)
  for (const [y, r] of [
    [0.035, 0.102],
    [0.185, 0.102],
  ]) {
    parts.push(
      lathe(
        [
          [r - 0.006, y - 0.015],
          [r + 0.005, y - 0.014],
          [r + 0.007, y - 0.011],
          [r + 0.007, y + 0.01],
          [r + 0.005, y + 0.013],
          [r - 0.005, y + 0.014],
        ],
        48,
        0x574e49,
        steel,
      ),
    )
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.29
      parts.push(
        hardware(new T.SphereGeometry(0.004, 7, 5), 0x877866).translate(
          0.109 * Math.sin(a),
          y,
          0.109 * Math.cos(a),
        ),
      )
    }
  }
  const handle = new T.CatmullRomCurve3(
    [
      [0.092, 0.181],
      [0.127, 0.188],
      [0.17, 0.177],
      [0.184, 0.14],
      [0.176, 0.093],
      [0.144, 0.053],
      [0.096, 0.045],
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
  )
  const grip = new T.TubeGeometry(handle, 24, 0.016, 12, false)
  const uv = grip.attributes.uv.clone()
  tint(grip, 0x8b4822)
  grip.setAttribute('uv', uv)
  const v = grip.attributes.position
  for (let i = 0; i < v.count; i++) {
    const t = uv.getX(i),
      point = handle.getPointAt(t),
      thick = 1 + 0.54 * Math.pow(2 * t - 1, 4)
    v.setXYZ(
      i,
      point.x + (v.getX(i) - point.x) * thick,
      point.y + (v.getY(i) - point.y) * thick,
      v.getZ(i) * thick * 1.19,
    )
  }
  grip.computeVertexNormals()
  parts.push(wrap(grip, boards, true, 0.18, 0.36))
  if (foam) {
    // Keep the full mug used by the inn's service interaction.
    for (const [x, y, z, w, h, d] of [
      [0, 0.221, 0, 0.086, 0.023, 0.086],
      [-0.036, 0.22, 0.08, 0.024, 0.034, 0.021],
    ]) {
      const froth = bead(0xffedbc, x, y, z, w, h, d)
      wrap(froth, boards)
      parts.push(froth)
    }
  }
  return finished(parts)
}
