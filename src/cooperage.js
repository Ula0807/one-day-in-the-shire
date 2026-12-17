import * as T from 'three'
import { combine, tint } from './craft.js'
import { barrel } from './goods.js'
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
export function tankard() {
  const parts = [
    lathe(
      [
        [0, 0],
        [0.088, 0],
        [0.103, 0.012],
        [0.107, 0.097],
        [0.095, 0.221],
        [0.085, 0.221],
        [0.084, 0.166, 0x4a2714],
        [0, 0.166, 0x301607],
      ],
      20,
      0xbc743e,
      boards,
    ),
  ]
  for (const [h, r] of [
    [0.029, 0.105],
    [0.194, 0.099],
  ]) {
    parts.push(
      lathe(
        [
          [r - 0.004, h - 0.016],
          [r + 0.006, h - 0.011],
          [r + 0.006, h + 0.012],
          [r - 0.004, h + 0.016],
        ],
        24,
        0xb09469,
        steel,
      ),
    )
  }
  const handle = new T.CatmullRomCurve3(
    [
      [0.093, 0.189],
      [0.165, 0.197],
      [0.19, 0.152],
      [0.175, 0.078],
      [0.1, 0.046],
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
  )
  parts.push(
    hardware(new T.TubeGeometry(handle, 14, 0.016, 7, false), 0x977044),
  )
  parts.push(
    hardware(new T.TorusGeometry(0.09, 0.006, 6, 24), 0xe0b476)
      .rotateX(Math.PI / 2)
      .translate(0, 0.222, 0),
  )
  return finished(parts)
}
