import { BufferAttribute } from 'three'
import { projectStone } from './masonry.js'
import { form, sides, combine, arc, tau } from './craft.js'
import { disc, block, rim, bead } from './goods.js'
import { mushroom } from './botany.js'

const { sin, cos } = Math
const bark = 0x785038,
  dark = 0x452a24,
  gold = 0xf5bd54,
  light = 0xffe099,
  bronze = 0x99501c

function fold(p, c, a, t) {
  const wave = sin(5 * a + 3 * t) + 0.47 * sin(a * 8 - t * 5)
  p.y +=
    (1 - t) * (0.042 * sin(2 * a + 0.52) + 0.03 * cos(3 * a)) + 0.009 * wave
  p.x += 0.014 * wave * sin(a)
  p.z += 0.014 * wave * cos(a)
  c.multiplyScalar(0.94 + 0.11 * wave)
}
function hat(straw = false) {
  const base = straw ? 0xb88a4e : 0x736d70,
    edge = straw ? 0xd4ae69 : 0xa59c96
  const crown = straw
    ? [
        [0.39, 0.264],
        [0.44, 0.24],
        [0.46, 0],
      ]
    : [
        [0.35, 0.245, 0.238, 0.02, edge, -0.015],
        [0.38, 0.22, 0.21, 0.023, base, -0.04],
        [0.43, 0.247, 0.21, 0.023, base, -0.04],
        [0.54, 0.18, 0.16, 0.01, edge, -0.02],
        [0.56, 0.184, 0.161, 0, base, -0.034],
        [0.69, 0.13, 0.115, 0, base, 0.04],
        [0.76, 0.088, 0.09, 0, edge, 0.15],
        [0.77, 0.04, 0.055, 0, base, 0.24],
        [0.7, 0.023, 0.042, 0.01, base, 0.31],
        [0.67, 0, 0, 0.03, base, 0.37],
      ]
  const cloth = form(
    [
      [0.01, 0],
      [0.02, 0.37],
      [0.052, 0.56, 0.49, 0, base],
      [0.074, 0.566, 0.498, 0, edge],
      [0.09, 0.53, 0.47],
      [0.126, 0.31],
      [0.155, 0.296],
      [0.19, 0.28],
      [0.29, 0.269],
      ...crown,
    ],
    base,
    24,
    straw ? 3 : 2,
    fold,
  )
  const band = form(
    [
      [0.165, 0.313],
      [0.18, 0.316, 0.316, 0, 0xc08651],
      [0.19, 0.312],
      [0.278, 0.293],
      [0.286, 0.295, 0.295, 0, 0xd5a36d],
      [0.292, 0.29],
    ],
    bark,
    24,
    1,
    fold,
  )
  const buckle = []
  for (const s of sides)
    buckle.push(
      block(bronze, s * 0.067, 0.223, 0.318, 0.018, 0.12, 0.02),
      block(gold, 0, 0.223 + s * 0.05, 0.316, 0.146, 0.016, 0.026),
    )
  return combine(
    cloth,
    band,
    buckle,
    block(gold, 0.025, 0.22, 0.339, 0.08, 0.008, 0.01),
  ).rotateY(0.29)
}
function ring() {
  return combine(
    form(
      [
        [0.005, 0.117],
        [0, 0.126],
        [0.004, 0.145],
        [0.014, 0.156],
        [0.057, 0.154],
        [0.066, 0.145, 0.145, 0, light],
        [0.069, 0.124],
        [0.06, 0.115, 0.115, 0, bronze],
        [0.012, 0.115, 0.115, 0, 0xc47e22],
        [0.005, 0.117],
      ],
      gold,
      32,
    ),
    rim(light, 0.056, 0.152, 0.004, 32),
    rim(0xe4a145, 0.014, 0.154, 0.004, 32),
  )
    .rotateX(0.27)
    .rotateZ(-0.15)
    .translate(0, 0.049, 0)
}
function pipe() {
  const curve = [
    [0.046, 0.075, 0],
    [0.213, 0.099, 0],
    [0.361, 0.237, 0],
    [0.483, 0.302, 0],
    [0.596, 0.302, 0],
  ]
  return combine(
    form(
      [
        [0, 0],
        [0, 0.065],
        [0.05, 0.112],
        [0.156, 0.136],
        [0.219, 0.121, 0.121, 0, 0xab6539],
        [0.231, 0.113],
        [0.23, 0.094, 0.094, 0, dark],
        [0.215, 0.089, 0.089, 0, 0x231815],
        [0.11, 0.056, 0.056, 0, 0x291716],
        [0.11, 0],
      ],
      0x915030,
      18,
      1,
    ),
    rim(0xcb8251, 0.22, 0.117, 0.009),
    arc(curve.slice(0, 3), 0.062, 0x854022, 8, 9, 0.61),
    arc(curve.slice(2), 0.04, 0x39201e, 9, 8, 0.49),
    arc(
      [
        [0.279, 0.152, 0],
        [0.3, 0.174, 0],
        [0.313, 0.188, 0],
      ],
      0.05,
      gold,
      3,
      9,
      0.92,
    ),
    bead(0x432524, 0.597, 0.302, 0, 0.027, 0.02, 0.034),
  )
    .translate(-0.23, 0, 0)
    .rotateY(-0.22)
}
function letter() {
  const parts = [
    block(0xcc9657, 0, 0.016, 0, 0.58, 0.032, 0.377, 2),
    block(0xffe2a1, 0, 0.039, 0, 0.576, 0.018, 0.371, 2),
  ]
  for (const s of sides) {
    parts.push(
      arc(
        [
          [0.286 * s, 0.049, -0.18],
          [0.16 * s, 0.055, -0.052],
          [0, 0.056, 0.044],
        ],
        0.006,
        0x93613d,
        4,
      ),
      arc(
        [
          [0.28 * s, 0.049, 0.18],
          [0.14 * s, 0.05, 0.077],
          [0, 0.05, 0.026],
        ],
        0.004,
        0xb07646,
        3,
      ),
    )
  }
  const seal = combine(
    form(
      [
        [0, 0.087],
        [0.017, 0.082],
        [0.023, 0.066],
        [0.02, 0],
      ],
      0xac291d,
      16,
      2,
      (p, c, a) => {
        p.x += 0.009 * cos(4 * a)
      },
    ),
    rim(0xef6740, 0.023, 0.057, 0.006),
    ...sides.map((s) =>
      arc(
        [
          [0, 0.022, 0.035],
          [s * 0.035, 0.024, -0.016],
          [0, 0.024, -0.036],
        ],
        0.006,
        0x761a1a,
        6,
      ),
    ),
  )
  return combine(parts, seal.translate(0, 0.051, 0.035)).rotateY(0.17)
}
function coin() {
  const parts = [disc(0xe3a346, 0, 0.186, 0.033, 32, 2)]
  for (const s of sides) {
    parts.push(
      rim(light, 0.018 * s, 0.17, 0.011, 32),
      rim(bronze, 0.017 * s, 0.149, 0.004, 30),
    )
    for (let i = 0; i < 24; i++)
      parts.push(
        block(i % 5 ? gold : bronze, 0, 0, 0.186, 0.012, 0.028, 0.004).rotateY(
          (i * tau) / 24,
        ),
      )
  }
  function trace(points, r = 0.009, end = 1, face = 1) {
    const path = points.map(([x, z]) => [x * 0.01, 0.019 * face, z * 0.01])
    parts.push(
      arc(path, r * 1.35, bronze, points.length * 2, 5, end),
      arc(path, r, light, points.length * 2, 5, end).translate(
        0,
        0.007 * face,
        0,
      ),
    )
  }
  // Raised neck, muzzle, horns, wing and curled tail. Mountains on the reverse.
  trace(
    [
      [-11, -4],
      [-6, -7],
      [-2, -6],
      [-4, 1],
      [-1, 7],
      [8, 7],
      [11, 2],
      [9, 0],
    ],
    0.018,
    0.42,
  )
  trace(
    [
      [-5, -6],
      [-6, -11],
      [-3, -7],
    ],
    0.01,
    0.22,
  )
  trace(
    [
      [-3, 3],
      [3, -7],
      [9, -10],
      [6, -4],
      [11, -3],
      [6, 0],
      [6, 4],
      [1, 3],
    ],
    0.012,
    0.44,
  )
  trace(
    [
      [-4, 4],
      [-9, 6],
      [-10, 9],
    ],
    0.012,
    0.3,
  )
  trace(
    [
      [0, 5],
      [3, 9],
      [1, 11],
    ],
    0.013,
    0.32,
  )
  trace(
    [
      [-12, 6],
      [-4, -3],
      [0, 2],
      [5, -7],
      [12, 6],
    ],
    0.012,
    1,
    -1,
  )
  trace(
    [
      [-1, 6],
      [3, 1],
      [5, 2],
      [8, 0],
    ],
    0.009,
    0.5,
    -1,
  )
  return combine(parts, bead(dark, -0.063, 0.043, -0.063, 0.009))
    .rotateX(0.59)
    .rotateZ(-0.2)
    .translate(0, 0.127, 0)
}
function book() {
  const leather = 0x914127
  const parts = [
    block(0xebc481, 0, 0.31, 0, 0.408, 0.586, 0.135, 2),
    block(0x722e1e, -0.209, 0.31, 0, 0.069, 0.615, 0.184, 1),
  ]
  for (const s of sides) {
    parts.push(
      block(leather, 0, 0.31, 0.087 * s, 0.46, 0.62, 0.035, 2),
      block(gold, s * 0.179, 0.31, 0.107, 0.005, 0.54, 0.005),
      block(gold, 0, 0.31 + s * 0.27, 0.107, 0.362, 0.005, 0.005),
    )
    for (const t of sides)
      parts.push(
        block(0xc78235, s * 0.184, 0.31 + t * 0.271, 0.11, 0.064, 0.043, 0.012),
        bead(light, s * 0.181, 0.31 + t * 0.27, 0.116, 0.01),
      )
  }
  for (const y of [0.05, 0.125, 0.455, 0.55])
    parts.push(block(gold, -0.214, y, 0, 0.078, 0.014, 0.19))
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8
    parts.push(
      arc(
        [
          [0, 0, 0],
          [0.023, 0.058, 0],
          [0, 0.119, 0],
          [-0.023, 0.058, 0],
          [0, 0, 0],
        ],
        0.005,
        0xe3a843,
        9,
        4,
      )
        .rotateZ(a)
        .translate(0, 0.335, 0.11),
    )
  }
  parts.push(
    bead(gold, 0, 0.335, 0.12, 0.026),
    block(0x82202d, 0.096, 0.008, 0.047, 0.044, 0.023, 0.203).rotateX(-0.08),
  )
  return combine(parts).rotateX(-0.18).translate(0, 0.021, 0)
}
function sheep() {
  const oak = 0xd49853
  const carved = (p, c, a, t) => {
    p.y += 0.009 * sin(a * 5 + 5 * t)
    c.multiplyScalar(0.9 + 0.12 * cos(5 * a + t * 3))
  }
  const parts = [
    form(
      [
        [0.092, 0],
        [0.108, 0.158, 0.099],
        [0.19, 0.236, 0.13],
        [0.28, 0.202, 0.125],
        [0.32, 0.128, 0.097],
        [0.33, 0],
      ],
      0xefbe7e,
      11,
      1,
      carved,
    ),
    bead(oak, 0.217, 0.217, 0, 0.043, 0.059, 0.046),
  ]
  const head = [
    form(
      [
        [0, 0],
        [0.021, 0.067, 0.067, 0.057],
        [0.096, 0.092, 0.093, 0.017],
        [0.155, 0.11, 0.099],
        [0.2, 0.085, 0.081],
        [0.214, 0],
      ],
      oak,
      10,
      1,
      carved,
    ),
    bead(0x6a3719, 0, 0.039, 0.127, 0.021, 0.015, 0.013),
  ]
  for (const s of sides) {
    head.push(
      bead(0x4e2e21, s * 0.072, 0.127, 0.078, 0.012),
      bead(0xe1aa67, s * 0.131, 0.15, 0, 0.068, 0.025, 0.037),
    )
    for (const t of sides)
      parts.push(
        form(
          [
            [0, 0.031],
            [0.025, 0.032],
            [0.156, 0.042],
          ],
          oak,
          7,
          1,
        ).translate(0.144 * s, 0, t * 0.076),
      )
  }
  return combine(
    parts,
    combine(head).rotateY(-0.96).translate(-0.194, 0.164, 0),
  )
}

