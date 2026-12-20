import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  Group,
  Scene,
  PerspectiveCamera,
  Mesh,
  BufferGeometry,
  Float32BufferAttribute,
  MeshStandardMaterial,
  Texture,
} from 'three'
import { accents, placeAccents } from '../src/gardenAccents.js'

test('Все восемь посадок автономны, обе дистанции используют одни UV, нормали и материалы', () => {
  assert.equal(accents.length, 8)
  assert.equal(new Set(accents.map(([id]) => id)).size, 8)
  for (const [name] of accents) {
    const file = readFileSync(
      new URL('../public/botany/' + name + '.glb', import.meta.url),
    )
    assert.equal(file.toString('ascii', 0, 4), 'glTF')
    assert.equal(file.readUInt32LE(8), file.length)
    const g = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)))
    assert.equal(g.asset.extras.source, 'https://polyhaven.com/a/' + name)
    assert.match(g.asset.copyright, /CC0/)
    assert.ok(
      g.images.every(
        (i) => i.bufferView != null && i.mimeType === 'image/webp',
      ),
    )
    assert.ok(g.buffers.every((b) => !b.uri))
    const levels = g.scenes.map(
      (s) => g.meshes[g.nodes[s.nodes[0]].mesh].primitives,
    )
    assert.equal(levels.length, 2)
    const [near, far] = levels
    assert.equal(near.length, far.length)
    assert.ok(near.length > 0)
    for (const [i, p] of near.entries()) {
      assert.deepEqual(p.attributes, far[i].attributes)
      assert.equal(p.material, far[i].material)
      const m = g.materials[p.material]
      assert.ok(
        m.pbrMetallicRoughness.baseColorTexture &&
          m.pbrMetallicRoughness.metallicRoughnessTexture &&
          m.normalTexture,
      )
      const { POSITION, NORMAL, TEXCOORD_0 } = p.attributes
      for (const a of [NORMAL, TEXCOORD_0])
        assert.equal(g.accessors[a].count, g.accessors[POSITION].count)
      const reduced = g.accessors[far[i].indices].count
      assert.ok(reduced > 0 && reduced < g.accessors[p.indices].count)
    }
  }
})

test('На границе дальности сохраняется ровно одна группа без дрожания', () => {
  const camera = new PerspectiveCamera(),
    scene = new Scene()
  placeAccents(
    scene,
    () => 0,
    accents.map(() => [new Group(), new Group()]),
  )
  scene.updateMatrixWorld()
  assert.equal(scene.children.length, 8)
  for (const lod of scene.children) {
    for (const [d, level] of [
      [5, 0],
      [18, 1],
      [15.5, 1],
      [13, 0],
      [15.5, 0],
    ]) {
      camera.position.copy(lod.position)
      camera.position.z += d
      camera.updateMatrixWorld()
      lod.update(camera)
      assert.deepEqual(
        lod.children.map((c) => c.visible),
        [level === 0, level === 1],
      )
    }
  }
})

test('Корень повторяет склон один раз для общей геометрии даже при пропуске других GLB', () => {
  const scene = new Scene(),
    pos = new Float32BufferAttribute([0, 0.1, 0, 0, 0, 1, 0.1, 0, 1], 3)
  const material = new MeshStandardMaterial({ map: new Texture() })
  const surface = (x, z) => x * 0.2 - z * 0.1
  const levels = [0, 1].map(
    () =>
      new Mesh(new BufferGeometry().setAttribute('position', pos), material),
  )
  placeAccents(
    scene,
    surface,
    accents.map(([name]) => (name === 'single_root' ? levels : null)),
  )
  assert.equal(scene.children.length, 1)
  scene.updateMatrixWorld()
  const lod = scene.children[0]
  const point = lod.position
    .clone()
    .fromBufferAttribute(pos, 1)
    .applyMatrix4(lod.matrixWorld)
  assert.ok(
    Math.abs(
      point.y -
        surface(point.x, point.z) -
        (lod.position.y - surface(lod.position.x, lod.position.z)),
    ) < 1e-6,
  )
  assert.deepEqual(
    levels[0].geometry.boundingBox,
    levels[1].geometry.boundingBox,
  )
})
