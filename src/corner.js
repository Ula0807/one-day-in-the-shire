import { paintUV, boards, steel, carved } from './finishes.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { tint, combine, arc, finish, sides } from './craft.js'
import { block, disc, bead, rim } from './goods.js'
import { height } from './terrain.js'

export const corner = { x: -4.85, z: 21.6, a: Math.PI - 0.19 }
const walnut = 0x844328,
  oak = 0xb36a37,
  brass = 0xe5ab56,
  dark = 0x452619
function plank(color, x, y, z, w, h, d, r = 0.016, tile = 1) {
  const geo = mergeVertices(new RoundedBoxGeometry(h, w, d, 1, r))
  return tint(geo, color, tile)
    .rotateZ(Math.PI / 2)
    .translate(x, y, z)
}

export function receiver() {
  const parts = [
    plank(walnut, 0, 0.172, 0, 0.49, 0.316, 0.216, 0.047),
    plank(dark, 0, 0.176, 0.107, 0.459, 0.278, 0.021, 0.01),
    plank(oak, 0, 0.176, 0.116, 0.44, 0.261, 0.017, 0.007),
    plank(0xc79559, -0.083, 0.177, 0.127, 0.237, 0.221, 0.011, 0.005, 3),
    block(dark, 0.127, 0.227, 0.129, 0.15, 0.082, 0.009),
    block(0xf5c776, 0.127, 0.227, 0.135, 0.134, 0.061, 0.006),
    block(0x814829, 0.126, 0.216, 0.139, 0.129, 0.003, 0.003),
    block(0x9b2914, 0.109, 0.226, 0.141, 0.005, 0.056, 0.003),
    arc(
      [
        [-0.125, 0.325, 0],
        [-0.089, 0.38, 0],
        [0.089, 0.38, 0],
        [0.125, 0.325, 0],
      ],
      0.012,
      dark,
      12,
      6,
    ),
  ]
  for (let j = 0; j < 13; j++)
    parts.push(
      block(
        0x6a462b,
        0.067 + j * 0.01,
        0.24,
        0.14,
        0.003,
        j % 3 ? 0.012 : 0.024,
        0.002,
      ),
    )
  for (let i = -2; i <= 2; i++)
    parts.push(
      plank(
        walnut,
        -0.083,
        0.177 + i * 0.04,
        0.136,
        0.247,
        0.012,
        0.013,
        0.005,
      ),
    )
  for (const s of sides) {
    const x = 0.127 + 0.043 * s
    parts.push(
      block(dark, s * 0.17, 0.011, 0, 0.061, 0.022, 0.159),
      bead(brass, 0.126 * s, 0.33, 0, 0.024, 0.009, 0.021),
      rim(brass, 0, 0.031, 0.005)
        .rotateX(Math.PI / 2)
        .translate(x, 0.128, 0.14),
      disc(dark, 0, 0.027, 0.031, 16)
        .rotateX(Math.PI / 2)
        .translate(x, 0.128, 0.149),
      disc(brass, 0, 0.019, 0.005, 16)
        .rotateX(Math.PI / 2)
        .translate(x, 0.128, 0.166),
      block(dark, x, 0.14, 0.169, 0.003, 0.012, 0.002),
    )
  }
  return combine(parts)
}

export function seat() {
  const parts = [plank(walnut, 0, 0.316, 0, 1.94, 0.104, 0.125)]
  for (const s of sides) {
    parts.push(plank(oak, 0, 0.435, 0.145 * s, 2.24, 0.104, 0.28, 0.022))
    for (const z of [-0.186, 0.186]) {
      const post = plank(walnut, 0, 0.115, z, 0.125, 0.57, 0.126)
      parts.push(post.rotateZ(s * 0.12).translate(0.869 * s, 0, 0))
    }
    parts.push(
      plank(walnut, 0.869 * s, 0.347, 0, 0.13, 0.084, 0.524),
      plank(
        walnut,
        0.869 * s,
        0.719,
        -0.287,
        0.105,
        0.719,
        0.095,
        0.023,
      ).rotateX(-0.091),
    )
    const back = plank(
      s > 0 ? oak : 0xa0582f,
      0,
      0,
      0,
      2.17,
      0.179,
      0.079,
      0.03,
    )
    const p = back.attributes.position
    for (let i = 0; i < p.count; i++)
      p.setY(i, p.getY(i) + 0.053 * Math.cos(p.getX(i) * 2.65))
    parts.push(back.translate(0, 0.807 + 0.104 * s, -0.215 - 0.012 * s))
    for (const x of [-0.869, 0.869])
      parts.push(
        bead(
          brass,
          x,
          0.77 + 0.104 * s,
          -0.173 - 0.012 * s,
          0.022,
          0.022,
          0.01,
        ),
      )
  }
  for (const s of sides) {
    parts.push(
      arc(
        [
          [0, 0.927, -0.154],
          [0.119 * s, 0.978, -0.161],
          [0.231 * s, 0.928, -0.172],
          [0.35 * s, 0.944, -0.178],
        ],
        0.008,
        brass,
        9,
        4,
      ),
    )
  }
  // The seat planks are built upright and then bent. Restore their
  // original long axis, sampling a different strip for each slat.
  parts.forEach((g, j) => {
    const uv = g.attributes.uv
    const wood = uv.getX(0) > 0.5
    for (let i = 0; i < uv.count; i++) {
      const u = (uv.getX(i) - 0.509) / 0.482,
        v = (uv.getY(i) - 0.509) / 0.482
      if (wood)
        paintUV(uv, i, boards, (0.5 + (j % 8) + 0.78 * (u - 0.5)) / 8, v)
      else paintUV(uv, i, steel, 0.41, 0.76)
    }
  })
  const seat = combine(parts)
  seat.userData.carved = true
  return seat
}

export function quietCorner(scene, obstacles, shade) {
  const { x, z, a } = corner
  const root = new T.Group()
  root.name = 'Лавочка на краю Шира'
  root.position.set(x, height(x, z), z)
  root.rotation.y = a
  const bench = new T.Mesh(seat(), carved),
    radio = new T.Mesh(receiver(), finish)
  radio.name = 'radio'
  radio.position.set(0.785, 0.487, 0.043)
  root.add(bench, radio)
  bench.castShadow =
    bench.receiveShadow =
    radio.castShadow =
    radio.receiveShadow =
      true
  scene.add(root)
  const start = obstacles.circles.length
  for (const u of [-0.79, 0, 0.79]) {
    const px = x + Math.cos(a) * u,
      pz = z - Math.sin(a) * u
    obstacles.add(px, pz, 0.411)
    shade(px, pz, 0.91)
  }
  obstacles.benches.push({
    ...corner,
    id: 'quiet',
    bench: true,
    range: 1.88,
    actions: ['Сесть', 'Включить радио'],
    parts: obstacles.circles.slice(start),
  })
}
