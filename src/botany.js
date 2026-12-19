import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import { tint, form, arc, surface, combine, tau } from './craft.js'
const { cos, sin, PI } = Math
const stem = 0x508131
// A folded blade with a raised midrib, tapered tip and serrated margin.
// The two sides use opposite winding, so petals remain visible from beneath.
export function blade(
  length,
  width,
  rise,
  angle,
  base,
  tip,
  serrated = false,
  steps = 4,
) {
  const p = [],
    uv = [],
    rgb = [],
    index = [],
    n = serrated ? 12 : steps
  for (let j = 0; j <= n; j++) {
    const t = j / n,
      b = sin(PI * t),
      r =
        width *
        Math.pow(b, 0.65) *
        (serrated ? 1.32 - 0.59 * t : 1) *
        (serrated && j % 2 ? 0.82 : 1)
    for (let i = -1; i <= 1; i++) {
      p.push(
        i * r,
        rise * t + length * b * 0.19 + (i ? -0.16 : 0.08) * r,
        length * t,
      )
      uv.push((i + 1) * 0.5, t)
      const c = new T.Color(base).lerp(new T.Color(tip), t)
      c.multiplyScalar(i ? 1 : i === 0 && serrated ? 1.43 : 1.16)
      rgb.push(...c.toArray())
      const k = p.length / 3 - 1
      if (j && i > -1) index.push(k - 4, k - 1, k, k - 4, k, k - 3)
    }
  }
  const g = surface(p, uv, index, rgb, serrated ? 4 : 0).rotateY(angle)
  const back = g.clone(),
    idx = back.index.array
  for (let k = 0; k < idx.length; k += 3)
    [idx[k], idx[k + 2]] = [idx[k + 2], idx[k]]
  back.computeVertexNormals()
  return combine(g, back)
}
export function apple(big = false) {
  const fruit = form(
    [
      [-0.72, 0],
      [-0.91, 0.39],
      [-0.818, 0.605],
      [-0.65, 0.76],
      [-0.33, 0.907],
      [0.04, 1],
      [0.36, 1.014],
      [0.64, 0.92],
      [0.828, 0.765],
      [0.91, 0.55],
      [0.79, 0.25],
      [0.6, 0],
    ],
    0xffffff,
    big ? 24 : 14,
    0,
    (p, c, a, t) => {
      const v = 1 + (0.014 + 0.023 * cos(PI * t) ** 2) * cos(a * 5)
      p.x *= v
      p.z *= v
      p.y += 0.045 * cos(5 * a) * sin(PI * t)
      c.set(0x9c5341).lerp(
        new T.Color(0xffefd0),
        sin(t * PI) * (0.78 + 0.14 * sin(a * 3)),
      )
      if (big)
        c.set(0x961514)
          .lerp(new T.Color(0xff5022), sin(t * PI) * (0.8 + 0.18 * cos(a * 4)))
          .lerp(
            new T.Color(0xffce81),
            0.69 *
              Math.pow(Math.max(0, cos(a + 0.43)), 22) *
              Math.exp(-((t - 0.58) ** 2) / 0.009),
          )
    },
  )
  const twig = arc(
    [
      [0, 0.58, 0],
      [0.03, 0.96, 0],
      [0.18, 1.34, 0.04],
    ],
    0.077,
    0x69411b,
    3,
    4,
    0.72,
  )
  return combine(
    fruit,
    twig,
    big
      ? blade(0.94, 0.254, 0.32, 1.28, 0x548620, 0xaed348).translate(
          0.075,
          1.08,
          0,
        )
      : [],
  )
}
export function mushroom(cap = 0xbb5123, small = false) {
  return combine(
    form(
      [
        [-0.036, 0.058],
        [0.035, 0.089],
        [0.14, 0.067],
        [0.211, 0.045],
        [0.234, 0.053],
      ],
      0xffe6bc,
      small ? 7 : 11,
      2,
      (p, c, a, t) => {
        p.x += 0.033 * t * t
        c.multiplyScalar(1 - 0.3 * t)
      },
    ),
    form(
      [
        [0.186, 0],
        [0.178, 0.128],
        [0.199, 0.181],
        [0.212, 0.194],
        [0.255, 0.185],
        [0.325, 0.142],
        [0.363, 0.087],
        [0.376, 0],
      ],
      0xbb5123,
      small ? 10 : 20,
      2,
      (p, c, a, t, j) => {
        p.x += 0.025
        p.y += sin(a * 3) * 0.008 * sin(t * PI)
        c.set(j < 3 ? 0xffdda0 : cap).lerp(
          new T.Color(0xffaf55),
          j >= 3 ? 0.28 + 0.18 * sin(a * 3 + t) : 0.12,
        )
      },
    ),
  )
}
export function bloom(type, compact = false) {
  const pop = type === 'poppy',
    purple = type === 'lavender'
  const arr = []
  if (purple) {
    for (let j = 0; j < 8; j++) {
      const a = j * 2.39,
        r = 0.032 - 0.0017 * j
      arr.push(
        form(
          [
            [-0.024, 0.009],
            [0, r],
            [0.036, r * 0.67],
            [0.054, 0],
          ],
          j % 2 ? 0xa687fa : 0x7544ba,
          5,
          0,
          (p, c, a, t) => c.multiplyScalar(0.55 + t),
        )
          .rotateZ(0.43 * cos(a))
          .translate(r * 0.59 * sin(a), 0.024 * j, r * 0.59 * cos(a)),
      )
    }
  } else {
    const n = pop ? 6 : compact ? 7 : 11
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n
      arr.push(
        blade(
          pop ? 0.119 : 0.109,
          pop ? 0.059 : 0.023,
          pop ? 0.064 + 0.023 * cos(j * 2) : 0.009 + 0.021 * sin(j * 3),
          a,
          pop ? 0x901420 : 0xffd98a,
          pop ? 0xff522d : 0xffffff,
          false,
          compact ? 2 : 3,
        ),
      )
    }
    arr.push(
      form(
        [
          [-0.011, 0.023],
          [0.013, 0.038],
          [0.033, 0.026],
          [0.038, 0],
        ],
        pop ? 0x411d23 : 0xffae0e,
        8,
        2,
      ),
    )
  }
  return combine(arr)
}
export function herb(kind, compact = false) {
  const mint = kind === 'mint',
    arr = []
  for (let i = 0; i < (compact ? 2 : mint ? 2 : 3); i++) {
    const a = i * 2.4,
      x = 0.115 * cos(a),
      z = 0.115 * sin(a),
      y = 0.41 + 0.092 * cos(a)
    arr.push(
      arc(
        [
          [0.28 * x, -0.025, 0.28 * z],
          [x * 0.65, 0.24, z * 0.65],
          [x, y, z],
        ],
        0.012,
        stem,
        5,
        5,
        0.65,
      ),
    )
    if (mint)
      for (let k = 0; k < 4; k++)
        for (let side = 0; side < 2; side++) {
          const t = 0.32 + k * 0.217,
            l = 0.18 - 0.023 * k
          const leaf = blade(
            l,
            l * 0.48,
            0.048 + 0.012 * k,
            a + side * PI + k * 1.5,
            0x21703b,
            0x9ecf46,
            true,
          )
          arr.push(
            leaf.translate(x * (0.28 + 0.72 * t), y * t, z * (0.28 + 0.72 * t)),
          )
        }
    else {
      arr.push(
        blade(0.125, 0.038, 0.108, a, stem, 0x9bbd32).translate(
          0.56 * x,
          0.16,
          0.56 * z,
        ),
      )
      arr.push(
        bloom(kind, compact)
          .rotateX(0.54 + 0.31 * sin(a))
          .rotateY(a)
          .translate(x, y, z),
      )
    }
  }
  return combine(arr)
}
export function vegetables(orange) {
  const arr = [
    form(
      [
        [-0.08, 0.14],
        [0.036, 0.213],
        [0.095, 0.226],
        [0.157, 0.217],
        [0.205, 0.193],
        [0.239, 0.148],
        [0.262, 0.083],
        [0.252, 0],
      ],
      orange ? 0xe67222 : 0x699641,
      30,
      2,
      (p, c, a, t) => {
        const d = 1 + (orange ? 0.087 : 0.015) * cos(6 * a)
        p.x *= d
        p.z *= d
        c.multiplyScalar(0.38 + 0.6 * t + (orange ? 0.15 : 0.035) * cos(a * 6))
      },
    ),
  ]
  // The outer cabbage leaves cup the heart. Uneven margins turn out at the tip.
  if (!orange) {
    for (let j = 0; j < 8; j++) {
      const leaf = blade(0.21, 0.14, 0.21, 0, 0x285433, 0xabc669, false, 10)
      const { position: v, uv } = leaf.attributes
      for (let i = 0; i < v.count; i++) {
        const t = (Math.floor(i / 3) % 11) / 10
        const side = (i % 3) - 1
        const edge = side ** 2
        const curl = sin(PI * t)
        const ripple = 0.012 * sin(j * 3 + t * 19 + side * 4)
        const rise = 0.272 + 0.037 * cos(2 * j)
        const reach = 0.102 + 0.145 * sin(t * 2.45) + 0.043 * sin(j * 4) * t
        v.setXYZ(
          i,
          side * (0.153 + ripple) * curl ** 0.48 + 0.021 * sin(j) * t,
          0.024 + rise * t + 0.025 * curl + (ripple - 0.016) * edge * curl,
          reach + 0.03 * t ** 5 + (ripple - 0.071) * edge * curl,
        )
        uv.setXY(i, 0.28 + side * 0.205, 0.51 + 0.475 * t)
      }
      leaf.computeVertexNormals()
      arr.push(leaf.rotateY(j * 2.4))
    }
    return combine(arr)
  }
  for (let j = 0; j < 6; j++) {
    const leaf = blade(
      0.15 + 0.023 * cos(j * 3),
      0.047,
      0.16 + 0.034 * sin(j * 2),
      0,
      0x326128,
      0x9ab933,
      false,
      5,
    )
    const v = leaf.attributes.position
    for (let i = 0; i < v.count; i++) {
      const t = (Math.floor(i / 3) % 6) / 5
      const curl = sin(PI * t)
      const r = 1 + 0.16 * curl
      v.setXYZ(
        i,
        v.getX(i) * r,
        v.getY(i) + 0.026 * curl - 0.037 * t * t + 0.009 * sin(j * 4 + t * 8),
        v.getZ(i) * r,
      )
    }
    leaf.computeVertexNormals()
    arr.push(leaf.rotateY(j * 2.4).translate(0, 0.235, 0))
  }
  return combine(arr)
}

