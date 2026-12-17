import { height } from './terrain.js'

// Keep the original exclusion lines until seeded plants have been scattered.
// Only the orchard, pond, eastern garden and vegetable plot need rails.
// The two legs of the orchard fence share their corner post.
const lines = [
  [-2.2, 6, -3.6, 10, 3, 'orchard'],
  [-3.6, 10, -8, 12, 3, 'orchard'],
  [-9, 3, -6.8, 3.8, 2, null],
  [2.6, 4.1, 3.7, 8.6, 3, 'pond'],
  [6.6, 0.1, 10, -1, 3, 'east'],
  [12, -1, 15, -5, 3, 'plot'],
  [-8, -5, -5, -6, 2, null],
  [3, -9, 7, -8, 3, null],
]

export function fences({ put, stick, rand }, obstacles, shade) {
  const posts = new Set()
  const start = obstacles.circles.length
  const solid = []
  for (const [x, z, u, v, count, site] of lines) {
    let last
    for (let i = 0; i <= count; i++) {
      const h = 0.99 + rand() * 0.1,
        angle = rand(),
        lean = (rand() - 0.5) * 0.046
      // The vegetable beds moved east after the landscape was seeded.
      const f = i / count
      const px = site === 'plot' ? 15.06 + 0.12 * f : x + (u - x) * f
      const pz = site === 'plot' ? -1.52 - 5.66 * f : z + (v - z) * f
      const y = height(px, pz)
      const key = px.toFixed(3) + ',' + pz.toFixed(3)
      if (site && !posts.has(key)) {
        posts.add(key)
        put('log', 0x92502a, px, y + 0.42, pz, 0.106, h, 0.106, 0, angle, lean)
        shade(px, pz, 0.55)
      }
      if (last) {
        const [a, b, c] = last
        if (site)
          for (const dy of [0.31, 0.71])
            stick(0xac6537, [a, b + dy, c], [px, y + dy, pz], 0.066)
        for (let j = 0; j <= 4; j++) {
          const t = (i - j / 4) / count
          obstacles.add(x + (u - x) * t, z + (v - z) * t, 0.125)
          if (site && (i === 1 || j < 4))
            solid.push([px + ((a - px) * j) / 4, pz + ((c - pz) * j) / 4])
        }
      }
      last = [px, y, pz]
    }
  }
  const end = obstacles.circles.length
  return () => {
    obstacles.circles.splice(start, end - start)
    for (const [x, z] of solid) obstacles.add(x, z, 0.125)
  }
}
