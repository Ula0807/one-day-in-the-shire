import { FrontSide, InstancedMesh, Matrix4 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Keep the original frames until the complete model is ready.
function specimen(parent, name, x, y, z, scale, angle, ready) {
  if (typeof window === 'undefined') return
  new GLTFLoader().load(
    import.meta.env.BASE_URL + 'samples/' + name + '.glb',
    ({ scene }) => {
      scene.name = name
      scene.scale.setScalar(scale)
      scene.rotation.y = angle
      scene.position.set(x, y, z)
      const seen = new Set()
      scene.traverse((node) => {
        if (!node.isMesh) return
        node.receiveShadow = true
        const m = node.material
        if (seen.has(m)) return
        seen.add(m)
        if (m.name.endsWith('_glass')) {
          // The JPG colour maps carry no alpha. Keep the imported glass normals
          // and use a thin transparent finish in the non-refractive renderer.
          if ('transmission' in m) m.transmission = 0
          m.transparent = true
          m.depthWrite = false
          m.opacity = 0.29
          m.roughness = 0.45
          if (name === 'vintage_oil_lamp') {
            m.metalness = 0
            m.opacity = 0.18
            m.side = FrontSide // Only the outer layer of this narrow double-walled chimney
          }
        } else if (m.metalnessMap) {
          m.metalness *= 0.66
        }
      })
      parent.add(scene)
      ready?.(scene)
    },
    undefined,
    (e) => console.warn('Не удалось загрузить ' + name, e),
  )
}

// One copy of the original GLB per village. Reuse the bracket transforms
// for each part, including the offsets of the handle and hinged door.
export function porchLanterns(scene) {
  specimen(scene, 'wooden_lantern_01', 0, 0, 0, 1, 0, (model) => {
    const frames = scene.getObjectByName('porch-frame')
    const inserts = scene.getObjectByName('lantern')
    const fit = new Matrix4()
      .makeScale(0.82, 0.82, 0.82)
      .setPosition(0, -0.151, 0)
    const matrix = new Matrix4()
    const parts = []
    model.updateMatrixWorld(true)
    model.traverse((node) => {
      if (!node.isMesh) return
      const part = new InstancedMesh(node.geometry, node.material, frames.count)
      part.name = node.name
      part.receiveShadow = true
      for (let i = 0; i < frames.count; i++) {
        frames.getMatrixAt(i, matrix)
        part.setMatrixAt(i, matrix.multiply(fit).multiply(node.matrixWorld))
      }
      parts.push(part)
    })
    model.clear().add(...parts)
    frames.visible = false
    // Fit the visible insert inside the glass. The same material, centres
    // and instance count still drive dayNight and warmGlow.
    const size = new Matrix4().makeScale(0.36, 0.6, 0.36)
    for (let i = 0; i < inserts.count; i++) {
      inserts.getMatrixAt(i, matrix)
      inserts.setMatrixAt(i, matrix.multiply(size))
    }
    inserts.instanceMatrix.needsUpdate = true
  })
}

export function pendantSample(group) {
  specimen(group, 'lantern_chandelier_01', 0, 1.17, 0, 1.77, 0.36, () => {
    for (const part of ['lamp-frame', 'light', 'peg'])
      group.getObjectByName(part).visible = false
  })
}

export function deskSample(scene) {
  specimen(scene, 'vintage_oil_lamp', 2.69, 0.941, -3.91, 0.89, 0.28)
}
