import { PCFShadowMap } from 'three'
export function graphics(renderer, sun, scene, camera) {
  let ratio
  const blades = scene.getObjectByName('grass')
  const count = blades.count
  function resize() {
    const w = innerWidth,
      h = innerHeight
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, ratio, Math.sqrt(2400000 / (w * h))),
    )
    renderer.setSize(w, h, false)
  }
  window.addEventListener('resize', resize)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  return (level) => {
    const high = level === 'high',
      low = level === 'low'
    ratio = low ? 0.85 : high ? 1.8 : 1.25
    blades.count = Math.floor(count * (low ? 0.22 : high ? 1 : 0.64))
    sun.castShadow = !low
    sun.shadow.mapSize.setScalar(high ? 2048 : 1024)
    sun.shadow.map?.dispose()
    sun.shadow.map = null
    renderer.shadowMap.needsUpdate = true
    resize()
  }
}
