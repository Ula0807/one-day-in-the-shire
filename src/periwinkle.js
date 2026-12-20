import * as T from 'three'
import { clock, wind } from './materials.js'

// Poly Haven 06 and 05, followed by four small leaf meshes from 06.
// The two index ranges address the same positions, normals and UVs.
export function unpackPeriwinkle(buffer) {
  let offset = 0
  const parts = []
  while (offset < buffer.byteLength) {
    const [n, full, low] = new Uint32Array(buffer, offset, 3)
    offset += 12
    const vertices = new Float32Array(buffer, offset, 8 * n)
    offset += vertices.byteLength
    const near = new Uint16Array(buffer, offset, full)
    offset += near.byteLength
    const far = new Uint16Array(buffer, offset, low)
    offset = (offset + far.byteLength + 3) & ~3
    parts.push({ vertices, near, far })
  }
  return parts
}

let plants
export async function loadPeriwinkle() {
  const loader = new T.TextureLoader()
  const [file, map, normalMap] = await Promise.all([
    fetch(new URL('./periwinkle.bin', import.meta.url)),
    loader.loadAsync(new URL('./periwinkle.webp', import.meta.url).href),
    loader.loadAsync(new URL('./periwinkle-n.webp', import.meta.url).href),
  ])
  if (!file.ok) throw Error('Барвинок ' + file.status)
  map.colorSpace = T.SRGBColorSpace
  map.flipY = normalMap.flipY = false
  // The bark strip on branch 05 wraps across the vertical atlas seam.
  map.wrapT = normalMap.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  const material = new T.MeshLambertMaterial({
    map,
    normalMap,
    normalScale: new T.Vector2(0.42, 0.42),
    alphaTest: 0.3,
    alphaToCoverage: true,
    side: T.DoubleSide,
    vertexColors: true,
  })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { seconds: clock, breeze: wind })
    shader.vertexShader =
      'attribute float flutter; uniform float seconds,breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      transformed.x+=flutter*breeze*sin(seconds*1.56+position.x*2.31+position.y);
      transformed.y+=.42*flutter*breeze*cos(seconds*2.1+position.y*4.);`,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      normal=normalize(normal+.52*mat3(viewMatrix)*vec3(0.,1.,0.));`,
    )
  }
  plants = { parts: unpackPeriwinkle(await file.arrayBuffer()), material }
}

const X = new T.Vector3(1, 0, 0)
const Y = new T.Vector3(0, 1, 0)
const Z = new T.Vector3(0, 0, 1)

// Bake a bend along each stem once, so a box can carry upright and
// trailing branches in one draw. Turn normals with the local tangent.
export function plantingGeometry(parts, placements) {
  const xyz = [],
    normals = [],
    uv = [],
    rgb = [],
    flutter = [],
    full = [],
    low = [],
    ranges = [[0, 0]]
  const point = new T.Vector3(),
    normal = new T.Vector3()
  for (const {
    part,
    root,
    size,
    turn,
    tilt,
    roll,
    curl,
    light,
  } of placements) {
    const { vertices, near, far } = parts[part]
    const start = xyz.length / 3
    const length = part === 0 ? 0.16 : part === 1 ? 0.206 : 1
    for (let i = 0; i < vertices.length; i += 8) {
      point.fromArray(vertices, i).applyAxisAngle(Y, roll)
      normal.fromArray(vertices, i + 3).applyAxisAngle(Y, roll)
      const along = point.y / length
      const angle = curl * along
      if (curl) {
        const r = length / curl - point.z
        point.set(
          point.x,
          r * Math.sin(angle),
          length / curl - r * Math.cos(angle),
        )
        normal.applyAxisAngle(X, angle)
      }
      point
        .applyAxisAngle(X, tilt)
        .applyAxisAngle(Z, turn)
        .multiplyScalar(size)
        .add(root)
      normal.applyAxisAngle(X, tilt).applyAxisAngle(Z, turn)
      xyz.push(point.x, point.y, point.z)
      normals.push(normal.x, normal.y, normal.z)
      uv.push(vertices[i + 6], vertices[i + 7])
      const k = light * (0.68 + 0.48 * along)
      rgb.push(0.89 * k, 1.12 * k, k)
      flutter.push((part < 2 ? 0.014 : 0.006) * along)
    }
    for (const i of near) full.push(start + i)
    for (const i of far) low.push(start + i)
    ranges.push([full.length, low.length])
  }
  const geo = new T.BufferGeometry()
  for (const [name, values, n] of [
    ['position', xyz, 3],
    ['normal', normals, 3],
    ['uv', uv, 2],
    ['color', rgb, 3],
    ['flutter', flutter, 1],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(values, n))
  geo.setIndex(full.concat(low))
  geo.userData = { full: full.length, low: low.length, ranges }
  geo.setDrawRange(0, full.length)
  return geo
}

export function plantPeriwinkle(parent, placements, source = plants) {
  if (!source) return
  const geo = plantingGeometry(source.parts, placements)
  const mesh = new T.Mesh(geo, source.material)
  mesh.name = 'periwinkle'
  mesh.receiveShadow = true
  // One moving slice covers the suffix of the near list followed by the
  // prefix of the far list. Each shoot is present exactly once at any range.
  const { full, ranges } = geo.userData
  mesh.onBeforeRender = (_, world, camera) => {
    const d = parent.position.distanceTo(camera.position)
    const q = world.userData.quality
    const mid = q?.low ? 9 : q?.high ? 16 : 12
    const t = T.MathUtils.smoothstep(d, mid - 2.5, mid + 2.5)
    const [nearEnd, farEnd] = ranges[Math.round(t * (ranges.length - 1))]
    geo.setDrawRange(nearEnd, full - nearEnd + farEnd)
  }
  parent.add(mesh)
}
