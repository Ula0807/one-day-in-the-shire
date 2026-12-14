import * as T from 'three'
import { Obstacles } from './collisions.js'
import { homes } from './houses.js'
import { furnish } from './interiors.js'

export const entrances = homes
  .filter(([x, z, , , pub]) => (x === -5 && z === 1) || pub)
  .map(([x, z, a, , pub = false]) => {
    const distance = pub ? 1.98 : 1.56
    return {
      id: pub ? 'tavern' : 'study',
      pub,
      a,
      x: x + Math.sin(a) * distance,
      z: z + Math.cos(a) * distance,
      range: 1.38,
      actions: [pub ? 'Войти в таверну' : 'Войти к Бильбо'],
      enter: true,
    }
  })

export class Room extends Obstacles {
  constructor(door) {
    super()
    this.door = door
    this.width = door.pub ? 6.6 : 4.8
    this.depth = door.pub ? 5.7 : 4.2
    this.spawn = new T.Vector3(door.pub ? 0.599 : -0.586, 0, this.depth - 3.23)
    this.scene = new T.Scene()
    this.scene.name = door.id
    this.targets = [
      {
        id: 'outside',
        x: 0,
        z: this.depth - 0.18,
        range: 1.68,
        actions: ['Выйти'],
        exit: true,
      },
    ]
    this.tick = furnish(this)
  }
  // Rows of overlapping colliders keep rectangular furniture compatible with
  // the village movement, interaction and camera queries.
  row(x, z, w, d, tall = false) {
    const first = this.circles.length
    const diameter = Math.min(w, d)
    const span = Math.max(w, d) - diameter
    const count = Math.ceil(span / (diameter * 0.55))
    for (let i = 0; i <= count; i++) {
      const shift = span * (i / (count || 1) - 0.5)
      this.add(
        x + (w > d ? shift : 0),
        z + (d > w ? shift : 0),
        diameter / 2,
        tall,
      )
    }
    return this.circles.slice(first)
  }
  move(p, dx, dz) {
    const clamp = () => {
      p.x = T.MathUtils.clamp(p.x, 0.43 - this.width, this.width - 0.43)
      p.z = T.MathUtils.clamp(p.z, 0.43 - this.depth, this.depth - 0.43)
    }
    const oldX = p.x,
      oldZ = p.z
    p.x += dx
    p.z += dz
    clamp()
    super.move(p, 0, 0)
    clamp()
    if (!this.clear(p.x, p.z, 0.259)) {
      p.x = oldX
      p.z = oldZ
    }
    p.y = 0
  }
  boom(x, z, sx, sz, length) {
    const toWall = (p, v, half) =>
      Math.abs(v) < 1e-6
        ? Infinity
        : (half - 0.35 - Math.sign(v) * p) / Math.abs(v)
    return Math.max(
      0,
      Math.min(
        super.boom(x, z, sx, sz, length),
        toWall(x, sx, this.width),
        toWall(z, sz, this.depth),
      ),
    )
  }
  ceiling(x) {
    const u = Math.min(1, (Math.abs(x) + 0.22) / this.width)
    return 2.26 + 1.66 * Math.sqrt(1 - u * u)
  }
}
