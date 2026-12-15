import * as T from 'three'
import { clock } from './materials.js'
import { height, pond } from './terrain.js'

// Shared, tileable value noise for the cloud banks and small surface waves.
let seed = 1234567
const bytes = Uint8Array.from(
  { length: 256 * 256 },
  () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24,
)
const noise = new T.DataTexture(bytes, 256, 256, T.RedFormat)
noise.minFilter = noise.magFilter = T.LinearFilter
noise.wrapS = noise.wrapT = T.RepeatWrapping
noise.needsUpdate = true
const uniforms = { field: { value: noise }, seconds: clock }
const output = `
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
`
export function sky(scene) {
  const tones = {
    horizon: { value: new T.Color() },
    zenith: { value: new T.Color() },
    cloudBase: { value: new T.Color() },
    cloudTop: { value: new T.Color() },
    sunset: { value: 0 },
    night: { value: 0 },
  }
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { ...uniforms, ...tones },
    vertexShader: `
 varying vec3 ray;
 void main(){
  ray=position;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 }`,
    fragmentShader: `
 uniform sampler2D field;
 uniform vec3 horizon, zenith, cloudBase, cloudTop;
 uniform float sunset, night;
 varying vec3 ray;
 float n(vec2 p){return texture2D(field,p/256.).r;}
 void main(){
   vec3 dir=normalize(ray);
   float h=max(dir.y,0.);
   float rise = smoothstep(.0,.54-.25*night,h);
   vec3 sky=mix(horizon, zenith, rise);
   float glow=0.;
   if(sunset>0.){
     float d=distance(dir,normalize(vec3(-.44,.165,-1.)));
     glow = sunset*exp(-4.3*d);
     sky+=vec3(1.,.51,.115)*glow + vec3(1.,.91,.54)*sunset*(1.-smoothstep(.04,.044,d));
   }
   vec2 p=dir.xz/(h+.13)*1.44;
   float f=n(p)*.49+n(p*2.1)*.26+n(p*4.4)*.14+n(p*9.)*.075+n(p*18.)*.035;
   float cloud=smoothstep(.47,.67,f)*smoothstep(.025,.19,h);
   vec3 haze=mix(cloudBase,cloudTop,smoothstep(.49,.68,f));
   vec3 color=mix(sky,haze+glow*vec3(.84,.54,.24),cloud*(1.-.56*night));
   if(night>0.){
     vec3 moon=normalize(vec3(.26,.247,-1.));
     float d=distance(dir, moon);
     color+=night*vec3(.35,.52,.86)*(.26*exp(-9.*d)+.54*exp(-31.*d));
     if(d<.047){
       float mark=n(dir.xy*115.)*.7+n(dir.xy*286.)*.3;
       vec3 pearl=vec3(1.,.98,.83)*(.79+.31*mark);
       color=mix(color,pearl,night*(1.-smoothstep(.042,.046,d)));
     }
   }
   gl_FragColor=vec4(color,1.);
   ${output}
 }`,
  })
  const dome = new T.Mesh(new T.SphereGeometry(86, 32, 14), mat)
  dome.frustumCulled = false
  dome.renderOrder = 10
  dome.name = 'sky'
  scene.add(dome)
  return tones
}
export function pondWater(scene, b, plants, obstacles) {
  const { rand, put, pick, stick } = b
  const water = new T.Mesh(
    new T.CircleGeometry(3.84, 64),
    new T.ShaderMaterial({
      uniforms: { ...uniforms, reflection: { value: new T.Color() } },
      vertexShader: `
    varying vec3 world;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
      fragmentShader: `
    varying vec3 world;
    uniform vec3 reflection;
    uniform sampler2D field;
    uniform float seconds;
    void main(){
      vec2 p=world.xz-vec2(10.,4.);
      vec2 dir=normalize(cameraPosition.xz-world.xz+vec2(.0001));
      vec2 uv=vec2(dot(p,vec2(dir.y,-dir.x)),dot(p,dir));
      float t=seconds*.018;
      float waves=texture2D(field,p*.078+vec2(t,.0)).r;
      float ripple=texture2D(field,uv*vec2(.029,.163)+vec2(t*.4,t*.77)+.006*waves).r;
      float edge=smoothstep(2.28,3.8,length(p)+.21*waves);
      vec3 color=mix(vec3(.026,.135,.145),vec3(.135,.273,.172),edge);
      float fresnel=pow(1.-normalize(cameraPosition-world).y,3.);
      color=mix(color,vec3(.51,.76,.93),(.18+.69*ripple)*fresnel);
      color+=vec3(.93,.85,.56)*smoothstep(.8,.965,ripple)*smoothstep(.44,.8,waves);
      gl_FragColor=vec4(color*reflection,1.);
      ${output}
    }`,
    }),
  )
  water.rotation.x = -Math.PI / 2
  water.position.set(10, -0.04, 4)
  water.name = 'pond'
  scene.add(water)
  obstacles.add(...pond, 3.84)
  for (let i = 0; i < 80; i++) {
    const a = rand() * 6.28,
      r = 3.63 + rand() * 0.46,
      x = 10 + r * Math.cos(a),
      z = 4 + r * Math.sin(a),
      y = height(x, z)
    put(
      'rock',
      pick([0xe6e1d8, 0xd1cbbb, 0xa9afa0]),
      x,
      y,
      z,
      0.1 + rand() * 0.37,
      0.105 + rand() * 0.166,
      0.28,
      rand(),
      a,
    )
    if (Math.cos(a * 4) < 0.28) {
      plants.tuft(1, x, y - 0.08, z, 0.67, 0.91)
      const h = 0.55 + rand() * 0.54
      stick(0x758333, [x, y - 0.1, z], [x + 0.065, y + h, z], 0.019, 'post')
      put(
        'ball',
        0x67371b,
        x + 0.065,
        y + h,
        z,
        0.044,
        0.145,
        0.045,
        0,
        0,
        -0.076,
      )
    }
    if (i % 4 === 0) {
      const u = 10 + Math.cos(a) * (2 + rand()),
        v = 4 + Math.sin(a) * (2 + rand()),
        s = 0.12 + rand() * 0.14
      put(
        'post',
        pick([0x50712e, 0x799944, 0x649042]),
        u,
        -0.032,
        v,
        s,
        0.014,
        s * 0.83,
      )
      if (i % 12 === 0)
        for (let k = 0; k < 8; k++)
          put(
            'ball',
            0xffe6ed,
            u + 0.048 * Math.sin(k),
            0.035,
            v + 0.048 * Math.cos(k),
            0.036,
            0.083,
            0.045,
            0.58,
            k,
          )
    }
  }
}
export function smoke(scene, x, y, z) {
  const geo = new T.BufferGeometry()
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(new Float32Array(14 * 3), 3),
  )
  const points = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      transparent: true,
      vertexShader: `
  uniform float seconds;
  varying float age;
  void main(){
   age=fract(seconds*.15+float(gl_VertexID)/14.);
   vec3 p=vec3(age*age*1.6+.079*sin(age*12.),age*2.7,.0);
   vec4 mv=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp((155.+570.*age)/max(.1,-mv.z),2.,128.);
  }`,
      fragmentShader: `
  varying float age;
  void main(){
   float a=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));
   gl_FragColor=vec4(.94,.93,.91,a*.22*(1.-age));
   ${output}
  }`,
    }),
  )
  points.position.set(x, y, z)
  points.name = 'smoke'
  points.visible = false
  scene.add(points)
}
