import { readFileSync } from 'node:fs'
import { unpackShrubs, pondShrubs } from '../src/shrubs.js'
import { lilyGeometry } from '../src/lilies.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { bankArea, bankGeometry, surface, verge } from '../src/bank.js'
import { height, trailField } from '../src/terrain.js'

test('Трава окружает пруд и оставляет спуск свободным', () => {
  for (const [x, z] of [
    [3, 1.52],
    [4, 2],
    [5, 2.77],
    [5.8, 3.43],
  ]) {
    assert.ok(bankArea(x, z) > 0)
    assert.ok(verge(x, z) < -0.35)
  }
  for (const [x, z] of [
    [17, 4],
    [5, -2],
    [0, -14],
    [-8, 7.4],
    [9, 12],
  ])
    assert.equal(bankArea(x, z), 0)
  for (let i = 0; i < 32; i++)
    assert.equal(bankArea(10 + 4 * Math.sin(i), 4 + 4 * Math.cos(i)), 1)
  const d = 80 / 144
  for (let i = 5; i <= 14; i++)
    for (let j = 1; j <= 12; j++) {
      const x = i * d,
        z = j * d
      assert.ok(Math.abs(surface(x, z) - height(x, z)) < 1e-6)
    }
})

test('Стебли у воды сохраняются при смене качества', () => {
  const geometry = bankGeometry()
  const { position, sway } = geometry.attributes
  assert.ok(geometry.index.array.every((i) => i < position.count))
  for (const attr of Object.values(geometry.attributes)) {
    assert.equal(attr.count, position.count)
    assert.ok(attr.array.every(Number.isFinite))
  }
  let stems = 0
  for (let i = 0; i < position.count; i++) {
    if (sway.getX(i) > 0.04 && position.getX(i) > 5.9) stems++
  }
  assert.ok(stems > 100)
  const { core, limits } = geometry.userData
  assert.ok(
    core < limits.low &&
      limits.low < limits.medium &&
      limits.medium < geometry.index.count,
  )
  for (const size of Object.values(limits)) assert.equal(size % 3, 0)
})
test('Четыре разные модели Shapespark, по два крупных и маленьких куста', () => {
  const bytes = readFileSync(new URL('../src/shrubs.bin', import.meta.url))
  const models = unpackShrubs(Uint8Array.from(bytes).buffer)
  assert.deepEqual(
    models.map((g) => g.index.count / 3),
    [128, 136, 54, 54],
  )
  for (const g of models) {
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
    assert.ok(g.attributes.uv.array.every((v) => v >= 0 && v <= 1))
  }
  assert.equal(new Set(pondShrubs.map((p) => p[4])).size, 4)
  assert.equal(pondShrubs.filter((p) => p[2] > 1).length, 2)
  for (const [x, z, r] of pondShrubs) assert.ok(verge(x, z) > 0.3 * r)
})
test('Листья кувшинок остаются над водой, внутри пруда', () => {
  const g = lilyGeometry(),
    p = g.attributes.position
  assert.ok(g.index.array.every((i) => i < p.count))
  for (let i = 0; i < p.count; i++) {
    assert.ok(p.getY(i) > -0.037)
    assert.ok(Math.hypot(p.getX(i) - 10, p.getZ(i) - 4) < 3.63)
  }
})
test('Полоса грунта шире на главной дороге, плавно переходит в траву', () => {
  const { edge } = trailField(
    [0, 5].map((x) =>
      Array.from({ length: 41 }, (_, i) => ({ x, z: (i - 20) * 0.1 })),
    ),
  )
  assert.ok(edge(0, 0) < -0.6 && edge(5, 0) < -0.6)
  assert.ok(edge(1, 0) < 0 && edge(6, 0) > 0)
  assert.ok(edge(2, 0) > 0.6)
})
