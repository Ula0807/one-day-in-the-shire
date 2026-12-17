import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { combine, sides } from './craft.js'
import { paintUV, walnut, steel, boards } from './finishes.js'

const nut = 0x713115,
  oak = 0xa35423,
  honey = 0xc47837,
  brass = 0xe6a348
const half = Math.PI / 2

// Retain the atlas coordinates on the lathed and bent surfaces. All parts
// of one wooden frame share a draw call, without baking the upholstery in.
function stain(g, hex, mode = 'board', offset = 0.28) {
  const { position, uv } = g.attributes
  const c = new T.Color(hex),
    colors = new Float32Array(3 * position.count)
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    if (mode === 'upright') paintUV(uv, i, boards, offset + 0.102 * u, v)
    else paintUV(uv, i, hex === brass ? steel : walnut, u, offset + 0.32 * v)
    c.toArray(colors, 3 * i)
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  return g
}
function prop(parts) {
  const g = combine(parts)
  g.userData.carved = true
  return g
}
function rail(w, h, d, color, round = 0) {
  const g = round
    ? mergeVertices(new RoundedBoxGeometry(w, h, d, 1, round))
    : new T.BoxGeometry(w, h, d)
  return stain(g, color)
}
function turn(points, color, n = 10, mode = 'upright') {
  return stain(
    new T.LatheGeometry(
      points.map(([y, r]) => new T.Vector2(r, y)),
      n,
    ),
    color,
    mode,
  )
}
function leg(h, r, x, z, tilt = 0) {
  const g = turn(
    [
      [0, 0.74],
      [0.055, 0.92],
      [0.13, 0.91],
      [0.18, 0.66],
      [0.24, 0.68],
      [0.28, 0.8],
      [0.59, 0.48],
      [0.69, 0.67],
      [0.76, 1.08],
      [0.85, 1.04],
      [0.92, 0.76],
      [1, 0.85],
    ].map(([v, k]) => [v * h, k * r]),
    oak,
    r > 0.07 ? 12 : 8,
  )
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const shift = tilt * (1 - p.getY(i) / h)
    p.setX(i, p.getX(i) + Math.sign(x) * shift)
    p.setZ(i, p.getZ(i) + Math.sign(z) * shift)
  }
  g.computeVertexNormals()
  return g.translate(x, 0, z)
}
function stud(x, y, z, r) {
  return stain(new T.SphereGeometry(r, 8, 5), brass)
    .scale(1, 1, 0.54)
    .translate(x, y, z)
}

// Build individual circular chords with a fine joint. Grain stays straight
// across each plank instead of stretching to its shorter end.
function tabletop(parts, top) {
  const radius = 0.89,
    n = 9
  for (let j = 0; j < n; j++) {
    const x0 = -radius + (2 * radius * j) / n + 0.0025,
      x1 = x0 + (2 * radius) / n - 0.005
    const g = new T.PlaneGeometry(1, 1, 8, 1)
    const { position: p, uv } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const x = x0 + (x1 - x0) * uv.getX(i)
      const z = (1 - 2 * uv.getY(i)) * Math.sqrt(radius * radius - x * x)
      p.setXYZ(i, x, top, z)
      uv.setXY(i, 0.5 + z * 0.55, (x - x0) / (x1 - x0))
    }
    g.computeVertexNormals()
    parts.push(
      stain(
        g,
        [0xaf602a, 0xb96b30, 0xad5726, 0xb7642b][j % 4],
        'board',
        0.07 * (j % 9),
      ),
    )
  }
  // Recessed backing closes the seams. The moulding meets the runner at r=.95.
  parts.push(
    turn(
      [
        [-0.211, 0],
        [-0.211, 0.765],
        [-0.196, 0.816],
        [-0.172, 0.823],
        [-0.159, 0.805],
        [-0.107, 0.821],
        [-0.103, 0.913],
        [-0.082, 0.948],
        [-0.053, 0.932],
        [-0.027, 0.958],
        [-0.005, 0.939],
        [0, 0.91],
        [0, 0.889],
        [-0.01, 0.881],
        [-0.01, 0],
      ],
      nut,
      48,
      'board',
    ).translate(0, top, 0),
  )
  for (const [y, r, thick, c] of [
    [-0.048, 0.944, 0.009, brass],
    [-0.151, 0.815, 0.013, honey],
    [-0.003, 0.9, 0.005, brass],
  ])
    parts.push(
      stain(new T.TorusGeometry(r, thick, 5, 48), c)
        .rotateX(half)
        .translate(0, top + y, 0),
    )
}

export function roundTable(top) {
  const parts = []
  tabletop(parts, top)
  for (const s of sides)
    for (const v of sides) {
      const x = s * 0.47,
        z = v * 0.47
      parts.push(leg(top - 0.204, 0.104, x, z))
      parts.push(
        turn(
          [
            [0.116, 0.061],
            [0.122, 0.091],
            [0.139, 0.091],
            [0.145, 0.061],
          ],
          honey,
          12,
        ).translate(x, 0, z),
      )
    }
  for (const s of sides) {
    parts.push(rail(0.95, 0.058, 0.06, nut).translate(0, 0.151, 0.47 * s))
    parts.push(
      rail(0.95, 0.058, 0.06, nut)
        .rotateY(half)
        .translate(0.47 * s, 0.151, 0),
    )
  }
  return prop(parts)
}

