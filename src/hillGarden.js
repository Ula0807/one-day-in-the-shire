import { projectStone, masonry, dampStone } from './masonry.js'
import { blade } from './botany.js'
import { addWood } from './groves.js'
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
  // Ease the last strip into the inner dome at its actual radius.
  [-0.1, -3.55, -3.415],
]
const point = (t, j) => {
  const [offset, z, depth = z] = rows[j],
    u = Math.max(0.15, Math.sqrt(Math.max(0, 1 - (Math.min(z, 0) / 3.7) ** 2)))
  const d = offset + 0.095 * sin(t * 4 + 0.6) + 0.047 * cos(8 * t + j * 0.41)
  return [
    (3.68 + d) * u * cos(t),
    -0.04 + (3.05 + d) * u * sin(t),
    depth + rim(t) * Math.max(0, 1 - j * 0.16),
  ]
}

// Follow the outer sod between consecutive rings, including the curled lip.
export function gardenTurf(position, lip) {
  const t = Math.atan2(position.y / 3.05, position.x / 3.68)
  if (lip !== undefined) {
    const front = point(t, 2),
      shoulder = point(t, 3),
      crown = point(t, 4)
    const z = front[2] * (1 - lip)
    const [a, b] = z > shoulder[2] ? [front, shoulder] : [shoulder, crown]
    position.fromArray(a).lerp(new T.Vector3(...b), (a[2] - z) / (a[2] - b[2]))
    position.y += 0.05
    return
  }
  // At the back the mantle ends in an open ring. Keep the exposed
  // dome inside that ring covered, without stretching its tufts to the rim.
  const back = point(t, rows.length - 1)
  const radius = Math.hypot(position.x, position.y)
  const edge = Math.hypot(back[0], back[1] + 0.05)
  if (radius <= edge) return
  const shoulder = point(t, rows.length - 2)
  const span = Math.hypot(shoulder[0], shoulder[1] + 0.05) - edge
  const z = Math.max(
    position.z,
    T.MathUtils.lerp(back[2], shoulder[2], Math.min(1, (radius - edge) / span)),
  )
  let j = 2
  while (j < rows.length - 2 && point(t, j + 1)[2] > z) j++
  const start = point(t, j),
    end = point(t, j + 1)
  const f = (start[2] - z) / (start[2] - end[2])
  const u = T.MathUtils.lerp(start[0], end[0], f)
  const v = T.MathUtils.lerp(start[1], end[1], f) + 0.05
  if (z > position.z || Math.hypot(u, v) > radius) position.set(u, v, z)
}
function mantle(scene, plants, rand) {
  // Lay strips of turf from the curled lip over the existing roof.
  const pos = [],
    uv = [],
    rgb = [],
    idx = []
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i <= 56; i++) {
      const t = (i * PI) / 56,
        p = point(t, j),
        k = pos.length / 3
      pos.push(...p)
      uv.push(i / 14, j * 0.19)
      rgb.push(
        ...new T.Color(
          j === 0 ? 0x433927 : j < 2 ? 0x5e843f : j < 4 ? 0x76bc72 : 0x79c577,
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
    plants.spray(
      1,
      a,
      y0 + y - 0.066,
      b,
      0.45 + rand() * 0.26,
      0.16 + rand() * 0.29,
      0x89c881,
      rand() * PI,
      0, false, true,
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
      [0.576, 0.276, 0xd3ac79],
      [0.463, 0.205, 0xb98c56],
    ])
      beam(curve(x, 1.23, z, r), 0.026, col, 28)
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
    [1.24, 0.249, 0xbb9367],
    [1.075, 0.228, 0x9a6133],
  ]) {
    const a = Math.asin(0.88 / r)
    beam(curve(0, 1.01, z, r, -a, PI + a), 0.02, col, 38)
  }
}
// A double row of irregular split sandstone, with mossy caps.
export function gardenWall(side, i) {
  const t = i / 8
  return side > 0
    ? [2.21 + t * 1.63, 1.46 - 0.13 * t - 0.98 * t * t]
    : [-3.62 - 0.78 * t, 2.1 - 1.71 * t]
}
// Keep the collision line and the garden random stream independent of the joints.
function borders(parts, obstacles, shade, rand) {
  for (const side of sides) {
    for (let i = 0; i <= 8; i++) {
      const [x, z] = gardenWall(side, i)
      obstacles.add(...gardenPoint(x, z), 0.155)
      shade(...gardenPoint(x, z), 0.41)
      for (let j = 0; j < 9; j++) rand()
    }
    for (let row = 0; row < 3; row++) {
      let start = -0.38
      for (let i = 0; start < 8.36; i++) {
        const seed = i * 7.13 + row * 4.9 + side
        let end = start + 1.33 + 0.47 * sin(seed)
        if (end > 7.68) end = 8.36
        const [x, z] = gardenWall(side, (start + end) / 2)
        const [a, b] = gardenWall(side, start),
          [c, d] = gardenWall(side, end)
        const width = Math.hypot(c - a, d - b) * 0.54
        const depth = 0.187 + 0.022 * cos(3 * seed) - row * 0.009
        const top = 0.096 + (row === 2 ? 0.037 : 0.012) * sin(2 * seed)
        const tint = [0xcab59c, 0xaaa18e, 0xafa08d, 0xc3ac91, 0xaaa798][
          (i + row * 3) % 5
        ]
        const block = form(
          [
            [-0.117, 0],
            [-0.103, 0.69, 0.66],
            [-0.078, 0.92, 0.9],
            [-0.024, 1, 1],
            [top * 0.48, 0.98, 0.97],
            [top * 0.88, 0.87, 0.82],
            [top, 0.61, 0.56],
            [top + 0.006, 0],
          ],
          tint,
          15,
          2,
          (p, col, angle, t) => {
            const chip =
              0.061 * sin(5 * angle + seed + t * 2) +
              0.042 * cos(angle * 3 - seed)
            const shape = (v) =>
              Math.sign(v) *
              Math.abs(v) ** (0.58 + 0.17 * sin(seed)) *
              (1 + chip)
            p.x = width * shape(p.x)
            p.z = depth * shape(p.z)
            p.y +=
              0.014 * sin(3 * angle + seed) * sin(t * PI) +
              0.063 * p.x * cos(seed)
            col.multiplyScalar(0.66 + 0.33 * t + 0.076 * sin(angle * 4 + seed))
          },
        )
        const p = block.attributes.position,
          wet = new Float32Array(p.count)
        for (let k = 0; k < p.count; k++) {
          const seam = Math.max(
            Math.abs(p.getX(k) / width),
            Math.abs(p.getY(k) / top),
          )
          wet[k] =
            0.13 +
            (row === 0 ? 0.29 : 0.03) +
            0.39 * seam ** 4 +
            0.13 * sin(seed + 12 * p.getZ(k)) -
            (0.11 * p.getY(k)) / top
        }
        block.setAttribute('damp', new T.BufferAttribute(wet, 1))
        parts.push(
          block
            .rotateY(Math.atan2(b - d, c - a) + 0.09 * sin(seed))
            .rotateX(0.063 * cos(seed))
            .translate(x, ground(x, z) + 0.062 + row * 0.177, z),
        )
        start = end
      }
    }
  }
}
// Root the tree beyond the rear slope. The old trunk started *inside* the
// dome, two metres above the ground. The foliage uses world coordinates.
export const hillRoot = [-3.86, -4.34]
function tree(group, plants, rand, obstacles) {
  const [u, v] = hillRoot,
    dx = u + 1.42,
    dz = v + 1.28
  const foot = ground(u, v)
  const [wx, wz] = gardenPoint(u, v)
  obstacles.add(wx, wz, 0.32, true)
  const parts = []
  parts.push(
    arc(
      [
        [-1.42, foot - 0.18, -1.28],
        [-1.42, foot + 0.35, -1.28],
        [-1.49, 2, -1.31],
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
        x + dx + 0.76 * cos(k * 2.4),
        z + dz + 0.68 * sin(k * 2.4),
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
    const { uv, color, position } = g.attributes,
      n = i ? 7 : 10
    for (let k = 0; k < uv.count; k++) {
      const v = Math.floor(k / n) / (uv.count / n - 1)
      uv.setXY(k, (k % n) / (n - 1), v * (i ? 1.54 : 3.26))
      color.setXYZ(
        k,
        Math.max(0, 1.2 + foot - position.getY(k)),
        i ? 0.94 : 1,
        1,
      )
    }
  }
  addWood(group, combine(parts).translate(dx, 0, dz), 'hill-tree')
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
    plants = flora(scene, b, maps.plants, true),
    parts = []
  mantle(group, plants, rand)
  steps(parts)
  const wall = []
  borders(wall, obstacles, shade, rand)
  const border = new T.Mesh(projectStone(combine(wall), 1.26), dampStone())
  border.castShadow = border.receiveShadow = true
  group.add(border)
  tree(group, plants, rand, obstacles)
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
  for (const x of [-1.43, -1.26]) shade(...gardenPoint(x, 1.12), 0.34)
  obstacles.add(...gardenPoint(-1.34, 1.12), 0.118)
  const detail = new T.Mesh(projectStone(combine(parts)), masonry())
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
        [0.063, 0.092, 0.092, 0, 0xffdfcc],
        [0.043, 0.056],
        [0.012, 0, 0, 0, 0x972745],
      ],
      col,
      25,
      0,
      (p, clr, a, t) => {
        const k =
          (cos(a * 5 + angle) + 0.21 * sin(11 * a - angle)) * sin(t * PI)
        p.x *= 1 + k * 0.17
        p.z *= 1 + k * 0.17
        p.y += 0.016 * k + 0.009 * sin(2 * a + angle) * t
        clr.multiplyScalar(0.91 + 0.14 * cos(a * 5 + angle))
      },
    )
    const core = form(
      [
        [0, 0],
        [0.04, 0.013],
        [0.062, 0.008],
        [0.072, 0],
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
      lean = rand() * 0.26 - 0.13 + (i < 4 ? side * 0.132 : 0)
    parts.push(
      arc(
        [
          [x, y, z],
          [x + lean * 0.28, y + h * 0.54, z],
          [x + lean, y + h, z],
        ],
        0.011,
        0x607933,
        9,
        6,
        0.27,
      ),
    )
    for (let k = 0; k < 5; k++) {
      let t = 0.49 + k * 0.116,
        a = k * 2.39 + i
      const base = x + lean * t * t
      parts.push(
        arc(
          [
            [base, y + h * t - 0.027, z],
            [base + 0.052 * sin(a), y + h * t, z + 0.055 * cos(a)],
          ],
          0.0055,
          0x64882d,
          3,
          4,
          0.63,
        ),
      )
      blossom(
        base + 0.052 * sin(a),
        y + h * t,
        z + 0.055 * cos(a),
        1.14 - t * 0.61,
        palette[i % 5],
        a,
      )
    }
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4 + i
      parts.push(
        blade(
          0.25 + 0.043 * sin(i * 3 + j),
          0.072 + 0.018 * cos(a),
          0.11 + 0.105 * cos(i + j),
          a,
          0x456720,
          j % 2 ? 0x95ac41 : 0x799533,
          true,
        )
          .rotateZ(0.46 * sin(2 * i + j))
          .translate(x + lean * ((j * 0.15) / h) ** 2, y + j * 0.15, z),
      )
    }
  }
  // The front arch is now planted by cottagePlants. Keep the yard seed.
  for (let i = 0; i < 28; i++) rand()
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
