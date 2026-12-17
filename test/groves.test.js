import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { grovePlan } from '../src/groves.js'
import { builder } from '../src/geometry.js'
import { flora } from '../src/flora.js'
import { height } from '../src/terrain.js'
import { harvest } from '../src/play.js'
import { maps } from '../src/materials.js'

for (const key of ['plants', 'grass-c', 'bark-c', 'bark-n']) maps[key] = null

test('В саду пять яблонь, на опушке остаются просветы, сохраняются девять мест сбора яблок', () => {
  const keep = grovePlan()
  let count = 0
  for (const x of [-6, -10, -14]) {
    for (const z of [7.3, 11.4]) {
      if (keep(x, z, 0.94, true)) count++
    }
  }
  assert.equal(count, 5)
  assert.equal(keep(-15, 0, 1.73), false)
  assert.ok(keep(-9, 1, 1.6))
  assert.ok(keep(21, 3, 1.2))
  assert.equal(keep(23, 3, 1), false)
  assert.ok(keep(27, 3, 1))
  assert.equal(harvest.filter((item) => item.kind === 'apple').length, 9)
})

test('Прореживание сохраняет последовательность для луга и соседних деревьев', () => {
  const seed = (omit) => {
    const scene = new Scene()
    const b = builder(scene)
    const plants = flora(scene, b)
    for (const [x, z, s, apple] of [
      [-10, 11.16, 0.94, true],
      [-15, 0, 1.73, false],
      [30, 4, 1.05, false],
    ]) {
      if (omit) plants.skipTree(x, z, apple)
      else plants.tree(x, z, s, apple)
    }
    return b.rand()
  }
  assert.equal(seed(false), seed(true))
})

function sample(x, z, s, apple) {
  const scene = new Scene()
  const b = builder(scene),
    plants = flora(scene, b)
  plants.tree(x, z, s, apple)
  plants.finish()
  const g = scene.getObjectByName('groves').geometry
  const { position, normal, uv, color } = g.attributes
  for (const attr of [position, normal, uv, color])
    assert.ok(attr.array.every(Number.isFinite))
  const n = new Vector3()
  for (const i of new Set(g.index.array)) {
    assert.ok(i < position.count)
    assert.ok(Math.abs(n.fromBufferAttribute(normal, i).length() - 1) < 1e-5)
  }
  let roots = 0,
    moss = 0
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i),
      v = position.getZ(i),
      h = position.getY(i) - height(u, v)
    if (h < 0 && Math.hypot(u - x, v - z) > s * 0.5) roots++
    if (h > 0 && color.getX(i) > 0.6) moss++
  }
  assert.ok(roots && moss)
  g.computeBoundingBox()
  return g.boundingBox.max.y - height(x, z)
}

test('У яблонь разная высота, крупные деревья выше них, корни уходят в склон', () => {
  const low = sample(-6, 7.037, 0.94, true),
    high = sample(-6, 11.092, 0.94, true)
  assert.ok(high > low + 0.35)
  assert.ok(sample(9, -4, 1.46, false) > high + 2)
})
