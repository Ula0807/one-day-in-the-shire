import * as T from 'three'
import { basket, barrel, frameLamp } from './goods.js'
import { smoke } from './atmosphere.js'
import { height } from './terrain.js'
const wood = 0x947455,
  oak = 0xc09974,
  brass = 0xffc24d
export const homes = [
  [-5, 1, 0.48, 0x317a5c],
  [5, -2, -0.54, 0xad4030],
  [-11, -10, 0.7, 0x476483],
  [12, -12, -0.72, 0xd99029],
  [9, 15, -2.14, 0x704770],
  [0, -14, 0, 0x803520, true],
]
export function house(
  b,
  obstacles,
  shade,
  [x, z, a, paint, pub],
  plants,
  scene,
) {
  const { frame, put, stick, rand, pick } = b
  const y = height(x, z) - 0.1,
    w = pub ? 4.6 : 3.58,
    h = pub ? 3.55 : 2.88 + Math.sin(x) * 0.13
  const local = (u, v) => [
    x + Math.cos(a) * u + Math.sin(a) * v,
    z - Math.sin(a) * u + Math.cos(a) * v,
  ]
  frame(x, y, z, a)
  for (let u = -w + 0.36; u < w; u += 0.45) {
    const [px, pz] = local(u, 0)
    obstacles.add(px, pz, 0.44, true)
    shade(px, pz, 1.15)
  }
  obstacles.add(...local(0, -w * 0.46), w * 0.79, true)
  for (let i = 0; i < 15; i++) {
    const t = (Math.PI * i) / 14
    obstacles.add(
      ...local((w - 0.5) * Math.cos(t), -(w - 0.45) * Math.sin(t)),
      0.63,
      true,
    )
  }
  put('turf', 0xb5c56a, 0, -0.05, 0, w, h, w)
  put('turf', 0x658732, 0, -0.03, 0, w, 1.25, w, Math.PI, Math.PI)
  put(
    'disc',
    pick([0xfff9e3, 0xffeee0, 0xfffde3]),
    0,
    -0.05,
    0.01,
    w - 0.1,
    h - 0.14,
    1,
  )
  put('arch', 0xf3e9d8, 0, -0.05, 0.06, w - 0.24, h - 0.21, 1)
  put('sod', 0xacba5e, 0, 0, 0.03, w, h, 0.95)
  // Tufts on the dome follow its ellipsoidal surface, including the front lip.
  for (let i = 0; i < 195; i++) {
    const t = rand() * Math.PI,
      depth = i < 85 ? -0.035 : rand() * 0.94,
      scale = Math.sqrt(1 - depth * depth)
    const [px, pz] = local(w * Math.cos(t) * scale, -depth * w)
    const py = y + h * Math.sin(t) * scale
    plants.spray(
      1,
      px,
      py + (i < 85 ? 0.055 : -0.11),
      pz,
      0.52 + rand() * 0.57,
      0.21 + rand() * 0.28,
      0xd1d68a,
      a + rand() * 0.9,
    )
    if (i < 58) {
      plants.spray(0, px, py - 0.19, pz + 0.045, 0.55, 0.49, 0xacc988, a + 0.1)
      if (i % 4 === 0)
        plants.spray(3, px, py + 0.045, pz, 0.33, 0.23, 0xffedcc, a)
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const [u, v] = local(s * (2.5 + 0.45 * i), 0.76 + rand() * 0.43)
      const bottom = height(u, v)
      plants.tuft(2, u, bottom - 0.04, v, 1.05, 0.72)
      plants.tuft(x < 0 ? 4 : 5, u, bottom, v, 0.58, 0.87)
    }
  }
  for (let j = 0; j < (x < 0 ? 16 : 9); j++) {
    const t = (x < 0 ? 0.46 : 2.73) + 0.08 * Math.sin(j)
    const [u, v] = local(w * Math.cos(t) * 0.91, 0.32)
    plants.spray(
      0,
      u,
      y + h * Math.sin(t) + 0.06 - j * 0.078,
      v,
      0.45,
      0.51,
      0xb0cb89,
      a,
    )
  }
  const r = pub ? 1.16 : 0.97
  // Individual voussoirs around the timber door frame.
  for (let i = -9; i <= 9; i++) {
    const t = i * 0.19,
      d = r + 0.183,
      keystone = i === 0
    put(
      'masonry',
      i % 3 === 0 ? 0xeedbc0 : 0xfff7dc,
      Math.sin(t) * d,
      r + 0.04 + Math.cos(t) * d,
      0.082,
      0.182 * d,
      keystone ? 0.268 : 0.185,
      0.174,
      0,
      0,
      -t,
    )
  }
  put('plank', wood, 0, r + 0.04, 0.08, r + 0.14, r + 0.14, 1)
  put('door', paint, 0, r + 0.04, 0.105, r, r, 1)
  for (let j = -5; j <= 5; j++) {
    const u = (j * r) / 6
    put(
      'box',
      0x42281b,
      u,
      r + 0.04,
      0.11,
      0.015,
      2 * Math.sqrt(r * r - u * u),
      0.015,
    )
  }
  put('ring', oak, 0, r + 0.04, 0.13, r, r, 1.35)
  put('rim', brass, 0, r + 0.04, 0.125, 0.139, 0.139, 0.3)
  put('knob', brass, 0, r + 0.04, 0.2, 0.1)
  for (const s of [-1, 1]) {
    const u = s * w * 0.59
    put('plank', 0x533523, u, 1.23, 0.08, 0.56, 0.56, 1)
    put('pane', 0xfffcf0, u, 1.23, 0.113, 0.46, 0.46, 1)
    for (const side of [-1, 1])
      put('box', wood, u + side * 0.24, 1.23, 0.158, 0.024, 0.76, 0.045)
    put('ring', oak, u, 1.23, 0.15, 0.51, 0.51, 1.3)
    put('box', wood, u, 1.23, 0.14, 0.064, 0.95, 0.07)
    put('box', wood, u, 1.23, 0.14, 0.95, 0.064, 0.07)
    put('box', oak, u, 0.62, 0.22, 1.25, 0.25, 0.36)
    for (let i = 0; i < 4; i++) {
      const [px, pz] = local(u - 0.45 + 0.3 * i, 0.38)
      plants.spray(0, px, y + 0.66, pz, 0.54, 0.35, 0x98b876, a)
      plants.spray(
        (x < 0 ? 3 : 4) + (i % 2),
        px,
        y + 0.72,
        pz + 0.05,
        0.44,
        0.47,
        0xffffff,
        a,
      )
    }
    for (let j = 0; j < 6; j++) {
      const dx = s * (1.3 + j * 0.405)
      put(
        'rock',
        pick([0xf2e5cb, 0xe6d9cd, 0xbfb5ac]),
        dx,
        0.155,
        0.14,
        0.32,
        0.27,
        0.25,
        rand() * 0.3,
        rand() * 0.28,
      )
    }
    const lx = s * (r + 0.3)
    put('iron', 0x59432b, lx, 1.93, 0.245, 0.051, 0.056, 0.4)
    b.model('lamp-frame', frameLamp, lx, 1.67, 0.38)
    put('lantern', 0xffcc62, lx, 1.67, 0.38, 0.111, 0.134, 0.111)
  }
  for (const dy of [-0.48, 0.48]) {
    const side = x > 0 ? 1 : -1
    put(
      'iron',
      0x352a1e,
      side * r * 0.639,
      r + 0.04 + dy,
      0.143,
      0.4,
      0.066,
      0.048,
    )
    for (const dx of [0.49, 0.72, 0.81])
      put('knob', 0xcda654, dx * r * side, r + 0.04 + dy, 0.178, 0.028)
  }
  // Alternate a bench and a coopered barrel between gardens.
  const side = x < 0 ? -1 : 1
  function furniture(u, v, bench) {
    const [px, pz] = local(u, v),
      bottom = height(px, pz) - y
    shade(px, pz, 1)
    if (bench) {
      const start = obstacles.circles.length
      for (const k of [-1, 1]) {
        put('box', oak, u, bottom + 0.44, v + 0.12 * k, 1.59, 0.094, 0.21)
        put(
          'box',
          oak,
          u,
          bottom + 0.75 + 0.095 * k,
          v - 0.2,
          1.58,
          0.154,
          0.075,
        )
        for (const zOff of [-0.16, 0.16])
          put(
            'box',
            wood,
            u + 0.59 * k,
            bottom + 0.18,
            v + zOff,
            0.11,
            0.59,
            0.109,
          )
        put('box', wood, u + 0.59 * k, bottom + 0.62, v - 0.25, 0.09, 0.63, 0.1)
        obstacles.add(...local(u + 0.39 * k, v), 0.41)
      }
      obstacles.benches.push({
        id: 'seat' + x,
        bench: true,
        x: px,
        z: pz,
        a,
        range: 1.75,
        actions: ['Сесть'],
        parts: obstacles.circles.slice(start),
      })
    } else {
      b.model('oak-barrel', barrel, u, bottom + 0.381, v, 0.855)
      obstacles.add(px, pz, 0.35)
    }
  }
  furniture(side * (pub ? 3.14 : 2.31), pub ? 2.89 : 1.75, x < 0)
  if (pub) furniture(-2.87, 2.88, true)
  else {
    const bx = -side * 1.77,
      bz = 1.02,
      [px, pz] = local(bx, bz),
      base = height(px, pz) - y
    // Preserve the village seed sequence previously used by six apples.
    let angle = 0
    for (let i = 0; i < 6; i++) angle += rand() * 0.1
    b.model('basket', basket, bx, base, bz, 1.14, angle)
    shade(px, pz, 0.53)
  }
  for (let i = 0; i < (x === -5 ? 0 : 3); i++)
    put(
      'ball',
      0xb7a08a,
      0,
      0.09 - i * 0.054,
      0.31 + 0.34 * i,
      1.1 - 0.08 * i,
      0.117,
      0.4,
    )
  const chimney = w * (x < 0 ? 0.47 : -0.44)
  put('stack', 0xfff6e1, chimney, h - 0.08, -1.15, 0.62, 1.93, 0.65)
  put('box', wood, chimney, h + 0.91, -1.15, 0.79, 0.18, 0.81)
  for (const u of [-0.16, 0.16])
    put('post', 0x9d482c, chimney + u, h + 1.14, -1.15, 0.13, 0.36, 0.13)
  const [sx, sz] = local(chimney, -1.15)
  smoke(scene, sx, y + h + 1.25, sz)
  if (pub) {
    // A deep timber porch with a pitched roof and painted dragon sign.
    for (const s of [-1, 1]) {
      put('box', 0x823b25, s * 2.15, 3.15, 0.8, 4.62, 0.24, 3, 0, 0, -s * 0.29)
      stick(wood, [0, 3.85, 2.24], [s * 4.38, 2.55, 2.24], 0.16)
      for (const u of [1.65, 3.74]) {
        stick(wood, [u * s, -0.6, 2], [u * s, 2.76, 2], 0.14)
        obstacles.add(...local(u * s, 2), 0.2, true)
      }
    }
    for (let j = -4; j <= 4; j++) {
      if (Math.abs(j) < 3) continue
      put('box', wood, j * 0.91, 2.39, 2, 0.091, 0.66, 0.147)
      put('box', oak, j * 0.91, 2.02, 2, 0.95, 0.097, 0.141)
    }
    put('box', wood, 0, 2.74, 2, 8.2, 0.23, 0.23)
    put('box', oak, 0, 3.15, 2.3, 2.39, 0.83, 0.15)
    for (const s of [-1, 1]) {
      put('iron', 0x563925, s * 1.12, 3.22, 2.385, 0.062, 0.957, 0.054)
      for (const j of [-1, 1])
        put('knob', brass, s * 1.12, 3.15 + j * 0.31, 2.417, 0.036)
    }
    const sign = new T.Mesh(
      new T.PlaneGeometry(2.15, 0.728),
      new T.MeshLambertMaterial({ map: signArt() }),
    )
    sign.position.set(x, y + 3.15, z + 2.38)
    scene.add(sign)
  }
  frame()
}

