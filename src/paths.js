import * as T from 'three'
import { surface, bankArea } from './bank.js'
import { wind, clock } from './materials.js'

// A small bent tuft reused at the edges of all trails.
function tuft() {
  const pos = [],
    rgb = [],
    idx = []
  for (let j = 0; j < 4; j++) {
    const a = 1.69 * j,
      x = Math.cos(a),
      z = Math.sin(a)
    const h = 0.74 + 0.25 * Math.sin(a * 4)
    for (const [d, y, w] of [
      [0.08, 0, 0.049],
      [0.17, h * 0.56, 0.034],
      [0.45, h, 0],
    ]) {
      const k = 0.41 + 1.28 * y
      for (const s of [-1, 1]) {
        pos.push(x * d - z * w * s, y, z * d + x * w * s)
        rgb.push(k, k, k)
      }
    }
    const i = 6 * j
    idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const normals = g.attributes.normal
  for (let i = 0; i < normals.count; i++)
    normals.setY(i, Math.abs(normals.getY(i)) + 0.87)
  g.normalizeNormals()
  return g
}
export function linePaths(scene, b, shade, edge) {
  let seed = 417
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const plants = []
  for (let i = 0; i < 20500; i++) {
    // Continue beyond the bend to the southern end of the main trail.
    const extra = i >= 18600
    const x = extra ? rand() * 14 - 10 : rand() * 32 - 16,
      z = extra ? 23 + rand() * 4 : rand() * 39 - 16
    if (bankArea(x, z) > 0.25) continue
    const e = edge(x, z)
    if (e < -0.44 || e > 0.56) continue
    if (e < 0.07 && rand() < 0.26) {
      const r = 0.009 + 0.039 * rand() ** 2
      b.put(
        'bud',
        [0xaa8960, 0x806344, 0xbca888, 0x887556][i % 4],
        x,
        surface(x, z) + 0.003,
        z,
        r,
        0.26 * r,
        0.76 * r,
        0,
        rand() * 6.28,
      )
      if (r > 0.025) shade(x, z, 2.4 * r)
    }
    if (e < -0.2 || rand() > 0.57 + e) continue
    plants.push([
      x,
      surface(x, z) - 0.014,
      z,
      (0.07 + 0.18 * T.MathUtils.smoothstep(e, -0.25, 0.4)) *
        (0.54 + 0.62 * rand()),
      rand() * 6.28,
      e,
    ])
  }
  const mat = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  })
  const range = { value: 18 }
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      seconds: clock,
      breeze: wind,
      reach: range,
    })
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `#include <normal_fragment_begin>
      normal*=faceDirection;`,
    )
    shader.vertexShader =
      'uniform float seconds,breeze,reach;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      vec3 center=instanceMatrix[3].xyz;
      transformed.x+=.12*breeze*position.y*position.y*sin(seconds*1.65+center.z);
      transformed*=1.-smoothstep(reach-5.,reach,distance(center,cameraPosition));`,
      )
  }
  const m = new T.InstancedMesh(tuft(), mat, plants.length)
  const o = new T.Object3D()
  plants.forEach(([x, y, z, s, a, e], i) => {
    o.position.set(x, y, z)
    o.rotation.y = a
    o.scale.setScalar(s)
    o.updateMatrix()
    m.setMatrixAt(i, o.matrix)
    m.setColorAt(
      i,
      new T.Color(e < 0 ? 0xc6ac63 : [0x819442, 0x768834, 0x8c9733][i % 3]),
    )
  })
  m.receiveShadow = true
  m.name = 'verges'
  m.computeBoundingSphere()
  m.userData.plants = { count: plants.length, leaves: false, reach: range }
  scene.add(m)
}
