import * as T from 'three'
import { height } from './terrain.js'
import { clock, wind } from './materials.js'
const { cos, sin, PI, hypot } = Math
const tau = 2 * PI
const smooth = T.MathUtils.smoothstep
const V = T.Vector3

// Use the actual triangles of the ground plane for small stones and root collars.
export function surface(x, z) {
  const d = 80 / 144
  const u = Math.floor(x / d) * d,
    v = Math.floor(z / d) * d
  const a = (x - u) / d,
    b = (z - v) / d
  return a + b < 1
    ? height(u, v) * (1 - a - b) + height(u + d, v) * a + height(u, v + d) * b
    : height(u + d, v + d) * (a + b - 1) +
        height(u + d, v) * (1 - b) +
        height(u, v + d) * (1 - a)
}
export function bankArea(x, z) {
  return Math.max(
    1 - smooth(hypot((x - 5.22) / 3.18, (z - 3.13) / 3.54), 0.77, 1),
    1 - smooth(hypot(x - 10, z - 4), 4.63, 5.55),
  )
}
export function verge(x, z) {
  if (x > 6.48) return 1
  const t = x - 1,
    q = Math.max(0, x - 3)
  const center = 1 + 0.18 * t + 0.05 * t * t + 0.055 * q * q
  return (
    Math.abs(z - center) / hypot(1, 0.18 + 0.1 * t + 0.11 * q) -
    0.63 +
    0.08 * sin(x * 5 + z * 2) +
    0.045 * sin(z * 9 - x * 3)
  )
}
export function bankGeometry() {
  let seed = 137
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const range = (a, b) => a + (b - a) * rand()
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const direction = (a) => new V(cos(a), 0, sin(a))
  const pos = [],
    rgb = [],
    flex = []
  const groups = [[], [], []]
  let faces = groups[0]
  function vert(p, c, k = 1, w = 0) {
    pos.push(...p)
    rgb.push(c.r * k, c.g * k, c.b * k)
    flex.push(w)
    return flex.length - 1
  }
  // Twist each blade as it rises. Curve and droop are independent so the
  // silhouette varies even among neighbouring shoots of the same clump.
  function blade(base, a, h, span, width, droop, c, segments, light = 1) {
    const out = direction(a)
    const side = direction(a + PI * 0.5 + range(-0.63, 0.63))
    const turn = range(-0.58, 0.58)
    const start = flex.length
    for (let i = 0; i <= segments; i++) {
      const t = i / segments
      const center = base
        .clone()
        .addScaledVector(out, span * (0.22 * t + 0.78 * t * t))
      center.y += h * (t - droop * t * t * t)
      const glow = light * (0.32 + 1.18 * t)
      const sway = h * 0.075 * t * t
      if (i === segments) {
        const id = vert(center, c, glow, sway)
        faces.push(id - 2, id - 1, id)
      } else {
        const r = width * (0.87 + 0.28 * sin(PI * t) - 0.63 * t * t)
        const axis = side.clone().addScaledVector(out, t * turn)
        const left = vert(
          center.clone().addScaledVector(axis, -r),
          c,
          glow * 0.91,
          sway,
        )
        vert(center.clone().addScaledVector(axis, r), c, glow * 1.08, sway)
        if (left > start)
          faces.push(left - 2, left - 1, left, left, left - 1, left + 1)
      }
    }
  }
  function tube(base, end, profile, c, sway = 0, n = 6) {
    const axis = end.clone().sub(base).normalize()
    const right = new V(axis.y, -axis.x, 0).normalize()
    const across = axis.clone().cross(right)
    const start = flex.length
    for (const [t, r, k] of profile) {
      const center = base.clone().lerp(end, t)
      const first = flex.length
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n
        const p = center
          .clone()
          .addScaledVector(right, cos(a) * r)
          .addScaledVector(across, sin(a) * r)
        vert(p, c, k * (0.89 + 0.14 * rand()), sway * t * t)
        if (first > start) {
          const u = first + i,
            v = first + ((i + 1) % n)
          faces.push(u - n, v - n, u, u, v - n, v)
        }
      }
    }
  }
  // Reed beds separated by open water and a gap in front of the path.
  for (const [a0, num] of [
    [2.24, 8],
    [2.49, 10],
    [2.84, 8],
    [3.48, 10],
    [3.76, 8],
    [4.12, 8],
    [4.53, 7],
    [4.86, 6],
    [5.49, 9],
    [5.87, 6],
    [0.26, 6],
    [0.7, 7],
    [1.14, 8],
    [1.84, 8],
  ]) {
    for (let j = 0; j < num; j++) {
      const a = a0 + range(-0.14, 0.14),
        r = range(3.48, 4.02)
      const x = 10 + r * cos(a),
        z = 4 + r * sin(a)
      const p = new V(x, Math.max(-0.16, surface(x, z) - 0.06), z)
      const h = range(0.64, 1.31) * (x > 10 ? 0.78 : 1)
      const green = new T.Color(
        pick([0x80873e, 0x6f8837, 0x87963f, 0x758840, 0x57753c]),
      )
      for (let l = 0; l < 9; l++) {
        const spread = rand()
        const c = l === 0 ? new T.Color(0xb1934c) : green
        blade(
          p,
          rand() * tau,
          h * range(0.73, 1.19),
          h * (0.09 + 0.39 * spread),
          range(0.009, 0.022),
          0.05 + 0.47 * spread,
          c,
          5,
          range(0.94, 1.56),
        )
      }
      if (j % 2) continue
      const end = p
        .clone()
        .addScaledVector(direction(rand() * tau), range(0.105, 0.37))
      end.y += h * 1.26
      const w = range(0.021, 0.034)
      tube(
        p,
        end,
        [
          [0, 0.014, 0.45],
          [0.8, 0.009, 1.13],
          [1.055, 0.003, 1.46],
        ],
        green,
        0.045,
      )
      tube(
        p,
        end,
        [
          [0.756, 0.01, 0.68],
          [0.78, w, 0.82],
          [0.922, w * 0.96, 1.13],
          [0.949, w * 0.61, 1.3],
          [0.955, 0.003, 1.32],
        ],
        new T.Color(pick([0x8b5128, 0x744124, 0x9e6132])),
        0.045,
        9,
      )
    }
  }
  const core = faces.length,
    limits = {}
  // Meadow clumps with lighter, shorter growth in the worn trail margins.
  for (let i = 0; i < 5370; i++) {
    // Boundaries are between complete clumps, never midway through a stem.
    faces = groups[i % 3]
    let x, z
    if (i < 3160) {
      x = range(2.07, 8.35)
      z = range(-0.17, 6.65)
    } else {
      const angle = range(-2.24, 2.24),
        r = range(3.66, 5.53)
      x = 10 + r * cos(angle)
      z = 4 + r * sin(angle)
    }
    const edge = verge(x, z),
      wet = hypot(x - 10, z - 4)
    if (rand() > bankArea(x, z) || wet < 3.64 || edge < -0.22) continue
    const cover = smooth(edge, -0.24, 0.36)
    const tuft =
      0.49 + 0.24 * sin(x * 4.8 - z * 2.1) + 0.27 * cos(7.5 * z + x * 2)
    if (rand() > 0.52 + 0.47 * cover + 0.18 * tuft) continue
    const size = (0.081 + 0.18 * cover + 0.048 * tuft) * range(0.57, 1.36)
    const c = new T.Color(
      pick([0x859240, 0x728530, 0x9d9c46, 0x749338, 0x526d28, 0x698237]),
    )
    if (edge < 0) c.lerp(new T.Color(0xc5ac5c), 0.46)
    const y = surface(x, z)
    const count =
      i < 3160 ? 4 + Math.floor(rand() * 6) : 3 + Math.floor(rand() * 4)
    for (let j = 0; j < count; j++) {
      const a = rand() * tau
      const root = direction(a)
        .multiplyScalar(rand() * 0.069)
        .add(new V(x, y - 0.02, z))
      blade(
        root,
        a,
        size * range(0.59, 1.24),
        size * range(0.2, 0.82),
        range(0.004, 0.009),
        range(0.055, 0.47),
        c,
        2,
        1.03 + 0.49 * tuft,
      )
    }
    if (tuft > 0.44 && rand() < 0.089 && edge > 0.05) {
      const p = new V(x, y - 0.025, z),
        q = p.clone().addScaledVector(direction(rand() * tau), range(0.07, 0.2))
      q.y += size * range(1.34, 2.1)
      tube(
        p,
        q,
        [
          [0, 0.004, 0.5],
          [0.76, 0.003, 1],
          [0.85, 0.012, 1.13],
          [1, 0.001, 1.42],
        ],
        new T.Color(0xe3c579),
        0.034,
        4,
      )
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('sway', new T.Float32BufferAttribute(flex, 1))
  limits.low = groups[0].length
  limits.medium = limits.low + groups[1].length
  g.setIndex(groups.flat())
  g.computeVertexNormals()
  g.computeBoundingSphere()
  g.boundingSphere.radius += 0.2
  g.userData.core = core
  g.userData.limits = limits
  return g
}
export function plantBank(scene, b, shade) {
  const g = bankGeometry()
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = clock
    shader.uniforms.breeze = wind
    shader.vertexShader =
      'attribute float sway; uniform float seconds,breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      transformed.x+=sway*breeze*(.62*sin(seconds*1.68+position.z*2.35)+.26*sin(seconds*2.9+position.x*3.1));
      transformed.z+=sway*breeze*.41*cos(seconds*1.2+position.x*1.4);`,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `#include <normal_fragment_begin>
      // Backlit foliage picks up skylight on both faces.
      normal=normalize(normal+.46*mat3(viewMatrix)*vec3(0.,1.,0.));`,
    )
  }
  const mesh = new T.Mesh(g, mat)
  let budget = g.index.count
  mesh.userData.setBankQuality = (level) => {
    budget = g.userData.limits[level] ?? g.index.count
    g.setDrawRange(0, budget)
  }
  // From across the village only the tall reeds contribute to the silhouette.
  mesh.onBeforeRender = (_, scene, camera) => {
    const distance = g.boundingSphere.distanceToPoint(camera.position)
    const { core, limits } = g.userData
    const cap =
      distance > 17
        ? core
        : distance > 10
          ? limits.low
          : distance > 6
            ? limits.medium
            : budget
    g.setDrawRange(0, Math.min(cap, budget))
  }
  mesh.receiveShadow = true
  mesh.name = 'pond-bank'
  scene.add(mesh)
  let seed = 68
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 720; i++) {
    const x = 2.86 + rand() * 3.51,
      z = 0.5 + rand() * 4.55
    const e = verge(x, z)
    if (e > 0.34 || (e < -0.35 && rand() > 0.21) || x > 5.86) continue
    const y = surface(x, z)
    const r = 0.006 + 0.043 * rand() ** 2
    b.put(
      'bud',
      [0xc5ac88, 0xb5966a, 0x806344, 0x998567, 0x776853][i % 5],
      x,
      y + 0.002,
      z,
      r,
      r * 0.27,
      r * (0.58 + 0.33 * rand()),
      0,
      rand() * tau,
    )
    if (r > 0.02) shade(x, z, r * 2.7)
  }
}
