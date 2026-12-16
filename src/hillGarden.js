import * as T from 'three'
import { builder } from './geometry.js'
import { flora } from './flora.js'
import { height } from './terrain.js'
import { arc, form, combine, finish, tint, sides, tau } from './craft.js'
import { maps } from './materials.js'
import { gardenLife } from './gardenLife.js'

const { sin, cos, PI } = Math
const facing = 0.48,
  c = cos(facing),
  s = sin(facing)
export const gardenPoint = (x, z) => [-5 + c * x + s * z, 1 - s * x + c * z]
const y0 = height(-5, 1) - 0.1
const ground = (x, z) => height(...gardenPoint(x, z)) - y0
const gold = 0xffce70
const rim = (t) => 0.56 + 0.105 * sin(5 * t) + 0.07 * cos(9 * t)
function mantle(scene, plants, rand) {
  // Lay strips of turf from the curled lip over the existing roof.
  const pos = [],
    uv = [],
    rgb = [],
    idx = []
  const rows = [
    [-0.29, -0.16],
    [-0.16, 0.0],
    [0.02, 0.04],
    [0.18, -0.07],
    [0.28, -0.35],
    [0.36, -0.87],
    [0.39, -1.62],
    [0.27, -2.36],
    [0.05, -3.04],
    [-0.1, -3.55],
  ]
  const point = (t, j) => {
    const [offset, z] = rows[j],
      u = Math.max(
        0.15,
        Math.sqrt(Math.max(0, 1 - (Math.min(z, 0) / 3.7) ** 2)),
      )
    const d = offset + 0.095 * sin(t * 4 + 0.6) + 0.047 * cos(8 * t + j * 0.41)
    return [
      (3.68 + d) * u * cos(t),
      -0.04 + (3.05 + d) * u * sin(t),
      z + rim(t) * Math.max(0, 1 - j * 0.16),
    ]
  }
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i <= 56; i++) {
      const t = (i * PI) / 56,
        p = point(t, j),
        k = pos.length / 3
      pos.push(...p)
      uv.push(i / 14, j * 0.19)
      rgb.push(
        ...new T.Color(
          j === 0 ? 0x433927 : j < 2 ? 0x7d913d : j < 4 ? 0xbbcc65 : 0xcfd379,
        )
          .multiplyScalar(1.45 + 0.32 * sin(7 * t + j))
          .toArray(),
      )
      if (i && j) idx.push(k - 58, k - 57, k, k - 58, k, k - 1)
    }
  const geo = new T.BufferGeometry()
  for (const [key, data, n] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['color', rgb, 3],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(data, n))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({
      vertexColors: true,
      map: maps['grass-c'],
      side: T.DoubleSide,
    }),
  )
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
  for (let i = 0; i < 365; i++) {
    const t = 0.03 + rand() * 3.08,
      j = i < 138 ? 2 : 3 + Math.floor(rand() * 5)
    const [x, y, z] = point(t, j),
      [a, b] = gardenPoint(x, z)
    if (i < 77)
      plants.spray(
        0,
        a,
        y0 + y - 0.21 - rand() * 0.25,
        b + 0.02,
        0.25 + rand() * 0.32,
        0.47,
        0xaac774,
        facing + rand() - 0.5,
      )
    else
      plants.spray(
        i % 7 ? 1 : 3,
        a,
        y0 + y - 0.066,
        b,
        0.45 + rand() * 0.26,
        0.16 + rand() * 0.29,
        i % 7 ? 0xf9dc83 : 0xffe6ad,
        rand() * PI,
      )
  }
}
function woodwork(parts) {
  const beam = (pts, r, color, n = 18) => parts.push(arc(pts, r, color, n, 6))
  const curve = (x, y, z, r, start = 0, end = tau) =>
    Array.from({ length: 25 }, (_, i) => {
      const t = start + ((end - start) * i) / 24
      return [x + r * cos(t), y + r * sin(t), z]
    })
  for (const side of sides) {
    let x = side * 2.112
    for (const [r, z, col] of [
      [0.62, 0.21, 0x684128],
      [0.576, 0.276, 0xffdb94],
      [0.463, 0.205, 0xf5c265],
    ])
      beam(curve(x, 1.23, z, r), 0.036, col, 28)
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.39
      beam(
        [
          [x + sin(a) * 0.59, 1.23 + cos(a) * 0.59, 0.23],
          [x + sin(a) * 0.72, 1.23 + cos(a) * 0.72, 0.24],
        ],
        0.046,
        0xd7ac72,
        2,
      )
    }
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 0.231
      parts.push(
        tint(
          new T.BoxGeometry(0.204, 0.24, 0.055),
          i % 2 ? 0xb47449 : 0xce935c,
          1,
        ).translate(u, 0.62, 0.416),
      )
    }
    for (const v of [0.53, 0.717])
      beam(
        [
          [x - 0.65, v, 0.45],
          [x + 0.65, v, 0.45],
        ],
        0.024,
        0x552f20,
        1,
      )
    if (side === 1) continue
    // Forged branching hinges, chased with gilt tips.
    for (const h of [0.53, 1.49]) {
      for (const sign of sides) {
        beam(
          [
            [-0.72, h, 0.176],
            [-0.49, h, 0.181],
            [-0.37, h + 0.085 * sign, 0.183],
            [-0.3, h + 0.076 * sign, 0.183],
            [-0.3, h + 0.043 * sign, 0.183],
          ],
          0.016,
          0x3a2920,
          8,
        )
      }
    }
  }
  for (const [r, z, col] of [
    [1.29, 0.21, 0x644025],
    [1.24, 0.249, 0xffdc9a],
    [1.075, 0.228, 0x9a6133],
    [0.907, 0.158, 0xe8a947],
  ]) {
    const a = Math.asin(0.88 / r)
    beam(curve(0, 1.01, z, r, -a, PI + a), 0.028, col, 38)
  }
  for (let i = -12; i <= 12; i++) {
    let t = i * 0.118
    parts.push(
      tint(
        new T.OctahedronGeometry(0.034).setIndex(
          Array.from({ length: 24 }, (_, i) => i),
        ),
        gold,
      )
        .scale(0.76, 1.6, 0.6)
        .rotateZ(-t)
        .translate(0.848 * sin(t), 1.01 + 0.848 * cos(t), 0.133),
    )
  }
}
// A double row of irregular split sandstone, with mossy caps.
export function gardenWall(side, i) {
  const t = i / 8
  return side > 0
    ? [2.21 + t * 1.63, 1.46 - 0.13 * t - 0.98 * t * t]
    : [-3.04 - 0.99 * t, 2.1 - 1.71 * t]
}
function borders(parts, obstacles, shade, rand) {
  for (const side of sides)
    for (let i = 0; i <= 8; i++) {
      const [x, z] = gardenWall(side, i)
      obstacles.add(...gardenPoint(x, z), 0.155)
      shade(...gardenPoint(x, z), 0.41)
      for (let j = 0; j < 3; j++) {
        const [u, v] = gardenWall(side, i + (j === 1 ? 0.44 : 0)),
          y = ground(u, v)
        const w =
          (side < 0 ? 0.207 : 0.173 + 0.115 * (i / 8) ** 2) *
          (0.91 + 0.19 * rand())
        const col = [0xc9a888, 0xb7a18b, 0x968777, 0xb99772, 0x9b9979][
          Math.floor(rand() * 5)
        ]
        const block = form(
          [
            [-0.125, 0],
            [-0.1, w * 0.89, 0.159, 0, 0x65594d],
            [0.033, w, 0.19],
            [0.094, w * 0.81, 0.155, 0, j === 2 ? 0xaaa567 : col],
            [0.109, 0],
          ],
          col,
          7,
          2,
          (p, color, a, t) => {
            p.y += 0.017 * sin(a * 3 + i)
            p.x *= 1.08 - 0.13 * cos(a * 4)
            p.z *= 1.1 - 0.12 * cos(a * 4)
            color.multiplyScalar(0.82 + 0.22 * cos(a + i + t))
          },
        )
        parts.push(
          block
            .rotateY(
              side > 0 ? Math.atan((0.13 + (1.96 * i) / 8) / 1.63) : -1.04,
            )
            .rotateZ(rand() * 0.23 - 0.11)
            .translate(u, y + 0.064 + j * 0.177 + 0.014 * sin(i * 3 + j), v),
        )
      }
    }
}
function tree(group, plants, rand) {
  const parts = []
  parts.push(
    arc(
      [
        [-1.42, 2, -1.28],
        [-1.64, 3.54, -1.38],
        [-1.47, 4.24, -1.5],
        [-1.94, 5.2, -1.27],
        [-1.83, 6.08, -1.46],
      ],
      0.29,
      0xffffff,
      13,
      9,
      0.16,
    ),
  )
  for (let i = 0; i < 10; i++) {
    const t = i * 2.4,
      r = i < 6 ? 1.64 : 1.04,
      x = -1.65 + r * cos(t),
      z = -1.53 + r * sin(t),
      y = 4.8 + i * 0.178 + 0.22 * sin(t)
    parts.push(
      arc(
        [
          [-1.57, 3.66 + i * 0.114, -1.41],
          [-1.65 + 0.55 * r * cos(t), y - 0.64, -1.53 + 0.47 * r * sin(t)],
          [x, y, z],
        ],
        0.124,
        0xf7dfc8,
        6,
        6,
        0.29,
      ),
    )
    for (let k = 0; k < 5; k++) {
      const [a, b] = gardenPoint(
        x + 0.76 * cos(k * 2.4),
        z + 0.68 * sin(k * 2.4),
      )
      plants.crown(
        a,
        y0 + y + 0.44 + rand() * 0.54,
        b,
        1.32 + rand() * 0.69,
        1.24 + rand() * 0.56,
        [0xbfc764, 0xd4c465, 0xacc85c, 0xeddf86][i % 4],
      )
    }
  }
  // The craft atlas uses one white texel for trim. Restore tube UVs for bark.
  for (const [i, g] of parts.entries()) {
    const uv = g.attributes.uv,
      n = i ? 7 : 10
    for (let k = 0; k < uv.count; k++)
      uv.setXY(k, (k % n) / (n - 1), Math.floor(k / n) / (uv.count / n - 1))
  }
  const trunk = combine(parts)
  const bark = new T.Mesh(
    trunk,
    new T.MeshLambertMaterial({
      map: maps['bark-c'],
      vertexColors: true,
      color: new T.Color().setScalar(1.7),
    }),
  )
  bark.castShadow = bark.receiveShadow = true
  group.add(bark)
}
function steps(parts) {
  for (let j = 0; j < 4; j++) {
    const z = 0.42 + j * 0.37
    const y = 0.238 - 0.036 * j
    const slab = form(
      [
        [-0.16, 0],
        [-0.13, 1, 0.29, 0, 0x806c57],
        [-0.03, 1, 0.29],
        [0, 0.95, 0.25, 0, 0xdbbc91],
        [0.012, 0],
      ],
      0xb59979,
      16,
      2,
      (p, color, a) => {
        p.x *= 1 + 0.044 * cos(a * 3 + j)
        color.multiplyScalar(0.86 + 0.13 * cos(a * 4))
      },
    )
    parts.push(slab.scale(1 - j * 0.081, 1, 1).translate(0.046 * j, y, z))
  }
}
export function hillGarden(scene, obstacles, shade) {
  const group = new T.Group()
  group.position.set(-5, y0, 1)
  group.rotation.y = facing
  group.name = 'hill-garden'
  scene.add(group)
  const b = builder(scene),
    { rand } = b,
    plants = flora(scene, b),
    parts = []
  mantle(group, plants, rand)
  steps(parts)
  borders(parts, obstacles, shade, rand)
  tree(group, plants, rand)
  const nearParts = []
  woodwork(nearParts)
  flowers(nearParts, plants, rand)
  const close = new T.Group()
  close.add(new T.Mesh(combine(nearParts), finish))
  close.children[0].receiveShadow = true
  const lod = new T.LOD()
  lod.addLevel(close, 0)
  lod.addLevel(new T.Group(), 16, 0.13)
  group.add(lod)
  shade(...gardenPoint(-1.34, 1.12), 0.51)
  obstacles.add(...gardenPoint(-1.34, 1.12), 0.118)
  const detail = new T.Mesh(combine(parts), finish)
  detail.castShadow = detail.receiveShadow = true
  group.add(detail)
  plants.finish()
  return gardenLife(group, ground)
}
function flowers(parts, plants, rand) {
  const palette = [0xff7796, 0xc83551, 0xffddb4, 0xffeee0, 0xed556d]
  // Fluted hollyhocks, a coloured throat and pale pollen on the lip.
  const blossom = (x, y, z, scale, col, angle) => {
    const petal = form(
      [
        [0, 0],
        [0.019, 0.044, 0.044, 0, 0x972745],
        [0.051, 0.075],
        [0.063, 0.092, 0.092, 0, 0xffdbbd],
        [0.043, 0.056],
        [0.012, 0, 0, 0, 0x972745],
      ],
      col,
      10,
      0,
      (p, clr, a, t) => {
        const k = cos(a * 5) * sin(t * PI)
        p.x *= 1 + k * 0.15
        p.z *= 1 + k * 0.15
        p.y += 0.008 * k
      },
    )
    const core = form(
      [
        [0, 0],
        [0.04, 0.024],
        [0.072, 0.013],
        [0.084, 0],
      ],
      gold,
      5,
    )
    parts.push(
      combine(petal, core)
        .scale(scale, scale, scale)
        .rotateX(1.02)
        .rotateY(angle)
        .translate(x, y, z),
    )
  }
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1,
      x = side * (i < 4 ? 1.56 + rand() * 0.11 : 2.55 + rand() * 0.94),
      z = 0.45 + rand() * 0.42
    const y = ground(x, z),
      h = 0.89 + rand() * 1.08,
      lean = rand() * 0.26 - 0.13
    parts.push(
      arc(
        [
          [x, y, z],
          [x + lean * 0.2, y + h * 0.54, z],
          [x + lean, y + h, z],
        ],
        0.016,
        0x6a8439,
        5,
        4,
        0.27,
      ),
    )
    for (let k = 0; k < 5; k++) {
      let t = 0.49 + k * 0.116,
        a = k * 2.39 + i
      blossom(
        x + lean * t * t + 0.052 * sin(a),
        y + h * t,
        z + 0.055 * cos(a),
        1.43 - t * 0.73,
        palette[i % 5],
        a,
      )
    }
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4 + i
      parts.push(
        form(
          [
            [0, 0.01],
            [0.12, 0.074, 0.016],
            [0.21, 0.087, 0.021],
            [0.32, 0],
          ],
          j % 2 ? 0x8db93e : 0x729330,
          5,
          4,
        )
          .rotateX(0.88)
          .rotateY(a)
          .translate(x, y + j * 0.15, z),
      )
    }
  }
  for (const side of sides) {
    let pts = []
    for (let k = 0; k < 42; k++) {
      let x = side * (3.25 - k * 0.071),
        y = 0.02 + 2.67 * Math.sqrt(1 - (x / 3.39) ** 2) + 0.066 * sin(k * 0.6),
        z = 0.36 + 0.064 * sin(k * 0.3)
      pts.push([x, y, z])
      const [u, v] = gardenPoint(x, z + 0.1)
      plants.spray(
        0,
        u,
        y0 + y - 0.21,
        v,
        0.39,
        0.39,
        0x87ab56,
        facing + 0.27 * sin(k),
      )
      if (k % 3 === 0)
        blossom(
          x,
          y - 0.04,
          z + 0.107,
          0.64 + rand() * 0.6,
          palette[(k >> 3) % 5],
          side * 0.39,
        )
    }
    parts.push(arc(pts, 0.027, 0x594527, 36, 4, 0.42))
  }
  for (let i = 0; i < 365; i++) {
    let x = (rand() - 0.5) * 9,
      z = rand() * 2.68
    if (
      Math.abs(x) < 1.17 ||
      (z > 1.3 && Math.abs(x) < 2.9) ||
      (x > 0 && z > 1.68)
    )
      continue
    const [a, b] = gardenPoint(x, z)
    plants.spray(
      i % 6 ? 1 : 3 + ((i % 5) % 3),
      a,
      y0 + ground(x, z) - 0.028,
      b,
      0.37 + rand() * 0.39,
      0.18 + rand() * 0.36,
      i % 6 ? 0xffea95 : 0xffffff,
      rand() * PI,
    )
  }
}
