import * as T from 'three'
let material
export function ponyCoat() {
  if (material) return material
  const data = new Uint8Array(256 * 256)
  let seed = 501
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  const noise = new T.DataTexture(data, 256, 256, T.RedFormat)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.generateMipmaps = true
  noise.magFilter = T.LinearFilter
  noise.minFilter = T.LinearMipmapLinearFilter
  noise.needsUpdate = true
  material = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 26,
    specular: 0x35281d,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.pelt = { value: noise }
    const vary =
      'varying vec3 rest; varying float layer; varying vec2 strand;\n'
    shader.vertexShader =
      vary +
      'attribute float surface;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n rest=position;layer=surface;strand=uv;',
      )
    shader.fragmentShader =
      vary +
      'uniform sampler2D pelt;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 if(layer<.5){
 vec3 p=rest;
 vec2 plane=vec2(p.z+p.x*.72,p.y+.35*p.x);
 float roll=texture2D(pelt,plane*.028).r;
 float silk=texture2D(pelt,vec2(plane.x*.83,plane.y*2.7+.61*plane.x+.026*roll)).r;
 float hair=texture2D(pelt,vec2(plane.x*.42,plane.y*2.+.55*plane.x+.015*roll)).r;
 float mark=abs(p.x+.006*sin(45.*p.y)+.002*hair);
 float a=.6*(p.z-.824)-.8*(p.y-1.355);
 float line=.019+.024*exp(-pow(abs(a-.045)*13.,2.))+.005*roll;
 float blaze=(1.-smoothstep(line-.007,line+.007,mark+.012*(silk-.5)))*smoothstep(.866,.93,p.z)*smoothstep(1.025,1.13,p.y);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.83,.68),blaze);
 float dapples=texture2D(pelt,plane*.074).r;
 float flank=smoothstep(.72,.93,p.y)*(1.-smoothstep(.97,1.18,p.y));
 diffuseColor.rgb*=.66+.6*hair+.34*roll+.32*silk+.29*dapples*flank;
 diffuseColor.rgb+=vec3(.025,.013,.008)*smoothstep(.85,1.08,p.z);
 // Local value changes along the shoulder, cheek and lower neck.
 float crest=smoothstep(.80,1.12,p.y-.46*(p.z-.4))*smoothstep(.05,.4,p.z)*(1.-smoothstep(.68,.82,p.z));
 float shoulder=exp(-pow(abs((p.z+.37*p.y-.745)*9.),2.))*smoothstep(.54,.76,p.y)*(1.-smoothstep(.94,1.2,p.y));
 diffuseColor.rgb*=1.-.33*crest+.19*shoulder;


 }else if(layer>2.5){
 float bands=texture2D(pelt,vec2(.03*strand.x,.24*strand.y)).r;
 diffuseColor.rgb*=.39+bands*2.15;
 }`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
 // Broad sky reflection with a soft grazing highlight.
 vec3 N=inverseTransformDirection(normal,viewMatrix);
 vec3 V=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
 float up=smoothstep(-.4,.95,N.y);
 float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
 float sky=pow(max(0.,reflect(-V,N).y),3.);
 float lightness=length(outgoingLight)/max(.015,length(diffuseColor.rgb));
 if(layer<.5||layer>2.5){
 float gloss=layer<.5?.43:.19;
 outgoingLight+=lightness*(diffuseColor.rgb*(up*.49+edge*.34)+vec3(1.,.87,.74)*(gloss*(sky*.18+up*.085+edge*.22)));
 }else if(layer<1.5){
 outgoingLight+=lightness*vec3(.1,.125,.146)*sky;
 }
 #include <opaque_fragment>
 `,
        )
  }
  return material
}
