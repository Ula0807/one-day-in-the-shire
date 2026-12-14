import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, harvest, take, nearby, tend, clearView } from '../src/play.js'
import { restore } from '../src/storage.js'
test('Сбор однократный, сроки восстановления независимы и сохраняются', () => {
  const state = fresh(),
    [a, b] = harvest
  assert.ok(take(state, a, 100))
  assert.ok(!take(state, a, 130))
  assert.ok(take(state, b, 140))
  const loaded = restore(JSON.stringify(state), 1000)
  assert.equal(loaded.bag.apple, 2)
  assert.equal(loaded.total, 2)
  assert.ok(take(loaded, a, 100 + a.delay))
  assert.ok(!take(loaded, b, 100 + a.delay))
})
test('Игрок видит только близкие цели без преград, приоритет зависит от камеры', () => {
  const state = fresh(),
    p = { x: 0, z: 0 },
    targets = [-1, 1, 3].map((z) => ({ ...harvest[0], x: 0, z, id: String(z) }))
  assert.deepEqual(
    nearby(p, 0, targets, [], state, 0).map((e) => e.obj.z),
    [-1, 1],
  )
  assert.equal(nearby(p, Math.PI, targets, [], state, 0)[0].obj.z, 1)
  assert.equal(
    nearby(p, 0, targets, [{ x: 0, z: -0.5, r: 0.2 }], state, 0).length,
    1,
  )
  assert.equal(clearView(p, targets[0], [{ x: 0.22, z: -0.5, r: 0.2 }]), true)
})
test('Повреждённые или устаревшие данные безопасно заменяются', () => {
  for (const bad of [
    '{',
    null,
    '{"version":0}',
    '{"version":1,"bag":{"apple":-1},"quality":"?","running":3}',
  ])
    assert.deepEqual(restore(bad), fresh())
  const state = fresh()
  state.running = true
  state.quality = 'low'
  state.diagnostics = true
  assert.deepEqual(restore(JSON.stringify(state)), state)
})
test('Кормление списывает одно яблоко, поглаживание бесплатно', () => {
  const s = fresh(),
    pony = { kind: 'pony' }
  assert.equal(tend(s, pony, true, 0), 'В сумочке нет яблок')
  s.bag.apple = 2
  tend(s, pony, true, 100)
  tend(s, pony, true, 120)
  assert.equal(s.bag.apple, 1)
  tend(s, pony, false, 3000)
  assert.equal(s.bag.apple, 1)
  assert.ok(pony.joy > 0)
})
test('Фильтр целей обновляется после сбора и при выходе из радиуса', () => {
  const s = fresh(),
    p = { x: 0, z: 8 }
  assert.equal(nearby(p, 0, harvest, [], s, 100).length, 1)
  take(s, harvest[0], 100)
  assert.equal(nearby(p, 0, harvest, [], s, 101).length, 0)
  assert.equal(nearby({ x: 0, z: 12 }, 0, harvest, [], s, 1e6).length, 0)
})
test('Скамейка доступна сквозь собственное сиденье, но не через стену', () => {
  const leg = { x: 0, z: 0.6, r: 0.41 },
    p = { x: 0, z: 0 },
    seat = { x: 0, z: 1, bench: true, parts: [leg] }
  assert.ok(clearView(p, seat, [leg]))
  assert.ok(!clearView(p, seat, [leg, { x: 0, z: 0.3, r: 0.14 }]))
})
