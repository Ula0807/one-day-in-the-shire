import { hingeBag } from './bodice.js'
import { articulate, torso, serve, followThrough } from './motion.js'
import { portraitMaterial } from './portrait.js'
import * as T from 'three'
import { hobbit, attachEyes, blink, stepLeg, hobbitSurface } from './hobbits.js'
import { bindFigure } from './models.js'

export function createHero() {
  const root = new T.Group(),
    model = new T.Group()
  root.add(model)
  const rig = hobbit(model, 'hero')
  const pouchEnd = rig.body.children[0].geometry.attributes.position.count
  bindFigure(model, portraitMaterial(hobbitSurface, rig.eyes))
  articulate(model, rig)
  const restBag = hingeBag(
    model.children.find((o) => o.isSkinnedMesh),
    pouchEnd,
    rig.pouchCount,
  )
  attachEyes(rig)
  const { head, arms, legs, eyes } = rig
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
  let serving,
    seatEdge = null
  function release() {
    if (!serving) return
    serving.reset()
    serving = null
    animate(0, 0, false)
  }
  let sitting = 0,
    gait = 0,
    phase = 0,
    time = 0,
    reachTime = 0
  function animate(dt, speed, seated) {
    if (speed || seated) release()
    time += dt
    const blend = dt ? 1 - Math.exp(-16 * dt) : 1
    sitting += ((seated ? 1 : 0) - sitting) * blend
    restBag(sitting)
    gait += (speed - gait) * blend
    phase += speed * dt * 4.85
    reachTime = Math.max(0, reachTime - dt)
    const bend = Math.sin((Math.PI * reachTime) / 0.44)
    const stride = Math.sin(phase) * Math.min(0.83, gait * 0.195)
    const rise = Math.abs(stride) * 0.028 + 0.004 * Math.sin(2 * time)
    const lift = 0.161 * sitting + rise
    torso(
      rig,
      lift,
      bend * 0.32 + 0.039 * gait + 0.048 * sitting,
      0.16 * stride,
      0.027 * stride,
    )
    if (!serving) {
      // The armchair is deeper than the other seats. Start in front of the
      // cushion, then slide back until the hip is 9 cm behind its front edge.
      model.position.z =
        seated && seatEdge != null
          ? seatEdge + 0.21 - 0.3 * sitting * sitting
          : 0.127 * sitting
    }
    head.rotation.set(
      0.025 * Math.sin(time * 1.72) + bend * 0.28,
      0.047 * Math.sin(time * 0.93) - 0.047 * stride,
      0.014 * Math.cos(time),
    )
    blink(eyes, time)
    legs.forEach((leg, i) => {
      leg.position.set(i ? 0.123 : -0.123, 0.445, 0)
      const swing = i ? stride : -stride
      const airborne =
        Math.max(0, (i ? -1 : 1) * Math.cos(phase)) * Math.min(1, gait / 2)
      const flex = airborne * (0.28 + gait * 0.06)
      const angle = swing + 0.35 * flex
      stepLeg(leg, angle, 0.049 * airborne)
      leg.position.y += 0.194 * (Math.cos(angle - flex) - Math.cos(angle))
      leg.position.y = T.MathUtils.lerp(leg.position.y, 0.613, sitting)
      leg.rotation.x = T.MathUtils.lerp(angle - flex, -1.38, sitting)
      rig.knees[i].rotation.x = T.MathUtils.lerp(flex, 1.15, sitting)
      rig.elbows[i].rotation.set(
        -0.13 - 0.13 * Math.abs(swing) - 0.52 * sitting - (i ? bend * 0.39 : 0),
        0,
        0,
      )
      // Sweep the hand outside the flap while settling into the chair.
      arms[i].rotation.set(
        -0.402 * sitting - 0.79 * swing - (i ? bend * 0.74 : 0),
        0,
        (i ? 1 : -1) * (0.244 + 0.04 * Math.abs(stride) - 0.35 * sitting) +
          (i ? 0.31 * Math.sin(Math.PI * sitting) + 0.13 * sitting : 0),
      )
    })
    if (serving && !serving.pose(dt)) serving = null
    followThrough(rig, dt, root.rotation.y + model.rotation.y, stride, sitting)
    shadow.visible = !seated
  }
  return {
    root,
    set seatEdge(z) {
      seatEdge = z
    },
    animate,
    release,
    drink(cup) {
      if (serving?.cup === cup) return
      release()
      reachTime = 0
      gait = sitting = 0
      serving = serve(root, model, rig, shadow, cup)
    },
    reach() {
      reachTime = 0.44
    },
  }
}
