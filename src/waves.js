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
  const section = [0, 0.135, 0.26, 0.41, 0.535, 0.67, 0.82, 1, 1.3, 1.68]
  let ordinal = 0
  function lock(path, w, h, shade = 1, steps = 17, side = 0, style = 'fringe') {
    const n = section.length,
      start = pos.length / 3,
      seed = ++ordinal * 4.76
    const curve = new T.CatmullRomCurve3(path.map((q) => vec(...q)))
    for (let i = 0; i <= steps; i++) {
      const f = i / steps,
        t = style === 'loose' && f > 0.75 ? f + 2 * (f - 0.75) * (1 - f) : f,
        p = curve.getPointAt(t),
        axis = curve.getTangentAt(t)
      const normal = vec(p.x, Math.max(0, p.y), p.z + 18)
      if (side) normal.lerp(vec(side * 130, Math.max(p.y, 0), 280), 0.55)
      const across = normal.clone().cross(axis).normalize()
      normal.crossVectors(axis, across)
      // Keep the free ends full until their last bend. Sample the rounded
      // end cap more densely than the middle of a hanging wave.
      const free = style === 'loose'
      const crown = style === 'crown'
      const grow = Math.pow(T.MathUtils.smoothstep(t, 0, 0.25), 0.39)
      const end = free ? 0.83 + 0.08 * sin(seed) : crown ? 0.75 : 0.71
      const taper = Math.sqrt(
        Math.max(0, 1 - Math.max(0, (t - end) / (1 - end)) ** 2),
      )
      const shape = free
        ? 1 - (0.62 + 0.116 * sin(seed)) * T.MathUtils.smoothstep(t, 0.57, 0.99)
        : 1
      const width =
        w *
        (0.045 + 0.955 * grow * taper) *
        shape *
        (1 + 0.105 * sin(t * 12 + seed))
      const thick = h * (0.045 + 0.955 * grow * taper) * shape
      const light =
        shade *
        (0.94 + 0.118 * sin(seed) + 0.048 * cos(t * 13 + seed)) *
        (0.74 + 0.26 * grow)
      for (let j = 0; j < n; j++) {
        const a = section[j] * PI,
          u = cos(a),
          v = sin(a)
        const b = p
          .clone()
          .addScaledVector(across, width * u)
          .addScaledVector(
            normal,
            thick *
              v *
              (1 + 0.21 * u + 0.17 * cos(8 * u + 1.8 * sin(4 * t + seed))),
          )
        pos.push(b.x / 1000, b.y / 1000, b.z / 1000)
        uv.push(
          1 + (850 + 150 * u + 8 * sin(6 * t + seed)) / 1024,
          1 - (52 + t * 468 + 31 * sin(seed + t * 6) + 32 * u * u) / 1024,
        )
        const ridge =
          (0.71 + 0.29 * Math.max(0, v)) *
          (1 + 0.162 * Math.cos(8 * u + 1.1 * sin(5 * t + seed)))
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
  // Off-centre part. Overlapping sections fan across the skull and
  // sweep back under the twists. Each guide starts inside the scalp.
  const widths = [49, 65, 52, 73, 48, 71, 68, 55, 74, 47, 65, 59, 48]
  for (let i = 0; i < widths.length; i++) {
    const u = (i - 6) / 6,
      spread = Math.abs(u)
    const phase = i * 2.39
    const guides = []
    for (let j = 0; j <= 10; j++) {
      const t = j / 10
      const theta = (2.09 - 0.64 * spread + 0.055 * sin(phase)) * t
      const sweep =
        1.69 * u +
        0.18 * sin(7 * t + phase * 0.17) +
        0.072 * sin(phase) * sin(PI * t)
      const x = sin(theta) * sin(sweep) - 0.119 * (1 - t) ** 2
      const y = cos(theta)
      const z =
        -sin(theta) * cos(sweep) + (0.88 * spread ** 1.45 - 0.08) * (1 - t) ** 2
      const r =
        (0.84 +
          0.172 * T.MathUtils.smoothstep(t, 0, 0.26) +
          0.027 * sin(phase + 7 * t) -
          0.13 * T.MathUtils.smoothstep(t, 0.88, 1)) /
        Math.hypot(x, y, z)
      guides.push([304 * r * x, 22 + 341 * r * y, -16 + 319 * r * z])
    }
    lock(
      guides,
      widths[i],
      26 + 7 * cos(phase),
      0.95 + 0.106 * sin(phase),
      21,
      0,
      'crown',
    )
  }

  // The loose lengths curl back on themselves at different heights.
  // The middle waves overlap the shorter underlayer rather than forming
  // a line of equally spaced tips.
  const lengths = [411, 362, 497, 449, 571, 490, 548, 434, 479, 382]
  for (let i = 0; i < lengths.length; i++) {
    const a = (i - 4.5) * 0.318,
      x = sin(a),
      z = -cos(a),
      phase = 2.39 * i
    const path = [
      [x * 170, 201, z * 175 - 55],
      [x * 265, 90, z * 241 - 28],
    ]
    for (let j = 0; j <= 7; j++) {
      const t = j / 7
      const wave = t * (6.7 + 1.09 * sin(phase)) + 0.37 * i
      const r =
        275 +
        16 * cos(wave + phase) -
        12 * x * x -
        44 * (1 - T.MathUtils.smoothstep(t, 0, 0.34))
      path.push([
        x * (r - 26 * t) +
          (43 - 14 * x * x) * sin(wave) +
          11 * sin(phase + t * 7),
        20 - t * lengths[i],
        z * r - 41 + 16 * cos(phase) - 17 * cos(wave),
      ])
    }
    const [px, py, pz] = path.at(-1)
    const flip = Math.sign(px - path.at(-2)[0]) || 1
    path.push(
      [px + flip * 14, py - 31, pz - 9],
      [px + flip * 42, py - 50, pz + 6],
    )
    lock(path, 72 + 12 * cos(phase), 31 + 6 * sin(phase), 0.96, 30, 0, 'loose')
  }
  for (const s of [-1, 1]) {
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
          r =
            238 +
            124 * T.MathUtils.smoothstep(t, 0, 0.37) +
            14 * sin(w) -
            33 * T.MathUtils.smoothstep(t, 0.92, 1)
        points.push([
          s * r * cos(a),
          117 - 231 * t + 19 * cos(w) - 22 * sin(t * PI) + 12 * s * t,
          -r * sin(a) - 24,
        ])
      }
      lock(points, 33, 22, 1.02, 22)
    }
  }
  lock(
    [
      [5, -51, -291],
      [-14, -160, -371],
      [10, -218, -365],
      [39, -270, -375],
      [25, -343, -363],
      [-21, -386, -367],
      [-51, -431, -350],
      [-38, -458, -333],
    ],
    49,
    26,
    1.05,
    24,
    0,
    'loose',
  )
  // A few finer ribbons echo the main waves and break up the outline.
  lock(
    [
      [-48, 293, -104],
      [-45, 251, -248],
      [-70, 172, -321],
      [-101, 104, -355],
      [-120, 21, -344],
      [-151, -39, -296],
      [-110, -88, -270],
    ],
    10,
    6,
    1.21,
    21,
  )
  lock(
    [
      [68, 299, -128],
      [119, 284, -221],
      [162, 199, -277],
      [147, 101, -329],
      [91, -10, -358],
      [88, -100, -311],
    ],
    15,
    8,
    0.86,
    21,
  )
  lock(
    [
      [-198, -31, -179],
      [-195, -92, -241],
      [-199, -160, -303],
      [-191, -234, -314],
      [-167, -311, -307],
      [-133, -399, -311],
      [-158, -478, -266],
      [-187, -502, -241],
    ],
    20,
    11,
    0.97,
    26,
    0,
    'loose',
  )
  lock(
    [
      [121, -55, -248],
      [113, -120, -308],
      [144, -190, -341],
      [161, -264, -326],
      [135, -331, -334],
      [85, -401, -328],
      [70, -466, -307],
      [90, -513, -286],
    ],
    22,
    13,
    1.05,
    27,
    0,
    'loose',
  )
  lock(
    [
      [245, -68, -117],
      [277, -150, -119],
      [296, -222, -105],
      [266, -304, -152],
      [272, -385, -150],
      [298, -412, -127],
    ],
    16,
    10,
    1.1,
    23,
    0,
    'loose',
  )
  // A loose wrap holds the crossing of the two twists.
  lock(
    [
      [-65, -50, -317],
      [-40, -89, -385],
      [0, -122, -409],
      [31, -154, -389],
      [44, -178, -339],
    ],
    26,
    16,
    0.95,
    15,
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