export function stone(w, h, d, color = 0x9b9080) {
  return form(
    [
      [-h * 0.74, w * 0.57, d * 0.61],
      [-h * 0.15, w, d],
      [h * 0.52, w * 0.91, d * 0.85],
      [h, w * 0.56, d * 0.54],
      [h, 0],
    ],
    color,
    9,
    2,
    (p, c, a, t) => {
      const v = sin(3 * a + 5 * t)
      p.x += 0.074 * w * v
      p.z += 0.058 * d * cos(4 * a + t)
      if (t < 0.75) p.y += 0.104 * h * v
      c.multiplyScalar(0.73 + 0.28 * t + 0.1 * v)
    },
  )
}
function grave() {
  const slab = form(
    [
      [-0.08, 0.43, 0.134],
      [0.108, 0.404, 0.139],
      [0.69, 0.382, 0.123],
      [0.74, 0.35, 0.127],
      [0.81, 0.38, 0.123],
      [0.88, 0.345, 0.115],
      [0.99, 0.23, 0.112],
      [1.046, 0.115, 0.099],
      [1.06, 0],
    ],
    0x9b998a,
    20,
    2,
    (p, c, a, t, i) => {
      for (const k of ['x', 'z'])
        p[k] =
          Math.sign(p[k]) *
          Math.sqrt(Math.abs(p[k]) * (k === 'x' ? 0.394 : 0.13))
      if (i === 3 && p.x > 0.18) p.x -= 0.056
      c.multiplyScalar(0.83 + t * 0.14 + 0.075 * cos(7 * a))
    },
  )
  const parts = [
    slab,
    stone(0.542, 0.144, 0.29),
    arc(
      [
        [-0.31, 0.61, 0.127],
        [-0.29, 0.824, 0.127],
        [0, 0.986, 0.127],
        [0.298, 0.824, 0.127],
        [0.31, 0.61, 0.127],
      ],
      0.018,
      0xc6bea2,
      16,
    ),
    arc(
      [
        [-0.136, 1.04, 0.111],
        [-0.12, 0.952, 0.135],
        [-0.185, 0.88, 0.132],
        [-0.17, 0.799, 0.135],
      ],
      0.009,
      0x514f41,
      6,
      4,
      0.4,
    ),
  ]
  for (let i = 0; i < 5; i++) {
    const w = [0.16, 0.239, 0.23, 0.192, 0.118][i]
    for (let k = 0; k < 8; k++)
      parts.push(
        block(
          0x595546,
          ((k - 3.5) * w) / 4,
          0.648 - i * 0.071,
          0.127,
          w * 0.196,
          0.013 + 0.011 * sin(9 * k + i),
          0.012,
        ),
      )
  }
  for (const s of sides)
    parts.push(
      arc(
        [
          [0, 0.71, 0.13],
          [s * 0.078, 0.8, 0.132],
          [0, 0.86, 0.132],
        ],
        0.012,
        0x5c6351,
        7,
      ),
    )
  for (const [x, z, r] of [
    [-0.49, 0.167, 0.63],
    [-0.368, 0.31, 0.4],
    [0.416, 0.222, 0.45],
  ])
    parts.push(mushroom(0xb35224, true).scale(r, r, r).translate(x, 0, z))
  const count = slab.index.count + parts[1].index.count
  projectStone(slab)
  projectStone(parts[1])
  const g = combine(parts)
  const p = g.attributes.position
  const wet = new Float32Array(p.count)
  for (
    let i = 0;
    i < slab.attributes.position.count + parts[1].attributes.position.count;
    i++
  ) {
    const x = p.getX(i),
      y = p.getY(i)
    const foot = Math.max(0, 1.04 - 2.46 * y)
    const ledge = 0.62 * Math.exp(-((y - 0.74) ** 2) / 0.002)
    const crown = Math.max(0, (y - 0.83) * 3.7 - x * 0.59)
    wet[i] =
      Math.max(foot, ledge, crown) +
      0.1 * sin(21 * x + y) +
      0.08 * cos(29 * p.getZ(i))
  }
  g.setAttribute('damp', new BufferAttribute(wet, 1))
  g.rotateZ(-0.07)
  g.addGroup(0, count, 0)
  g.addGroup(count, g.index.count - count, 1)
  return g
}
function scarecrow() {
  const parts = [
    block(bark, 0, 0.74, 0, 0.107, 1.68, 0.112, 1),
    block(bark, 0, 1.354, 0, 1.845, 0.084, 0.085, 1),
    form(
      [
        [0.661, 0.286, 0.19],
        [0.71, 0.265, 0.182],
        [1, 0.176, 0.145],
        [1.19, 0.243, 0.164],
        [1.346, 0.301, 0.157],
        [1.433, 0.206, 0.148],
        [1.48, 0.094],
      ],
      0x68805c,
      19,
      2,
      fold,
    ),
    form(
      [
        [1.409, 0.119],
        [1.56, 0.206, 0.19],
        [1.736, 0.214, 0.19],
        [1.846, 0.17],
        [1.86, 0],
      ],
      0xc39259,
      14,
      3,
    ),
    hat(true).scale(0.74, 0.74, 0.74).rotateZ(0.128).translate(0, 1.682, 0),
    form(
      [
        [1.367, 0.189],
        [1.402, 0.231],
        [1.468, 0.192],
        [1.488, 0.133],
      ],
      0xa84029,
      16,
      2,
      fold,
    ),
    arc(
      [
        [0.116, 1.42, 0.14],
        [0.169, 1.273, 0.143],
        [0.137, 1.105, 0.195],
      ],
      0.052,
      0xb44824,
      8,
      5,
      0.67,
    ),
    rim(0x915530, 1, 0.199, 0.018).scale(1, 1, 0.833),
    block(0xc28b48, 0.109, 0.845, 0.179, 0.119, 0.131, 0.015, 3).rotateZ(0.08),
  ]
  for (const s of sides) {
    parts.push(
      form(
        [
          [0, 0.131],
          [0.12, 0.151],
          [0.29, 0.12],
          [0.47, 0.125],
          [0.49, 0.119],
        ],
        0x78845c,
        12,
        2,
        fold,
      )
        .rotateZ(-s * 1.52)
        .translate(0.207 * s, 1.336, 0),
      bead(dark, 0.082 * s, 1.638, 0.177, 0.019, 0.02, 0.007),
    )
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16
      parts.push(
        arc(
          [
            [0.597 * s, 1.364 + 0.071 * cos(a), 0.068 * sin(a)],
            [0.775 * s, 1.36 + 0.087 * cos(a), 0.088 * sin(a)],
            [
              (0.875 + 0.123 * sin(7 * a)) * s,
              1.319 + 0.135 * cos(a),
              0.099 * sin(a),
            ],
          ],
          0.016,
          i % 2 ? 0xeec276 : 0xb8813c,
          3,
          4,
          0.17,
        ),
      )
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    parts.push(
      arc(
        [
          [0.22 * sin(a), 0.79, 0.138 * cos(a)],
          [0.249 * sin(a), 0.637, 0.159 * cos(a)],
          [0.308 * sin(a), 0.528 + 0.066 * cos(9 * a), 0.199 * cos(a)],
        ],
        0.021,
        i % 2 ? 0xebbd6b : 0xaf7634,
        3,
        4,
        0.24,
      ),
    )
  }
  for (let i = 0; i < 3; i++)
    parts.push(bead(0xd2aa68, 0, 1.305 - 0.11 * i, 0.168, 0.023, 0.023, 0.012))
  return combine(parts)
}
export const models = {
  gandalf_hat: hat,
  mysterious_ring: ring,
  lost_pipe: pipe,
  mysterious_letter: letter,
  dragon_coin: coin,
  bilbo_book: book,
  wooden_sheep: sheep,
  grave,
  scarecrow,
}
