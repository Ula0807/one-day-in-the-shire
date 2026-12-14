import * as T from 'three'
import { sculpt } from './models.js'
import { height } from './terrain.js'
import { figure } from './figures.js'
import { distance } from './play.js'
import { bearing } from './actors.js'
import { flock, fold } from './story.js'

const gold = 0xffc759,
  wood = 0x9b5430,
  iron = 0x543828
function prop(scene, x, y, z, draw) {
  const root = new T.Group()
  root.position.set(x, y, z)
  scene.add(root)
  const m = sculpt(root)
  draw(m)
  m.done()
  return root
}
function pie(m) {
  m.cylinder(0xc27733, 0, 0.065, 0, 0.25, 0.065, 0.25, 0, 0)
  m(0x9d371d, 0, 0.117, 0, 0.226, 0.041, 0.226)
  for (let i = -2; i <= 2; i++) {
    const r = Math.sqrt(0.052 - i * i * 0.0064)
    m.block(gold, i * 0.08, 0.16, 0, 0.019, 0.012, r, 0, 0)
    m.block(0xffad4c, 0, 0.174, i * 0.08, r, 0.011, 0.019, 0, 0)
  }
}
function crumbs(m) {
  for (let i = 0; i < 17; i++)
    m(
      0xf8bf5c,
      Math.sin(i * 7) * 0.14,
      0.055,
      (i - 8) * 0.081,
      0.032 + (i % 3) * 0.01,
    )
}
export function clues(scene, obstacles) {
  const points = {}
  function place(id, x, z, draw) {
    const root = prop(scene, x, height(x, z), z, draw)
    points[id] = { id, x, z, range: 1.75, marker: 1, root }
    return points[id]
  }
  const sill = place('sill', 6.32, -0.17, crumbs)
  sill.root.position.set(6.6, height(5, -2) + 0.72, -0.56)
  sill.root.rotation.y = 1.03
  sill.root.scale.setScalar(0.68)
  place('crumbs', 5, 1.8, crumbs).root.rotation.y = -1
  place('pie', 6.15, -13.94, pie)
  const oak = place('oak', 13.7, 6.65, (m) => {
    m.cylinder(0x69402c, -0.4, 1.67, -0.18, 0.39, 1.93, 0.39, -0.1, 0.24)
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4
      m.cylinder(
        wood,
        -0.76 + Math.sin(a) * 0.56,
        2.4,
        Math.cos(a) * 0.55,
        0.14,
        1.03,
        0.14,
        Math.cos(a),
        -Math.sin(a),
      )
      m(
        [0x708735, 0x597337, 0x859e43][i % 3],
        -0.91 + 1.23 * Math.sin(a),
        3.38 + (i % 3) * 0.51,
        1.21 * Math.cos(a) - 0.31,
        1.46,
        1.28,
        1.48,
      )
    }
  })
  const start = obstacles.circles.length
  obstacles.add(oak.x, oak.z, 0.43, true)
  oak.parts = obstacles.circles.slice(start)
  place('stone', 14.62, 5.46, (m) => {
    m(0x988976, 0, 0.18, 0, 0.53, 0.44, 0.47)
    m(0x809047, -0.1, 0.49, 0, 0.38, 0.16, 0.35)
  })
  place('key', 15.17, 4.21, (m) => {
    m.cylinder(gold, 0, 0.19, 0, 0.04, 0.22, 0.04, 0, 0.78)
    m.block(gold, 0.133, 0.067, 0.067, 0.05, 0.038, 0.086, 0, 0)
    for (let i = 0; i < 12; i++)
      m(
        gold,
        -0.172 + 0.101 * Math.cos(i * 0.524),
        0.382 + 0.101 * Math.sin(i * 0.524),
        0,
        0.04,
      )
  })
  const cache = place('cache', 16.65, 3.54, (m) => {
    m.block(wood, 0, 0.21, 0, 0.474, 0.21, 0.303, 0, 0)
    for (const s of [-1, 1])
      m.block(iron, 0.324 * s, 0.21, 0, 0.054, 0.21, 0.318, 0, 0)
    m.block(gold, 0, 0.35, 0.32, 0.068, 0.103, 0.015, 0, 0)
    for (let i = 0; i < 14; i++)
      m.cylinder(
        gold,
        0.32 * Math.sin(i * 5),
        0.44 + 0.025 * (i % 4),
        0.18 * Math.cos(i),
        0.08,
        0.031,
        0.08,
        0,
        0,
      )
  })
  const lid = prop(cache.root, 0, 0.42, -0.3, (m) => {
    m.block(wood, 0, 0.095, 0.3, 0.49, 0.11, 0.31, 0, 0)
    for (const s of [-1, 1])
      m.block(iron, 0.324 * s, 0.097, 0.3, 0.056, 0.12, 0.324, 0, 0)
  })
  points.unlock = { ...cache, id: 'unlock' }
  const farm = place('fold', fold.x, fold.z, (m) => {
    for (const s of [-1, 1]) {
      m.cylinder(wood, s * 1.52, 0.46, 0, 0.055, 0.655, 0.055, 0, 0)
      m.block(0x5e7938, s * 1.52, 0.916, 0, 0.195, 0.184, 0.042, 0, 0)
      m(0xffebb2, s * 1.52, 0.94, 0, 0.102)
    }
  })
  return {
    points,
    update(s) {
      for (const p of Object.values(points)) p.root.visible = false
      if (s.q === 0) {
        sill.root.visible = s.step === 0
        points.crumbs.root.visible = s.step >= 1 && s.step < 5
        points.pie.root.visible = s.step === 4
      }
      oak.root.visible = true
      points.stone.root.visible = true
      points.key.root.visible = s.q === 2 && s.step === 2
      cache.root.visible = s.q === 2 && s.step >= 3
      lid.rotation.x = s.step === 5 ? -1.31 : 0
      farm.root.visible = s.q === 3 && s.step >= 0
    },
  }
}
export function festival(room) {
  const scene = room.scene
  const at = (name, draw) => {
    const p = scene.getObjectByName(name).position
    return prop(scene, p.x, p.y + 0.014, p.z, draw)
  }
  const dishes = [
    at('oak-food', pie),
    at('ash-food', (m) => {
      m.cylinder(wood, 0, 0.103, 0, 0.24, 0.102, 0.196, 0, 0)
      for (let i = 0; i < 9; i++) {
        m(
          i % 2 ? 0xa73a1b : 0xecab45,
          0.143 * Math.cos(i * 2.4),
          0.22,
          0.114 * Math.sin(i * 2.4),
          0.09,
        )
        m(
          wood,
          0.2 * Math.cos(i * 0.393),
          0.2 + 0.276 * Math.sin(i * 0.393),
          0,
          0.034,
        )
      }
    }),
    at('elm-food', (m) => {
      m.block(gold, 0, 0.092, 0, 0.169, 0.092, 0.146, 0, 0)
      for (const x of [-0.08, 0.05]) m(0xc17a1b, x, 0.106, 0.146, 0.036)
    }),
  ]
  const cups = ['oak', 'ash', 'elm', 'bar'].map((id) =>
    at(id + '-cup', (m) => {
      m.cylinder(wood, 0, 0.132, 0, 0.106, 0.129, 0.11, 0, 0)
      m(0xffecc9, 0, 0.252, 0, 0.111, 0.044, 0.114)
      m(iron, 0.108, 0.122, 0, 0.064, 0.071, 0.032)
    }),
  )
  const lamps = ['garlands', 'lanterns', 'decorations'].map((id) =>
    scene.getObjectByName(id),
  )
  const glow = new T.PointLight(0xffc36a, 8, 7)
  glow.position.set(0, 3, -0.68)
  scene.add(glow)
  const table = (id, name) => {
    const p = scene.getObjectByName(name + '-food').position
    return {
      id,
      x: p.x,
      z: p.z,
      range: 2.26,
      parts: room.targets.find((t) => t.id === name).parts,
    }
  }
  const points = {
    pie: table('pie', 'oak'),
    basket: table('basket', 'ash'),
    cheese: table('cheese', 'elm'),
    cups: {
      ...room.targets.find((t) => t.id === 'bar-mug'),
      id: 'cups',
      range: 2.2,
    },
    lamps: { id: 'lamps', x: -2.67, z: -3.26, range: 1.98 },
  }
  return {
    points,
    update(s) {
      const n = s.q === 5 ? 6 : s.q === 4 ? s.step : 0
      dishes.forEach((g, i) => (g.visible = n > i))
      cups.forEach((g) => (g.visible = n >= 4))
      lamps.forEach((g) => (g.visible = n >= 5))
      glow.visible = n >= 5
    },
  }
}

