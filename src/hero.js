import { portraitMaterial } from './portrait.js'
import * as T from 'three'
import { hobbit, attachEyes, blink, stepLeg, hobbitSurface } from './hobbits.js'
import { bindFigure } from './models.js'

export function createHero() {
  const root = new T.Group(),
    model = new T.Group()
  root.add(model)
  const rig = hobbit(model, 'hero')
  bindFigure(model, portraitMaterial(hobbitSurface, rig.eyes))
  attachEyes(rig)
  const { body, head, arms, legs, eyes } = rig
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.33, 24),
    new T.MeshBasicMaterial({
      color: 0x493923,
      opacity: 0.22,
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.019
  root.add(shadow)
  let phase = 0,
    time = 0,
    reachTime = 0
  function animate(dt, speed, seated) {
    time += dt
    phase += speed * dt * 4.85
    reachTime = Math.max(0, reachTime - dt)
    const bend = Math.sin((Math.PI * reachTime) / 0.44)
    const stride = Math.sin(phase) * Math.min(0.83, speed * 0.207)
    const rise = Math.abs(stride) * 0.028 + 0.004 * Math.sin(2 * time)
    const lift = seated ? 0.103 : rise
    body.position.y = lift
    body.rotation.x = bend * 0.32
    head.position.set(0, 1.22 + lift - 0.08 * bend, 0.13 * bend)
    head.rotation.set(
      0.025 * Math.sin(time * 1.72) + bend * 0.28,
      0.047 * Math.sin(time * 0.93),
      0.014 * Math.cos(time),
    )
    blink(eyes, time)
    legs.forEach((leg, i) => {
      const swing = i ? stride : -stride
      if (seated) {
        leg.rotation.x = -1.27
        leg.position.y = 0.548
      } else {
        const airborne = Math.max(0, (i ? -1 : 1) * Math.cos(phase))
        stepLeg(leg, swing, 0.05 * airborne * Math.min(1, speed / 2))
      }
      arms[i].position.y = 0.89 + lift
      arms[i].rotation.x = (seated ? -0.54 : -swing) - (i ? bend * 0.98 : 0)
    })
    shadow.visible = !seated
  }
  return {
    root,
    animate,
    reach() {
      reachTime = 0.44
    },
  }
}
