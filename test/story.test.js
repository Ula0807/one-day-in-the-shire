import assert from 'node:assert/strict'
import test from 'node:test'
import {
  advance,
  events,
  flock,
  guests,
  objective,
  recipe,
  token,
} from '../src/story.js'
import { fresh, tend, take, harvest } from '../src/play.js'
import { restore } from '../src/storage.js'
import { cast } from '../src/actors.js'

test('Пять глав, перезагрузка после каждого шага и ровно 240 монет', () => {
  const old = { ...fresh(), lines: { ada: 5 }, total: 7, running: true }
  delete old.story
  let save = restore(JSON.stringify(old))
  const rewards = []
  events.addEventListener('reward', (e) => rewards.push(e.detail))
  function doTask(id) {
    const key = token(save.story)
    assert.ok(advance(save, key, id), id)
    assert.equal(advance(save, key, id), false, id)
    const copy = restore(JSON.stringify(save))
    assert.deepEqual(copy, save)
    save = copy
  }
  for (const id of [
    'ruta',
    'sill',
    'crumbs',
    'tihon',
    'plyusha',
    'pie',
    'ruta',
    'ada',
  ])
    doTask(id)
  assert.equal(save.story.coins, 25)
  assert.equal(advance(save, token(save.story), 'ada'), false)
  for (const [kind, count] of Object.entries(recipe)) {
    const spots = harvest.filter((p) => p.kind === kind).slice(0, count)
    assert.equal(spots.length, count)
    for (const p of spots) assert.ok(take(save, p, Date.now()))
  }
  tend(save, { kind: 'pony' }, true, Date.now())
  assert.equal(save.bag.apple, 3)
  doTask('ada')
  assert.equal(save.bag.apple, 0)
  for (const id of ['olh', 'oak', 'stone', 'key', 'cache']) doTask(id)
  assert.equal(save.story.goods.key, 1)
  doTask('unlock')
  assert.equal(save.story.coins, 105)
  doTask('olh')
  assert.equal(save.story.coins, 105)
  doTask('ruta')
  for (const [i, [name]] of flock.entries()) {
    doTask(name)
    assert.equal(advance(save, token(save.story), 'ruta'), false)
    save.story.sheep[i] = 2
  }
  doTask('ruta')
  assert.equal(save.story.phase, 'Закат')
  assert.deepEqual(save.story.goods, {
    pie: 1,
    basket: 1,
    cheese: 1,
    keepsake: 1,
  })
  for (const id of ['tihon', 'pie', 'basket', 'cheese', 'cups', 'lamps'])
    doTask(id)
  assert.deepEqual(save.story.goods, { keepsake: 1 })
  assert.equal(save.story.phase, 'Вечер')
  for (const id of guests.toReversed()) doTask(id)
  doTask('tihon')
  assert.equal(save.story.coins, 240)
  assert.equal(save.story.phase, 'Праздничная ночь')
  assert.deepEqual(rewards, [25, 30, 50, 35, 100])
  assert.equal(objective(save), null)
  assert.equal(save.lines.ada, 5)
  assert.equal(save.running, true)
  assert.equal(save.total, 16)
})
test('У жителей сохранены ключи диалогов и новые имена', () => {
  assert.deepEqual(
    Object.fromEntries(
      cast()
        .filter((a) => a.lines)
        .map((a) => [a.id, a.name]),
    ),
    {
      ada: 'Бильбо',
      olh: 'Фродо',
      ruta: 'Сэм',
      tihon: 'Мерри',
      plyusha: 'Пиппин',
    },
  )
})

test('Овечка следует за игроком вокруг угла, возвращается в загон и остаётся там после загрузки', async () => {
  const { Scene } = await import('three')
  const { shepherd } = await import('../src/storyWorld.js')
  const state = fresh()
  Object.assign(state.story, { q: 3, step: 0, sheep: [1, 0, 0] })
  const player = { x: 13.3, z: 8.1 }
  let writes = 0
  const follow = shepherd(
    new Scene(),
    state,
    player,
    () => {},
    () => writes++,
  )
  for (let i = 0; i < 20; i++) {
    player.z += 0.08
    const [a] = follow(0.04, i * 0.04)
    assert.equal(a.x, 13.3)
  }
  for (let i = 0; i < 97; i++) {
    player.x -= 0.08
    const [a] = follow(0.04, 0.8 + i * 0.04)
    if (a.x < 13.29) assert.ok(a.z > 9.5)
  }
  assert.equal(writes, 0)
  for (let i = 0; i < 30; i++) {
    player.z -= 0.08
    follow(0.04, 5 + i * 0.04)
  }
  assert.equal(writes, 1)
  assert.deepEqual(restore(JSON.stringify(state)).story.sheep, [2, 0, 0])
})