// Each follower retraces the walkable trail left by the player, even around fences.
export function shepherd(scene, save, player, notify, write) {
  let herd = []
  return function update(dt, time) {
    const s = save.story
    if (s.q !== 3 || s.step < 0) {
      for (const a of herd) a.root.visible = false
      return []
    }
    if (!herd.length)
      herd = flock.map(([name, x, z], i) => {
        const a = {
          name,
          x,
          z,
          id: 'lost-' + i,
          kind: 'sheep',
          phase: i,
          yaw: 0,
          joy: 0,
          range: 1.73,
          actions: ['Погладить'],
          trail: [],
        }
        a.pose = figure(scene, a)
        a.root = scene.getObjectByName(a.id)
        return a
      })
    let rank = 0
    for (const [i, a] of herd.entries()) {
      a.joy = Math.max(0, a.joy - dt)
      a.walking = false
      if (s.sheep[i] === 1) {
        const lag = 1.02 + 0.89 * rank++
        const path = a.trail
        if (distance(a, player) > 6 || path.length > 60) {
          path.length = 0
          a.x = player.x
          a.z = player.z
        }
        if (!path.length || distance(path.at(-1), player) > 0.14)
          path.push({ x: player.x, z: player.z })
        const next = path[0],
          d = distance(a, next)
        if (
          path.length > Math.ceil(lag / 0.17) ||
          distance(player, a) > lag + 0.24
        ) {
          const travel = Math.min(d, dt * 5.7)
          a.yaw = bearing(a, next)
          a.x += Math.sin(a.yaw) * travel
          a.z += Math.cos(a.yaw) * travel
          a.phase += travel * 6
          a.walking = true
          if (d <= travel) path.shift()
        }
        if (distance(player, fold) < 1.86 && distance(a, fold) < 4.8) {
          s.sheep[i] = 2
          write()
          notify(
            a.name +
              ' в загоне · ' +
              s.sheep.filter((v) => v === 2).length +
              ' / 3',
          )
        }
      }
      if (s.sheep[i] === 2) {
        a.x = flock[i][3]
        a.z = flock[i][4]
        a.yaw = 3.14
      }
      a.pose(player, time)
    }
    return herd
  }
}
