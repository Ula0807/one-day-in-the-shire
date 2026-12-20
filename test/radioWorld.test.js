import assert from 'node:assert/strict'
import test from 'node:test'
import { receiverAudio } from '../src/radio.js'

test('Только сама песня приглушает мир, в том числе после паузы и буферизации', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let media
  globalThis.Audio = class {
    constructor() {
      media = this
    }
    load() {}
    play() {
      this.paused = false
      return Promise.resolve()
    }
    pause() {
      this.paused = true
      this.onpause()
    }
    removeAttribute() {}
  }
  const ramps = []
  const param = {
    value: 1,
    cancelScheduledValues() {},
    setValueAtTime() {},
    linearRampToValueAtTime(value, end) {
      this.value = value
      ramps.push([value, end])
    },
  }
  const ctx = {
    currentTime: 0,
    state: 'running',
    createGain: () => ({
      gain: { ...param, linearRampToValueAtTime() {} },
      connect() {},
    }),
    createMediaElementSource: () => ({ connect: (node) => node }),
    addEventListener() {},
    removeEventListener() {},
  }
  const music = { fadeOut() {}, suspend() {}, resume() {} }
  const radio = receiverAudio(ctx, {}, music, '/', () => true, param)
  t.after(() => {
    radio.dispose()
    delete globalThis.Audio
  })
  for (const reason of ['off', 'distance', 'end', 'error']) {
    ramps.length = 0
    radio.start(
      () => true,
      () => assert.fail('Нет полного прослушивания'),
      () => {},
    )
    media.onplaying()
    t.mock.timers.tick(435)
    assert.deepEqual(ramps, [])
    media.onplaying()
    media.onplaying()
    assert.deepEqual(ramps, [[0.25, 0.45]])
    media.onwaiting()
    assert.equal(param.value, 1)
    media.onplaying()
    radio.hold(true)
    assert.equal(param.value, 1)
    radio.hold(false)
    media.onplaying()
    assert.equal(param.value, 0.25)
    if (reason === 'off') radio.stop()
    if (reason === 'distance') radio.move(5.1)
    if (reason === 'end') {
      media.ended = true
      media.onended()
      media.ended = false
    }
    if (reason === 'error') {
      media.error = {}
      media.onerror()
      media.error = null
    }
    media.onplaying()
    t.mock.timers.tick(400)
    assert.equal(radio.busy, false)
    assert.deepEqual(ramps.at(-1), [1, 0.8])
  }
})
