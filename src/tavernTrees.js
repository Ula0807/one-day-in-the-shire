import * as T from 'three'
import { maps } from './materials.js'
import { height } from './terrain.js'

const { sin, cos, exp, PI } = Math
const tau = PI * 2

// EZ-Tree stores each limb as strips of indexed quads. Each ring has a
// duplicated closing vertex. Follow the strips instead of projecting wood
// across the whole scene, so the grain turns with each branch.
function unwrap(geo) {
  const pos = geo.attributes.position,
    uv = geo.attributes.uv
  const idx = geo.index.array,
    seams = [],
    trunk = []
  let previous,
    distance = 0
  for (let i = 0; i < idx.length; ) {
    let end = i + 6
    while (end < idx.length && idx[end - 4] === idx[end]) end += 6
    const n = (end - i) / 6
    const ring = (side) => {
      const ids = []
      for (let j = i; j < end; j += 6) ids.push(idx[j + side])
      ids.push(idx[end - 4 + side * 3])
      const center = new T.Vector3()
      for (let j = 0; j < n; j++)
        center.add(new T.Vector3().fromBufferAttribute(pos, ids[j]))
      center.divideScalar(n)
      return { ids, center }
    }
    const a = ring(0),
      b = ring(1)
    function paint(row, v) {
      const ids = row.ids
      for (let j = 0; j <= n; j++) uv.setXY(ids[j], j / n, v)
      seams.push([ids[0], ids[n]])
    }
    const start = !previous || a.ids[0] !== previous.ids[0]
    if (start) {
      distance = 0
      paint(a, 0)
    }
    distance += a.center.distanceTo(b.center)
    paint(b, distance * 0.79)
    if (i === 0 || trunk.at(-1)?.ids[0] === a.ids[0]) {
      if (!i) trunk.push(a)
      trunk.push({ ...b, end })
    }
    previous = b
    i = end
  }
  return { seams, trunk }
}

