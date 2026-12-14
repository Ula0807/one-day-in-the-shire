import * as T from 'three'
import { builder } from './geometry.js'
import { height, ground, pond } from './terrain.js'
import { house, homes } from './houses.js'
import { Obstacles } from './collisions.js'

export function world(scene) {
  const b = builder(scene),
    { put, stick, rand, pick, finish } = b
  const obstacles = new Obstacles()
  const { onPath, shade } = ground(scene, rand)
  homes.forEach((data) => house(b, obstacles, shade, data))
  const greens = [0x638d2c, 0x457c35, 0x84a937, 0x95ac33, 0x517d24]
  const flowers = [0xfff7dc, 0xfab820, 0xee6654, 0xba8ced]
  function bush(x, z, r) {
    const y = height(x, z)
    put('leaf', pick(greens), x, y + 0.32 * r, z, r, 0.79 * r, r)
    shade(x, z, r * 1.52)
  }
  function tree(x, z, s, apple = false) {
    const y = height(x, z)
    const far = Math.hypot(x, z) > 25
    const bark = 0x663e26
    obstacles.add(x, z, 0.26 * s, true)
    shade(x, z, 2.1 * s)
    stick(bark, [x, y - 0.25, z], [x + 0.12 * s, y + s * 2.7, z], 0.22 * s)
    const palette = pick([
      [0x356633, 0x598632, 0x83a533],
      [0x597928, 0x91aa29, 0xb6c438],
      [0x285e3e, 0x518537, 0x7ca636],
    ])
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4,
        r = j === 6 ? 0 : s * (0.88 + rand() * 0.45)
      const px = x + r * Math.sin(a),
        pz = z + r * Math.cos(a),
        py = y + s * (j === 6 ? 4.21 : 2.6 + rand())
      stick(bark, [x, y + 1.24 * s, z], [px, py, pz], s * 0.127)
      put(
        far ? 'bud' : 'leaf',
        palette[0],
        px,
        py,
        pz,
        1.22 * s,
        0.94 * s,
        1.11 * s,
      )
      for (let k = 0; k < 5; k++) {
        const t = k * 1.257,
          xx = px + 0.72 * s * Math.sin(t),
          zz = pz + 0.72 * s * Math.cos(t)
        const offset = 0.26 + rand() * 0.38
        if (!far)
          put(
            'leaf',
            palette[(k % 2) + 1],
            xx,
            py + s * offset,
            zz,
            0.77 * s,
            0.79 * s,
            0.79 * s,
          )
        if (apple)
          put(
            'ball',
            0xc73419,
            xx + 0.4 * Math.sin(t),
            py - 0.31,
            zz + 0.4 * Math.cos(t),
            0.13,
          )
      }
    }
  }
  function fence(x, z, u, v, count) {
    let last
    for (let j = 0; j <= count; j++) {
      const px = x + ((u - x) * j) / count,
        pz = z + ((v - z) * j) / count,
        y = height(px, pz)
      put(
        'log',
        0x94552c,
        px,
        y + 0.42,
        pz,
        0.112,
        0.99 + rand() * 0.17,
        0.112,
        0,
        rand(),
        rand() * 0.13,
      )
      shade(px, pz, 0.55)
      if (last) {
        const [a, h, c] = last
        for (const dy of [0.31, 0.71])
          stick(0xad6d39, [a, h + dy, c], [px, y + dy, pz], 0.078)
        for (let i = 0; i < 5; i++)
          obstacles.add(px + ((a - px) * i) / 4, pz + ((c - pz) * i) / 4, 0.125)
      }
      last = [px, y, pz]
    }
  }
  fence(-2.2, 6, -3.6, 10, 3)
  fence(-3.6, 10, -8, 12, 3)
  fence(-9, 3, -6.8, 3.8, 2)
  fence(2.6, 4.1, 3.7, 8.6, 3)
  fence(6.6, 0.1, 10, -1, 3)
  fence(12, -1, 15, -5, 3)
  fence(-8, -5, -5, -6, 2)
  fence(3, -9, 7, -8, 3)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) tree(-6 - i * 4, 7 + j * 4 + rand(), 0.94, true)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 10; j++) {
      const x = 12 + i * 0.78,
        z = -2 - j * 0.52,
        y = height(x, z)
      put('leaf', 0x83532f, x, y, z, 0.44, 0.14, 0.45)
      put('leaf', i % 2 ? 0xe98423 : 0x469839, x, y + 0.2, z, 0.24, 0.21, 0.23)
      for (let k = -1; k <= 1; k++)
        put(
          'bud',
          0x7db940,
          x + 0.13 * k,
          y + 0.34,
          z,
          0.132,
          0.23,
          0.14,
          0,
          0,
          -k * 0.68,
        )
    }
  const water = new T.Mesh(
    new T.CircleGeometry(3.84, 64),
    new T.MeshPhongMaterial({ color: 0x47acb4, shininess: 28 }),
  )
  water.rotation.x = -Math.PI / 2
  water.position.set(10, -0.04, 4)
  scene.add(water)
  obstacles.add(...pond, 3.84)
  for (let i = 0; i < 69; i++) {
    const a = rand() * 6.28,
      r = 3.63 + rand() * 0.5,
      x = 10 + r * Math.cos(a),
      z = 4 + r * Math.sin(a)
    put(
      'leaf',
      pick([0x8e876f, 0xa9a080, 0x797763]),
      x,
      height(x, z),
      z,
      0.14 + rand() * 0.28,
      0.2,
      0.29,
    )
    put(
      'ball',
      0xa2e1cc,
      10 + Math.cos(a) * r * 0.77,
      -0.032,
      4 + Math.sin(a) * r * 0.8,
      0.08 + rand() * 0.27,
      0.009,
      0.027,
    )
    if (i % 3 === 0)
      put(
        'post',
        0x69a23a,
        10 + Math.cos(a) * 3,
        -0.03,
        4 + Math.sin(a) * 3,
        0.22,
        0.02,
        0.22,
      )
  }
  for (const p of [
    [-9, 1, 1.6],
    [9, -4, 1.46],
    [5, 10, 1.44],
    [-5, -10, 1.05],
    [6, -13, 1.15],
    [-15, 0, 1.73],
  ])
    tree(...p)
  for (let i = 0; i < 82; i++) {
    const t = i * 2.4,
      r = 19 + rand() * 15,
      x = r * Math.sin(t),
      z = r * Math.cos(t)
    if (obstacles.clear(x, z, 1.45) && !onPath(x, z))
      tree(x, z, 0.65 + rand() * 0.88)
  }
  for (let i = 0; i < 40; i++) {
    const t = i * 2.4,
      r = 46 + rand() * 17
    put(
      'ball',
      pick([0x589260, 0x708c56, 0x57867a]),
      r * Math.cos(t),
      -4,
      r * Math.sin(t),
      14,
      11 + rand() * 10,
      15,
    )
    if (i % 2 === 0)
      for (let k = -2; k <= 2; k++)
        put(
          'ball',
          0xfffdf5,
          36 * Math.cos(t) + k * 2,
          9 + (i % 9),
          36 * Math.sin(t),
          3,
          1 + rand() * 1.6,
          3,
        )
  }
  for (let i = 0; i < 390; i++) {
    const x = rand() * 48 - 24,
      z = rand() * 48 - 24
    if (
      !onPath(x, z) &&
      obstacles.clear(x, z, 0.75) &&
      Math.hypot(x, z - 8) > 3
    ) {
      const r = 0.28 + rand() * 0.54
      if (Math.abs(x) > 7 || z < -4 || z > 12) bush(x, z, r)
      else rand()
    }
  }
  for (let i = 0; i < 23500; i++) {
    const x = rand() * 40 - 20,
      z = rand() * 40 - 20,
      y = height(x, z)
    if (onPath(x, z)) {
      if (rand() < 0.15)
        put(
          'bud',
          pick([0xb78a58, 0xf5d094]),
          x,
          y + 0.009,
          z,
          0.038 + rand() * 0.07,
          0.02,
          0.045,
        )
    } else if (y > 0) {
      put(
        'grass',
        pick(greens),
        x,
        y - 0.02,
        z,
        0.043,
        0.08 + rand() * 0.17,
        0.05,
        0,
        rand() * 6,
      )
      if (i % 27 === 0) {
        const color = pick(flowers)
        for (let j = 0; j < 6; j++) {
          const u = x + rand() * 0.6,
            v = z + rand() * 0.6,
            h = height(u, v),
            s = 0.16 + rand() * 0.23
          put('grass', 0x4c7925, u, h, v, 0.042, s, 0.04)
          put('bud', color, u, h + s, v, 0.067, 0.053, 0.064)
        }
      }
    }
  }
  finish()
  return obstacles
}
