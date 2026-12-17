import test from 'node:test'
import assert from 'node:assert/strict'
import { Obstacles } from '../src/collisions.js'
import { harvest } from '../src/play.js'
import { cast } from '../src/actors.js'
import { gardenWall } from '../src/hillGarden.js'
import { fences } from '../src/fences.js'
import { seatFrame, roundTable, deskFrame } from '../src/furniture.js'

test('Ограда оставляет свободными лавку, тропинки, находки и маршруты', () => {
  const yard = new Obstacles(),
    posts = [],
    rails = []
  const finish = fences(
    {
      rand: () => 0.5,
      put: (_shape, _color, x, _y, z) => posts.push([x, z]),
      stick: (_color, a, b) => rails.push([a, b]),
    },
    yard,
    () => {},
  )
  yard.add(20, 20, 0.25)
  finish()
  assert.ok(!yard.clear(20, 20))
  assert.equal(posts.length, 19)
  assert.equal(rails.length, 30)
  for (const [x, z] of posts) assert.ok(!yard.clear(x, z))
  for (const [[a, , b], [x, , z]] of rails) {
    for (let i = 0; i <= 12; i++)
      assert.ok(
        !yard.clear(a + ((x - a) * i) / 12, b + ((z - b) * i) / 12, 0.26),
      )
  }
  for (const [x, z] of [
    [-6.24, 3.62],
    [-11.64, -7.17],
    [-2.87, -11.12],
  ]) {
    assert.ok(yard.clear(x, z, 1.3))
  }
  for (let i = 0; i <= 8; i++)
    assert.ok(gardenWall(-1, i)[0] < -2.31 - 0.82 - 0.4)
  for (const [a, b, x, z] of [
    [-9, 3, -6.8, 3.8],
    [-8, -5, -5, -6],
    [3, -9, 7, -8],
  ])
    for (let i = 0; i <= 16; i++)
      assert.ok(yard.clear(a + ((x - a) * i) / 16, b + ((z - b) * i) / 16, 0.3))
  for (const item of harvest)
    assert.ok(yard.clear(item.x, item.z, 0.28), item.id)
  for (const { route, id } of cast())
    route.forEach(({ x, z }, j) => {
      const next = route[(j + 1) % route.length]
      for (let i = 0; i <= 32; i++)
        assert.ok(
          yard.clear(
            x + ((next.x - x) * i) / 32,
            z + ((next.z - z) * i) / 32,
            0.28,
          ),
          id,
        )
    })
})

test('Высоты столешниц, мягких сидений и пола согласованы с деревянными каркасами', () => {
  const cases = [
    [roundTable(0.94), 0.94],
    [roundTable(0.72), 0.72],
    [deskFrame(), 0.936],
    [seatFrame('stool', 0.58, 0.58), 0.481],
    [seatFrame('bench', 1.58, 0.58), 0.406],
    [seatFrame('arm', 1.17, 1.02), 0.406],
    [seatFrame('chair', 0.58, 0.58), 1.318],
  ]
  for (const [g, h] of cases) {
    g.computeBoundingBox()
    assert.equal(g.userData.carved, true)
    assert.ok(Math.abs(g.boundingBox.min.y) < 0.001)
    assert.ok(Math.abs(g.boundingBox.max.y - h) < 0.004)
    for (const a of Object.values(g.attributes))
      assert.ok(a.array.every(Number.isFinite))
    assert.ok(g.attributes.uv.array.every((v) => v > 0 && v < 1))
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
    assert.ok(g.index.count <= 4500 * 3)
  }
})
