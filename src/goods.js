import * as T from 'three'
import { apple } from './botany.js'
import { arc, combine, form, sides, tau, tint } from './craft.js'

const { sin, cos, PI } = Math
const oak = 0xb36a37,
  toast = 0x9a481d,
  honeyGold = 0xffc364,
  iron = 0x594740,
  gold = 0xffc653,
  bronze = 0xad682f
export const block = (c, x, y, z, w, h, d, tile = 0) =>
  tint(new T.BoxGeometry(w, h, d), c, tile).translate(x, y, z)
export const disc = (c, y, r, h, n = 12, tile = 0) =>
  tint(new T.CylinderGeometry(r, r, h, n), c, tile).translate(0, y, 0)
export const rim = (c, y, r, d, n = 16) =>
  tint(new T.TorusGeometry(r, d, 5, n), c)
    .rotateX(PI / 2)
    .translate(0, y, 0)
export const bead = (c, x, y, z, w, h = w, d = w) =>
  tint(new T.SphereGeometry(1, 8, 5), c)
    .scale(w, h, d)
    .translate(x, y, z)
export function plate(r) {
  return form(
    [
      [0, 0],
      [0, r * 0.64],
      [0.027, r],
      [0.041, r, r, 0, gold],
      [0.043, r * 0.93],
      [0.022, r * 0.72],
      [0.022, 0],
    ],
    0xffe6bc,
    20,
  )
}
export function lattice() {
  const parts = [
    form(
      [
        [0, 0],
        [0, 0.195],
        [0.025, 0.217],
        [0.102, 0.241, 0.241, 0, 0xf48e30],
        [0.126, 0.21, 0.21, 0, honeyGold],
        [0.112, 0.206, 0.206, 0, 0x9a2912],
        [0.14, 0.136, 0.136, 0, 0xe4491c],
        [0.153, 0],
      ],
      toast,
      24,
      2,
    ),
  ]
  for (const turn of [0, PI / 2])
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.076,
        r = Math.sqrt(0.222 ** 2 - x * x)
      const points = Array.from({ length: 7 }, (_, k) => {
        const z = ((k - 3) * r) / 3
        return [
          x,
          0.164 -
            (x * x + z * z) * 0.89 +
            0.007 * cos(41 * z + i * PI) * (turn ? 1 : -1),
          z,
        ]
      })
      parts.push(
        arc(points, 0.019, turn ? honeyGold : 0xffae4a, 10, 6).rotateY(turn),
      )
    }
  parts.push(
    form(
      [
        [0.095, 0.24],
        [0.121, 0.252],
        [0.145, 0.233, 0.233, 0, honeyGold],
        [0.139, 0.211],
        [0.108, 0.199],
      ],
      0xe47b26,
      72,
      2,
      (p, c, a) => {
        const v = sin(24 * a)
        p.y += 0.007 * v
        c.multiplyScalar(0.94 + 0.26 * v)
      },
    ),
  )
  return combine(parts)
}
export function loaf() {
  return form(
    [
      [0, 0],
      [0, 0.234, 0.118],
      [0.047, 0.298, 0.16],
      [0.14, 0.292, 0.149, 0, 0xcf6323],
      [0.212, 0.207, 0.109, 0, 0xec9037],
      [0.247, 0],
    ],
    toast,
    40,
    2,
    (p, c, a, t, j) => {
      const s = p.x - 0.38 * p.z
      if (j >= 3 && Math.abs(s) < 0.215) {
        const v = Math.pow(Math.max(0, cos(s * 50)), 2)
        p.y -= 0.023 * v
        c.lerp(new T.Color(0xffdb8a), v)
      }
      p.y += t * 0.009 * sin(a * 3) * sin(PI * t)
    },
  )
}
export function crumb(i) {
  const size = 0.025 + 0.021 * (1 + sin(i * 4))
  return form(
    [
      [0, 0],
      [0, 1, 0.75],
      [0.69, 0.86, 0.92, 0, 0xffdb8b],
      [1.22, 0.51, 0.5, 0, i % 2 ? honeyGold : 0xffefa4],
      [1.25, 0],
    ],
    0xda6920,
    6,
    2,
    (p, c, a, t) => {
      const v = sin(2 * a + i + 3 * t) * 0.21
      p.x *= 1 + v
      p.z *= 1 - v
      p.y *= 1 + v
    },
  )
    .scale(size, size * 0.85, size)
    .rotateY(i)
}
export function wedge() {
  const s = new T.Shape()
  s.moveTo(-0.19, 0)
  s.lineTo(0.18, 0)
  s.quadraticCurveTo(0.198, 0.13, 0.162, 0.196)
  s.lineTo(-0.19, 0.168)
  s.closePath()
  for (const [x, y, r] of [
    [-0.132, 0.086, 0.022],
    [-0.038, 0.125, 0.027],
    [0.045, 0.055, 0.034],
    [0.122, 0.141, 0.02],
  ]) {
    const hole = new T.Path()
    hole.absarc(x, y, r, 0, tau)
    s.holes.push(hole)
  }
  const g = new T.ExtrudeGeometry(s, {
    depth: 0.26,
    bevelEnabled: false,
    curveSegments: 5,
  })
  const { position: p, uv } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i),
      x = p.getX(i)
    uv.setXY(i, 0.51 + 2 * x, 0.13 + 3 * p.getY(i))
    p.setZ(i, 0.26 - (0.26 - z) * (0.15 + (x + 0.19) * 2.19))
  }
  g.setIndex(Array.from({ length: p.count }, (_, i) => i))
  g.computeVertexNormals()
  return combine(
    tint(g, 0xffcd4a, 2).translate(0, 0, -0.13),
    form(
      [
        [0, 0],
        [0, 0.021, 0.131],
        [0.186, 0.026, 0.13],
        [0.197, 0],
      ],
      0xe38724,
      10,
      2,
    ).translate(0.172, 0, 0),
  ).rotateY(0.11)
}
export function honey() {
  return combine(
    form(
      [
        [0, 0],
        [0.008, 0.111],
        [0.054, 0.151, 0.151, 0, 0xffab0c],
        [0.164, 0.164, 0.164, 0, 0xffc83c],
        [0.25, 0.148],
        [0.31, 0.093, 0.093, 0, 0xffdd85],
        [0.36, 0.1],
      ],
      0xc96109,
      16,
      2,
    ),
    rim(0xffefb8, 0.347, 0.115, 0.019),
    rim(oak, 0.307, 0.106, 0.011),
    disc(0xd08243, 0.385, 0.099, 0.063, 12, 1),
    rim(toast, 0.404, 0.097, 0.005),
    bead(0xfff8cb, 0.061, 0.215, 0.142, 0.017, 0.041, 0.013),
    ...sides.map((s) =>
      arc(
        [
          [0, 0.31, 0.11],
          [s * 0.07, 0.343, 0.142],
          [s * 0.084, 0.31, 0.161],
          [0, 0.31, 0.11],
          [s * 0.05, 0.217, 0.168],
        ],
        0.008,
        0xffd88b,
      ),
    ),
  )
}
export function basket() {
  const parts = [
    form(
      [
        [0, 0],
        [0, 0.166],
        [0.055, 0.2],
        [0.16, 0.233],
        [0.219, 0.238],
        [0.219, 0.213],
        [0.087, 0.19],
        [0.04, 0],
      ],
      0xe3994a,
      20,
      3,
    ),
    rim(oak, 0.024, 0.18, 0.012),
    rim(0xffbb60, 0.221, 0.232, 0.019),
    arc(
      [
        [-0.232, 0.189, 0],
        [-0.207, 0.407, 0],
        [-0.114, 0.528, 0],
        [0, 0.553, 0],
        [0.114, 0.528, 0],
        [0.207, 0.407, 0],
        [0.232, 0.189, 0],
      ],
      0.021,
      0xc17a36,
      20,
      7,
    ),
  ]
  const fruit = apple(true)
  for (let i = 0; i <= 6; i++) {
    const a = (i * tau) / 6 + 0.3,
      r = i === 6 ? 0 : 0.144
    parts.push(
      fruit
        .clone()
        .scale(0.068, 0.073, 0.068)
        .rotateY(i * 2)
        .translate(
          r * sin(a),
          i === 6 ? 0.273 : 0.206 + 0.012 * sin(i * 3),
          r * cos(a),
        ),
    )
  }
  return combine(parts)
}
export function tankard() {
  return combine(
    form(
      [
        [0, 0],
        [0, 0.108],
        [0.133, 0.118],
        [0.244, 0.104],
        [0.242, 0],
      ],
      oak,
      12,
      1,
    ),
    rim(iron, 0.037, 0.109, 0.013),
    rim(iron, 0.224, 0.106, 0.012),
    arc(
      [
        [0.09, 0.21, 0],
        [0.18, 0.2, 0],
        [0.177, 0.09, 0],
        [0.1, 0.053, 0],
      ],
      0.018,
      bronze,
    ),
    bead(0xffefbf, 0, 0.243, 0, 0.11, 0.041, 0.11),
    bead(0xfff1cc, -0.045, 0.23, 0.089, 0.03, 0.046, 0.026),
  )
}
export function oldKey() {
  const pieces = [
    rim(gold, 0, 0.108, 0.023, 24)
      .rotateX(PI / 2)
      .translate(0, 0.485, 0),
    rim(bronze, 0, 0.088, 0.009)
      .rotateX(PI / 2)
      .translate(0, 0.485, 0.003),
    disc(0xd99034, 0.19, 0.031, 0.38, 10, 2),
    block(gold, 0.131, 0.079, 0, 0.076, 0.103, 0.051),
  ]
  for (const s of sides) {
    pieces.push(
      rim(honeyGold, 0, 0.046, 0.014, 12)
        .rotateX(PI / 2)
        .translate(0.066 * s, 0.407, 0),
      block(gold, 0.072, 0.077 + 0.036 * s, 0, 0.114, 0.032, 0.049),
    )
  }
  for (const y of [0.022, 0.155, 0.325, 0.359])
    pieces.push(rim(gold, y, 0.035, 0.012))
  return combine(pieces).rotateZ(0.69).translate(0.151, 0.046, 0)
}
export function coffer(treasure) {
  const parts = [block(0x552d22, 0, 0.049, 0, 0.932, 0.092, 0.592, 1)]
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      parts.push(
        block(i % 2 ? oak : 0xa35528, 0, 0, 0.276 * s, 0.13, 0.95, 0.056, 1)
          .rotateZ(PI / 2)
          .translate(0, 0.074 + i * 0.138, 0),
        block(oak, 0.448 * s, 0.074 + i * 0.138, 0, 0.054, 0.13, 0.502, 1),
      )
    }
    for (const v of sides) {
      parts.push(
        block(iron, 0.32 * s, 0.211, 0.306 * v, 0.084, 0.422, 0.024),
        disc(bronze, 0, 0.032, 0.109, 8)
          .rotateZ(PI / 2)
          .translate(s * 0.32, 0.42, -0.3),
      )
      for (const y of [0.066, 0.34])
        parts.push(bead(gold, 0.32 * s, y, 0.323 * v, 0.017, 0.017, 0.012))
    }
    parts.push(block(iron, 0.474 * s, 0.044, 0, 0.029, 0.08, 0.644))
  }
  parts.push(
    block(bronze, 0, 0.332, 0.318, 0.141, 0.153, 0.042),
    bead(gold, 0, 0.328, 0.342, 0.065, 0.066, 0.01),
    block(iron, 0, 0.319, 0.354, 0.018, 0.05, 0.01),
    bead(iron, 0, 0.34, 0.355, 0.018),
  )
  if (treasure) {
    parts.push(block(0x895032, 0, 0.216, 0, 0.84, 0.259, 0.492))
    for (let i = -2; i <= 2; i++)
      for (let j = -1; j <= 1; j++) {
        const h = 0.017 * (1 + ((i * i + 2 * j + 3) % 5))
        parts.push(
          combine(
            ...Array.from({ length: Math.round(h / 0.017) }, (_, k) =>
              disc(
                k % 2 ? gold : 0xe69621,
                0.0085 + 0.017 * k,
                0.076,
                0.016,
                12,
              ),
            ),
            rim(0xffde7c, h, 0.067, 0.006, 12),
            disc(0xcd7522, h, 0.036, 0.007, 6),
          ).translate(i * 0.162, 0.345, j * 0.16),
        )
      }
  } else
    for (const s of sides)
      parts.push(
        disc(0xffdeb2, 0, 0.069, 0.71)
          .rotateZ(PI / 2)
          .translate(0, 0.318, 0.107 * s),
      )
  return combine(parts)
}
export function cover() {
  const parts = []
  // Match each stave to the same elliptical section as the iron bands.
  for (let i = 0; i < 11; i++) {
    const a = PI * (i / 11 - 0.5),
      b = a + PI / 11
    const front = 0.3 + 0.3 * sin(b),
      back = 0.3 + 0.3 * sin(a)
    const top = 0.205 * cos(b),
      bottom = 0.205 * cos(a)
    const length = Math.hypot(front - back, top - bottom)
    parts.push(
      block(i % 2 ? oak : 0x9c522a, 0, 0, 0, length + 0.003, 0.976, 0.028, 1)
        .rotateZ(PI / 2)
        .rotateX(Math.atan2(bottom - top, front - back))
        .translate(0, (top + bottom) / 2, (front + back) / 2),
    )
  }
  for (const s of sides) {
    parts.push(
      form(
        [
          [0, 0],
          [0, 0.302, 0.211],
          [0.048, 0.302, 0.211],
          [0.048, 0],
        ],
        oak,
        20,
        1,
        (p) => {
          p.z = Math.max(0, p.z)
        },
      )
        .rotateZ(-PI / 2)
        .rotateX(-PI / 2)
        .translate(s * 0.453 - 0.024, 0.001, 0.3),
    )
    parts.push(
      form(
        [
          [-0.045, 0.321, 0.227],
          [0.045, 0.321, 0.227],
        ],
        iron,
        20,
        0,
        (p) => {
          p.z = Math.max(0, p.z)
        },
      )
        .rotateZ(-PI / 2)
        .rotateX(-PI / 2)
        .translate(s * 0.32, 0, 0.3),
    )
    for (const a of [-1.22, 0, 1.22])
      parts.push(
        bead(gold, s * 0.32, 0.229 * cos(a), 0.3 + 0.322 * sin(a), 0.017),
      )
  }
  return combine(parts)
}

