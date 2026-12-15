import { portrait, portraits } from './portrait.js'
import * as T from 'three'
import { sculpt } from './models.js'

// A single mipmapped atlas supplies linen grain, woven hems and hair striations.
// Default shape UVs occupy the first tile. Only cloth and hair select another.
function surfaceAtlas() {
  const size = 256,
    pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = 4 * (y * size + x),
        u = x % 64
      const noise = ((x * 37 + y * 23 + x * y * 9) % 17) / 17
      let value = 248 + 6 * noise
      if (x >= 64 && x < 128) {
        value =
          217 +
          12 * noise +
          12 * Math.sin(x * 2.7 + y * 0.48) * Math.cos(y * 1.6)
        const hem = Math.abs(y - 14 - Math.cos((u * Math.PI) / 8) * 4) < 1.9
        if (hem || y === 5 || y === 23) value = 255
      } else if (x >= 128 && x < 192) {
        value =
          222 + 16 * Math.sin(y * 0.59 + 1.3 * Math.sin(x * 0.13)) + 12 * noise
      }
      pixels[i] = pixels[i + 1] = pixels[i + 2] = value
      pixels[i + 3] = 255
    }
  const map = new T.DataTexture(pixels, size, size)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return new T.MeshLambertMaterial({ vertexColors: true, map })
}
export const hobbitSurface = surfaceAtlas()
function tile(geometry, index) {
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++)
    uv.setX(i, (index + 0.018 + uv.getX(i) * 0.964) / 4)
  return geometry
}
const plainUV = (geo) => tile(geo, 0)
function joint(root, x = 0, y = 0, z = 0, base) {
  return sculpt(root, x, y, z, base, plainUV)
}

// Profiles follow the reference sheet in order; IDs belong to the existing save.
const profiles = {
  ada: {
    hair: 0xc2b59b,
    coat: 0x555432,
    vest: 0x7d342a,
    iris: 0x685440,
    width: 1.04,
    stature: 0.96,
    curls: 1.12,
  },
  olh: {
    hair: 0x38271e,
    coat: 0x48543a,
    vest: 0x74502f,
    iris: 0x66848a,
    width: 0.94,
    stature: 1.02,
    curls: 0.95,
  },
  ruta: {
    hair: 0x92623a,
    coat: 0x746044,
    vest: 0x685133,
    iris: 0x715235,
    width: 1.13,
    stature: 0.97,
    curls: 1.08,
  },
  tihon: {
    hair: 0xb28550,
    coat: 0x4f5637,
    vest: 0xa07b38,
    iris: 0x718278,
    width: 1,
    stature: 1.04,
    curls: 1.1,
  },
  plyusha: {
    hair: 0x70472e,
    coat: 0x4b6070,
    vest: 0x624633,
    iris: 0x716044,
    width: 0.97,
    stature: 0.96,
    curls: 1.03,
  },
  hero: {
    hair: 0x593a29,
    coat: 0x4a5531,
    vest: 0x67452e,
    iris: 0x658893,
    width: 0.94,
    stature: 1.02,
    curls: 1,
  },
}
const tau = 2 * Math.PI,
  linen = 0xe0cba6,
  hide = 0x765034,
  gold = 0xc39c54
const skin = 0xe7b18b,
  palm = 0xdfa984
