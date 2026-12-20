import { clearView } from './play.js'
import {
  Bone,
  CurvePath,
  LineCurve3,
  MathUtils,
  Quaternion,
  Skeleton,
  Vector3,
} from 'three'
const { smoothstep, lerp, clamp } = MathUtils
const v = (x, y, z) => new Vector3(x, y, z)
const up = v(0, 1, 0),
  right = v(1, 0, 0)

// Extend the original mesh in bind space. Only vertices belonging to
// the respective original bone may acquire secondary weights.
export function articulate(model, rig) {
  const mesh = model.children.find((node) => node.isSkinnedMesh)
  const bones = [...mesh.skeleton.bones]
  function bone(parent, name, x, y, z) {
    const b = new Bone()
    b.name = name
    parent.add(b)
    b.position.set(x, y, z)
    bones.push(b)
    return b
  }
  const pelvis = bone(model, 'pelvis', 0, 0.52, 0)
  const elbows = rig.arms.map((arm, i) =>
    bone(arm, 'elbow' + i, i ? 0.056 : -0.056, -0.192, 0),
  )
  const knees = rig.legs.map((leg, i) => bone(leg, 'knee' + i, 0, -0.194, 0))
  const hem = bone(pelvis, 'hem', 0, 0, 0)
  const lap = bone(pelvis, 'lap', 0, -0.03, 0.15)
  const tips = bone(rig.head, 'hairTips', 0, 0.028, -0.15)
  const { position, skinIndex, skinWeight, uv } = mesh.geometry.attributes
  function blend(j, b, w) {
    skinIndex.setY(j, bones.indexOf(b))
    skinWeight.setXY(j, 1 - w, w)
  }
  for (let j = 0; j < position.count; j++) {
    const source = bones[skinIndex.getX(j)],
      y = position.getY(j)
    const i = rig.arms.indexOf(source),
      k = rig.legs.indexOf(source)
    if (i >= 0) blend(j, elbows[i], 1 - smoothstep(y, 0.64, 0.757))
    else if (k >= 0) blend(j, knees[k], 1 - smoothstep(y, 0.2, 0.31))
    else if (source === rig.body) {
      const lower = 1 - smoothstep(y, 0.49, 0.67)
      blend(j, pelvis, lower)
      // Only the cloth tile moves freely. Belt, bag and clasps stay attached.
      if (lower && uv.getX(j) > 0.25 && uv.getX(j) < 0.5) {
        const free = lower * (1 - smoothstep(y, 0.34, 0.56))
        const front = smoothstep(position.getZ(j), -0.08, 0.16)
        skinIndex.setZ(j, bones.indexOf(hem)).setW(j, bones.indexOf(lap))
        skinWeight.setY(j, lower - free)
        skinWeight.setZ(j, free * (1 - front)).setW(j, free * front)
      }
    } else if (source === rig.head && uv.getX(j) > 1.6) {
      // Hair strip of the portrait atlas, never face or ears.
      const ends = !rig.longHair
        ? 0.83 * (1 - smoothstep(uv.getY(j), 0.44, 0.79))
        : 1 - smoothstep(y, 0.78, 1.26)
      blend(j, tips, ends)
    }
  }
  model.updateMatrixWorld(true)
  mesh.skeleton.dispose()
  mesh.bind(new Skeleton(bones))
  Object.assign(rig, {
    pelvis,
    elbows,
    knees,
    hem,
    lap,
    tips,
    lastYaw: null,
    lag: 0,
  })
}

// Hinge at the waist. Head and shoulder sockets follow the chest even
// though they are sibling bones in the original bind pose.
export function torso(rig, lift, pitch, twist, roll, shift = 0) {
  const { body, head, pelvis, arms } = rig
  pelvis.position.set(0, 0.52 + lift, shift)
  body.rotation.set(pitch, twist, roll, 'YXZ')
  body.position
    .set(0, -0.52, 0)
    .applyQuaternion(body.quaternion)
    .add(pelvis.position)
  function socket(b, x, y) {
    b.position.set(x, y, 0).applyQuaternion(body.quaternion).add(body.position)
  }
  socket(head, 0, 1.22)
  socket(arms[0], -0.237, 0.89)
  socket(arms[1], 0.237, 0.89)
}

