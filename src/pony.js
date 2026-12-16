import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { form, tint, arc, sides } from './craft.js'
import { height } from './terrain.js'
import { haze } from './roomPatterns.js'
import { ponyCoat } from './ponyCoat.js'

const { sin, cos, PI } = Math
const smooth = T.MathUtils.smoothstep
let base

// tools/pony.py writes the welded mesh with baked pigment and occlusion.
export async function loadPony(url = new URL('./pony.bin', import.meta.url)) {
  if (base) return
  let bytes = url
  if (!(url instanceof ArrayBuffer)) {
    const response = await fetch(url)
    if (!response.ok) throw new Error('Пони: ' + response.status)
    bytes = await response.arrayBuffer()
  }
  const count = new DataView(bytes).getUint32(0, true)
  const pos = new Int16Array(bytes, 4, count * 3)
  const nor = new Int8Array(bytes, 4 + count * 6, count * 3)
  const rgb = new Uint8Array(bytes, 4 + count * 9, count * 3)
  const geo = new T.BufferGeometry()
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Float32Array.from(pos, (v) => v * 0.0001),
      3,
    ),
  )
  geo.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      Float32Array.from(nor, (v) => v / 127),
      3,
    ),
  )
  const colors = new Float32Array(count * 3),
    color = new T.Color()
  for (let i = 0; i < colors.length; i += 3)
    color
      .setRGB(
        rgb[i] / 255,
        rgb[i + 1] / 255,
        rgb[i + 2] / 255,
        T.SRGBColorSpace,
      )
      .toArray(colors, i)
  geo.setAttribute('color', new T.BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(count * 2), 2))
  geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes, 4 + count * 12), 1))
  base = geo
}

function skeleton(root) {
  const joints = [],
    parts = []
  function bone(name, parent, y = 0, z = 0, x = 0) {
    const node = new T.Bone()
    node.name = name
    node.position.set(x, y, z)
    node.userData.id = joints.length
    joints.push(node)
    parent.add(node)
    return node
  }
  const body = bone('back', root),
    neck = bone('neck', body, 0.98, 0.367),
    head = bone('poll', neck, 0.35, 0.423)
  function skin(g, assign, surface = 0) {
    const p = g.attributes.position
    const indices = new Uint16Array(p.count * 4),
      weights = new Float32Array(p.count * 4)
    for (let i = 0; i < p.count; i++) {
      const [a, b = a, w = 0] =
        typeof assign === 'function'
          ? assign(p.getX(i), p.getY(i), p.getZ(i))
          : [assign]
      indices[4 * i] = a.userData.id
      indices[4 * i + 1] = b.userData.id
      weights[4 * i] = 1 - w
      weights[4 * i + 1] = w
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(indices, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
    g.setAttribute(
      'surface',
      new T.BufferAttribute(new Float32Array(p.count).fill(surface), 1),
    )
    parts.push(g)
  }
  function along(x, y, z) {
    const skull =
      smooth(0.6 * z + 0.8 * (1.39 - y), 0.37, 0.52) *
      smooth(z, 0.6, 0.82) *
      smooth(y, 0.9, 1.08)
    if (skull > 0 || z > 0.81)
      return [neck, head, Math.max(skull, smooth(z, 0.765, 0.854))]
    return [
      body,
      neck,
      smooth(y + 0.55 * (z - 0.5), 0.87, 1.27) * smooth(z, 0.24, 0.49),
    ]
  }
  function finish() {
    const mesh = new T.SkinnedMesh(mergeGeometries(parts), ponyCoat())
    mesh.name = 'chestnut'
    root.add(mesh)
    root.updateMatrixWorld(true)
    mesh.bind(new T.Skeleton(joints))
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.84, 0.12), 1.69)
    mesh.receiveShadow = true
  }
  return { body, head, neck, skin, bone, along, finish }
}

