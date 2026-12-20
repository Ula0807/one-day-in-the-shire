import * as T from 'three'
const { cos, sin, PI } = Math
const tau = 2 * PI
const v = (x, y, z) => new T.Vector3(x, y, z)

// The hairline follows the forehead, temples and nape. Angles start
// at the crown, with azimuth zero pointing toward the face.
export function ringlets(head, style) {
  const { part, fringe, volume, lift, twist, seed } = style
  const line = (a) =>
    fringe +
    0.67 * T.MathUtils.smoothstep(1 - cos(a), 0.18, 1) +
    0.62 * T.MathUtils.smoothstep(1 - cos(a), 1, 1.98) +
    0.046 * sin(a * 5 + seed) +
    0.053 * sin(a * 3 + part)
  const scalp = (a, u, d) =>
    v(
      (279 + d) * sin(u) * sin(a),
      17 + (323 + lift + d) * cos(u),
      -10 + (274 + d) * sin(u) * cos(a),
    )
  const pos = [],
    uv = [],
    color = [],
    index = [],
    normals = []
  function add(p, x, y, shade) {
    pos.push(p.x / 1000, p.y / 1000, p.z / 1000)
    uv.push(1 + x / 1024, 1 - y / 1024)
    color.push(shade, shade, shade)
  }
  function sew(k, l, n) {
    index.push(k, l, k + n, l, l + n, k + n)
  }
  function finish() {
    const geo = new T.BufferGeometry()
    for (const [name, data, size] of [
      ['position', pos, 3],
      ['uv', uv, 2],
      ['color', color, 3],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(data, size))
    geo.setIndex(index.slice())
    geo.computeVertexNormals()
    if (normals.length)
      geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    head.geometry(geo)
    pos.length = uv.length = color.length = index.length = 0
  }
  const n = 42,
    rings = 9
  add(scalp(0, 0, 0), 810, 45, 0.68)
  for (let j = 1; j <= rings; j++)
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        t = j / rings,
        u = Math.max(0.97, line(a)) * t
      add(
        scalp(a, u, 8 * sin(u) ** 2 + 3 * sin(12 * a + t * 7) * sin(u)),
        798 + 38 * cos(11 * a),
        26 + t * 572,
        0.62 - 0.2 * t,
      )
      const k = 1 + (j - 1) * n + i,
        l = 1 + (j - 1) * n + ((i + 1) % n)
      if (j === 1) index.push(0, k, l)
      else index.push(k - n, k, l, l, l - n, k - n)
    }
  const c = pos.length / 3
  add(v(0, 20, 0), 810, 600, 0.42)
  for (let i = 0; i < n; i++) index.push(c, c - n + ((i + 1) % n), c - n + i)
  finish()

  // Sweep a tapered, lenticular section along an S bend ending in a curl.
  // Keep one wide face exposed for the painted highlights.
  let ordinal = 0
  function curl(guide, width, depth, steps, light) {
    const offset = pos.length / 3,
      sides = 6
    // Round the guide through tight bends without moving either end.
    const rounded = [guide[0]]
    for (let i = 1; i < guide.length; i++) {
      const a = guide[i - 1],
        b = guide[i]
      rounded.push(a.clone().lerp(b, 0.23), a.clone().lerp(b, 0.77))
    }
    rounded.push(guide.at(-1))
    const path = new T.CatmullRomCurve3(rounded)
    const phase = ++ordinal * 2.39 + seed
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        p = path.getPoint(t),
        axis = path
          .getPoint(Math.min(1, t + 0.043))
          .sub(path.getPoint(Math.max(0, t - 0.043)))
          .normalize()
      const across = p
        .clone()
        .sub(v(0, 17, -10))
        .cross(axis)
        .normalize()
      const normal = axis.clone().cross(across).normalize()
      const fullness =
        0.015 +
        0.985 *
          Math.pow(sin(PI * t), 0.56) *
          (1 - 0.84 * T.MathUtils.smoothstep(t, 0.49, 1))
      const shade =
        light * (0.95 + 0.13 * sin(phase)) * (0.65 + 0.46 * sin(PI * t))
      for (let i = 0; i < sides; i++) {
        const a = [0, 0.24, 0.49, 0.74, 1, 1.5][i] * PI,
          b = cos(a)
        const smooth = across
          .clone()
          .multiplyScalar(0.82 * b)
          .addScaledVector(normal, sin(a))
          .addScaledVector(axis, (t - 0.38) * 0.72)
          .normalize()
        normals.push(...smooth.toArray())
        const q = p
          .clone()
          .addScaledVector(across, width * fullness * b)
          .addScaledVector(normal, depth * fullness * sin(a) * (1 + 0.18 * b))
        add(
          q,
          851 + b * 151,
          28 + 533 * t + 17 * sin(phase + t * 9) + 19 * b * b,
          shade * (1 + 0.046 * sin(7 * b + phase + 3 * t)),
        )
        if (j)
          sew(
            offset + (j - 1) * sides + i,
            offset + (j - 1) * sides + ((i + 1) % sides),
            sides,
          )
      }
    }
    const end = offset + steps * sides
    for (let i = 1; i < sides - 1; i++)
      index.push(offset, offset + i + 1, offset + i, end, end + i, end + i + 1)
  }
  // Each tier overlaps the one below it. Lower locks stop short of the ears.
  for (const [tier, count] of [
    [2, 17],
    [1, 15],
    [0, 10],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.28 * tier) * tau) / count,
        phase = i * 2.43 + seed + tier * 1.72
      const front = cos(a) > 0.58
      if (tier === 2 && front) continue
      const sign = sin(a - part) > 0 ? 1 : -1
      const bend = sign * (0.21 + 0.165 * sin(phase)),
        flip = sin(phase) > -0.4 ? sign : -sign
      const end =
        tier === 0
          ? 0.97 + 0.08 * cos(phase)
          : line(a) +
            (tier === 2 ? 0.18 : front ? 0.08 : -0.29) +
            0.095 * sin(phase)
      const start = tier === 0 ? 0.02 : Math.max(0.24, end - 1.08)
      const r = volume * (1 + 0.11 * cos(phase))
      const root = scalp(a - bend * 2, start, -28)
      if (!tier) root.x += part * 96
      const guide = [
        root,
        scalp(a - bend * 1.42, start + (end - start) * 0.3, 12 * r),
        scalp(a - bend * 0.86, end - 0.46, 34 * r),
        scalp(a + flip * 0.018, end - 0.28, 43 * r),
        scalp(a + flip * 0.145 * twist, end - 0.105, 41 * r),
        scalp(a, end, 42 * r),
        scalp(a - flip * 0.128 * twist, end - 0.05, 48 * r),
        scalp(a - flip * 0.11 * twist, end - 0.16, 31 * r),
      ]
      curl(
        guide,
        (tier === 0 ? 78 : 66) * r,
        (tier === 0 ? 44 : 39) * r,
        tier === 0 ? 14 : front ? 18 : 16,
        tier === 2 ? 0.89 : 1,
      )
    }
  }
  // Break the radial pattern over the part and the occiput.
  const d = part < 0 ? 1 : -1
  curl(
    [
      [-167, 230, -54],
      [-132, 334, -70],
      [-28, 363, -45],
      [65, 358, -32],
      [119, 327, 1],
      [98, 307, 37],
    ].map(([x, y, z]) => v(x * d, y + lift, z)),
    81,
    38,
    12,
    1,
  )
  curl(
    [
      [-75, 140, -180],
      [-53, 141, -265],
      [13, 76, -315],
      [66, 8, -314],
      [47, -72, -308],
      [-18, -83, -293],
      [-41, -51, -291],
    ].map(([x, y, z]) => v(x * d, y, z)),
    66,
    36,
    13,
    0.93,
  )
  if (style.temples)
    for (const side of [-1, 1]) {
      const points = [
        [174, 185, 101],
        [245, 195, 169],
        [301, 127, 162],
        [289, 64, 160],
        [241, 37, 174],
        [224, 67, 179],
        [252, 104, 155],
      ]
      curl(
        points.map(([x, y, z]) => v(x * side, y + side * 13, z)),
        48 * style.temples,
        34,
        14,
        1.02,
      )
    }
  for (const [points, width] of style.forelocks)
    curl(
      points.map((p) => v(...p)),
      width,
      width * 0.64,
      15,
      1.06,
    )
  finish()
}
