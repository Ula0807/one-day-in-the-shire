import * as T from 'three'
import { sculpt } from './models.js'
import { arc, form, swatch, sides, tau } from './craft.js'

const { sin, cos, PI } = Math
const black = 0x251919,
  hoof = 0x43332a,
  milk = 0xfff0ce,
  amber = 0xeaa02d
const small = new T.SphereGeometry(1, 8, 6)
function eyes(h, x, y, z, r, tilt) {
  for (const s of sides) {
    const a = tilt * s
    const at = (d, u, v) => [
      s * x + d * sin(a) + u * cos(a),
      y + v,
      z + d * cos(a) - u * sin(a),
    ]
    const iris = (c, d, u, v, w, l) =>
      h(
        c,
        ...at(d * r, u * r, v * r),
        w * r,
        l * r,
        0.22 * r,
        0,
        0,
        small
          .clone()
          .scale(w, l, 0.22)
          .rotateY(a)
          .scale(1 / w, 1 / l, 1 / 0.22),
      )
    iris(0x48261c, 0, 0, 0, 1.08, 1.22)
    iris(0xb86a31, 0.12, 0, -0.055, 0.94, 1)
    iris(0x19151c, 0.24, 0, 0.1, 0.76, 0.9)
    h(0xfff9d9, ...at(0.46 * r, -0.27 * r, 0.48 * r), r * 0.255)
    h(0xffd697, ...at(0.41 * r, 0.32 * r, -0.42 * r), r * 0.116)
  }
}
function fleece(rows, n, c, scale) {
  return form(rows, c, n, 2, (p, col, a, t, j) => {
    const density = scale ? 9 : 5
    const tuft =
      (0.5 + 0.5 * cos(a * density + Math.floor(j / 3) * PI)) *
      (0.74 + 0.26 * cos(tau * t * (scale ? 5 : 3)))
    const d = 0.95 + 0.21 * tuft + 0.037 * sin(a * 5 + t * 19)
    p.y *= 1 + 0.078 * tuft * sin(PI * t)
    p.x *= d
    p.z *= d
    col.multiplyScalar(0.72 + 0.32 * tuft + 0.19 * t)
  })
}
function wool(b, h, id, face) {
  const c = [0xfff4db, 0xf2d1a2, 0xfaf1ed][id]
  const rows = (r, w, d) =>
    Array.from({ length: r + 1 }, (_, i) => {
      const a = (i * PI) / r
      return [-cos(a), w * sin(a), d * sin(a)]
    })
  b.geometry(
    fleece(rows(15, 0.357, 0.491), 32, c, true)
      .scale(1, 0.329, 1)
      .translate(0, 0.492, 0),
  )
  b(c, 0, 0.457, -0.455, 0.1, 0.121, 0.121)
  h.geometry(
    form(
      [
        [-0.076, 0, 0, 0.298],
        [-0.054, 0.092, 0.084, 0.307],
        [0.012, 0.133, 0.137, 0.293],
        [0.102, 0.153, 0.161, 0.247],
        [0.19, 0.176, 0.173, 0.2],
        [0.285, 0.155, 0.157, 0.18],
        [0.342, 0.057, 0.068, 0.181],
        [0.35, 0, 0, 0.181],
      ],
      face,
      16,
      2,
    ),
  )
  h.geometry(
    fleece(rows(8, 0.195, 0.181), 18, c, false)
      .scale(1, 0.12, 1)
      .translate(0, 0.296, 0.206),
  )
  eyes(h, 0.106, 0.144, 0.352, 0.034, 0.59)
  for (const s of sides) {
    const ear = form(
      [
        [0, 0.043, 0.045],
        [0.085, 0.06, 0.053],
        [0.16, 0.042, 0.029],
        [0.205, 0.002, 0.003],
      ],
      face,
      9,
      0,
      (p, c, a) => {
        if (cos(a) > 0.5) c.set(0xd08977)
      },
    )
    h.geometry(
      ear.rotateZ(-s * (1.79 + 0.18 * id)).translate(0.117 * s, 0.234, 0.195),
    )
    h.geometry(
      arc(
        [
          [0, 0.017, 0.427],
          [s * 0.028, -0.001, 0.421],
          [s * 0.062, 0.009, 0.411],
        ],
        0.004,
        black,
        5,
        4,
      ),
    )
  }
  h(0x301c20, 0, 0.034, 0.428, 0.037, 0.021, 0.015)
}
function hen(b, h, id) {
  const coat = id === 'corn' ? milk : id === 'pepper' ? 0x464151 : 0xb65228
  const shade = id === 'pepper' ? 0x24323c : 0x753824
  b.geometry(
    form(
      [
        [0.095, 0.008, 0.01],
        [0.125, 0.114, 0.138],
        [0.204, 0.174, 0.241],
        [0.294, 0.169, 0.248, -0.012],
        [0.356, 0.142, 0.173],
        [0.416, 0.105, 0.112, 0.087],
        [0.435, 0, 0, 0.087],
      ],
      coat,
      14,
      2,
    ),
  )
  h.geometry(
    form(
      [
        [-0.099, 0.114, 0.114, 0.013],
        [-0.014, 0.109, 0.106, 0.026],
        [0.107, 0.097, 0.106, 0.071],
        [0.168, 0.086, 0.093, 0.069],
        [0.204, 0.048, 0.061, 0.071],
        [0.214, 0, 0, 0.071],
      ],
      coat,
      12,
      2,
    ),
  )
  eyes(h, 0.08, 0.126, 0.126, 0.019, 0.93)
  h.geometry(
    form(
      [
        [0, 0.047, 0.034],
        [0.053, 0.032, 0.018],
        [0.097, 0.001, 0.002],
      ],
      amber,
      8,
      0,
      (p, c, a) => {
        if (cos(a) > 0) c.set(0xbf5b18)
      },
    )
      .rotateX(1.69)
      .translate(0, 0.091, 0.156),
  )
  for (let i = 0; i < 4; i++)
    h(
      0xcf3020,
      0,
      0.202 + 0.015 * sin(i),
      0.123 - i * 0.044,
      0.021,
      0.043 + 0.014 * sin(i),
      0.041,
      0.3,
    )
  h(0xb02318, 0, 0.042, 0.156, 0.024, 0.044, 0.024)
  for (const s of sides) {
    b(coat, 0.134 * s, 0.265, -0.04, 0.061, 0.104, 0.179, -0.23)
    for (let j = 0; j < 4; j++)
      b.geometry(
        arc(
          [
            [s * 0.149, 0.283 + j * 0.015, 0.051],
            [s * 0.186, 0.218 + j * 0.029, -0.076],
            [s * 0.133, 0.175 + j * 0.039, -0.225 - j * 0.009],
          ],
          0.029,
          j % 2 ? coat : shade,
          6,
          5,
          0.06,
        ),
      )
  }
  for (let i = -2; i <= 2; i++)
    b.geometry(
      arc(
        [
          [0, 0.249, -0.137],
          [i * 0.032, 0.336, -0.222],
          [i * 0.046, 0.46 - 0.022 * i * i, -0.314],
          [i * 0.05, 0.47 - i * i * 0.027, -0.386],
        ],
        0.045,
        i % 2 ? shade : coat,
        7,
        5,
        0.08,
      ),
    )
}
export function animal(root, id, kind) {
  const bird = kind === 'hen',
    index = Number(id.slice(-1)) || 0
  const face = [0x694338, 0x553532, 0x8b6351][index]
  const part = (...p) => sculpt(root, ...p, small, (g) => swatch(g))
  const b = part(0, 0, 0),
    h = part(0, bird ? 0.36 : 0.55, bird ? 0.112 : 0.24)
  const hip = bird ? 0.197 : 0.34
  const legs = sides.map((s) => {
    const leg = part(0, hip, 0)
    if (bird) {
      leg(amber, s * 0.052, -0.092, 0, 0.015, 0.096, 0.014)
      for (const x of [-1, 0, 1])
        leg.geometry(
          arc(
            [
              [s * 0.052, -0.162, 0],
              [s * 0.052, -0.18, 0.019],
              [s * 0.052 + x * 0.044, -0.19, 0.075 - 0.023 * x * x],
            ],
            0.011,
            amber,
            4,
            4,
            0.32,
          ),
        )
    } else
      for (const v of sides) {
        const r = 0.049
        const limb = form(
          [
            [0, 1.01, 1.29, 0.3, hoof],
            [0.13, 1, 1.13, 0.25, hoof],
            [0.16, 0.8, 0.89],
            [0.34, 0.73, 0.77],
            [0.54, 1, 0.96, -0.2],
            [0.63, 0.93, 1, -0.15],
            [0.92, 1.33, 1.46],
            [1.15, 1.74, 2],
            [1.42, 1.43, 1.57],
            [1.61, 0.12, 0.19],
          ],
          face,
          9,
          2,
        )
        leg.geometry(
          limb.scale(r, hip, r).translate(v * s * 0.127, -hip, v * 0.225),
        )
      }
    return leg.done()
  })
  if (bird) hen(b, h, id)
  else wool(b, h, index, face)
  return { body: b.done(), head: h.done(), legs }
}
