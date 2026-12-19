import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { models } from '../src/keepsakes.js'
import { mushroom } from '../src/botany.js'

test('Плед сохраняет развёртку, нормали, окраску и матовую шерсть в Three.js', async () => {
  const bytes = await readFile(new URL('../src/throw.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(bytes).buffer,
    '',
  )
  const cloth = scene.getObjectByName('Throw')
  const { position, uv, normal, color } = cloth.geometry.attributes
  for (const attr of [position, uv, normal, color]) {
    assert.equal(attr.count, position.count)
    assert.ok(attr.array.every(Number.isFinite))
  }
  assert.ok(Math.max(...uv.array) - Math.min(...uv.array) > 1)
  assert.ok(cloth.material.vertexColors)
  assert.ok(cloth.material.roughness > 0.9)
  cloth.geometry.computeBoundingBox()
  assert.ok(cloth.geometry.boundingBox.min.y > 0)
  assert.ok(cloth.geometry.boundingBox.min.y < 0.21)
  assert.ok(cloth.geometry.boundingBox.max.y > 1.65)
})

test('У надгробия влажность меняется по камню и не переходит на декор', () => {
  const g = models.grave()
  const { damp } = g.attributes
  const values = g.index.array.map((i) =>
    Math.round(Math.max(0, damp.getX(i)) * 100),
  )
  const stone = values.slice(0, g.groups[0].count)
  assert.ok(stone.some((v) => v > 80))
  assert.ok(stone.some((v) => v < 15))
  assert.ok(values.slice(g.groups[1].start).every((v) => v === 0))
})

test('Ножки лесных и собираемых грибов имеют объём в обоих направлениях', () => {
  for (const small of [true, false]) {
    const { position } = mushroom(undefined, small).attributes
    const base = []
    for (let i = 0; i < position.count; i++)
      if (position.getY(i) < 0.1)
        base.push([position.getX(i), position.getZ(i)])
    for (const axis of [0, 1]) {
      const row = base.map((v) => v[axis])
      assert.ok(Math.max(...row) - Math.min(...row) > 0.14)
    }
  }
})
