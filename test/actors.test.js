import { readFile } from 'node:fs/promises'
import { loadPony } from '../src/pony.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { cast, step, line, moments, dialogueSpot } from '../src/actors.js'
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
  assert.equal(lines.size, 20)
})
test('Residents and animals complete their rounds without overlapping', () => {
  const actors = cast(),
    visits = actors.map(() => new Set())
  assert.deepEqual(
    ['person', 'pony', 'sheep', 'hen'].map(
      (k) => actors.filter((a) => a.kind === k).length,
    ),
    [5, 1, 0, 3],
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
test('Build and pose all procedural models without a WebGL context', async () => {
  const bytes = await readFile(new URL('../src/pony.bin', import.meta.url))
  await loadPony(Uint8Array.from(bytes).buffer)
  const scene = new Scene()
  for (const a of cast()) {
    const pose = figure(scene, a)
    pose(a, 0)
    assert.equal(scene.getObjectByName(a.id).visible, true)
    pose(away, 1)
  }
  assert.equal(scene.children.length, 9)
})
test('Сценка у таверны сменяет говорящего и отпускает обоих жителей', () => {
  const group = cast(),
    [, , , merry, pippin] = group
  assert.equal(moments(group, 1)[0], merry)
  assert.equal(moments(group, 5)[0], pippin)
  for (let i = 0; i < 60; i++) for (const a of group) step(a, away, 0.05)
  assert.ok(merry.walking && pippin.walking)
})

test('При разговоре Ульяна отступает только до свободного места', () => {
  const player = { x: 0, z: 0.86 }
  const circles = [{ x: 0, z: 1.53, r: 0.3 }]
  for (const a of cast().filter((a) => a.lines)) {
    a.x = a.z = 0
    const spot = dialogueSpot(player, a, { circles }, [a])
    assert.ok(distance(a, spot) >= 1.13)
    assert.ok(distance(spot, circles[0]) > 0.56)
    assert.equal(dialogueSpot(away, a, { circles }, [a]), away)
  }
})

test('Пони переносит ноги по очереди и поднимает голову при приближении', async () => {
  const bytes = await readFile(new URL('../src/pony.bin', import.meta.url))
  await loadPony(Uint8Array.from(bytes).buffer)
  const scene = new Scene()
  const actor = cast().find((a) => a.kind === 'pony')
  const pose = figure(scene, actor)
  const { skeleton, geometry } = scene.getObjectByName('chestnut')
  const { skinWeight, skinIndex } = geometry.attributes
  for (let i = 0; i < skinWeight.count; i++) {
    let total = 0
    for (let j = 0; j < 4; j++) {
      total += skinWeight.getComponent(i, j)
      assert.ok(skinIndex.getComponent(i, j) < skeleton.bones.length)
    }
    assert.ok(Math.abs(total - 1) < 1e-6)
  }
  const feet = skeleton.bones.filter((b) => b.name.startsWith('fetlock'))
  assert.equal(feet.length, 4)
  const observer = { x: actor.x + 4, z: actor.z }
  actor.walking = true
  for (let i = 0; i < 4; i++) {
    actor.phase = (0.815 + 0.25 * i) * 2 * Math.PI
    pose(observer, i + 1)
    const raised = feet.filter(
      (f) =>
        f.rotation.x + f.parent.rotation.x + f.parent.parent.rotation.x > 0.2,
    )
    assert.equal(raised.length, 1)
    assert.equal(
      raised[0].parent.parent.name,
      ['hip-1', 'shoulder-1', 'hip1', 'shoulder1'][i],
    )
  }
  actor.walking = false
  actor.phase = 0
  const head = scene.getObjectByName('poll')
  const at = (Math.PI * 2.5) / 1.18
  pose(observer, at)
  scene.updateMatrixWorld(true)
  const low = head.matrixWorld.elements[13]
  pose(actor, at + 0.5)
  scene.updateMatrixWorld(true)
  assert.ok(head.matrixWorld.elements[13] > low + 0.55)
})
