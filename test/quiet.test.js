import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { fullPlay } from '../src/radio.js'
import { follow } from '../src/camera.js'
import { corner, receiver } from '../src/corner.js'
import { Obstacles } from '../src/collisions.js'
import { fresh } from '../src/play.js'
import { joys } from '../src/joys.js'
import { awards, finds } from '../src/joyText.js'
import {
  newGame,
  newDay,
  replaceProgress,
  persist,
  load,
  slot,
} from '../src/storage.js'

test('Достижение требует естественного окончания и непрерывного покрытия записи', () => {
  const ranges = (...values) => ({
    length: values.length,
    start: (i) => values[i][0],
    end: (i) => values[i][1],
  })
  const song = {
    duration: 119.56,
    ended: true,
    currentTime: 119.56,
    playbackRate: 1,
    played: ranges([0, 44.82], [44.83, 119.56]),
  }
  assert.ok(fullPlay(song))
  for (const change of [
    { ended: false },
    { error: {} },
    { muted: true },
    { volume: 0 },
    { seeking: true },
    { playbackRate: 2 },
    { duration: NaN },
    { played: ranges() },
    { played: ranges([119, 119.56]) },
    { played: ranges([0, 10], [115, 119.56]) },
    { played: ranges([0, 110]) },
  ])
    assert.equal(fullPlay({ ...song, ...change }), false)
})

test('21 прежняя награда и семь находок не раскрывают секрет радио', () => {
  const save = fresh(),
    notices = []
  const old = Object.keys(awards).filter((k) => k !== 'own_wave')
  save.achievements = [...old]
  save.joys = { found: Object.keys(finds) }
  const init = (s) =>
    joys(
      s,
      () => {},
      (id) => notices.push(id),
    )
  const log = init(save)
  assert.deepEqual(save.achievements, old)
  assert.equal(save.joys.found.length, 7)
  log.heard()
  log.heard()
  const next = newDay(JSON.parse(JSON.stringify(save)))
  init(next).heard()
  assert.deepEqual(notices, ['own_wave'])
  assert.equal(next.achievements.length, 22)
  assert.deepEqual(next.joys.found, save.joys.found)
  const reset = newGame(next)
  const again = init(reset)
  assert.deepEqual(reset.joys.found, [])
  assert.deepEqual(reset.achievements, [])
  again.heard()
  assert.deepEqual(notices, ['own_wave', 'own_wave'])
})
test('Начать заново оставляет только настройки и блокирует отложенную запись старого состояния', (t) => {
  const items = new Map([['foreign', 'kept']])
  globalThis.localStorage = {
    getItem: (k) => items.get(k),
    setItem: (k, v) => items.set(k, v),
  }
  t.after(() => delete globalThis.localStorage)
  const settings = {
    running: true,
    quality: 'low',
    sound: { effects: 28, music: 61, muted: true, ambience: 32, master: 88 },
    diagnostics: true,
  }
  const before = {
    ...fresh(),
    ...settings,
    total: 63,
    stats: { completed: 2, feeds: 3, ponyPets: 4 },
    joys: { listened: true, apple: 45, found: Object.keys(finds) },
    achievements: Object.keys(awards),
    until: { 'apple-0': Date.now() + 10000 },
    lines: { ada: 3 },
  }
  Object.assign(before.story, { q: 5, coins: 240, pets: 50 })
  before.bag.apple = 8
  joys(before, () => {}, () => {})
  assert.ok(persist(before))
  assert.ok(replaceProgress(before, newGame(before)))
  assert.ok(!replaceProgress(before, newDay(before)))
  assert.ok(!persist(before))
  assert.deepEqual(load(), { ...fresh(), ...settings })
  assert.deepEqual([...items.keys()], ['foreign', slot])
})
test('Закрытое хранилище не помечает старую игру удалённой', (t) => {
  const save = fresh()
  globalThis.localStorage = {
    setItem() {
      throw Error()
    },
  }
  t.after(() => delete globalThis.localStorage)
  assert.equal(replaceProgress(save, newGame(save)), false)
  globalThis.localStorage.setItem = () => {}
  assert.ok(persist(save))
})
test('Камера лавочки уступает ручному повороту и не возвращается самопроизвольно', () => {
  const camera = new PerspectiveCamera(50, 0.46, 0.05, 160)
  const rig = follow(camera, new Obstacles())
  const p = new Vector3(corner.x, 1.3, corner.z)
  rig.orbit(-160, 0)
  rig.faceVillage(corner.a)
  for (let i = 0; i < 80; i++) rig.update(p, 0.05, true)
  assert.ok(Math.abs(rig.yaw + 0.19) < 0.001)
  rig.orbit(100, 20)
  const yaw = rig.yaw
  for (let i = 0; i < 80; i++) rig.update(p, 0.05, true)
  assert.equal(rig.yaw, yaw)
  rig.leaveView()
  rig.update(p, 0.05)
  assert.equal(rig.yaw, yaw)
})
test('Радио стоит на досках за пределами посадочного места', () => {
  const g = receiver()
  g.computeBoundingBox()
  const { min, max } = g.boundingBox
  assert.ok(Math.abs(min.y) < 0.00001)
  assert.ok(min.x + 0.785 > 0.45 && max.x + 0.785 < 1.12)
  assert.ok(min.z + 0.043 > -0.14 && max.z + 0.043 < 0.285)
  for (const a of Object.values(g.attributes))
    assert.ok(a.array.every(Number.isFinite))
})