function face({ skin, head, bone }) {
  const ears = [],
    lids = []
  function dot(x, y, z, w, h, d, c, rotation = 0, owner = head) {
    skin(
      tint(new T.SphereGeometry(1, 12, 8), c)
        .scale(w, h, d)
        .rotateY(rotation)
        .translate(x, y, z),
      owner,
      1,
    )
  }
  for (const s of sides) {
    const ear = bone('ear' + s, head, 0.105, 0.006, 0.064 * s)
    ears.push(ear)
    const shell = form(
      [
        [0, 0.031, 0.034],
        [0.053, 0.045, 0.033],
        [0.094, 0.038, 0.023],
        [0.133, 0.023, 0.013],
        [0.161, 0],
      ],
      0xab5e34,
      16,
      0,
      (p, c, a, t) => {
        const hollow = smooth(cos(a), 0.02, 0.58) * sin(PI * t)
        p.z -= 0.045 * hollow + 0.018 * t * t
        c.lerp(new T.Color(0x301914), hollow)
        if (t > 0.72) c.multiplyScalar(0.48)
        if (cos(a) > 0.05 && cos(a) < 0.52) c.multiplyScalar(1.84)
      },
    )
    skin(shell.rotateZ(-s * 0.23).translate(0.064 * s, 1.435, 0.796), ear, 2)
    // Almond eye and separate blinking eyelids.
    const lid = bone('eye' + s, head, 0.031, 0.124, s * 0.108)
    lids.push(lid)
    const a = s * 0.83
    dot(s * 0.108, 1.361, 0.914, 0.034, 0.022, 0.016, 0x331d13, a, lid)
    dot(s * 0.115, 1.361, 0.921, 0.026, 0.018, 0.012, 0x100f10, a, lid)
    dot(s * 0.121, 1.368, 0.93, 0.008, 0.003, 0.003, 0xafbabd, a, lid)
    dot(s * 0.122, 1.369, 0.933, 0.0045, 0.0045, 0.0045, 0xfffcde, 0, lid)
    for (const dir of sides) {
      const pts = []
      for (let i = -3; i <= 3; i++) {
        const u = i / 3
        pts.push([
          s * (0.11 + 0.019 * u - 0.009 * u * u),
          1.361 + dir * 0.02 * (1 - u * u) - 0.004 * u,
          0.915 - 0.028 * u - 0.006 * u * u,
        ])
      }
      skin(arc(pts, dir === 1 ? 0.0055 : 0.003, 0x3f2015, 8, 5, 0.52), head, 1)
    }
    // Sparse lashes following the upper lid.
    for (let j = 0; j < 6; j++) {
      const u = (j - 2.5) / 4
      const x = s * (0.112 + 0.018 * u),
        y = 1.38 - 0.013 * u * u,
        z = 0.92 - 0.027 * u
      skin(
        arc(
          [
            [x, y, z],
            [x + s * 0.008, y + 0.002, z + 0.006],
            [x + s * 0.015, y + 0.009, z + 0.009],
          ],
          0.00125,
          0x331909,
          3,
          3,
          0.12,
        ),
        lid,
        1,
      )
    }
    // Dark inner nostril and raised soft rim.
    dot(0.089 * s, 1.071, 1.109, 0.019, 0.027, 0.009, 0x251916, s * 0.83)
    skin(
      arc(
        [
          [0.099 * s, 1.05, 1.092],
          [0.102 * s, 1.083, 1.089],
          [0.086 * s, 1.1, 1.106],
          [0.07 * s, 1.086, 1.124],
          [0.07 * s, 1.058, 1.128],
        ],
        0.003,
        0x432d24,
        9,
        5,
        0.42,
      ),
      head,
      1,
    )
    skin(
      arc(
        [
          [0, 0.998, 1.134],
          [0.054 * s, 0.998, 1.116],
          [0.081 * s, 1.008, 1.092],
          [0.091 * s, 1.027, 1.043],
        ],
        0.0033,
        0x38211b,
        9,
        4,
        0.5,
      ),
      head,
      1,
    )
  }
  return (t, attention) => {
    const blink =
      1 - 0.96 * Math.max(0, cos(1.43 * t + 0.4 * sin(2 * t) + 1.4)) ** 230
    for (const [i, s] of sides.entries()) {
      lids[i].scale.y = blink
      ears[i].rotation.y =
        s * (0.25 + 0.41 * sin(2.4 * t + i) * (1 - attention))
      ears[i].rotation.x = 0.1 + 0.18 * attention + 0.12 * sin(2 * t + 3 * i)
    }
  }
}

