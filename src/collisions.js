export const limit = 25
export class Obstacles {
  circles = []
  benches = []
  add(x, z, r, tall = false) {
    this.circles.push({ x, z, r, tall })
  }
  clear(x, z, pad = 0) {
    return this.circles.every((c) => Math.hypot(x - c.x, z - c.z) > c.r + pad)
  }
  move(p, dx, dz) {
    const x = p.x + dx,
      z = p.z + dz
    if (Math.hypot(x, z) > limit) {
      const k = limit / Math.hypot(x, z)
      p.x = x * k
      p.z = z * k
    } else {
      p.x = x
      p.z = z
    }
    for (let i = 0; i < 3; i++)
      for (const c of this.circles) {
        const a = p.x - c.x,
          b = p.z - c.z,
          r = c.r + 0.26
        if (a * a + b * b < r * r) {
          const d = Math.hypot(a, b)
          p.x = c.x + (d ? a / d : 1) * r
          p.z = c.z + (d ? b / d : 0) * r
        }
      }
    const radius = Math.hypot(p.x, p.z)
    if (radius > limit) {
      p.x *= limit / radius
      p.z *= limit / radius
    }
  }
  // Sweep from the camera target towards the desired camera position.
  boom(x, z, sx, sz, length) {
    for (const c of this.circles) {
      if (!c.tall) continue
      const dx = c.x - x,
        dz = c.z - z,
        t = dx * sx + dz * sz
      const q = (c.r + 0.13) ** 2 - (dx * sz - dz * sx) ** 2
      if (t > 0 && q > 0) length = Math.min(length, t - Math.sqrt(q))
    }
    return Math.max(0.45, length)
  }
}
