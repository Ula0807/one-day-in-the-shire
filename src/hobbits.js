import { form } from './craft.js'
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
        const warp = Math.sin(2.8 * x + 0.32 * Math.sin(y * 0.34))
        const twill = Math.cos(1.47 * y - 0.95 * x)
        value =
          209 +
          21 * noise +
          15 * warp +
          8 * twill +
          9 * Math.sin(x * 0.71 + 0.02 * y)
        if (y < 29) {
          const braid = Math.abs(y - 15 - 6 * Math.cos((u * Math.PI) / 6))
          if (braid < 2 || y === 5 || y === 24) value = 255
          else value -= 19
        }
      } else if (x >= 192) {
        // Worn hide with two rows of saddle stitching.
        value = 201 + noise * 31 + 12 * Math.sin(y * 0.32 + x * 0.91)
        if (u < 5 || u > 58) value -= 42
        if ((Math.abs(u - 9) < 2 || Math.abs(u - 54) < 2) && y % 15 < 9)
          value = 255
      } else if (x >= 128 && x < 192) {
        value =
          222 + 16 * Math.sin(y * 0.59 + 1.3 * Math.sin(x * 0.13)) + 12 * noise
      }
      pixels[i] = pixels[i + 1] = pixels[i + 2] = Math.min(255, value)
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
    width: 1.04,
    stature: 0.96,
  },
  olh: {
    hair: 0x38271e,
    coat: 0x48543a,
    vest: 0x74502f,
    width: 0.94,
    stature: 1.02,
  },
  ruta: {
    hair: 0x92623a,
    coat: 0x746044,
    vest: 0x685133,
    width: 1.13,
    stature: 0.97,
  },
  tihon: {
    hair: 0xb28550,
    coat: 0x4f5637,
    vest: 0xa07b38,
    width: 1,
    stature: 1.04,
  },
  plyusha: {
    hair: 0x70472e,
    coat: 0x4b6070,
    vest: 0x624633,
    width: 0.97,
    stature: 0.96,
  },
  hero: {
    hair: 0x593a29,
    coat: 0x4a5531,
    vest: 0x67452e,
    width: 0.94,
    stature: 1.02,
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
const stud = new T.SphereGeometry(1, 6, 4)
function tint(color, factor) {
  return new T.Color(color).multiplyScalar(factor)
}
function stroke(part, color, points, radius, segments = 8) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  const shape = new T.TubeGeometry(curve, segments, radius, 4, false)
  part(color, 0, 0, 0, 1, 1, 1, 0, 0, shape)
}
// Broad folds spread from the gathering points towards the hem. The
// shoulder piece, back and underskirt hang from different heights.
function drape(a, y, t, layer) {
  const { sin, cos, exp } = Math
  const skirt = layer === 'skirt',
    cape = layer === 'mantle'
  const fall = 1 - T.MathUtils.smoothstep(t, 0, 1)
  const back = (1 - cos(a)) * 0.5
  const gather = exp(-(((y - 0.578) / 0.105) ** 2))
  const slant = 0.074 * sin(3 * a + 0.72) * (1 - t) + 0.08 * sin(5 * t + 2 * a)
  const u = a + slant
  const rhythm =
    (skirt ? 11 : 9) * u +
    0.36 * sin(3 * u + 0.37) +
    0.52 * cos(2 * a + 3 * t) +
    (skirt ? 1.8 : 0)
  const wave = cos(rhythm)
  // Pinched, shaded hollows between large convex ridges.
  const valley = exp(-((1 + wave) * 4.25))
  const fold = 0.63 * wave - 0.66 * valley + 0.14 * sin(2 * rhythm + 0.7)
  const opening = skirt
    ? 1
    : T.MathUtils.smoothstep(
        Math.abs(Math.sin((a - 0.78) * 0.5) * Math.sin((a + 0.78) * 0.5)),
        0,
        0.16,
      )
  const tension = sin(33 * y + 3.5 * cos(a) + 0.92 * sin(3 * a))
  const fullness = skirt ? 0.055 : 0.094
  const bulge = skirt
    ? 0.045 * fall
    : cape
      ? 0.016
      : 0.08 * fall - 0.064 * gather
  const radial =
    1 +
    opening *
      (bulge +
        fullness * fold * (0.17 + 0.88 * fall + 0.57 * gather) +
        0.024 * gather * tension)
  const scallop =
    0.015 * sin(3 * a + 0.45) + 0.009 * sin(5 * a + 2.13) - 0.01 * wave
  const drop = skirt
    ? 0.012 * sin(4 * a + 0.8) - 0.008 * wave
    : cape
      ? 0.012 * sin(3 * a + 0.64) - 0.022 * back
      : scallop - 0.029 * back + 0.014
  const depth = skirt ? 0.012 : 0.031
  return {
    radial,
    trail: depth * back * fall,
    lift: drop * fall + 0.007 * gather * tension,
    shade:
      (1 + 0.19 * wave - 0.32 * valley + 0.071 * tension * gather) *
      (0.95 + 0.05 * fall),
  }
}

