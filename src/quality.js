import { carved } from './finishes.js'
import { wind } from './materials.js'
import { MeshLambertMaterial, PCFSoftShadowMap } from 'three'
export function graphics(renderer, sun, scene, camera) {
  const cheap = new Map()
  scene.traverse((m) => {
    const surface = m.material
    if (
      (!m.isInstancedMesh && surface !== carved) ||
      !surface?.isMeshStandardMaterial
    )
      return
    if (!cheap.has(surface))
      cheap.set(
        surface,
        new MeshLambertMaterial({
          color: surface.color,
          map: surface.map,
          vertexColors: surface.vertexColors,
        }),
      )
    m.userData.finish = { regular: surface, light: cheap.get(surface) }
  })
  let ratio
  function resize() {
    const w = innerWidth,
      h = innerHeight
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, ratio, Math.sqrt(1800000 / (w * h))),
    )
    renderer.setSize(w, h, false)
  }
  window.addEventListener('resize', resize)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  return (level) => {
    const high = level === 'high',
      low = level === 'low'
    ratio = low ? 0.85 : high ? 1.65 : 1.2
    scene.userData.quality = {
      low,
      high,
      density: low ? 0.32 : high ? 1 : 0.73,
      range: low ? 12 : high ? 26 : 18,
    }
    wind.value = low ? 0 : 1
    scene.traverse((m) => {
      m.userData.setBankQuality?.(level)
      const finish = m.userData.finish
      if (finish) m.material = low ? finish.light : finish.regular
      if (m.name === 'smoke') m.visible = high
      if (m.userData.detail)
        m.geometry = high ? m.userData.detail.high : m.userData.detail.normal
      if (m.isLOD) m.levels[1].distance = low ? 10 : high ? 24 : 16
      const surface = m.material
      if (surface?.isMeshStandardMaterial && surface.normalMap) {
        surface.userData.normalScale ??= surface.normalScale.clone()
        surface.normalScale
          .copy(surface.userData.normalScale)
          .multiplyScalar(high ? 1.32 : 1)
      }
    })
    sun.castShadow = !low
    sun.shadow.mapSize.setScalar(high ? 2048 : 1024)
    sun.shadow.map?.dispose()
    sun.shadow.map = null
    renderer.shadowMap.needsUpdate = true
    resize()
  }
}