// One contiguous strip per row, with the troughs following the ground.
export function plot(height) {
  const pos = [],
    uv = [],
    rgb = [],
    index = [],
    clods = []
  const profile = [
    -0.056, 0.057, 0.091, 0.119, 0.132, 0.11, 0.083, 0.045, -0.06,
  ]
  for (let row = 0; row < 4; row++) {
    for (let j = 0; j <= 32; j++) {
      for (let i = 0; i < 9; i++) {
        const n = pos.length / 3,
          a = sin(12.37 * n + sin(n) * 9)
        const x = 12 + 0.78 * row + (i - 4) * 0.105 + 0.022 * a
        const z =
          -1.52 -
          j * 0.176 +
          0.026 * cos(n * 2) -
          Math.cos((Math.PI * j) / 32) * 0.055 * Math.abs(i - 4)
        const y =
          height(x, z) + (j === 0 || j === 32 ? -0.043 : profile[i] + 0.024 * a)
        pos.push(x, y, z)
        uv.push(i / 8, (j % 9) / 8)
        rgb.push(
          ...new T.Color(0x98603b)
            .multiplyScalar(0.69 + 0.27 * a + 0.19 * sin(i * 2))
            .toArray(),
        )
        if (i && j) index.push(n - 10, n - 9, n, n - 10, n, n - 1)
        if (j && j < 32 && (i === 1 || i === 7) && a > 0) {
          const g = new T.IcosahedronGeometry(0.026 + a * 0.023)
          clods.push(
            tint(mergeVertices(g), a > 0.5 ? 0x805136 : 0xab734a, 2)
              .scale(1, 0.7, 0.9)
              .translate(x, y, z),
          )
        }
      }
    }
  }
  return combine(surface(pos, uv, index, rgb, 2), ...clods)
}
