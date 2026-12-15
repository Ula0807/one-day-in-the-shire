import { portraits, portraitMaterial } from './portrait.js'
import * as T from 'three'
import { sculpt, bindFigure } from './models.js'
import { height } from './terrain.js'
import { distance } from './play.js'

import { hobbit, attachEyes, blink, stepLeg, hobbitSurface } from './hobbits.js'
const brass = 0xf5bd54,
  cream = 0xffebc8,
  umber = 0x49271e,
  ink = 0x241815
const sides = [-1, 1]
const small = new T.SphereGeometry(1, 7, 5)
function animal(root, id, kind) {
  const hen = kind === 'hen',
    pony = kind === 'pony',
    legs = []
  const b = sculpt(root, 0, 0, 0, small),
    h = sculpt(
      root,
      0,
      hen ? 0.36 : pony ? 0.83 : 0.55,
      hen ? 0.112 : pony ? 0.34 : 0.24,
      small,
    )
  const coat = pony
    ? 0x9c4c26
    : hen
      ? id === 'pepper'
        ? 0x3c393b
        : id === 'corn'
          ? cream
          : 0xab4823
      : id === 'cloud'
        ? 0xe3cdae
        : 0xfff0d4
  const face = pony ? coat : hen ? coat : id === 'cloud' ? umber : 0x705048
  const hip = hen ? 0.197 : pony ? 0.58 : 0.34
  for (const s of sides) {
    const leg = sculpt(root, 0, hip, 0, small)
    if (hen) {
      leg(brass, s * 0.05, -0.092, 0, 0.016, 0.105, 0.017)
      leg(brass, s * 0.05, -0.179, 0.029, 0.03, 0.017, 0.063)
    } else
      for (const v of sides) {
        const x = v * s * (pony ? 0.171 : 0.127),
          z = v * (pony ? 0.379 : 0.226),
          r = pony ? 0.079 : 0.046
        leg(face, x, -hip * 0.424, z, r, hip * 0.53, r)
        leg(ink, x, -hip * 0.898, z + 0.016, r * 1.1, hip * 0.127, r * 1.29)
        if (pony) b(coat, x, 0.703, z, 0.155, 0.265, 0.194)
      }
    legs.push(leg.done())
  }
  if (hen) {
    b(coat, 0, 0.255, 0, 0.165, 0.161, 0.219)
    for (const s of sides) {
      b(coat, s * 0.126, 0.267, -0.042, 0.057, 0.105, 0.181, 0.22)
      b(umber, s * 0.04, 0.363, -0.216, 0.066, 0.136, 0.07, -0.67)
      h(ink, 0.079 * s, 0.128, 0.09, 0.015)
    }
    h(coat, 0, 0.067, 0.041, 0.096, 0.156, 0.101, -0.35)
    h(brass, 0, 0.108, 0.166, 0.043, 0.031, 0.067)
    for (let i = 0; i < 3; i++)
      h(0xcd2916, 0, 0.219, 0.03 + i * 0.042, 0.025, 0.054, 0.03)
    h(0xbb2920, 0, 0.035, 0.149, 0.031, 0.051, 0.025)
  } else if (pony) {
    b(coat, 0, 0.778, 0, 0.325, 0.335, 0.651)
    b(umber, 0, 0.614, -0.658, 0.105, 0.401, 0.12, 0.246)
    h(coat, 0, 0.273, 0.142, 0.206, 0.456, 0.23, 0.456)
    for (let i = 0; i < 7; i++)
      h(
        umber,
        -0.073,
        0.099 + 0.085 * i,
        -0.058 + 0.045 * i,
        0.173,
        0.155,
        0.1,
        0.51,
      )
    h(coat, 0, 0.526, 0.394, 0.211, 0.218, 0.323, 0.41)
    h(0xe4b787, 0, 0.376, 0.662, 0.177, 0.142, 0.165)
    h(cream, 0, 0.573, 0.578, 0.056, 0.073, 0.19, 0.64)
    for (const s of sides) {
      h(ink, s * 0.093, 0.415, 0.785, 0.033, 0.022, 0.021)
      h(coat, s * 0.119, 0.766, 0.302, 0.062, 0.135, 0.071, -0.22, -s * 0.179)
      h(ink, s * 0.185, 0.548, 0.49, 0.032, 0.039, 0.028)
      h(cream, s * 0.205, 0.564, 0.504, 0.009)
    }
    h(umber, 0.038, 0.695, 0.451, 0.119, 0.078, 0.164, 0.51)
  } else {
    b(coat, 0, 0.487, 0, 0.321, 0.313, 0.475)
    for (let i = 0; i < 24; i++) {
      const t = i * 2.4,
        r = Math.sqrt(1 - (i / 24) ** 2)
      b(
        coat,
        0.263 * Math.cos(t) * r,
        0.428 + i * 0.012,
        0.39 * Math.sin(t) * r,
        0.133,
        0.137,
        0.139,
      )
    }
    b(coat, 0, 0.45, -0.453, 0.098, 0.13, 0.087)
    h(face, 0, 0.126, 0.22, 0.159, 0.196, 0.181, -0.42)
    h(face, 0, 0.028, 0.328, 0.122, 0.097, 0.106)
    for (const s of sides) {
      h(face, s * 0.187, 0.229, 0.16, 0.12, 0.049, 0.062, 0, -s * 0.31)
      h(ink, s * 0.103, 0.162, 0.35, 0.024)
      h(coat, s * 0.069, 0.312, 0.207, 0.119, 0.089, 0.124)
    }
  }
  return { body: b.done(), head: h.done(), legs }
}
const shade = new T.MeshBasicMaterial({
  color: 0x392012,
  transparent: true,
  opacity: 0.27,
  depthWrite: false,
})
const disk = new T.CircleGeometry(1, 14)
export function figure(scene, actor) {
  const { id, kind } = actor
  const root = new T.Group()
  root.name = id
  scene.add(root)
  const rig = kind === 'person' ? hobbit(root, id) : animal(root, id, kind)
  const hen = kind === 'hen',
    pony = kind === 'pony'
  const { body, head, legs, arms, eyes } = rig
  const style = portraits[id]
  const surface = style
    ? portraitMaterial(hobbitSurface, eyes, style.slot)
    : hobbitSurface
  bindFigure(root, eyes ? surface : undefined)
  if (eyes) attachEyes(rig)
  const shadow = new T.Mesh(disk, shade)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.024
  shadow.scale.setScalar(hen ? 0.17 : 0.31)
  if (!arms && !hen) shadow.scale.y = pony ? 0.62 : 0.44
  root.add(shadow)
  const headY = head.position.y
  let last = -1
  return function pose(p, t, force = false) {
    const a = actor,
      d = distance(p, a)
    root.visible = d < (hen ? 14 : 23)
    if (!root.visible || (!force && d > 10 && t - last < 0.12)) return
    last = t
    root.position.set(a.x, height(a.x, a.z), a.z)
    root.rotation.y = a.yaw
    const walk = a.walking ? Math.sin(a.phase) : 0,
      breath = t * 2 + a.phase
    const bounce = Math.abs(walk) * 0.029 + 0.007 * Math.sin(breath)
    body.position.y = bounce
    head.position.y = headY + bounce
    head.rotation.y = a.walking ? 0 : Math.sin(breath * 0.56) * 0.32
    head.rotation.x = 0.066 * Math.sin(breath)
    legs[0].rotation.x = walk * 0.45
    legs[1].rotation.x = -walk * 0.45
    if (arms) {
      blink(eyes, t + a.phase)
      for (const [i, leg] of legs.entries()) {
        const swing = walk * (i ? -1 : 1) * 0.45
        const clearance = a.walking
          ? 0.023 * Math.max(0, (i ? 1 : -1) * Math.cos(a.phase))
          : 0
        stepLeg(leg, swing, clearance)
      }
      arms[0].rotation.x = id === 'ada' ? -0.45 : -walk * 0.4
      arms[1].rotation.x =
        walk * 0.4 -
        (a.walking ? 0 : Math.max(0, Math.sin(t * 1.6 + a.phase)) ** 5 * 1.23)
    } else if (a.joy) {
      head.rotation.x = 0.37 * Math.sin(a.joy * 9)
      head.rotation.z = 0.24 * Math.sin(a.joy * 6)
    } else {
      head.rotation.z = 0
      if (!a.walking && (!pony || d > 2.08)) {
        const graze = hen
          ? Math.max(0, Math.sin(7 * t))
          : 0.5 + 0.5 * Math.sin(breath * 0.59)
        head.rotation.x += graze * (hen ? 2.45 : pony ? 1.42 : 1.75)
      }
    }
  }
}
