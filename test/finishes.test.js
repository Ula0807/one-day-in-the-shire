import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BoxGeometry } from 'three'
import { seat } from '../src/corner.js'
import { bands, tankard } from '../src/cooperage.js'
import { finishedShape } from '../src/finishes.js'
import { unpackTavern, facade } from '../src/tavern.js'

function checkTiles(geo) {
  const { uv, position } = geo.attributes
  assert.equal(uv.count, position.count)
  assert.ok(position.array.every(Number.isFinite))
  assert.ok(uv.array.every((v) => v > 0 && v < 1))
  const tile = (i) => {
    const j = geo.index ? geo.index.getX(i) : i
    return Math.floor(uv.getX(j) * 3) + 3 * Math.floor(uv.getY(j) * 2)
  }
  const n = geo.index?.count ?? uv.count
  for (let i = 0; i < n; i += 3) {
    assert.equal(tile(i), tile(i + 1))
    assert.equal(tile(i), tile(i + 2))
  }
}
test('Детали скамьи, бочки и кружки не пересекают швы атласа', () => {
  for (const make of [seat, bands, tankard]) {
    const geo = make()
    assert.equal(geo.userData.carved, true)
    checkTiles(geo)
  }
})
test('На фасаде остаётся только здание, исходная модель сохраняется', () => {
  const data = readFileSync(new URL('../src/tavern.bin', import.meta.url))
  const { inn } = unpackTavern(Uint8Array.from(data).buffer)
  const original = inn.index.array.slice()
  const visible = facade(inn)
  assert.ok(visible.index.count > 0 && visible.index.count < original.length)
  assert.deepEqual(
    visible.index.array,
    original.filter((i) => inn.userData.parts[i] === 0),
  )
  assert.deepEqual(inn.index.array, original)
  checkTiles(visible)
})
test('Общие формы сохраняют исходную развёртку при смене материала', () => {
  const box = new BoxGeometry()
  const original = box.attributes.uv.array.slice()
  const first = finishedShape(box, 'box', false)
  assert.equal(first, finishedShape(box, 'box', true))
  assert.notEqual(first, finishedShape(box, 'masonry', false))
  checkTiles(first)
  assert.deepEqual(box.attributes.uv.array, original)
})
