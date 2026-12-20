import { tankard } from './cooperage.js'
import { carved } from './finishes.js'
import { haze } from './roomPatterns.js'
import { finish, swatch, combine } from './craft.js'
import {
  basket,
  coffer,
  cover,
  crumb,
  lattice,
  oldKey,
  plate,
  wedge,
} from './goods.js'
import { maps } from './materials.js'
import * as T from 'three'
import { sculpt } from './models.js'
import { height } from './terrain.js'
import { figure } from './figures.js'
import { distance } from './play.js'
import { bearing } from './actors.js'
import { flock, fold } from './story.js'

let contact
function shadow(root, w, d, y = 0.009) {
  if (typeof document === 'undefined') return
  contact ??= new T.MeshBasicMaterial({
    map: haze(),
    color: 0x301406,
    opacity: 0.58,
    transparent: true,
    depthWrite: false,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(w, d), contact)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = y
  root.add(mesh)
}
const wood = 0x9b5430
function prop(scene, x, y, z, draw, material = finish) {
  const root = new T.Group()
  root.position.set(x, y, z)
  scene.add(root)
  const m = sculpt(root, 0, 0, 0, undefined, (g) => swatch(g))
  draw(m)
  m.done().children[0].material = material
  return root
}
function pie(m) {
  m.geometry(lattice())
}
function crumbs(m, ground = false) {
  for (let i = 0; i < 17; i++) {
    const x = Math.sin(i * 7) * 0.14,
      z = (i - 8) * 0.081
    const y = ground
      ? height(
          5 + x * Math.cos(1) - z * Math.sin(1),
          1.8 + x * Math.sin(1) + z * Math.cos(1),
        ) - height(5, 1.8)
      : 0
    m.geometry(crumb(i).translate(x, y, z))
  }
}
export function clues(scene, obstacles) {
  const points = {}
  function place(id, x, z, draw) {
    const root = prop(scene, x, height(x, z), z, draw)
    points[id] = { id, x, z, range: 1.75, marker: 1, root }
    return points[id]
  }
  const sill = place('sill', 6.32, -0.17, crumbs)
  sill.root.position.set(6.6, height(5, -2) + 0.647, -0.56)
  sill.root.rotation.y = 1.03
  sill.root.scale.setScalar(0.68)
  place('crumbs', 5, 1.8, (m) => crumbs(m, true)).root.rotation.y = -1
  shadow(place('pie', 6.15, -13.94, pie).root, 0.78, 0.78)
  // The permanent oak is batched in world.js. Keep its existing target.
  const oak = (points.oak = {
    id: 'oak',
    x: 13.7,
    z: 6.65,
    range: 1.75,
    marker: 1,
    root: new T.Group(),
  })
  const start = obstacles.circles.length
  obstacles.add(oak.x, oak.z, 0.43, true)
  oak.parts = obstacles.circles.slice(start)
  const rock = place('stone', 14.62, 5.46, (m) => {
    const mesh = new T.SphereGeometry(1, 16, 10),
      p = mesh.attributes.position,
      colors = []
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const grain = Math.sin(x * 9 + z * 4) * Math.sin(y * 8 - z * 4)
      const d = 1 + 0.088 * grain + 0.07 * x * z
      p.setXYZ(
        i,
        x * 0.56 * d + y * 0.083,
        0.17 + y * 0.432 * d - 0.056 * x,
        z * 0.468 * d + 0.047 * x,
      )
      const moss = T.MathUtils.smoothstep(
        y - 0.32 * x + grain * 0.25,
        0.3,
        0.75,
      )
      const c = new T.Color(0xe3dbcd).lerp(new T.Color(0x99b951), moss)
      colors.push(...c.multiplyScalar(2.64 + 0.65 * y).toArray())
    }
    mesh.computeVertexNormals()
    mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    m.geometry(mesh)
  })
  rock.root.children[0].children[0].material = new T.MeshLambertMaterial({
    vertexColors: true,
    map: maps['stone-c'],
  })
  const key = place('key', 15.17, 4.21, (m) => m.geometry(oldKey()))
  key.root.children[0].children[0].material = new T.MeshPhongMaterial({
    vertexColors: true,
    map: finish.map,
    specular: 0xffcb70,
    shininess: 24,
  })
  const cache = place('cache', 16.65, 3.54, (m) => m.geometry(coffer(true)))
  const lid = prop(cache.root, 0, 0.42, -0.3, (m) => m.geometry(cover()))
  shadow(cache.root, 1.67, 1.14, 0.017)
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
  const at = (name, draw, material) => {
    const p = scene.getObjectByName(name).position
    const root = prop(
      scene,
      p.x,
      p.y + (name.endsWith('food') ? 0.022 : 0),
      p.z,
      draw,
      material,
    )
    if (name.endsWith('food')) shadow(root, 0.63, 0.61, 0.006)
    return root
  }
  const dishes = [
    at('oak-food', (m) =>
      m.geometry(combine(plate(0.265), lattice().translate(0, 0.022, 0))),
    ),
    at('ash-food', (m) => m.geometry(basket())),
    at('elm-food', (m) =>
      m.geometry(combine(plate(0.26), wedge().translate(0, 0.022, 0))),
    ),
  ]
  const cups = ['oak', 'ash', 'elm', 'bar'].map((id) =>
    at(id + '-cup', (m) => m.geometry(tankard(true)), carved),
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
  const herd = flock.map(([name, x, z], i) => {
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
    // Set the initial transform even when the first frame culls this sheep.
    scene.getObjectByName(a.id).position.set(x, height(x, z), z)
    return a
  })
  return function update(dt, time) {
    const s = save.story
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
