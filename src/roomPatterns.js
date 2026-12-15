import * as T from 'three'

// Small local patterns for surfaces in the rooms.
function paint(size, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')
  c.scale(size / 512, size / 512)
  draw(c)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
const tau = 2 * Math.PI
function disc(c, x, y, r, fill) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fillStyle = fill
  c.fill()
}
let radial
export function haze() {
  return (radial ??= paint(64, (c) => {
    const g = c.createRadialGradient(256, 256, 2, 256, 256, 256)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.55, '#ffffff60')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)
  }))
}
export function windowGlass() {
  return paint(256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, '#88bbc6')
    g.addColorStop(0.48, '#fff6bb')
    g.addColorStop(1, '#b3b764')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)
    disc(c, 151, 154, 44, '#fffedf')
    for (let j = 0; j < 5; j++) {
      c.beginPath()
      c.moveTo(0, 512)
      for (let x = 0; x <= 512; x += 4) {
        const y = 236 + j * 43 + 32 * Math.sin(x * 0.012 + j * 4) + 13 * Math.cos(x * 0.023 + j)
        c.lineTo(x, y)
        if (j === 3 && x % 32 === 0) {
          c.fillStyle = '#455a39'
          c.fillRect(x, y - 42, 5, 45)
          const tree = new Path2D()
          tree.ellipse(x, y - 43, 12, 23 + 10 * Math.cos(x), 0, 0, tau)
          c.fill(tree)
        }
      }
      c.lineTo(512, 512)
      c.fillStyle = ['#a6b694', '#879960', '#b4c566', '#677f43', '#436346'][j]
      c.fill()
    }
  })
}
export function rug(pub) {
  return paint(512, (c) => {
    const colors = pub
      ? ['#394639', '#72834c', '#ad954f', '#545d37']
      : ['#724231', '#b0824c', '#41533c', '#ba944f']
    disc(c, 256, 256, 256, colors[0])
    for (let i = 1; i <= 29; i++) {
      const r = 251 - 8 * i
      disc(c, 256, 256, r, colors[pub && i > 6 ? 3 : Math.floor(i / 2) % 4])
      const count = Math.floor((tau * r) / 11)
      c.strokeStyle = '#ffdea258'
      c.lineWidth = 2
      for (let j = 0; j < count; j++) {
        const a = (j * tau) / count
        c.beginPath()
        c.arc(256, 256, r - 3, a, a + (0.75 * tau) / count)
        c.stroke()
      }
    }
    c.translate(256, 256)
    for (let i = 0; i < 16; i++) {
      c.rotate(tau / 16)
      c.beginPath()
      c.moveTo(0, -12)
      c.quadraticCurveTo(-22, -55, 0, -103)
      c.quadraticCurveTo(22, -55, 0, -12)
      c.fillStyle = '#c9a259'
      c.fill()
      disc(c, 0, -122, 5, '#ecc078')
    }
    disc(c, 0, 0, 21, '#8e532e')
    disc(c, 0, 0, 15, '#edc576')
  })
}
export function chart() {
  return paint(512, (c) => {
    c.fillStyle = '#e3bd7a'
    c.fillRect(0, 0, 512, 512)
    c.strokeStyle = '#926037'
    c.lineWidth = 3
    c.strokeRect(15, 15, 482, 482)
    c.strokeRect(21, 21, 470, 470)
    const river = new Path2D('M380 20 Q410 107 293 130 T265 258 Q315 298 213 355 T186 493')
    c.strokeStyle = '#668479'
    c.lineWidth = 6
    c.stroke(river)
    c.strokeStyle = '#795032'
    c.lineWidth = 2
    for (let i = 0; i < 37; i++) {
      const x = 39 + ((i * 137) % 430),
        y = 80 + Math.sin(i) * 28 + 0.54 * x
      c.beginPath()
      c.moveTo(x - 15, y)
      c.lineTo(x, y - 25)
      c.lineTo(x + 17, y)
      c.moveTo(x, y - 25)
      c.lineTo(x - 3, y - 5)
      c.stroke()
    }
    for (let i = 0; i < 58; i++) {
      const x = 39 + ((i * 83) % 423),
        y = 290 + 69 * Math.sin(i * 0.59) + (i % 4) * 19
      c.fillStyle = '#6b713d'
      c.fillRect(x, y, 3, 12)
      disc(c, x, y - 4, 6, '#757346')
    }
    c.strokeStyle = '#a4412d'
    c.lineWidth = 4
    c.setLineDash([6, 6])
    c.stroke(new Path2D('M55 405 Q85 277 148 275 T275 201 Q388 216 445 80'))
    for (const [x, y] of [
      [55, 405],
      [148, 275],
      [275, 201],
      [445, 80],
    ])
      disc(c, x, y, 7, '#9b3b23')
    c.fillStyle = '#603d22'
    c.font = 'italic 25px Georgia'
    c.fillText('Шир', 36, 449)
    c.fillText('Одинокая гора', 266, 62)
    c.translate(426, 427)
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8)
      c.fill(new Path2D('M-7 0 L0 -43 L7 0 Z'))
    }
    disc(c, 0, 0, 10, '#c78535')
  })
}
export function dial() {
  return paint(256, (c) => {
    disc(c, 256, 256, 256, '#ffe7b0')
    c.fillStyle = '#452315'
    c.font = 'bold 54px Georgia, serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 60; i++) {
      const a = (tau * i) / 60
      if (i % 5 === 0) c.fillText(String(i ? i / 5 : 12), 256 + 196 * Math.sin(a), 256 - 196 * Math.cos(a))
      disc(c, 256 + 235 * Math.sin(a), 256 - 235 * Math.cos(a), i % 5 === 0 ? 6 : 3, '#765132')
    }
  })
}
