import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createHero } from '../src/hero.js'

test('Стопы Ульяны остаются над землёй на протяжении шага и бега', () => {
  const hero = createHero()
  let skin
  hero.root.traverse((node) => {
    if (node.isSkinnedMesh) skin = node
  })
  const vert = new Vector3()
  const feet = []
  for (let i = 0; i < skin.geometry.attributes.position.count; i++) {
    if (skin.geometry.attributes.position.getY(i) < 0.09) feet.push(i)
  }
  assert.ok(feet.length > 50)
  for (const speed of [0, 2.24, 4.7]) {
    for (let frame = 0; frame < 32; frame++) {
      hero.animate(1 / 32, speed, false)
      hero.root.updateMatrixWorld(true)
      for (const i of feet) {
        skin.getVertexPosition(i, vert)
        assert.ok(vert.y >= -0.002)
      }
    }
  }
})
