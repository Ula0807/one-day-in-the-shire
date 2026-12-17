import * as T from 'three'
import { maps } from './materials.js'

// Keep the grain at world scale across the irregular blocks of each wall.
export function projectStone(g, scale = 1) {
  const { position: p, uv } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    uv.setXY(i, (x + 0.37 * z) * scale, (y - 0.76 * z) * scale)
  }
  return g
}
export function masonry(wall = false) {
  return new T.MeshLambertMaterial({
    map: maps[wall ? 'mossy_stone_wall' : 'lichen_rock'] || null,
    vertexColors: true,
    color: new T.Color().setScalar(wall ? 2.16 : 2.22),
  })
}