function hair({ body, head, bone, skin, along }) {
  let seed = 414
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  const tail = bone('dock', body, 0.997, -0.641)
  const tip = bone('switch', tail, -0.391, -0.118)
  const tailWeights = (_, y) => [tail, tip, 1 - smooth(y, 0.42, 0.76)]
  // Tapered locks with individual, longitudinal streaks.
  function lock(path, width, owner) {
    const colour = [0x552b17, 0x3e2015, 0x652e16, 0x492416, 0x723619][
      Math.floor(random() * 5)
    ]
    const geo = arc(
      path,
      width,
      colour,
      width < 0.004 ? 7 : 10,
      width > 0.012 ? 5 : 3,
      0.015,
    )
    const uv = geo.attributes.uv
    const c = geo.attributes.color
    const shift = random()
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      uv.setXY(i, u, v + shift)
      const k = 0.48 + u * 0.88
      c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k)
    }
    skin(geo, owner, 3)
  }
  for (let i = 0; i < 54; i++) {
    const x = (random() - 0.5) * 0.136,
      k = random() * 0.1
    const y = 0.12 + random() * 0.23
    lock(
      [
        [x * 0.5, 1.022, -0.62],
        [x * 1.14, 0.91, -0.746 - k * 0.28],
        [x * 1.32, 0.68, -0.796 - k * 0.43],
        [x * 1.39, 0.42, -0.772 - k * 0.63],
        [x * 1.72 - 0.052, y, -0.876 - k],
      ],
      i % 4 === 0 ? 0.031 : 0.003 + random() * 0.008,
      tailWeights,
    )
  }
  for (let i = 0; i < 112; i++) {
    const t = i / 112,
      side = i % 3 ? 1 : -1,
      z = 0.279 + 0.508 * t,
      y = 1.173 + 0.345 * t - 0.034 * t * t
    const fall = 0.213 + 0.028 * sin(t * 34) + random() * 0.097
    const w = 0.168 - 0.061 * t,
      wave = 0.024 * sin(t * 24) + 0.022 * random()
    lock(
      [
        [0, y - 0.047, z],
        [side * 0.039, y + 0.012, z - 0.035],
        [side * w * 0.8, y - 0.052, z - 0.064],
        [side * (w + 0.023), y - fall * 0.47, z - 0.09 + wave],
        [side * (w + 0.047), y - fall * 0.8, z - 0.1 + wave * 0.6],
        [
          side * (w + 0.052),
          y - fall,
          z - 0.12 - random() * 0.049 + wave * 0.45,
        ],
      ],
      i % 4 === 0 ? 0.026 : 0.0016 + random() * 0.006,
      along,
    )
  }
  for (let i = 0; i < 36; i++) {
    const x = (random() - 0.5) * 0.113
    lock(
      [
        [x * 0.5, 1.464, 0.759],
        [x, 1.498, 0.855],
        [x + 0.014, 1.449, 0.947],
        [x + 0.032, 1.401, 0.966],
        [x + 0.053, 1.319 + random() * 0.087, 0.977],
      ],
      i % 4 === 0 ? 0.019 : 0.003 + random() * 0.006,
      head,
    )
  }
  return (t, walk) => {
    const flick = Math.max(0, sin(1.26 * t)) ** 7
    tail.rotation.z = 0.1 * sin(t * 2.7) + flick * 0.43
    tail.rotation.x = 0.06 + walk * 0.08 + 0.14 * flick
    tip.rotation.z = 0.18 * sin(t * 2.7 - 0.58) + flick * 0.43
  }
}
function limb(rig, s, front) {
  const { bone, skin, body } = rig
  const x = s * (front ? 0.145 : 0.156),
    z = front ? 0.378 : -0.432
  const h = 0.779,
    k = front ? 0.412 : 0.406,
    f = 0.146
  const kneeZ = front ? 0.41 : -0.492,
    footZ = front ? 0.392 : -0.458
  const upper = bone((front ? 'shoulder' : 'hip') + s, body, h, z, x)
  const knee = bone((front ? 'carpus' : 'hock') + s, upper, k - h, kneeZ - z)
  const foot = bone('fetlock' + z + s, knee, f - k, footZ - kneeZ)
  const hoof = form(
    [
      [0, 0.068, 0.082, 0.022, 0x211c1a],
      [0.008, 0.07, 0.085, 0.023, 0x46382f],
      [0.062, 0.058, 0.068, 0.006, 0x685548],
      [0.078, 0.056, 0.06, 0, 0x322823],
      [0.084, 0.055, 0.06, 0, 0xb89c75],
      [0.103, 0.046, 0.057, -0.004, 0xf5edd5],
      [0.126, 0],
    ],
    0x625448,
    16,
  )
  skin(hoof.translate(x, 0, footZ + (front ? 0.015 : 0.021)), foot, 2)
  const A = Math.hypot(kneeZ - z, h - k),
    B = Math.hypot(footZ - kneeZ, k - f)
  const baseA = Math.atan2(z - kneeZ, h - k),
    baseB = Math.atan2(kneeZ - footZ, k - f)
  // Hind and ipsilateral fore hoof land a quarter cycle apart.
  const offset = (s > 0 ? 0.5 : 0) + (front ? 0.25 : 0)
  function animate(phase, walk, bob, ground) {
    const cycle = (phase + 1 - offset) % 1
    const u = Math.max(0, (cycle - 0.63) / 0.37)
    const lift = Math.sin(u * PI)
    const stride =
      walk * 0.566 * (u ? -0.5 + smooth(u, 0, 1) : 0.5 - cycle / 0.63)
    const floor = ground(x, footZ + stride)
    // Slide the shoulder on slopes to avoid over-flexing the hock.
    upper.position.y = h + floor - bob * 0.76 - stride * stride * 0.93
    const dy = upper.position.y - f + bob - floor - 0.087 * walk * lift
    const dz = z - footZ - stride
    const dist = Math.min(A + B - 0.00001, Math.hypot(dy, dz))
    const turn =
      (front ? 1 : -1) *
      Math.acos(
        T.MathUtils.clamp((dist * dist - A * A - B * B) / (2 * A * B), -1, 1),
      )
    const theta =
      Math.atan2(dz, dy) - Math.atan2(B * sin(turn), A + B * cos(turn))
    upper.rotation.x = theta - baseA
    knee.rotation.x = turn - baseB + baseA
    foot.rotation.x = -upper.rotation.x - knee.rotation.x + lift * walk * 0.48
    return stride
  }
  return { upper, knee, foot, k, animate, x, z: footZ }
}
// Ground-conforming shade under the barrel and each hoof, one draw.
function contact(root, legs, ground) {
  const sheets = [
    new T.PlaneGeometry(1.16, 2.03, 3, 6),
    ...legs.map(() => new T.PlaneGeometry(0.31, 0.37)),
  ]
  const geometry = mergeGeometries(sheets.map((g) => g.rotateX(-PI / 2)))
  const pos = geometry.attributes.position
  const rest = pos.clone()
  const shadow = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      map: haze(),
      color: 0x261506,
      transparent: true,
      opacity: 0.73,
      depthWrite: false,
    }),
  )
  root.add(shadow)
  return () => {
    let i = 0
    for (const [j, sheet] of sheets.entries()) {
      const leg = legs[j - 1]
      const x = leg ? leg.x : 0
      const z = leg ? leg.z + leg.stride + 0.026 : 0
      for (let k = 0; k < sheet.attributes.position.count; k++, i++) {
        const u = x + rest.getX(i),
          v = z + rest.getZ(i)
        pos.setXYZ(i, u, ground(u, v) + 0.016, v)
      }
    }
    pos.needsUpdate = true
  }
}

