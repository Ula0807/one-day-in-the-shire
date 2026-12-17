import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { entrances, Room } from '../src/rooms.js'
import { follow } from '../src/camera.js'
import { maps } from '../src/materials.js'
import { nearby, fresh } from '../src/play.js'

// Node has no canvas. Skip painting, but build the same geometry and hit areas.
for (const name of ['wood', 'stone', 'wall']) maps[name + '-c'] = null
const canvas = new Proxy({}, { get: () => () => canvas })
globalThis.document = { createElement: () => ({ getContext: () => canvas }) }
globalThis.Path2D = class {
  ellipse() {}
}

for (const door of entrances) {
  const room = new Room(door)
  const { spawn, width, depth, targets, circles, scene } = room
  test(
    door.id + ' — у каждого сиденья есть каркас, обивка остаётся отдельной',
    () => {
      const count = (name) => scene.getObjectByName(name)?.count ?? 0
      const frames = ['chair', 'bench', 'stool', 'arm'].map((k) =>
        count('frame-' + k),
      )
      assert.deepEqual(frames, door.pub ? [3, 3, 6, 0] : [0, 0, 0, 1])
      assert.equal(
        frames.reduce((a, b) => a + b),
        targets.filter((t) => t.bench).length,
      )
      assert.equal(count('smooth'), door.pub ? 12 : 0)
      assert.equal(count('armchair'), door.pub ? 0 : 1)
      assert.equal(count('round-table'), door.pub ? 3 : 1)
      assert.equal(count('writing-desk'), door.pub ? 0 : 1)
      assert.equal(count('curtain'), door.pub ? 1 : 0)
      assert.equal(count('runner'), door.pub ? 3 : 0)
      assert.equal(count('page'), door.pub ? 0 : 1)
      assert.equal(count('quill'), door.pub ? 0 : 1)
      assert.ok(count('plank') >= 72)
    },
  )
  test(door.id + ' — к каждому действию и выходу есть путь от порога', () => {
    assert.ok(room.clear(spawn.x, spawn.z, 0.26))
    const state = fresh(),
      found = new Set(),
      visited = new Set()
    const queue = [[0, 0]]
    for (const [u, v] of queue) {
      const key = u + ',' + v
      if (visited.has(key)) continue
      visited.add(key)
      const x = spawn.x + u * 0.14,
        z = spawn.z + v * 0.14
      if (
        Math.abs(x) > width - 0.43 ||
        Math.abs(z) > depth - 0.43 ||
        !room.clear(x, z, 0.26)
      )
        continue
      for (const { obj } of nearby({ x, z }, 0, targets, circles, state, 0))
        found.add(obj.id)
      queue.push([u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1])
    }
    assert.deepEqual(
      targets.filter((t) => !found.has(t.id)).map((t) => t.id),
      [],
    )
    assert.equal(found.size, targets.length)
  })
  test(door.id + ' — бег, стены, мебель и повороты камеры', () => {
    const camera = new PerspectiveCamera(54, 2.16, 0.04, 110),
      rig = follow(camera, room)
    const p = spawn.clone()
    rig.transition(room, 0, p)
    for (let j = 0; j < 48; j++) {
      p.copy(spawn)
      const a = (j * Math.PI) / 24
      for (let i = 0; i < 42; i++) {
        room.move(p, Math.sin(a) * 0.282, Math.cos(a) * 0.282)
        assert.ok(room.clear(p.x, p.z, 0.259))
        assert.ok(
          Math.abs(p.x) <= width - 0.43 && Math.abs(p.z) <= depth - 0.43,
        )
      }
      for (let i = 0; i < 32; i++) {
        rig.orbit((2 * Math.PI) / 32 / 0.006, i < 16 ? 20 : -20)
        rig.update(p, 0)
        const { x, y, z } = camera.position
        assert.ok(
          Math.abs(x) < width - 0.2 &&
            Math.abs(z) < depth - 0.2 &&
            y <= room.ceiling(x),
        )
      }
    }
  })
  test(door.id + ' — интерактивные предметы и отложенные украшения', () => {
    room.tick(0.05)
    if (door.pub) {
      for (const name of ['garlands', 'lanterns', 'decorations'])
        assert.equal(scene.getObjectByName(name).visible, false)
      assert.ok(room.clear(0, -0.3, 2.08))
    } else {
      const chest = targets.find((t) => t.id === 'chest')
      chest.use()
      room.tick(0.5)
      assert.ok(scene.getObjectByName('lid').rotation.z > 1)
      chest.use()
      room.tick(1)
      assert.ok(scene.getObjectByName('lid').rotation.z < 0.01)
    }
    const cup = targets.find((t) => t.id.endsWith('-mug')),
      mesh = scene.getObjectByName(cup.id)
    const start = mesh.position.y
    cup.use()
    room.tick(0.5)
    assert.ok(mesh.position.y > start + 0.3)
    room.tick(1)
    assert.equal(mesh.position.y, start)
  })
}
