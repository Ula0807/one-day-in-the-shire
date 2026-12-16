import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PerspectiveCamera, Vector3 } from 'three'
import { follow } from '../src/camera.js'
import { Obstacles } from '../src/collisions.js'
import { unpackTavern } from '../src/tavern.js'
import { height } from '../src/terrain.js'
import { entrances } from '../src/rooms.js'
import { fresh, nearby } from '../src/play.js'

test('Таверна и три дерева загружаются с корректными индексами', () => {
  const data = readFileSync(new URL('../src/tavern.bin', import.meta.url))
  const { inn, trees } = unpackTavern(Uint8Array.from(data).buffer)
  assert.equal(inn.index.count, 8552 * 3)
  assert.equal(trees.length, 3)
  for (const geo of [inn, ...trees.map((t) => t.geo)]) {
    assert.ok(geo.index.array.every((i) => i < geo.attributes.position.count))
    assert.ok(geo.attributes.position.array.every(Number.isFinite))
    assert.ok(geo.attributes.color.array.every(Number.isFinite))
  }
  assert.ok(trees.every((t) => t.tips.length > 100))
})

test('По ссылке видны вывеска и дверь, вход доступен, ходьба и обзор возвращают камеру', () => {
  const rigCamera = new PerspectiveCamera(54, 1, 0.04, 110)
  const rig = follow(rigCamera, new Obstacles())
  const p = new Vector3(0, height(0, -11.2), -11.2)
  assert.equal(nearby(p, 0, entrances, [], fresh(), 0)[0].obj.id, 'tavern')
  rig.showTavern(p)
  for (const aspect of [844 / 390, 390 / 844]) {
    rigCamera.aspect = aspect
    rigCamera.updateProjectionMatrix()
    rig.update(p, 0)
    rigCamera.updateMatrixWorld()
    for (const point of [
      new Vector3(0, 3.14, -11.26),
      new Vector3(0, 1.2, -14),
    ]) {
      point.project(rigCamera)
      assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 0.8 && point.z < 1)
    }
  }
  rig.orbit(15, 0)
  assert.equal(rig.viewingTavern, false)
  rig.showTavern(p)
  p.x -= 0.1
  rig.update(p, 0.04)
  assert.equal(rig.viewingTavern, false)
})

test('У каждого дерева кора огибает ствол, а корни с мхом уходят в склон', () => {
  const data = readFileSync(new URL('../src/tavern.bin', import.meta.url))
  const { trees } = unpackTavern(Uint8Array.from(data).buffer)
  for (const { x, z, geo } of trees) {
    const { position, uv, color, normal } = geo.attributes
    assert.ok(uv.array.every(Number.isFinite))
    const used = new Set(geo.index.array)
    const n = new Vector3()
    const seamKey = (i) =>
      [
        ...new Vector3().fromBufferAttribute(position, i),
        uv.getY(i),
        ...new Vector3().fromBufferAttribute(normal, i),
      ]
        .map((v) => v.toFixed(5))
        .join(',')
    const starts = new Set(
      [...used].filter((i) => uv.getX(i) === 0).map(seamKey),
    )
    let seams = 0,
      roots = 0,
      buried = 0
    for (const i of used) {
      assert.ok(Math.abs(n.fromBufferAttribute(normal, i).length() - 1) < 1e-5)
      const u = uv.getX(i)
      assert.ok(u >= 0 && u <= 1)
      if (u === 1) {
        assert.ok(starts.has(seamKey(i)), seamKey(i))
        seams++
      }
      const dx = position.getX(i),
        dz = position.getZ(i)
      const h = height(x, z) - 0.09 + position.getY(i) - height(x + dx, z + dz)
      if (h > 1.5) assert.equal(color.getX(i), 0)
      if (Math.hypot(dx, dz) < 0.5 || color.getX(i) < 0.5) continue
      if (h < 0) buried++
      if (h > 0 && h < 0.08) roots++
    }
    assert.ok(seams > 10 && roots > 0 && buried > 0)
  }
})
