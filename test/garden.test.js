import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { hillGarden, gardenPoint } from '../src/hillGarden.js'
import { Obstacles } from '../src/collisions.js'
import { cast } from '../src/actors.js'
import { harvest } from '../src/play.js'
import { environment } from '../src/audio.js'

import { maps } from '../src/materials.js'
for (const key of ['plants', 'grass-c', 'bark-c']) maps[key] = null
const scene = new Scene(),
  yard = new Obstacles()
const animate = hillGarden(scene, yard, () => {})
test('Новая кладка и кролик оставляют проход к двери, лавочке и находкам', () => {
  for (let z = 1; z < 4; z += 0.1)
    assert.ok(yard.clear(...gardenPoint(0, z), 0.58))
  assert.ok(yard.clear(...gardenPoint(-2.31, 2.36), 0.31))
  for (const item of harvest)
    assert.ok(yard.clear(item.x, item.z, 0.26), item.id)
  for (const { route, id } of cast()) {
    route.forEach(({ x, z }, i) => {
      const next = route[(i + 1) % route.length]
      for (let j = 0; j <= 32; j++)
        assert.ok(
          yard.clear(
            x + ((next.x - x) * j) / 32,
            z + ((next.z - z) * j) / 32,
            0.28,
          ),
          id,
        )
    })
  }
})
test('Сад и его обитатели вблизи, ночью, вдали и в экономном режиме', () => {
  const visible = (n) => scene.getObjectByName(n).visible
  const p = { x: -4, z: 3 }
  animate(2, p, {}, 1)
  for (const n of ['cottontail', 'tit', 'robin', 'meadow-wings'])
    assert.ok(visible(n))
  animate(8, p, { low: true }, 1)
  assert.ok(!visible('meadow-wings') && visible('robin'))
  animate(10, p, {}, 0)
  assert.ok(!visible('robin') && !visible('tit') && visible('cottontail'))
  animate(15, { x: 18, z: 0 }, { high: true }, 1)
  assert.ok(!visible('cottontail'))
  scene.traverse((m) => {
    if (m.geometry)
      assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
  })
})
test('Пение у сада меняет сторону при повороте камеры и затихает ночью', () => {
  assert.ok(environment(-3, 1, 0).birds[1] < 0)
  assert.ok(environment(-3, 1, Math.PI).birds[1] > 0)
  assert.equal(environment(-3, 1, 0, null, 0).birds[0], 0)
})
