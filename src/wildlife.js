import * as T from 'three'
import { form, arc, sides, tint, combine } from './craft.js'
import { sculpt, bindFigure } from './models.js'

const { sin, cos } = Math
const smooth = T.MathUtils.smoothstep
const ivory = 0xffeed3,
  ink = 0x201c1a
// One directional grain shared by fur and feather coats. UVs follow the
// anatomical cross sections, with smooth untextured areas for eyes and claws.
function fibers() {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#dedede'
  ctx.fillRect(0, 0, 512, 512)
  let state = 218
  const rand = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 19500; i++) {
    const x = rand() * 512,
      y = rand() * 545 - 26
    const w = i < 1200 ? 4 : 0.45 + rand() * 1.43,
      h = rand() * 18 + 6
    const drift = h * (0.24 * sin(x * 0.047 + y * 0.021) + 0.4 * rand() - 0.2)
    ctx.fillStyle =
      rand() < 0.44
        ? 'rgba(26,18,14,' + (0.075 + rand() * 0.32) + ')'
        : 'rgba(255,255,255,.79)'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + w + drift * 0.36, y + 0.52 * h, x + drift, y + h)
    ctx.lineTo(x - w, y + 0.36 * h)
    ctx.fill()
  }
  ctx.fillStyle = '#dedede'
  ctx.fillRect(0, 0, 12, 12)
  const map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  return map
}
const coat = new T.MeshLambertMaterial({
  vertexColors: true,
  map: fibers(),
  color: new T.Color().setScalar(1.58),
})
const mm = 0.001
// Dimensions and offsets in millimetres, relative to the joint.
function part(root, y = 0, z = 0, x = 0) {
  const add = sculpt(root, x * mm, y * mm, z * mm)
  const put = (geo, plain = false) => {
    if (plain) {
      const uv = geo.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.012, 0.988)
    }
    add.geometry(geo.scale(mm, mm, mm))
  }
  const loft = (rows, color, n = 16, shade, repeat = 1) => {
    const geo = form(rows, color, n, 0, shade)
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        ((i % (n + 1)) / n) * repeat,
        Math.floor(i / (n + 1)) / (rows.length - 1),
      )
    return geo
  }
  const stroke = (points, r, col, end = 0.14) =>
    put(arc(points, r, col, 4, 4, end), true)
  function oval(color, x, y, z, w, h, d, angle = 0, n = 9) {
    const g = tint(new T.SphereGeometry(1, n, 6), color)
    put(g.scale(w, h, d).rotateY(angle).translate(x, y, z), true)
  }
  function eye(side, x, y, z, yaw, r) {
    const a = side * yaw
    function layer(col, depth, u, v, w, h, d) {
      oval(
        col,
        side * x + sin(a) * depth + cos(a) * u,
        y + v,
        z + cos(a) * depth - sin(a) * u,
        w,
        h,
        d,
        a,
        12,
      )
    }
    layer(0xd8bc8d, -0.14 * r, 0, 0, r * 1.23, r * 1.13, r * 0.42)
    layer(0x39211b, 0, 0, 0, r * 1.1, r, r * 0.49)
    layer(0x100f10, 0.16 * r, 0, 0.03 * r, r * 0.91, r * 0.89, r * 0.48)
    layer(0xfff9df, 0.61 * r, -0.23 * r, 0.34 * r, r * 0.18, r * 0.16, r * 0.09)
  }
  return { put, loft, stroke, oval, eye, done: add.done }
}
function bind(root) {
  bindFigure(root, coat)
  const mesh = root.children.at(-1)
  mesh.receiveShadow = true
  mesh.geometry.computeBoundingSphere()
  mesh.boundingSphere.copy(mesh.geometry.boundingSphere)
  mesh.boundingSphere.radius += 0.2
  return mesh
}
export function songbird(root, blue) {
  const back = blue ? 0x607a72 : 0x79604a,
    wing = blue ? 0x41678b : 0x705038
  const breast = blue ? 0xefcc53 : 0xe0813d
  const body = part(root),
    head = part(root, 174, 48)
  for (const s of sides) {
    const x = s * 24
    body.stroke(
      [
        [x, 79, -1],
        [x, 43, -11],
        [x, 9, 7],
        [x, 4, 14],
      ],
      3.5,
      0x68442d,
      0.7,
    )
    for (let j = -1; j <= 1; j++)
      body.stroke(
        [
          [x, 5, 11],
          [x + j * 7, 4, 21],
          [x + j * 11, 2, 34 - 5 * Math.abs(j)],
          [x + j * 12, -3, 36 - 5 * Math.abs(j)],
        ],
        1.9,
        0x644331,
      )
    body.stroke(
      [
        [x, 7, 9],
        [x, 4, -8],
        [x, -2, -17],
      ],
      2,
      0x51382b,
    )
  }
  // Split tail fan, layered flight feathers and two lighter wing bars.
  for (let i = -2; i <= 2; i++) {
    const feather = body.loft(
      [
        [0, 1, 1],
        [18, 10, 3],
        [145, 10, 2],
        [156, 5, 1],
        [158, 0],
      ],
      i % 2 ? wing : back,
      7,
    )
    body.put(
      feather
        .rotateX(-1.37)
        .rotateY(i * 0.072)
        .translate(i * 3, 113 - Math.abs(i) * 2, -82),
    )
  }
  for (const s of sides) {
    const cover = body.loft(
      [
        [-105, 0],
        [-86, 10, 13, -15],
        [-52, 21, 30, -5],
        [0, 30, 44],
        [31, 22, 32],
        [50, 0],
      ],
      wing,
      12,
      (p, col, a) => {
        if (s * sin(a) > 0.2) col.multiplyScalar(1.25)
      },
    )
    body.put(cover.rotateX(1.24).translate(52 * s, 132, -34))
    for (let i = 0; i < 6; i++) {
      const len = 153 - i * 11
      const blade = body.loft(
        [
          [0, 0],
          [16, 6, 9],
          [len - 12, 3, 7],
          [len, 0],
        ],
        wing,
        8,
        (p, col, a, t) => {
          if (cos(a) < -0.66) col.set(blue ? 0x89b3ce : 0xc39965)
          if (t > 0.55) col.multiplyScalar(0.74)
        },
      )
      body.put(
        blade
          .rotateX(-1.38 - i * 0.078)
          .rotateZ(-s * 0.04)
          .rotateY(s * 0.19)
          .translate(
            s * (86 - 1.18 * Math.abs(i - 2.5) ** 2),
            104 + i * 10,
            -22,
          ),
      )
    }
    for (let j = 0; j < 2; j++)
      body.stroke(
        [
          [s * 83, 160 - j * 9, -45 - j * 14],
          [s * 89, 137 - j * 6, -42 - j * 13],
          [s * 82, 115, -43 - j * 12],
        ],
        blue ? 3.7 : 2.1,
        blue ? ivory : 0xc49560,
        0.48,
      )
  }
  // Continuous breast, nape and crown. Blend weights span the neckline.
  const skin = body.loft(
    [
      [46, 0, 0, -13],
      [50, 29, 52, -21],
      [64, 53, 92, -29],
      [87, 68, 113, -22],
      [113, 77, 122, -16],
      [138, 77, 115, -1],
      [158, 70, 94, 20],
      [176, 60, 74, 40],
      [191, 55, 62, 54],
      [209, 54, 60, 57],
      [228, 49, 53, 58],
      [240, 38, 43, 56],
      [249, 24, 26, 54],
      [253, 0, 0, 53],
    ],
    back,
    24,
    (p, col, a, t, j) => {
      const front = cos(a)
      if (j < 7)
        col.lerp(new T.Color(blue ? breast : ivory), smooth(front, -0.43, 0.28))
      if (!blue) {
        const bib =
          smooth(front, 0.17, 0.5) *
          smooth(p.y, 85, 134) *
          (1 - smooth(p.y, 210, 239))
        col.lerp(new T.Color(breast), bib)
        if (j === 8 || j === 9)
          col.lerp(new T.Color(0x513728), smooth(front, 0.55, 0.93) * 0.4)
      } else {
        if (j === 7) col.set(front < 0.3 ? 0x37484b : 0xede0b0)
        if (j >= 8) col.set(0xfaf2db)
        if (j === 9 || j === 10)
          col.lerp(new T.Color(0x122431), j === 9 ? 0.96 : 0.32)
        if (j >= 11) col.set(0x37678c)
        if (j < 8 && front > 0.985) col.set(0x263943)
      }
      col.multiplyScalar(0.74 + 0.26 * smooth(p.y, 45, 165))
    },
  )
  body.put(skin)
  for (const s of sides) head.eye(s, 42, 38, 44, 0.92, 9.2)
  // Two tapered mandibles meet at the point.
  for (const lower of [false, true]) {
    const bill = head.loft(
      [
        [0, 10, 6],
        [12, 8, 5],
        [29, 3, 2],
        [38, 0],
      ],
      lower ? 0x574032 : ink,
      8,
    )
    head.put(
      bill.rotateX(lower ? 1.49 : 1.67).translate(0, lower ? 27 : 34, 62),
      true,
    )
  }
  const bodyVertexCount =
    body.done().children[0].geometry.attributes.position.count
  const neck = head.done(),
    mesh = bind(root)
  const { position, skinWeight, skinIndex } = mesh.geometry.attributes
  // The continuous skin was appended to the body joint last.
  for (
    let i = bodyVertexCount - skin.attributes.position.count;
    i < bodyVertexCount;
    i++
  ) {
    const w = smooth(position.getY(i), 0.135, 0.199)
    skinWeight.setXY(i, 1 - w, w)
    skinIndex.setY(i, 1)
  }
  return (t) => {
    const dip = Math.max(0, cos(t * 1.67)) ** 14
    neck.rotation.y = 0.35 * Math.tanh(2.6 * sin(t * 1.85)) + 0.07 * sin(8 * t)
    neck.rotation.x = 0.56 * dip - 0.08 + 0.047 * sin(t * 3)
    neck.rotation.z = 0.09 * sin(t * 2.7)
    neck.position.y = 0.174 - 0.022 * dip + 0.002 * sin(t * 4.3)
  }
}
// Tiny tapered tufts share the body mesh, normals and pigment. Keep the
// roots just inside the coat and comb tips down along the surface.
function fringe(geo, count, length) {
  const { position, normal, color, uv } = geo.attributes,
    idx = geo.index
  const xyz = [],
    rgb = [],
    tex = [],
    norm = [],
    tri = []
  const point = new T.Vector3(),
    n = new T.Vector3(),
    side = new T.Vector3()
  const down = new T.Vector3(0, -1, -0.28)
  let seed = 381
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < count; i++) {
    const j = 3 * Math.floor((rand() * idx.count) / 3),
      a = idx.getX(j),
      b = idx.getX(j + 1),
      c = idx.getX(j + 2)
    const u = rand(),
      v = rand() * (1 - u)
    const sample = (attr) =>
      new T.Vector3()
        .fromBufferAttribute(attr, a)
        .multiplyScalar(u)
        .addScaledVector(new T.Vector3().fromBufferAttribute(attr, b), v)
        .addScaledVector(
          new T.Vector3().fromBufferAttribute(attr, c),
          1 - u - v,
        )
    point.copy(sample(position))
    n.copy(sample(normal)).normalize()
    if (Math.abs(n.y) > 0.82 || point.z > 123) continue
    side.crossVectors(n, down).normalize()
    const shade = sample(color).multiplyScalar(0.82 + rand() * 0.4)
    const k = xyz.length / 3,
      h = length * (0.55 + rand() * 0.55)
    for (const d of [-1, 1, 0]) {
      const p = point
        .clone()
        .addScaledVector(n, d ? -1.5 : h * 0.39)
        .addScaledVector(side, d ? d * 2.7 : rand() * 4 - 2)
      if (!d) p.addScaledVector(down, h)
      xyz.push(...p.toArray())
      norm.push(...n.toArray())
      rgb.push(...shade.toArray())
      tex.push(uv.getX(a), uv.getY(a))
    }
    tri.push(k, k + 2, k + 1)
  }
  const tufts = new T.BufferGeometry()
  for (const [name, data, size] of [
    ['position', xyz, 3],
    ['normal', norm, 3],
    ['color', rgb, 3],
    ['uv', tex, 2],
  ])
    tufts.setAttribute(name, new T.Float32BufferAttribute(data, size))
  tufts.setIndex(tri)
  return combine(geo, tufts)
}
export function rabbit(root) {
  const coatColor = 0x9d8165
  const trunk = part(root),
    head = part(root, 292, 85)
  const fleck = new T.Color(0x5e493a)
  const warm = new T.Color(0xd0ab7c)
  const white = new T.Color(0xffefd5)
  function agouti(p, col, a, t) {
    const k = sin(a * 19 + t * 7) * 0.09 + 0.1 * cos(t * 26 - a * 7)
    col.lerp(fleck, 0.22 + k)
    col.lerp(warm, 0.12 - k)
  }
  trunk.put(
    fringe(
      trunk.loft(
        [
          [0, 0, 0, -66],
          [5, 106, 144, -69],
          [33, 151, 188, -73],
          [114, 164, 203, -65],
          [166, 157, 191, -52],
          [208, 142, 173, -45],
          [245, 119, 150, -30],
          [277, 98, 113, -9],
          [309, 74, 79, 18],
          [328, 0, 0, 29],
        ],
        coatColor,
        24,
        (p, col, a, t) => {
          agouti(p, col, a, t)
          col.lerp(white, smooth(cos(a), 0.58, 0.99) * 0.98)
          col.multiplyScalar(0.57 + 0.43 * smooth(p.y, 28, 170))
        },
        2,
      ),
      740,
      17,
    ),
  )
  trunk.put(
    trunk.loft(
      [
        [61, 0, 0, -236],
        [84, 42, 45, -249, 0xcfbfa8],
        [128, 48, 53, -263],
        [163, 35, 34, -260, 0xc5ac91],
        [184, 0, 0, -258, 0x92745f],
      ],
      ivory,
      12,
    ),
  )
  const ears = []
  for (const s of sides) {
    const haunch = trunk.loft(
      [
        [0, 0, 0, -63],
        [8, 58, 98, -65],
        [77, 78, 129, -84],
        [146, 65, 112, -86],
        [196, 40, 67, -71],
        [211, 0, 0, -78],
      ],
      coatColor,
      14,
      agouti,
    )
    trunk.put(haunch.translate(s * 99, 0, 0))
    const fore = trunk.loft(
      [
        [0, 0, 0, 146],
        [4, 32, 56, 142, ivory],
        [21, 33, 58, 143, 0xdec7a4],
        [35, 28, 36, 130, 0xcaab83],
        [71, 29, 30, 108, 0xe2cba8],
        [121, 35, 34, 98, 0xeed7b5],
        [173, 41, 46, 62, 0xc0a780],
        [184, 0, 0, 44],
      ],
      coatColor,
      13,
    )
    trunk.put(fore.translate(s * 52, 0, 0))
    trunk.put(
      trunk
        .loft(
          [
            [0, 0, 0, 21],
            [4, 42, 81, 27, 0xd1b490],
            [23, 40, 77, 31],
            [39, 34, 58, 14],
            [57, 27, 48, -18],
            [74, 0, 0, -36],
          ],
          0xac9171,
          14,
        )
        .translate(s * 116, 0, 0),
    )
    for (const offset of [-9, 9])
      trunk.stroke(
        [
          [s * 52 + offset, 3, 198],
          [s * 52 + offset, 15, 199],
          [s * 52 + offset, 23, 194],
        ],
        1.2,
        0x8b6a4e,
      )
  }
  // Narrow forehead, broad cheeks, projecting muzzle and pale underside.
  const face = head.loft(
    [
      [-79, 0, 0, 75],
      [-71, 41, 54, 71],
      [-56, 76, 80, 61],
      [-39, 90, 104, 51],
      [-20, 97, 119, 43],
      [0, 102, 115, 31],
      [24, 99, 104, 19],
      [50, 88, 92, 11],
      [74, 71, 73, 4],
      [91, 42, 48, -4],
      [99, 0, 0, -7],
    ],
    coatColor,
    28,
    (p, col, a, t) => {
      agouti(p, col, a, t)
      const jaw = (1 - smooth(p.y, -49, 14)) * smooth(cos(a), -0.45, 0.85)
      col.lerp(white, jaw)
      col.lerp(warm, 0.38 * smooth(p.z, 84, 135))
      if (p.y > 30) col.lerp(fleck, 0.27)
    },
    1.5,
  )
  head.put(fringe(face, 540, 11))
  for (const s of sides) {
    head.eye(s, 81, 24, 76, 0.99, 14.4)
    head.stroke(
      [
        [s * 65, 44, 72],
        [s * 75, 44, 61],
        [s * 82, 39, 42],
        [s * 90, 30, 31],
      ],
      2.5,
      0xd1b795,
    )
    head.stroke(
      [
        [0, -37, 156],
        [s * 10, -46, 150],
        [s * 21, -49, 144],
      ],
      1.5,
      0x684d40,
    )
    for (let j = -2; j <= 2; j++)
      head.stroke(
        [
          [s * 28, -31 + j * 4, 147],
          [s * 78, -25 + j * 9, 173],
          [s * (142 + 11 * cos(j)), -35 + j * 20, 182 + j * 8],
        ],
        0.65,
        0xffefd8,
        0.08,
      )
    const ear = part(root, 353, 72, s * 39)
    const pinna = ear.loft(
      [
        [0, 11, 11],
        [38, 27, 17],
        [83, 36, 19],
        [139, 36, 16],
        [187, 26, 11],
        [212, 15, 7],
        [227, 0],
      ],
      coatColor,
      16,
      (p, col, a, t) => {
        const inside =
          smooth(cos(a), 0.42, 0.81) *
          smooth(t, 0, 0.24) *
          (1 - smooth(t, 0.69, 0.97))
        p.z -= inside * 15
        col.lerp(new T.Color(0xcf8e7d), inside)
        if (cos(a) > 0.26 && cos(a) < 0.77) col.lerp(white, 0.65)
        if (t > 0.75) col.lerp(fleck, 0.68)
      },
    )
    ear.put(pinna)
    ears.push(ear.done())
  }
  head.put(
    head.loft(
      [
        [-37, 0, 0, 161],
        [-27, 14, 7, 160],
        [-19, 16, 6, 161],
        [-16, 0, 0, 160],
      ],
      0x87554c,
      10,
    ),
  )
  trunk.done()
  const skull = head.done()
  bind(root)
  const v = new T.Vector3()
  return (t, alert) => {
    const bend = 0.42 * (1 - alert) * (1 + sin(t * 2.15))
    skull.position.y = 0.292 - 0.105 * bend + 0.003 * sin(t * 4.2)
    skull.position.z = 0.085 + 0.043 * bend
    skull.rotation.set(
      bend - 0.04,
      0.25 * sin(t * 1.14) + 0.13,
      0.034 * cos(t * 1.9),
      'YXZ',
    )
    ears.forEach((ear, i) => {
      const s = sides[i]
      ear.position
        .copy(v.set(s * 0.039, 0.061, -0.013).applyQuaternion(skull.quaternion))
        .add(skull.position)
      ear.rotation.set(
        -0.48 +
          0.38 * alert +
          0.13 * sin(t * 2 + i) +
          0.24 * Math.max(0, cos(t * 3 + i)) ** 16,
        s * 0.24,
        -s * (0.24 + 0.07 * sin(t * 2 + i)),
      )
      ear.quaternion.premultiply(skull.quaternion)
    })
  }
}
