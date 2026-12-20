import { loadPeriwinkle } from './periwinkle.js'
import { memorial, villageFacing } from './relics.js'
import { loadShrubs } from './shrubs.js'
import { loadTavern } from './tavern.js'
import { loadPony } from './pony.js'
import { audioManager } from './audio.js'
import { loadMaterials, clock } from './materials.js'
import * as T from 'three'
import { height } from './terrain.js'
import { world } from './world.js'
import { createHero } from './hero.js'
import { follow } from './camera.js'
import { controls } from './controls.js'
import { graphics } from './quality.js'
import { dayNight } from './dayNight.js'
import { ui } from './ui.js'
import { load, persist } from './storage.js'
import { village } from './village.js'

const canvas = document.querySelector('canvas'),
  status = document.querySelector('#status')
async function start() {
  await Promise.all([
    loadMaterials(),
    loadPony(),
    loadTavern(),
    loadShrubs(),
    loadPeriwinkle(),
  ])
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.04, 110)
  const obstacles = world(scene),
    hero = createHero()
  hero.root.name = 'hero'
  scene.add(hero.root)
  const p = hero.root.position
  p.set(0, height(0, 8), 8)
  hero.root.rotation.y = Math.PI
  const save = load()
  const daylight = dayNight(scene, save.story)
  const { sun } = daylight
  const write = () => {
    if (!persist(save))
      document.querySelector('#options h2').textContent =
        'Настройки · сохранение недоступно'
  }
  const rig = follow(camera, obstacles),
    input = controls(canvas, rig.orbit, save.running, (running) => {
      save.running = running
      write()
    })
  // Preview links only set the initial viewpoint.
  const preview = new URLSearchParams(location.search)
  if (preview.has('bank')) {
    p.set(3.86, height(3.86, 2.0), 2.0)
    hero.root.rotation.y = 1.01
    rig.orbit(334, 23)
  } else if (preview.has('orchard')) {
    p.set(-8.85, height(-8.85, 6.53), 6.53)
    hero.root.rotation.y = Math.PI * 1.5
    rig.orbit(-Math.PI / 0.012, -23)
  } else if (preview.has('bark')) {
    p.set(-4.32, height(-4.32, -10.64), -10.64)
  } else if (preview.has('grave')) {
    const { x, z } = memorial
    p.set(x + 1.29, height(x + 1.29, z + 0.38), z + 0.38)
    hero.root.rotation.y = Math.atan2(-1.29, -0.38)
    rig.orbit(-(villageFacing + 0.09) / 0.006, 54)
  } else if (preview.has('study')) {
    p.set(-4.18, height(-4.18, 2.58), 2.58)
    hero.root.rotation.y = Math.PI + 0.48
    rig.orbit(-80, 10)
  } else if (preview.has('tavern')) {
    const z = -11.2
    p.set(0, height(0, z), z)
    rig.showTavern(p)
  } else if (preview.has('pony')) {
    p.set(-1.85, height(-1.85, 5.68), 5.68)
    hero.root.rotation.y = Math.PI + 1.08
    rig.orbit(-49, 18)
  } else if (preview.has('garden')) rig.orbit(-103, -13)
  const dialog = ui(input, graphics(renderer, sun, scene, camera), save, write)
  const audio = audioManager(save, write, p, rig, obstacles.onPath, daylight)
  const game = village(
    scene,
    camera,
    hero,
    rig,
    obstacles,
    input,
    save,
    write,
    audio,
    (active = scene) => renderer.render(active, camera),
  )
  rig.update(p, 0)
  const metrics = document.querySelector('#metrics'),
    diag = document.querySelector('#diag')
  diag.checked = save.diagnostics
  metrics.hidden = !diag.checked
  diag.onchange = () => {
    save.diagnostics = diag.checked
    write()
    metrics.hidden = !diag.checked
    frames = 0
    from = performance.now()
  }
  const plants = scene.children.filter((m) => m.userData.plants)
  const grass = scene.children.filter((m) => m.userData.selectGrass)
  let frames = 0,
    from = performance.now(),
    drawn = -Infinity
  let last = performance.now(),
    settle = 0
  function invalidate() {
    settle = 0.65
    frames = 0
    from = performance.now()
  }
  window.addEventListener('resize', invalidate)
  dialog.addEventListener('close', invalidate)
  document.addEventListener('visibilitychange', () => {
    last = performance.now()
    invalidate()
  })
  const previous = new T.Quaternion()
  invalidate()
  function frame(time) {
    const elapsed = Math.max(0, (time - last) / 1000)
    const dt = Math.min(elapsed, 0.06)
    last = time
    if (!game.paused() && !document.hidden) {
      daylight.update(elapsed, game.room)
      const { x, z, fast } = input.read(),
        m = Math.hypot(x, z)
      const speed =
        !game.seated && m > 0.09 ? Math.min(m, 1) * (fast ? 4.7 : 2.24) : 0
      const oldX = p.x,
        oldZ = p.z
      if (speed) {
        const angle = rig.yaw + Math.atan2(x, z)
        const delta = angle - hero.root.rotation.y
        hero.root.rotation.y +=
          Math.atan2(Math.sin(delta), Math.cos(delta)) *
          (1 - Math.exp(-16 * dt))
        const dx = Math.sin(angle) * speed * dt,
          dz = Math.cos(angle) * speed * dt
        if (game.room) {
          if (game.canMove(p.x + dx, p.z + dz)) game.room.move(p, dx, dz)
          else if (game.canMove(p.x + dx, p.z)) game.room.move(p, dx, 0)
          else if (game.canMove(p.x, p.z + dz)) game.room.move(p, 0, dz)
        } else if (game.canMove(p.x + dx, p.z + dz)) obstacles.move(p, dx, dz)
        else if (game.canMove(p.x + dx, p.z)) obstacles.move(p, dx, 0)
        else if (game.canMove(p.x, p.z + dz)) obstacles.move(p, 0, dz)
        if (!game.room) p.y = height(p.x, p.z)
      }
      audio.move(dt, Math.hypot(p.x - oldX, p.z - oldZ), fast)
      hero.animate(dt, speed, game.seated)
      rig.update(p, dt, game.seated)
      game.tick(dt, elapsed)
      if (preview.has('bank')) {
        const pose = location.hash.slice(1).split(',').map(Number)
        hero.root.visible = pose.length !== 6 || !pose.every(Number.isFinite)
        scene.getObjectByName('olh').visible = hero.root.visible
        if (!hero.root.visible) {
          camera.position.set(...pose.slice(0, 3))
          camera.lookAt(...pose.slice(3))
        }
      }
      // Limit idle animation updates while keeping input responsive.
      if (speed || previous.angleTo(camera.quaternion) > 0.0001) settle = 0.65
      const quality = scene.userData.quality
      if (
        settle > 0 ||
        time - drawn >= (diag.checked ? 0 : quality.low ? 100 : 1000 / 15)
      ) {
        clock.value = time / 1000
        if (!game.room)
          obstacles.animateGarden(clock.value, p, quality, daylight.birds)
        drawn = time
        if (!game.room) {
          obstacles.selectBeds(camera, quality)
          for (const mesh of grass) mesh.userData.selectGrass(camera, quality)
          for (const mesh of plants) {
            const { leaves, count, core, reach } = mesh.userData.plants
            // Keep the silhouette stable. Only skip a patch after every blade has faded.
            reach.value =
              rig.viewingTavern && mesh.name === 'meadow:tavern'
                ? 28
                : quality.range
            mesh.visible =
              leaves ||
              mesh.boundingSphere.distanceToPoint(camera.position) < reach.value
            mesh.count = leaves
              ? quality.low
                ? core
                : count
              : Math.ceil(count * quality.density)
          }
        }
        renderer.render(game.room?.scene || scene, camera)
        if (diag.checked) {
          frames++
          if (time - from >= 1000) {
            const { triangles, calls } = renderer.info.render
            metrics.textContent =
              Math.round((1000 * frames) / (time - from)) +
              ' FPS · ' +
              triangles +
              ' треуг. · ' +
              calls +
              ' выз.'
            frames = 0
            from = time
          }
        } else {
          frames = 0
          from = time
        }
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
start().catch((e) => {
  status.textContent =
    'Не удалось загрузить деревню. Проверьте подключение и поддержку WebGL 2.'
  console.error(e)
})
