import * as T from 'three'
import { windowGlass } from './roomPatterns.js'

// All three maps use the same UV layout. Each object retains its own stain.
export const walnut = 0,
  boards = 1,
  beam = 2,
  split = 3,
  lime = 4,
  steel = 5
export const joinery = new T.MeshStandardMaterial({
  roughness: 0.92,
  color: new T.Color().setScalar(1.58),
})
export const fittings = new T.MeshStandardMaterial({
  roughness: 0.63,
  metalness: 0.48,
  color: new T.Color().setScalar(2.1),
})
export const carved = joinery.clone()
carved.vertexColors = true
// Metal rivets and wood can be drawn together on a single prop.
carved.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <metalnessmap_fragment>',
    `#include <metalnessmap_fragment>
  if(vMapUv.x > .66667 && vMapUv.y < .5){
    metalnessFactor=.46;
    roughnessFactor=max(.28,roughnessFactor*.67);
  }`,
  )
}
export async function loadFinishes() {
  const loader = new T.TextureLoader()
  const [map, normalMap, roughnessMap] = await Promise.all([
    loader.loadAsync(new URL('./finish-c.webp', import.meta.url).href),
    loader.loadAsync(new URL('./finish-n.webp', import.meta.url).href),
    loader.loadAsync(new URL('./finish-r.webp', import.meta.url).href),
  ])
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  for (const m of [joinery, carved, fittings]) {
    Object.assign(m, { map, normalMap, roughnessMap })
    m.normalScale.setScalar(m === fittings ? 0.38 : 0.62)
    m.needsUpdate = true
  }
}

export function paintUV(uv, i, tile, u, v) {
  const inset = (n) => 0.014 + 0.972 * T.MathUtils.clamp(n, 0, 1)
  uv.setXY(i, ((tile % 3) + inset(u)) / 3, ((tile < 3 ? 1 : 0) + inset(v)) / 2)
}

// Orient along the local length of each board or the circumference of a ring.
export function wrap(geo, tile, swap = false, span = 1, offset = 0) {
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    paintUV(
      uv,
      i,
      tile,
      swap ? offset + span * v : u,
      swap ? u : offset + span * v,
    )
  }
  return geo
}
const cache = new WeakMap()
export function finishedShape(source, shape, inside) {
  const options = {
    box: [walnut, false, 0.32, 0.24],
    log: inside ? [beam, true, 0.12, 0.43] : [split, false, 0.98, 0.01],
    masonry: [lime, false, 0.37, 0.27],
    arch: [beam, false, 0.13, 0.42],
    ring: [walnut, false, 0.2, 0.6],
    // The curved timber under the turf uses the torus' arc-length coordinate.
    sod: [walnut, false, 0.31, 0.16],
    door: [boards],
    plank: inside ? [boards, true, 0.078, 0.405] : [walnut],
    stone: [lime],
    iron: [steel],
    band: [steel],
    rim: [steel],
    knob: [steel],
    hoop: [steel],
    trim: [steel],
    post: [walnut, true],
    cask: [boards],
  }[shape]
  if (!options) return source
  if (!cache.has(source)) cache.set(source, new Map())
  const sets = cache.get(source),
    key = options.join(',')
  if (!sets.has(key)) sets.set(key, wrap(source.clone(), ...options))
  return sets.get(key)
}

// The reflected hills shift as the camera moves. Keep night lighting driven
// by the same emissive channel as the village lamps.
export function glazing(inside = false) {
  const mat = inside
    ? new T.MeshBasicMaterial({ map: windowGlass() })
    : new T.MeshPhongMaterial({
        map: windowGlass(),
        shininess: 54,
        specular: 0xefd6a4,
        emissive: 0x5c300e,
      })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 paneEye;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
 vec3 eyeDir=normalize(-mvPosition.xyz);
 mat3 basis=mat3(modelViewMatrix)*mat3(instanceMatrix);
 paneEye=vec3(dot(eyeDir,normalize(basis[0])),dot(eyeDir,normalize(basis[1])),dot(eyeDir,normalize(basis[2])));`,
      )
    shader.fragmentShader =
      'varying vec3 paneEye;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
 vec2 p=vMapUv-.5;
 vec2 sampleAt=.5+p*.74+paneEye.xy*.12;
 vec3 landscape=texture2D(map,sampleAt).rgb;
 float rim=1.-smoothstep(.39,.5,length(p));
 float streak=abs(p.x+.42*p.y-.155+paneEye.x*.4);
 float shine=.33*(1.-smoothstep(.0,.032,streak))+.14*(1.-smoothstep(.0,.013,abs(streak-.067)));
 diffuseColor.rgb*=mix(vec3(1.,.51,.19),landscape,${inside ? '1.' : '.56'})*(.58+.42*rim);
 diffuseColor.rgb+=shine*vec3(.85,.94,1.)*rim;`,
      )
    if (!inside) {
      // Keep the frame shadow and reflection visible as the lamps warm up.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float glassLight = .43 + .35*landscape.g + .13*p.y;
        totalEmissiveRadiance *= glassLight * (.42 + .58*rim);
        totalEmissiveRadiance += emissive.r * shine * vec3(.34,.51,.56);`,
      )
    }
  }
  return mat
}
