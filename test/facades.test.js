import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { garden } from '../src/tavernGarden.js'
import { profiles } from '../src/ivyProfiles.js'
import { roofGrass } from '../src/roofGrass.js'

test('Шесть профилей плюща имеют рельеф, черешковую выемку и непрерывный контур', () => {
  assert.equal(profiles.length, 6)
  for (const p of profiles) {
    assert.equal(p.length, 72)
    const depth = p.filter((_, i) => i % 3 === 2)
    assert.ok(Math.max(...depth) - Math.min(...depth) > 30)
    assert.ok(p[1] > 160)
    let notch = false
    for (let i = 0; i < p.length; i += 3) {
      const j = (i + 3) % p.length
      assert.ok(p[i + 1] * p[j] - p[i] * p[j + 1] > 0)
      if (Math.abs(p[i]) < 10 && p[i + 1] < 0 && p[i + 1] > -50) notch = true
    }
    assert.ok(notch)
  }
})

test('У таверны две объёмные группы, нет розовых карточек, сохранены ромашки и лаванда', (t) => {
  const canvas = new Proxy({}, { get: () => () => canvas })
  const old = globalThis.document
  t.after(() => {
    if (old === undefined) delete globalThis.document
    else globalThis.document = old
  })
  globalThis.document = { createElement: () => ({ getContext: () => canvas }) }
  const scene = new Scene()
  garden(scene, [], 0, -14)
  const patch = scene.getObjectByName('meadow:tavern')
  const uv = patch.geometry.attributes.offsetUV
  const counts = Array(6).fill(0)
  for (let i = 0; i < patch.count; i++)
    counts[Math.round(3 * uv.getX(i)) + (uv.getY(i) === 0 ? 3 : 0)]++
  assert.deepEqual(counts, [0, 1136, 0, 188, 12, 0])
  for (const side of ['left', 'right']) {
    const geo = scene.getObjectByName('foxgloves-' + side).geometry
    geo.computeBoundingBox()
    const { min, max } = geo.boundingBox
    assert.ok(side === 'left' ? max.x < -1.7 : min.x > 1.7)
    assert.ok(max.z - min.z > 0.45 && max.y - min.y > 1)
    assert.ok(geo.index.count / 3 < 10000)
    assert.ok(geo.attributes.position.array.every(Number.isFinite))
  }
})

test('Оттенок жилых крыш меняется при одинаковых матрицах и дистанциях травы', () => {
  const make = (pub) => roofGrass(0, 0, 0, 0, 3.58, 2.88, null, pub)
  const home = make(false),
    inn = make(true)
  assert.deepEqual(home.instanceMatrix.array, inn.instanceMatrix.array)
  assert.deepEqual(
    home.geometry.attributes.reach.array,
    inn.geometry.attributes.reach.array,
  )
  for (let i = 0; i < home.count; i++) {
    const a = home.instanceColor,
      b = inn.instanceColor
    assert.ok(a.getX(i) < b.getX(i) && a.getY(i) < b.getY(i))
    assert.ok(a.getX(i) / a.getY(i) < b.getX(i) / b.getY(i))
  }
})
