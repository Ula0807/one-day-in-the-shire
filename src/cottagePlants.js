import { plantPeriwinkle } from './periwinkle.js'
import * as T from 'three'
import { clock, wind } from './materials.js'
import { height } from './terrain.js'
import { surface } from './bank.js'

const { sin, cos, PI } = Math
const V = T.Vector3
const tau = 2 * PI

// Each planting follows its own door, even if the order of the houses changes.
// Petal colours, petal count, dominant side.
const beds = {
  0x317a5c: [[0xffe6c6, 0xe78187, 0xfffaf0], 6, 1],
  0xad4030: [[0xfff4d0, 0xffc04b, 0xffe698], 9, -1],
  0x476483: [[0xb7bdff, 0xfff2d3, 0x9b90dc], 5, 1],
  0xd99029: [[0xe87c54, 0xffeb9f, 0xffb147], 7, 1],
  0x704770: [[0xd59cd6, 0xffdae2, 0xfff3d9], 5, -1],
  0x803520: [[0xcd4855, 0xf28d80, 0xffdeb7], 6, -1],
}

// Local coordinates are relative to the foot of the door. Raised shrubs
// share the village atlas and do not leave shadows on the ground below.
export function cottageGarden([x, z, a, paint, pub = false]) {
  const [palette, petals, dominant] = beds[paint]
  const hill = paint === 0x317a5c
  const base = height(x, z) - 0.1
  const w = pub ? 4.6 : 3.58,
    h = pub ? 4.53 : 2.88 + sin(x) * 0.13
  const shrubs = [],
    pos = [],
    rgb = [],
    flex = [],
    veins = [],
    core = [],
    placements = [],
    detail = []
  let seed = paint
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const range = (u, v) => u + (v - u) * rand()
  const pick = (list) => list[Math.floor(rand() * list.length)]
  const world = (u, d) => [
    x + cos(a) * u + sin(a) * d,
    z - sin(a) * u + cos(a) * d,
  ]
  function shrub(u, y, d, width, rise, model) {
    const [px, pz] = world(u, d)
    shrubs.push([
      px,
      pz,
      width,
      rise,
      model,
      rand() * tau,
      y == null ? undefined : base + y,
    ])
  }
  function vertex(p, c, k = 1, bend = 0, across = 0, along = 0) {
    pos.push(p.x, p.y, p.z)
    rgb.push(c.r * k, c.g * k, c.b * k)
    flex.push(bend)
    veins.push(across, along)
    return flex.length - 1
  }
  // Slim cordons and flower stems, with a sunlit lip.
  function stem(p, q, r, faces = core) {
    const vector = q.clone().sub(p).normalize()
    const right = new V(vector.y, -vector.x, 0)
    if (right.lengthSq() < 0.001) right.set(1, 0, 0)
    right.normalize()
    const up = vector.clone().cross(right)
    const col = new T.Color(r > 0.011 ? 0x765627 : 0x557227)
    const n = flex.length
    for (const [center, scale] of [
      [p, 1],
      [q, 0.85],
    ]) {
      for (let j = 0; j < 3; j++) {
        const angle = (j * tau) / 3
        vertex(
          center
            .clone()
            .addScaledVector(right, cos(angle) * r * scale)
            .addScaledVector(up, sin(angle) * r * scale),
          col,
          0.76 + 0.24 * j,
        )
      }
    }
    for (let i = 0; i < 3; i++) {
      const u = n + i,
        v = n + ((i + 1) % 3)
      faces.push(u, v, u + 3, u + 3, v, v + 3)
    }
  }

  // Keep the original random sequence for the flowers and the shrubs.
  // Each retained joint carries one or two individual leaves from branch 06.
  function leaf(p, angle, len) {
    const roll = range(-1, 1)
    const tilt = range(-0.15, 0.77)
    const part = 2 + Math.floor(rand() * 4)
    const light = range(0.91, 1.38)
    const size = len * range(0.54, 0.85)
    placements.push({
      part,
      root: p,
      size,
      tilt,
      turn: angle - PI / 2,
      roll,
      curl: 0,
      light,
    })
  }
  function sprig(root, part, size, turn, tilt, curl) {
    const phase = root.x * 27 + root.y * 14 + paint
    placements.push({
      root,
      part,
      size,
      turn,
      tilt,
      curl,
      roll: phase % tau,
      light: 1.57 + 0.12 * sin(phase),
    })
  }
  function skip(n) {
    for (let j = 0; j < n; j++) rand()
  }

  function bloom(root, r, tone, rose = false) {
    const center = root
      .clone()
      .add(new V(range(-0.057, 0.057), range(0.04, 0.11), range(0.06, 0.13)))
    stem(root, center, 0.006)
    const axis = new V(range(-0.62, 0.62), range(0.16, 0.95), 1).normalize()
    const right = new V(axis.z, 0, -axis.x).normalize()
    const up = axis.clone().cross(right)
    const phase = tau * rand()
    for (let layer = 0; layer < (rose ? 3 : 1); layer++) {
      const count = petals - layer
      const color = new T.Color(tone)
        .lerp(new T.Color(0xe4ab8b), 0.075 + 0.064 * sin(phase))
        .multiplyScalar(1 - 0.17 * layer)
      const reach = r * (1 - 0.26 * layer)
      for (let i = 0; i < count; i++) {
        const t = (i * tau) / count + phase + layer * 2.4
        const ray = right
          .clone()
          .multiplyScalar(cos(t))
          .addScaledVector(up, sin(t))
        const cross = axis.clone().cross(ray)
        const length = reach * range(0.87, 1.1),
          width = reach * (rose ? 0.5 : 2.27 / count)
        const n = flex.length,
          lift = range(0.21, 0.46) + layer * 0.19
        for (const [d, b, k, shade] of [
          [0.06, 0, 0, 0.4],
          [0.54, -0.91, 0.63, 0.82],
          [0.55, 0, 0.24, 1],
          [0.59, 0.93, 0.64, 0.88],
          [0.835, -0.76, 0.92, 1.16],
          [1.005, 0, 0.72, 1.23],
          [0.868, 0.7, 1, 1.18],
        ]) {
          const v = center
            .clone()
            .addScaledVector(ray, d * length)
            .addScaledVector(cross, (b + 0.21 * d * d * sin(t * 4)) * width)
            .addScaledVector(
              axis,
              r *
                (k * lift +
                  0.06 * layer +
                  0.163 * b * d * cos(3 * t) +
                  0.08 * d * d * sin(5 * t)),
            )
          vertex(v, color, shade, d * 0.004, b, -d)
        }
        const faces = layer ? detail : core
        faces.push(
          n,
          n + 1,
          n + 2,
          n,
          n + 2,
          n + 3,
          n + 1,
          n + 4,
          n + 2,
          n + 2,
          n + 4,
          n + 5,
          n + 2,
          n + 5,
          n + 6,
          n + 2,
          n + 6,
          n + 3,
        )
      }
    }
    const gold = new T.Color(rose ? 0xf9aa42 : 0xffc535)
    const hub = vertex(
      center.clone().addScaledVector(axis, r * (rose ? 0.72 : 0.34)),
      gold,
      1.4,
    )
    for (let i = 0; i < 7; i++) {
      const t = (i * tau) / 7
      vertex(
        center
          .clone()
          .addScaledVector(axis, 0.055 * r)
          .addScaledVector(right, 0.29 * r * cos(t))
          .addScaledVector(up, 0.29 * r * sin(t)),
        gold,
        0.63 + 0.07 * i,
      )
      core.push(hub, hub + 1 + i, hub + 1 + ((i + 1) % 7))
    }
  }

  function vine(path, size, step = 0.088) {
    const curve = new T.CatmullRomCurve3(path)
    const points = curve.getSpacedPoints(
      Math.max(3, Math.ceil(curve.getLength() / step)),
    )
    points.forEach((p, i) => {
      if (i) stem(points[i - 1], p, 0.0065)
      const len = size * range(0.72, 1.19)
      const dir = 2.4 * i + range(-0.38, 0.38)
      leaf(p, dir, len * 0.81)
      if (i % 2 === 0) leaf(p, dir + 2.59, len * 0.69)
      skip(5) // omit one former leaf per joint
    })
    return points
  }

  for (const side of [-1, 1]) {
    const main = side === dominant
    const u = side * w * 0.59
    const ledge = pub ? 0.77 : hill ? 0.735 : 0.71
    const depth = pub ? 0.56 : hill ? 0.49 : 0.38
    // Window boxes with distinct heights, trailing foliage and clustered blooms.
    for (let j = 0; j < 3; j++)
      shrub(
        u + (j - 1) * 0.39,
        ledge - 0.09,
        depth - 0.08,
        0.46,
        range(0.26, 0.39),
        (j % 2) + 2,
      )
    for (let j = 0; j < 10; j++) {
      const p = new V(u - 0.53 + j * 0.117, ledge, depth + range(-0.04, 0.04))
      const q = p
        .clone()
        .add(new V(range(-0.07, 0.07), range(0.056, 0.2), range(0.01, 0.11)))
      stem(p, q, 0.009)
      leaf(q, j * 1.57, 0.14 + rand() * 0.07)
      skip(18) // three former lengths and five draws per leaf
      if (j === 1 || j === 4 || j === 8)
        sprig(
          p,
          j === 4 ? 1 : 0,
          2.16 + 0.25 * sin(j + x),
          0.64 * cos(j + x),
          0.45,
          1.1,
        )
      if (j % 4 !== 2)
        bloom(q, range(0.055, 0.091), palette[(j >> 2) % 3], pub && j % 3 === 0)
    }
    const edge = u + side * (main ? 0.44 : 0.29)
    const spill = vine(
      [
        new V(edge, ledge + 0.09, depth),
        new V(edge + 0.06, ledge - 0.06, depth + 0.2),
        new V(edge - 0.048, ledge - (main ? 0.46 : 0.26), depth + 0.25),
      ],
      0.132,
      0.074,
    )
    sprig(spill[2], main ? 1 : 0, 2.01, side * 0.53, 1.65, 0.81)
    // Taller, asymmetrical bushes grow against the two ends of the wall.
    const flank = pub ? 4.08 : 3.24
    shrub(
      side * flank,
      null,
      0.56,
      main ? 1.31 : 1.04,
      main ? 1.26 : 0.96,
      main ? 0 : 1,
    )
    shrub(
      side * (flank - 0.54),
      null,
      0.77,
      0.71,
      range(0.5, 0.71),
      side > 0 ? 2 : 3,
    )
    for (let j = 0; j < 4; j++) {
      const t = side * (flank - 0.56 + 0.26 * j)
      const depth = 0.88 + rand() * 0.16
      const [px, pz] = world(t, depth)
      const root = new V(t, surface(px, pz) - base - 0.026, depth)
      const top = root
        .clone()
        .add(new V(range(-0.13, 0.13), range(0.5, main ? 1.13 : 0.83), 0.06))
      let previous = root
      for (let k = 0; k < 5; k++) {
        const t = 0.36 + k * 0.14
        const joint = root.clone().lerp(top, t)
        joint.x += 0.048 * sin(root.x * 11 + top.y * 6) * sin(t * PI)
        joint.z += 0.035 * sin(t * PI)
        stem(previous, joint, 0.009 - 0.0006 * k)
        leaf(joint, k * 2.4, 0.175)
        previous = joint
      }
      stem(previous, top, 0.006)
      bloom(top, 0.08 + rand() * 0.03, pick(palette))
    }
    // A few low shrubs are rooted in the turf, below the chimney.
    for (let j = 0; j < (main ? 3 : 2); j++) {
      const t = side * (1.55 + j * 0.6 + range(-0.12, 0.12))
      const d = -range(0.04, 0.44)
      const y = h * Math.sqrt(1 - (t * t + d * d) / (w * w)) + (hill ? 0.23 : 0)
      shrub(t, y - 0.025, d, 0.86 + 0.29 * rand(), 0.67 + 0.31 * rand(), j % 2)
    }
    const roof = (t) => {
      if (pub)
        return new V(side * t, 3.83 - 0.297 * t + 0.057 * sin(5 * t), 2.68)
      const angle = Math.asin(t / w)
      return new V(
        side * t,
        h * cos(angle) - (hill ? 0.16 : 0.048) + 0.04 * sin(5 * t + side),
        hill ? 0.57 + 0.06 * sin(4 * t) : 0.21,
      )
    }
    const end = pub ? 4.12 : 3.39
    const start = pub
      ? range(1.49, 1.66)
      : main
        ? range(0.36, 1.0)
        : range(1.34, 2.1)
    const branch = vine(
      Array.from({ length: 10 }, (_, i) =>
        roof(start + ((end - start) * i) / 9),
      ),
      0.215,
    )
    for (const f of [0.28, 0.71, ...(main ? [0.85] : [])]) {
      const idx = Math.floor(f * branch.length)
      const node = branch[Math.max(0, idx - 2)]
      sprig(
        node,
        f === 0.85 ? 0 : 1,
        2.35 + 0.28 * sin(node.x * 6),
        side * (0.95 - f),
        1.4,
        0.98,
      )
      if (f === 0.28) sprig(branch[1], 0, 2.38, -0.49 * side, 1.69, 0.71)
      for (let i = 0; i < 3; i++) {
        const p = branch[Math.min(branch.length - 1, idx + i)].clone()
        p.z += 0.078
        stem(branch[Math.min(branch.length - 1, idx + i)], p, 0.006)
        bloom(p, range(0.06, 0.097), palette[i === 2 ? 1 : 0], pub)
      }
    }
    for (let j = 0; j < (main ? 3 : 2); j++) {
      const t =
        pub && j === 0
          ? 3.74
          : (pub ? 3.72 : 3.13) + range(-0.14, 0.14) - 0.13 * j
      const start = roof(t)
      const len =
        pub && j === 0 ? 2.45 : range(0.35, 0.76) + (j === 0 ? 0.34 : 0)
      const trail = vine(
        Array.from({ length: 7 }, (_, k) => {
          const f = k / 6
          return new V(
            start.x + side * (0.115 * sin(f * 6 + j) + 0.11 * f),
            start.y - f * len,
            start.z +
              0.032 +
              0.06 * sin(f * 5) -
              (pub ? 0.52 * Math.min(f * 4, 1) : 0),
          )
        }),
        0.172,
      )
      if (j < 2)
        sprig(trail[2], j, 2.23, side * (j === 1 ? -0.57 : 0.63), 1.66, 0.74)
      if (j === 0)
        for (const f of [0.27, 0.43, 0.78])
          bloom(trail[Math.floor(f * trail.length)], 0.096, pick(palette), pub)
    }
  }
  // The purple and blue doors have longer flowering tendrils, with
  // smaller flowers towards the tips. Leave both round windows clear.
  if (petals === 5) {
    for (const side of [-1, 1]) {
      const root = new V(side * 2.15, 0.78, 0.44)
      const tips = vine(
        [
          root,
          new V(root.x - 0.08, 0.68, 0.59),
          new V(root.x + 0.12, 0.37, 0.63),
          new V(root.x + 0.02, 0.25, 0.68),
        ],
        0.108,
        0.066,
      )
      for (let j = 2; j < tips.length; j += 2)
        bloom(tips[j], 0.07 - j * 0.003, pick(palette))
    }
  }
  // Wildflowers emerging from the turf, in small drifts off the ridge.
  if (!pub)
    for (let k = 0; k < 2; k++) {
      const u = k ? -0.87 * dominant : 0.38 * dominant
      for (let i = 0; i < 3 + k; i++) {
        const t = u + i * 0.136
        const root = new V(
          t,
          h * Math.sqrt(1 - (t / w) ** 2) + (hill ? 0.095 : -0.02),
          hill ? 0.3 : 0.026,
        )
        const top = root
          .clone()
          .add(new V(range(-0.07, 0.07), range(0.33, 0.51), 0.056))
        stem(root, top, 0.008)
        leaf(root.clone().lerp(top, 0.62), 0.65, 0.115)
        leaf(root.clone().lerp(top, 0.77), 2.71, 0.105)
        bloom(top, range(0.042, 0.065), palette[k])
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setAttribute('vein', new T.Float32BufferAttribute(veins, 2))
  geo.setAttribute('flutter', new T.Float32BufferAttribute(flex, 1))
  // The extra inner whorl is only present on roses.
  const full = core.concat(detail)
  geo.setIndex(full)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  geo.userData.core = core.length
  geo.userData.full = full.length
  geo.setDrawRange(0, full.length)
  return { geo, shrubs, base, placements }
}

export function plantCottages(scene, homes) {
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { seconds: clock, breeze: wind })
    shader.vertexShader =
      'attribute vec2 vein; varying vec2 blade; attribute float flutter; uniform float breeze,seconds;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      blade=vein;
      transformed.x+=flutter*breeze*sin(seconds*1.56+position.x*2.31+position.y);
      transformed.y+=.42*flutter*breeze*cos(seconds*2.1+position.y*4.);`,
      )
    shader.fragmentShader =
      'varying vec2 blade;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
      float u=abs(blade.x), v=abs(blade.y);
      float veinFade=1.-smoothstep(.07,.38,fwidth(blade.x));
      if(blade.y<0.){
        float thread=cos(17.*u+3.*v);
        diffuseColor.rgb*=1.+.082*thread*veinFade;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.169,.028),.59*(1.-smoothstep(.05,.56,v)));
      }`,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
      normal=normalize(normal+.57*mat3(viewMatrix)*vec3(0.,1.,0.));`,
        )
  }
  const all = []
  for (const home of homes) {
    const [x, z, a] = home
    const { geo, shrubs, base, placements } = cottageGarden(home)
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(x, base, z)
    mesh.rotation.y = a
    mesh.name = 'cottage-plants-' + home[3].toString(16)
    mesh.receiveShadow = true
    mesh.onBeforeRender = (_, world, camera) => {
      const d = mesh.position.distanceTo(camera.position)
      const q = world.userData.quality
      const { full, core } = geo.userData
      if (d > (q?.low ? 7 : q?.high ? 15 : 11)) geo.setDrawRange(0, core)
      else geo.setDrawRange(0, full)
    }
    plantPeriwinkle(mesh, placements)
    scene.add(mesh)
    all.push(...shrubs)
  }
  return all
}
