import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Sweep the grain along a curved, tapering centreline. Join the twigs to
// three boughs, so the trunk doesn't end in a single fan of straight rods.
export function oak(base, fork, tips) {
  const parts = []
  function limb(points, radius, end, sides, segments) {
    const curve = new T.CatmullRomCurve3(points)
    const g = new T.TubeGeometry(curve, segments, 1, sides)
    const { position, normal, uv } = g.attributes
    const length = curve.getLength()
    const n = new T.Vector3(),
      p = new T.Vector3()
    for (let j = 0; j <= segments; j++) {
      const t = j / segments,
        center = curve.getPointAt(t)
      const r = end + (radius - end) * (1 - t) ** 1.55
      for (let k = 0; k <= sides; k++) {
        const i = j * (sides + 1) + k
        n.fromBufferAttribute(normal, i)
        const a = k / sides
        p.copy(center).addScaledVector(
          n,
          r * (1 + 0.046 * Math.cos(8 * Math.PI * a + 2 * t)),
        )
        position.setXYZ(i, p.x, p.y, p.z)
        // Repeat exactly at the seam. Align bark height at the fork.
        uv.setXY(i, a, (points[0].y - base[1] + length * t) * 0.46)
      }
    }
    parts.push(g)
    return curve
  }
  const floor = new T.Vector3(...base),
    joint = new T.Vector3(...fork)
  const core = limb(
    [
      floor,
      floor
        .clone()
        .lerp(joint, 0.35)
        .add(new T.Vector3(0.08, 0, 0.05)),
      joint,
      joint.clone().add(new T.Vector3(-0.84, 0.93, 0.07)),
      tips.at(-1),
    ],
    0.51,
    0.053,
    16,
    19,
  )
  for (const s of [-1, 0, 1]) {
    const split = core.getPoint(0.46 + 0.074 * s)
    const end = joint
      .clone()
      .add(
        new T.Vector3(
          -1.48 - 0.34 * (1 - Math.abs(s)),
          1.02 - 0.31 * Math.abs(s),
          0.94 * s,
        ),
      )
    const group = tips
      .slice(0, -1)
      .filter(
        (tip) =>
          Math.round(T.MathUtils.clamp((tip.z - joint.z) * 1.5, -1, 1)) === s,
      )
    if (!group.length) continue
    group.sort((a, b) => a.x - b.x)
    const tip = group.shift()
    const elbow = end.lerp(tip, 0.21)
    const branch = limb(
      [
        split,
        split.clone().add(new T.Vector3(-0.41, 0.56, 0.27 * s)),
        elbow,
        tip,
      ],
      0.215,
      0.024,
      10,
      12,
    )
    group.forEach((tip, i) => {
      const start = branch.getPoint(0.47 + (0.25 * i) / group.length)
      const bend = start.clone().lerp(tip, 0.52)
      bend.y -= 0.11
      limb([start, bend, tip], 0.083, 0.022, 6, 5)
    })
  }
  return mergeGeometries(parts)
}
