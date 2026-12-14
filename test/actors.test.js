import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { cast, step, line, moments } from '../src/actors.js'
import { distance, fresh } from '../src/play.js'
import { figure } from '../src/figures.js'
const away = { x: 21, z: 1 }
test('Distinct voices, including the first greeting after a full cycle', () => {
  const lines = new Set()
  for (const a of cast().filter((a) => a.lines)) {
    const s = fresh(),
      first = line(a, s)
    lines.add(first)
    for (let i = 1; i < a.lines.length; i++) lines.add(line(a, s))
    assert.equal(first, line(a, s))
  }
  assert.equal(lines.size, 40)
})
test('Residents and animals complete their rounds without overlapping', () => {
  const actors = cast(),
    visits = actors.map(() => new Set())
  assert.deepEqual(
    ['person', 'pony', 'sheep', 'hen'].map(
      (k) => actors.filter((a) => a.kind === k).length,
    ),
    [5, 1, 2, 3],
  )
  for (let i = 0; i < 3000; i++) {
    for (const [j, a] of actors.entries()) {
      step(a, away, 0.05)
      visits[j].add(a.index)
      assert.ok(Math.hypot(a.x, a.z) < 25)
      for (const b of actors.slice(j + 1))
        assert.ok(distance(a, b) > 0.67, a.id + ' ' + b.id)
    }
    moments(actors, i * 0.05)
  }
  actors.forEach((a, i) => assert.equal(visits[i].size, a.route.length, a.id))
})
test('Pony watches a visitor, then goes back to grazing', () => {
  const a = cast().find((a) => a.kind === 'pony'),
    origin = { x: a.x, z: a.z }
  for (let i = 0; i < 120; i++) step(a, { x: a.x, z: a.z + 1 }, 0.05)
  assert.equal(a.yaw, 0)
  assert.equal(distance(a, origin), 0)
  for (let i = 0; i < 60; i++) step(a, away, 0.05)
  assert.ok(distance(a, origin) > 0)
})
test('Build and pose all procedural models without a WebGL context', () => {
  const scene = new Scene()
  for (const a of cast()) {
    const pose = figure(scene, a)
    pose(a, 0)
    assert.equal(scene.getObjectByName(a.id).visible, true)
    pose(away, 1)
  }
  assert.equal(scene.children.length, 11)
})
test('Сценка у таверны сменяет говорящего и отпускает обоих жителей', () => {
  const group = cast(),
    [, , , tailor, cook] = group
  assert.equal(moments(group, 1)[0], tailor)
  assert.equal(moments(group, 5)[0], cook)
  for (let i = 0; i < 60; i++) for (const a of group) step(a, away, 0.05)
  assert.ok(tailor.walking && cook.walking)
})