function signArt() {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 176
  const g = c.getContext('2d')
  g.fillStyle = '#19422a'
  g.fillRect(0, 0, 512, 176)
  for (let i = 0; i < 80; i++) {
    g.fillStyle = i % 3 ? '#3d66333d' : '#1206032f'
    g.fillRect((i * 67) % 400, (i * 43) % 176, 100 + i, 1 + (i % 3))
  }
  g.strokeStyle = g.fillStyle = '#ffda79'
  g.lineWidth = 4
  g.strokeRect(7, 7, 498, 162)
  g.font = 'bold 46px Georgia, serif'
  g.textAlign = 'center'
  g.fillText('Зелёный дракон', 316, 105, 347)
  g.fill(
    new Path2D(
      'M116 149 Q91 113 103 83 L117 92 L132 90 L136 72 L113 57 L115 46 L94 47 L64 21 L70 46 L44 38 L58 60 L33 56 L49 72 L26 86 L48 86 L30 110 L55 105 Q52 148 116 149 M99 59 L113 68 L100 67Z',
    ),
    'evenodd',
  )
  g.fillStyle = '#376936'
  g.fill(new Path2D('M89 66 Q30 127 105 141 Q71 123 89 66'))
  g.strokeRect(160, 43, 313, 1)
  g.strokeRect(160, 131, 313, 1)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}
