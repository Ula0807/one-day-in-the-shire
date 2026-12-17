import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { curtains, runner, pillow } from '../src/textiles.js'
import { models } from '../src/keepsakes.js'
import { armchair } from '../src/decor.js'
import { volumes, quill } from '../src/scribe.js'
test('Камень и обивка отделены от декора, сетки конечны', () => {
  for (const g of [
    curtains(),
    runner(),
    pillow(),
    armchair(),
    models.grave(),
    volumes(),
    quill(),
  ]) {
    for (const a of Object.values(g.attributes))
      assert.ok(a.array.every(Number.isFinite))
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
    if (g.groups.length)
      assert.equal(
        g.groups.reduce((n, x) => n + x.count, 0),
        g.index.count,
      )
  }
  assert.equal(armchair().groups.length, 3)
  assert.equal(models.grave().groups.length, 2)
})
test('Новые карты WebP содержат только пиксели без EXIF и служебных путей', () => {
  for (const name of [
    'lichen_rock',
    'mossy_stone_wall',
    'velour_velvet',
    'poly_wool_herringbone',
    'rough_linen',
    'wool_boucle',
    'quatrefoil_jacquard_fabric',
  ]) {
    const b = readFileSync('public/materials/' + name + '.webp')
    assert.equal(b.toString('ascii', 8, 16), 'WEBPVP8 ')
    const size = b.readUInt32LE(16)
    assert.equal(b.length, 20 + size + (size % 2))
  }
})
