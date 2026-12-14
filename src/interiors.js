import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { builder } from './geometry.js'
import { maps } from './materials.js'
import { chart, haze, rug, windowGlass } from './roomPatterns.js'

const pi = Math.PI,
  sides = [-1, 1]
const oak = 0xd8a273,
  dark = 0x9c6346,
  iron = 0x472e22,
  brass = 0xe3aa50,
  cream = 0xffe6b1,
  green = 0x607a44
function roomForms() {
  return {
    smooth: new RoundedBoxGeometry(1, 1, 1, 1, 0.09),
    plank: new T.BoxGeometry(),
    plain: new T.BoxGeometry(),
    stone: new T.BoxGeometry(),
    glass: new T.CircleGeometry(1, 48),
    light: new T.SphereGeometry(1, 9, 6),
    shade: new T.PlaneGeometry(),
    halo: new T.PlaneGeometry(),
    tiny: new T.SphereGeometry(1, 6, 4),
    plaster: new T.BoxGeometry(),
    trim: new T.TorusGeometry(1, 0.038, 6, 36),
    bowl: new T.CylinderGeometry(1, 0.68, 1, 16),
    peg: new T.CylinderGeometry(1, 1, 1, 10),
  }
}
const matte = (map, brightness = 1) =>
  new T.MeshLambertMaterial({ map, color: new T.Color().setScalar(brightness) })
