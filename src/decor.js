import { upholstered } from './textiles.js'
import * as T from 'three'
import { blade, bloom } from './botany.js'
import { arc, form, combine, tint, sides, tau } from './craft.js'
import { bead, block, rim, disc } from './goods.js'
const { cos, sin, PI } = Math
const gold = 0xe6a447,
  brown = 0x61321a,
  cream = 0xffedc5,
  green = 0x536931
export function flowers(red) {
  const parts = [
    form(
      [
        [0, 0],
        [0, 0.113],
        [0.031, 0.126],
        [0.189, 0.161, 0.161, 0, 0xcf7044],
        [0.234, 0.163],
        [0.237, 0.18],
        [0.281, 0.185, 0.185, 0, 0xf6af68],
        [0.286, 0.162],
        [0.247, 0.15],
      ],
      0xa74d2b,
      16,
      2,
    ),
    disc(0x48271a, 0.247, 0.155, 0.019),
    rim(gold, 0.194, 0.16, 0.008),
    rim(0xe38655, 0.031, 0.123, 0.009),
  ]
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4
    parts.push(
      blade(
        0.172 + 0.069 * cos(i * 4),
        0.065 + 0.011 * cos(i),
        0.038 + 0.134 * sin(i * 1.7),
        a,
        0x28471b,
        i % 2 ? 0xa9bb41 : 0x679731,
        true,
      )
        .rotateZ(0.28 * sin(3 * i))
        .translate(0.038 * sin(a), 0.288, 0.038 * cos(a)),
    )
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4,
      r = i === 0 ? 0 : 0.147,
      x = r * sin(a),
      z = r * cos(a),
      h = i === 0 ? 0.655 : 0.491 + 0.067 * sin(i * 8)
    parts.push(
      arc(
        [
          [0.34 * x, 0.25, 0.34 * z],
          [0.48 * x + 0.023 * cos(a), 0.39, 0.53 * z + 0.018 * sin(a)],
          [x, h, z],
        ],
        0.005,
        green,
        8,
        6,
      ),
      bloom(red && i % 2 === 0 ? 'poppy' : 'daisy')
        .scale(0.79 + 0.12 * sin(a), 0.83, 0.82 + 0.13 * cos(a))
        .rotateX(i ? 0.88 + 0.35 * sin(a) : 0.26)
        .rotateY(a)
        .translate(x, h, z),
    )
  }
  return combine(parts)
}
export function candlestick() {
  return combine(
    form(
      [
        [0, 0],
        [0, 0.09],
        [0.033, 0.133],
        [0.041, 0.124],
        [0.025, 0],
      ],
      gold,
    ),
    rim(brown, 0.01, 0.093, 0.006),
    form(
      [
        [0.022, 0],
        [0.022, 0.071],
        [0.205, 0.068],
        [0.267, 0.067],
        [0.253, 0.038],
        [0.245, 0],
      ],
      cream,
      16,
      2,
      (p, c, a, t, j) => {
        if (j === 3) p.y += 0.009 * sin(a * 4)
        c.multiplyScalar(0.72 + 0.48 * t)
      },
    ),
    disc(0x56352a, 0.279, 0.008, 0.077, 6),
    bead(0xffefbf, 0.013, 0.222, 0.064, 0.018, 0.051, 0.011),
  )
}
export function cup(color, tea) {
  const r = tea ? 0.132 : 0.108
  return combine(
    form(
      [
        [0, 0],
        [0, 0.062],
        [0.022, 0.079],
        [0.037, 0.066],
        [0.075, r * 0.83],
        [0.131, r * 0.96],
        [0.207, r],
        [0.212, r * 0.9],
        [0.179, r * 0.86],
        [0.178, 0, 0, 0, 0x873815],
      ],
      color,
      16,
    ),
    rim(gold, 0.205, r, 0.007),
    rim(gold, 0.03, 0.07, 0.005),
    disc(0x8c3914, 0.186, r * 0.88, 0.007, 16),
    arc(
      [
        [r * 0.86, 0.168, 0],
        [r + 0.076, 0.185, 0],
        [r + 0.078, 0.108, 0],
        [r * 0.67, 0.061, 0],
      ],
      0.016,
      color,
      10,
    ),
    sprig(r, 0.122, 0.56, color === green ? cream : green),
  )
}
function sprig(r, h, k, c) {
  const parts = []
  for (let i = -1; i <= 1; i++)
    parts.push(
      blade(0.1 * k, 0.032 * k, 0.008 * k, PI + i * 0.9, green, c)
        .rotateX(PI / 2)
        .translate(0, h - 0.05 * k, r * 0.955),
    )
  return combine(parts)
}
export function teapot() {
  const parts = [
    form(
      [
        [0, 0],
        [0, 0.14],
        [0.04, 0.168],
        [0.092, 0.236],
        [0.214, 0.272],
        [0.317, 0.24],
        [0.381, 0.172],
        [0.406, 0.156],
        [0.416, 0.13],
      ],
      cream,
      24,
      2,
    ),
    rim(gold, 0.035, 0.163, 0.012),
    rim(gold, 0.408, 0.156, 0.013),
    bead(cream, 0, 0.41, 0, 0.148, 0.066, 0.148),
    bead(gold, 0, 0.497, 0, 0.05, 0.043, 0.05),
    arc(
      [
        [-0.17, 0.323, 0],
        [-0.366, 0.388, 0],
        [-0.403, 0.242, 0],
        [-0.209, 0.098, 0],
      ],
      0.032,
      green,
      14,
      7,
    ),
    arc(
      [
        [0.166, 0.139, 0],
        [0.317, 0.187, 0],
        [0.389, 0.336, 0],
        [0.462, 0.398, 0],
      ],
      0.076,
      cream,
      12,
      10,
      0.56,
    ),
    rim(gold, 0, 0.046, 0.008).rotateZ(-0.83).translate(0.46, 0.395, 0),
    disc(brown, 0, 0.039, 0.004).rotateZ(-0.83).translate(0.46, 0.395, 0),
  ]
  for (let i = 0; i < 8; i++) parts.push(sprig(0.275, 0.231, 1.3, green).rotateY((PI * i) / 4))
  return combine(parts)
}

