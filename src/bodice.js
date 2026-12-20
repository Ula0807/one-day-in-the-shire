import pouch from './pouch.json' with { type: 'json' }
import * as T from 'three'

// Keep linen in the cloth quarter. The leather quarter never acquires lap
// weights in motion.js. U runs across a panel, V up its length.
function panel(body, color, cols, rows, sample, tile = 1) {
  const geo = new T.PlaneGeometry(1, 1, cols, rows)
  const { position, uv } = geo.attributes,
    shades = [],
    dye = new T.Color(color)
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    const [x, y, z, shade = 1] = sample(u, v)
    position.setXYZ(i, x, y, z)
    uv.setXY(i, (tile + 0.04 + 0.92 * u) / 4, 0.14 + 0.83 * v)
    shades.push(dye.r * shade, dye.g * shade, dye.b * shade)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  geo.computeVertexNormals()
  body.geometry(geo)
}
const { sin, cos, abs, PI } = Math
const curve = (x, y) => 0.191 + 0.024 * sin((y - 0.55) * 9) - 1.55 * x * x
const neck = (x) => 0.789 + 0.083 * (abs(x) / 0.202) ** 1.55
export function bodice(body, vest, linen, stroke) {
  // Shirt gathers tucked under the existing cape pin.
  panel(body, linen, 20, 5, (u, v) => {
    const x = (u - 0.5) * 0.33 * (1 - 0.48 * v),
      y = 0.766 + 0.2 * v - 0.021 * sin(PI * u) * v
    const tuck = cos(39 * u + 1.9 * v + sin(15 * u)) * (0.36 + 0.64 * v)
    return [
      x,
      y,
      curve(x, y) - 0.018 + 0.014 * tuck + 0.013 * sin(v * PI),
      1.04 + 0.26 * tuck,
    ]
  })
  panel(body, vest, 16, 6, (u, v) => {
    const x = (u - 0.5) * (0.468 - 0.042 * sin(PI * v)),
      y = 0.55 + (neck(x) - 0.55) * v
    const rib = cos(7 * PI * u + 0.5 * v),
      tension = sin(88 * y + abs(x) * 16) * sin(v * PI)
    return [
      x,
      y,
      curve(x, y) + 0.003 * tension,
      0.94 + 0.075 * rib + 0.075 * tension,
    ]
  })
  for (const side of [-1, 1])
    panel(body, vest, 3, 3, (u, v) => {
      const t = side > 0 ? u : 1 - u
      return [
        side * (0.196 + (0.093 - 0.021 * v) * sin(PI * t)),
        0.55 + 0.34 * v,
        0.117 - 0.231 * t,
        0.73 - 0.17 * t,
      ]
    })
  panel(body, 0xb98757, 14, 3, (u, v) => {
    const x = (u - 0.5) * 0.458,
      y = neck(x) + 0.013 * v - 0.008
    return [
      x,
      y,
      curve(x, y) + 0.003 + 0.008 * sin(PI * v),
      0.52 + 0.62 * sin(PI * v),
    ]
  })
  for (const s of [-1, 1]) {
    // Bound armholes and two raised edges supporting the crossed laces.
    for (const outer of [false, true]) {
      panel(body, outer ? vest : 0x916040, 3, 6, (u, v) => {
        const x =
          s *
            (outer
              ? 0.176 - 0.031 * sin(PI * v) + 0.023 * v
              : 0.044 + 0.012 * v) +
          (u - 0.5) * (outer ? 0.036 : 0.017)
        const y = 0.568 + (neck(x) - 0.568) * v
        return [
          x,
          y,
          curve(x, y) + 0.004 + 0.012 * sin(PI * u),
          0.55 + 0.84 * sin(PI * u),
        ]
      })
    }
    for (let j = 0; j < 3; j++) {
      const y = 0.6 + j * 0.062
      const points = [0, 0.5, 1].map((t) => {
        const x = s * (1 - 2 * t) * (0.044 + 0.004 * (j + t)),
          h = y + 0.062 * t
        return [x, h, curve(x, h) + 0.018 + 0.005 * s * sin(PI * t)]
      })
      stroke(body, 0xcda36e, points, 0.0045, 2)
    }
  }
  // Rolled waistband clears the gathers even at the middle of the skirt.
  panel(
    body,
    0x805032,
    20,
    3,
    (u, v) => {
      const a = (u - 0.5) * 2 * PI,
        roll = sin(PI * v)
      return [
        (0.28 + 0.006 * roll) * sin(a),
        0.55 + 0.051 * v - 0.005 * cos(a),
        (0.222 + 0.005 * roll) * cos(a),
        0.58 + 0.55 * roll,
      ]
    },
    3,
  )
}

