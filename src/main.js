import * as T from 'three'
import { height } from './terrain.js'
import { world } from './world.js'
import { createHero } from './hero.js'
import { follow } from './camera.js'
import { controls } from './controls.js'
import { graphics } from './quality.js'
import { light } from './light.js'
import { ui } from './ui.js'

const canvas = document.querySelector('canvas'),
  status = document.querySelector('#status')
function start() {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.04, 110)
  const sun = light(scene),
    obstacles = world(scene),
    hero = createHero()
  scene.add(hero.root)
  const p = hero.root.position
  p.set(0, height(0, 8), 8)
  hero.root.rotation.y = Math.PI
  const rig = follow(camera, obstacles),
    input = controls(canvas, rig.orbit)
  const dialog = ui(input, graphics(renderer, sun, scene, camera))
  rig.update(p, 0)
  let last = performance.now(),
    settle = 0
  function invalidate() {
    settle = 0.65
  }
  window.addEventListener('resize', invalidate)
  dialog.addEventListener('close', invalidate)
  document.addEventListener('visibilitychange', invalidate)
  const previous = new T.Quaternion()
  invalidate()
  function frame(time) {
    const dt = T.MathUtils.clamp((time - last) / 1000, 0, 0.06)
    last = time
    if (!dialog.open) {
      const { x, z, fast } = input.read(),
        m = Math.hypot(x, z)
      const speed = m > 0.09 ? Math.min(m, 1) * (fast ? 4.7 : 2.24) : 0
      if (speed) {
        const angle = rig.yaw + Math.atan2(x, z)
        const delta = angle - hero.root.rotation.y
        hero.root.rotation.y +=
          Math.atan2(Math.sin(delta), Math.cos(delta)) *
          (1 - Math.exp(-16 * dt))
        obstacles.move(
          p,
          Math.sin(angle) * speed * dt,
          Math.cos(angle) * speed * dt,
        )
        p.y = height(p.x, p.z)
      }
      hero.animate(dt, speed)
      rig.update(p, dt)
      // Stop submitting the static village to the GPU once the camera settles.
      if (speed || previous.angleTo(camera.quaternion) > 0.0001) invalidate()
      if (settle > 0) {
        renderer.render(scene, camera)
        previous.copy(camera.quaternion)
        settle -= dt
      }
    }
    requestAnimationFrame(frame)
  }
  frame(last)
  status.hidden = true
  canvas.addEventListener('webglcontextlost', () => {
    status.hidden = false
    status.textContent = 'Графика приостановлена. Перезагрузите страницу.'
  })
  canvas.addEventListener('webglcontextrestored', () => location.reload())
}
try {
  start()
} catch (e) {
  status.textContent =
    'Не удалось открыть деревню. Проверьте поддержку WebGL 2 и обновите страницу.'
  console.error(e)
}