function chairBack(parts) {
  for (const s of sides) {
    parts.push(
      turn(
        [
          [0.327, 0.041],
          [1.04, 0.034],
          [1.13, 0.048],
          [1.197, 0.038],
          [1.208, 0.055],
          [1.235, 0.055],
          [1.249, 0.03],
          [1.28, 0.048],
          [1.31, 0.036],
          [1.322, 0],
        ],
        oak,
      )
        .rotateX(-0.082)
        .translate(s * 0.24, 0, -0.204),
    )
  }
  for (const i of [-1, 0, 1]) {
    const x = i * 0.123
    parts.push(
      turn(
        [
          [0.57, 0.026],
          [0.61, 0.031],
          [0.66, 0.018],
          [0.84, 0.014],
          [0.91, 0.026],
          [0.96, 0.021],
          [1.11, 0.023],
        ],
        i === 0 ? honey : oak,
        8,
      )
        .rotateX(-0.082)
        .translate(x, 0, -0.233 + 0.014 * i * i),
    )
  }
  parts.push(rail(0.49, 0.071, 0.047, nut, 0.012).translate(0, 0.594, -0.267))
  // The top rail cups the shoulders, with a higher crest at its centre.
  for (const [height, thickness, color] of [
    [1.112, 0.144, oak],
    [1.183, 0.025, honey],
    [1.041, 0.018, nut],
  ]) {
    const g = stain(new T.BoxGeometry(0.52, thickness, 0.067, 14, 1, 1), color)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i) / 0.26
      p.setZ(i, p.getZ(i) - 0.336 + 0.045 * t * t)
      p.setY(i, p.getY(i) + height + 0.066 * Math.cos(t * 2.35))
    }
    g.computeVertexNormals()
    parts.push(g)
  }
  for (const s of sides) {
    parts.push(
      rail(0.078, 0.078, 0.014, nut)
        .rotateZ(Math.PI / 4)
        .translate(0, 1.178, -0.336 + s * 0.035),
    )
    parts.push(stud(0, 1.178, -0.336 + s * 0.042, 0.02))
  }
}

export function seatFrame(kind, width, depth) {
  const parts = [],
    stool = kind === 'stool'
  const x = width * 0.346,
    z = depth * 0.35
  for (const s of sides) {
    for (const v of sides)
      parts.push(leg(stool ? 0.414 : 0.324, 0.052, x * s, z * v, 0.023))
    parts.push(
      rail(x * 2 + 0.024, 0.036, 0.035, nut).translate(
        0,
        0.164,
        s * (z + 0.012),
      ),
    )
    parts.push(
      rail(z * 2 + 0.024, 0.036, 0.035, nut)
        .rotateY(half)
        .translate(s * (x + 0.012), 0.144, 0),
    )
  }
  if (stool) {
    parts.push(
      turn(
        [
          [0.37, 0],
          [0.37, 0.252],
          [0.392, 0.27],
          [0.413, 0.268],
          [0.427, 0.307],
          [0.468, 0.307],
          [0.483, 0.284],
          [0.483, 0],
        ],
        oak,
        24,
        'board',
      ),
    )
    parts.push(
      stain(new T.TorusGeometry(0.309, 0.008, 4, 24), brass)
        .rotateX(half)
        .translate(0, 0.443, 0),
    )
  } else {
    parts.push(rail(width, 0.085, depth, oak, 0.018).translate(0, 0.365, 0))
    parts.push(
      rail(width - 0.029, 0.031, depth - 0.029, nut, 0.009).translate(
        0,
        0.315,
        0,
      ),
    )
    for (const s of sides)
      parts.push(stud(s * width * 0.4, 0.363, depth / 2, 0.016))
    if (kind === 'chair') chairBack(parts)
  }
  return prop(parts)
}

// A lipped top and recessed panel fronts for the writing desk.
export function deskFrame() {
  const parts = [
    rail(2.46, 0.103, 1.026, oak, 0.022).translate(0, 0.8845, 0),
    rail(2.4, 0.054, 0.966, nut, 0.012).translate(0, 0.815, 0),
    rail(1.63, 0.098, 0.061, nut).translate(-0.28, 0.746, 0.353),
    rail(0.6, 0.81, 0.861, nut).translate(0.841, 0.425, 0),
    rail(0.652, 0.088, 0.9, oak, 0.015).translate(0.841, 0.051, 0),
  ]
  for (const s of sides) parts.push(leg(0.808, 0.079, -1.067, s * 0.353))
  for (let i = 0; i < 3; i++) {
    const y = 0.184 + 0.227 * i
    parts.push(
      rail(0.547, 0.208, 0.045, oak, 0.012).translate(0.841, y, 0.442),
      rail(0.448, 0.13, 0.021, nut, 0.009).translate(0.841, y, 0.465),
      stud(0.841, y, 0.484, 0.038),
    )
  }
  return prop(parts)
}
