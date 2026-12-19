import * as T from 'three'
import { block, disc, rim, bead } from './goods.js'
import { combine, arc } from './craft.js'

export function paper() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#ffe0a2'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 4900; i++) {
    ctx.fillStyle = i % 2 ? '#8a52141a' : '#fff9e536'
    ctx.fillRect((i * 179.53) % 512, (i * 133.17) % 512, 3, 1)
  }
  ctx.fillStyle = '#74351d'
  ctx.font = '52px Marck, cursive'
  ctx.fillText('Туда и обратно', 70, 84)
  ctx.font = '32px Marck, cursive'
  ;[
    'За круглой дверью дома',
    'начинается тропа.',
    'Мимо сада и старой ивы',
    'она бежит за холмы.',
    'А за ними виднеются горы',
    'и тянется дорога вдаль…',
    '                Бильбо',
  ].forEach((line, i) => ctx.fillText(line, 35, 147 + i * 46, 440))
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshLambertMaterial({ map })
}
// The desk and both bookcases share the same boards, paper, gilt and round spine.
function binding(c, bands = [-0.212, -0.185, 0.185, 0.212]) {
  const stack = [block(0xe4c491, 0, 0, 0, 0.473, 0.083, 0.349, 2)]
  for (const s of [-1, 1])
    stack.push(block(c, 0, 0.048 * s, 0, 0.504, 0.013, 0.382, 1))
  stack.push(
    disc(c, 0, 0.055, 0.504, 16, 1)
      .rotateZ(Math.PI / 2)
      .scale(1, 1, 0.6)
      .translate(0, 0, 0.172),
  )
  for (const x of bands)
    stack.push(
      rim(0xd6a34d, 0, 0.055, 0.004)
        .rotateZ(Math.PI / 2)
        .scale(1, 1, 0.62)
        .translate(x, 0, 0.172),
    )
  for (const z of [-0.155, 0.155])
    stack.push(block(0xc89847, 0, 0.055, z, 0.431, 0.002, 0.006))
  for (const x of [-0.216, 0.216])
    stack.push(block(0xc89847, x, 0.055, 0, 0.006, 0.002, 0.31))
  stack.push(block(0xc89847, 0, 0.055, 0, 0.071, 0.003, 0.071).rotateY(0.785))
  return combine(stack)
}

export function upright(color, style) {
  const bands = [
    [-0.21, -0.18, 0.18, 0.21],
    [-0.19, -0.065, 0.12, 0.19],
    [-0.204, 0.16, 0.2],
  ]
  return binding(color, bands[style])
    .rotateZ(Math.PI / 2)
    .translate(0, 0.252, -0.205)
}
export function volumes() {
  const parts = []
  for (const [i, c] of [0x742f20, 0x453123, 0x375143].entries()) {
    const y = 0.989 + i * 0.11
    parts.push(
      binding(c)
        .rotateY(0.135 * i - 0.072)
        .translate(0, y, 0),
    )
  }
  return combine(parts)
}
export function quill() {
  const gold = 0xcf9645
  const parts = [
    disc(0x302525, 0.061, 0.092, 0.121, 12),
    rim(gold, 0.012, 0.09, 0.007),
    rim(gold, 0.124, 0.082, 0.009),
    disc(0x382323, 0.138, 0.059, 0.034),
    rim(gold, 0.157, 0.056, 0.007),
    disc(0x160f0c, 0.154, 0.049, 0.006),
  ]
  const point = (t) => [
    0.115 * t + 0.246 * t * t,
    0.148 + 0.707 * t,
    0.022 * Math.sin(t * 3),
  ]
  parts.push(
    arc([0, 0.25, 0.5, 0.75, 1].map(point), 0.009, 0xeed4a2, 21, 6, 0.22),
  )
  for (const side of [-1, 1])
    for (let i = 0; i < 52; i++) {
      const f = i / 52,
        t = 0.247 + f * 0.737
      const [x, y, z] = point(t)
      const w =
        (side > 0 ? 0.047 : 0.079) *
        Math.pow(Math.sin((Math.PI * (f + 0.035)) / 1.04), 0.64) *
        (i % 13 === 2 ? 0.69 : 1)
      const tip = [
        x + w * (side + 0.53),
        y + w * (1.55 - side * 0.48),
        z + 0.019 * Math.sin(f * 4),
      ]
      parts.push(
        arc(
          [[x, y, z], [(x + tip[0]) / 2, y + w * 0.42, z - 0.009], tip],
          0.009,
          i % 5 ? 0xffebc3 : 0xe4c894,
          3,
          3,
          0.18,
        ),
      )
    }
  parts.push(bead(gold, 0, 0.079, 0.094, 0.026, 0.031, 0.007))
  return combine(parts)
}
