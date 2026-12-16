import { pony } from './pony.js'
import { haze } from './roomPatterns.js'
import { animal } from './animals.js'
import { finish } from './craft.js'
import { portraits, portraitMaterial } from './portrait.js'
import * as T from 'three'
import { bindFigure } from './models.js'
import { height } from './terrain.js'
import { distance } from './play.js'

import { hobbit, attachEyes, blink, stepLeg, hobbitSurface } from './hobbits.js'
const shade = new T.MeshBasicMaterial({
  color: 0x392012,
  transparent: true,
  opacity: 0.27,
  depthWrite: false,
})
let pawShade
const disk = new T.CircleGeometry(1, 14)
export function figure(scene, actor) {
  const { id, kind } = actor
  if (kind === 'pony') return pony(scene, actor)
  const root = new T.Group()
  root.name = id
  scene.add(root)
  const rig = kind === 'person' ? hobbit(root, id) : animal(root, id, kind)
  const hen = kind === 'hen'
  const { body, head, legs, arms, eyes } = rig
  bindFigure(
    root,
    eyes ? portraitMaterial(hobbitSurface, eyes, portraits[id].slot) : finish,
  )
  if (eyes) attachEyes(rig)
  if (!arms && !pawShade && typeof document !== 'undefined') {
    pawShade = shade.clone()
    pawShade.map = haze()
    pawShade.opacity = 0.55
  }
  const shadow = new T.Mesh(disk, arms ? shade : pawShade || shade)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.024
  shadow.scale.setScalar(hen ? 0.17 : 0.31)
  if (!arms && !hen) shadow.scale.y = 0.44
  if (!arms) shadow.scale.multiplyScalar(1.48)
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
      if (!a.walking) {
        const graze = hen
          ? Math.max(0, Math.sin(7 * t))
          : 0.5 + 0.5 * Math.sin(breath * 0.59)
        head.rotation.x += graze * (hen ? 2.45 : 1.75)
      }
    }
  }
}
