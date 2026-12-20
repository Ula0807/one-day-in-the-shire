import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { height } from './terrain.js'
import { maps } from './materials.js'
import { arc, combine, form, surface, tau } from './craft.js'
import { blade } from './botany.js'
const { sin, cos, PI } = Math

// A single continuous surface including the channels between the four beds.
// Recess its irregular outer boundary into the lawn instead of adding caps.
export function plot() {
  const pos = [],
    uv = [],
    rgb = [],
    border = [],
    indices = []
  const nx = 72,
    nz = 96
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / nz,
        k = j * (nx + 1) + i
      const x =
        11.53 + 3.28 * u + 0.037 * sin(14 * v + u) + 0.018 * cos(38 * v - 5 * u)
      const z = -1.48 - 5.75 * v + 0.055 * cos(17 * u) + 0.017 * sin(43 * u + v)
      const edge = T.MathUtils.smoothstep(
        Math.min(u, 1 - u, v, 1 - v),
        0,
        0.071,
      )
      const ridges =
        0.5 + 0.5 * cos((tau * (x - 12 - 0.018 * sin(3 * z))) / 0.78)
      const crumble =
        0.009 * sin(19 * x - 16 * z) * cos(12 * x + 21 * z) +
        0.004 * cos(k * 2.7)
      const y = height(x, z) - 0.039 + edge * (0.069 + 0.073 * ridges + crumble)
      border.push(edge)
      pos.push(x, y, z)
      uv.push((x - 12) / 1.56, z / 1.56)
      const c = new T.Color(0xf7d7b8).multiplyScalar(
        1.52 + 0.4 * ridges + 0.12 * sin(z * 6 + x),
      )
      rgb.push(...c.toArray())
      if (i && j) indices.push(k - nx - 2, k - nx - 1, k, k - nx - 2, k, k - 1)
    }
  }
  const geo = surface(pos, uv, indices, rgb)
  geo.setAttribute('edgeMix', new T.Float32BufferAttribute(border, 1))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return geo
}

// Original ribbed fruit for the plot. The leaf stalks lead to a runner at soil level.
export function squash(lobes = 10) {
  const rows = Array.from({ length: 19 }, (_, j) => {
    const t = (j * PI) / 18
    return [
      0.135 - 0.157 * cos(t) + 0.045 * cos(t) ** 15,
      0.231 * sin(t) ** 0.73,
    ]
  })
  const fruit = form(rows, 0xec872a, 72, 2, (p, c, a, t) => {
    const rib =
      (0.5 + 0.5 * cos(lobes * a + 0.21 * sin(t * PI) + 0.27 * cos(3 * a))) ** 2
    const radius = 1 - 0.103 * rib + 0.024 * sin(3 * a)
    p.x *= radius
    p.z *= radius
    p.y += 0.012 * sin(2 * a) * sin(t * PI) - 0.021 * rib * sin(t * PI) * t
    c.lerp(new T.Color(0xad4c19), 0.73 * rib).multiplyScalar(
      0.59 + 0.44 * t + 0.095 * sin(7 * a),
    )
  })
  const parts = [
    fruit,
    arc(
      [
        [0, 0.248, 0],
        [0.004, 0.314, 0],
        [0.026, 0.348, -0.01],
        [0.052, 0.366, -0.031],
      ],
      0.041,
      0x827036,
      9,
      9,
      0.48,
    ),
  ]
  for (let i = 0; i < 3; i++) {
    const a = i * 2.39 + lobes
    const point = (r) => [r * sin(a), -0.016 + 0.245 * r, r * cos(a)]
    parts.push(
      arc([[0, 0.01, 0], point(0.16), point(0.27)], 0.009, 0x6a7a34, 6, 5, 0.7),
    )
    const leaf = blade(
      0.142 + 0.053 * sin(i * 2),
      0.087,
      0.063 + 0.046 * cos(a),
      a,
      0x385728,
      0x8caa45,
      true,
    )
    parts.push(leaf.translate(...point(0.27)))
  }
  return combine(parts)
}

