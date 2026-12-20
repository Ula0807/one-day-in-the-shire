import { FrontSide } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Only these five specimens are under review. No new light, environment map,
// shadow caster or post-processing pass. Keep the old meshes until load succeeds.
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
          m.opacity = name === 'brass_diya_lantern' ? 0.21 : 0.29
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

export function porchSample(scene, x, y, z, angle, right) {
  const name = right ? 'wooden_lantern_01' : 'brass_diya_lantern'
  specimen(
    scene,
    name,
    x,
    y - (right ? 0.151 : 0.157),
    z,
    right ? 0.82 : 2.64,
    angle,
    (model) => {
      if (!right) {
        // Fit the existing hanging chain to the short bracket, keeping the
        // lower link on the original eyelet and the frame at its full size.
        const chain = model.getObjectByName('brass_diya_lantern_chain')
        chain.scale.y *= 0.066
        chain.position.y -= 0.218 * (1 - 0.066)
      }
      scene.getObjectByName(name + '-fallback').visible = false
      // The same emissive inserts still feed dayNight and warmGlow. Narrow
      // just their visible shells so they fit inside the new window frames.
      const inserts = scene.getObjectByName('lantern')
      const matrices = inserts.instanceMatrix
      for (let i = 0; i < inserts.count; i++) {
        const k = 16 * i
        if (
          Math.hypot(matrices.array[k + 12] - x, matrices.array[k + 14] - z) >
          0.001
        )
          continue
        for (let j = 0; j < 12; j++)
          matrices.array[k + j] *= j >= 4 && j < 8 ? 0.6 : 0.36
        matrices.needsUpdate = true
      }
    },
  )
}

export function streetSample(scene, height) {
  // No street fixture existed here. Place one unlit post inside the orchard fence.
  specimen(
    scene,
    'Lantern',
    -2.83,
    height(-2.83, 6.38) - 0.038,
    6.38,
    0.135,
    0,
    (model) => {
      const material = model.getObjectByName('LanternPole_Body').material
      const source = scene.getObjectByName('lantern')
      model.traverse((node) => {
        if (node.isMesh)
          node.onBeforeRender = () => {
            material.emissiveIntensity = source.material.emissiveIntensity
          }
      })
    },
  )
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