// Build fitted cloth from horizontal elliptical sections, opening the front of coats.
function garment(part, color, rows, opening = 0, fold = 0.025, layer = null) {
  const vertices = [],
    indices = [],
    uv = [],
    colors = [],
    steps = layer ? 84 : opening || fold > 0.04 ? 54 : 30
  const [hem, w0, d0] = rows[0],
    [next, w1, d1] = rows[1]
  const lined = opening || fold > 0.04
  if (lined) {
    const border = Math.min(0.026, (next - hem) * 0.21)
    for (const f of [1, 0.43]) {
      const t = (border * f) / (next - hem)
      rows.splice(1, 0, [
        hem + border * f,
        w0 + (w1 - w0) * t + 0.002,
        d0 + (d1 - d0) * t + 0.002,
      ])
    }
    // Continue around the turned hem to its underside.
    rows.unshift(
      [hem + 0.017, w0 - 0.011, d0 - 0.011],
      [hem + 0.002, w0 - 0.009, d0 - 0.009],
      [hem - 0.002, w0 - 0.004, d0 - 0.004],
    )
    for (let i = rows.length - 1; i > 4; i--) {
      const [a, b, c] = rows[i - 1],
        [y, w, d] = rows[i]
      if (y - a > (layer ? 0.05 : 0.105))
        rows.splice(i, 0, [
          (a + y) / 2,
          (b + w) / 2 + 0.003,
          (c + d) / 2 + 0.003,
        ])
    }
  }
  for (const [i, [y, w, d]] of rows.entries())
    for (let j = 0; j <= steps; j++) {
      const a = opening + ((tau - 2 * opening) * j) / steps
      const t = (y - hem) / (rows.at(-1)[0] - hem)
      const wave = Math.cos(
        (opening ? 10 : 12) * a + 0.7 * Math.sin(4 * a) + t * 1.6,
      )
      const waist = Math.exp(-(((y - 0.57) / 0.096) ** 2))
      const gather = Math.sin(7 * a + 13 * y + 0.53 * Math.cos(3 * a))
      const pleat =
        1 +
        fold * wave * (lined ? 1.22 - 0.75 * t : 0.58) +
        0.021 * waist * gather
      const seam = opening && (j === 0 || j === steps)
      const hang = layer && drape(a, y, t, layer)
      const radius = hang ? hang.radial : pleat
      const lift = hang
        ? hang.lift
        : lined
          ? 0.006 * (1 - t) * Math.sin(5 * a) + 0.004 * gather * waist
          : 0
      vertices.push(
        w * Math.sin(a) * radius,
        y + lift,
        d * Math.cos(a) * radius - (hang?.trail ?? 0),
      )
      const c = tint(
        color,
        hang ? hang.shade : 0.98 + 0.16 * wave - 0.09 * Math.sin(t * 7 + a * 2),
      )
      if (lined && i === 4) c.lerp(new T.Color(gold), 0.52)
      else if (seam) c.lerp(new T.Color(gold), 0.21)
      else if (lined && i < 3) c.multiplyScalar(0.47)
      colors.push(...c.toArray())
      uv.push(j / steps, t)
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
  part.geometry(tile(geo, color === hide ? 3 : 1))
}
// Short, asymmetric folds sit either side of the elbow flexion zone.
function tailored(part, rows, color, s = 0, gathered = false) {
  if (gathered) {
    // Extra rings keep the diagonal elbow fold continuous over the shoulder.
    for (let i = rows.length - 1; i > 0; i--) {
      const [a, w, d] = rows[i - 1],
        [b, x, z] = rows[i]
      if (b - a > 0.019 && a > -0.224 && b < 0.025)
        rows.splice(i, 0, [(a + b) / 2, (w + x) / 2, (d + z) / 2])
    }
  }
  const n = gathered ? 32 : s ? 16 : 10
  const g = form(rows, color, n, 0, (p, c, a, t) => {
    p.x += s * (0.071 - 0.18 * (p.y + 0.26))
    const fold = Math.cos(5 * a + 2 * t)
    if (gathered) {
      const { sin, cos, exp } = Math
      const y = p.y
      const cuff = T.MathUtils.smoothstep(y, -0.247, -0.219)
      const top = 1 - T.MathUtils.smoothstep(y, -0.034, 0.045)
      const across = 0.031 * cos(a + 0.74 * s) + 0.012 * sin(2 * a)
      const pleat = cos(6 * a + 0.77 * sin(3 * a + 1.5) + 11 * y * s)
      const dip = (d, w) => exp(-(((y + d + across) / w) ** 2))
      const compressed = dip(0.188, 0.017) + 0.64 * dip(0.122, 0.016)
      const puff = dip(0.16, 0.031) + 0.81 * dip(0.217, 0.025)
      const taper = cuff * top
      const pinch =
        taper * (0.008 + 0.01 * pleat + 0.01 * puff - 0.019 * compressed)
      p.x += sin(a) * pinch
      p.z += cos(a) * pinch
      p.y += taper * (0.006 * sin(3 * a + 8 * y) - 0.009 * puff)
      c.multiplyScalar(
        1 + taper * (0.15 * pleat - 0.39 * compressed + 0.078 * puff),
      )
      return
    }
    if (s) {
      const elbow = Math.exp(-(((p.y + 0.19) / 0.062) ** 2))
      const wrinkle = Math.cos(138 * p.y + 1.7 * Math.sin(2 * a + s) + a)
      const pinch = 0.008 * elbow * wrinkle
      p.y += 0.009 * elbow * Math.sin(a * 2 + s + p.y * 9)
      p.x += Math.sin(a) * pinch
      p.z += Math.cos(a) * pinch
      c.multiplyScalar(1 + 0.085 * elbow * wrinkle)
    }
    p.z *= 1 + 0.052 * fold
    c.multiplyScalar(0.96 + 0.15 * fold)
  })
  const { uv } = g.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (i % (n + 1)) / n, Math.floor(i / (n + 1)) / (rows.length - 1))
  part.geometry(tile(g, 1))
}

