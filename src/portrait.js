import { ringlets } from './ringlets.js'
import * as T from 'three'
import { maps } from './materials.js'
import { waves } from './waves.js'

// Body UVs use the cloth atlas. The second UV square is the painted head.
// The original blink bone selects a matching strip of the face texture.
export function portraitMaterial(base, eyes, slot = -1) {
  const material = base.clone()
  if (slot < 0) material.defines = { ...material.defines, ULYANA_LEATHER: 1 }
  material.onBeforeCompile = (shader) => {
    if (slot < 0) shader.uniforms.leather = { value: maps.brown_leather }
    shader.uniforms.portrait = { value: slot < 0 ? maps.ulyana : maps.friends }
    // A tile in the shared 3 by 2 sheet, or the full original hero atlas.
    shader.uniforms.tileUV = {
      value:
        slot < 0
          ? new T.Vector4(1, 1, 0, 0)
          : new T.Vector4(1 / 3, 1 / 2, (slot % 3) / 3, slot < 3 ? 0.5 : 0),
    }
    shader.uniforms.lid = {
      get value() {
        return Math.round((1 - eyes.scale.y) * 5)
      },
    }
    shader.fragmentShader =
      '#ifdef ULYANA_LEATHER\nuniform sampler2D leather;\n#endif\nuniform vec4 tileUV; uniform sampler2D portrait;\nuniform float lid;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
    vec2 portraitDx=dFdx(vMapUv),portraitDy=dFdy(vMapUv);
    if(vMapUv.x>1.){
      vec2 p=vec2(vMapUv.x-1.,1.-vMapUv.y)*1024.;
      if(lid>0. && abs(p.x-336.)<206. && abs(p.y-295.)<56.){
        p+=vec2(mod(lid,2.)*512.-80.,427.+floor(lid*.5)*120.);
      }
      vec4 paint=textureGrad(portrait,vec2(p.x,1024.-p.y)/1024.*tileUV.xy+tileUV.zw,portraitDx*tileUV.xy,portraitDy*tileUV.xy);
      // Compress the two bright bands painted into the chestnut hair tile.
      if(tileUV.x==1. && vMapUv.x>1.664){
        paint.rgb*=clamp(1.21-.94*paint.r,.62,1.12);
      }
      diffuseColor*=paint;
    }
    #ifdef ULYANA_LEATHER
    else if(vMapUv.x>.75){
      vec2 hideUV=vec2(4.*vMapUv.x-3.,vMapUv.y);
      diffuseColor.rgb*=textureGrad(leather,hideUV,portraitDx*vec2(4.,1.),portraitDy*vec2(4.,1.)).r*1.42;
    }
    #endif
    else{
      #include <map_fragment>
      if(tileUV.x==1. && vMapUv.x>.25 && vMapUv.x<.5){
        // Diagonal wool twill, filtered out below a pixel.
        vec2 grain=vec2(490.,129.)*vMapUv;
        float fade=1.-smoothstep(.19,.54,max(length(portraitDx*vec2(490.,129.)),length(portraitDy*vec2(490.,129.))));
        diffuseColor.rgb*=1.+fade*(.076*cos(6.283*grain.x+2.*grain.y)+.048*sin(6.283*grain.y-grain.x));
      }
    }`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    if(vMapUv.x>1.){
      // A soft ramp retains the hue and brightness of local lights.
      vec3 irradiance=outgoingLight/max(diffuseColor.rgb,vec3(.001));
      float key=dot(irradiance,vec3(.3,.55,.15));
      float level=.54+.42*smoothstep(.43,1.08,key);
      outgoingLight=mix(outgoingLight,diffuseColor.rgb*level*irradiance/max(.35,key),.34);
    }
    #include <opaque_fragment>`,
        )
  }
  return material
}

