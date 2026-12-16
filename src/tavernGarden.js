import * as T from 'three'
import { flora } from './flora.js'
import { height } from './terrain.js'

// One cutout sheet shared by the flowering vines, borders and tree crowns.
function atlas(rand) {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = 3 * size
  canvas.height = 2 * size
  const g = canvas.getContext('2d')
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const greens = ['#284924', '#426423', '#577829', '#719633', '#95ae43']
  function tile(index) {
    g.restore()
    g.save()
    g.translate((index % 3) * size, Math.floor(index / 3) * size)
    g.beginPath()
    g.rect(3, 3, 250, 250)
    g.clip()
  }
  function oval(x, y, w, h, a, c) {
    g.fillStyle = c
    g.beginPath()
    g.ellipse(x, y, w, h, a, 0, Math.PI * 2)
    g.fill()
  }
  function flower(x, y, r, rose) {
    if (rose) {
      oval(x, y, r, r * 0.94, 0, '#8e1739')
      for (let j = 0; j < 24; j++) {
        const a = j * 2.4,
          d = r * (0.84 - j * 0.036)
        const u = x + d * Math.cos(a),
          v = y + d * Math.sin(a)
        oval(
          u,
          v,
          r * 0.41,
          r * 0.29,
          a + 1.57,
          ['#ffada4', '#f86678', '#de234d', '#9d1439'][Math.floor(j / 6)],
        )
        oval(u, v, r * 0.32, r * 0.21, a + 1.57, j < 12 ? '#ed4565' : '#b9163b')
      }
    } else {
      for (let j = 0; j < 16; j++) {
        const a = j * 0.3927
        oval(
          x + r * 0.58 * Math.cos(a),
          y + r * 0.58 * Math.sin(a),
          r * 0.48,
          r * 0.143,
          a,
          '#fff6de',
        )
      }
      oval(x, y, r * 0.33, r * 0.32, 0, '#ffb126')
    }
  }
  g.save()
  tile(0)
  // Vary leaf values vertically to keep the centre of each crown in shade.
  for (let i = 0; i < 56; i++) {
    const t = rand() * 6.28,
      d = Math.sqrt(rand()) * 99
    const x = 128 + Math.cos(t) * d,
      y = 128 + Math.sin(t) * d
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4
      oval(
        x + Math.cos(a) * rand() * 24,
        y + Math.sin(a) * rand() * 24,
        10 + rand() * 7,
        4 + rand() * 4,
        a,
        greens[Math.min(4, Math.floor(rand() * 3 + (238 - y) / 104))],
      )
    }
  }
  tile(1)
  for (let j = 0; j < 96; j++) {
    const x = rand() * 232 + 12,
      top = rand() * 149 + 15
    g.fillStyle = pick(['#6b8e22', '#9ea439', '#739331', '#b9ba48', '#718927'])
    g.beginPath()
    g.moveTo(x, 254)
    g.quadraticCurveTo(x, top + 66, x + (rand() - 0.34) * 83, top)
    g.lineTo(x + 7 + rand() * 6, 254)
    g.fill()
  }
  tile(2)
  for (let j = 0; j < 52; j++) {
    const a = rand() * 6.28,
      d = rand() * 97
    oval(128 + d * Math.sin(a), 128 + d * Math.cos(a), 27, 13, a, pick(greens))
  }
  flower(87, 115, 40, true)
  flower(161, 96, 31, true)
  flower(142, 162, 28, true)
  for (let tileId = 3; tileId <= 5; tileId++) {
    tile(tileId)
    for (let j = 0; j < 7; j++) {
      const x = 27 + j * 33,
        top = 31 + rand() * 79
      g.strokeStyle = '#53712c'
      g.lineWidth = 4
      g.beginPath()
      g.moveTo(128, 254)
      g.quadraticCurveTo(x, 184, x, top)
      g.stroke()
      for (let i = 0; i < 13; i++) {
        const f = rand()
        oval(
          x + (128 - x) * f * f + (i % 2 ? 12 : -12),
          134 + f * 113,
          22,
          6,
          i % 2 ? -0.89 : 0.89,
          pick(greens),
        )
      }
      if (tileId === 3) flower(x, top, rand() * 10 + 14, false)
      else
        for (let i = 0; i < 22; i++) {
          const w = i * 0.47 + 4
          const hue =
            tileId === 4
              ? ['#6745a0', '#9870d6', '#ccadff']
              : ['#c12555', '#ee567b', '#ffb8ad']
          oval(
            x + Math.sin(i * 2.4) * w * 0.67,
            top * 0.62 + i * 4,
            w,
            w * 0.81,
            i,
            pick(hue),
          )
        }
    }
  }
  g.restore()
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