export function guitar(c) {
  // Superelliptic cross sections form a flat soundboard and rounded waist.
  const parts = [
    form(
      [
        [0, 0],
        [0.04, 0.173, 0.1],
        [0.137, 0.287, 0.12],
        [0.271, 0.336, 0.12],
        [0.397, 0.292, 0.12],
        [0.499, 0.206, 0.12],
        [0.578, 0.199, 0.12],
        [0.703, 0.258, 0.12],
        [0.806, 0.232, 0.12],
        [0.891, 0.126, 0.112],
        [0.914, 0],
      ],
      c,
      24,
      1,
      (p, col, a) => {
        p.x = 0.99 * Math.sign(p.x) * Math.abs(p.x) ** 0.94
        p.z = Math.sign(p.z) * Math.min(0.123, Math.abs(p.z) * 2.65)
        if (Math.abs(p.z) < 0.119) col.multiplyScalar(0.52)
      },
    ),
    disc(0x371b12, 0, 0.099, 0.011, 24)
      .rotateX(PI / 2)
      .translate(0, 0.582, 0.126),
    rim(gold, 0, 0.12, 0.012, 24)
      .rotateX(PI / 2)
      .translate(0, 0.582, 0.124),
    rim(brown, 0, 0.14, 0.006, 24)
      .rotateX(PI / 2)
      .translate(0, 0.582, 0.124),
    block(brown, 0, 0.268, 0.129, 0.232, 0.062, 0.032, 1),
    block(brown, 0, 1.159, 0.062, 0.113, 0.786, 0.137, 1),
    block(0x39211b, 0, 1.139, 0.132, 0.122, 0.752, 0.014),
    form(
      [
        [1.492, 0.071, 0.061],
        [1.672, 0.093, 0.069],
        [1.784, 0.103, 0.071],
        [1.798, 0],
      ],
      brown,
      8,
      1,
    ).translate(0, 0, 0.069),
  ]
  for (let i = 0; i < 10; i++)
    parts.push(block(gold, 0, 0.806 + 0.041 * i + 0.003 * i * i, 0.14, 0.127, 0.006, 0.003))
  for (let i = -2; i <= 2; i++)
    parts.push(block(i % 2 ? gold : cream, 0.022 * i, 0.959, 0.149, 0.004, 1.41, 0.006))
  for (let i = 0; i < 3; i++)
    for (const s of sides) parts.push(bead(gold, s * 0.101, 1.564 + i * 0.084, 0.061, 0.042, 0.026, 0.027))
  return combine(parts)
}
export function armchair() {
  const soft = (c) => tint(new T.SphereGeometry(1, 32, 20), c, 2)
  const cushion = (c, w, h, d) => {
    const g = soft(c)
    g.userData.panel = c === 0xb35733 ? 2 : 1
    const uv = g.attributes.uv
    const p = g.attributes.position
    const curve = (x) => Math.sign(x) * Math.abs(x) ** 0.54
    for (let i = 0; i < p.count; i++)
      p.setXYZ(i, w * curve(p.getX(i)), h * curve(p.getY(i)), d * curve(p.getZ(i)))
    // Cut each panel on the same grain. Avoid a polar seam across the seat.
    for (let i = 0; i < uv.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
      uv.setXY(i, 0.5 + x + (w < 0.2 ? z * 0.62 : z * 0.08), 0.5 + y - z * (d > h ? 1 : 0.21))
    }
    if (g.userData.panel === 2) {
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / w, v = p.getY(i) / h
        const pinch = (u ** 6 + v ** 6) * sin(13 * u + 16 * v)
        p.setZ(i, p.getZ(i) * (1 + .14 * pinch))
        uv.setXY(i, .5 + .18 * u, .5 + .18 * v)
      }
    }
    g.computeVertexNormals()
    return g
  }
  const parts = [
    cushion(green, 0.603, 0.677, 0.166).rotateX(-0.13).translate(0, 0.988, -0.447),
    cushion(0x809144, 0.521, 0.557, 0.135).rotateX(-0.13).translate(0, 1.037, -0.296),
    cushion(0x8c9b4c, 0.464, 0.118, 0.446).translate(0, 0.43, 0.075),
    cushion(0xb35733, 0.233, 0.237, 0.104).rotateX(-0.28).rotateZ(-0.23).translate(0.115, 0.759, -0.045),
  ]
  for (const s of sides) {
    parts.push(
      cushion(green, 0.134, 0.305, 0.491).translate(0.52 * s, 0.571, 0),
      cushion(0x7f8e46, 0.162, 0.148, 0.536).translate(0.52 * s, 0.823, 0),
    )
    for (const y of [0.91, 1.238]) parts.push(bead(0x475724, 0.202 * s, y, -0.171 - (y - 1) * 0.13, 0.027))
  }
  return upholstered(parts)
}

