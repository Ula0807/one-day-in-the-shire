import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { hillGarden, gardenPoint, hillRoot } from '../src/hillGarden.js'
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

test('Птицы опираются на лапки, поворачивая голову, кролик поднимает уши', () => {
  const near = { x: -4, z: 2 },
    far = { x: 0, z: 6 }
  animate(2, far, {}, 1)
  const animal = (name) =>
    scene.getObjectByName(name).children.find((m) => m.isSkinnedMesh)
  const birds = ['tit', 'robin'].map(animal)
  const starts = birds.map((m) => m.skeleton.bones[1].quaternion.clone())
  const ear = animal('cottontail').skeleton.bones[2]
  const height = ear.position.y
  animate(4.5, near, {}, 1)
  assert.ok(ear.position.y > height)
  birds.forEach(({ geometry, skeleton }, i) => {
    const { skinWeight, skinIndex, position } = geometry.attributes
    assert.ok(starts[i].angleTo(skeleton.bones[1].quaternion) > 0.04)
    let blend = 0,
      feet = 0
    for (let j = 0; j < position.count; j++) {
      const w = skinWeight.getX(j)
      assert.ok(Math.abs(w + skinWeight.getY(j) - 1) < 1e-5)
      if (w > 0 && w < 1) blend++
      if (position.getY(j) < 0.03) {
        assert.equal(w, 1)
        assert.equal(skinIndex.getX(j), 0)
        feet++
      }
    }
    assert.ok(blend > 0 && feet > 0)
  })
})

test('Ствол и его коллизия вынесены за пределы склона', () => {
  assert.ok(Math.hypot(...hillRoot) > 4.3)
  const [x, z] = gardenPoint(...hillRoot)
  assert.ok(yard.circles.some(c => c.tall && c.x === x && c.z === z && c.r === 0.32))
})
