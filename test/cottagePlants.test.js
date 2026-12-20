import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { plantPeriwinkle, unpackPeriwinkle } from '../src/periwinkle.js'
import { PerspectiveCamera, Scene, Group } from 'three'
import { homes } from '../src/houses.js'
import { cottageGarden, plantCottages } from '../src/cottagePlants.js'

test('У каждого дома озеленены обе стороны фасада, окна и крыша', () => {
  const designs = new Set()
  for (const home of homes) {
    const [x, z, a] = home
    const { geo, shrubs, base } = cottageGarden(home)
    const p = geo.attributes.position
    assert.ok(geo.index.array.every((i) => i < p.count))
    assert.ok(geo.userData.core / 3 < 10000)
    assert.ok(geo.userData.full / 3 < 22000)
    assert.equal(geo.userData.full, geo.index.count)
    for (const attr of Object.values(geo.attributes)) {
      assert.equal(attr.count, p.count)
      assert.ok(attr.array.every(Number.isFinite))
    }
    const local = shrubs.map(([px, pz, w, h, id, yaw, y]) => {
      assert.ok(w > 0 && h > 0 && id >= 0 && id < 4)
      assert.ok(Number.isFinite(yaw))
      return {
        u: (px - x) * Math.cos(a) - (pz - z) * Math.sin(a),
        y: y === undefined ? null : y - base,
      }
    })
    for (const s of [-1, 1]) {
      const flank = local.filter(({ u }) => u * s > 1)
      assert.ok(flank.some(({ y }) => y === null))
      assert.ok(flank.some(({ y }) => y > 0.4 && y < 0.8))
      assert.ok(flank.some(({ y }) => y > 1))
    }
    designs.add(geo.attributes.color.array.slice(0, 120).join())
  }
  assert.equal(designs.size, homes.length)
})

test('Побеги не пересекают входы, фонари и вывеску таверны', () => {
  for (const home of homes) {
    const pub = home[4]
    const { geo } = cottageGarden(home)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(p.getX(i)),
        y = p.getY(i),
        z = p.getZ(i)
      assert.ok(y > 2.23 || x > (pub ? 1.5 : 1.28))
      if (pub && z > 2.58 && y > 2.72 && y < 3.51) assert.ok(x > 1.17)
    }
  }
})

test('Детализация меняется без пересоздания растений', () => {
  const scene = new Scene()
  const camera = new PerspectiveCamera()
  const beds = plantCottages(scene, homes)
  assert.ok(beds.length > 0)
  assert.equal(scene.children.length, homes.length)
  assert.equal(new Set(scene.children.map((m) => m.material)).size, 1)
  for (const m of scene.children) {
    const g = m.geometry
    camera.position.copy(m.position)
    for (const [d, expected] of [
      [0, g.userData.full],
      [17, g.userData.core],
      [34, g.userData.core],
      [4, g.userData.full],
    ]) {
      camera.position.z = m.position.z + d
      m.onBeforeRender(null, scene, camera)
      assert.equal(g.drawRange.count, expected)
      assert.equal(g.drawRange.start, 0)
      assert.equal(expected % 3, 0)
    }
    assert.ok(g.userData.core > 0 && g.userData.core <= g.userData.full)
  }
})

const parts = unpackPeriwinkle(
  Uint8Array.from(
    readFileSync(new URL('../src/periwinkle.bin', import.meta.url)),
  ).buffer,
)

test('У всех шести фасадов есть барвинок с UV и нормалями, вход и вывеска свободны', () => {
  assert.equal(parts.length, 6)
  for (const home of homes) {
    const { placements } = cottageGarden(home)
    const branches = placements.filter((v) => v.part < 2)
    for (const side of [-1, 1]) {
      const group = branches.filter((v) => side * v.root.x > 0)
      assert.ok(group.some((v) => v.root.y < 1 && v.tilt > 1.5))
      assert.ok(group.some((v) => v.root.y > 2))
    }
    const parent = new Group()
    plantPeriwinkle(parent, placements, { parts })
    const g = parent.getObjectByName('periwinkle').geometry
    const { position: p, normal, uv } = g.attributes
    assert.ok(g.index.array.every((i) => i < p.count))
    assert.ok(g.userData.full / 3 < 30000 && g.userData.low / 3 < 14500)
    assert.equal(normal.count, p.count)
    assert.equal(uv.count, p.count)
    // Only the stem strip of variant 05 repeats past the top of the atlas.
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      assert.ok(u >= 0 && u <= 1 && v <= 1)
      assert.ok(v >= 0 || (u <= 0.041 && v > -0.33))
    }
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(p.getX(i)),
        y = p.getY(i),
        z = p.getZ(i)
      assert.ok(
        Math.abs(
          Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) - 1,
        ) < 0.002,
      )
      assert.ok(y > 2.23 || x > (home[4] ? 1.5 : 1.28))
      if (home[4] && z > 2.58 && y > 2.72 && y < 3.51) assert.ok(x > 1.17)
    }
  }
})

test('При удалении и возвращении камеры у каждого побега остаётся ровно одна версия', () => {
  const scene = new Scene(),
    camera = new PerspectiveCamera(),
    parent = new Group()
  const { placements } = cottageGarden(homes[0])
  plantPeriwinkle(parent, placements, { parts })
  const mesh = parent.getObjectByName('periwinkle')
  const g = mesh.geometry
  const { full, low, ranges } = g.userData
  assert.equal(ranges.length, placements.length + 1)
  for (let i = 1; i < ranges.length; i++) {
    const [a, b] = ranges[i - 1],
      [u, v] = ranges[i]
    assert.ok(u > a && v > b)
    assert.equal(u - a, parts[placements[i - 1].part].near.length)
    assert.equal(v - b, parts[placements[i - 1].part].far.length)
  }
  for (const quality of [{ low: true }, {}, { high: true }]) {
    scene.userData.quality = quality
    const steps = new Set()
    for (let d = 0; d <= 40; d += 0.125) {
      camera.position.z = d
      mesh.onBeforeRender(null, scene, camera)
      const { start, count } = g.drawRange
      assert.ok(ranges.some(([n, f]) => n === start && full - n + f === count))
      assert.ok(count >= low && count <= full)
      steps.add(count)
    }
    assert.ok(steps.size > 25)
    assert.equal(g.drawRange.count, low)
    camera.position.z = 4
    mesh.onBeforeRender(null, scene, camera)
    assert.equal(g.drawRange.count, full)
  }
})