// Indexed Polyfork pieces in tenths of a millimetre. The belt loop and ring
// are omitted. Each part has its own normals and a planar UV with depth shear.
const bagPoint = (x, y, z) => [
  0.228 + 1.06 * x + 0.5 * (z - 0.03),
  0.65 + 1.15 * y,
  0.181 + 1.38 * (z - 0.03) - 0.38 * x,
]
function pouchPiece(body, name, shade, leather = true) {
  const [source, index] = pouch[name]
  const pos = [],
    uv = [],
    colors = [],
    color = new T.Color(shade)
  for (let i = 0; i < source.length; i += 3) {
    const x = source[i] / 1e4,
      y = source[i + 1] / 1e4,
      z = source[i + 2] / 1e4
    pos.push(...bagPoint(x, y, z))
    const u = 0.5 + 4.6 * x + 1.42 * (z - 0.03),
      v = 0.5 + 4.4 * (y + 0.145) - 1.45 * (z - 0.03)
    uv.push(leather ? 0.75 + 0.25 * u : 0.1, v)
    const tone = leather ? 0.88 + 4 * (z - 0.02) : 1
    colors.push(color.r * tone, color.g * tone, color.b * tone)
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  body.geometry(geo)
}
export function shoulderBag(body, stroke) {
  const path = new T.CatmullRomCurve3(
    [
      [-0.175, 0.934, 0.125],
      [-0.135, 0.87, 0.234],
      [-0.042, 0.794, 0.25],
      [0.038, 0.721, 0.253],
      [0.116, 0.651, 0.224],
      [0.183, 0.592, 0.194],
      [0.229, 0.557, 0.171],
    ].map((a) => new T.Vector3(...a)),
  )
  panel(
    body,
    0x875333,
    3,
    14,
    (u, v) => {
      const p = path.getPoint(1 - v),
        d = u - 0.5
      return [
        p.x + d * 0.037,
        p.y + d * 0.04,
        p.z - 0.012 * abs(d),
        0.54 + 0.75 * sin(PI * u),
      ]
    },
    3,
  )
  const buckle = (u, v, z = 0) => [
    0.116 + 0.74 * u + 0.67 * v,
    0.651 - 0.67 * u + 0.74 * v,
    0.234 - 0.36 * u - 0.055 * v + z,
  ]
  stroke(
    body,
    0xb28a53,
    [
      [-0.023, -0.028],
      [0.023, -0.028],
      [0.023, 0.028],
      [-0.023, 0.028],
      [-0.023, -0.028],
    ].map((a) => buckle(...a)),
    0.0047,
    12,
  )
  stroke(
    body,
    0xab804c,
    [buckle(-0.023, 0), buckle(0.005, 0, 0.004)],
    0.0036,
    1,
  )
  let count = 0
  const bag = {
    geometry(g) {
      count += g.attributes.position.count
      body.geometry(g)
    },
  }
  pouchPiece(bag, 'shell', 0x865332)
  pouchPiece(bag, 'flap', 0xa4683f)
  pouchPiece(bag, 'tab', 0x6a3c25)
  pouchPiece(bag, 'fastener', 0x694029)
  pouchPiece(bag, 'toggle', 0xaf9267, false)
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) {
      panel(
        bag,
        0xe2ad79,
        1,
        1,
        (u, v) => {
          const x = s * (0.012 + i * 0.0085) + 0.0058 * (u - 0.5),
            t = x / 0.074
          return bagPoint(
            x,
            -0.148 + 0.025 * t * t + 0.0023 * v,
            0.064 - 0.015 * t * t,
          )
        },
        0,
      )
    }
  return count
}

// The last piece of the body joint pivots at the strap end as the lap rises.
// Keep immutable bind positions and update only this range during transitions.
export function hingeBag(mesh, end, count) {
  const { position, normal } = mesh.geometry.attributes
  const start = end - count,
    bind = [position, normal].map((a) => a.array.slice(3 * start, 3 * end))
  let previous = 0
  return (sitting) => {
    if (Math.abs(sitting - previous) < 0.0001) return
    previous = sitting
    const angle = -1.13 * sitting,
      c = cos(angle),
      s = sin(angle)
    for (let i = 0; i < count; i++) {
      const j = i * 3,
        x = bind[0][j],
        y = bind[0][j + 1] - 0.57,
        z = bind[0][j + 2] - 0.172
      position.setXYZ(
        i + start,
        x - 0.032 * sitting,
        0.57 + c * y - s * z + 0.016 * sitting,
        0.172 + s * y + c * z + 0.017 * sitting,
      )
      const ny = bind[1][j + 1],
        nz = bind[1][j + 2]
      normal.setXYZ(i + start, bind[1][j], c * ny - s * nz, s * ny + c * nz)
    }
    for (const attr of [position, normal]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(3 * start, 3 * count)
      attr.needsUpdate = true
    }
  }
}
