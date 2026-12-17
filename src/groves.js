import * as T from 'three'
import { height } from './terrain.js'
import { treeMaterials } from './tavernTrees.js'

const { sin, cos, exp, PI } = Math
const turn = 2 * PI

// Preserve the two lines of fruit trees, with a clearing in the back row.
// On the outer hills, leave gaps proportional to the neighbouring crowns.
export function grovePlan() {
  const kept = []
  return (x, z, s, apple = false) => {
    if ((apple && x === -10 && z > 10) || (x === -15 && z === 0)) return false
    if (
      Math.hypot(x, z) >= 19 &&
      kept.some(([u, v, r]) => Math.hypot(x - u, z - v) < 1.65 * (s + r))
    )
      return false
    kept.push([x, z, s])
    return true
  }
}

// Height varies independently of girth and crown width. Keep fruit within view.
export function growth(x, z, apple) {
  const phase = 1.73 * x + 2.17 * z
  return apple
    ? { lift: 0.27 + 0.29 * sin(phase), top: 3.64 + 0.38 * cos(phase) }
    : { lift: 0.82 + 0.61 * sin(phase), top: 1.03 + 0.87 * cos(phase) }
}

export function addWood(parent, geometry, name) {
  const finish = treeMaterials()
  const mesh = new T.Mesh(geometry, finish.regular)
  mesh.userData.finish = finish
  mesh.name = name
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

// One static mesh for the orchard and woodland. All rings have a duplicate
// closing vertex so the grain wraps once, with matching normals at the seam.
export function groveGeometry() {
  const positions = [],
    colors = [],
    coords = [],
    indices = [],
    seams = []
  function ring(n, first, point) {
    const offset = positions.length / 3
    for (let i = 0; i <= n; i++) {
      point(i / n)
      if (!first && i) {
        const b = offset + i,
          a = b - n - 1
        indices.push(a - 1, b - 1, a, a, b - 1, b)
      }
    }
    seams.push([offset, offset + n])
  }

  function grow(x, z, s, apple, far, limbs) {
    const y = height(x, z),
      phase = 1.73 * x + 2.17 * z
    const radius = s * (apple ? 0.245 : 0.258)
    const head = limbs.at(-1).tip
    const joint = limbs[0].elbow.y - y - 0.24 * s
    const bend = (apple ? 0.205 : 0.135) * s
    function center(h) {
      const t = h / joint
      return new T.Vector3(
        x + bend * t * (sin(phase) + sin(5 * t + phase)),
        y + h,
        z + bend * t * (cos(phase) + 0.61 * sin(6 * t)),
      )
    }
    const sides = far ? 8 : apple ? 24 : 16
    const levels = far
      ? [-0.19, 0.25, joint * 0.55, joint]
      : [
          -0.16,
          0.025,
          0.11,
          0.25,
          0.5,
          joint * 0.48,
          joint * 0.7,
          joint * 0.86,
          joint,
        ]
    const spine = levels.map((h) => center(h))
    // Let the central leader disappear into the uppermost foliage.
    spine.push(spine.at(-1).clone().lerp(head, 0.57), head)
    const tint = 0.93 + 0.1 * cos(phase)
    spine.forEach((p, row) => {
      const h = p.y - y,
        up = Math.max(h, 0)
      const k = T.MathUtils.clamp(up / joint, 0, 1)
      const taper =
        row < levels.length
          ? 1 - 0.32 * k
          : row === levels.length
            ? 0.41
            : 0.055
      ring(sides, row === 0, (u) => {
        const a = u * turn + phase
        const ridge =
          (0.5 +
            0.5 * cos(5 * a + 0.6 * sin(3 * a + phase) + 0.76 * sin(3 * up))) **
          3
        const roots = far
          ? 0
          : ridge * (0.44 + 0.19 * sin(2 * a + phase)) * s * exp(-up * 8)
        const r =
          radius *
            taper *
            (1 +
              0.09 * sin(3 * a + up) +
              0.045 * cos(7 * a - 2 * up) +
              (0.34 + ridge * 0.63) * exp(-up * 2.7)) +
          roots
        const px = p.x + cos(a) * r,
          pz = p.z + sin(a) * r
        const py = p.y + (height(px, pz) - y) * exp(-up * 4)
        positions.push(px, py, pz)
        coords.push(u, (h - roots * 0.7) * 0.79)
        colors.push(
          Math.max(
            0,
            0.92 + 0.31 * cos(3 * a + phase) + 0.16 * sin(7 * a) - 1.21 * up,
          ),
          tint * (0.72 + 0.28 * Math.min(1, up * 2.3)),
          1,
        )
      })
    })
    function branch(path, widths) {
      const start = path[0],
        tip = path.at(-1)
      const axis = new T.Vector3().subVectors(tip, start).normalize()
      const side = new T.Vector3(axis.z, 0, -axis.x).normalize()
      const across = new T.Vector3()
      if (!far) {
        // Round each elbow before the first fruit stem (at 24% or later).
        const elbow = path[1]
        path.splice(
          1,
          1,
          elbow.clone().lerp(start, 0.27),
          elbow.clone().lerp(tip, 0.14),
        )
        widths.splice(
          1,
          1,
          T.MathUtils.lerp(widths[1], widths[0], 0.27),
          T.MathUtils.lerp(widths[1], widths[2], 0.14),
        )
      }
      let length = 0
      path.forEach((p, j) => {
        if (j) length += path[j - 1].distanceTo(p)
        // Transport the ring frame along the bend to avoid flat joints.
        axis.subVectors(path[j + 1] ?? p, path[j - 1] ?? p).normalize()
        across.crossVectors(side, axis).normalize()
        side.crossVectors(axis, across).normalize()
        const r = s * widths[j]
        ring(far ? 4 : 6, j === 0, (u) => {
          const a = u * turn
          const v = p
            .clone()
            .addScaledVector(side, r * cos(a))
            .addScaledVector(across, r * sin(a))
          positions.push(...v)
          colors.push(0, tint, 1)
          coords.push(u, (start.y - y + length) * 0.85)
        })
      })
    }
    // Three staggered boughs support the fruit-bearing twigs.
    const sockets = []
    if (!far) {
      for (let j = 0; j < 3; j++) {
        const a = phase + (j * turn) / 3
        const start = center(joint * (0.64 + 0.115 * j))
        const hub = new T.Vector3(
          x + 0.49 * s * cos(a),
          y + joint + (0.06 + 0.16 * j) * s,
          z + 0.49 * s * sin(a),
        )
        const knee = start.clone().lerp(hub, 0.57)
        knee.y -= 0.14 * s
        knee.x += 0.12 * s * sin(a)
        knee.z -= 0.12 * s * cos(a)
        branch([start, knee, hub], [0.157, 0.126, 0.102])
        // Close the socket and embed the twig bases just inside the wood.
        const last = positions.length / 3 - 7
        for (let i = 1; i < 5; i++) indices.push(last, last + i + 1, last + i)
        sockets.push(hub.clone().lerp(knee, 0.14))
      }
    }
    limbs.forEach(({ elbow, tip }, i) => {
      if (far) {
        branch(
          [center(joint * (0.72 + (0.28 * i) / limbs.length)), tip],
          [0.104, 0.016],
        )
        return
      }
      const start = sockets.reduce((p, q) =>
        p.distanceToSquared(tip) < q.distanceToSquared(tip) ? p : q,
      )
      branch([start, elbow, tip], [0.076, 0.052, 0.015])
    })
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    const n = g.attributes.normal
    for (const [a, b] of seams) {
      const v = new T.Vector3()
        .fromBufferAttribute(n, a)
        .add(new T.Vector3().fromBufferAttribute(n, b))
        .normalize()
      n.setXYZ(a, ...v)
      n.setXYZ(b, ...v)
    }
    return g
  }
  return { grow, finish }
}
