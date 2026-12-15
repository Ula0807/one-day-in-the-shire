import * as T from 'three'
import { clock } from './materials.js'
import { height, pond } from './terrain.js'
import { homes } from './houses.js'

// Static sky directions and a few insects share one point batch. Only insects
// use the camera translation, so the stars stay at infinity while walking.
export function nightLights(scene) {
  const values = []
  let seed = 7243
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const moon = new T.Vector3(0.26, 0.247, -1).normalize()
  const direction = new T.Vector3()
  for (let i = 0; i < 1850; i++) {
    const a = random() * Math.PI * 2,
      y = 0.045 + random() * 0.955,
      r = Math.sqrt(1 - y * y)
    direction.set(Math.cos(a) * r, y, Math.sin(a) * r)
    if (direction.distanceTo(moon) > 0.055)
      values.push(...direction.multiplyScalar(73))
  }
  const stars = values.length / 3
  for (let i = 0; i < 36; i++) {
    const a = random() * Math.PI * 2
    const [cx, cz] =
      i < 14
        ? pond
        : [
            [-3.4, 4.7],
            [3, 1.3],
            [-3.6, -7.3],
            [3.5, -11],
            [-8, 7.8],
          ][i % 5]
    const radius = i < 14 ? 3.55 + random() * 0.9 : 0.55 + random() * 1.27
    const x = cx + Math.cos(a) * radius,
      z = cz + Math.sin(a) * radius
    values.push(x, Math.max(0, height(x, z)) + 0.36 + random() * 0.82, z)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(values, 3))
  const strength = { value: 0 }
  const sparks = new T.Points(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { seconds: clock, strength, stars: { value: stars } },
      vertexShader: `
    uniform float seconds, strength, stars;
    varying vec4 light;
    void main(){
      float i=float(gl_VertexID);
      float seed=fract(i*.618034);
      float wave=sin(seconds*(.65+.65*seed)+i*4.43);
      if(i<stars){
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_PointSize=1.65+3.6*seed*seed;
        float gain=smoothstep(4.,13.,position.y)*(.74+.15*wave)*(.37+.62*seed);
        light=vec4(mix(vec3(.69,.81,1.),vec3(1.,.92,.75),seed),strength*gain);
      }else{
        vec3 p=position+vec3(.31*wave,.17*cos(seconds*1.35+i),.29*sin(seconds*.72+i));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(112./max(1.,-mv.z),3.,32.);
        light=vec4(1.,.94,.37,strength*(.55+.45*wave)*(1.-smoothstep(8.,17.,-mv.z)));
      }
    }`,
      fragmentShader: `
    varying vec4 light;
    void main(){
      float r=length(gl_PointCoord-.5);
      float glow=.22*(1.-smoothstep(.0,.5,r))+1.-smoothstep(.04,.21,r);
      gl_FragColor=vec4(light.rgb,light.a*glow);
    }`,
    }),
  )
  sparks.name = 'stars-and-fireflies'
  sparks.frustumCulled = false
  scene.add(sparks)
  return (value) => {
    sparks.visible = value > 0
    strength.value = value
  }
}

// Light spill on the paths and soft halos around the existing window and
// lantern instances. No point lights or full-screen bloom pass.
export function warmGlow(scene, panes, lanterns) {
  const positions = [],
    offsets = [],
    weights = [],
    indices = []
  const matrix = new T.Matrix4(),
    p = new T.Vector3()
  function quad(mesh, size, alpha) {
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      p.setFromMatrixPosition(matrix)
      const start = weights.length
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        positions.push(...p)
        offsets.push(u, v, size)
        weights.push(alpha)
      }
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
    }
  }
  quad(panes, 1.46, 0.3)
  quad(lanterns, 1.04, 0.55)
  for (const [x, z, a, , inn = false] of homes) {
    const start = weights.length
    const n = 10
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n; j++) {
        const u = (j * 2) / n - 1,
          v = (i * 2) / n - 1
        const dx = u * (inn ? 4.7 : 3.6),
          dz = (v + 1) * (inn ? 2.45 : 1.75)
        const px = x + Math.cos(a) * dx + Math.sin(a) * dz,
          pz = z - Math.sin(a) * dx + Math.cos(a) * dz
        positions.push(px, height(px, pz) + 0.036, pz)
        offsets.push(u, v, 0)
        weights.push(inn ? 0.38 : 0.235)
        const k = start + i * (n + 1) + j
        if (i && j) indices.push(k, k - 1, k - n - 2, k, k - n - 2, k - n - 1)
      }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('offset', new T.Float32BufferAttribute(offsets, 3))
  geo.setAttribute('weight', new T.Float32BufferAttribute(weights, 1))
  geo.setIndex(indices)
  const power = { value: 0 }
  const glow = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      uniforms: { power },
      vertexShader: `
      attribute vec3 offset;
      attribute float weight;
      uniform float power;
      varying vec2 uv0;
      varying float alpha;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        mv.xy+=offset.xy*offset.z;
        mv.z+=min(.26,offset.z);
        gl_Position=projectionMatrix*mv;
        alpha=power*weight*smoothstep(.35,1.6,-mv.z)*(1.-smoothstep(15.,32.,-mv.z));
        uv0=offset.xy;
      }`,
      fragmentShader: `
      varying vec2 uv0;
      varying float alpha;
      void main(){
        float d=max(0.,1.-length(uv0));
        gl_FragColor=vec4(1.,.53,.145,alpha*d*d);
      }`,
    }),
  )
  glow.name = 'light-spill'
  scene.add(glow)
  return (value) => {
    glow.visible = value > 0
    power.value = value
  }
}
