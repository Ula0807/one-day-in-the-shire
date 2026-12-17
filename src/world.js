import { plantCottages } from './cottagePlants.js'
import { linePaths } from './paths.js'
import { plantShrubs } from './shrubs.js'
import { bankArea, plantBank, surface } from './bank.js'
import { grovePlan } from './groves.js'
import { hillGarden } from './hillGarden.js'
import { corner, quietCorner } from './corner.js'
import { caskSpot } from './relics.js'
import { barrel } from './goods.js'
import { plot, vegetables, mushroom } from './botany.js'
import { flora } from './flora.js'
import { pondWater } from './atmosphere.js'
import { builder } from './geometry.js'
import { height, ground, pond } from './terrain.js'
import { house, homes } from './houses.js'
import { Obstacles } from './collisions.js'

export function world(scene) {
  const b = builder(scene),
    { put, stick, rand, pick, finish } = b
  const obstacles = new Obstacles()
  const { onPath, shade, edge } = ground(scene, rand)
  const plants = flora(scene, b)
  homes.forEach((data) => house(b, obstacles, shade, data, plants, scene))
  const shrubs = []
  function bush(x, z, r) {
    // Leave daylight under the sheep and around the brass key.
    if (Math.hypot(x - 13.3, z - 8.1) < r + 0.4) r *= 0.44
    if (Math.hypot(x - 15.17, z - 4.21) < r + 0.32) {
      r *= 0.53
      z = 3.58
    }
    if (Math.hypot(x - corner.x, z - corner.z) < 1.36 + r) {
      rand()
      rand()
      return
    }
    // Keep the landscape seed stable when omitting bushes from cultivated soil.
    if (x > 11.5 - r && x < 14.77 + r && z > -7.08 - r && z < -1.6 + r) {
      rand()
      rand()
      return
    }
    shrubs.push([x, z, r, rand(), rand()])
  }
  const keepTree = grovePlan(),
    removed = new Set()
  function tree(x, z, s, apple = false) {
    obstacles.add(x, z, 0.26 * s, true)
    // Retain the old exclusion circles until all seeded ground cover is placed.
    const keep = keepTree(x, z, s, apple)
    if (keep) shade(x, z, 2.52 * s)
    else removed.add(obstacles.circles.at(-1))
    if (!keep || (x === -5 && z === -10) || (x === 6 && z === -13)) {
      plants.skipTree(x, z, apple)
    } else plants.tree(x, z, s, apple)
    if (Math.hypot(x, z) > 25) return
    for (let i = 0; i < 9; i++) {
      const u = x + Math.sin(i * 2.4) * (0.55 + rand()),
        v = z + Math.cos(i * 2.4) * (0.55 + rand())
      if (onPath(u, v)) continue
      const h = height(u, v)
      if (i < 6)
        plants.tuft(
          2,
          u,
          h - 0.04,
          v,
          0.49 + rand() * 0.6,
          0.29 + rand() * 0.47,
        )
      else {
        const r = 0.055 + rand() * 0.08
        const cap = pick([0x9a4d25, 0xaa3e1a, 0xd68d55])
        b.model('bolete-' + cap, () => mushroom(cap, true), u, h, v, r * 5)
      }
    }
  }
  // The scatter pass uses the original exclusion line to avoid changing
  // the random stream for the rest of the map. Only the new rail is solid.
  const gardenRails = []
  function fence(x, z, u, v, count, garden = false) {
    let last
    for (let j = 0; j <= count; j++) {
      const px = x + ((u - x) * j) / count,
        pz = z + ((v - z) * j) / count,
        y = height(px, pz)
      put(
        'log',
        0xb7a182,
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
          stick(0xc8ad8e, [a, h + dy, c], [px, y + dy, pz], 0.068)
        for (let i = 0; i < 5; i++) {
          const ax = px + ((a - px) * i) / 4,
            az = pz + ((c - pz) * i) / 4
          if (garden) {
            const f = (j - i / 4) / count
            gardenRails.push([obstacles.circles.length, ax, az])
            obstacles.add(12 + 3 * f, -1 - 4 * f, 0.125)
          } else obstacles.add(ax, az, 0.125)
        }
      }
      last = [px, y, pz]
    }
  }
  fence(-2.2, 6, -3.6, 10, 3)
  fence(-3.6, 10, -8, 12, 3)
  fence(-9, 3, -6.8, 3.8, 2)
  fence(2.6, 4.1, 3.7, 8.6, 3)
  fence(6.6, 0.1, 10, -1, 3)
  fence(15.06, -1.52, 15.18, -7.18, 3, true)
  fence(-8, -5, -5, -6, 2)
  fence(3, -9, 7, -8, 3)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) tree(-6 - i * 4, 7 + j * 4 + rand(), 0.94, true)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 10; j++) {
      const x = 12 + i * 0.78,
        z = -2 - j * 0.52,
        y = height(x, z)

      b.model(
        'bed-' + (i % 2),
        () => vegetables(i % 2),
        x,
        y + 0.108,
        z,
        1,
        j * 0.7,
      )
    }
  b.model('furrow', () => plot(height), 0, 0, 0)
  pondWater(scene, b, obstacles)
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
      pick([0x628755, 0x859e62, 0x457764]),
      r * Math.cos(t),
      -4,
      r * Math.sin(t),
      14,
      8 + rand() * 8,
      15,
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
  for (let i = 0; i < 12800; i++) {
    const x = rand() * 42 - 21,
      z = rand() * 42 - 21,
      y = height(x, z)
    if (onPath(x, z)) {
      if (rand() < 0.21)
        put(
          'bud',
          pick([0xab8b62, 0x927057, 0xc0ad8e]),
          x,
          y + 0.006,
          z,
          0.025 + rand() * 0.048,
          0.013,
          0.043,
        )
    } else if (Math.hypot(x - 10, z - 4) > 3.96) {
      const size = 0.13 + rand() * 0.18 + 0.07 * Math.sin(x * 1.6 + z)
      if (bankArea(x, z) > 0.43 || edge(x, z) < 0.06) {
        // Consume size, tint and yaw from the same random stream.
        rand()
        rand()
        rand()
      } else
        plants.spray(
          1,
          x,
          surface(x, z) - 0.016,
          z,
          0.38 + rand() * 0.28,
          size,
          pick([0xbbca88, 0xd7d399, 0xc3e48b, 0xf2eeae]),
        )
      if (i % 20 === 0 && obstacles.clear(x, z, 0.04)) {
        const tile = pick([3, 3, 4, 5])
        for (let k = 0; k < 4; k++) {
          const u = x + rand() * 0.85,
            v = z + rand() * 0.84
          if (!onPath(u, v))
            plants.spray(
              tile,
              u,
              height(u, v) - 0.025,
              v,
              0.5 + rand() * 0.34,
              0.31 + rand() * 0.31,
              0xffffff,
            )
        }
      }
    }
  }
  // Same bark, cutout clusters, wind and quality settings as the orchard.
  // Place the riddle landmarks after the seeded landscape has been generated.
  for (const [i, x, z] of gardenRails)
    Object.assign(obstacles.circles[i], { x, z })
  obstacles.circles = obstacles.circles.filter((c) => !removed.has(c))
  plants.tree(13.7, 6.65, 1.18, false, 0.85)
  shade(13.7, 6.65, 2.77)
  shade(14.62, 5.46, 0.82)
  shade(15.44, 3.8, 0.72)
  // Keep the key's hiding place, with clear ground on the approach.
  shrubs.push([15.34, 3.51, 0.49, 0.79, 0.38])
  for (let i = 0; i < 7; i++) rand()
  const beds = plantCottages(scene, homes)
  plantShrubs(scene, shrubs, shade, beds)
  const { x, z, scale, lift } = caskSpot
  b.model('oak-barrel', barrel, x, height(x, z) + lift, z, scale)
  shade(x, z, 1)
  quietCorner(scene, obstacles, shade)
  plantBank(scene, b, shade)
  linePaths(scene, b, shade, edge)
  // Carry the meadow past the old square boundary to the walkable hills.
  for (let i = 0; i < 8000; i++) {
    const x = rand() * 54 - 27,
      z = rand() * 54 - 27
    if (
      Math.max(Math.abs(x), Math.abs(z)) <= 21 ||
      Math.hypot(x, z) > 27 ||
      edge(x, z) < 0.06
    )
      continue
    plants.spray(
      1,
      x,
      surface(x, z) - 0.016,
      z,
      0.38 + rand() * 0.28,
      0.14 + rand() * 0.17,
      pick([0xbbca88, 0xd7d399, 0xc3e48b, 0xf2eeae]),
    )
  }
  plants.finish()
  finish()
  obstacles.animateGarden = hillGarden(scene, obstacles, shade)
  obstacles.onPath = onPath
  return obstacles
}