export function shapeTree(geo, x, z, tips, species) {
  const { seams, trunk } = unwrap(geo)
  const { position, uv } = geo.attributes
  const points = Array.from(position.array),
    coords = Array.from(uv.array)
  const join = trunk.find((row) => row.center.y >= (species === 2 ? 0.9 : 2))
  if (!join) throw Error('Нет верхнего кольца ствола у таверны')
  const indices = Array.from(geo.index.array.subarray(join.end))
  const seed = [1.71, 4.52, 2.26][species]
  const foot = height(x, z) - 0.09
  const ground = (u, w) => height(x + u, z + w) - foot
  const shade = []
  // Red channel controls the amount of moss. Green carries ambient shading.
  for (let i = 0; i < position.count; i++) shade.push(0, 1, 1)
  function vertex(p, u, v, moss, light) {
    points.push(...p)
    coords.push(u, v)
    shade.push(moss, light, 1)
  }
  function strip(sides, rows, make) {
    for (let i = 0; i < rows; i++) {
      const first = points.length / 3
      for (let j = 0; j <= sides; j++) {
        make(i, j / sides)
        if (i && j) {
          const c = first + j,
            a = c - sides - 1
          indices.push(a - 1, c - 1, a, a, c - 1, c)
        }
      }
      seams.push([first, first + sides])
    }
  }

  // Buttresses are part of the trunk. As the rings approach the terrain,
  // the ridges curl out into low roots and terminate just below the slope.
  const sides = join.ids.length - 1,
    steps = species === 2 ? 3 : 5
  const ring = join.ids.map((id) =>
    new T.Vector3().fromBufferAttribute(position, id),
  )
  const radius = ring[0].distanceTo(join.center)
  const levels = [
    -0.15, -0.03, 0.024, 0.07, 0.14, 0.23, 0.37, 0.56, 0.78, 1.05, 1.38, 1.74,
  ].filter((h) => h < join.center.y - 0.15)
  levels.push(join.center.y)
  strip(sides * steps, levels.length, (row, u) => {
    const y = levels[row],
      t = y / join.center.y
    const k = Math.min(sides - 1, Math.floor(u * sides))
    const edge = ring[k].clone().lerp(ring[k + 1], u * sides - k)
    const dir = edge.clone().sub(join.center)
    dir.y = 0
    dir.normalize()
    const a = Math.atan2(dir.z, dir.x),
      h = Math.max(0, y)
    const wave =
      a * (species === 1 ? 6 : 5) +
      seed +
      0.59 * sin(a * 3 + seed) +
      0.68 * sin(h * 3.1)
    const ridge = (0.5 + 0.5 * cos(wave)) ** 4
    const spread = 0.45 + 0.21 * cos(a * 3 + seed) + 0.09 * sin(2 * a)
    const swell =
      0.12 * exp(-h * 2.7) +
      ridge * (spread * exp(-h * 8.6) + 0.093 * exp(-h * 1.7))
    const r =
      radius +
      0.103 * (1 - t) +
      swell +
      0.021 * sin(a * 8 + 1.5 * h) +
      0.014 * sin(a * 3 - h)
    const p = dir.multiplyScalar(r)
    p.x += join.center.x * t + 0.052 * sin(t * 5 + seed) * sin(t * PI)
    p.z += join.center.z * t + 0.063 * sin(t * 5) * sin(t * PI)
    p.y = y + ground(p.x, p.z) * exp(-h * 3)
    p.lerp(edge, T.MathUtils.smoothstep(t, 0.69, 1))
    const damp =
      0.94 + 0.3 * sin(3 * a + seed) + 0.21 * cos(7 * a + 0.9) - 1.12 * h
    vertex(
      p,
      u,
      (y - swell * 0.8 * (1 - t)) * 0.79,
      Math.max(0, damp),
      0.65 + 0.35 * Math.min(1, h * 2.6 + ridge * 0.42),
    )
  })

  // A fork reaches from the bare lower trunk into real leaf clusters.
  if (species !== 2) {
    for (const sign of [-1, 1]) {
      const candidates = tips.filter(([u, h]) => u * sign > 0.92 && h > 3.1)
      if (!candidates.length) continue
      const tip = new T.Vector3(
        ...candidates.reduce((a, b) => (a[1] < b[1] ? a : b)),
      )
      const root = join.center.clone()
      root.y -= sign > 0 ? 0.06 : 0.32
      const path = new T.CatmullRomCurve3([
        root,
        root.clone().add(new T.Vector3(sign * 0.32, 0.26, 0.075)),
        root
          .clone()
          .lerp(tip, 0.52)
          .add(new T.Vector3(0.08, 0.14, -0.12)),
        tip,
      ])
      const frames = path.computeFrenetFrames(7, false)
      strip(7, 8, (i, u) => {
        const t = i / 7,
          r = 0.014 + 0.13 * (1 - t) ** 1.56
        const p = path.getPointAt(t)
        p.addScaledVector(frames.normals[i], r * cos(tau * u))
        p.addScaledVector(frames.binormals[i], -r * sin(tau * u))
        vertex(p, u, t * path.getLength() * 0.85, 0, 0.81 + 0.19 * t)
      })
    }
  }
  const result = new T.BufferGeometry()
  result.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  result.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  result.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  result.setIndex(indices)
  result.computeVertexNormals()
  const normal = result.attributes.normal
  for (const [a, b] of seams) {
    const n = new T.Vector3()
      .fromBufferAttribute(normal, a)
      .add(new T.Vector3().fromBufferAttribute(normal, b))
      .normalize()
    normal.setXYZ(a, ...n)
    normal.setXYZ(b, ...n)
  }
  result.computeBoundingBox()
  return result
}

export function treeMaterials() {
  const common = { map: maps['bark-c'], vertexColors: true }
  const regular = new T.MeshStandardMaterial({
    ...common,
    roughness: 0.94,
    normalMap: maps['bark-n'],
    normalScale: new T.Vector2(0.82, 0.82),
  })
  const light = new T.MeshLambertMaterial(common)
  for (const mat of [regular, light]) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.mossMap = { value: maps['grass-c'] }
      shader.fragmentShader =
        'uniform sampler2D mossMap;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          vec3 grain=diffuseColor.rgb;
          vec3 bark=grain*vec3(1.76,1.57,1.39);
          vec3 fibre=texture2D(mossMap,vMapUv*1.58).rgb;
          if(vColor.r>.01){
            float cover=smoothstep(.55,.93,vColor.r+1.95*fibre.g-.83*grain.r);
            vec3 moss=vec3(.18,.26,.037)*(.31+fibre.g*3.5+grain.r*.94);
            bark=mix(bark,moss,cover*.91);
          }
          diffuseColor.rgb=bark*vColor.g;
        `,
        )
    }
  }
  return { regular, light }
}
