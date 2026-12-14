import test from 'node:test'
import assert from 'node:assert/strict'
import { Obstacles, limit } from '../src/collisions.js'
import { height } from '../src/terrain.js'
import { PerspectiveCamera, Vector3 } from 'three'
import { follow } from '../src/camera.js'

test('Бег не позволяет пройти сквозь ограду', () => {
  const map = new Obstacles()
  for (let x = -2; x <= 2; x += 0.4) map.add(x, 0, 0.125)
  const p = { x: 0.2, z: 2 }
  for (let i = 0; i < 36; i++) map.move(p, 0, -4.7 * 0.06)
  assert.ok(p.z > 0 && p.z < 0.4)
})

test('У границы можно идти вдоль неё', () => {
  const map = new Obstacles()
  const p = { x: limit, z: 0 }
  for (let i = 0; i < 30; i++) map.move(p, 0.1, 0.1)
  assert.ok(Math.hypot(p.x, p.z) <= limit + 1e-8 && p.z > 2)
})

test('Камера приближается перед стеной и возвращается после поворота', () => {
  const map = new Obstacles()
  map.add(0, 10, 0.5, true)
  const camera = new PerspectiveCamera(54, 2)
  const rig = follow(camera, map)
  const start = new Vector3(0, height(0, 8), 8)
  rig.update(start, 0)
  assert.ok(camera.position.z < 9.5)
  rig.orbit(Math.PI / 0.006, 0)
  for (let i = 0; i < 50; i++) rig.update(start, 1 / 30)
  assert.ok(camera.position.z < 5)
})
