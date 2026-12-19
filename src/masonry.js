import * as T from 'three'
import { maps } from './materials.js'

// Keep the grain at world scale across the irregular blocks of each wall.
export function projectStone(g, scale = 1) {
  const { position: p, uv } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    uv.setXY(i, (x + 0.37 * z) * scale, (y - 0.76 * z) * scale)
  }
  return g
}
export function masonry() {
  return new T.MeshLambertMaterial({
    map: maps.lichen_rock || null,
    vertexColors: true,
    color: new T.Color().setScalar(2.22),
  })
}

// Moisture belongs to the stone surface. The same grain breaks up the
// transition across joints and into the shallow recesses of the memorial.
export function dampStone() {
  const mat = new T.MeshStandardMaterial({
    map: maps['stone-c'] || null,
    normalMap: maps['stone-n'] || null,
    normalScale: new T.Vector2(0.53, 0.53),
    vertexColors: true,
    roughness: 0.96,
  })
  if (!mat.map) return mat
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.fibres = { value: maps['grass-c'] }
    shader.uniforms.lichen = { value: maps.lichen_rock }
    shader.vertexShader =
      'attribute float damp; varying float wet;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n wet=damp;',
      )
    shader.fragmentShader =
      'uniform sampler2D fibres,lichen; varying float wet;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 grain = texture2D(lichen, vMapUv*.68).rgb;
      vec3 tuft = texture2D(fibres, vMapUv*2.7).rgb;
      float shade = texture2D(fibres, vMapUv*.39).g;
      float cover = smoothstep(.44,.67, wet + .94*(shade-.24) +
        .73*(tuft.g-.24) + .62*(grain.r-.29));
      vec3 moss = vec3(.123,.207,.041)*(.21 + 2.63*tuft.g + .55*grain.r);
      vec3 rock = diffuseColor.rgb * (4.57+3.74*grain.r);
      rock = mix(rock, vec3(dot(rock,vec3(.27,.57,.16))),.74);
      diffuseColor.rgb = mix(rock,moss,cover*.97);
      `,
      )
  }
  return mat
}
