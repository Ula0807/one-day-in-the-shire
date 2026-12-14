import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Bake fixed parts of a limb into one draw call, retaining its pivot.
function batchParts(parent, material) {
  const parts = parent.children.filter((child) => child.isMesh)
  const geometry = mergeGeometries(
    parts.map((part) => {
      part.updateMatrix()
      const geo = part.geometry.clone().applyMatrix4(part.matrix)
      const colors = new Float32Array(geo.attributes.position.count * 3)
      for (let i = 0; i < colors.length; i += 3)
        part.material.color.toArray(colors, i)
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
      return geo
    }),
  )
  parent.remove(...parts)
  parent.add(new T.Mesh(geometry, material))
}

// Local +Z is forward, origin at the soles. Keep the rig inside this adapter.
export function createHero() {
  const root = new T.Group(),
    body = new T.Group()
  root.add(body)
  const skin = 0xf0af79,
    hair = 0x663219,
    cream = 0xffe6bc,
    leather = 0x733c24,
    green = 0x236144
  const materials = new Map(),
    sphere = new T.SphereGeometry(1, 16, 12)
  function mesh(parent, geo, col, x, y, z) {
    if (!materials.has(col))
      materials.set(
        col,
        new T.MeshStandardMaterial({
          color: col,
          roughness: 0.88,
          side: T.DoubleSide,
        }),
      )
    const m = new T.Mesh(geo, materials.get(col))
    parent.add(m)
    m.position.set(x, y, z)
    return m
  }
  function oval(p, c, x, y, z, w, h = w, d = w) {
    const m = mesh(p, sphere, c, x, y, z)
    m.scale.set(w, h, d)
    return m
  }
  function strand(p, c, r, pts) {
    mesh(
      p,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v))),
        16,
        r,
        6,
        false,
      ),
      c,
      0,
      0,
      0,
    )
  }
  const legs = [],
    arms = []
  for (const s of [-1, 1]) {
    const leg = new T.Group(),
      arm = new T.Group()
    body.add(leg, arm)
    legs.push(leg)
    arms.push(arm)
    leg.position.set(s * 0.102, 0.48, 0)
    arm.position.set(s * 0.216, 0.855, 0)
    oval(leg, skin, 0, -0.309, 0, 0.065, 0.165, 0.074)
    oval(leg, skin, 0, -0.42, 0.044, 0.089, 0.059, 0.139)
    for (let j = 0; j < 4; j++)
      oval(leg, skin, (j - 1.5) * 0.037, -0.431, 0.153, 0.023, 0.032, 0.039)
    oval(leg, 0x71412a, 0, -0.116, 0, 0.113, 0.211, 0.119)
    oval(leg, 0x94613a, 0, -0.24, 0, 0.118, 0.053, 0.115)
    oval(arm, cream, s * 0.046, -0.139, 0, 0.082, 0.19, 0.09).rotation.z =
      s * 0.16
    oval(arm, skin, s * 0.062, -0.331, 0.01, 0.063, 0.083, 0.061)
  }
  oval(body, cream, 0, 0.699, 0, 0.242, 0.307, 0.176)
  oval(body, leather, 0, 0.663, 0, 0.25, 0.246, 0.186)
  oval(body, cream, 0, 0.846, 0.141, 0.096, 0.124, 0.047)
  for (let i = 0; i < 3; i++)
    oval(body, 0xeeb453, 0, 0.58 + i * 0.083, 0.185, 0.021)
  oval(body, green, 0, 0.906, -0.06, 0.308, 0.112, 0.205)
  const cape = mesh(
    body,
    new T.CylinderGeometry(
      0.194,
      0.403,
      0.62,
      32,
      8,
      true,
      Math.PI * 0.49,
      Math.PI * 1.02,
    ),
    green,
    0,
    0.653,
    -0.018,
  )
  const pos = cape.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    pos.setZ(
      i,
      pos.getZ(i) * 0.78 + 0.019 * Math.cos(32 * x) - 0.12 * (0.32 - y),
    )
    pos.setY(i, y + 0.024 * Math.cos(x * 21))
  }
  cape.geometry.computeVertexNormals()
  strand(body, 0x8c4c26, 0.026, [
    [-0.18, 0.92, 0.07],
    [-0.12, 0.91, 0.17],
    [0.17, 0.69, 0.19],
    [0.31, 0.53, 0.04],
    [0.29, 0.49, -0.13],
  ])
  oval(body, leather, 0.308, 0.475, -0.155, 0.145, 0.145, 0.088)
  oval(body, 0xb9692c, 0.312, 0.526, -0.2, 0.142, 0.085, 0.064)
  oval(body, 0xffbd3d, 0.312, 0.495, -0.26, 0.023)
  const head = new T.Group()
  body.add(head)
  head.position.y = 1.2
  oval(head, skin, 0, 0, 0.012, 0.287, 0.293, 0.255)
  oval(head, skin, 0, -0.048, 0.263, 0.041, 0.039, 0.037)
  for (const s of [-1, 1]) {
    oval(head, skin, 0.288 * s, -0.02, 0, 0.09, 0.062, 0.047).rotation.z =
      0.62 * s
    oval(head, 0x354e60, s * 0.109, 0, 0.245, 0.031, 0.044, 0.021)
    oval(head, 0xffffff, s * 0.102, 0.014, 0.265, 0.009)
    oval(head, hair, s * 0.113, 0.071, 0.238, 0.052, 0.014, 0.014)
  }
  strand(head, 0x943b29, 0.007, [
    [-0.054, -0.11, 0.24],
    [0, -0.129, 0.237],
    [0.054, -0.11, 0.24],
  ])
  oval(head, hair, 0, 0.126, -0.051, 0.332, 0.286, 0.303)
  for (let i = 0; i < 15; i++) {
    const a = (i / 14 - 0.5) * 3.54,
      x = 0.286 * Math.sin(a),
      z = -0.267 * Math.cos(a) - 0.039
    const bottom = -0.34 + 0.055 * Math.cos(5 * a)
    strand(head, [hair, 0x804121, 0x572915, 0x74361b][i % 4], 0.067, [
      [x * 0.48, 0.32, z * 0.55],
      [x, 0.15, z],
      [x + 0.033, 0.009, z * 1.1],
      [x - 0.026, -0.156, z],
      [x + 0.024, bottom, z * 1.08],
      [x + 0.059, bottom + 0.042, z],
    ])
  }
  for (let i = -3; i <= 3; i++)
    oval(
      head,
      hair,
      i * 0.073,
      0.215 - 0.015 * Math.abs(i),
      0.18 - 0.012 * i * i,
      0.099,
      0.149,
      0.092,
    ).rotation.z = -0.49
  strand(
    body,
    0xd7b55c,
    0.009,
    Array.from({ length: 25 }, (_, i) => {
      const a = Math.PI * (0.5 + i / 24)
      const x = 0.39 * Math.sin(a)
      return [
        x,
        0.38 + 0.024 * Math.cos(x * 21),
        0.32 * Math.cos(a) - 0.112 + 0.018 * Math.cos(32 * x),
      ]
    }),
  )
  oval(body, 0x30704a, 0, 0.852, -0.222, 0.235, 0.174, 0.107)
  body.remove(cape)
  const outfit = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    side: T.DoubleSide,
  })
  for (const joint of [head, body, ...legs, ...arms]) batchParts(joint, outfit)
  body.add(cape)
  const shadow = mesh(
    root,
    new T.CircleGeometry(0.33, 24),
    0x241709,
    0,
    0.022,
    0,
  )
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const c = canvas.getContext('2d'),
    g = c.createRadialGradient(32, 32, 1, 32, 32, 32)
  g.addColorStop(0, '#fff')
  g.addColorStop(1, '#fff0')
  c.fillStyle = g
  c.fillRect(0, 0, 64, 64)
  shadow.material.map = new T.CanvasTexture(canvas)
  shadow.scale.setScalar(1.65)
  shadow.rotation.x = -Math.PI / 2
  shadow.material.transparent = true
  shadow.material.opacity = 0.64
  let phase = 0,
    reachTime = 0
  function animate(dt, speed, seated) {
    phase += dt * speed * 3.65
    const stride = Math.sin(phase) * Math.min(0.76, speed * 0.206)
    legs[0].rotation.x = arms[1].rotation.x = stride
    legs[1].rotation.x = arms[0].rotation.x = -stride
    reachTime = Math.max(0, reachTime - dt)
    const bend = Math.sin((Math.PI * reachTime) / 0.44)
    body.rotation.x = bend * 0.42
    arms[1].rotation.x -= bend * 0.92
    body.position.y = Math.abs(stride) * 0.074 - 0.04 * bend
    shadow.visible = !seated
    cape.visible = !seated
    if (seated) {
      legs[0].rotation.x = legs[1].rotation.x = -1.24
      body.position.y = 0.118
      arms[0].rotation.x = arms[1].rotation.x = -0.5
    }
    cape.rotation.x = Math.abs(stride) * 0.29
  }
  return {
    root,
    animate,
    reach() {
      reachTime = 0.44
    },
  }
}
