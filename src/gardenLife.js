import { songbird, rabbit } from './wildlife.js'
import * as T from 'three'
import { sculpt, bindFigure } from './models.js'
import { sides } from './craft.js'

const { sin, cos } = Math
const cream = 0xffecd0
const small = new T.SphereGeometry(1, 8, 5)
function butterflies(root) {
  const wings = []
  for (let i = 0; i < 5; i++)
    for (const side of sides) {
      const wing = sculpt(root, 0, 0, 0, small)
      const tint = i % 2 ? 0xffd248 : 0x8acbf3
      for (const [x, z, r] of [
        [0.052, 0.032, 0.049],
        [0.037, -0.023, 0.032],
      ]) {
        wing(0x40252b, x, 0, z, r, 0.004, r * 0.86)
        wing(tint, x - 0.006, 0, z, r * 0.84, 0.007, r * 0.76)
        wing(cream, x + 0.021, 0, z, 0.006, 0.008, 0.008)
      }
      wings.push([wing.done(), i, side])
    }
  bindFigure(root)
  root.children.at(-1).boundingSphere.radius = 6
  return (t) => {
    for (const [wing, i, side] of wings) {
      const a = t * 0.74 + i * 2.41
      wing.position.set(
        (i % 2 ? 1 : -1) * (2.2 + 0.67 * cos(a)),
        1.28 + 0.5 * sin(a * 1.4) + 0.12 * sin(t * 4 + i),
        1.01 + 0.44 * sin(a),
      )
      wing.rotation.set(
        0,
        -a + (side < 0 ? Math.PI : 0),
        0.74 + 0.63 * sin(19 * t + i),
        'YXZ',
      )
    }
  }
}
export function gardenLife(group, ground) {
  const actors = []
  function place(name, x, y, z, yaw, build) {
    const root = new T.Group()
    root.name = name
    root.position.set(x, y, z)
    root.rotation.y = yaw
    group.add(root)
    actors.push({ root, move: build(root) })
  }
  place('cottontail', -1.34, ground(-1.34, 1.12), 1.12, 0.62, rabbit)
  place('robin', 2.31, ground(2.31, 1.44) + 0.527, 1.44, -0.86, (root) =>
    songbird(root, false),
  )
  place('tit', -2.85, ground(-2.31, 1.75) + 0.922, 1.55, 1.45, (root) =>
    songbird(root, true),
  )
  place('meadow-wings', 0, 0, 0, 0, butterflies)
  return (time, p, quality, birds) => {
    const dist = Math.hypot(p.x + 5, p.z - 1)
    actors.forEach(({ root, move }, i) => {
      root.visible =
        dist < (quality.low ? 7 : quality.high ? 18 : 12) &&
        (i === 0 || birds > 0.12) &&
        !(quality.low && i === 3)
      if (root.visible) move(time + i, 1 - T.MathUtils.smoothstep(dist, 2, 4))
    })
  }
}
