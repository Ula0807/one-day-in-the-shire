import test from 'node:test'
import assert from 'node:assert/strict'
import { environment, footsteps, preferences, seam } from '../src/audio.js'
import { soundtrack } from '../src/music.js'
import { restore, newDay } from '../src/storage.js'

test('Громкость — старый профиль, безопасные пределы и новый день', () => {
  const save = restore(JSON.stringify({ version: 1, story: { q: 5 } }))
  assert.deepEqual(preferences(save.sound), preferences())
  save.sound = preferences({
    master: 37,
    music: 0,
    effects: 101,
    ambience: -1,
    muted: true,
  })
  const copy = restore(JSON.stringify(newDay(save)))
  assert.deepEqual(copy.sound, {
    master: 37,
    music: 0,
    effects: 100,
    ambience: 0,
    muted: true,
  })
  assert.equal(preferences({ music: NaN }).music, preferences().music)
})

test('У берега вода громче и меняет сторону при повороте. В доме слышен только камин', () => {
  const bank = environment(5.8, 4, 0)
  assert.ok(bank.river[0] > environment(3, 4, 0).river[0])
  assert.equal(environment(-1, 4, 0).river[0], 0)
  assert.ok(bank.river[1] > 0 && environment(5.8, 4, Math.PI).river[1] < 0)
  const hill = environment(-22, 0, 0)
  assert.ok(hill.wind[0] > bank.wind[0] && hill.birds[0] < bank.birds[0])
  const fire = { x: 1, z: 0 },
    inside = environment(2, 0, 0, fire)
  assert.deepEqual(Object.keys(inside), ['fireplace'])
  assert.ok(inside.fireplace[0] > environment(-4, 3, 0, fire).fireplace[0])
})

test('Шаги чередуются по поверхности и зависят от пройденного расстояния', () => {
  function steps(speed) {
    const step = footsteps(() => 0)
    const clips = Array.from({ length: 300 }, () =>
      step(speed / 30, speed > 3, () => speed > 3),
    ).filter(Boolean)
    for (let i = 1; i < clips.length; i++)
      assert.notEqual(clips[i - 1], clips[i])
    return clips
  }
  assert.equal(steps(0).length, 0)
  const walk = steps(2.24),
    run = steps(4.7)
  assert.ok(run.length > walk.length)
  assert.equal(new Set(walk).size, 3)
  assert.equal(new Set(run).size, 3)
  assert.ok(walk.every((name) => name.startsWith('grass_step_')))
  assert.ok(run.every((name) => name.startsWith('path_step_')))
})

test('Стык фоновой петли плавно возвращается к началу', () => {
  const wave = new Float32Array(24000).fill(0.5)
  wave.fill(-0.5, 12000)
  seam({ sampleRate: 24000, getChannelData: () => wave })
  assert.ok(Math.abs(wave.at(-1) - wave[6000]) < 0.001)
})

function setup(t) {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const streams = [],
    levels = []
  globalThis.Audio = class {
    paused = true
    duration = 120
    starts = 0
    constructor() {
      streams.push(this)
    }
    set src(url) {
      this.url = url
      this.currentTime = 0
      this.onloadedmetadata?.()
    }
    play() {
      if (this.blocked) return Promise.reject(Error('autoplay'))
      this.starts++
      this.paused = this.url.endsWith('.wav')
      if (this.delayed) return new Promise(() => {})
      return Promise.resolve()
    }
    pause() {
      this.paused = true
    }
    removeAttribute() {}
    load() {
      this.currentTime = 0
    }
  }
  const ctx = {
    currentTime: 0,
    createGain() {
      const gain = {
        cancelScheduledValues() {},
        setValueAtTime() {},
        linearRampToValueAtTime(value, end) {
          this.value = value
          this.end = end
        },
      }
      levels.push(gain)
      return { gain, connect() {} }
    },
    createMediaElementSource: () => ({ connect() {} }),
  }
  const music = soundtrack(ctx, {}, '/audio/')
  t.after(() => {
    music.dispose()
    delete globalThis.Audio
  })
  async function tick(seconds = 0.2) {
    ctx.currentTime += seconds
    t.mock.timers.tick(seconds * 1000)
    await Promise.resolve()
    await Promise.resolve()
  }
  return { music, streams, levels, tick }
}

test('Два потока — цикл без повторного запуска с тихого хвоста', async (t) => {
  const {
    music,
    streams: [a, b],
    tick,
    levels,
  } = setup(t)
  music.resume()
  await tick()
  assert.match(a.url, /shire_day/)
  assert.equal(levels[0].end, 2.7)
  a.currentTime = 117
  await tick()
  assert.match(b.url, /exploration/)
  await tick(3)
  assert.ok(a.paused && !b.paused)
  b.currentTime = 118
  await tick()
  await tick(3)
  assert.ok(!a.paused && b.paused)
  assert.equal(a.currentTime, 0)
  assert.equal(a.starts, 2)
})

test('Дом приглушает тот же поток. После полного цикла в таверне сохраняется позиция прогулки', async (t) => {
  const {
    music,
    streams: [a, b],
    tick,
    levels,
  } = setup(t)
  music.resume()
  await tick()
  a.currentTime = 43
  music.zone('study')
  music.resume()
  assert.equal(a.starts, 1)
  assert.equal(levels[0].value, 0.32)
  music.zone()
  music.zone('tavern')
  await tick()
  await tick(3)
  assert.match(b.url, /tavern/)
  assert.ok(a.paused)
  b.currentTime = 119
  await tick()
  await tick(3)
  assert.match(a.url, /tavern/)
  assert.equal(a.currentTime, 0)
  music.zone()
  await tick()
  await tick(3)
  assert.match(b.url, /shire_day/)
  assert.equal(b.currentTime, 43)
  assert.ok(!b.paused && a.paused)
})

test('Отказ autoplay, повторный жест, быстрый выход и сворачивание не создают дубликатов', async (t) => {
  const { music, streams, tick } = setup(t)
  const [a, b] = streams
  a.blocked = true
  music.resume()
  await tick()
  assert.ok(a.paused)
  a.blocked = false
  music.resume()
  await tick()
  music.zone('tavern')
  music.zone()
  await tick(4)
  assert.ok(!a.paused && b.paused)
  a.currentTime = 21
  music.suspend()
  await tick(10)
  assert.ok(streams.every((s) => s.paused))
  music.resume()
  music.resume()
  await tick()
  assert.equal(a.currentTime, 21)
  assert.equal(a.starts, 2)
  assert.equal(streams.length, 2)
})

test('WebKit — при движении часов после перемотки переход не ждёт зависшего play()', async (t) => {
  const {
    music,
    streams: [a, b],
    tick,
    levels,
  } = setup(t)
  music.resume()
  await tick()
  b.delayed = true
  b.readyState = 2
  music.zone('tavern')
  await tick()
  assert.equal(levels[0].value, 1)
  b.currentTime = 0.25
  await tick()
  await tick(3)
  assert.ok(a.paused && !b.paused)
  assert.equal(levels[0].value, 0)
  assert.ok(levels[1].value > 0)
})
