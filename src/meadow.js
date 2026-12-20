import * as T from 'three'
import { clock, wind } from './materials.js'

// Four curved blades rise above a loose ring of shorter shoots.
export function meadowTuft() {
  const pos = [],
    rgb = [],
    idx = []
  for (let i = 0; i < 13; i++) {
    const a = 2.4 * i,
      x = Math.cos(a),
      z = Math.sin(a)
    const h = [
      1, 0.72, 0.92, 0.6, 0.81, 0.53, 0.58, 0.77, 0.51, 0.36, 0.63, 0.54, 0.41,
    ][i]
    const root = i < 4 ? 0.06 : 0.12 + 0.21 * Math.abs(Math.sin(3.72 * i))
    const lean = root + 0.38 - 0.25 * h
    const base = pos.length / 3
    function point(d, y, w, k) {
      pos.push(x * d - z * w, y, z * d + x * w)
      rgb.push(k, k, k * (0.72 + 0.28 * y))
    }
    point(root, 0, -0.016, 0.46)
    point(root, 0, 0.016, 0.35)
    if (i < 4) {
      point(root + 0.057, 0.57 * h, -0.012, 1.03)
      point(root + 0.057, 0.57 * h, 0.012, 1.23)
      idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3)
    }
    const tip = pos.length / 3
    point(lean, h, 0, 1.86)
    idx.push(tip - 2, tip - 1, tip)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.attributes.normal.array.forEach((v, i, arr) => {
    if (i % 3 === 1) arr[i] = Math.abs(v) + 1.02
  })
  geo.normalizeNormals()
  geo.computeBoundingSphere()
  return geo
}

// Store clumps in the same shuffled order as the distant grass, including
// the house roofs. Lower quality keeps the same subset at both distances.
export function meadow(scene, roof = false) {
  const reach = { value: 9 }
  const patches = []
  function add(items) {
    const roots = []
    for (let i = 0; i < items.length; i++) {
      const [m, , tile, , onRoof] = items[i]
      if (tile !== 1) continue
      const e = m.elements,
        x = e[12],
        z = e[14]
      const w = Math.hypot(e[0], e[2]),
        h = Math.hypot(e[4], e[5], e[6])
      const angle = Math.atan2(-e[2], e[0])
      const matrix = new T.Matrix4().makeRotationY(angle)
      matrix.scale(new T.Vector3(w, h, w)).setPosition(x, e[13], z)
      const sun =
        0.5 + 0.24 * Math.sin(x * 2.7 + z) + 0.26 * Math.sin(z * 4.3 - x)
      const tint = onRoof
        ? new T.Color(0x456d32).lerp(new T.Color(0x82a74b), sun)
        : new T.Color(0x6a822c).lerp(new T.Color(0xb6b651), sun)
      roots.push({ x, z, matrix, tint, index: i })
    }
    if (roots.length) patches.push({ roots, total: items.length })
  }
  function finish() {
    const capacity = patches.reduce((n, p) => n + p.roots.length, 0)
    if (!capacity) return
    const mat = new T.MeshLambertMaterial({
      side: T.DoubleSide,
      vertexColors: true,
    })
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        seconds: clock,
        breeze: wind,
        detailRadius: reach,
      })
      shader.vertexShader =
        'uniform float seconds,breeze,detailRadius;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        vec3 root=instanceMatrix[3].xyz;
        float phase=seconds*1.65+root.z*2.35+root.x*.94;
        transformed.x+=.056*breeze*position.y*position.y*sin(phase);
        transformed*=1.-smoothstep(detailRadius-2.,detailRadius,distance(root,cameraPosition));`,
        )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
        normal*=faceDirection;`,
      )
    }
    const mesh = new T.InstancedMesh(meadowTuft(), mat, capacity)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.instanceColor = new T.InstancedBufferAttribute(
      new Float32Array(3 * capacity),
      3,
    ).setUsage(T.DynamicDrawUsage)
    mesh.name = 'meadow-blades'
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.count = 0
    let cx, cy, cz, lastDensity, lastAspect
    const direction = new T.Vector3(),
      facing = new T.Vector3()
    const projection = new T.Matrix4(),
      frustum = new T.Frustum()
    const point = new T.Vector3()
    mesh.userData.selectGrass = (camera, quality) => {
      const { position, aspect } = camera
      camera.getWorldDirection(direction)
      const x = Math.round(position.x),
        z = Math.round(position.z)
      const { density, high, low } = quality
      if (
        x === cx &&
        Math.round(position.y) === cy &&
        z === cz &&
        lastDensity === density &&
        lastAspect === aspect &&
        direction.dot(facing) > 0.99
      )
        return
      facing.copy(direction)
      lastAspect = aspect
      frustum.setFromProjectionMatrix(
        projection.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      )
      cy = Math.round(position.y)
      cx = x
      cz = z
      lastDensity = density
      reach.value = low ? 6.5 : roof ? (high ? 19 : 16) : high ? 9 : 8
      // The grid centre moves by at most sqrt(0.5) from the camera.
      // Cells change only after all outgoing shoots have faded.
      const limit = (reach.value + 0.75) ** 2
      // Allow two metres for camera motion within the cell, plus a
      // turning margin and the full height of individual blades.
      const bounds = new T.Sphere(point, 3.9 + reach.value * 0.15)
      let n = 0
      for (const { roots, total } of patches) {
        const keep = Math.ceil(total * density)
        for (const root of roots) {
          if (root.index >= keep) break
          if ((root.x - x) ** 2 + (root.z - z) ** 2 > limit) continue
          point.setFromMatrixPosition(root.matrix)
          if (!frustum.intersectsSphere(bounds)) continue
          mesh.setMatrixAt(n, root.matrix)
          mesh.setColorAt(n++, root.tint)
        }
      }
      mesh.count = n
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
        attr.clearUpdateRanges()
        if (n) attr.addUpdateRange(0, n * attr.itemSize)
        attr.needsUpdate = true
      }
    }
    scene.add(mesh)
  }
  return { reach, add, finish }
}
