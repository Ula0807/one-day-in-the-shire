import { createHero } from '../src/hero.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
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
  if (!door.pub) {
    test('Кресло Бильбо — голени и стопы остаются перед подушкой', () => {
      const { seatFront } = targets.find((t) => t.bench)
      const hero = createHero()
      const model = hero.root.children[0]
      const skin = model.children.find((node) => node.isSkinnedMesh)
      const { position, skinIndex } = skin.geometry.attributes
      const legs = ['knee0', 'knee1'].map(
        (name) => model.getObjectByName(name).parent,
      )
      const lower = []
      for (let i = 0; i < position.count; i++) {
        if (
          position.getY(i) < 0.19 &&
          legs.includes(skin.skeleton.bones[skinIndex.getX(i)])
        )
          lower.push(i)
      }
      assert.ok(lower.length > 0)
      // Local chair coordinates, looking along +Z.
      hero.root.position.z = 0.095
      hero.seatEdge = seatFront - hero.root.position.z
      const point = new Vector3()
      for (let frame = 0; frame < 40; frame++) {
        hero.animate(1 / 60, 0, true)
        hero.root.updateMatrixWorld(true)
        for (const i of lower) {
          skin.getVertexPosition(i, point).applyMatrix4(skin.matrixWorld)
          assert.ok(point.y >= 0)
          if (point.y < 0.548) assert.ok(point.z > seatFront)
        }
      }
      for (const leg of legs) {
        const hip = leg.getWorldPosition(point).z
        assert.ok(hip < seatFront && hip > seatFront - 0.14)
      }
      hero.animate(0, 0, false)
      assert.equal(model.position.z, 0)
    })
  }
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
  })
  for (const target of targets.filter((t) => t.cup)) {
    test(
      target.id + ' — дальний подход не пересекает мебель и не двигает игрока',
      () => {
        const hero = createHero()
        const { home, bar, mesh } = target.cup
        const model = hero.root.children[0]
        const start = home
          .clone()
          .setY(0)
          .add(bar ? new Vector3(-1, 0, -0.3) : new Vector3(0.3, 0, -1.5))
        assert.ok(room.clear(start.x, start.z, 0.259))
        assert.ok(nearby(start, 0, [target], circles, fresh(), 0).length)
        hero.root.position.copy(start)
        hero.root.rotation.y = Math.atan2(home.x - start.x, home.z - start.z)
        hero.drink(target.cup)
        let lifted = false
        for (let i = 0; i < 300; i++) {
          hero.animate(1 / 30, 0, false)
          const p = model.localToWorld(new Vector3())
          assert.ok(room.clear(p.x, p.z, 0.221))
          assert.deepEqual(hero.root.position, start)
          if (mesh.position.y > home.y + 0.07) lifted = true
        }
        assert.ok(lifted)
        assert.equal(model.position.length(), 0)
        assert.deepEqual(mesh.position, home)
      },
    )
    test(
      target.id +
        ' — от захвата до возврата ручка остаётся в ладони, стопы на полу',
      () => {
        const hero = createHero(),
          { mesh, home, bar, tea, yaw } = target.cup
        const pos = hero.root.position
        pos
          .copy(home)
          .setY(0)
          .add(
            bar
              ? new Vector3(0.554, 0, 0.46)
              : target.id === 'elm-mug'
                ? new Vector3(-0.38, 0, 0.58)
                : new Vector3(-0.43, 0, 0.534),
          )
        assert.ok(room.clear(pos.x, pos.z, 0.259))
        hero.root.rotation.y = Math.atan2(home.x - pos.x, home.z - pos.z)
        const model = hero.root.children[0]
        const elbow = model.getObjectByName(bar ? 'elbow0' : 'elbow1')
        const legs = model.children.filter(
          (n) => n.isBone && Math.abs(n.position.x) === 0.123,
        )
        assert.equal(legs.length, 2)
        hero.animate(0, 0, false)
        const feet = legs.map((leg) =>
          leg.localToWorld(new Vector3(0, -0.446, 0.065)),
        )
        assert.match(target.use(), tea ? /Чай/ : /эль/)
        hero.drink(target.cup)
        let last = mesh.position.clone()
        for (let i = 1; i <= 75; i++) {
          hero.animate(1 / 60, 0, false)
          room.tick(1 / 60)
          assert.ok(mesh.position.distanceTo(last) < 0.06)
          last.copy(mesh.position)
          const axis = new Vector3(0, 1, 0).applyQuaternion(mesh.quaternion)
          const drop = (tea ? 0.062 : 0.087) * Math.hypot(axis.x, axis.z)
          assert.ok(mesh.position.y - drop >= home.y - 1e-6)
          legs.forEach((leg, j) => {
            const sole = leg.localToWorld(new Vector3(0, -0.446, 0.065))
            assert.ok(
              Math.abs(sole.y) < 0.002 && feet[j].distanceTo(sole) < 1e-6,
            )
          })
          if (i >= 14 && i <= 54) {
            const hand = elbow.localToWorld(
              new Vector3(bar ? -0.027 : 0.027, -0.185, 0.028),
            )
            const handle = mesh.localToWorld(
              new Vector3(tea ? 0.209 : 0.183, tea ? 0.14 : 0.126, 0),
            )
            assert.ok(hand.distanceTo(handle) < 0.001)
          }
          if (i === 34) assert.ok(mesh.position.y > home.y + 0.07)
        }
        assert.deepEqual(mesh.position, home)
        assert.equal(mesh.rotation.y, yaw)
        // Leaving the action cannot strand the cup or the visual approach offset.
        for (const seated of [true, false]) {
          hero.drink(target.cup)
          hero.animate(0.55, 0, false)
          assert.ok(mesh.position.y > home.y)
          hero.animate(1 / 60, seated ? 0 : 2.24, seated)
          assert.deepEqual(mesh.position, home)
          assert.equal(mesh.rotation.y, yaw)
          assert.equal(model.rotation.y, 0)
        }
      },
    )
  }
}
