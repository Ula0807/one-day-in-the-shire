import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { dayStage, restoreStory, advance, token, guests } from '../src/story.js'
import { newDay, restore } from '../src/storage.js'
import { dayNight, progression } from '../src/dayNight.js'
import { environment } from '../src/audio.js'
import { pond } from '../src/terrain.js'

test('Старое название фазы не меняет свет восстановленной главы', () => {
  for (const [q, step, expected] of [
    [0, -1, 0],
    [0, 5, 0],
    [1, 0, 1],
    [2, 5, 2],
    [3, 0, 3],
    [4, -1, 4],
    [4, 4, 4],
    [4, 5, 5],
    [5, -1, 6],
  ]) {
    const s = restoreStory({ q, step, phase: 'День' })
    const tick = progression(s)
    assert.equal(tick(0, true), expected)
    assert.equal(tick(86400, false), expected)
    assert.equal(tick(0, true), expected)
  }
})

test('Переход занимает 20 секунд и продолжается с текущего света при быстром прохождении', () => {
  const s = restoreStory()
  const tick = progression(s)
  s.q = 1
  assert.equal(tick(0, true), 0)
  assert.equal(tick(10, true), 0.5)
  s.q = 2
  assert.equal(tick(0, false), 0.5)
  assert.equal(tick(10, false), 1.25)
  assert.equal(tick(10, true), 2)
  assert.equal(tick(60, true), 2)
})

test('Зажигание фонариков, приглашения, финал, немедленный выход и новый день', () => {
  const save = restore(
    JSON.stringify({
      version: 1,
      story: { q: 4, step: 4 },
      sound: { music: 28 },
    }),
  )
  const s = save.story
  const tick = progression(s)
  const act = (id) => advance(save, token(s), id)
  assert.equal(tick(0, false), 4)
  assert.ok(act('lamps'))
  for (const id of guests.filter((g) => g !== 'tihon')) {
    assert.ok(act(id))
    assert.equal(dayStage(s), 5)
    assert.equal(act(id), false)
  }
  assert.equal(tick(20, true), 5)
  assert.ok(act('tihon'))
  assert.equal(tick(10, false), 5.5)
  assert.equal(tick(0, true), 6)
  assert.equal(tick(1, false), 6)
  const loaded = restore(JSON.stringify(save))
  assert.equal(progression(loaded.story)(0, true), 6)
  assert.equal(loaded.story.coins, 240)
  assert.equal(loaded.stats.completed, 1)
  const reset = newDay(loaded)
  assert.equal(dayStage(reset.story), 0)
  assert.deepEqual(reset.sound, save.sound)
  assert.deepEqual(reset.stats, save.stats)
})

test('Свет и звуки у пруда меняются без новых источников света', () => {
  const scene = new T.Scene()
  function lamps(name) {
    const m = new T.InstancedMesh(
      new T.BufferGeometry(),
      new T.MeshLambertMaterial(),
      1,
    )
    m.name = name
    scene.add(m)
    return m.material
  }
  const pane = lamps('pane'),
    lantern = lamps('lantern')
  const water = new T.Mesh(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      uniforms: { reflection: { value: new T.Color() } },
    }),
  )
  water.name = 'pond'
  scene.add(water)
  const s = restoreStory()
  const light = dayNight(scene, s)
  const stars = scene.getObjectByName('stars-and-fireflies')
  const sound = () => environment(...pond, 0, null, light.birds)
  const day = sound()
  assert.equal(day.birds[0], environment(...pond, 0, null).birds[0])
  assert.equal(lantern.emissiveIntensity, 0)
  assert.equal(stars.visible, false)
  s.q = 4
  light.update(20)
  const golden = lantern.emissiveIntensity
  assert.ok(golden > 0 && pane.emissive.r > 0)
  assert.ok(sound().birds[0] > 0 && sound().birds[0] < day.birds[0])
  s.q = 5
  assert.equal(sound().birds[0], 0) // before the first frame outside
  light.update(0)
  assert.ok(lantern.emissiveIntensity > golden)
  assert.equal(stars.visible, true)
  assert.equal(sound().birds[0], 0)
  assert.deepEqual(sound().wind, day.wind)
  assert.deepEqual(sound().river, day.river)
  assert.equal(scene.children.filter((o) => o.isLight).length, 2)
})