function readCrop(gltf) {
  const obj = gltf.scene.getObjectByName('Object_2')
  gltf.scene.updateMatrixWorld()
  // Bake only node placement. The scan retains its UVs and authored normals.
  const g = obj.geometry.applyMatrix4(obj.matrixWorld)
  g.computeBoundingBox()
  const c = g.boundingBox.getCenter(new T.Vector3())
  g.translate(-c.x, -g.boundingBox.min.y, -c.z)
  return g
}

export function plantBeds(scene, b) {
  const dirt = new T.MeshStandardMaterial({
    map: maps['farm-diff'],
    normalMap: maps['farm-nor_gl'],
    roughnessMap: maps['farm-arm'],
    normalScale: new T.Vector2(0.48, 0.48),
    roughness: 1,
    vertexColors: true,
  })
  dirt.onBeforeCompile = (shader) => {
    shader.uniforms.vergeMap = { value: maps['grass-c'] }
    shader.vertexShader =
      'attribute float edgeMix; varying float border; varying vec2 lawnUv;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    border=edgeMix;
    lawnUv=(vec2(position.x,-position.z)/80.+.5)*23.*.77;`,
      )
    shader.fragmentShader =
      'uniform sampler2D vergeMap; varying float border; varying vec2 lawnUv;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
    #include <map_fragment>
    vec3 turf=texture2D(vergeMap,lawnUv).rgb;
    diffuseColor.rgb=mix(turf*vec3(.37,.89,.32),diffuseColor.rgb,smoothstep(.36,.94,border+.28*(turf.g-.29)));`,
      )
  }
  const soil = new T.Mesh(plot(), dirt)
  soil.name = 'furrows'
  soil.receiveShadow = true
  scene.add(soil)
  const roots = []
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 10; j++) {
      const x = 12 + i * 0.78 + 0.022 * sin(i + j * 4),
        z = -2 - j * 0.52 + 0.013 * cos(3 * j + i)
      const y = height(x, z) + 0.087
      const angle = j * 2.4 + i
      if (i % 2) {
        const lobes = 9 + (j % 3)
        b.model(
          'pumpkin-' + lobes,
          () => squash(lobes),
          x,
          y,
          z,
          0.93 + 0.074 * cos(5 * j + i),
          angle,
        )
      } else {
        const root = new T.Object3D()
        root.position.set(x, y, z)
        root.rotation.y = angle
        root.scale.setScalar(2.56 + 0.17 * sin(3 * j + i))
        root.updateMatrix()
        roots.push(root.matrix)
      }
    }
  let near, far
  const loader = new GLTFLoader()
  const base = import.meta.env.BASE_URL + 'samples/'
  loader.load(base + 'cabbage.glb', (gltf) => {
    const material = gltf.scene.getObjectByName('Object_2').material
    material.roughness = 1
    material.normalScale.multiplyScalar(0.61)
    material.metalness = 0
    material.color.set(0xe3ffc9).multiplyScalar(1.03)
    const batch = (g) => {
      const mesh = new T.InstancedMesh(g, material, roots.length)
      mesh.name = 'cabbage'
      mesh.castShadow = mesh.receiveShadow = true
      roots.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
      mesh.computeBoundingSphere()
      scene.add(mesh)
      return mesh
    }
    near = batch(readCrop(gltf))
    loader.load(base + 'leaves.glb', (lod) => {
      far = batch(readCrop(lod))
      far.visible = false
    })
  })
  return (camera, quality) => {
    if (!far) return
    const full = quality.low ? 3.5 : 8
    const distance =
      camera.position.distanceTo(near.boundingSphere.center) -
      near.boundingSphere.radius
    near.visible = distance < full + (near.visible ? 0.8 : 0)
    far.visible = !near.visible
  }
}
