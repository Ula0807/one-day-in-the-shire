import { projectStone, masonry, dampStone } from './masonry.js'
import * as T from 'three'
import { form, combine, finish } from './craft.js'
import { rim, block } from './goods.js'
import { haze } from './roomPatterns.js'
import { height } from './terrain.js'
import { models, stone } from './keepsakes.js'

function stump() {
  return combine(
    form(
      [
        [-0.17, 0.392],
        [0.035, 0.373],
        [0.137, 0.297],
        [0.451, 0.264],
        [0.472, 0.237, 0.237, 0, 0xeab773],
        [0.472, 0],
      ],
      0x895134,
      16,
      1,
      (p, c, a, t) => {
        p.x += 0.028 * (1 - t) * Math.sin(5 * a)
        c.multiplyScalar(0.84 + 0.13 * Math.cos(8 * a))
      },
    ),
    ...[0.065, 0.125, 0.202].map((r) => rim(0xbb7740, 0.472, r, 0.004)),
  )
}
function nest() {
  return combine(
    stone(0.282, 0.17, 0.236),
    stone(0.153, 0.277, 0.167, 0x867969).translate(-0.239, 0, -0.146),
    stone(0.21, 0.231, 0.131, 0x827464).translate(0.195, 0, -0.162),
    stone(0.131, 0.109, 0.147).translate(0.234, 0, 0.128),
  )
}
function rest() {
  return combine(
    block(0x875338, 0, 0.38, 0, 0.594, 0.083, 0.46, 1),
    ...[-1, 1].flatMap((s) =>
      [-1, 1].map((t) =>
        block(0x72432d, 0.227 * s, 0.17, 0.15 * t, 0.054, 0.34, 0.06, 1),
      ),
    ),
  )
}

// The barrel is part of the landscape and stays after the coin is taken.
export const caskSpot = { x: -14.98, z: -13.49, scale: 0.855, lift: 0.36 }

export const memorial = { x: -18.4, z: 5.85, treeX: -19.55, treeZ: 6.62 }
export const villageFacing = Math.atan2(-memorial.x, -memorial.z)
export function relics(scene, save) {
  const mineral = masonry()
  const shade = new T.MeshBasicMaterial({
    map: haze(),
    color: 0x261509,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  })
  const metal = new T.MeshPhongMaterial({
    vertexColors: true,
    specular: 0xffdd97,
    shininess: 27,
  })
  const solids = []
  const outdoor = [],
    library = [],
    roots = []
  let active = outdoor,
    furnished = false
  function place(id, x, z, y = 0, base, room) {
    const root = new T.Group()
    root.position.set(x, room ? 0 : height(x, z), z)
    root.name = 'spot-' + id
    if (id === 'grave') root.rotation.y = villageFacing
    ;(room?.scene || scene).add(root)
    if (!room) roots.push(root)
    const radius = {
      dragon_coin: 0.63,
      scarecrow: 0.38,
      grave: 0.55,
      wooden_sheep: 0.45,
      bilbo_book: 0.45,
    }[id]
    if (radius) solids.push({ x, z, radius, room })
    if (base) {
      const rock = id === 'mysterious_ring' || id === 'mysterious_letter'
      root.add(
        new T.Mesh(
          rock ? projectStone(base, 1.8) : base,
          rock ? mineral : finish,
        ),
      )
    }
    if (save.joys.found.includes(id)) return
    const mesh = new T.Mesh(
      models[id](),
      id === 'grave'
        ? [dampStone(), finish]
        : id === 'mysterious_ring' || id === 'dragon_coin'
          ? metal
          : finish,
    )
    mesh.name = id
    if (id === 'dragon_coin')
      mesh.geometry.translate(0, -0.127, 0).rotateZ(0.2).rotateX(-0.59)
    // Scale, shadow width and local height of the lowest contact point.
    // The parent and action radius stay in world units.
    const dimensions = {
      gandalf_hat: [0.7, 1.55, -0.058],
      lost_pipe: [0.55, 0.67, 0],
      mysterious_letter: [0.65, 0.91, 0],
      mysterious_ring: [0.35, 0.437, 0.009],
      dragon_coin: [0.34, 0.51, -0.0357],
      wooden_sheep: [0.73, 0.54, 0],
      bilbo_book: [0.6, 0.59, 0.0023],
    }[id]
    if (dimensions) {
      const [scale, size, bottom] = dimensions
      mesh.position.y = y - bottom * scale
      mesh.scale.setScalar(scale)
      const shadow = new T.Mesh(
        new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2),
        shade,
      )
      shadow.position.y = bottom + 0.003 / scale
      if (
        [
          'gandalf_hat',
          'lost_pipe',
          'mysterious_letter',
          'mysterious_ring',
        ].includes(id)
      ) {
        mesh.rotation.z = (height(x + 0.25, z) - height(x - 0.25, z)) * 2
        mesh.rotation.x = (height(x, z - 0.25) - height(x, z + 0.25)) * 2
      }
      if (id === 'lost_pipe') {
        shadow.scale.z = 0.59
        shadow.position.x = -0.14
      }
      if (id === 'bilbo_book' || id === 'wooden_sheep') shadow.scale.z = 0.55
      mesh.add(shadow)
    }
    root.add(mesh)
    const label =
      id === 'scarecrow'
        ? 'Поговорить'
        : id === 'grave'
          ? 'Прочитать надпись'
          : 'Подобрать'
    const list = room ? library : outdoor
    const target = { id, x, z, relic: true, actions: [label], range: 1.55 }
    if (room) target.parts = room.targets.find((t) => t.id === 'books').parts
    if (label === 'Подобрать')
      target.remove = () => {
        list.splice(list.indexOf(target), 1)
        root.remove(mesh)
        mesh.geometry.dispose()
        for (const child of mesh.children) child.geometry.dispose()
      }
    list.push(target)
  }
  place('gandalf_hat', -4.7, -21.5, 0.0151)
  place(
    'mysterious_ring',
    18.4,
    -11.27,
    0.0098,
    nest().translate(0.1, 0.04, -0.33),
  )
  place('lost_pipe', -5.84, 12.06, 0.0075)
  place(
    'mysterious_letter',
    9.3,
    11.94,
    -0.0088,
    stone(0.173, 0.118, 0.139).translate(-0.232, 0.074, -0.129),
  )
  place(
    'dragon_coin',
    caskSpot.x,
    caskSpot.z,
    caskSpot.lift + 0.4325 * caskSpot.scale,
  )
  place('wooden_sheep', 6.91, 8.87, 0.472, stump())
  place('grave', memorial.x, memorial.z)
  place('scarecrow', 12.7, -7.82)
  function update({ x, z }) {
    for (const root of roots)
      root.visible =
        (x - root.position.x) ** 2 + (z - root.position.z) ** 2 < 144
  }
  update({ x: 0, z: 8 })
  return {
    get targets() {
      return active
    },
    update,
    clear(room, p, x, z) {
      return solids.every(
        (o) =>
          o.room !== (room || undefined) ||
          (x - o.x) ** 2 + (z - o.z) ** 2 >=
            Math.min(o.radius ** 2, (p.x - o.x) ** 2 + (p.z - o.z) ** 2),
      )
    },
    transition(room) {
      active = room ? library : outdoor
      if (room?.door.pub) active = []
      else if (room && !furnished) {
        place('bilbo_book', -2.67, -3.295, 0.4215, rest(), room)
        furnished = true
      }
    },
  }
}
