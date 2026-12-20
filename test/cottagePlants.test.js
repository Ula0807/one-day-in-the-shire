import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Scene } from 'three'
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
    assert.equal(geo.userData.start + geo.userData.full, geo.index.count)
    assert.ok(geo.userData.start > 0)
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
      [34, 0],
      [4, g.userData.full],
    ]) {
      camera.position.z = m.position.z + d
      m.onBeforeRender(null, scene, camera)
      assert.equal(g.drawRange.count, expected)
      assert.equal(
        g.drawRange.start,
        expected === g.userData.full ? g.userData.start : 0,
      )
      assert.equal(expected % 3, 0)
    }
    assert.ok(g.userData.core > 0 && g.userData.core < g.userData.full)
  }
})
