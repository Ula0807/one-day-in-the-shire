import { gardenTurf } from '../src/hillGarden.js'
import { flock } from '../src/story.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { roofGrass } from '../src/roofGrass.js'
import { homes } from '../src/houses.js'
import { memorial, villageFacing } from '../src/relics.js'

test('Трава покрывает верх, бока и тыл каждой крыши даже на низкой графике', () => {
  for (const [x, z, a, paint, pub] of homes) {
    const w = pub ? 4.6 : 3.58,
      h = pub ? 4.53 : 2.88 + Math.sin(x) * 0.13
    const garden = paint === 0x317a5c
    const mesh = roofGrass(x, 0, z, a, w, h, garden ? gardenTurf : null)
    const max = mesh.count,
      camera = { position: new T.Vector3(x, 2, z) }
    mesh.userData.selectGrass(camera, { density: 0.32 })
    assert.ok(mesh.count < max)
    const sections = [0, 0, 0, 0]
    let forward = 0
    const matrix = new T.Matrix4()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const { x: u, y: v, z: d } = new T.Vector3().setFromMatrixPosition(matrix)
      const radius = Math.hypot(u / w, v / h, d / w)
      assert.ok(
        radius > 0.97 && radius < (garden ? 1.24 : 1) && v >= 0,
      )
      if (d > 0) {
        assert.ok(garden && d < .52 && radius < 1.15)
        forward++
      }
      if (u < -0.8 * w) sections[0]++
      if (u > 0.8 * w) sections[1]++
      if (d < -0.85 * w) sections[2]++
      if (v > 0.85 * h) sections[3]++
    }
    if (garden) assert.ok(forward > 60)
    assert.ok(sections.every((n) => n > 50))
    camera.position.x += 40
    mesh.userData.selectGrass(camera, { density: 1 })
    assert.equal(mesh.visible, false)
    camera.position.x = x
    mesh.userData.selectGrass(camera, { density: 1 })
    assert.ok(mesh.visible)
    assert.equal(mesh.count, max)
  }
})
test('Надпись обращена к центру деревни, под деревом вдали от домов', () => {
  const { x, z, treeX, treeZ } = memorial
  assert.ok(homes.every(([u, v]) => Math.hypot(x - u, z - v) > 12))
  assert.ok(flock.every(([, u, v]) => Math.hypot(x - u, z - v) > 4))
  assert.ok(Math.hypot(x - treeX, z - treeZ) < 2)
  const front = new T.Vector3(
    Math.sin(villageFacing),
    0,
    Math.cos(villageFacing),
  )
  assert.ok(front.dot(new T.Vector3(-x, 0, -z).normalize()) > 0.99)
})
