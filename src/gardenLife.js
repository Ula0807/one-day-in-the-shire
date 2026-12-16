import * as T from 'three'
import { sculpt, bindFigure } from './models.js'
import { sides, arc } from './craft.js'

const { sin, cos } = Math
const black = 0x251714,
  cream = 0xffecd0
const small = new T.SphereGeometry(1, 8, 5)
function rabbit(root) {
  const fur = 0xb57b50,
    soft = new T.SphereGeometry(1, 12, 8)
  const body = sculpt(root, 0, 0, 0, small)
  body(fur, 0, 0.165, -0.04, 0.151, 0.172, 0.208)
  body(cream, 0, 0.132, 0.066, 0.116, 0.127, 0.106)
  body(cream, 0, 0.143, -0.23, 0.073, 0.072, 0.077)
  const ears = []
  const face = sculpt(root, 0, 0.322, 0.094, soft)
  face(fur, 0, 0, 0, 0.129, 0.125, 0.127)
  face(0xe5908b, 0, -0.013, 0.142, 0.019, 0.013, 0.012)
  for (const s of sides) {
    body(0xa06649, s * 0.106, 0.115, -0.074, 0.089, 0.115, 0.132)
    body(cream, s * 0.11, 0.042, 0.022, 0.066, 0.043, 0.115)
    body(fur, s * 0.059, 0.093, 0.132, 0.046, 0.09, 0.049, 0.15)
    body(cream, s * 0.058, 0.03, 0.153, 0.046, 0.039, 0.068)
    for (let j = -1; j <= 1; j++)
      face.geometry(
        arc(
          [
            [s * 0.048, -0.034, 0.151],
            [s * 0.11, -0.03 + j * 0.018, 0.164],
            [s * 0.169, -0.034 + j * 0.036, 0.158],
          ],
          0.0021,
          0xf6d8ad,
          3,
          3,
          0.24,
        ),
      )
    face(cream, s * 0.034, -0.04, 0.112, 0.05, 0.038, 0.045)
    face(black, s * 0.089, 0.014, 0.089, 0.023, 0.027, 0.02)
    face(0xffffff, s * 0.094, 0.024, 0.105, 0.006)
    const ear = sculpt(root, s * 0.046, 0.397, 0.073, soft)
    ear(fur, 0, 0.093, 0, 0.046, 0.135, 0.037)
    ear(0xebaf9f, 0, 0.1, 0.017, 0.031, 0.105, 0.025)
    ears.push(ear.done())
  }
  const head = face.done()
  body.done()
  bindFigure(root)
  return (t, alert) => {
    const bend = 0.4 * (1 - alert) * (1 + sin(t * 3))
    head.rotation.x = bend
    head.rotation.y = 0.27 * sin(t * 1.7)
    head.position.y = 0.32 - 0.087 * bend + 0.006 * sin(6 * t)
    ears.forEach((ear, i) => {
      ear.position.y = head.position.y + 0.077
      ear.position.z = 0.071 + 0.067 * bend
      ear.rotation.x = bend - 0.32 + 0.15 * sin(t * 5 + i)
      ear.rotation.z =
        (i ? -1 : 1) * (0.46 - 0.29 * alert + 0.08 * sin(t * 4 + i))
    })
  }
}
function robin(root, blue) {
  const feathers = blue ? 0x405e7a : 0x825342
  const body = sculpt(root, 0, 0.128, 0, new T.SphereGeometry(1, 10, 7))
  body(feathers, 0, 0, 0, 0.086, 0.092, 0.13, -0.41)
  body(cream, 0, -0.026, 0.028, 0.075, 0.071, 0.089)
  body(blue ? 0xffd857 : 0xf28038, 0, 0.023, 0.066, 0.076, 0.084, 0.078)
  body(feathers, 0, 0.083, 0.061, 0.084, 0.082, 0.084)
  body(blue ? 0xffde77 : 0xf79243, 0, 0.066, 0.115, 0.067, 0.053, 0.041)
  body(black, 0, 0.084, 0.158, 0.021, 0.015, 0.045)
  for (const s of sides) {
    body(black, s * 0.059, 0.104, 0.116, 0.013)
    body(0xffffff, s * 0.062, 0.109, 0.126, 0.004)
    body(feathers, s * 0.077, 0.007, -0.021, 0.025, 0.054, 0.107, 0.18)
    body(0xe6cc9a, s * 0.095, 0.027, -0.03, 0.01, 0.01, 0.053, 0.48)
    body(0x48322a, s * 0.021, 0.009, -0.15, 0.026, 0.015, 0.111, 0.31)
    body(0x6a4834, s * 0.032, -0.089, 0.007, 0.008, 0.044, 0.008, -0.25)
    body(0x774832, s * 0.032, -0.123, 0.021, 0.009, 0.006, 0.034)
  }
  const chest = body.done()
  bindFigure(root)
  return (t) => {
    const dip = Math.pow(Math.max(0, cos(t * 3.1)), 8)
    chest.rotation.x = 0.83 * dip
    chest.position.y = 0.128 + 0.036 * Math.max(0, sin(t * 2.7)) ** 9
    chest.rotation.y = 0.38 * sin(t * 1.6)
  }
}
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
  place('robin', 2.31, ground(2.31, 1.44) + 0.527, 1.44, -0.56, (root) =>
    robin(root, false),
  )
  place('tit', -2.85, ground(-2.31, 1.75) + 0.922, 1.55, 1.18, (root) =>
    robin(root, true),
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