function materials() {
  const blur = haze()
  const wood = matte(maps['wood-c'], 2.23),
    stone = matte(maps['stone-c'], 2.37)
  const soft = { map: blur, transparent: true, depthWrite: false }
  return {
    band: new T.MeshLambertMaterial(),
    box: wood,
    log: wood,
    plank: wood,
    ring: wood,
    cask: wood,
    door: wood,
    hoop: wood,
    stone,
    plaster: matte(maps['wall-c'], 3.8),
    light: new T.MeshBasicMaterial(),
    glass: new T.MeshBasicMaterial({ map: windowGlass() }),
    shade: new T.MeshBasicMaterial({ ...soft, opacity: 0.73 }),
    halo: new T.MeshBasicMaterial({ ...soft, blending: T.AdditiveBlending, opacity: 0.42 }),
  }
}
let shared, forms
export function furnish(room) {
  const { scene, width: w, depth: d } = room,
    pub = room.door.pub
  shared ??= materials()
  forms ??= roomForms()
  const b = builder(scene)
  const { put, frame, stick, rand, pick } = b
  const box = (...args) => put('box', ...args)
  const ball = (...args) => put('tiny', ...args)
  const rod = (...args) => put('peg', ...args)
  const shade = (x, z, r, s = r, y = 0.009) => put('shade', 0x2a1005, x, y, z, r, s, 1, -pi / 2)
  const halo = (x, y, z, r) => put('halo', 0xff922c, x, y, z, r, r, 1)
  const markers = new T.Group()
  markers.name = pub ? 'festivalPlaces' : 'teaPlaces'
  scene.add(markers)
  function marker(name, x, y, z) {
    const at = new T.Group()
    at.name = name
    at.position.set(x, y, z)
    markers.add(at)
  }
  const animations = []
  function target(id, x, z, parts, action, detail, marker = 1.35, range = 1.85) {
    const obj = {
      id,
      x,
      z,
      parts,
      actions: [action],
      marker,
      range,
      use: typeof detail === 'function' ? detail : () => detail,
    }
    room.targets.push(obj)
    return obj
  }
  function light(x, y, z, intensity, reach, color = 0xffc475) {
    const lamp = new T.PointLight(color, intensity, reach, 1.65)
    lamp.position.set(x, y, z)
    scene.add(lamp)
    return lamp
  }
  scene.background = new T.Color(0x51311e)
  scene.add(new T.HemisphereLight(0xfff5e1, 0xffc7ac, 1.3))
  const sun = new T.DirectionalLight(0xfff1d6, 1.28)
  sun.position.set(-5, 7, 3)
  scene.add(sun)
  light(-w + 1.5, 2.4, -1, 7, 6, 0xffe0ad)
  light(1, 3.35, 2.1, 8, 7)
  function flowers(x, y, z, k = 1) {
    put('bowl', 0xa65131, x, y + 0.14 * k, z, 0.175 * k, 0.28 * k, 0.175 * k)
    rod(0xe19a5f, x, y + 0.252 * k, z, 0.19 * k, 0.04 * k, 0.19 * k)
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        dx = Math.sin(a) * k,
        dz = Math.cos(a) * k,
        h = y + (0.39 + 0.22 * rand()) * k
      ball(
        pick([0x507537, 0x899344, 0x456637]),
        x + dx * 0.145,
        h - 0.06 * k,
        z + dz * 0.145,
        0.072 * k,
        0.21 * k,
        0.042 * k,
        0.93,
        a,
      )
      if (i % 2 === 0) {
        const u = x + dx * 0.2,
          v = z + dz * 0.2
        stick(0x638d3b, [x, y + 0.24 * k, z], [u, h, v], 0.011 * k, 'peg')
        for (let j = 0; j < 5; j++)
          ball(cream, u + 0.049 * k * Math.cos(j * 1.257), h + 0.045 * k * Math.sin(j * 1.257), v, 0.041 * k)
        ball(0xeb9c22, u, h, v + 0.032 * k, 0.029 * k)
      }
    }
  }
  function candle(x, y, z) {
    rod(brass, x, y + 0.017, z, 0.13, 0.035, 0.13)
    rod(cream, x, y + 0.14, z, 0.069, 0.242, 0.069)
    put('light', 0xffefa0, x, y + 0.34, z, 0.041, 0.105, 0.041)
    halo(x, y + 0.34, z, 0.91)
    put('halo', 0xffb03d, x, y + 0.038, z, 1.18, 1.18, 1, -pi / 2)
  }
  function lantern(x, y, z, top) {
    const lamp = moving('lamp', x, y, z, ({ put }) => {
      put('peg', iron, 0, (top - y) / 2, 0, 0.019, top - y, 0.019)
      put('light', 0xffdf7a, 0, 0, 0, 0.17, 0.257, 0.17)
      for (const s of sides) {
        put('peg', iron, 0, s * 0.223, 0, 0.191, 0.058, 0.191)
        for (const v of sides) put('peg', iron, s * 0.108, 0, v * 0.108, 0.015, 0.44, 0.015)
      }
      put('peg', brass, 0, 0.286, 0, 0.135, 0.082, 0.135)
      put('halo', 0xff922c, 0, 0, 0.14, 1.62, 1.62, 1)
    })
    // A hanging lamp must never fill the frame when orbiting beside it.
    animations.push((t, dt, eye) => {
      lamp.visible = !eye || eye.y < y - 0.72 || Math.hypot(x - eye.x, z - eye.z) > 0.76
    })
  }
  // Vault and ribs follow the same elliptical section as the camera limit.
  function arch(z, beam) {
    const segments = 24
    for (let i = 0; i < segments; i++) {
      const a = (pi * i) / segments,
        t = (pi * (i + 1)) / segments
      const x = w * Math.cos(a),
        y = 2.58 + 1.66 * Math.sin(a)
      const dx = w * Math.cos(t) - x,
        dy = 2.58 + 1.66 * Math.sin(t) - y
      put(
        beam ? 'box' : 'plaster',
        beam ? dark : 0xf6ce9e,
        x + dx / 2,
        y + dy / 2,
        z,
        Math.hypot(dx, dy) + 0.085,
        beam ? 0.36 : 0.105,
        beam ? 0.23 : d * 2 + 0.06,
        0,
        0,
        Math.atan2(dy, dx),
      )
    }
  }
  box(0x7d5038, 0, -0.12, 0, w * 2, 0.18, d * 2)
  const rows = pub ? 17 : 24
  for (let i = 0; i < rows; i++) {
    const n = pub ? 13 : 3,
      step = (2 * w) / n,
      offset = (i % 2) * 0.5
    for (let j = 0; j < n + offset; j++) {
      const left = Math.max(0, j - offset),
        right = Math.min(n, j + 1 - offset)
      const x = -w + ((left + right) * step) / 2,
        z = -d + ((i + 0.5) * 2 * d) / rows
      put(
        pub ? 'stone' : 'plank',
        pick(pub ? [0xf8ddc0, 0xd5c4ba, 0xe9cfb8] : [0xd29b66, 0xe9ba83, 0xdca473]),
        x,
        -0.04,
        z,
        (right - left) * step - 0.012,
        0.08,
        (2 * d) / rows - 0.012,
      )
    }
  }
  arch(0, false)
  for (let i = -2; i <= 2; i++) {
    const z = (i * (d - 0.14)) / 2
    arch(z, true)
    for (const s of sides) box(dark, s * (w - 0.065), 1.31, z, 0.225, 2.62, 0.24)
  }
  for (const s of sides) {
    put('plaster', 0xffd4a0, s * (w + 0.05), 1.31, 0, 0.1, 2.65, 2 * d)
    put('plaster', 0xffd4a0, 0, 2.2, s * (d + 0.05), w * 2 + 0.2, 4.4, 0.1)
    for (const y of [0.14, 2.53]) {
      box(dark, s * (w - 0.05), y, 0, 0.18, 0.23, 2 * d)
      box(dark, 0, y, s * (d - 0.05), w * 2, 0.23, 0.18)
    }
    for (let i = -1; i <= 1; i++) box(dark, i * w * 0.55, 3.41, s * (d - 0.05), 0.16, 1.68, 0.15)
  }
  function windowAt(x, z, rot, r = 0.81) {
    frame(x, 1.58, z, rot)
    put('glass', 0xfff4cd, 0, 0, 0.025, r, r, 1)
    put('ring', oak, 0, 0, 0.096, r, r, 1.38)
    for (let i = -1; i <= 1; i++) {
      const h = r * (i ? 1.65 : 1.98)
      box(dark, i * r * 0.52, 0, 0.08, 0.047, h, 0.048)
      box(dark, 0, i * r * 0.52, 0.08, h, 0.047, 0.048)
    }
    box(oak, 0, -r, 0.118, 2.17 * r, 0.112, 0.32)
    flowers(-0.42, -r + 0.053, 0.17, 0.67)
    frame()
  }
  for (const s of sides) {
    if (!pub || s > 0) windowAt(s * w, -d * 0.25, (-s * pi) / 2)
    windowAt(s * w, d * 0.72, (-s * pi) / 2)
    windowAt(s * w * 0.56, d, pi, 0.69)
  }
  windowAt(-w * 0.813, -d, 0, pub ? 0.75 : 0.655)
  frame(0, 1.13, d, pi)
  put('door', 0x52754d, 0, 0, 0.03, 1.04, 1.04, 1)
  for (let j = -5; j <= 5; j++)
    box(0x4d3924, j * 0.18, 0, 0.043, 0.018, 2 * Math.sqrt(1.08 - (j * 0.18) ** 2), 0.016)
  put('ring', oak, 0, 0, 0.076, 1.088, 1.088, 1.6)
  put('trim', brass, 0, 0, 0.094, 0.145, 0.145, 0.46)
  put('ball', brass, 0, 0, 0.151, 0.105)
  frame()
  for (const s of sides) {
    lantern(1.48 * s, 2.13, d - 0.22, 2.56)
    lantern(s * w * 0.59, 2.69, 0.035, 3.87)
    lantern(s * w * 0.55, 2.71, -d * 0.5, 3.91)
  }
  // Floor and wall shading along the skirting, without shadow maps.
  for (const s of sides) {
    for (let j = -2; j <= 2; j++) {
      shade(s * w, j * d * 0.39, 1.63, d * 0.99)
      shade(j * w * 0.39, s * d, w * 0.99, 1.63)
    }
    for (const v of sides) {
      const u = s * (w - 0.24),
        z = v * (d - 0.24)
      put('plaster', 0xe8c299, u, 1.29, z, 0.736, 2.579, 0.102, 0, (-s * v * pi) / 4)
      box(dark, u, 0.132, z, 0.771, 0.24, 0.221, 0, (-s * v * pi) / 4)
    }
  }
  const carpet = new T.Mesh(new T.CircleGeometry(pub ? 2.08 : 1.92, 64), matte(rug(pub)))
  carpet.position.set(0, 0.013, pub ? -0.3 : 0.12)
  carpet.rotation.x = -pi / 2
  scene.add(carpet)
  function hearth(x) {
    const z = -d + 0.55,
      parts = room.row(x, z, 2.88, 1.32, true)
    shade(x, z + 0.6, 4.6, 2.2)
    put('plain', 0x2c1813, x, 0.92, z - 0.09, 2.15, 1.84, 0.12)
    for (const s of sides)
      for (let i = 0; i < 5; i++)
        put('stone', pick([0xd4b392, 0xf6d9bb, 0xb19882]), x + s * 1.1, 0.16 + i * 0.336, z, 0.55, 0.323, 1.07)
    for (let i = 0; i <= 12; i++) {
      const a = (i * pi) / 12
      put(
        'stone',
        i % 2 ? 0xeed4b2 : 0xd9bfa6,
        x + 0.968 * Math.cos(a),
        1.04 + 0.72 * Math.sin(a),
        z + 0.347,
        0.415,
        0.248,
        0.592,
        0,
        0,
        a,
      )
    }
    for (let i = 0; i < 7; i++)
      for (let j = -1; j <= 1; j++) {
        const dx = 0.96 - i * 0.061
        put(
          'stone',
          pick([0xe5ceb6, 0xc0ad9c, 0xd3c0ac]),
          x + j * dx,
          1.84 + i * 0.346,
          z - 0.13,
          dx - 0.013,
          0.337,
          0.83,
        )
      }
    box(oak, x, 2.047, z, 3.18, 0.182, 1.26)
    for (let j = -2; j <= 2; j++) put('stone', 0xd6bca3, x + 0.599 * j, 0.086, z + 0.36, 0.585, 0.172, 1.29)
    // Mantel clock with a brass bezel.
    put('post', dark, x, 2.51, z + 0.27, 0.394, 0.174, 0.394, pi / 2)
    rod(cream, x, 2.51, z + 0.357, 0.32, 0.023, 0.32, pi / 2)
    put('trim', brass, x, 2.51, z + 0.38, 0.342, 0.342, 0.412)
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6
      put(
        'plain',
        iron,
        x + 0.26 * Math.sin(a),
        2.51 + 0.26 * Math.cos(a),
        z + 0.374,
        0.018,
        0.052,
        0.014,
        0,
        0,
        -a,
      )
    }
    for (const u of [-0.123, 0.174]) stick(iron, [x, 2.51, z + 0.39], [x + u, 2.608, z + 0.39], 0.016, 'peg')
    ball(brass, x, 2.51, z + 0.406, 0.036)
    flowers(x + 1.12, 2.142, z + 0.15, 0.89)
    for (const dx of [-1.17, -0.87, 0.65]) candle(x + dx, 2.14, z + 0.26)
    for (let i = 0; i < 5; i++)
      stick(
        i % 2 ? 0x734329 : 0x49271a,
        [x - 0.75, 0.22 + i * 0.056, z + 0.22],
        [x + 0.75, 0.32 + i * 0.036, z + 0.52 - i * 0.083],
        0.104,
      )
    for (const v of sides) {
      rod(iron, x + 0.637 * v, 0.383, z + 0.677, 0.039, 0.41, 0.039)
      ball(iron, x + 0.637 * v, 0.608, z + 0.677, 0.065)
    }
    put('plain', iron, x, 0.414, z + 0.681, 1.29, 0.061, 0.048)
    const fire = light(x, 0.84, z + 1.18, 5, 5.1, 0xff812a)
    const flame = new T.SphereGeometry(1, 8, 9)
    const pos = flame.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i),
        r = (1 - y) * 0.485 + 0.09
      pos.setXYZ(i, pos.getX(i) * r + 0.34 * y * y * y, y + 1, pos.getZ(i) * r)
    }
    const glow = []
    for (let i = 0; i < pos.count; i++)
      glow.push(...new T.Color(0xfffc92).lerp(new T.Color(0xff4b0d), pos.getY(i) * 0.45).toArray())
    flame.setAttribute('color', new T.Float32BufferAttribute(glow, 3))
    const tongues = new T.InstancedMesh(flame, new T.MeshBasicMaterial({ vertexColors: true }), 18)
    tongues.frustumCulled = false
    for (let i = 0; i < 18; i++) tongues.setColorAt(i, new T.Color(i % 2 ? 0xffffed : 0xff8e43))
    scene.add(tongues)
    halo(x, 0.82, z + 0.63, 3.7)
    put('halo', 0xff8726, x, 0.028, z + 1, 4, 3.1, 1, -pi / 2)
    const dummy = new T.Object3D()
    let boost = 0
    animations.push((t, dt) => {
      boost = Math.max(0, boost - dt)
      const power = 1 + 0.1 * Math.sin(t * 7) + 0.06 * Math.sin(t * 11) + 0.16 * boost
      fire.intensity = 4.8 * power
      for (let i = 0; i < 18; i++) {
        const n = i >> 1,
          a = t * 4.2 + n * 1.8
        dummy.position.set(x + (n - 4) * 0.15, 0.42, z + 0.275 + (i % 2) * 0.145)
        dummy.rotation.z = 0.244 * Math.sin(a)
        dummy.scale.set(
          i % 2 ? 0.185 : 0.27,
          (0.344 + 0.096 * Math.sin(a) + 0.059 * Math.cos(n * 1.52) + 0.069 * (1 - Math.abs(n - 4) / 2)) *
            power *
            (i % 2 ? 0.66 : 1),
          0.18,
        )
        dummy.updateMatrix()
        tongues.setMatrixAt(i, dummy.matrix)
      }
      tongues.instanceMatrix.needsUpdate = true
    })
    target(
      'fire',
      x,
      z + 0.77,
      parts,
      'Подбросить дров',
      () => {
        boost = 2.6
        return 'Огонь разгорается'
      },
      1.36,
      2.1,
    )
  }
  hearth(pub ? 3.46 : 0.46)

  function seat(x, z, a, kind = 'stool') {
    const arm = kind === 'arm',
      bench = kind === 'bench'
    const width = arm ? 1.17 : bench ? 1.58 : 0.58,
      depth = arm ? 1.02 : 0.58
    const parts = room.row(x, z, bench ? depth : width, bench ? width : depth)
    frame(x, 0, z, a)
    shade(0, 0, width * 1.72, depth * 1.66, 0.018)
    for (const s of sides)
      for (const v of sides) {
        shade(s * width * 0.38, v * depth * 0.38, 0.41, 0.41, 0.019)
        stick(
          dark,
          [s * width * 0.38, 0.015, v * depth * 0.38],
          [s * width * 0.31, 0.42, v * depth * 0.31],
          0.064,
        )
      }
    if (kind === 'stool') put('post', oak, 0, 0.445, 0, 0.31, 0.12, 0.31)
    else {
      box(oak, 0, 0.38, 0, width, 0.13, depth)
      put('smooth', green, 0, 0.459, 0, width * 0.97, 0.109, depth * 0.96)
      if (arm) {
        put('smooth', green, 0, 0.99, -0.453, 1.21, 1.39, 0.31, -0.13)
        put('smooth', 0x81904b, 0, 1.13, -0.32, 1.1, 1.02, 0.205, -0.13)
        put('smooth', 0xe8a451, 0.21, 0.78, -0.127, 0.53, 0.53, 0.21, -0.19, 0, -0.18)
        put('smooth', 0xad4f30, -0.26, 1.419, -0.277, 0.46, 0.54, 0.08, -0.13)
        put('smooth', 0xad4f30, -0.26, 1.669, -0.515, 0.46, 0.09, 0.49)
        for (const y of [1.19, 1.24, 1.52])
          put('plain', brass, -0.26, y, -0.235 - (y - 1.42) * 0.13, 0.46, 0.018, 0.012)
        for (const s of sides) {
          put('smooth', green, 0.52 * s, 0.56, 0, 0.24, 0.63, 1.03)
          put('post', 0x81904b, 0.52 * s, 0.816, 0, 0.146, 1.039, 0.146, pi / 2)
          ball(brass, 0.52 * s, 0.816, 0.526, 0.052, 0.052, 0.023)
        }
      } else if (!bench) {
        for (const s of sides) box(dark, s * 0.235, 0.783, -0.256, 0.07, 0.85, 0.07)
        for (let j = 0; j < 2; j++) box(oak, 0, 0.924 + 0.197 * j, -0.256, 0.608, 0.138, 0.093)
      }
    }
    frame()
    room.targets.push({
      id: 'seat-' + room.targets.length,
      x,
      z,
      parts,
      actions: [arm ? 'Сесть в кресло' : 'Сесть'],
      marker: arm ? 1.8 : 1.04,
      range: arm ? 1.69 : 1.27,
      bench: true,
      a,
    })
  }
  function mug(x, y, z, color = cream, place = b) {
    place.put('bowl', color, x, y + 0.107, z, 0.104, 0.213, 0.104)
    place.put('peg', 0x763715, x, y + 0.209, z, 0.091, 0.012, 0.091)
    place.put('trim', brass, x, y + 0.212, z, 0.105, 0.105, 0.105, pi / 2)
    place.put('trim', color, x + 0.1, y + 0.11, z, 0.067, 0.067, 0.36)
    place.put('tiny', green, x, y + 0.11, z + 0.086, 0.027, 0.063, 0.01, 0, 0, -0.47)
  }
  // Only moving props need their own batches.
  function moving(name, x, y, z, draw) {
    const group = new T.Group()
    group.name = name
    group.position.set(x, y, z)
    scene.add(group)
    const kit = builder(group)
    draw(kit)
    kit.finish(shared, forms)
    return group
  }
  function liftCup(id, x, y, z, parts) {
    const cup = moving(id, x, y, z, (k) => mug(0, 0, 0, cream, k))
    let progress = 1
    animations.push((t, dt) => {
      progress = Math.min(1, progress + dt * 0.88)
      const lift = Math.sin(progress * pi)
      cup.position.y = y + 0.37 * lift
      cup.rotation.z = -0.42 * lift
    })
    target(
      id,
      x,
      z,
      parts,
      pub ? 'Поднять кружку' : 'Выпить чаю',
      () => {
        progress = 0
        return pub ? 'В кружке пенится эль' : 'Чай пахнет мятой и мёдом'
      },
      y + 0.42,
      1.54,
    )
  }
  function pie(x, y, z) {
    rod(cream, x, y + 0.025, z, 0.287, 0.047, 0.287)
    rod(0xe79a49, x, y + 0.094, z, 0.23, 0.118, 0.23)
    rod(0x9b3b20, x, y + 0.151, z, 0.194, 0.013, 0.194)
    for (let j = -2; j <= 2; j++) {
      const len = 2 * Math.sqrt(0.049 - j * j * 0.0064)
      put('plain', 0xffbd66, x + j * 0.08, y + 0.16, z, 0.032, 0.018, len)
      put('plain', 0xf3a553, x, y + 0.172, z + j * 0.08, len, 0.018, 0.032)
    }
  }
  function bread(x, y, z) {
    ball(0xd8833c, x, y + 0.086, z, 0.299, 0.157, 0.171)
    for (let j = -1; j <= 1; j++) ball(0xffc674, x + j * 0.109, y + 0.183, z, 0.031, 0.061, 0.137, 0, 0.27)
  }
  function table(x, z, id) {
    const parts = room.row(x, z, 1.88, 1.88)
    const top = pub ? 0.94 : 0.72
    frame(x, 0, z)
    shade(0, 0, 3.3, 3.3, 0.017)
    for (const s of sides)
      for (const v of sides) {
        shade(0.47 * s, 0.47 * v, 0.67, 0.67, 0.018)
        put('log', dark, 0.47 * s, top * 0.49, 0.47 * v, 0.081, top * 0.95, 0.081)
        rod(oak, 0.47 * s, 0.1, 0.47 * v, 0.109, 0.115, 0.109)
      }
    put('post', dark, 0, top - 0.134, 0, 0.86, 0.12, 0.86)
    put('post', oak, 0, top - 0.069, 0, 0.95, 0.138, 0.95)
    put('trim', brass, 0, top - 0.044, 0, 0.945, 0.945, 0.6, pi / 2)
    if (pub) {
      put('plain', green, 0, top + 0.011, 0, 0.584, 0.022, 1.9)
      for (const s of sides) {
        put('plain', brass, 0.237 * s, top + 0.023, 0, 0.013, 0.004, 1.841)
        put('plain', green, 0, top - 0.196, 0.962 * s, 0.584, 0.426, 0.026)
        for (const y of [0.29, 0.347]) put('plain', brass, 0, top - y, 0.962 * s, 0.59, 0.021, 0.032)
      }
      flowers(0, top + 0.02, -0.28, 0.86)
      candle(0.03, top + 0.023, 0.29)
      pie(0.546, top, -0.012)
      bread(-0.483, top, -0.31)
      marker(id + '-food', x + 0.346, top, z + 0.559)
      marker(id + '-cup', x + 0.45, top, z - 0.497)
      target(id, x, z, parts, 'Осмотреть стол', 'На столе свежий хлеб и ягодный пирог', 1.45, 1.99)
    } else {
      const y = top + 0.224
      put('ball', cream, 0, y, -0.24, 0.281, 0.245, 0.281)
      rod(brass, 0, y + 0.199, -0.24, 0.16, 0.03, 0.16)
      ball(cream, 0, y + 0.231, -0.24, 0.148, 0.055, 0.148)
      ball(brass, 0, y + 0.31, -0.24, 0.054)
      put('trim', cream, -0.254, y, -0.24, 0.147, 0.147, 0.68)
      stick(cream, [0.162, y - 0.049, -0.24], [0.411, y + 0.149, -0.24], 0.083, 'log')
      for (let i = 0; i < 5; i++)
        ball(
          green,
          (i - 2) * 0.048,
          y + 0.041 * Math.sin(i * 3.9),
          0.035,
          0.029,
          0.063,
          0.012,
          0,
          0,
          i % 2 ? 0.54 : -0.54,
        )
      pie(0.539, top, 0.191)
      rod(cream, 0, top + 0.019, 0.487, 0.22, 0.038, 0.22)
      for (let i = 0; i < 3; i++) {
        const u = 0.104 * Math.sin(i * 2.09),
          v = 0.487 + 0.104 * Math.cos(i * 2.09)
        rod(0xe89349, u, top + 0.068, v, 0.094, 0.051, 0.094)
        for (let j = 0; j < 4; j++)
          ball(iron, u + 0.047 * Math.sin(j * 1.57), top + 0.09, v + 0.047 * Math.cos(j * 1.57), 0.014)
      }
      mug(-0.56, top, -0.339)
      marker('tea-plate', x + 0.51, top, z - 0.44)
      marker('tea-cup', x - 0.152, top, z + 0.164)
      target(
        id,
        x,
        z,
        parts,
        'Осмотреть чайный столик',
        'Чайник ещё горячий. Рядом овсяное печенье и пирог.',
        1.28,
        1.95,
      )
    }
    frame()
    liftCup(id + '-mug', x - 0.48, top, z + 0.286, parts)
  }
  function study() {
    const bindings = [0x944836, 0x56372c, 0x4e624b, 0x774230, 0x40525d, 0xb47c43]
    function books(x, z, a, id) {
      const parts = room.row(x, z, a ? 0.51 : 2.08, a ? 2.08 : 0.51, true)
      frame(x, 0, z, a)
      box(iron, 0, 1.3, -0.17, 2, 2.59, 0.131)
      for (const s of sides) box(dark, s * 0.971, 1.251, 0, 0.102, 2.5, 0.481)
      for (let i = 0; i < 6; i++) {
        const y = 0.11 + i * 0.477
        box(oak, 0, y, 0, 2.069, 0.079, 0.52)
        if (i === 5) break
        for (let u = -0.91; u < 0.79;) {
          const width = 0.083 + 0.091 * rand(),
            h = 0.254 + rand() * 0.138,
            dz = 0.18 + rand() * 0.043
          put('plain', pick(bindings), u + width / 2, y + 0.039 + h / 2, dz - 0.137, width, h, 0.274)
          for (const v of [0.196, 0.771])
            put('plain', brass, u + width / 2, y + 0.039 + h * v, dz, width * 0.82, 0.014, 0.009)
          u += width + 0.013
        }
      }
      flowers(-0.61, 2.54, 0, 0.8)
      frame()
      target(
        id,
        x,
        z,
        parts,
        'Рассмотреть книги',
        'Дневники, старые предания и словари эльфийских языков.',
        1.91,
      )
    }
    books(-2.082, -d + 0.313, 0, 'books')
    books(w - 0.32, 1.08, -pi / 2, 'albums')
    const desk = room.row(3.21, -d + 0.664, 2.409, 1.072)
    frame(3.21, 0, -d + 0.664)
    shade(0, 0.15, 3.8, 1.88)
    box(oak, 0, 0.862, 0, 2.46, 0.148, 1.026)
    for (const s of sides) box(dark, -1.067, 0.42, s * 0.353, 0.117, 0.84, 0.117)
    box(dark, 0.841, 0.425, 0, 0.6, 0.81, 0.861)
    for (let i = 0; i < 3; i++) {
      box(oak, 0.841, 0.184 + 0.227 * i, 0.431, 0.543, 0.206, 0.055)
      ball(brass, 0.841, 0.184 + 0.227 * i, 0.477, 0.042)
    }
    for (let i = 0; i < 5; i++)
      put('plain', cream, -0.265, 0.95 + i * 0.015, 0.109, 0.58, 0.014, 0.548, 0, 0.16 * Math.sin(i))
    for (let i = 0; i < 10; i++)
      put(
        'plain',
        iron,
        -0.29 + rand() * 0.041,
        1.019,
        -0.072 + 0.035 * i,
        0.299 + 0.14 * rand(),
        0.005,
        0.009,
        0,
        -0.12,
      )
    for (let i = 0; i < 3; i++)
      put('plain', bindings[i], 0.866, 0.995 + i * 0.113, -0.09, 0.49, 0.108, 0.381, 0, 0.13 * i)
    ball(0x31343c, 0.282, 1.025, 0.082, 0.107, 0.099, 0.107)
    rod(brass, 0.282, 1.119, 0.082, 0.067, 0.049, 0.067)
    stick(iron, [0.28, 1.1, 0.08], [0.595, 1.72, 0.08], 0.013, 'peg')
    ball(cream, 0.483, 1.532, 0.083, 0.073, 0.27, 0.024, 0, 0, -0.488)
    candle(-0.914, 0.941, -0.105)
    const map = new T.Mesh(new T.PlaneGeometry(1.957, 1.326), matte(chart()))
    map.position.set(3.21, 1.98, -d + 0.174)
    scene.add(map)
    for (const s of sides) box(oak, 0, 1.98 + s * 0.68, -0.478, 2.168, 0.081, 0.093)
    frame()
    target(
      'desk',
      2.84,
      -d + 1,
      desk,
      'Прочитать рукопись',
      'На полях страницы нарисована тропа от круглой двери до гор.',
      1.35,
    )
    target(
      'map',
      3.65,
      -d + 0.38,
      desk,
      'Изучить карту',
      'Красный пунктир ведёт из Шира через горы к Одинокой горе.',
      2.36,
      2.27,
    )
    const x = -w + 0.58,
      z = -1.071
    const chest = room.row(x, z, 0.867, 1.557)
    frame(x, 0, z, pi / 2)
    shade(0, 0, 2.702, 1.68)
    box(dark, 0, 0.239, 0, 1.47, 0.456, 0.768)
    put('plain', iron, 0, 0.463, 0, 1.352, 0.027, 0.649)
    for (const s of sides) {
      put('plain', brass, s * 0.502, 0.239, 0, 0.092, 0.464, 0.782)
      put('log', cream, s * 0.218, 0.506, 0, 0.061, 0.48, 0.061, 0, 0, pi / 2)
    }
    frame()
    const lid = moving('lid', x - 0.393, 0.486, z, ({ put }) => {
      put('box', oak, 0.393, 0.073, 0, 0.786, 0.156, 1.48)
      for (const s of sides) put('plain', brass, 0.393, 0.073, s * 0.502, 0.796, 0.169, 0.092)
      put('plain', brass, 0.792, -0.016, 0, 0.04, 0.203, 0.151)
      put('tiny', iron, 0.82, -0.047, 0, 0.016, 0.034, 0.023)
    })
    let open = false
    animations.push((t, dt) => (lid.rotation.z = T.MathUtils.damp(lid.rotation.z, open ? 1.32 : 0, 7, dt)))
    const latch = target(
      'chest',
      x,
      z,
      chest,
      'Открыть сундук',
      () => {
        open = !open
        latch.actions[0] = open ? 'Закрыть сундук' : 'Открыть сундук'
        return open ? 'Под крышкой лежат свёрнутые письма' : 'Сундук закрыт'
      },
      1.21,
    )
    seat(-1.48, -1.714, 0.594, 'arm')
    table(0.983, -0.23, 'tea')
    for (const s of sides) {
      const u = s * 3.019,
        v = d - 0.468
      room.row(u, v, 1.86, 0.8)
      box(dark, u, 0.364, v, 1.751, 0.708, 0.672)
      box(oak, u, 0.747, v, 1.853, 0.112, 0.798)
      for (const j of sides) ball(brass, u + 0.142 * j, 0.426, v - 0.346, 0.044)
      flowers(u - 0.389, 0.803, v, 1.071)
      candle(u + 0.421, 0.803, v)
    }
  }

  function barrel(x, y, z, laid) {
    put('cask', oak, x, y, z, 0.435, 0.911, 0.435, laid ? pi / 2 : 0)
    for (const v of [-0.354, 0, 0.354]) {
      const r = v ? 0.407 : 0.44
      put('band', iron, x, y + (laid ? 0 : v), z + (laid ? v : 0), r, 0.068, r, laid ? pi / 2 : 0)
    }
    if (laid) {
      put('trim', brass, x, y, z + 0.461, 0.351, 0.351, 0.35)
      rod(brass, x, y - 0.18, z + 0.53, 0.047, 0.199, 0.047, pi / 2)
      rod(brass, x, y - 0.18, z + 0.599, 0.04, 0.233, 0.04)
      box(oak, x, y - 0.061, z + 0.599, 0.186, 0.039, 0.042)
    }
  }
  function bar() {
    frame(-w + 0.576, 0, -1, pi / 2)
    box(dark, 0, 0.438, 0, 4, 0.876, 0.825)
    box(oak, 0, 0.901, 0, 4.111, 0.102, 0.976)
    for (const j of [-1, 0, 1]) barrel(j, 1.367, 0, true)
    box(oak, 0, 2.008, -0.18, 3.98, 0.131, 0.48)
    for (let j = -4; j <= 4; j++) mug(j * 0.413, 2.074, -0.17, j % 2 ? cream : green)
    for (const s of sides) {
      flowers(s * 1.717, 0.96, 0)
      for (let i = 0; i < 10; i++) {
        ball(
          i % 2 ? 0x7d9137 : 0x516e38,
          s * (1.79 + 0.096 * Math.sin(2 * i)),
          2.86 - i * 0.103,
          -0.021,
          0.096,
          0.164,
          0.061,
          0,
          0,
          i % 2 ? 0.79 : -0.79,
        )
      }
    }
    frame()
    const rack = room.row(-w + 0.576, -1, 0.995, 4.036, true)
    target('taps', -w + 1.106, -1, rack, 'Проверить краны', 'Все три крана плотно закрыты.')
    const x = -4.485
    frame(x, 0, -1, pi / 2)
    shade(0, 0.21, 6, 2.74)
    box(dark, 0, 0.52, 0, 4.357, 1.04, 0.721)
    for (let j = -8; j <= 8; j++) box(oak, j * 0.25, 0.55, 0.368, 0.236, 0.974, 0.066)
    box(dark, 0, 0.152, 0.39, 4.416, 0.111, 0.132)
    box(oak, 0, 1.054, 0, 4.583, 0.163, 0.98)
    put('plain', green, 0, 1.143, 0, 4.418, 0.018, 0.381)
    flowers(1.94, 1.154, 0, 0.998)
    bread(-1.788, 1.164, 0.063)
    for (const s of sides) candle(1.29 * s, 1.152, 0)
    rod(cream, -0.585, 1.172, 0, 0.241, 0.046, 0.241)
    put('plain', 0xffc248, -0.58, 1.279, 0, 0.306, 0.179, 0.231)
    for (let i = 0; i < 3; i++)
      ball(0xcd8122, -0.68 + i * 0.105, 1.251 + 0.044 * (i % 2), 0.114, 0.029, 0.029, 0.009)
    frame()
    const parts = room.row(x, -1, 1.01, 4.58)
    liftCup('bar-mug', x + 0.181, 1.156, -0.941, parts)
    marker('bar-cup', x, 1.155, -1.89)
    marker('bar-food', x, 1.155, -0.308)
    for (const z of [-2.594, -1, 0.606]) seat(-3.48, z, -pi / 2)
    for (const [u, v] of [
      [-5.834, 1.668],
      [5.836, -4.717],
    ]) {
      barrel(u, 0.46, v, false)
      shade(u, v, 1.55)
      target(
        'barrel-' + u,
        u,
        v,
        room.row(u, v, 0.899, 0.899),
        'Проверить бочку',
        'Бочка полна. От дубовых досок пахнет хмелем.',
        1.231,
      )
    }
  }
  function stage() {
    const x = -1.52,
      z = -d + 1.03
    frame(x, 0, z)
    box(dark, 0, 0.154, 0, 4.304, 0.308, 1.898)
    for (let i = -8; i <= 8; i++) box(oak, i * 0.254, 0.333, 0, 0.248, 0.082, 1.966)
    for (let i = -8; i <= 8; i++)
      put('post', i % 2 ? 0x495839 : green, i * 0.241, 1.689, -0.741, 0.177, 2.636, 0.163)
    box(oak, 0, 3.003, -0.741, 4.468, 0.131, 0.278)
    for (const s of sides) {
      for (let i = 0; i < 12; i++) {
        const a = (i * pi) / 22
        ball(
          i % 2 ? 0x466333 : 0x82933f,
          s * (1.448 + 0.546 * Math.sin(a)),
          2.971 - 0.791 * (1 - Math.cos(a)),
          -0.503,
          0.127,
          0.211,
          0.075,
          0,
          0,
          s * (i % 2 ? 0.721 : -0.721),
        )
      }
    }
    for (const s of sides) {
      candle(s * 1.883, 0.38, 0.641)
      flowers(s * 1.844, 0.38, -0.228, 0.972)
    }
    put('cask', 0xbd6242, -0.995, 0.766, 0, 0.382, 0.784, 0.382)
    for (const s of sides) rod(cream, -0.995, 0.766 + s * 0.356, 0, 0.349, 0.075, 0.349)
    for (let i = 0; i < 10; i++) {
      const a = pi * 0.2 * i,
        point = (r, y) => [-0.995 + 0.349 * Math.sin(r), y, 0.349 * Math.cos(r)]
      stick(brass, point(a, 0.417), point(a + (i % 2 ? 0.58 : -0.58), 1.121), 0.019, 'peg')
    }
    for (const s of sides) stick(oak, [-1.28, 1.19, 0.281 * s], [-0.66, 1.226, -0.265 * s], 0.024, 'peg')
    for (const [u, k, c] of [
      [0.171, 0.786, 0xb56135],
      [1.135, 1, 0xe29b49],
    ]) {
      const y = 0.388
      for (const s of sides) stick(iron, [u + s * 0.224, y, 0.22], [u, y + 0.71, -0.25], 0.044, 'peg')
      for (const [v, r] of [
        [0.32, 0.361],
        [0.69, 0.258],
      ])
        put('ball', c, u, y + v * k, 0, r * k, r * 0.93 * k, 0.134)
      rod(iron, u, y + 0.54 * k, 0.134, 0.108 * k, 0.019, 0.108 * k, pi / 2)
      box(dark, u, y + 1.18 * k, 0, 0.124, 0.976 * k, 0.135)
      box(oak, u, y + 1.637 * k, 0, 0.172, 0.31 * k, 0.158)
      for (const s of sides) {
        for (let j = 0; j < 3; j++) ball(brass, u + 0.109 * s, y + (1.554 + 0.087 * j) * k, 0, 0.034)
        stick(cream, [u + s * 0.034, y + 0.198 * k, 0.138], [u + s * 0.034, y + 1.654 * k, 0.087], 0.006, 'peg')
      }
      box(iron, u, y + 0.211 * k, 0.14, 0.212, 0.049, 0.039)
    }
    frame()
    room.row(x, z, 4.465, 2.109)
    room.row(x, z - 0.765, 4.18, 0.377, true)
  }
  function festival() {
    const flags = moving('garlands', 0, 0, 0, ({ put }) => {
      for (const z of [-2.782, 2.782])
        for (let i = -10; i <= 10; i++) {
          const y = 3.381 - 0.396 * Math.cos(0.58 * i)
          put('plain', brass, i * 0.456, y, z, 0.519, 0.03, 0.035, 0, 0, 0.481 * Math.sin(0.58 * i))
          put('bowl', [green, 0xf5c15d, 0xc85736][(i + 12) % 3], i * 0.456, y - 0.176, z, 0.181, 0.35, 0.024)
        }
    })
    const extra = moving('lanterns', 0, 0, 0, ({ put }) => {
      for (const s of sides)
        for (const v of sides) {
          const x = 2.58 * s,
            z = 2.782 * v
          marker('lantern-' + s + '-' + v, x, 3.236, z)
          put('peg', iron, x, 3.58, z, 0.026, 0.733, 0.026)
          put('light', 0xffc95b, x, 3.106, z, 0.194, 0.256, 0.194)
          put('halo', 0xff923b, x, 3.106, z, 1.528, 1.528, 1)
        }
    })
    const wreath = moving('decorations', 3.46, 2.882, -d + 1.025, ({ put }) => {
      for (let i = 0; i < 32; i++) {
        const a = (i * pi) / 16
        put(
          'tiny',
          i % 3 ? green : cream,
          0.521 * Math.sin(a),
          0.521 * Math.cos(a),
          0,
          0.136,
          0.096,
          0.103,
          0,
          0,
          -a,
        )
      }
    })
    flags.visible = extra.visible = wreath.visible = false
  }
  if (pub) {
    bar()
    stage()
    festival()
    for (const [x, z, id] of [
      [3.977, -1.24, 'oak'],
      [3.977, 2.529, 'ash'],
      [-3.924, 3.437, 'elm'],
    ]) {
      table(x, z, id)
      const s = Math.sign(x)
      seat(x + s * 1.304, z, (-s * pi) / 2, 'bench')
      seat(x - s * 1.29, z, (s * pi) / 2, 'chair')
      seat(x, z + 1.319, pi)
    }
  } else study()
  for (const s of sides) {
    const x = s * (w - 0.61),
      z = d - 0.626
    flowers(x, 0, z, 1.89)
    shade(x, z, 1.49)
    room.row(x, z, 0.803, 0.803)
  }
  b.finish(shared, forms)
  let time = 0
  return (dt, eye) => {
    time += dt
    for (const animate of animations) animate(time, dt, eye)
  }
}