function satchel(body) {
  // A broad flat strap bends over the shoulder and follows the vest.
  const path = new T.CatmullRomCurve3(
    [
      [-0.182, 0.94, 0.13],
      [-0.117, 0.876, 0.215],
      [0.04, 0.723, 0.224],
      [0.199, 0.579, 0.174],
      [0.264, 0.512, 0.138],
    ].map((v) => new T.Vector3(...v)),
  )
  const g = new T.PlaneGeometry(1, 1, 2, 12)
  const { position, uv } = g.attributes
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const p = path.getPoint(1 - uv.getY(i)),
      u = uv.getX(i) - 0.5
    position.setXYZ(
      i,
      p.x + u * 0.039,
      p.y + u * 0.037,
      p.z - 0.012 * Math.abs(u),
    )
    colors.push(...tint(hide, u ? 0.74 : 1.55).toArray())
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  body.geometry(tile(g, 3))
  body.block(gold, 0.112, 0.658, 0.218, 0.035, 0.025, 0.006, 0, 0.75)
  body.block(hide, 0.112, 0.658, 0.226, 0.024, 0.016, 0.004, 0, 0.75)
  const bag = form(
    [
      [0.395, 0.063, 0.043],
      [0.408, 0.087, 0.063],
      [0.545, 0.092, 0.063],
      [0.577, 0.077, 0.054],
      [0.58, 0],
    ],
    hide,
    12,
    0,
    (p, c, a) => {
      p.x *= 1 + 0.34 * Math.abs(Math.cos(a))
      p.z *= 1 + 0.31 * Math.abs(Math.sin(a))
      c.multiplyScalar(0.79 + 0.23 * Math.cos(a * 4))
    },
  )
  body.geometry(tile(bag.translate(0.253, 0, 0.099), 0))
  body.block(0x98603a, 0.253, 0.534, 0.162, 0.083, 0.045, 0.013, 0, -0.045)
  stroke(
    body,
    0xd3985c,
    [
      [0.179, 0.504, 0.176],
      [0.25, 0.493, 0.177],
      [0.328, 0.497, 0.176],
    ],
    0.0036,
    5,
  )
  body.block(hide, 0.255, 0.49, 0.18, 0.019, 0.046, 0.006, 0, 0)
  body.block(gold, 0.255, 0.484, 0.188, 0.024, 0.018, 0.004, 0, 0)
  body.block(0x724728, 0.255, 0.484, 0.193, 0.014, 0.009, 0.002, 0, 0)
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
    eyes = new T.Bone()
  eyes.position.y = 1.259
  root.add(eyes)
  const legs = [],
    arms = []
  root.scale.set(p.width, p.stature, 1)
  portrait(head, p, portraits[id])
  body(skin, 0, 0.986, 0, 0.112, 0.128, 0.116)
  garment(body, p.vest, [
    [woman || apron ? 0.545 : 0.436, 0.255, 0.188],
    [0.59, 0.248, 0.18],
    [0.744, 0.261, 0.2],
    [0.884, 0.269, 0.18],
    [0.94, 0.155, 0.132],
  ])
  if (!woman) {
    stroke(
      body,
      tint(p.vest, 0.53),
      [
        [0.004, 0.468, 0.19],
        [0.004, 0.61, 0.189],
        [0.004, 0.735, 0.205],
        [0.004, 0.866, 0.19],
      ],
      0.005,
      5,
    )
    for (let j = 0; j < 4; j++)
      body(
        gold,
        0.028,
        0.498 + j * 0.102,
        j === 2 ? 0.205 : 0.194,
        0.017,
        0.017,
        0.011,
        0,
        0,
        stud,
      )
  }
  for (const s of sides) {
    const leg = joint(root, s * 0.123, 0.445, 0, small)
    const arm = joint(root, s * 0.237, 0.89, 0, small)
    tailored(
      leg,
      [
        [-0.267, 0.079, 0.084],
        [-0.25, 0.107, 0.099, 0.006, 0x765e42],
        [-0.217, 0.108, 0.107, 0.006, 0x806848],
        [-0.21, 0.097, 0.097],
        [-0.175, 0.118, 0.115],
        [-0.024, 0.119, 0.119],
        [0.089, 0.07, 0.07],
        [0.093, 0],
      ],
      0x554331,
    )
    leg(skin, 0, -0.292, 0, 0.072, 0.118, 0.074)
    leg.geometry(foot)
    const sleeve = apron || woman ? linen : p.coat
    const cuff = tint(sleeve, apron || woman ? 0.85 : 1.36)
    tailored(
      arm,
      [
        [-0.299, 0.053, 0.054, 0.01, cuff],
        [-0.305, 0.066, 0.066, 0.01, cuff],
        [-0.291, 0.081, 0.082, 0.008, cuff],
        [-0.254, 0.082, 0.084, 0.007, cuff],
        [-0.247, 0.078, 0.081, 0.008, cuff],
        [-0.242, 0.074, 0.076],
        [-0.235, 0.089, 0.086],
        [-0.222, 0.098, 0.097],
        [-0.211, 0.102, 0.096],
        [-0.198, 0.099, 0.093],
        [-0.185, 0.101, 0.099],
        [-0.172, 0.104, 0.097],
        [-0.16, 0.101, 0.096],
        [-0.148, 0.098, 0.098],
        [-0.132, 0.108, 0.109],
        [-0.108, 0.114, 0.112],
        [-0.063, 0.107, 0.101],
        [-0.018, 0.101, 0.098],
        [0.018, 0.083, 0.082],
        [0.043, 0.049, 0.052],
        [0.054, 0],
      ],
      sleeve,
      s,
      woman,
    )
    arm(gold, s * 0.104, -0.27, 0.079, 0.012, 0.012, 0.007)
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
        [0.555, 0.266, 0.202],
        [0.58, 0.263, 0.2],
        [0.593, 0.24, 0.17],
      ],
      0,
      0.047,
      woman ? 'skirt' : null,
    )
    if (woman)
      garment(body, hide, [
        [0.542, 0.272, 0.211],
        [0.577, 0.269, 0.207],
      ])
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
      0.025,
      woman ? 'coat' : null,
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
      woman ? 'mantle' : null,
    )
    body(0x89632e, 0, 0.912, 0.224, 0.036, 0.051, 0.011, 0, -0.68, small)
    body(gold, 0.005, 0.914, 0.237, 0.025, 0.047, 0.01, -0.15, -0.68)
    stroke(
      body,
      0x765d32,
      [
        [-0.018, 0.886, 0.248],
        [0.006, 0.913, 0.248],
        [0.028, 0.938, 0.248],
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
            [s * 0.046, 0.603 + j * 0.073, 0.21],
            [-s * 0.044, 0.674 + j * 0.073, 0.21],
          ],
          0.005,
          2,
        )
  }
  if (!apron) satchel(body)
  else {
    body.block(0x67452b, -0.088, 0.462, 0.197, 0.075, 0.052, 0.009, 0, 0)
    body.block(0xc19660, -0.088, 0.508, 0.206, 0.075, 0.007, 0.006, 0, 0)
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

  const headJoint = head.done()
  const proportions = {
    ada: [1.04, 0.96, 1.04],
    olh: [0.95, 1.04, 1],
    ruta: [1.08, 0.96, 1.02],
    tihon: [0.97, 1.02, 0.99],
    plyusha: [1.03, 0.96, 1],
    hero: [0.97, 1.01, 1],
  }[id]
  headJoint.children[0].geometry.scale(...proportions)
  return {
    body: body.done(),
    head: headJoint,
    eyes,
    arms,
    legs,
    longHair: woman,
  }
}
// Keep the original blink control attached to the head after binding.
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