export function barrel() {
  const parts = [
    form(
      [
        [-0.451, 0.366],
        [-0.377, 0.388],
        [0, 0.435],
        [0.377, 0.388],
        [0.451, 0.366],
      ],
      oak,
      24,
      1,
      (p, c, a) => {
        c.multiplyScalar(0.96 + 0.15 * cos(a * 12) + 0.1 * sin(a * 5))
      },
    ),
  ]
  for (const s of sides) {
    parts.push(rim(toast, s * 0.447, 0.353, 0.018, 24))
    for (let i = -3; i <= 3; i++) {
      const board = block(
        i % 2 ? 0xc88045 : oak,
        0,
        0,
        0,
        0.098,
        0.72,
        0.027,
        1,
      )
      const p = board.attributes.position
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j) + i * 0.1
        p.setXYZ(
          j,
          x,
          Math.sign(p.getY(j)) * Math.sqrt(0.367 ** 2 - x * x),
          p.getZ(j),
        )
      }
      parts.push(board.rotateX(PI / 2).translate(0, 0.419 * s, 0))
    }
  }
  return combine(parts)
}
export function frameLamp() {
  const parts = [
    form(
      [
        [-0.207, 0],
        [-0.159, 0.148],
        [-0.13, 0.14],
        [-0.126, 0.1],
      ],
      iron,
      6,
    ),
    form(
      [
        [0.116, 0.116],
        [0.129, 0.161],
        [0.156, 0.156, 0.156, 0, bronze],
        [0.217, 0.041],
        [0.228, 0],
      ],
      iron,
      6,
    ),
    rim(gold, -0.136, 0.132, 0.009, 6),
    rim(gold, 0.119, 0.138, 0.008, 6),
    rim(bronze, -0.095, 0.116, 0.006, 6),
    bead(bronze, 0, -0.21, 0, 0.033, 0.043, 0.033),
    rim(bronze, 0, 0.043, 0.01, 10)
      .rotateX(PI / 2)
      .translate(0, 0.242, 0),
  ]
  for (let i = 0; i < 6; i++)
    parts.push(
      block(
        iron,
        0.111 * sin((i * tau) / 6),
        0,
        0.111 * cos((i * tau) / 6),
        0.017,
        0.29,
        0.017,
      ),
    )
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * tau) / 6
    for (const sign of [-1, 1])
      parts.push(
        block(bronze, 0, 0, 0, 0.007, 0.13, 0.009)
          .rotateZ(sign * 0.78)
          .translate(0, 0.042, 0.101)
          .rotateY(a),
      )
    parts.push(bead(gold, 0, 0.041, 0.107, 0.012).rotateY(a))
  }
  return combine(parts)
}