// Two hazel sprays follow the curtain ties. Smaller leaves open at the tips.
export function sprays() {
  const parts = []
  for (const s of sides) {
    const point = t => [
      s * (1.43 + .59 * sin(1.58 * t) + .014 * sin(12 * t)),
      2.92 - .66 * (1 - cos(1.58 * t)) + .014 * sin(9 * t + s),
      -.536 + .018 * sin(9 * t),
    ]
    parts.push(arc(Array.from({length: 12}, (_, i) => point(i / 11)), .014, 0x684528, 22, 6, .24))
    for (let i = 0; i < 13; i++) {
      const t = (i + .4) / 13, a = 1.6 * t + (i % 2 ? .98 : -.82) + .23 * cos(i * 5 + s)
      const root = point(t)
      const dir = new T.Vector3(s * cos(a), -sin(a), .4).normalize()
      const tip = new T.Vector3(...root).addScaledVector(dir, .05 + .034 * sin(i * 2.9))
      parts.push(arc([root,tip.toArray()], .005, 0x716437, 3, 4, .54))
      for (const side of [1,-1]) {
        const length = (.155 + .03 * cos(i * 3.8 + side)) * (1 - .34*t) * (side > 0 ? 1 : .68)
        const axis = dir.clone().applyAxisAngle(new T.Vector3(0,0,1), side * .56)
        const g = blade(length, length * (.23 + .064*sin(i + s)), .016, 0,
          0x385325, i % 3 ? 0x92ad4c : 0xb0ba59, true)
        g.rotateZ(.24*sin(i * 2)).rotateX(-1.13).rotateZ(Math.atan2(axis.y,axis.x) - PI / 2)
        parts.push(g.translate(...tip.toArray()))
      }
    }
  }
  return combine(parts)
}
export function flame() {
  return form(
    [
      [0, 0],
      [0.12, 0.526],
      [0.45, 0.84, 0.72, 0.01, 0xffdc4f],
      [0.86, 0.57, 0.53, 0.019, 0xffa724, 0.155],
      [1.18, 0.39, 0.39, 0, 0xff791c, 0.079],
      [1.61, 0.21, 0.227, 0.026, 0xff5911, -0.218],
      [1.87, 0.094, 0.114, 0.055, 0xff5616, -0.19],
      [2, 0, 0, 0.086, 0xff791e, 0.092],
    ],
    0xfff89e,
    8,
  )
}

export function vine() {
  const sprig = (t) => [
    0.083 * sin(5 * t) - 0.084 * t,
    0.69 * t + 0.137,
    0.068 * sin(t * 7),
  ]
  const parts = [
    form(
      [
        [0, 0],
        [0, 0.071],
        [0.092, 0.097],
        [0.1, 0.105],
        [0.127, 0.105],
        [0.125, 0.091],
        [0.107, 0.086],
        [0.104, 0, 0, 0, 0x3b281c],
      ],
      0xab5f36,
      20,
      2,
    ),
    arc(
      [[0, 0.091, 0], ...Array.from({ length: 16 }, (_, i) => sprig(i / 15))],
      0.009,
      0x604527,
      25,
      5,
      0.32,
    ),
  ]
  for (let i = 0; i < 13; i++) {
    const t = (i + 0.44) / 13,
      sign = i % 2 ? 1 : -1,
      a = sign * (1.14 + 0.44 * cos(i * 4.2))
    const root = sprig(t)
    const tip = [
      root[0] + 0.036 * sin(a),
      root[1] + 0.026,
      root[2] + 0.036 * cos(a),
    ]
    const length = (0.154 + 0.042 * cos(i * 5)) * (1 - 0.34 * t)
    parts.push(arc([root, tip], 0.004, 0x6a8429, 3, 4, 0.6))
    parts.push(
      blade(
        length,
        length * (0.36 + 0.08 * sin(i)),
        length * (0.46 * sin(i * 3.5) - 0.27),
        a,
        0x2d4b22,
        i % 3 ? 0x91a649 : 0x759945,
        true,
      )
        .rotateX(0.29 * cos(i))
        .rotateZ(0.36 * sin(i * 2))
        .translate(...tip),
    )
  }
  return combine(parts)
}
