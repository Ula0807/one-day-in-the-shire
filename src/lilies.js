import * as T from 'three'
import { clock, wind } from './materials.js'
const { cos, sin, PI } = Math
const tau = 2 * PI
// Small families of pads at different stages, with space for reflections.
const beds = [
  [7.9, 3.54, 0.18],
  [8.46, 5.75, 1.3],
  [10.61, 6.51, -1.16],
  [12.35, 4.52, 2.4],
  [11.28, 1.88, 0.75],
  [8.79, 1.89, 2.48],
]
export function lilyGeometry() {
  const pos = [],
    rgb = [],
    idx = []
  function vertex(x, y, z, c, f = 1) {
    const id = pos.length / 3
    pos.push(x, y, z)
    rgb.push(c.r * f, c.g * f, c.b * f)
    return id
  }
  function pad(x, z, r, a, tint) {
    const color = new T.Color(tint)
    const hub = vertex(x, -0.031, z, color, 0.64)
    // Notch at the petiole, raised rim and radial veins.
    for (let i = 0; i <= 36; i++) {
      const t = 0.14 + ((tau - 0.28) * i) / 36,
        b = t + a
      const d = r * (0.94 + 0.07 * sin(3 * b) + 0.024 * cos(5 * t))
      const u = d * cos(b),
        v = 0.91 * d * sin(b)
      const l = i % 3 === 0 ? 1.13 : 0.89
      const m = vertex(
        x + 0.75 * u,
        -0.028 + 0.003 * cos(4 * b),
        z + 0.75 * v,
        color,
        l,
      )
      vertex(
        x + u,
        -0.019 + 0.005 * sin(4 * b) + 0.004 * cos(7 * t),
        z + v,
        color,
        l * 1.24,
      )
      if (i) idx.push(hub, m, m - 2, m - 2, m, m + 1, m - 2, m + 1, m - 1)
    }
  }
  function flower(x, z, r, a) {
    // Outer petals flare out, inner whorl cups the golden centre.
    for (let layer = 0; layer < 3; layer++) {
      const n = [10, 8, 6][layer]
      for (let j = 0; j < n; j++) {
        const angle = a + (j * tau) / n + layer * 0.34
        const reach = r * (1 - 0.23 * layer) * (0.95 + 0.06 * sin(j * 6.8))
        const rise = r * (0.4 + 0.22 * layer + 0.075 * cos(7 * j))
        for (let k = 0; k <= 4; k++) {
          const t = k / 4
          const d = reach * (0.07 + 0.93 * t)
          const w =
            (0.012 + 0.223 * sin(t * PI) ** 0.81) * r * (1 - 0.17 * layer)
          const c = new T.Color(0xe08492).lerp(
            new T.Color(0xfff8eb),
            Math.min(1, t * 1.17 + 0.15 * layer),
          )
          const h = -0.024 + rise * (0.42 * t + 0.58 * t * t)
          for (const side of [-1, 0, 1]) {
            const m = vertex(
              x + d * cos(angle) - side * w * sin(angle),
              h + Math.abs(side) * w * 0.39,
              z + d * sin(angle) + side * w * cos(angle),
              c,
              0.78 + 0.35 * t,
            )
            if (k && side !== -1) idx.push(m - 4, m - 1, m, m - 4, m, m - 3)
          }
        }
      }
    }
    for (let i = 0; i < 16; i++) {
      const t = i * 2.4,
        d = 0.13 * r * Math.sqrt(i / 16)
      const gold = new T.Color(i % 2 ? 0xffbd21 : 0xffe26b)
      const x0 = x + cos(t) * d,
        z0 = z + sin(t) * d
      const m = vertex(x0 - 0.025 * r, -0.003, z0, gold)
      vertex(x0 + 0.025 * r, -0.003, z0, gold)
      vertex(
        x0 + d * cos(t) * 0.5,
        r * (0.42 + 0.04 * sin(t)),
        z0 + d * sin(t) * 0.5,
        gold,
      )
      idx.push(m, m + 1, m + 2)
    }
  }
  beds.forEach(([x, z, a], i) => {
    pad(x, z, 0.212, a + 2.6, 0x557941)
    flower(x, z, 0.149 + 0.022 * sin(i * 3.4), a)
    for (let j = 0; j < 4; j++) {
      const t = a + j * 1.38,
        d = 0.38 + 0.07 * sin(t * 4)
      pad(
        x + d * cos(t),
        z + d * sin(t),
        0.13 + 0.033 * cos(i + j * 3),
        t + 0.7,
        [0x587a36, 0x698b4c, 0x728442, 0x456f4c][j],
      )
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export function lilies(scene) {
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = clock
    shader.uniforms.wind = wind
    shader.vertexShader =
      'uniform float seconds,wind;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      transformed.y+=.003*wind*sin(seconds*1.35+position.x*2.+position.z);`,
      )
  }
  const mesh = new T.Mesh(lilyGeometry(), mat)
  mesh.receiveShadow = true
  mesh.name = 'water-lilies'
  scene.add(mesh)
}
