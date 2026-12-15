import { restoreStory } from './story.js'
export const items = {
  apple: ['Яблоко', 'Сочное, с красным бочком. Угостите пони в саду.'],
  mushroom: [
    'Гриб',
    'Пахнет лесом. Для будущего рагу стоит спросить совета у повара.',
  ],
  daisy: ['Ромашка', 'Любит, не любит… Пригодится для букета.'],
  poppy: ['Мак', 'Алые лепестки. В засушенном виде украсят открытку.'],
  lavender: ['Лаванда', 'Пахнет тёплым лугом. Для будущих душистых букетов.'],
  honey: ['Мёд', 'Цветочный мёд из яблоневого сада.'],
  mint: ['Мята', 'Душистые листья для чая.'],
}
const verbs = {
  honey: 'Взять мёд',
  mint: 'Сорвать мяту',
  daisy: 'Сорвать ромашку',
  lavender: 'Сорвать лаванду',
  poppy: 'Сорвать мак',
}
const places = {
  apple: [
    [-1.16, 7.15],
    [-3.4, 5.35],
    [-5, 6.45],
    [-6.7, 8.35],
    [-4.8, 9.43],
    [-8, 10],
    [-9.3, 7],
    [-12.6, 7.45],
    [-12, 11.3],
  ],
  mushroom: [
    [-4.1, 8.9],
    [-6.85, 6.64],
    [-9.73, 2],
    [-9.18, 1.73],
    [4.4, 9.24],
    [6.3, 10.38],
    [-4.2, -9.6],
    [7, -13.6],
  ],
  daisy: [
    [1.25, 6.38],
    [-2.8, 3.8],
    [5.3, 4.7],
    [10.55, -4],
    [-1.6, -7.3],
    [6.4, 12.85],
  ],
  poppy: [
    [-1.68, 5.22],
    [2.67, 2.95],
    [5.75, -0.38],
    [3.1, -7],
    [-9, 9.1],
    [-2.2, -9.86],
  ],
  lavender: [
    [1.97, 4.76],
    [-3.27, 2.85],
    [5.34, 2.86],
    [10.68, -2.17],
    [0.92, -9.32],
    [-7, -6.23],
  ],
  honey: [
    [-7, 6],
    [-15, 7],
  ],
  mint: [
    [5.2, 3.8],
    [9, 8.68],
    [13.45, 7.53],
  ],
}
export const harvest = Object.entries(places).flatMap(([kind, points]) =>
  points.map(([x, z], i) => ({
    id: kind + '-' + i,
    kind,
    x,
    z,
    range: 1.55,
    delay: 90000 + i * 17000 + kind.length * 1800,
  })),
)
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function clearView(a, b, circles, pad = 0) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  for (const c of circles) {
    if (b.parts?.includes(c)) continue
    const t = Math.max(
      0,
      Math.min(
        1,
        ((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz || 1),
      ),
    )
    if (
      (a.x + t * dx - c.x) ** 2 + (a.z + t * dz - c.z) ** 2 <
      (c.r + pad) ** 2
    )
      return false
  }
  return true
}
export function nearby(player, yaw, targets, circles, save, now) {
  const found = []
  for (const obj of targets) {
    const d = distance(player, obj)
    if (
      d > obj.range ||
      save.until[obj.id] > now ||
      !clearView(player, obj, circles, 0.09)
    )
      continue
    const facing =
      ((player.x - obj.x) * Math.sin(yaw) +
        (player.z - obj.z) * Math.cos(yaw)) /
      (d || 1)
    const actions = obj.actions || [
      verbs[obj.kind] || 'Собрать ' + items[obj.kind][0].toLowerCase(),
    ]
    actions.forEach((label, i) =>
      found.push({
        obj,
        label,
        key: obj.id + '/' + i,
        score: d - facing * 0.49 + i * 0.05,
        index: i,
      }),
    )
  }
  return found.sort((a, b) => a.score - b.score)
}
export function take(save, obj, now) {
  if (!items[obj.kind] || save.until[obj.id] > now) return false
  save.until[obj.id] = now + obj.delay
  save.bag[obj.kind]++
  save.total++
  return true
}
export function tend(save, actor, feed, now) {
  if (actor.ready > now) return 'Подождите немного'
  if (feed) {
    if (actor.kind !== 'pony' || !save.bag.apple) return 'В сумочке нет яблок'
    if (save.story?.q === 1 && save.story.step === 0 && save.bag.apple <= 3)
      return 'Три яблока отложены для Бильбо'
    save.bag.apple--
  }
  if (actor.kind === 'sheep') save.story.pets++
  else if (feed) save.stats.feeds++
  else save.stats.ponyPets++
  actor.ready = now + 2200
  actor.joy = 2.1
  return feed
    ? 'Пони доволен! Яблоко −1'
    : actor.kind === 'pony'
      ? 'Пони уткнулся вам в ладонь'
      : 'Овечка довольно кивает'
}
export function fresh() {
  return {
    version: 1,
    story: restoreStory(),
    bag: Object.fromEntries(Object.keys(items).map((key) => [key, 0])),
    until: {},
    total: 0,
    stats: { completed: 0, feeds: 0, ponyPets: 0 },
    sound: {},
    achievements: [],
    quality: 'medium',
    running: false,
    diagnostics: false,
    lines: {},
  }
}
