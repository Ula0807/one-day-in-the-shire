import { soil } from './materials.js'
import * as T from 'three'
export const pond = [10, 4]
function meadowHeight(x, z) {
  const r = Math.hypot(x, z)
  const meadow =
    0.3 * Math.sin(0.28 * x + 0.13 * z) +
    0.27 * Math.cos(0.32 * z) +
    0.16 * Math.sin(0.53 * x - 0.19 * z) +
    0.047 * Math.sin(x * 1.7 + z * 0.87) * Math.cos(1.47 * z) +
    0.011 * Math.sin(x * 3.35 - z * 2.7)
  const radius = Math.hypot(x - 10, z - 4)
  const bank = T.MathUtils.smoothstep(radius, 3.8, 5.6)
  return (
    bank * (meadow + 0.4) +
    (1 - bank) * Math.max(-0.3, (radius - 3.63) * 0.44 - 0.04) +
    T.MathUtils.smoothstep(r, 17, 38) *
      (3 + 2 * Math.cos(0.35 * x) * Math.sin(0.21 * z) + Math.sin(0.43 * z))
  )
}
const foundations = [
  [-5, 1],
  [5, -2],
  [-11, -10],
  [12, -12],
  [9, 15],
  [0, -14],
].map(([x, z]) => [x, z, meadowHeight(x, z)])
export function height(x, z) {
  let h = meadowHeight(x, z)
  for (const [u, v, y] of foundations) {
    const d = (x - u) ** 2 + (z - v) ** 2
    if (d < 25) h = T.MathUtils.lerp(y, h, T.MathUtils.smoothstep(d, 6, 25))
  }
  return h
}
const routes = [
  [
    [-4, 25],
    [1, 17],
    [0, 9],
    [-0.65, 5],
    [0, 2],
    [1, 0],
    [0.5, -5],
    [-1, -9],
    [0, -14],
  ],
  [
    [-0.6, 5],
    [-2, 3],
    [-5, 1],
  ],
  [
    [0.9, -1],
    [3, -0.6],
    [5, -2],
  ],
  [
    [0, -8],
    [-6, -7],
    [-11, -10],
  ],
  [
    [0, -9],
    [6, -10],
    [12, -12],
  ],
  [
    [0, 12],
    [4, 14],
    [9, 15],
  ],
  [
    [-2, 3],
    [-7, 5],
    [-10, 9],
    [-12, 16],
  ],
  [
    [1, 1],
    [4, 2],
    [6.5, 4],
  ],
]
export function ground(scene, rand) {
  const map = document.createElement('canvas'),
    size = 1024
  map.width = map.height = size
  const c = map.getContext('2d'),
    scale = size / 80
  c.translate(size / 2, size / 2)
  c.scale(scale, scale)
  c.fillStyle = '#00ff92'
  c.fillRect(-40, -40, 80, 80)
  for (let i = 0; i < 3700; i++) {
    c.fillStyle = i % 2 ? '#00ff0055' : '#00ffff55'
    c.beginPath()
    c.arc(rand() * 80 - 40, rand() * 80 - 40, 0.15 + rand() * 1.55, 0, 7)
    c.fill()
  }
  c.lineCap = c.lineJoin = 'round'
  const paths = routes.map((points) =>
    new T.CatmullRomCurve3(
      points.map(([x, z]) => new T.Vector3(x, 0, z)),
    ).getPoints(128),
  )
  for (const [width, col] of [
    [1.32, '#28ff90'],
    [1.16, '#77ff90'],
    [1.04, '#ccff90'],
    [0.82, '#ffff90'],
  ]) {
    paths.forEach((ps, i) => {
      c.beginPath()
      for (const p of ps) c.lineTo(p.x + rand() * 0.16, p.z + rand() * 0.18)
      c.lineWidth = width * (i ? 1.32 : 2.35)
      c.strokeStyle = col
      c.stroke()
    })
  }
  const pixels = c.getImageData(0, 0, size, size).data
  // Keep the original painted path test for footsteps without retaining the
  // full RGBA readback for the lifetime of the game.
  const pathMask = new Uint8Array((size * size) / 8)
  for (let i = 0; i < size * size; i++)
    if (pixels[4 * i] > 144) pathMask[i >> 3] |= 1 << (i & 7)
  const onPath = (x, z) => {
    const i = Math.floor((z + 40) * scale) * size + Math.floor((x + 40) * scale)
    return Boolean(pathMask[i >> 3] & (1 << (i & 7)))
  }
  function shade(x, z, r) {
    const g = c.createRadialGradient(x, z, 0, x, z, r)
    g.addColorStop(0, '#001908ba')
    g.addColorStop(1, '#00000000')
    c.fillStyle = g
    c.fillRect(x - r, z - r, r * 2, r * 2)
  }
  const geo = new T.PlaneGeometry(80, 80, 144, 144).rotateX(-Math.PI / 2)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
  geo.computeVertexNormals()
  const texture = new T.CanvasTexture(map)
  texture.colorSpace = T.NoColorSpace
  texture.anisotropy = 4
  const land = new T.Mesh(geo, soil(texture))
  land.receiveShadow = true
  scene.add(land)
  return { onPath, shade }
}
