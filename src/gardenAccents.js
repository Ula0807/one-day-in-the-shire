import { LOD } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// These beds use no seeded draws, collision circles or interaction targets.
// Offsets at the two houses are measured from the door along and across the wall.
function porch([x, z, a], along, out) {
  return [
    x + Math.cos(a) * along + Math.sin(a) * out,
    z - Math.sin(a) * along + Math.cos(a) * out,
  ]
}
const blue = [-11, -10, 0.7],
  red = [5, -2, -0.54]
export const accents = [
  // Name, ground anchor, scale, yaw, vertical offset.
  ['shrub_01', ...porch(blue, 2.09, 1.87), 3.27, 0.35, -0.025],
  ['potted_plant_01', ...porch(blue, -1.32, 1.58), 0.75, 1.5, -0.012],
  ['shrub_sorrel_01', ...porch(red, -2.24, 1.46), 8.22, -0.62, -0.014],
  ['flower_gazania', ...porch(red, 1.56, 1.61), 3.65, -0.9, -0.01],
  ['flower_empodium', -3.34, 10.63, 3.39, -1.08, -0.01],
  ['nettle_plant', -2.63, 9.1, 4.65, 0.21, -0.025],
  ['single_root', -16.42, 16.51, 1.23, 0.14, 0.034],
  ['celandine_01', -14.93, 16.41, 3.72, -1.04, -0.016],
]

export async function loadAccents() {
  const loader = new GLTFLoader()
  return Promise.all(
    accents.map(async ([name]) => {
      try {
        const { scenes } = await loader.loadAsync(
          import.meta.env.BASE_URL + 'botany/' + name + '.glb',
        )
        return scenes
      } catch (error) {
        console.warn('Не удалось загрузить растение', name, error)
        return null
      }
    }),
  )
}

// Drape the root over the actual ground triangles instead of tilting the tree.
// Both detail levels reference the same position attribute.
function settleRoot(pos, x, z, scale, yaw, surface) {
  const base = surface(x, z),
    c = Math.cos(yaw),
    s = Math.sin(yaw)
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * scale,
      d = pos.getZ(i) * scale
    const h = surface(x + c * u + s * d, z - s * u + c * d)
    pos.setY(i, pos.getY(i) + (h - base) / scale)
  }
}

export function placeAccents(scene, surface, models) {
  if (!models) return
  accents.forEach(([name, x, z, scale, yaw, lift], i) => {
    if (!models[i]) return
    const lod = new LOD()
    lod.name = 'botany:' + name
    lod.position.set(x, surface(x, z) + lift, z)
    lod.rotation.y = yaw
    lod.scale.setScalar(scale)
    const fitted = new Set()
    const painted = new Set()
    for (const [level, group] of models[i].entries()) {
      group.traverse((node) => {
        if (!node.isMesh) return
        const pos = node.geometry.attributes.position
        if (name === 'single_root') {
          if (!fitted.has(pos)) {
            settleRoot(pos, x, z, scale, yaw, surface)
            fitted.add(pos)
          }
          node.geometry.computeBoundingSphere()
          node.geometry.computeBoundingBox()
        }
        node.receiveShadow = true
        const m = node.material
        if (!painted.has(m)) {
          painted.add(m)
          if (name === 'flower_empodium') m.color.setRGB(2.8, 2.16, 0.78)
          else
            m.color.multiplyScalar(
              name === 'single_root' ? 2.46 : m.alphaTest ? 1.94 : 1.29,
            )
        }
        m.alphaToCoverage = m.alphaTest > 0
        m.map.anisotropy = 4
      })
      lod.addLevel(group, level ? 16 : 0, 0.12)
    }
    scene.add(lod)
  })
}