// Two-link IK, elbow pole out and down. Use the actual hobbit palm
// centre relative to the cuff, correcting for the model's unequal scales.
function hold(rig, i, target, weight) {
  const arm = rig.arms[i],
    elbow = rig.elbows[i],
    s = i ? 1 : -1
  const palm = v(s * 0.027, -0.185, 0.028)
  const upper = elbow.position.length(),
    lower = palm.length()
  const line = target.clone().sub(arm.position)
  const d = line.length()
  line.normalize()
  const span = clamp(d, upper - lower + 0.001, upper + lower - 0.008)
  arm.position.addScaledVector(line, (d - span) * weight)
  const along = (upper * upper - lower * lower + span * span) / (2 * span)
  const pole = v(s * 0.94, -0.71, -0.59)
  pole.addScaledVector(line, -pole.dot(line)).normalize()
  const a = line
    .clone()
    .multiplyScalar(along)
    .addScaledVector(
      pole,
      Math.sqrt(Math.max(0, upper * upper - along * along)),
    )
  const b = line.multiplyScalar(span).sub(a)
  const q = new Quaternion().setFromUnitVectors(
    elbow.position.clone().normalize(),
    a.normalize(),
  )
  const local = b.normalize().applyQuaternion(q.clone().invert())
  arm.quaternion.slerp(q, weight)
  elbow.quaternion.slerp(
    new Quaternion().setFromUnitVectors(palm.normalize(), local),
    weight,
  )
}

// Find a short detour only if a table or chair blocks the approach.
// Search once per drink in a small patch around the cup. Prune visible
// intermediate points so the feet do not follow a grid.
function approach(origin, stance, cup, yaw) {
  const path = new CurvePath()
  const local = (p) => p.clone().sub(origin).applyAxisAngle(up, -yaw)
  const nearby = cup.circles.filter(
    (c) => Math.hypot(c.x - cup.home.x, c.z - cup.home.z) < 3.4 + c.r,
  )
  const clear = (a, b) => clearView(a, b, nearby, 0.226)
  let at = origin
  if (!clear(origin, stance)) {
    const spacing = cup.bar && origin.x < cup.home.x ? 0.054 : 0.156
    const queue = [{ point: origin, x: 0, z: 0 }],
      seen = new Set([0])
    for (const node of queue) {
      if (clear(node.point, stance)) {
        const stops = []
        for (let n = node; n.prev; n = n.prev) stops.push(n.point)
        while (!clear(at, stance)) {
          const next = stops.findIndex((p) => clear(at, p))
          const point = stops[next]
          path.add(new LineCurve3(local(at), local(point)))
          stops.length = next
          at = point
        }
        break
      }
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const x = node.x + dx,
          z = node.z + dz,
          key = x * 200 + z
        if (seen.has(key)) continue
        const point = origin.clone().add(v(x * spacing, 0, z * spacing))
        if (
          Math.hypot(point.x - cup.home.x, point.z - cup.home.z) > 3.1 ||
          !clear(node.point, point)
        )
          continue
        seen.add(key)
        queue.push({ point, x, z, prev: node })
      }
    }
  }
  path.add(new LineCurve3(local(at), local(stance)))
  return path
}

