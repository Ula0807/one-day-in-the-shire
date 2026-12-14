import { height } from './terrain.js'
const wood = 0x66371d,
  oak = 0x99512b,
  brass = 0xffc24d
export const homes = [
  [-5, 1, 0.48, 0x317a5c],
  [5, -2, -0.54, 0xad4030],
  [-11, -10, 0.7, 0x476483],
  [12, -12, -0.72, 0xd99029],
  [9, 15, -2.14, 0x704770],
  [0, -14, 0, 0x803520, true],
]
export function house(b, obstacles, shade, [x, z, a, paint, pub]) {
  const { frame, put, stick, rand, pick } = b
  const y = height(x, z) - 0.1,
    w = pub ? 4.6 : 3.58,
    h = pub ? 3.55 : 2.86
  const local = (u, v) => [
    x + Math.cos(a) * u + Math.sin(a) * v,
    z - Math.sin(a) * u + Math.cos(a) * v,
  ]
  frame(x, y, z, a)
  for (let u = -w + 0.36; u < w; u += 0.45) {
    const [px, pz] = local(u, 0)
    obstacles.add(px, pz, 0.44, true)
    shade(px, pz, 1.15)
  }
  obstacles.add(...local(0, -w * 0.46), w * 0.79, true)
  for (let i = 0; i < 15; i++) {
    const t = (Math.PI * i) / 14
    obstacles.add(
      ...local((w - 0.5) * Math.cos(t), -(w - 0.45) * Math.sin(t)),
      0.63,
      true,
    )
  }
  put('turf', 0x71962e, 0, -0.05, 0, w, h, w)
  put('turf', 0x658732, 0, -0.03, 0, w, 1.25, w, Math.PI, Math.PI)
  put('disc', 0xffda90, 0, -0.05, 0.01, w - 0.1, h - 0.14, 1)
  put('arch', wood, 0, -0.05, 0.06, w - 0.24, h - 0.21, 1)
  put('arch', 0x73962a, 0, 0, 0.03, w, h, 0.95)
  for (let i = 0; i < 54; i++) {
    const t = (i * Math.PI) / 53
    put(
      'leaf',
      pick([0x84a42a, 0x69902e, 0x91ad38]),
      w * Math.cos(t),
      h * Math.sin(t),
      0.1,
      0.19 + rand() * 0.16,
      0.1 + rand() * 0.16,
      0.29,
    )
  }
  const r = pub ? 1.16 : 0.97
  put('disc', wood, 0, r + 0.04, 0.08, r + 0.14, r + 0.14, 1)
  put('disc', paint, 0, r + 0.04, 0.105, r, r, 1)
  for (let j = -5; j <= 5; j++) {
    const u = (j * r) / 6
    put(
      'box',
      0x42281b,
      u,
      r + 0.04,
      0.11,
      0.015,
      2 * Math.sqrt(r * r - u * u),
      0.015,
    )
  }
  put('ring', oak, 0, r + 0.04, 0.13, r, r, 1.35)
  put('ring', brass, 0, r + 0.04, 0.125, 0.139, 0.139, 0.3)
  put('ball', brass, 0, r + 0.04, 0.2, 0.1)
  for (const s of [-1, 1]) {
    const u = s * w * 0.59
    put('disc', 0x533523, u, 1.23, 0.08, 0.56, 0.56, 1)
    put('disc', 0xffb94a, u, 1.23, 0.1, 0.46, 0.46, 1)
    put('ring', oak, u, 1.23, 0.15, 0.51, 0.51, 1.3)
    put('box', wood, u, 1.23, 0.14, 0.064, 0.95, 0.07)
    put('box', wood, u, 1.23, 0.14, 0.95, 0.064, 0.07)
    put('box', oak, u, 0.62, 0.22, 1.25, 0.25, 0.36)
    for (let i = 0; i < 14; i++) {
      const px = u + rand() - 0.5
      put('bud', 0x417526, px, 0.8, 0.29, 0.17, 0.15, 0.18)
      put(
        'bud',
        pick([0xff6475, 0xffd64b, 0xfffaf0]),
        px,
        0.91 + rand() * 0.08,
        0.42,
        0.085,
      )
    }
    for (let j = 0; j < 6; j++)
      put(
        'leaf',
        pick([0x998474, 0xb3997d]),
        s * (1.24 + j * 0.42),
        0.07,
        0.2,
        0.33,
        0.31,
        0.29,
      )
    put('box', wood, s * (r + 0.3), 1.76, 0.28, 0.18, 0.38, 0.2)
    put('box', 0xffba39, s * (r + 0.3), 1.76, 0.3, 0.2, 0.26, 0.23)
  }
  for (let i = 0; i < 3; i++)
    put(
      'ball',
      0xb7a08a,
      0,
      0.09 - i * 0.054,
      0.31 + 0.34 * i,
      1.1 - 0.08 * i,
      0.117,
      0.4,
    )
  const chimney = w * 0.47
  put('box', 0x995039, chimney, h - 0.08, -1.15, 0.62, 1.93, 0.65)
  for (let i = 0; i < 6; i++)
    put('box', 0xc58157, chimney, h + 0.79 - i * 0.22, -1.15, 0.64, 0.035, 0.67)
  put('box', wood, chimney, h + 0.91, -1.15, 0.79, 0.18, 0.81)
  for (const u of [-0.16, 0.16])
    put('post', 0x9d482c, chimney + u, h + 1.14, -1.15, 0.13, 0.36, 0.13)
  if (pub) {
    // A deep timber porch with a pitched roof and hanging tankard sign.
    for (const s of [-1, 1]) {
      put('box', 0x823b25, s * 2.15, 3.15, 0.8, 4.62, 0.24, 3, 0, 0, -s * 0.29)
      stick(wood, [0, 3.85, 2.24], [s * 4.38, 2.55, 2.24], 0.16)
      for (const u of [1.65, 3.74]) {
        stick(wood, [u * s, -0.6, 2], [u * s, 2.76, 2], 0.14)
        obstacles.add(...local(u * s, 2), 0.2, true)
      }
    }
    put('box', wood, 0, 2.74, 2, 8.2, 0.23, 0.23)
    put('box', 0x3c5637, 0, 3.15, 2.3, 2.28, 0.77, 0.15)
    put('ring', brass, 0.31, 3.17, 2.4, 0.15, 0.16, 0.34)
    put('box', 0xf3b13c, 0, 3.13, 2.4, 0.52, 0.45, 0.05)
    for (let i = -1; i <= 1; i++)
      put('ball', 0xfff1cd, i * 0.17, 3.36, 2.43, 0.13)
  }
  frame()
}
