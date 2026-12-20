import { Mesh } from 'three'
import { blade } from './botany.js'
import { arc, combine, finish, form } from './craft.js'
import { height } from './terrain.js'

const { sin, cos } = Math
const pinks = [0xe47b94, 0xc65177, 0xf0939b, 0xca5672, 0xe8829a]

// An open throat, pale scalloped lip and a deeper colour inside the bell.
function bell(tint, phase) {
  return form(
    [
      [0, 0],
      [0.019, 0.017],
      [0.052, 0.029, 0.033],
      [0.073, 0.035, 0.041, 0, 0xffbcc3],
      [0.061, 0.026, 0.031, 0, 0xe98f9b],
      [0.022, 0, 0, 0, 0x8b2844],
    ],
    tint,
    15,
    0,
    (p, c, a, t) => {
      const flute = cos(5 * a + phase)
      p.y += (0.006 * flute + 0.012 * cos(a)) * sin(Math.PI * t)
      p.z += 0.006 * sin(phase) * t
      c.multiplyScalar(0.94 + 0.105 * flute)
    },
  )
}

// A separate, deterministic arrangement, independent of the meadow seed.
export function foxgloves(side, z) {
  const parts = []
  const stalks =
    side < 0
      ? [
          [2.25, 1.19, 0.71, -0.09],
          [2.41, 0.98, 0.92, 0.07],
          [2.67, 1.21, 0.64, 0.14],
          [3.17, 0.86, 1.13, -0.11],
          [3.34, 1.03, 0.86, 0.09],
        ]
      : [
          [2.21, 0.91, 0.84, -0.12],
          [2.45, 1.14, 0.65, 0.08],
          [2.98, 1.05, 0.92, -0.08],
          [3.21, 0.93, 1.09, 0.15],
          [3.38, 1.29, 0.7, 0.08],
        ]
  stalks.forEach(([u, d, h, lean], i) => {
    const x = side * u,
      base = height(x, z + d) - 0.018
    const phase = i * 2.39 + side
    const point = (t) => [
      x + side * lean * t * t,
      base + t * h,
      z + d + 0.066 * t * sin(3 * t + phase),
    ]
    parts.push(
      arc([0, 0.25, 0.5, 0.75, 1].map(point), 0.009, 0x527135, 10, 5, 0.34),
    )
    for (let k = 0; k < 8; k++) {
      const t = 0.062 + k * 0.059,
        a = phase + 2.4 * k
      const len = (0.259 + 0.041 * sin(a)) * (1 - t)
      parts.push(
        blade(
          len,
          0.24 * len,
          0.066 + 0.064 * sin(3 * a),
          a,
          0x2f562b,
          0x83a94d,
          false,
          6,
        ).translate(...point(t)),
      )
    }
    const count = Math.round(9 * h) + 1
    for (let j = 0; j < count; j++) {
      const f = j / (count - 1),
        t = 0.52 + 0.47 * f
      const a = phase + 2.47 * j
      const [x, y, d] = point(t)
      const stalk = [x + 0.034 * sin(a), y + 0.013, d + 0.034 * cos(a)]
      const scale = (1.12 - 0.66 * f * f) * (0.95 + 0.12 * sin(a))
      parts.push(
        arc([[x, y, d], stalk], 0.005, 0x688132, 2, 4, 0.69),
        bell(pinks[i], a)
          .scale(scale, scale, scale)
          .rotateX(1.91 - 0.97 * f + 0.18 * cos(a))
          .rotateY(a)
          .translate(...stalk),
      )
    }
  })
  const mesh = new Mesh(combine(parts), finish)
  mesh.receiveShadow = true
  mesh.name = side < 0 ? 'foxgloves-left' : 'foxgloves-right'
  return mesh
}