export function pony(scene, actor) {
  const root = new T.Group()
  root.name = 'pony'
  scene.add(root)
  const rig = skeleton(root)
  const { body, neck, head } = rig
  const legs = sides.flatMap((s) => [limb(rig, s, false), limb(rig, s, true)])
  rig.skin(base.clone(), (x, y, z) => {
    const { upper, knee, foot, k } = legs[(x > 0 ? 2 : 0) + (z > 0 ? 1 : 0)]
    if (y < 0.9 && Math.abs(z) > 0.17) {
      if (y < 0.25) return [foot, knee, smooth(y, 0.117, 0.184)]
      if (y < 0.52) return [knee, upper, smooth(y, k - 0.059, k + 0.071)]
      const broad =
        smooth(Math.abs(z), 0.17, 0.35) * smooth(Math.abs(x), 0.031, 0.126)
      return [body, upper, broad * (1 - smooth(y, 0.553, 0.879))]
    }
    return rig.along(x, y, z)
  })
  const expression = face(rig),
    sway = hair(rig)
  rig.finish()
  const ground = (x, z) =>
    T.MathUtils.clamp(
      height(
        actor.x + cos(actor.yaw) * x + sin(actor.yaw) * z,
        actor.z - sin(actor.yaw) * x + cos(actor.yaw) * z,
      ) - root.position.y,
      -0.24,
      0.24,
    )
  const shade =
    typeof document !== 'undefined' ? contact(root, legs, ground) : null
  let last = -1,
    walk = 0,
    graze = 0
  return function pose(p, t, force = false) {
    const a = actor,
      d = Math.hypot(a.x - p.x, a.z - p.z)
    root.visible = d < 23
    if (!root.visible || (!force && d > 10 && t - last < 0.12)) return
    const dt = last < 0 ? 1 : Math.max(0, t - last)
    last = t
    root.position.set(a.x, height(a.x, a.z), a.z)
    root.rotation.y = a.yaw
    const attention = d < 2.08 || a.joy > 0
    walk += (+a.walking - walk) * (1 - Math.exp(-11 * dt))
    const grazeGoal =
      attention || a.walking
        ? 0
        : smooth(sin(t * 1.18 + a.phase * 0.59), -0.64, 0.72)
    graze += (grazeGoal - graze) * (1 - Math.exp(-5 * dt))
    const bob = 0.004 * sin(t * 2.7) + walk * 0.008 * cos(2 * a.phase)
    body.position.y = bob
    for (const leg of legs) {
      leg.stride = leg.animate(a.phase / (2 * PI), walk, bob, ground)
    }
    shade?.()
    const nod =
      0.024 * sin(t * 2) +
      walk * 0.05 * sin(a.phase * 2) +
      (a.joy ? 0.115 * sin(a.joy * 7) : 0)
    neck.rotation.x = 1.531 * graze + nod
    neck.position.y =
      0.98 -
      (0.092 +
        T.MathUtils.clamp(
          root.position.y -
            height(a.x + sin(a.yaw) * 1.13, a.z + cos(a.yaw) * 1.13),
          -0.1,
          0.1,
        )) *
        graze
    neck.position.z = 0.367 + 0.055 * graze
    head.rotation.x = -0.986 * graze + nod * 0.48
    head.rotation.y = (1 - graze) * (0.09 * sin(t * 1.38) + 0.018 * cos(t * 4))
    head.rotation.z = a.joy ? 0.1 * sin(6 * a.joy) : 0
    expression(t, +attention)
    sway(t, walk)
  }
}
