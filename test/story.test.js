import { isHeroLine, lines } from '../src/dialogues.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  advance,
  events,
  flock,
  guests,
  locationFor,
  objective,
  recipe,
  token,
} from '../src/story.js'
import { fresh, tend, take, harvest } from '../src/play.js'
import { restore, newDay } from '../src/storage.js'
import { itemDetails, goods } from '../src/campaign.js'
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
  assert.deepEqual(save.story.invited, ['tihon'])
  assert.equal(advance(save, token(save.story), 'tihon'), false)
  for (const id of guests.slice(1).reverse()) doTask(id)
  doTask('tihon')
  assert.equal(save.story.coins, 240)
  assert.equal(save.stats.completed, 1)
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

function legacy(story) {
  return restore(
    JSON.stringify({
      version: 1,
      story: { pets: 12, ...story },
      total: 43,
      bag: { apple: 7, lavender: 2 },
      quality: 'low',
      running: true,
      diagnostics: true,
      lines: { ada: 7 },
    }),
  )
}

test('Сохранения 0.6 — Бильбо дома, приглашённые у Мерри, праздник после финала', () => {
  for (const q of [1, 2, 3, 4])
    assert.equal(locationFor('ada', legacy({ q }).story), 'study')
  const s = legacy({ q: 4, step: 5, invited: ['olh', 'ruta', 'olh'] })
  assert.deepEqual(s.story.invited, ['tihon', 'olh', 'ruta'])
  assert.deepEqual(
    guests.map((id) => locationFor(id, s.story)),
    ['tavern', undefined, 'tavern', 'tavern', 'study'],
  )
  assert.equal(s.story.coins, 140)
  assert.equal(s.bag.apple, 7)
  const done = legacy({ q: 5 })
  assert.equal(done.stats.completed, 1)
  assert.ok(guests.every((id) => locationFor(id, done.story) === 'tavern'))
  assert.equal(advance(done, token(done.story), 'tihon'), false)
  assert.equal(done.story.coins, 240)
  assert.deepEqual(restore(JSON.stringify(done)), done)
})

test('Одна и та же тройка овечек до задания, во время него и после награды', async () => {
  const { Scene } = await import('three')
  const { shepherd } = await import('../src/storyWorld.js')
  const scene = new Scene(),
    state = fresh()
  const tick = shepherd(
    scene,
    state,
    { x: 0, z: 8 },
    () => {},
    () => {},
  )
  const herd = tick(0, 0)
  assert.deepEqual(
    herd.map((a) => a.id),
    ['lost-0', 'lost-1', 'lost-2'],
  )
  assert.deepEqual(
    herd.map((a) => [a.name, a.x, a.z]),
    flock.map((f) => f.slice(0, 3)),
  )
  assert.equal(advance(state, token(state.story), herd[0].name), false)
  tend(state, herd[0], false, 0)
  assert.equal(state.story.pets, 1)
  state.story = legacy({ q: 3, step: 0, sheep: [2, 1, 0] }).story
  assert.deepEqual(state.story.sheep, [2, 1, 0])
  assert.equal(tick(0, 1)[0].x, flock[0][3])
  state.story.sheep = [2, 2, 2]
  assert.ok(advance(state, token(state.story), 'ruta'))
  for (const q of [4, 5]) {
    state.story = legacy({ q }).story
    assert.equal(tick(0, q), herd)
    assert.deepEqual(
      herd.map((a) => [a.x, a.z]),
      flock.map((f) => f.slice(3, 5)),
    )
    assert.equal(scene.children.length, 3)
    tend(state, herd[2], false, q * 3000)
    assert.equal(state.story.pets, 13)
  }
})

test('Новый день сохраняет статистику и настройки, прохождение начинается с нуля', () => {
  for (const q of [1, 3, 4, 5]) {
    const state = legacy({
      q,
      step: q === 4 ? 5 : 0,
      invited: ['ada'],
      sheep: [2, 0, 1],
    })
    state.sound = { volume: 0.6 }
    state.achievements = ['example']
    state.stats.feeds = 9
    state.stats.ponyPets = 6
    take(state, harvest[0], Date.now())
    const day = restore(JSON.stringify(newDay(state)))
    assert.deepEqual(day.story, { ...fresh().story, pets: 12 })
    assert.deepEqual(day.bag, fresh().bag)
    assert.deepEqual(day.lines, {})
    assert.deepEqual(day.until, {})
    for (const key of [
      'stats',
      'quality',
      'diagnostics',
      'running',
      'total',
      'sound',
      'achievements',
    ])
      assert.deepEqual(day[key], state[key])
    assert.ok(guests.every((id) => locationFor(id, day.story) === undefined))
    for (const id of [
      'ruta',
      'sill',
      'crumbs',
      'tihon',
      'plyusha',
      'pie',
      'ruta',
    ])
      assert.ok(advance(day, token(day.story), id))
    assert.equal(day.story.coins, 25)
    assert.equal(day.story.goods.pie, 1)
  }
})

test('Карточки всех находок и сюжетных предметов имеют название, описание и категорию или количество', () => {
  const state = fresh()
  for (const kind of [...Object.keys(state.bag), ...Object.keys(goods)]) {
    const [title, desc] = itemDetails(state, kind)
    assert.doesNotMatch(title + desc, /undefined|null|NaN/)
    assert.ok(desc)
    assert.ok(title.endsWith(goods[kind] ? ' · Сюжетный предмет' : ' · 0'))
  }
})

test('За чаем у Бильбо третью реплику произносит Ульяна', () => {
  assert.equal(lines.teaEnd[2], 'Может, в другой раз?')
  assert.deepEqual(
    lines.teaEnd.map((_, i) => isHeroLine('teaEnd', i)),
    [false, false, true, false],
  )
  for (const name of ['pippin', 'plyusha']) assert.ok(isHeroLine(name, 1))
})