// The player collider stays put. From further away the model steps up
// before reaching and retraces those steps after releasing the handle.
export function serve(root, model, rig, shadow, cup) {
  const { mesh, home, yaw, bar, tea } = cup
  const side = bar && root.position.z >= home.z ? -1 : 1
  const grip = v(tea ? 0.209 : 0.183, tea ? 0.14 : 0.126, 0)
  const start = root.rotation.y
  const stance = home
    .clone()
    .setY(0)
    .add(
      bar
        ? v(0.554, 0, side < 0 ? 0.46 : -0.56)
        : mesh.name === 'elm-mug'
          ? v(-0.38, 0, 0.58)
          : v(-0.43, 0, 0.534),
    )
  const bearing = Math.atan2(home.x - stance.x, home.z - stance.z)
  const turn = Math.atan2(Math.sin(bearing - start), Math.cos(bearing - start))
  const end = v(
    0.012 * side,
    bar ? 1.239 : 1.022,
    bar ? 0.424 : tea ? 0.399 : 0.367,
  )
    .applyAxisAngle(up, bearing)
    .add(stance)
  const path = approach(root.position, stance, cup, start)
  const distance = path.getLength()
  const travel = distance > 0.025 ? Math.max(0.22, distance / 2) : 0
  const duration = 1 / 0.88
  let time = 0
  function reset() {
    mesh.position.copy(home)
    mesh.rotation.set(0, yaw, 0)
    model.position.set(0, 0, 0)
    model.rotation.y = 0
    shadow.position.set(0, 0.019, 0)
  }
  function pose(dt) {
    time += dt
    const remaining = 2 * travel + duration - time
    if (remaining <= 0) {
      reset()
      return false
    }
    const step = travel ? clamp(Math.min(time, remaining) / travel, 0, 1) : 1
    path.getPoint(step, model.position)
    shadow.position.copy(model.position).y = 0.019
    model.rotation.y = turn * step
    if (step < 1) {
      const beats = Math.max(2, 2 * Math.ceil(distance / 0.52))
      const stride = step * beats
      rig.legs.forEach((leg, i) => {
        const beat = Math.floor((stride - i) / 2) * 2 + i
        const f = clamp(stride - beat, 0, 1)
        const dest = beat >= beats - 2 ? beats : beat + 1
        const from = beat >= beats ? beats : Math.max(0, beat - 1)
        const plant = lerp(from, dest, smoothstep(f, 0, 1)) / beats
        const shift = path
          .getPoint(plant)
          .sub(model.position)
          .applyAxisAngle(up, -model.rotation.y)
        leg.position.x += shift.x / model.scale.x
        leg.position.z += shift.z
        leg.position.y += 0.058 * Math.sin(Math.PI * f)
      })
      return true
    }
    const t = (time - travel) / duration
    const reach = smoothstep(t, 0, 0.205) * (1 - smoothstep(t, 0.795, 1))
    const lift = smoothstep(t, 0.22, 0.474) * (1 - smoothstep(t, 0.526, 0.78))
    const tilt = smoothstep(t, 0.33, 0.485) * (1 - smoothstep(t, 0.515, 0.67))
    const lean = reach * (1 - lift)
    const pitch = bar ? 0.085 : tea ? 0.41 : 0.238
    const height = bar ? 0.048 * reach : tea ? -0.024 * lean : 0.019 * lean
    torso(
      rig,
      height,
      pitch * lean - 0.04 * lift,
      -side * (0.26 * lean + 0.095 * lift),
      side * (bar ? 0.21 : 0.048) * lean,
      0.028 * lean,
    )
    rig.head.rotation.set(
      (tea ? 0.58 : bar ? 0.015 : 0.37) * lean - (bar ? 0.43 : 0.11) * lift,
      side * 0.07 * lean,
      -side * 0.035 * lean,
    )
    const tip = bar ? -0.88 : -0.48
    mesh.position.lerpVectors(home, end, lift)
    mesh.position.y += (bar ? 0.034 : 0.066) * Math.sin(Math.PI * lift)
    mesh.quaternion
      .setFromAxisAngle(up, bearing)
      .multiply(new Quaternion().setFromAxisAngle(right, tip * tilt))
      .multiply(
        new Quaternion().setFromAxisAngle(
          up,
          lerp(yaw - bearing, side > 0 ? 0.31 : Math.PI - 0.31, lift),
        ),
      )
    const hand = grip
      .clone()
      .applyQuaternion(mesh.quaternion)
      .add(mesh.position)
    model.worldToLocal(hand)
    // Raise the wrist on our side of the edge before extending.
    const above = smoothstep(reach, 0, 0.88)
    const forward = smoothstep(reach, 0.32, 1)
    const startY = lerp(0.516, home.y + 0.17, above)
    hand.x = lerp(
      side * (0.32 + 0.094 * Math.sin(Math.PI * reach)),
      hand.x,
      forward,
    )
    hand.y = lerp(startY, hand.y, smoothstep(reach, 0.8, 1))
    hand.z = lerp(0.028 + 0.14 * reach, hand.z, reach ** 2)
    hold(rig, side < 0 ? 0 : 1, hand, smoothstep(reach, 0, 0.32))
    return true
  }
  return { reset, pose, cup }
}

// Bounded secondary motion, no runtime cloth or strand solver.
export function followThrough(rig, dt, yaw, stride, seat = 0) {
  const { head, hem, lap, tips } = rig
  const angle = yaw + head.rotation.y
  const delta = angle - (rig.lastYaw ?? angle)
  rig.lastYaw = angle
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
  const blend = 1 - Math.exp(-10 * dt)
  rig.lag = clamp((rig.lag - 0.52 * turn) * (1 - blend), -0.22, 0.22)
  const trail = -0.56 * head.rotation.x + 0.11 * stride
  tips.rotation.x += blend * (trail - tips.rotation.x)
  tips.rotation.y = rig.lag
  tips.rotation.z += blend * (-0.12 * stride - tips.rotation.z)
  hem.rotation.set(
    0.18 * Math.abs(stride),
    -0.21 * stride + rig.lag * 0.45,
    0.061 * stride,
  )
  hem.scale.set(1, 1 - 0.71 * seat, 1 + 0.34 * Math.abs(stride))
  lap.position.y = -0.03 + 0.084 * seat
  lap.rotation.set(
    -0.16 * Math.abs(stride) - 0.982 * seat,
    -0.14 * stride,
    0.045 * stride,
  )
  lap.scale.z = 1 + 0.32 * Math.abs(stride)
}
