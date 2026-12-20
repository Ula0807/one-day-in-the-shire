import * as T from 'three'
import { clock, wind } from './materials.js'

// A small fan of tapered blades, with the roots sunk into the turf.
function fan() {
  const xyz = [],
    rgb = [],
    normals = []
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4,
      c = Math.cos(a),
      s = Math.sin(a)
    const r = 0.024 + (0.072 * ((i * 7) % 10)) / 10
    const h = 0.55 + 0.45 * Math.sin(i * 3.1 + 1) ** 2
    for (const [side, y, light] of [
      [-0.015, 0, 0.37],
      [0.015, 0, 0.49],
      [0.01, h, 1.58],
    ]) {
      const d = r + 0.075 * y
      xyz.push(c * d - side * s, y, s * d + side * c)
      rgb.push(light, light, light * (0.67 + 0.33 * y))
      normals.push(c * 0.25, 0.96, s * 0.25)
    }
  }
  const g = new T.BufferGeometry()
  for (const [name, data] of Object.entries({
    position: xyz,
    normal: normals,
    color: rgb,
  }))
    g.setAttribute(name, new T.Float32BufferAttribute(data, 3))
  return g
}
const blades = fan()
const material = new T.MeshLambertMaterial({
  side: T.DoubleSide,
  vertexColors: true,
})
material.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, { roofClock: clock, roofWind: wind })
  shader.vertexShader =
    'attribute float reach; uniform float roofClock,roofWind;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
 vec3 root=instanceMatrix[3].xyz;
 transformed.x+=.018*roofWind*position.y*sin(roofClock*1.6+root.x+root.z*1.9);
 float d = distance(cameraPosition, (modelMatrix*vec4(root,1.)).xyz);
 transformed *= 1.-roofWind*smoothstep(reach-5.,reach,d);`,
    )
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <normal_fragment_begin>',
    `#include <normal_fragment_begin>
 normal*=faceDirection;`,
  )
}

export function roofGrass(x, y, z, angle, w, h, fitTurf, pub = false) {
  const count = Math.ceil(Math.PI * w * w * 69 * (fitTurf ? 1.09 : 1))
  const geometry = blades.clone()
  const reach = new T.InstancedBufferAttribute(new Float32Array(count), 1)
  geometry.setAttribute('reach', reach)
  const mesh = new T.InstancedMesh(geometry, material, count)
  mesh.name = 'roof-grass'
  mesh.position.set(x, y - 0.05, z)
  mesh.rotation.y = angle
  mesh.receiveShadow = true
  const up = new T.Vector3(0, 1, 0),
    normal = new T.Vector3(),
    obj = new T.Object3D()
  const deep = new T.Color(pub ? 0x56752b : 0x3d692f),
    light = new T.Color(pub ? 0xa6b84a : 0x80a949)
  // A low-discrepancy sequence lets each quality level cover the whole dome.
  for (let i = 1; i <= count; i++) {
    // Later instances have shorter ranges. Retire a tuft only after it
    // has shrunk into the permanent turf. No patch-wide visibility switch.
    reach.setX(i - 1, 28 - (10 * (i - 1)) / count)
    const v = (i * 0.7548776662) % 1,
      a = Math.PI * ((i * 0.569840291) % 1)
    const radius = Math.sqrt(1 - v * v)
    const u = radius * Math.cos(a),
      d = -radius * Math.sin(a)
    normal.set(u / w, v / h, d / w).normalize()
    obj.position.set(u * w, v * h, d * w)
    // Sample the narrow, forward-facing strip separately. Projecting
    // the dome alone misses this area beyond its front plane.
    const lip = fitTurf && i % 12 === 0
    if (lip) {
      const t = Math.PI * ((i * 0.41421356237) % 1)
      obj.position.set(w * Math.cos(t), h * Math.sin(t), 0)
      normal.set(Math.cos(t) / w, Math.sin(t) / h, 0.065).normalize()
    }
    fitTurf?.(obj.position, lip ? v : undefined)
    obj.position.addScaledVector(normal, -0.042)
    // Where the inner dome meets the back seam, blades pointing straight
    // out are seen end-on. Comb them uphill like the neighbouring turf.
    if (fitTurf && !lip)
      normal.y += 0.72 * T.MathUtils.smoothstep(-d, 0.87, 0.98)
    normal.y += 0.48 + 0.29 * Math.sin(i * 1.7)
    normal.x += 0.17 * Math.cos(i * 1.31)
    obj.quaternion.setFromUnitVectors(up, normal.normalize())
    obj.rotateY(i * 2.4)
    const patch =
      0.5 +
      0.24 * Math.sin(7 * u + 4 * d + x) +
      0.24 * Math.cos(12 * d - 5 * v + z)
    obj.scale.set(1, 0.133 + 0.145 * patch + 0.125 * ((i * 0.41421356) % 1), 1)
    obj.updateMatrix()
    mesh.setMatrixAt(i - 1, obj.matrix)
    mesh.setColorAt(
      i - 1,
      deep.clone().lerp(light, 0.68 * patch + 0.32 * ((i * 0.618034) % 1)),
    )
  }
  mesh.computeBoundingSphere()
  const center = mesh.boundingSphere.center
    .clone()
    .applyAxisAngle(up, angle)
    .add(mesh.position)
  mesh.userData.selectGrass = (camera, { density, low }) => {
    const distance = camera.position.distanceTo(center) - w
    const near = camera.position.distanceTo(center) - mesh.boundingSphere.radius
    mesh.count = low
      ? Math.ceil(
          count * density * (1 - T.MathUtils.smoothstep(distance, 3, 14)),
        )
      : Math.ceil(count * Math.min(density, Math.max(0, (28 - near) / 10)))
    mesh.visible = mesh.count > 0
  }
  return mesh
}
