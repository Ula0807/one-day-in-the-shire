import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Scene, PerspectiveCamera } from 'three'
import { meadow, meadowTuft } from '../src/meadow.js'
import { linePaths } from '../src/paths.js'
import { surface } from '../src/bank.js'
import { trailField } from '../src/terrain.js'

test('Травинки растут в разных плоскостях и закреплены у земли', () => {
  const geo = meadowTuft()
  const { position, normal, color } = geo.attributes
  assert.ok(geo.index.array.every((i) => i < position.count))
  for (const a of [position, normal, color])
    assert.ok(a.array.every(Number.isFinite))
  geo.computeBoundingBox()
  const { min, max } = geo.boundingBox
  assert.ok(min.x < 0 && max.x > 0 && min.z < 0 && max.z > 0)
  assert.equal(min.y, 0)
  assert.equal(max.y, 1)
})

test('Упрощение вдали сохраняет положение пучков и не заменяет цветы травой', () => {
  const scene = new Scene()
  const grass = meadow(scene)
  const plant = (x, y, tile) => [
    new Matrix4().makeScale(0.4, 0.25, 1).setPosition(x, y, 0),
    null,
    tile,
  ]
  grass.add([
    plant(2, 0.35, 1),
    plant(3, 0, 4),
    plant(5, 3.8, 1),
    plant(21, 1, 1),
  ])
  grass.finish()
  const mesh = scene.getObjectByName('meadow-blades')
  const camera = new PerspectiveCamera(54, 1, 0.04, 110)
  camera.rotation.y = -Math.PI / 2
  const select = ({ x, z }, quality) => {
    camera.position.set(x, 0, z)
    mesh.userData.selectGrass(camera, quality)
  }
  const high = { high: true, density: 1 }
  select({ x: 0, z: 0 }, high)
  assert.equal(mesh.count, 2)
  const m = new Matrix4()
  mesh.getMatrixAt(1, m)
  assert.ok(Math.abs(m.elements[13] - 3.8) < 1e-5)
  const version = mesh.instanceMatrix.version
  select({ x: 0.4, z: 0.44 }, high)
  assert.equal(mesh.instanceMatrix.version, version)
  select({ x: 0, z: 0 }, { low: true, density: 0.32 })
  assert.equal(mesh.count, 1)
  mesh.getMatrixAt(0, m)
  assert.equal(m.elements[12], 2)
  select({ x: 21, z: 0 }, high)
  assert.equal(mesh.count, 1)
  mesh.getMatrixAt(0, m)
  assert.equal(m.elements[12], 21)
  select({ x: -24, z: 0 }, high)
  assert.equal(mesh.count, 0)
})

test('Галька и обочины доходят до дальнего конца тропы, середина свободна', () => {
  const scene = new Scene()
  const { edge } = trailField([
    Array.from({ length: 101 }, (_, i) => ({ x: -4, z: 15 + i * 0.1 })),
  ])
  let stones = 0
  linePaths(
    scene,
    {
      put(shape, c, x, y, z) {
        if (z > 23) stones++
      },
    },
    () => {},
    edge,
  )
  const verge = scene.getObjectByName('verges')
  const m = new Matrix4()
  let tufts = 0
  for (let i = 0; i < verge.count; i++) {
    verge.getMatrixAt(i, m)
    const [x, y, z] = m.elements.slice(12)
    if (z > 23) tufts++
    assert.ok(edge(x, z) > -0.21)
    assert.ok(Math.abs(surface(x, z) - 0.014 - y) < 1e-5)
  }
  assert.ok(stones > 0 && tufts > 0)
})

test('При повороте камеры ближняя трава попадает в кадр до движения героини', () => {
  const scene = new Scene()
  const grass = meadow(scene)
  grass.add([[new Matrix4().makeTranslation(0, 0, 7), null, 1]])
  grass.finish()
  const mesh = scene.getObjectByName('meadow-blades')
  const camera = new PerspectiveCamera(54, 390 / 844, 0.04, 110)
  const quality = { high: true, density: 1 }
  mesh.userData.selectGrass(camera, quality)
  assert.equal(mesh.count, 0)
  camera.rotation.y = Math.PI
  mesh.userData.selectGrass(camera, quality)
  assert.equal(mesh.count, 1)
  camera.aspect = 844 / 390
  camera.updateProjectionMatrix()
  mesh.userData.selectGrass(camera, quality)
  assert.equal(mesh.count, 1)
})
