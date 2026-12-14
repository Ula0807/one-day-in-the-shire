import test from 'node:test'
import assert from 'node:assert/strict'
import { controls } from '../src/controls.js'

test('Бег переключается отдельным касанием и сохраняется после остановки', (t) => {
  const pointer = (pointerId, clientX = 50, clientY = 0) => ({
    button: 0, pointerId, clientX, clientY,
  })
  const pad = {
    firstElementChild: { style: {} },
    getBoundingClientRect: () => ({ x: 0, y: 0, width: 100, height: 100 }),
    setPointerCapture() {},
  }
  const label = {}
  const run = {
    setPointerCapture() {},
    setAttribute() {},
    contains: (el) => el === run,
    querySelector: () => label,
  }
  const canvas = { setPointerCapture() {} }
  globalThis.window = {}
  globalThis.document = {
    querySelector: (id) => id === '#pad' ? pad : run,
    elementFromPoint: () => run,
    addEventListener() {},
  }
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
  })
  let turn = 0
  const input = controls(canvas, (dx) => { turn += dx })
  pad.onpointerdown(pointer(1))
  assert.equal(input.read().fast, false)
  canvas.onpointerdown(pointer(2))
  run.onpointerdown(pointer(3))
  run.onpointerup(pointer(3))
  run.onclick({ detail: 1, pointerType: 'touch' })
  canvas.onpointermove(pointer(2, 70))
  assert.equal(turn, 20)
  assert.equal(label.textContent, 'Бег')
  assert.deepEqual(input.read(), { x: 0, z: -1, fast: true })
  pad.onpointerup(pointer(1))
  assert.deepEqual(input.read(), { x: 0, z: 0, fast: true })
  run.onpointerdown(pointer(4))
  run.onpointercancel(pointer(4))
  input.reset()
  pad.onpointerdown(pointer(5))
  assert.deepEqual(input.read(), { x: 0, z: -1, fast: true })
  run.onpointerdown(pointer(6))
  run.onpointerup(pointer(6))
  assert.equal(input.read().fast, false)
  assert.equal(label.textContent, 'Шаг')
})
