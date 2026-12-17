import * as T from 'three'
import { clock, wind } from './materials.js'
import { surface } from './bank.js'

export const pondShrubs = [
  // x, z, width scale, height scale, model, rotation
  [5.24, 1.44, 1.18, 1.08, 0, 0.4],
  [4.08, 1.03, 0.57, 0.51, 3, 1.87],
  [4.1, 3.48, 0.67, 0.54, 2, -0.8],
  [5.48, 5.18, 1.26, 0.97, 1, 2.64],
]

export function unpackShrubs(buffer) {
  const view = new DataView(buffer)
  let cursor = 0
  return Array.from({ length: 4 }, () => {
    const count = view.getUint16(cursor, true),
      n = view.getUint16(cursor + 2, true)
    cursor += 4
    const pos = [],
      uv = [],
      norm = [],
      colors = []
    for (let i = 0; i < count; i++, cursor += 20) {
      const [x, y, z, u, v] = Array.from({ length: 5 }, (_, k) =>
        view.getFloat32(cursor + 4 * k, true),
      )
      pos.push(x, y, z)
      uv.push(u, v)
      norm.push(...new T.Vector3(x * 0.9, 0.68 + y * 0.34, z * 0.9).normalize())
      const light = 0.56 + 0.75 * T.MathUtils.smoothstep(y, 0, 0.78)
      colors.push(light, light, light)
    }
    const g = new T.BufferGeometry()
    for (const [key, values] of Object.entries({
      position: pos,
      uv,
      normal: norm,
      color: colors,
    }))
      g.setAttribute(
        key,
        new T.Float32BufferAttribute(values, key === 'uv' ? 2 : 3),
      )
    g.setIndex(new T.BufferAttribute(new Uint16Array(buffer, cursor, n), 1))
    cursor += 2 * n
    return g
  })
}

let models, map
export async function loadShrubs() {
  const [file, texture] = await Promise.all([
    fetch(new URL('./shrubs.bin', import.meta.url)),
    new T.TextureLoader().loadAsync(
      new URL('./shrubs.webp', import.meta.url).href,
    ),
  ])
  if (!file.ok) throw Error('Кусты: ' + file.status)
  models = unpackShrubs(await file.arrayBuffer())
  map = texture
  map.colorSpace = T.SRGBColorSpace
  map.flipY = false
  map.anisotropy = 4
}
export function plantShrubs(scene, scattered, shade, beds = []) {
  const groups = models.map(() => [])
  for (const [x, z, r, choice, angle] of scattered) {
    if (Math.hypot(x - 10, z - 4) < 5.22) continue
    const id = Math.floor(choice * 4)
    groups[id].push([x, z, 1.66 * r, r * (1.15 + 0.45 * angle), angle * 6.28])
  }
  for (const [x, z, w, h, id, a] of pondShrubs) groups[id].push([x, z, w, h, a])
  for (const [x, z, w, h, id, a, y] of beds) groups[id].push([x, z, w, h, a, y])
  // One shared texture and one draw per shape, including the distant hills.
  const mat = new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    vertexColors: true,
    alphaTest: 0.32,
    alphaToCoverage: true,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = clock
    shader.uniforms.breeze = wind
    shader.vertexShader =
      'uniform float seconds,breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      transformed.x+=.028*breeze*max(0.,position.y)*sin(seconds*1.52+instanceMatrix[3].z+position.x*2.);`,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `#include <normal_fragment_begin>
      normal*=faceDirection;`,
    )
  }
  groups.forEach((items, i) => {
    const mesh = new T.InstancedMesh(models[i], mat, items.length)
    const m = new T.Object3D()
    items.forEach(([x, z, w, h, a, y], j) => {
      m.position.set(x, y ?? surface(x, z) - 0.028 * h, z)
      m.rotation.y = a
      m.scale.set(w, h, w * (0.94 + 0.08 * Math.sin(a)))
      m.updateMatrix()
      mesh.setMatrixAt(j, m.matrix)
      mesh.setColorAt(
        j,
        new T.Color(
          1.13 + 0.14 * Math.sin(x),
          1.09 + 0.13 * Math.cos(z),
          0.94 + 0.15 * Math.sin(z + x),
        ),
      )
      if (y == null) shade(x, z, w * 0.94)
    })
    mesh.name = 'shrub-' + (i + 1)
    mesh.receiveShadow = true
    mesh.castShadow = true
    scene.add(mesh)
  })
}
