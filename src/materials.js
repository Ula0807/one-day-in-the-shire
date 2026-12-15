import { loadCraft } from './craft.js'
import * as T from 'three'
export const maps = {}
export const clock = { value: 0 }
export const wind = { value: 1 }

export async function loadMaterials() {
  loadCraft()
  const loader = new T.TextureLoader()
  const keys = [
    'grass-c',
    'earth-c',
    'earth-n',
    'bark-c',
    'bark-n',
    'wood-c',
    'wood-n',
    'wood-r',
    'wood-a',
    'wall-c',
    'wall-n',
    'stone-c',
    'stone-n',
    'brick-c',
    'plants',
    'ulyana',
    'friends',
  ]
  await Promise.all(
    keys.map(async (key) => {
      const tex = await loader.loadAsync(
        import.meta.env.BASE_URL + 'materials/' + key + '.webp',
      )
      if (
        key.endsWith('-c') ||
        key === 'plants' ||
        key === 'ulyana' ||
        key === 'friends'
      )
        tex.colorSpace = T.SRGBColorSpace
      tex.wrapS = tex.wrapT = T.RepeatWrapping
      if (key.startsWith('wood')) {
        tex.center.set(0.5, 0.5)
        tex.rotation = Math.PI / 2
      }
      if (key.startsWith('wall')) tex.repeat.set(3, 3)
      if (key === 'brick-c') tex.repeat.set(0.43, 1)
      maps[key] = tex
    }),
  )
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
  const wood = surface('wood', 2.45)
  wood.roughnessMap = maps['wood-r']
  wood.aoMap = maps['wood-a']
  wood.aoMapIntensity = 0.65
  const bark = surface('bark', 1.45)
  const wall = surface('wall', 4.2, 1.15)
  const stone = surface('stone', 1.45)
  const metal = new T.MeshStandardMaterial({ metalness: 0.48, roughness: 0.36 })
  const roof = surface('grass', 1.65)
  const brick = surface('brick', 1.22)
  return { wood, bark, wall, stone, metal, roof, brick }
}

// The canvas stores path coverage in red, local shade in green and meadow variation in blue.
export function soil(mask) {
  const material = new T.MeshStandardMaterial({
    map: mask,
    roughness: 1,
    normalMap: maps['earth-n'],
    normalScale: new T.Vector2(0.29, 0.29),
  })
  maps['earth-n'].repeat.set(23, 23)
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grassTile = { value: maps['grass-c'] }
    shader.uniforms.earthTile = { value: maps['earth-c'] }
    shader.fragmentShader =
      'uniform sampler2D grassTile, earthTile;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
    vec2 uv0=vMapUv*23.;
    vec3 earth=texture2D(earthTile,uv0).rgb;
    vec3 lawn=texture2D(grassTile,uv0*.77).rgb;
    vec3 mask=texture2D(map,vMapUv+(earth.rg-.17)*.009).rgb;
    float path=smoothstep(.04,.96,mask.r+(earth.g-.18)*.9);
    vec3 grassColor=mix(vec3(.32,.68,.23),vec3(.85,1.24,.32),mask.b);
    vec3 dirtColor=earth*vec3(1.95,1.60,1.29)+vec3(.08,.048,.02);
    diffuseColor.rgb=mix(lawn*grassColor,dirtColor,path)*mask.g;
   `,
      )
  }
  return material
}
