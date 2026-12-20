import * as T from 'three'

const { sin, cos, PI } = Math
const tau = 2 * PI
const vec = (x, y, z) => new T.Vector3(x, y, z)

// The roots sit inside a closed scalp. The hairline dips at the temples
// and continues below the ears at the back.
function cap() {
  const n = 42,
    rings = 9
  const geo = new T.BufferGeometry(),
    pos = [0, 0.351, -0.013],
    uv = [1.75, 0.97],
    index = [],
    color = [0.66, 0.57, 0.52]
  for (let j = 1; j <= rings; j++)
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n,
        t = j / rings,
        front = cos(a)
      const stop =
        1.01 +
        0.047 * Math.exp(-((sin(a) + 0.11) ** 2) / 0.039) +
        1.4 * T.MathUtils.smoothstep(1 - front, 0, 1.5)
      const u = t * stop
      const x = 0.282 * sin(u) * sin(a)
      pos.push(x, 0.023 + 0.328 * cos(u), -0.013 + 0.286 * sin(u) * front)
      color.push(0.76, 0.67, 0.64)
      uv.push(1 + (762 + 22 * cos(a * 7)) / 1024, 1 - (10 + 630 * t) / 1024)
      const k = 1 + (j - 1) * n + i,
        l = 1 + (j - 1) * n + ((i + 1) % n)
      if (j === 1) index.push(0, k, l)
      else index.push(k - n, k, l, l, l - n, k - n)
    }
  // Close the back into the skull, including the edge of the part.
  const center = pos.length / 3
  pos.push(0, 0.04, -0.03)
  uv.push(1.75, 0.5)
  color.push(0.7, 0.61, 0.58)
  for (let i = 0; i < n; i++)
    index.push(center, center - n + ((i + 1) % n), center - n + i)
  geo.setIndex(index)
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.computeVertexNormals()
  return geo
}