const { sin, cos, PI, exp } = Math
const white = new T.Color()
function surface() {
  const vertices = [],
    colors = [],
    uv = [],
    indices = []
  function add(x, y, z, u, v, c = white) {
    vertices.push(x, y, z)
    colors.push(c.r, c.g, c.b)
    uv.push(1 + u / 1024, 1 - v / 1024)
  }
  function sew(start, n, flip = false) {
    for (let i = 0; i < n; i++) {
      const k = start + i,
        l = start + ((i + 1) % n)
      if (flip) indices.push(k, k + n, l, l, k + n, l + n)
      else indices.push(k, l, k + n, l, l + n, k + n)
    }
  }
  function finish(n, flip = false) {
    const end = vertices.length / 3 - n
    for (let i = 1; i < n - 1; i++) {
      if (flip) indices.push(0, i, i + 1, end, end + i + 1, end + i)
      else indices.push(0, i + 1, i, end, end + i, end + i + 1)
    }

    const geo = new T.BufferGeometry()
    for (const [key, data, size] of [
      ['position', vertices, 3],
      ['color', colors, 3],
      ['uv', uv, 2],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(data, size))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }
  return { add, sew, finish }
}

// Sculpted horizontal sections in millimetres. Each row describes the jaw
// or cranium width, the face plane and the depth of the back of the skull.
const sections = [
  [-269, 10, 75, 47],
  [-265, 41, 108, 5],
  [-251, 77, 143, -27],
  [-227, 113, 166, -66],
  [-194, 150, 180, -110],
  [-170, 172, 184, -138],
  [-145, 193, 194, -161],
  [-129, 205, 202, -177],
  [-118, 213, 205, -184],
  [-105, 221, 207, -192],
  [-88, 231, 210, -203],
  [-73, 240, 211, -210],
  [-63, 244, 213, -214],
  [-55, 247, 215, -217],
  [-45, 249, 217, -220],
  [-36, 251, 219, -222],
  [-25, 253, 221, -225],
  [-10, 255, 222, -228],
  [5, 256, 222, -231],
  [25, 257, 223, -234],
  [43, 258, 225, -235],
  [61, 258, 227, -236],
  [85, 257, 228, -235],
  [115, 254, 225, -231],
  [150, 245, 219, -223],
  [187, 229, 205, -208],
  [221, 205, 184, -190],
  [255, 166, 148, -157],
  [279, 127, 116, -128],
  [295, 84, 78, -89],
  [305, 33, 26, -42],
  [307, 4, -3, -12],
]
export const portraits = {
  plyusha: {
    slot: 4,
    nose: [12, 26, 29, 33],
    cheeks: 19,
    socket: 10,
    spacing: 99,
    jaw: 0.045,
    round: 0.035,
    chin: 7,
    part: 0.44,
    fringe: 1.027,
    volume: 1.08,
    lift: 5,
    twist: 1.37,
    seed: 9.34,
    temples: 0.92,
    forelocks: [
      [
        [
          [88, 272, 81],
          [112, 316, 185],
          [66, 280, 246],
          [10, 230, 297],
          [2, 163, 304],
          [55, 151, 284],
          [77, 187, 264],
          [48, 208, 221],
        ],
        50,
      ],
      [
        [
          [164, 215, 128],
          [193, 269, 210],
          [230, 197, 213],
          [193, 146, 238],
          [156, 166, 224],
          [164, 205, 202],
        ],
        43,
      ],
      [
        [
          [-90, 225, 129],
          [-104, 299, 231],
          [-166, 248, 237],
          [-148, 173, 263],
          [-92, 143, 271],
          [-72, 190, 224],
        ],
        53,
      ],
      [
        [
          [85, 255, -78],
          [78, 349, -47],
          [30, 392, 3],
          [-38, 390, 47],
          [-58, 365, 43],
          [-32, 342, 36],
        ],
        38,
      ],
    ],
  },

  tihon: {
    slot: 3,
    nose: [19, 34, 32, 41],
    cheeks: 17,
    socket: 13,
    spacing: 99,
    jaw: 0.077,
    round: -0.012,
    chin: 19,
    part: -0.54,
    fringe: 0.948,
    volume: 1.13,
    lift: 14,
    twist: 1.33,
    seed: 5.62,
    temples: 0.86,
    forelocks: [
      [
        [
          [-122, 240, 97],
          [-92, 323, 179],
          [-25, 309, 246],
          [55, 249, 295],
          [119, 211, 274],
          [149, 230, 240],
          [98, 256, 223],
        ],
        71,
      ],
      [
        [
          [-124, 221, 92],
          [-183, 296, 158],
          [-212, 243, 210],
          [-182, 179, 255],
          [-116, 169, 261],
          [-88, 197, 245],
          [-124, 221, 202],
        ],
        54,
      ],
      [
        [
          [-34, 274, 149],
          [11, 374, 143],
          [85, 385, 68],
          [107, 341, 112],
          [96, 278, 155],
        ],
        44,
      ],
    ],
  },

  ruta: {
    slot: 2,
    nose: [14, 34, 41, 38],
    cheeks: 25,
    socket: 10,
    spacing: 106,
    jaw: 0.11,
    round: 0.016,
    chin: 12,
    part: -0.47,
    fringe: 0.947,
    volume: 0.99,
    lift: 19,
    twist: 0.95,
    seed: 3.26,
    forelocks: [
      [
        [
          [-94, 258, 123],
          [-37, 345, 151],
          [74, 316, 204],
          [143, 239, 244],
          [116, 199, 258],
          [67, 203, 237],
          [75, 242, 196],
        ],
        61,
      ],
      [
        [
          [-133, 245, 88],
          [-186, 261, 177],
          [-201, 190, 228],
          [-157, 149, 246],
          [-107, 153, 246],
          [-116, 189, 193],
        ],
        52,
      ],
      [
        [
          [161, 194, 71],
          [249, 173, 165],
          [268, 109, 176],
          [237, 62, 171],
          [211, 76, 166],
          [231, 119, 150],
        ],
        47,
      ],
    ],
  },

  olh: {
    slot: 1,
    nose: [15, 30, 32, 37],
    cheeks: 11,
    socket: 12,
    spacing: 99,
    jaw: 0.037,
    round: 0.006,
    chin: 12,
    part: 0.21,
    fringe: 1.04,
    volume: 1.19,
    lift: 14,
    twist: 1.15,
    seed: 4.54,
    temples: 1,
    forelocks: [
      [
        [
          [121, 236, 99],
          [81, 316, 177],
          [-8, 284, 239],
          [-84, 231, 275],
          [-95, 163, 290],
          [-47, 136, 283],
          [-19, 162, 271],
          [-44, 192, 218],
        ],
        54,
      ],
      [
        [
          [82, 277, 113],
          [162, 280, 185],
          [207, 228, 228],
          [185, 160, 262],
          [141, 152, 258],
          [127, 190, 222],
        ],
        48,
      ],
      [
        [
          [-87, 272, 155],
          [-171, 240, 222],
          [-222, 180, 228],
          [-213, 98, 231],
          [-174, 89, 222],
          [-165, 134, 199],
        ],
        41,
      ],
    ],
  },

  ada: {
    slot: 0,
    nose: [21, 42, 45, 43],
    cheeks: 25,
    socket: 15,
    spacing: 103,
    jaw: 0.115,
    round: 0.043,
    chin: 22,
    part: -0.34,
    fringe: 0.89,
    volume: 1.02,
    lift: -5,
    twist: 0.88,
    seed: 1.75,
    forelocks: [
      [
        [
          [-138, 243, 92],
          [-82, 324, 164],
          [15, 319, 222],
          [95, 270, 240],
          [95, 213, 266],
          [51, 195, 265],
          [29, 232, 226],
        ],
        49,
      ],
      [
        [
          [-68, 288, 91],
          [-168, 295, 187],
          [-226, 223, 202],
          [-199, 155, 224],
          [-151, 160, 222],
          [-150, 211, 198],
        ],
        55,
      ],
    ],
  },
}
// Nose dimensions are in millimetres. Jaw, cheek and chin volume are
// independent of each character's original overall head proportions.
function sculptFace(form, bell) {
  const [bridge, tip, width, drop] = form.nose
  return (
    bridge * bell(0, 9, width * 0.82, 86) +
    tip * bell(0, -drop, width, 34) +
    10 * bell(width * 0.76, -drop - 11, width * 0.51, 18) +
    form.cheeks * bell(138, -52, 84, 66) -
    form.socket * bell(form.spacing, 32, 68, 52) +
    10 * bell(0, -118, 82, 27) +
    form.chin * bell(0, -192, 88, 49)
  )
}
function skull(form) {
  const { add, sew, finish } = surface()
  const n = 44
  sections.forEach(([y, width, f, b], j) => {
    for (let i = 0; i < n; i++) {
      const bAngle = (2 * PI * i) / n,
        a = bAngle - 0.42 * sin(bAngle),
        x =
          width *
          sin(a) *
          (form
            ? 1 +
              form.jaw * exp(-(((y + 166) / 90) ** 2)) +
              form.round * exp(-(((y + 57) / 78) ** 2))
            : 1),
        d = cos(a)
      const bell = (cx, cy, w, h) =>
        exp(-(((Math.abs(x) - cx) / w) ** 2 + ((y - cy) / h) ** 2))
      const relief = form
        ? sculptFace(form, bell)
        : 13 * bell(0, 12, 25, 76) +
          28 * bell(0, -38, 30, 31) +
          9 * bell(23, -49, 15, 16) +
          9 * bell(130, -47, 76, 53) -
          10 * bell(99, 34, 73, 55) +
          6 * bell(0, -122, 72, 23) +
          8 * bell(0, -192, 72, 39)
      const z =
        (f + b) / 2 +
        ((f - b) / 2) * (d > 0 ? d * (1 + 0.14 * (1 - d * d)) : d) +
        relief * T.MathUtils.smoothstep(d, 0.15, 0.6)
      add(
        x / 1000,
        y / 1000,
        z / 1000,
        336 + 1.08 * (d < 0 ? Math.sign(x || 1) * 250 : x),
        Math.max(7, 332 - 1.08 * y),
      )
    }
    if (j) sew((j - 1) * n, n)
  })
  const geo = finish(n)
  // Soften the diffuse falloff across the cheeks without flattening the nose.
  const normal = geo.attributes.normal,
    v = new T.Vector3()
  for (let i = 0; i < normal.count; i++) {
    v.fromBufferAttribute(normal, i)
    if (v.z > 0) {
      v.z += 0.28 * v.z
      v.normalize()
      normal.setXYZ(i, v.x, v.y, v.z)
    }
  }
  return geo
}
function ear(side) {
  const { add, sew, finish } = surface()
  const rings = [
    [0.04, -0.023, 0xd39872],
    [0.87, -0.019, 0xcf8e69],
    [1, 0.002, 0xf6be96],
    [0.91, 0.019, 0xffd3aa],
    [0.71, 0.023, 0xffc19b],
    [0.56, 0.014, 0xd98169],
    [0.37, 0.009, 0xc5775e],
    [0.18, 0.014, 0xf1ad87],
    [0.01, 0.015, 0xe89b76],
  ]
  const n = 12
  rings.forEach(([r, depth, tone], j) => {
    for (let i = 0; i < n; i++) {
      const a = (2 * PI * i) / n,
        u = cos(a) * r,
        v = sin(a) * r
      const x = 0.267 + 0.052 * u + 0.018 * v + 0.009 * u * v
      const y = -0.015 + 0.072 * v + 0.012 * u
      add(
        side * x,
        y,
        0.049 + depth - 0.031 * u,
        610,
        322,
        new T.Color(tone).multiply(new T.Color().setRGB(1.09, 1.93, 3.38)),
      )
    }
    if (j) sew((j - 1) * n, n, side < 0)
  })
  return finish(n, side < 0)
}
export function portrait(head, p, form) {
  head.geometry(skull(form))
  for (const side of [-1, 1]) head.geometry(ear(side))
  if (form) ringlets(head, form)
  else waves(head, p.hair)
}
