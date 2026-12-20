import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Vector3 } from 'three'
import { roofGrass } from '../src/roofGrass.js'
import { plot } from '../src/vegetablePatch.js'
import { height } from '../src/terrain.js'

for (const name of [
  'Lantern',
  'brass_diya_lantern',
  'wooden_lantern_01',
  'vintage_oil_lamp',
  'lantern_chandelier_01',
  'cabbage',
  'leaves',
]) {
  test(
    name + ' сохраняет UV и нормали, без встроенных источников света',
    () => {
      const b = readFileSync(
        new URL('../public/samples/' + name + '.glb', import.meta.url),
      )
      assert.equal(b.toString('ascii', 0, 4), 'glTF')
      assert.equal(b.readUInt32LE(8), b.length)
      const gltf = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)))
      assert.ok(!gltf.extensionsUsed?.includes('KHR_lights_punctual'))
      for (const { primitives } of gltf.meshes) {
        for (const { attributes } of primitives) {
          const n = gltf.accessors[attributes.POSITION].count
          assert.ok(n > 0)
          for (const key of ['NORMAL', 'TEXCOORD_0'])
            assert.equal(gltf.accessors[attributes[key]].count, n)
        }
      }
      // The distant crop reuses the main scan's textures at runtime.
      if (name === 'leaves') return
      assert.ok(
        gltf.materials.some(
          (m) => m.normalTexture && m.pbrMetallicRoughness.baseColorTexture,
        ),
      )
      for (const image of gltf.images) {
        assert.equal(image.mimeType, 'image/webp')
        assert.ok(gltf.bufferViews[image.bufferView].byteLength > 0)
      }
    },
  )
}

test('Общий край грядок утоплен в дёрн, гребни возвышаются до 12 см', () => {
  const g = plot()
  const { position, edgeMix } = g.attributes
  let peak = 0
  for (let i = 0; i < position.count; i++) {
    const delta = position.getY(i) - height(position.getX(i), position.getZ(i))
    assert.ok(delta > -0.041 && delta < 0.12)
    if (edgeMix.getX(i) === 0) assert.ok(delta < 0)
    peak = Math.max(peak, delta)
  }
  assert.ok(peak > 0.1)
})

test('Дальняя трава остаётся на двух верхних профилях, границы пучков различаются', () => {
  const roof = roofGrass(0, 0, 0, 0, 3.58, 2.88)
  const camera = { position: new Vector3(0, 2, 18) }
  const reach = roof.geometry.attributes.reach.array
  for (let i = 1; i < reach.length; i++) assert.ok(reach[i - 1] > reach[i])
  for (const density of [1, 0.73]) {
    roof.userData.selectGrass(camera, { low: false, density })
    assert.equal(roof.count, Math.ceil(reach.length * density))
  }
  roof.userData.selectGrass(camera, { low: true, density: 0.32 })
  assert.equal(roof.count, 0)
})
