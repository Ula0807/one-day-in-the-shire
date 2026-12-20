import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { createHero } from '../src/hero.js'
import { figure } from '../src/figures.js'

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

test('Ульяна сохраняет одну сетку, сгибы локтей и моргание на атласе', () => {
  const hero = createHero()
  const meshes = []
  hero.root.traverse((node) => {
    if (node.isSkinnedMesh) meshes.push(node)
  })
  assert.equal(meshes.length, 1)
  const [skin] = meshes
  assert.equal(skin.skeleton.bones.length, 15)
  assert.ok(skin.geometry.index.count / 3 <= 38000)
  for (const attr of Object.values(skin.geometry.attributes)) {
    assert.ok(attr.array.every(Number.isFinite))
  }

  const shader = { uniforms: {}, fragmentShader: '' }
  skin.material.onBeforeCompile(shader)
  const { lid } = shader.uniforms
  assert.equal(lid.value, 0)
  hero.animate(2.7575, 0, false)
  assert.ok(lid.value > 0 && lid.value < 5)
  hero.animate(0.0475, 0, false)
  assert.equal(lid.value, 5)
  hero.animate(0.1, 0, false)
  assert.equal(lid.value, 0)
})

test('Пять портретов используют разные участки атласа и независимо моргают', () => {
  const scene = new Scene()
  const regions = new Set()
  const lids = []
  for (const id of ['ada', 'olh', 'ruta', 'tihon', 'plyusha']) {
    const actor = { id, kind: 'person', phase: 0, yaw: 0, x: 0, z: 0 }
    const pose = figure(scene, actor)
    const meshes = scene
      .getObjectByName(id)
      .children.filter((o) => o.isSkinnedMesh)
    assert.equal(meshes.length, 1)
    const [skin] = meshes
    assert.equal(skin.skeleton.bones.length, 15)
    assert.ok(skin.geometry.index.count / 3 <= 19600)
    for (const attr of Object.values(skin.geometry.attributes)) {
      assert.ok(attr.array.every(Number.isFinite))
    }
    const shader = { uniforms: {}, fragmentShader: '' }
    skin.material.onBeforeCompile(shader)
    const { tileUV, lid } = shader.uniforms
    regions.add(tileUV.value.toArray().join(','))
    lids.push(lid)
    pose(actor, 2.805, true)
    assert.equal(lid.value, 5)
    assert.ok(lids.slice(0, -1).every((other) => other.value === 0))
    pose(actor, 3, true)
    assert.equal(lid.value, 0)
  }
  assert.equal(regions.size, 5)
})

test('Пряди следуют за поворотом, портрет и уши остаются на кости головы', () => {
  const hero = createHero()
  const model = hero.root.children[0]
  const skin = model.children.find((n) => n.isSkinnedMesh)
  const tips = model.getObjectByName('hairTips')
  const { skinIndex, skinWeight, uv } = skin.geometry.attributes
  let hair = 0,
    face = 0
  for (let i = 0; i < skinIndex.count; i++) {
    let sum = 0
    for (let j = 0; j < 4; j++) {
      const weight = skinWeight.getComponent(i, j)
      assert.ok(weight >= 0 && weight <= 1)
      sum += weight
    }
    assert.ok(Math.abs(sum - 1) < 1e-6)
    if (skin.skeleton.bones[skinIndex.getX(i)] !== tips.parent) continue
    if (uv.getX(i) <= 1.6) {
      face++
      assert.equal(skinWeight.getX(i), 1)
    } else if (skinWeight.getY(i) > 0) {
      hair++
      assert.equal(skin.skeleton.bones[skinIndex.getY(i)], tips)
    }
  }
  assert.ok(face > 50 && hair > 50)
  hero.animate(1 / 60, 0, false)
  hero.root.rotation.y += 0.5
  hero.animate(1 / 60, 0, false)
  assert.ok(tips.rotation.y < -0.1 && tips.rotation.y >= -0.22)
  for (let i = 0; i < 60; i++) hero.animate(1 / 60, 0, false)
  assert.ok(Math.abs(tips.rotation.y) < 0.01)
})

test('Край накидки образует складки стоя, оба подола остаются выше стоп в движении', () => {
  const hero = createHero()
  const skin = hero.root.children[0].children.find((n) => n.isSkinnedMesh)
  const { position, uv } = skin.geometry.attributes
  const edges = [],
    back = []
  for (let i = 0; i < position.count; i++) {
    // The skirt and coat both turn under at v=0 on the fabric tile.
    const y = position.getY(i)
    if (
      uv.getX(i) <= 0.25 ||
      uv.getX(i) >= 0.5 ||
      uv.getY(i) !== 0 ||
      y < 0.14 ||
      y > 0.36
    )
      continue
    edges.push(i)
    if (position.getZ(i) < -0.2 && y > 0.23) back.push(y)
  }
  assert.ok(back.length > 10 && Math.max(...back) - Math.min(...back) > 0.03)
  const pt = new Vector3()
  for (const [speed, seated] of [
    [0, false],
    [2.24, false],
    [4.7, false],
    [0, true],
    [0, false],
  ]) {
    for (let frame = 0; frame < 32; frame++) {
      hero.animate(1 / 32, speed, seated)
      hero.root.updateMatrixWorld(true)
      for (const i of edges) assert.ok(skin.getVertexPosition(i, pt).y > 0.09)
    }
  }
})
