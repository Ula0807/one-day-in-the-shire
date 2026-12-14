import * as T from 'three'
import { height } from './terrain.js'
export function follow(camera, obstacles) {
  const target = new T.Vector3(),
    desired = new T.Vector3()
  let yaw = 0,
    pitch = 0.146,
    dist = 0
  return {
    get yaw() {
      return yaw
    },
    orbit(dx, dy) {
      yaw -= dx * 0.006
      pitch = T.MathUtils.clamp(pitch + dy * 0.004, -0.08, 1.14)
    },
    update(p, dt, seated = false) {
      const sx = Math.sin(yaw),
        sz = Math.cos(yaw)
      desired.copy(p)
      desired.y += seated ? 0.87 : 1.21
      target.lerp(desired, dt ? 1 - Math.exp(-14 * dt) : 1)
      const length =
        (seated
          ? camera.aspect < 1
            ? 3.05
            : 2.52
          : camera.aspect < 1
            ? 5.25
            : 4.38) * Math.cos(pitch)
      const free = obstacles.boom(target.x, target.z, sx, sz, length)
      dist = dt ? Math.min(free, dist + dt * 5) : free
      const x = target.x + sx * dist,
        z = target.z + sz * dist
      const y = Math.max(
        height(x, z) + 0.32,
        target.y + Math.tan(pitch) * dist + (length - dist) * 0.77,
      )
      camera.position.set(x, y, z)
      camera.lookAt(target)
    },
  }
}
