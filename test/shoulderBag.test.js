import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Ray, Vector3 } from 'three'
import { createHero } from '../src/hero.js'

// Use the rendered triangles at the wrist and flap. Their projected outlines
// overlap in a front view even when the hand is clear of the bag in depth.
test('При посадке кисть огибает сумку, кожа не получает веса юбки', () => {
  const hero = createHero(),
    model = hero.root.children[0]
  const skin = model.children.find((n) => n.isSkinnedMesh)
  const { position, uv, skinIndex, skinWeight } = skin.geometry.attributes
  const arm = model.getObjectByName('elbow1').parent
  const hand = [],
    bag = [],
    points = new Map()
  const indices = skin.geometry.index.array
  for (let i = 0; i < indices.length; i += 3) {
    const k = indices[i],
      bone = skin.skeleton.bones[skinIndex.getX(k)]
    const wrist = bone === arm && position.getY(k) < 0.66
    const leather =
      uv.getX(k) > 0.75 &&
      uv.getX(k) < 1 &&
      position.getX(k) > 0.116 &&
      position.getY(k) < 0.592
    if (!wrist && !leather) continue
    const tri = [indices[i], indices[i + 1], indices[i + 2]].map((j) => {
      if (leather) {
        assert.equal(skinWeight.getZ(j) + skinWeight.getW(j), 0)
        assert.ok(uv.getX(j) > 0.75 && uv.getX(j) < 1)
      }
      if (!points.has(j)) points.set(j, new Vector3())
      return points.get(j)
    })
    ;(wrist ? hand : bag).push({ tri, box: new Box3() })
  }
  assert.ok(hand.length > 0 && bag.length > 400)
  const ray = new Ray(),
    result = new Vector3(),
    dir = new Vector3()
  function crosses(a, b) {
    for (let i = 0; i < 3; i++) {
      const from = a[i],
        to = a[(i + 1) % 3]
      ray.set(from, dir.subVectors(to, from).normalize())
      if (
        ray.intersectTriangle(...b, false, result) &&
        result.distanceToSquared(from) < to.distanceToSquared(from)
      )
        return true
    }
    return false
  }
  for (const sitting of [true, false]) {
    for (let frame = 0; frame < 36; frame++) {
      hero.animate(1 / 60, 0, sitting)
      hero.root.updateMatrixWorld(true)
      for (const [id, p] of points) skin.getVertexPosition(id, p)
      for (const t of bag) t.box.setFromPoints(t.tri)
      for (const t of hand) {
        t.box.setFromPoints(t.tri)
        for (const o of bag)
          if (t.box.intersectsBox(o.box))
            assert.ok(
              !crosses(t.tri, o.tri) && !crosses(o.tri, t.tri),
              'кадр ' + frame,
            )
      }
    }
  }
})