export function garden(scene, trees, base, z) {
  let seed = 707
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { spray, tuft, finish } = flora(scene, { rand }, atlas(rand))
  for (const tree of trees) {
    const bottom = height(tree.x, tree.z) - 0.09
    for (const [x, y, d] of tree.tips) {
      const size = 0.78 + 0.39 * rand()
      const a = rand() * 3.14
      const tint = y > 5 ? 0xffffca : 0xcde593
      for (let j = 0; j < 2; j++)
        spray(
          0,
          tree.x + x,
          bottom + y - size * 0.5,
          tree.z + d,
          size,
          size,
          tint,
          a + j * 1.57,
          j ? 0.43 : -0.43,
          j === 1,
        )
    }
  }
  function vine(x, h, d, w) {
    spray(
      2,
      x,
      base + h - w * 0.5,
      z + d,
      w,
      w,
      0xffffff,
      rand() * 0.45 - 0.225,
    )
    spray(2, x, base + h - w * 0.5, z + d, w, w, 0xffffff, 1.3 + rand() * 0.42)
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 13; j++)
      vine(
        side * (3.74 + 0.105 * Math.sin(j)),
        0.36 + j * 0.194,
        2.14 + 0.43 * (j / 12) ** 5,
        0.32 + rand() * 0.22,
      )
    for (let j = 0; j < 18; j++) {
      const x = 1.36 + j * 0.172
      vine(
        side * x,
        3.83 - x * 0.297 + rand() * 0.14,
        2.64,
        0.418 + rand() * 0.18,
      )
    }
    for (let j = 0; j < 7; j++)
      vine(side * (2.14 + j * 0.19), 0.82 + rand() * 0.07, 0.57, 0.35)
    for (let j = 0; j < 51; j++) {
      const x = side * (3.9 + rand() * 1.34),
        d = z + 0.53 + rand() * 1.97
      const h = 0.63 + rand() * 0.88
      tuft(j % 4 ? 4 : 5, x, height(x, d) - 0.025, d, 0.43 + h * 0.24, h)
    }
    for (let j = 0; j < 40; j++) {
      const x = side * (1.93 + rand() * 2.13),
        d = z + 0.66 + rand() * 0.93
      tuft(
        j % 3 === 0 ? 5 : 3,
        x,
        height(x, d) - 0.04,
        d,
        0.44,
        0.28 + rand() * 0.38,
      )
    }
    for (let j = 0; j < 215; j++) {
      const depth = 1.38 + rand() * 3.08
      const x = side * (1.33 + rand() * 3.46) - depth * 0.115
      const d = z + depth
      if (Math.abs(x) < 1.17 || (d > -10.54 && x > 0)) continue
      const h = 0.12 + rand() * 0.22
      tuft(
        j % 9 === 1 ? 3 : 1,
        x,
        height(x, d) - 0.038,
        d,
        0.33 + rand() * 0.2,
        h,
      )
    }
    for (let i = 0; i < 128; i++) {
      const t = rand() * 1.46
      const x = 4.64 * Math.sin(t)
      spray(
        i % 6 ? 1 : 3,
        side * x,
        base + 4.57 * Math.cos(t),
        z + 0.34,
        0.42,
        0.18 + rand() * 0.28,
        0xffeda9,
        rand() * 2.9,
      )
    }
    for (let j = 0; j < 116; j++) {
      const x = side * (0.04 + rand() * 4.25),
        d = rand() * 2.52
      const y = 3.92 - 0.296 * x * side
      spray(
        j % 12 ? 1 : 3,
        x,
        base + y,
        z + d,
        0.42,
        0.13 + rand() * 0.21,
        0xffffbf,
        rand() * 3,
      )
    }
  }
  finish()
}