// Sweep a flattened, ridged lens along each guide. The normal follows the
// scalp and then faces outwards along the free ends, even at inflections.
export function waves(head, hair) {
  head.geometry(cap())
  const pos = [],
    uv = [],
    colors = [],
    index = []
  const tone = new T.Color(hair),
    base = new T.Color(0x593a29)
  const tint = vec(tone.r / base.r, tone.g / base.g, tone.b / base.b)
  const section = [0, 0.19, 0.394, 0.602, 0.81, 1, 1.5]
  let ordinal = 0
  function lock(path, w, h, shade = 1, steps = 17, side = 0) {
    const n = section.length,
      start = pos.length / 3,
      seed = ++ordinal * 4.76
    const curve = new T.CatmullRomCurve3(path.map((q) => vec(...q)))
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        p = curve.getPointAt(t),
        axis = curve.getTangentAt(t)
      const normal = vec(p.x, Math.max(0, p.y), p.z + 18)
      if (side) normal.lerp(vec(side * 130, Math.max(p.y, 0), 280), 0.55)
      const across = normal.clone().cross(axis).normalize()
      normal.crossVectors(axis, across)
      const width =
        w *
        (0.01 +
          0.99 *
            Math.pow(sin(PI * t), 0.32) *
            (1 - 0.8 * T.MathUtils.smoothstep(t, 0.74, 1))) *
        (1 + 0.07 * sin(t * 16 + seed))
      const thick = h * (0.02 + 0.98 * Math.pow(sin(PI * t), 0.51))
      const light =
        shade *
        (0.98 + 0.11 * sin(seed) + 0.095 * cos(t * 17 + seed)) *
        (0.79 + 0.21 * T.MathUtils.smoothstep(t, 0, 0.32))
      for (let j = 0; j < n; j++) {
        const a = section[j] * PI,
          u = cos(a),
          v = sin(a)
        const b = p
          .clone()
          .addScaledVector(across, width * u)
          .addScaledVector(normal, thick * v * (1 + 0.28 * u))
        pos.push(b.x / 1000, b.y / 1000, b.z / 1000)
        uv.push(
          1 + (852 + 155 * u) / 1024,
          1 - (18 + t * 544 + 12 * sin(seed + t * 9) + 15 * u * u) / 1024,
        )
        const ridge = 1 + 0.085 * Math.cos(7 * u + 1.1 * Math.sin(5 * t + seed))
        colors.push(
          tint.x * light * ridge,
          tint.y * light * ridge,
          tint.z * light * ridge,
        )
        if (i) {
          const k = start + (i - 1) * n + j,
            l = start + (i - 1) * n + ((j + 1) % n)
          index.push(k, l, k + n, l, l + n, k + n)
        }
      }
    }
    for (let i = 1; i < n - 1; i++) {
      const end = start + steps * n
      index.push(start, start + i + 1, start + i, end, end + i, end + i + 1)
    }
  }
  // Broad waves at the back overlap at the shoulders.
  for (let i = 0; i < 10; i++) {
    const a = (i - 4.5) * 0.318,
      x = sin(a),
      z = -cos(a),
      phase = 1.79 * i
    const path = [
      [x * 58, 267, -108],
      [x * 170, 244, z * 162 - 64],
      [x * 252, 152, z * 236 - 38],
      [x * 266, 51, z * 269 - 22],
    ]
    for (let j = 1; j <= 6; j++) {
      const f = j / 6,
        sw = sin(phase + j * 1.65),
        r = 291 + 12 * sw
      path.push([
        x * (r - 12 * f) + (38 - 13 * x * x) * sin(phase * 0.25 + j * 1.67),
        50 - f * (651 - 244 * x * x + 36 * cos(phase)),
        z * r - 38 + 22 * cos(phase * 0.32 + j * 1.63),
      ])
    }
    lock(path, 75, 34, 0.88, 29)
  }
  for (const s of [-1, 1]) {
    // Connected ridges sweep from a narrow off-centre part over each temple.
    const start = pos.length / 3,
      m = 46
    for (let i = 0; i <= 16; i++) {
      const t = i / 16,
        theta = s * t * 1.65
      for (let j = 0; j <= m; j++) {
        const f = j / m,
          q = 1.07 - 3.42 * f + 0.076 * sin(f * 19 + s * 0.4 * t)
        const b =
          q -
          0.54 * t * t +
          0.13 * sin(t * 5 + q * 2) * t +
          0.96 * t * T.MathUtils.smoothstep(f, 0.51, 1)
        const lobe = sin(PI * f * 7.5 + 0.42 * sin(6 * f + 3 * t + s)) ** 2
        const part = 1 - Math.exp(-t * 22)
        const end = 1 - T.MathUtils.smoothstep(t, 0.75, 1)
        const edge =
          T.MathUtils.smoothstep(f, 0, 0.115) *
          (1 - T.MathUtils.smoothstep(f, 0.86, 1))
        const r =
          (0.99 + part * (0.057 + 0.033 * lobe)) *
          (0.77 + 0.23 * end) *
          (0.76 + 0.24 * edge)
        const x = sin(theta),
          y = cos(theta) * cos(b),
          z = cos(theta) * sin(b)
        pos.push(
          0.304 * r * x - 0.032 * y,
          0.022 + r * (0.335 * y + 0.03 * x),
          -0.018 +
            r * (0.313 + 0.042 * T.MathUtils.smoothstep(f, 0.6, 0.87)) * z,
        )
        const shade = (0.63 + 0.44 * lobe) * (0.69 + 0.31 * part)
        colors.push(shade, shade, shade)
        uv.push(
          1 + (752 + 186 * f) / 1024,
          1 - (26 + 391 * t + 66 * sin(q * 3.6) + 60) / 1024,
        )
        if (i && j) {
          const k = start + i * (m + 1) + j,
            l = k - m - 1
          if (s > 0) index.push(l - 1, k - 1, k, l - 1, k, l)
          else index.push(l - 1, k, k - 1, l - 1, l, k)
        }
      }
    }
    // S-shaped fringe and loose strands framing the face.
    const path = (rows) =>
      rows.map(([x, y, z]) => [s * x - 42 * Math.max(0, (y - 165) / 120), y, z])
    lock(
      path([
        [-10, 206, 171],
        [53, 240, 201],
        [135, 236, 190],
        [222, 193, 153],
        [275, 135, 88],
        [304, 77, 11],
        [292, 21, -114],
        [166, -86, -256],
      ]),
      60,
      30,
      1.13,
      17,
      s,
    )
    lock(
      path([
        [-8, 219, 115],
        [27, 217, 218],
        [111, 211 - 19 * s, 223],
        [187, 162 - 10 * s, 188],
        [226, 87, 135],
        [212, 11, 140],
        [231, -42, 123],
        [253, -107, 143],
        [217, -173, 182],
        [212, -224, 202],
        [243, -277, 209],
        [241, -333 + 22 * s, 218],
        [202, -394 + 36 * s, 232],
      ]),
      37,
      22,
      1.12,
      26,
      s,
    )
    lock(
      path([
        [130, 208, 175],
        [224, 166, 144],
        [263, 76, 108],
        [252, 9, 104],
        [283, -70, 110],
        [282, -147, 138],
        [250, -212, 184],
        [283, -300, 176],
        [263, -354 + 24 * s, 187],
        [266, -421 + 33 * s, 191],
      ]),
      36,
      23,
      1,
      20,
      s,
    )
    lock(
      path([
        [51, 224, 153],
        [128, 181 - 12 * s, 219],
        [191, 123, 185],
        [226, 47, 143],
        [242, -26, 134],
        [213, -101, 182],
      ]),
      15,
      9,
      1.23,
      16,
      s,
    )
    // Fine flyaways follow the larger waves near the cheekbones.
    lock(
      path([
        [201, 105, 154],
        [212, 67, 171],
        [199, 8, 186],
        [209, -41, 190],
        [238, -93, 177],
        [231, -148, 182],
        [197, -190, 213],
      ]),
      9,
      5,
      1.26,
      14,
      s,
    )
    // Two overlapping side twists gathered across the back.
    for (let j = 0; j < 2; j++) {
      const points = []
      for (let k = 0; k <= 10; k++) {
        const t = k / 10,
          a = t * 1.82 - 0.14,
          w = t * PI * 3 + j * PI,
          r = 238 + 124 * T.MathUtils.smoothstep(t, 0, 0.37) + 11 * sin(w)
        points.push([
          s * r * cos(a),
          117 - 255 * t + 16 * cos(w),
          -r * sin(a) - 24,
        ])
      }
      lock(points, 36, 23, 1.09, 17)
    }
  }
  lock(
    [
      [5, -51, -291],
      [-14, -153, -393],
      [12, -206, -360],
      [41, -270, -352],
      [25, -343, -363],
      [-21, -386, -367],
      [-46, -473, -340],
    ],
    49,
    26,
    1.05,
  )
  // A loose asymmetric sweep conceals the joins at the temples.
  lock(
    [
      [-71, 238, 136],
      [-42, 229, 212],
      [40, 199, 243],
      [116, 161, 231],
      [175, 145, 202],
      [222, 95, 162],
      [237, 30, 119],
    ],
    33,
    18,
    1.08,
    19,
    1,
  )
  lock(
    [
      [-19, 235, 151],
      [-73, 224, 222],
      [-131, 172, 226],
      [-187, 125, 201],
      [-216, 53, 157],
    ],
    24,
    14,
    1.1,
    15,
    -1,
  )
  const geo = new T.BufferGeometry()
  for (const [key, data, size] of [
    ['position', pos, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(data, size))
  geo.setIndex(index)
  geo.computeVertexNormals()
  head.geometry(geo)
}
