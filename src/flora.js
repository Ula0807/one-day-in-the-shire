import { meadow } from './meadow.js'
import { addWood, groveGeometry, growth } from './groves.js'
import { oak } from './oak.js'
import * as T from 'three'
import { maps, wind, clock } from './materials.js'
import { height } from './terrain.js'

// Six cutouts share one atlas. Each patch is instanced, with coarse distance culling.
export function flora(scene, b, atlas = maps.plants, roof = false) {
  const { rand, pick, stick, put } = b
  const blades = meadow(scene, roof)
  const patches = new Map(),
    dummy = new T.Object3D()
  const mat = new T.MeshLambertMaterial({
    map: atlas,
    alphaTest: 0.31,
    alphaToCoverage: true,
    side: T.DoubleSide,
  })
  const reach = { value: 18 }
  // Only the leafy outline writes to the depth buffer.
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = wind
    shader.uniforms.reach = reach
    shader.uniforms.detailRadius = blades.reach
    shader.uniforms.seconds = clock
    shader.vertexShader =
      'uniform float breeze,seconds,reach,detailRadius; attribute vec2 offsetUV;\n' +
      shader.vertexShader
        .replace(
          '#include <uv_vertex>',
          '#include <uv_vertex>\n vMapUv=offsetUV+(uv*.984+.008)/vec2(3.,2.);',
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
      vec3 origin=instanceMatrix[3].xyz;
      bool crown = offsetUV.x<.1 && offsetUV.y>.4;
      if(!crown){
        float dist=length(cameraPosition-origin);
        transformed*=1.-smoothstep(reach-4.,reach,dist);
        if(offsetUV.y>.4 && offsetUV.x>.25 && offsetUV.x<.5)
          transformed*=smoothstep(detailRadius-3.,detailRadius-1.,dist);
      }
      transformed.x+=(crown?.009:.04)*breeze*uv.y*sin(seconds*1.4+origin.x*.83+origin.z*.42);
    `,
        )
    // Fade cutouts immediately in front of the lens when orbiting under a tree.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
    diffuseColor.a*=smoothstep(.45,1.42,1./gl_FragCoord.w);
    `,
    )
    // Thin leaves transmit light on both sides.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `#include <normal_fragment_begin>
   normal=normalize(normal*faceDirection);
  `,
    )
  }
  function spray(
    tile,
    x,
    y,
    z,
    w,
    h,
    tint,
    angle = rand() * 6.28,
    tilt = 0,
    extra = false,
    onRoof = false,
  ) {
    if (
      tile &&
      (Math.hypot(x + 5.84, z - 12.06) < 0.39 ||
        Math.hypot(x - 18.4, z + 11.27) < 0.26)
    )
      return
    if (tile && x > 11.45 && x < 14.91 && z > -7.25 && z < -1.42) return
    const group = tile === 0 ? 'canopy' : 'meadow'
    const key =
      atlas === maps.plants
        ? group + ':' + Math.floor(x / 10) + ':' + Math.floor(z / 10)
        : group + ':tavern'
    if (!patches.has(key)) patches.set(key, [])
    dummy.rotation.set(tilt, angle, 0, 'YXZ')
    dummy.scale.set(w, h, 1)
    dummy.position.set(x, y, z)
    dummy.updateMatrix()
    patches
      .get(key)
      .push([dummy.matrix.clone(), new T.Color(tint), tile, extra, onRoof])
  }
  function tuft(tile, x, y, z, w, h, color = 0xffffff) {
    const a = rand() * 3.14
    for (let j = 0; j < 2; j++)
      spray(tile, x, y, z, w, h, color, a + j * 1.57, 0.14)
  }
  function crown(x, y, z, w, h, color) {
    const a = rand() * 3
    // Keep two intersecting planes attached at the tip of each branch.
    for (let j = 0; j < 3; j++) {
      const angle = a + j * 1.047,
        tilt = (j - 1) * 0.52
      const offset = 0.5 * h * Math.sin(tilt)
      spray(
        0,
        x - offset * Math.sin(angle),
        y - 0.5 * h * Math.cos(tilt),
        z - offset * Math.cos(angle),
        w,
        h,
        color,
        angle,
        tilt,
        j === 2,
      )
    }
  }
  let grove
  // Preserve the landscape seed for trees removed or supplied by the tavern.
  function skipTree(x, z, apple) {
    const n = Math.hypot(x, z) > 25 ? 6 : 11
    // palette, random top, four draws per branch and three per fruit
    const draws = apple ? 1 + n * 13 : 2 + n * 4
    for (let i = 0; i < draws; i++) rand()
  }
  function tree(x, z, s, apple = false, lean = 0) {
    const y = height(x, z),
      far = Math.hypot(x, z) > 25
    const wood = 0xf5dfc2
    const palette = pick([
      [0x8cbe87, 0xb7d596, 0xd7e993],
      [0x9ca16c, 0xc0c97c, 0xffed96],
      [0x79a599, 0xacc896, 0xd8e3b1],
    ])
    const extra = growth(x, z, apple)
    const lift =
      (apple
        ? 0.68 + 0.1 * Math.sin(x + z)
        : 0.93 + 0.18 * Math.cos(3 * x + z) + Math.max(0, 1 - s)) +
      (lean ? 0 : extra.lift)
    const tips = [],
      limbs = []
    const base = [x, y - 0.16, z],
      fork = [x + (0.14 - lean * 0.55) * s, y + lift + s * 1.48, z + 0.03]
    const top = apple
      ? extra.top
      : 3.72 + rand() * 1.32 + (lean ? 0 : extra.top)
    const n = far ? 6 : 11
    for (let i = 0; i < n; i++) {
      const t = i * 2.4 + x,
        level = i / n,
        d = (apple ? 1.16 : 1) * s * (1.15 + rand() * 0.63) * (1 - level * 0.64)
      // Let the quest oak spread out over the pond, clear of the short camera boom.
      const u = x + Math.sin(t) * d - lean * s * 2.48,
        v = z + Math.cos(t) * d,
        h = y + lift + s * (2.25 + level * (top - 2) + 0.55 * rand())
      const elbow = [
        x + (u - x) * 0.49 - lean * 0.21,
        y + lift + s * (1.7 + level * (apple ? 1.26 : 1.58)),
        z + (v - z) * 0.64,
      ]
      if (lean) tips.push(new T.Vector3(u, h, v))
      else
        limbs.push({
          elbow: new T.Vector3(...elbow),
          tip: new T.Vector3(u, h, v),
        })
      const size = (1.74 + rand() * 0.84) * s
      crown(
        u,
        h,
        v,
        size * (far ? 1.09 : 1),
        size * (apple ? 0.79 : lean ? 0.93 : 1.11),
        palette[level < 0.26 ? 0 : level < 0.68 ? 1 : 2],
      )
      if (apple) {
        for (let j = 0; j < 3; j++) {
          // Keep the original fruit count and seeded variation. The model
          // includes its own short stem, ending at (0.18, 1.34, 0.04).
          const f = 0.24 + j * 0.255 + rand() * 0.1
          const radius = 0.068 + rand() * 0.04
          const ax = T.MathUtils.lerp(elbow[0], u, f),
            az = T.MathUtils.lerp(elbow[2], v, f)
          const ay = T.MathUtils.lerp(elbow[1], h, f)
          const a = t + 1.9 * j,
            dx = 0.19 * Math.sin(a),
            dz = 0.19 * Math.cos(a)
          stick(
            wood,
            [ax, ay, az],
            [ax + dx, ay - 0.058, az + dz],
            0.034,
            'limb',
          )
          put(
            'apple',
            pick([0xe24b2c, 0xb51b0c, 0xe57129]),
            ax + dx - 0.18 * radius,
            ay - 0.058 - 1.31 * radius,
            az + dz - 0.04 * radius,
            radius,
          )
          put(
            'bud',
            0x719233,
            ax + dx + 0.056,
            ay - 0.092,
            az + dz,
            0.088,
            0.021,
            0.044,
            0,
            a,
            0.48,
          )
        }
      }
    }
    if (lean) {
      addWood(scene, oak(base, fork, tips), 'oak')
    } else {
      grove ??= groveGeometry()
      grove.grow(x, z, s, apple, far, limbs)
    }
  }
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    map: atlas,
    alphaTest: 0.43,
    side: T.DoubleSide,
  })
  depth.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 offsetUV;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\n vMapUv=offsetUV+(uv*.984+.008)/vec2(3.,2.);',
      )
  }
  function finish(retiredTile) {
    if (grove) addWood(scene, grove.finish(), 'groves')
    for (const [key, patch] of patches) {
      // Shuffle before thinning so every species survives on low.
      for (let i = patch.length - 1; i > 0; i--) {
        const k = Math.floor(rand() * (i + 1))
        ;[patch[i], patch[k]] = [patch[k], patch[i]]
      }
      // Keep seeded rotations and the relative order of the surviving plants.
      const items =
        retiredTile === undefined
          ? patch
          : patch.filter((item) => item[2] !== retiredTile)
      if (!items.length) continue
      const leaves = key.startsWith('canopy')
      const geo = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0)
      const uv = new T.InstancedBufferAttribute(
        new Float32Array(items.length * 2),
        2,
      )
      geo.setAttribute('offsetUV', uv)
      for (let i = 0; i < 4; i++) geo.attributes.normal.setXYZ(i, 0, 0.98, 0.18)
      const mesh = new T.InstancedMesh(geo, mat, items.length)
      if (leaves) items.sort((a, b) => Number(a[3]) - Number(b[3]))
      if (!leaves) blades.add(items)
      const core = items.filter((item) => !item[3]).length
      items.forEach(([matrix, col, tile], i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, col)
        uv.setXY(i, (tile % 3) / 3, tile < 3 ? 0.5 : 0)
      })
      mesh.customDepthMaterial = depth
      mesh.castShadow = leaves
      mesh.receiveShadow = true
      mesh.name = key
      mesh.computeBoundingSphere()
      // Include wind displacement so an edge plant cannot be culled early.
      mesh.boundingSphere.radius += 0.2
      mesh.userData.plants = { count: items.length, core, leaves, reach }
      scene.add(mesh)
    }
    blades.finish()
    patches.clear()
  }
  return { tree, skipTree, tuft, spray, crown, finish }
}