const sides = [-1, 1]
const small = new T.SphereGeometry(1, 8, 5)
function tint(color, factor) {
  return new T.Color(color).multiplyScalar(factor)
}
function stroke(part, color, points, radius, segments = 8) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  const shape = new T.TubeGeometry(curve, segments, radius, 4, false)
  part(color, 0, 0, 0, 1, 1, 1, 0, 0, shape)
}
// Cross sections produce continuous cheeks, muzzle, tip of the nose and chin.
function faceDepth(x, y, elder) {
  const bell = (cx, cy, w, h) =>
    Math.exp(-(((x - cx) / w) ** 2 + ((y - cy) / h) ** 2))
  return (
    0.014 * bell(0, 0.008, 0.048, 0.085) +
    (0.025 + 0.005 * elder) * bell(0, -0.031, 0.061, 0.052) +
    0.025 * bell(0, -0.106, 0.094, 0.048) +
    0.026 * bell(0, -0.185, 0.104, 0.04) +
    0.028 * bell(Math.abs(x), -0.056, 0.15, 0.07) -
    0.015 * bell(Math.abs(x) - 0.098, 0.041, 0.064, 0.043)
  )
}
const headRadiusY = 0.286
function jaw(y) {
  return 0.258 * (1 + 0.18 * Math.min(0, y / headRadiusY))
}
function front(x, y, elder) {
  return (
    0.231 *
      Math.sqrt(Math.max(0, 1 - (x / jaw(y)) ** 2 - (y / headRadiusY) ** 2)) +
    faceDepth(x, y, elder)
  )
}
function face(head, eyes, p, id) {
  const elder = id === 'ada',
    woman = id === 'hero'
  const geo = new T.SphereGeometry(1, 40, 28),
    pos = geo.attributes.position,
    colors = []
  const base = new T.Color(skin),
    rose = new T.Color(0xd38c72)
  for (let i = 0; i < pos.count; i++) {
    const ny = pos.getY(i),
      nz = pos.getZ(i),
      y = ny * headRadiusY,
      x = pos.getX(i) * jaw(y)
    const mask = T.MathUtils.smoothstep(nz, 0, 0.55)
    pos.setXYZ(i, x, y, 0.231 * nz + mask * faceDepth(x, y, elder))
    const blush =
      mask *
      Math.exp(
        -(((Math.abs(x) - 0.148) / 0.052) ** 2 + ((y + 0.05) / 0.048) ** 2),
      )
    colors.push(
      ...base
        .clone()
        .lerp(rose, 0.59 * blush)
        .toArray(),
    )
  }
  geo.computeVertexNormals()
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  head.geometry(tile(geo, 0))
  for (const s of sides) {
    head(skin, s * 0.25, 0.005, -0.006, 0.082, 0.046, 0.048, 0, s * 0.49)
    head(0xd19478, s * 0.268, 0.008, 0.027, 0.049, 0.022, 0.012, 0, s * 0.43)
    // Eyes share one blinking bone at the height of the pupils.
    eyes(0xf1dfc8, s * 0.099, 0, 0.218, 0.055, 0.033, 0.026, 0, s * 0.075)
    eyes(0x44332a, s * 0.098, 0.001, 0.241, 0.024, 0.027, 0.007)
    eyes(p.iris, s * 0.098, 0.001, 0.246, 0.021, 0.024, 0.006)
    eyes(0x2d241e, s * 0.098, 0.001, 0.251, 0.01, 0.016, 0.004)
    eyes(0xfff2d5, s * 0.098 - 0.006, 0.011, 0.255, 0.0055)
    const ey = 0.039
    stroke(
      eyes,
      0x684636,
      [
        [s * 0.045, -0.002, 0.224],
        [s * 0.075, 0.023, 0.24],
        [s * 0.103, 0.031, 0.24],
        [s * 0.132, 0.022, 0.22],
        [s * 0.15, 0, 0.207],
      ],
      0.004,
    )
    stroke(
      head,
      tint(p.hair, 0.84),
      [
        [s * 0.047, ey + 0.048, 0.231],
        [s * 0.082, ey + 0.061, 0.218],
        [s * 0.116, ey + 0.062, 0.204],
        [s * 0.15, ey + 0.048, 0.177],
      ],
      elder ? 0.012 : 0.009,
    )
    head(
      0xa36751,
      s * 0.028,
      -0.053,
      front(0.028, -0.053, elder) - 0.0035,
      0.009,
      0.004,
      0.004,
    )
    // A lower lid follows the iris into the cheek.
    stroke(
      head,
      0xd39878,
      [
        [s * 0.049, 0.033, 0.226],
        [s * 0.077, 0.014, 0.235],
        [s * 0.105, 0.009, 0.232],
        [s * 0.137, 0.024, 0.218],
      ],
      0.0048,
    )
    if (elder)
      for (let k = 0; k < 2; k++)
        stroke(
          head,
          0xc58e72,
          [
            [s * 0.151, 0.023 - k * 0.013, 0.195],
            [s * 0.176, 0.031 - k * 0.018, 0.177],
            [s * 0.19, 0.036 - k * 0.021, 0.161],
          ],
          0.0026,
        )
    if (woman || id === 'ruta')
      for (let k = 0; k < 11; k++) {
        const x = s * (0.072 + 0.098 * ((k * 0.618) % 1)),
          y = -0.032 + 0.021 * Math.sin(k * 7.9 + s)
        head(0xb98265, x, y, front(x, y, elder) + 0.001, 0.0028, 0.0023, 0.0017)
      }
  }
  const smile = id === 'plyusha' ? 0.025 : 0.011
  const lips = (shift) =>
    [-1, -0.66, -0.3, 0, 0.3, 0.66, 1].map((t) => {
      const y = -0.119 + smile * t * t + shift * (1 - t * t)
      return [0.082 * t, y, front(0.082 * t, y, elder) + 0.004]
    })
  stroke(head, 0xc98871, lips(-0.007), 0.008)
  stroke(head, 0x875648, lips(0), 0.0042)
}
// Each lock tapers to a point and carries a highlight along its curved surface.
function lock(head, p, points, radius, index) {
  const curve = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)))
  const steps = 10,
    sides = 6,
    geo = new T.TubeGeometry(curve, steps, radius, sides, false)
  const pos = geo.attributes.position,
    colors = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      center = curve.getPointAt(t)
    const width = 0.08 + 0.92 * Math.sin(Math.PI * (0.25 + 0.75 * t)) ** 0.56
    for (let j = 0; j <= sides; j++) {
      const n = i * (sides + 1) + j
      const v = new T.Vector3()
        .fromBufferAttribute(pos, n)
        .sub(center)
        .multiplyScalar(width)
        .add(center)
      pos.setXYZ(n, v.x, v.y, v.z)
      colors.push(
        ...tint(
          p.hair,
          0.71 +
            0.23 * Math.cos((j * tau) / sides) +
            0.27 * (1 + Math.sin(index * 4.2)) +
            0.09 * Math.sin(t * Math.PI),
        ).toArray(),
      )
    }
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  head.geometry(tile(geo, 2))
}
function hair(head, p, id) {
  const long = id === 'hero'
  head(p.hair, 0, 0.118, -0.035, 0.267, 0.233, 0.239)
  for (let i = 0; i < 28; i++) {
    const angle = (i * tau) / 28,
      back = (1 - Math.cos(angle)) / 2
    const sideFall = T.MathUtils.smoothstep(back, 0.11, 0.44)
    const end = long ? 0.17 - 0.73 * sideFall : 0.14 - 0.245 * back
    const points = []
    for (let j = 0; j <= 8; j++) {
      const t = j / 8
      const curl = t * (long ? 8 : 12) + i * 0.63
      const a =
        angle +
        (long ? (Math.sin(angle - 0.24) > 0.0 ? 0.62 : -0.5) : 0.72) * (1 - t) +
        (0.12 + 0.05 * Math.sin(i)) * Math.sin(curl) * t
      const rad =
        0.041 +
        0.233 * Math.sin((Math.min(1, t * (long ? 1.7 : 1.42)) * Math.PI) / 2) +
        0.025 * Math.cos(curl) * t
      const y =
        0.332 +
        (end - 0.332) * t +
        (0.02 * Math.sin(i * 2.4) + 0.019 * Math.sin(curl)) * t
      const scalp =
        0.267 * Math.sqrt(Math.max(0, 1 - ((y - 0.118) / 0.233) ** 2))
      const radius = long ? Math.max(rad, scalp) : rad
      points.push([
        radius * Math.sin(a),
        y,
        radius * 0.92 * Math.cos(a) - 0.022,
      ])
    }
    lock(head, p, points, (long ? 0.047 : 0.054) * p.curls, i)
  }
  if (long) {
    // Twisted side sections meet at the back above the loose waves.
    for (const side of sides)
      for (let strand = 0; strand < 2; strand++) {
        const path = []
        for (let j = 0; j <= 10; j++) {
          const t = j / 10,
            a = side * (1.28 + 1.85 * t),
            twist = t * 13 + strand * Math.PI
          const r = 0.293 + 0.012 * Math.sin(twist)
          path.push([
            r * Math.sin(a),
            0.12 - 0.23 * t + 0.019 * Math.cos(twist),
            r * 0.95 * Math.cos(a) - 0.026,
          ])
        }
        lock(head, p, path, 0.033, 5 + strand)
      }
  }
  // Short ringlets overlap the ends of the crown around the ears and nape.
  if (!long)
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16,
        wave = 0.5 - 0.5 * Math.cos(a)
      const points = []
      for (let j = 0; j <= 7; j++) {
        const t = j / 7,
          loop = 1.5 * Math.PI * t,
          theta = a + 0.14 * Math.sin(loop)
        const r = 0.259 + 0.034 * Math.sin(Math.PI * t)
        points.push([
          r * Math.sin(theta),
          0.162 - 0.19 * wave + 0.046 * Math.cos(loop),
          0.94 * r * Math.cos(theta) - 0.02,
        ])
      }
      lock(head, p, points, 0.029 * p.curls, i + 33)
    }
}
// Build fitted cloth from horizontal elliptical sections, opening the front of coats.
function garment(part, color, rows, opening = 0, fold = 0.025) {
  const vertices = [],
    indices = [],
    uv = [],
    colors = [],
    steps = 28
  for (const [i, [y, w, d]] of rows.entries())
    for (let j = 0; j <= steps; j++) {
      const a = opening + ((tau - 2 * opening) * j) / steps
      const pleat = 1 + fold * Math.cos(12 * a + 0.22 * i)
      vertices.push(w * Math.sin(a) * pleat, y, d * Math.cos(a) * pleat)
      colors.push(
        ...tint(color, 0.94 + 0.06 * Math.cos(12 * a + 0.22 * i)).toArray(),
      )
      uv.push(j / steps, i / (rows.length - 1))
      if (i && j) {
        const n = i * (steps + 1) + j
        indices.push(n - steps - 2, n - steps - 1, n, n - steps - 2, n, n - 1)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  part.geometry(tile(geo, 1))
}
// One continuous foot. Sections run from the toes to the heel, in leg space.
// The sole follows the contact heights used by stepLeg.
function makeFoot() {
  // Forward position, half-width, top and bottom depths below the hip.
  const sections = [
    [0.227, 0, 0.412, 0.412],
    [0.215, 0.055, 0.394, 0.43],
    [0.19, 0.091, 0.382, 0.44],
    [0.16, 0.106, 0.373, 0.441],
    [0.12, 0.108, 0.354, 0.443],
    [0.065, 0.097, 0.326, 0.446],
    [0.015, 0.088, 0.314, 0.443],
    [-0.035, 0.08, 0.325, 0.433],
    [-0.07, 0.061, 0.349, 0.419],
    [-0.091, 0.033, 0.367, 0.403],
    [-0.098, 0, 0.385, 0.385],
  ]
  const sides = 12
  const geo = new T.SphereGeometry(1, sides, sections.length - 1)
  const pos = geo.attributes.position
  const colors = []
  const toeColor = new T.Color(skin)
  for (const [row, [z, width, top, bottom]] of sections.entries()) {
    const color = new T.Color(palm).lerp(
      toeColor,
      T.MathUtils.smoothstep(z, 0.12, 0.19),
    )
    for (let j = 0; j <= sides; j++) {
      const angle = (j * tau) / sides
      const depth = (top + bottom + (bottom - top) * Math.cos(angle)) / 2
      pos.setXYZ(row * (sides + 1) + j, width * Math.sin(angle), -depth, z)
      colors.push(...color.toArray())
    }
  }
  geo.computeVertexNormals()
  // The sphere duplicates its poles for UVs. Keep each rounded end smoothly lit.
  for (let j = 0; j <= sides; j++) {
    geo.attributes.normal.setXYZ(j, 0, 0, 1)
    geo.attributes.normal.setXYZ(pos.count - 1 - j, 0, 0, -1)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return tile(geo, 0)
}
const foot = makeFoot()

export function hobbit(root, id) {
  const p = profiles[id],
    woman = id === 'hero',
    cloak = id === 'olh' || woman,
    apron = id === 'ruta'
  const body = joint(root),
    head = joint(root, 0, 1.22, 0),
    painted = woman || portraits[id],
    eyes = painted ? new T.Bone() : joint(root, 0, 1.259, 0, small)
  if (painted) {
    eyes.position.y = 1.259
    root.add(eyes)
  }
  const legs = [],
    arms = []
  root.scale.set(p.width, p.stature, 1)
  if (painted) portrait(head, p, portraits[id])
  else {
    face(head, eyes, p, id)
    hair(head, p, id)
  }
  body(skin, 0, 0.986, 0, 0.112, 0.128, 0.116)
  garment(body, p.vest, [
    [0.436, 0.255, 0.188],
    [0.59, 0.248, 0.18],
    [0.744, 0.261, 0.2],
    [0.884, 0.269, 0.18],
    [0.94, 0.155, 0.132],
  ])
  for (let j = 0; j < 4; j++)
    body(gold, 0.024, 0.535 + j * 0.096, 0.191, 0.014, 0.014, 0.009)
  for (const s of sides) {
    const leg = joint(root, s * 0.123, 0.445, 0, small)
    const arm = joint(root, s * 0.237, 0.89, 0, small)
    leg(0x554331, 0, -0.1, 0.004, 0.119, 0.205, 0.117)
    leg(0x69543e, 0, -0.223, 0.01, 0.114, 0.044, 0.111)
    leg(skin, 0, -0.292, 0, 0.072, 0.118, 0.074)
    leg.geometry(foot)
    const sleeve = apron || woman ? linen : p.coat
    arm(sleeve, s * 0.042, -0.13, 0, 0.106, 0.183, 0.105, 0, s * 0.18)
    arm(sleeve, s * 0.07, -0.256, 0.006, 0.083, 0.061, 0.09)
    arm(skin, s * 0.076, -0.315, 0.013, 0.064, 0.084, 0.063)
    arm(palm, s * 0.083, -0.377, 0.028, 0.066, 0.071, 0.047)
    arm(skin, s * 0.039, -0.361, 0.065, 0.028, 0.044, 0.029, 0, -s * 0.35)
    for (let j = 0; j < 4; j++)
      arm(
        palm,
        s * (0.045 + j * 0.022),
        -0.402 + 0.005 * Math.abs(j - 1),
        0.04,
        0.016,
        0.05 - j * 0.003,
        0.024,
      )
    if (id === 'plyusha' && s === 1) {
      arm(0xa14126, 0.073, -0.409, 0.119, 0.074, 0.068, 0.071)
      arm(0x5c4d2e, 0.075, -0.33, 0.115, 0.008, 0.027, 0.008, 0, -0.22)
      arm(0x69763a, 0.096, -0.323, 0.115, 0.031, 0.009, 0.016, 0, 0.39)
    }
    legs.push(leg.done())
    arms.push(arm.done())
  }
  if (woman || apron) {
    garment(
      body,
      woman ? 0x656036 : 0x856641,
      [
        [woman ? 0.181 : 0.348, 0.307, 0.223],
        [0.392, 0.285, 0.208],
        [0.62, 0.231, 0.18],
      ],
      0,
      0.047,
    )
    garment(
      body,
      gold,
      [
        [woman ? 0.207 : 0.361, 0.307, 0.225],
        [woman ? 0.219 : 0.37, 0.305, 0.224],
      ],
      0,
      0.047,
    )
  }
  if (!apron)
    garment(
      body,
      p.coat,
      [
        [cloak ? 0.293 : 0.42, cloak ? 0.394 : 0.323, 0.26],
        [0.56, cloak ? 0.357 : 0.281, 0.234],
        [0.815, 0.301, 0.22],
        [0.919, 0.293, 0.204],
        [0.979, 0.133, 0.116],
      ],
      cloak ? 0.78 : 0.67,
    )
  if (cloak || id === 'plyusha') {
    garment(
      body,
      p.coat,
      [
        [0.796, 0.312, 0.228],
        [0.903, 0.308, 0.227],
        [0.991, 0.158, 0.149],
      ],
      0.32,
      0.031,
    )
    body(gold, 0.005, 0.914, 0.213, 0.025, 0.047, 0.01, -0.15, -0.68)
    stroke(
      body,
      0x765d32,
      [
        [-0.018, 0.886, 0.225],
        [0.006, 0.913, 0.226],
        [0.028, 0.938, 0.222],
      ],
      0.003,
    )
  }
  // Shirt bib, pointed lapels and raised seams break up the centre of the vest.
  body(linen, 0, 0.908, 0.119, 0.093, 0.083, 0.061)
  for (const s of sides) {
    body(linen, s * 0.058, 0.904, 0.164, 0.065, 0.028, 0.021, -0.11, s * 0.63)
    const lapel = cloak ? p.coat : apron ? p.vest : p.coat
    body(
      tint(lapel, 1.28),
      s * 0.17,
      0.818,
      0.142,
      0.05,
      0.118,
      0.028,
      -0.15,
      -s * 0.55,
    )
    stroke(
      body,
      tint(p.vest, 1.5),
      [
        [s * 0.118, 0.927, 0.132],
        [s * 0.084, 0.852, 0.188],
        [s * 0.024, 0.769, 0.2],
      ],
      0.008,
    )
  }
  if (!woman && !cloak) {
    garment(body, hide, [
      [0.54, 0.257, 0.197],
      [0.582, 0.254, 0.198],
    ])
    body.block(gold, 0.027, 0.56, 0.201, 0.029, 0.022, 0.006, 0, 0)
    body.block(hide, 0.027, 0.56, 0.209, 0.017, 0.013, 0.004, 0, 0)
  }
  if (woman) {
    for (let j = 0; j < 3; j++)
      for (const s of sides)
        stroke(
          body,
          gold,
          [
            [s * 0.046, 0.669 + j * 0.066, 0.2],
            [-s * 0.044, 0.731 + j * 0.066, 0.204],
          ],
          0.004,
        )
  }
  if (!apron) {
    stroke(
      body,
      hide,
      [
        [-0.183, 0.933, 0.095],
        [-0.12, 0.875, 0.194],
        [0.064, 0.717, 0.21],
        [0.217, 0.57, 0.13],
        [0.274, 0.493, 0.05],
      ],
      0.022,
    )
    body.block(hide, 0.259, 0.492, 0.053, 0.085, 0.097, 0.083, 0, -0.08)
    body.block(0x97653f, 0.259, 0.532, 0.13, 0.087, 0.045, 0.015, 0, -0.08)
    body(gold, 0.26, 0.501, 0.145, 0.013, 0.017, 0.007)
  }
  if (id === 'ada') {
    stroke(
      head,
      0x553b28,
      [
        [0.077, -0.097, 0.194],
        [0.132, -0.13, 0.263],
        [0.241, -0.158, 0.29],
      ],
      0.01,
    )
    head.cylinder(0x784c32, 0.245, -0.142, 0.29, 0.034, 0.046, 0.034, 0, -0.16)
  }
  if (apron) {
    body(0xc87b32, 0.206, 0.608, 0.182, 0.032, 0.106, 0.033, 0, 0.31)
    for (const s of sides)
      body(
        0x596c35,
        0.18 + s * 0.021,
        0.72,
        0.18,
        0.018,
        0.062,
        0.019,
        0,
        s * 0.43,
      )
  }

  const eyeJoint = painted ? eyes : eyes.done(),
    headJoint = head.done()
  const proportions = {
    ada: [1.04, 0.96, 1.04],
    olh: [0.95, 1.04, 1],
    ruta: [1.08, 0.96, 1.02],
    tihon: [0.97, 1.02, 0.99],
    plyusha: [1.03, 0.96, 1],
    hero: [0.97, 1.01, 1],
  }[id]
  headJoint.children[0].geometry.scale(...proportions)
  if (!painted) eyeJoint.children[0].geometry.scale(...proportions)
  return { body: body.done(), head: headJoint, eyes: eyeJoint, arms, legs }
}
// Attach after binding so the eye geometry keeps the head pivot while blinking.
export function attachEyes(rig) {
  rig.head.attach(rig.eyes)
}
export function blink(eyes, t) {
  const phase = (t + 1.6) % 4.31
  eyes.scale.y =
    phase < 0.19 ? 1 - 0.96 * Math.sin((Math.PI * phase) / 0.19) ** 2 : 1
}

// Height of the rotating foot's toe and heel above the local ground plane.
export function stepLeg(leg, angle, clearance) {
  leg.rotation.x = angle
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const toes = 0.412 * c + 0.172 * s + Math.hypot(0.03 * c, 0.055 * s)
  const heel = 0.385 * c + 0.062 * s + Math.hypot(0.061 * c, 0.16 * s)
  leg.position.y = Math.max(toes, heel) + clearance
}
