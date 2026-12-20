import { loadAccents } from './gardenAccents.js'
import { loadFinishes } from './finishes.js'
import { loadCraft } from './craft.js'
import * as T from 'three'
export const maps = {}
export const clock = { value: 0 }
export const wind = { value: 1 }

export async function loadMaterials() {
  loadCraft()
  const loader = new T.TextureLoader()
  const detail = [
    'velour_velvet',
    'poly_wool_herringbone',
    'rough_linen',
    'wool_boucle',
    'quatrefoil_jacquard_fabric',
    'lichen_rock',
  ]
  const keys = [
    ...detail,
    'grass-c',
    'earth-c',
    'farm-diff',
    'farm-arm',
    'farm-nor_gl',
    'earth-n',
    'bark-c',
    'bark-n',
    'wall-c',
    'wall-n',
    'stone-c',
    'stone-n',
    'brick-c',
    'plants',
    'ulyana',
    'friends',
    'brown_leather',
  ]
  await Promise.all([
    loadFinishes(),
    loadAccents().then((models) => {
      maps.accents = models
    }),
    new FontFace(
      'Marck',
      'url(' + import.meta.env.BASE_URL + 'type/MarckScript-Regular.ttf)',
    )
      .load()
      .then((face) => document.fonts.add(face))
      .catch(() => {}),
    ...keys.map(async (key) => {
      const tex = await loader.loadAsync(
        import.meta.env.BASE_URL + 'materials/' + key + '.webp',
      )
      if (
        detail.includes(key) ||
        key.endsWith('-c') ||
        key === 'farm-diff' ||
        key === 'plants' ||
        key === 'ulyana' ||
        key === 'friends'
      )
        tex.colorSpace = T.SRGBColorSpace
      tex.wrapS = tex.wrapT = T.RepeatWrapping
      if (key.startsWith('wall')) tex.repeat.set(3, 3)
      if (key === 'brick-c') tex.repeat.set(0.43, 1)
      maps[key] = tex
    }),
  ])
}
export function surfaces() {
  const surface = (name, brightness, strength = 0.55) =>
    new T.MeshStandardMaterial({
      color: new T.Color().setScalar(brightness),
      map: maps[name + '-c'],
      normalMap: maps[name + '-n'] || null,
      normalScale: new T.Vector2(strength, strength),
      roughness: 0.91,
    })
  const bark = surface('bark', 1.45)
  const wall = surface('wall', 4.2, 1.15)
  const stone = surface('stone', 1.45)
  const roof = surface('grass', 2.45)
  if (roof.map) {
    roof.map = roof.map.clone()
    roof.map.repeat.set(3.5, 1.75)
    roof.map.needsUpdate = true
  }
  const brick = surface('brick', 1.22)
  return { bark, wall, stone, roof, brick }
}

// The canvas stores path coverage in red, local shade in green and meadow variation in blue.
export function soil(mask, trails) {
  const material = new T.MeshStandardMaterial({
    map: mask,
    roughness: 1,
    normalMap: maps['earth-n'],
    normalScale: new T.Vector2(0.29, 0.29),
  })
  maps['earth-n'].repeat.set(23, 23)
  material.onBeforeCompile = (shader) => {
    shader.uniforms.trails = { value: trails }
    shader.uniforms.grassTile = { value: maps['grass-c'] }
    shader.uniforms.earthTile = { value: maps['earth-c'] }
    shader.fragmentShader =
      'uniform sampler2D grassTile, earthTile, trails;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
    vec2 uv0=vMapUv*23.;
    vec3 earth=texture2D(earthTile,uv0).rgb;
    vec3 lawn=texture2D(grassTile,uv0*.77).rgb;
    vec3 mask=texture2D(map,vMapUv+(earth.rg-.17)*.009).rgb;
    vec2 p=vec2(vMapUv.x-.5,.5-vMapUv.y)*80.;
    float bank=1.-smoothstep(.77,1.,length((p-vec2(5.22,3.13))/vec2(3.18,3.54)));
    float signedEdge=(texture2D(trails,vec2(vMapUv.x,1.-vMapUv.y)).r*255.-128.)/160.;
    {
      float t=p.x-1., q=max(0.,p.x-3.);
      float trail=1.+.18*t+.05*t*t+.055*q*q;
      float edge=mix(signedEdge,abs(p.y-trail)/length(vec2(1.,.18+.1*t+.11*q))-.63,bank)+.08*sin(p.x*5.+p.y*2.)+.045*sin(p.y*9.-p.x*3.);
      vec3 fine=texture2D(earthTile,uv0*2.13).rgb;
      float speckle=(fine.r-.19)*.75+(lawn.g-.15)*.64;
      float line=edge-speckle+.04*sin(p.y*18.+p.x*13.);
      float grass=smoothstep(-.33,.26,line);
      float damp=1.-smoothstep(3.7,4.47,length(p-vec2(10.,4.))+speckle);
      vec3 dirt=mix(earth,fine,.37)*vec3(1.71,1.47,1.25)+vec3(.075,.049,.027);
      vec3 verge=mix(vec3(.94,.94,.33),vec3(.54,.91,.26),smoothstep(-.1,.38,line));
      float worn=1.-smoothstep(.018,.19,abs(edge+.31+speckle*.21));
      vec3 clay=dirt*mix(1.05,.51,smoothstep(-.51,.1,line))*(1.+worn*.12);
      clay*=.86+fine.g*.94;
      vec3 ground=mix(clay,lawn*verge+vec3(.013,.029,.006),grass);
      ground=mix(ground,dirt*vec3(.39,.42,.33),damp*.96);
      vec3 meadow=lawn*mix(vec3(.32,.68,.23),vec3(.85,1.24,.32),mask.b);
      float blend=max(max(bank,damp),1.-smoothstep(.26,.7,signedEdge));
      diffuseColor.rgb=mix(meadow,ground,blend)*mask.g;
    }
   `,
      )
  }
  return material
}
