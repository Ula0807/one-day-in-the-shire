import * as T from 'three'
import { height } from './terrain.js'
export function follow(camera, obstacles) {
  const target = new T.Vector3(),
    desired = new T.Vector3()
  let room, outsidePitch, panorama
  let overview,
    blend = 0
  let yaw = 0,
    pitch = 0.146,
    dist = 0
  return {
    showTavern(p) {
      overview = p.clone()
      blend = 1
    },
    get viewingTavern() {
      return !!overview
    },
    transition(next, angle, p) {
      overview = null
      blend = 0
      if (next) outsidePitch = pitch
      room = next
      pitch = room ? 0.158 : outsidePitch
      yaw = angle
      this.update(p, 0)
    },
    get yaw() {
      return yaw
    },
    faceVillage(a) {
      const offset = a - Math.PI - yaw
      panorama = {
        turning: true,
        yaw: yaw + Math.atan2(Math.sin(offset), Math.cos(offset)),
        pitch,
      }
    },
    leaveView() {
      if (panorama) pitch = panorama.pitch
      panorama = null
    },
    orbit(dx, dy) {
      overview = null
      if (panorama) panorama.turning = false
      yaw -= dx * 0.006
      pitch = T.MathUtils.clamp(pitch + dy * 0.004, -0.08, 1.14)
    },
    update(p, dt, seated = false) {
      if (panorama?.turning && seated) {
        const f = 1 - Math.exp(-5 * dt)
        yaw += (panorama.yaw - yaw) * f
        pitch += (0.166 - pitch) * f
        if (Math.abs(panorama.yaw - yaw) + Math.abs(0.166 - pitch) < 0.0001)
          panorama.turning = false
      }
      const sx = Math.sin(yaw),
        sz = Math.cos(yaw)
      desired.copy(p)
      desired.y += seated ? (panorama ? 1.91 : 0.87) : 1.21
      target.lerp(desired, dt ? 1 - Math.exp(-14 * dt) : 1)
      const length =
        (seated
          ? camera.aspect < 1
            ? panorama
              ? 4.65
              : 3.05
            : 2.52
          : camera.aspect < 1
            ? 5.25
            : 4.38) * Math.cos(pitch)
      const reach = room
        ? Math.min(length, (camera.aspect < 1 ? 4.1 : 3.65) * Math.cos(pitch))
        : length
      const free = (room || obstacles).boom(target.x, target.z, sx, sz, reach)
      dist = dt ? Math.min(free, dist + dt * 5) : free
      const x = target.x + sx * dist,
        z = target.z + sz * dist
      if (room) {
        const near = T.MathUtils.smoothstep(2.42 - dist, 0, 2.42)
        const lift = Math.max(near * 2.35, (reach - dist) * 0.33)
        const y = Math.min(
          room.ceiling(x),
          Math.max(1.69, target.y + Math.tan(pitch) * dist + lift),
        )
        camera.position.set(x, y, z)
        camera.lookAt(
          target.x - sx * near * 0.72,
          target.y,
          target.z - sz * near * 0.72,
        )
        return
      }
      const y = Math.max(
        height(x, z) + 0.32,
        target.y + Math.tan(pitch) * dist + (length - dist) * 0.77,
      )
      camera.position.set(x, y, z)
      if (blend) {
        if (seated || (overview && !overview.equals(p))) overview = null
        if (!overview) blend = Math.max(0, blend - dt * 2.4)
        const wide = camera.aspect > 1
        const reach = T.MathUtils.clamp(9.2 / camera.aspect - 1.35, 7.7, 19)
        camera.position.lerp(
          desired.set(0, wide ? 3.68 : 5.7, -11.2 + reach),
          blend,
        )
        desired.set(0, wide ? 1.68 : 1.74, -13.1)
        camera.lookAt(desired.lerp(target, 1 - blend))
      } else camera.lookAt(target)
    },
  }
}
