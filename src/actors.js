import { limit } from './collisions.js'
import { clearView, distance } from './play.js'

const people = [
  [
    'ada',
    'Бильбо',
    [
      [-1.42, 4.7, 4],
      [-2.2, 3.54, 1],
      [-3.93, 2.4, 6],
      [-2.4, 3.4, 2],
    ],
    [
      'Я пишу книгу о своих приключениях. Самое сложное — убедить читателя, что я не преувеличиваю.',
      'Драконы, тролли, гоблины… И всё-таки самые трудные переговоры в моей жизни были с родственниками.',
      'Гэндальф однажды сказал, что приключения полезны. Подозреваю, он просто не любил сидеть дома один.',
      'Чувствуй себя как дома. Только не настолько, чтобы начать обсуждать наследство.',
    ],
  ],
  [
    'olh',
    'Фродо',
    [
      [4.94, 3.22, 5],
      [3.58, 2, 2],
      [2.5, 1.52, 3],
      [4, 2.3, 1],
    ],
    [
      'После путешествия в Мордор я особенно ценю прогулки, в конце которых меня ждёт ужин, а не гибель всего живого.',
      'Иногда мне кажется, что я что-то забыл. Потом вспоминаю, что кольцо уничтожено, и сразу становится легче.',
      'Если кто-нибудь предложит тебе отправиться в необычайное путешествие, сначала уточни, сколько там будет завтраков.',
      'Раньше я мечтал увидеть мир. Теперь мечтаю, чтобы мир хотя бы ненадолго оставил меня в покое.',
    ],
  ],
  [
    'ruta',
    'Сэм',
    [
      [11.1, -3, 4],
      [11.16, -6.9, 5],
      [10.49, -5.2, 2],
      [10.9, -2.14, 3],
    ],
    [
      'Картофель — удивительная вещь. Его можно варить, жарить, запекать. А главное, он никогда не предлагает отправиться в Мордор.',
      'Рози говорит, что я слишком много времени провожу в огороде. Но помидоры хотя бы не перебивают.',
      'Даже после всех наших приключений я так и не понял, зачем эльфам столько песен. Хотя поют они красиво.',
      'В Мордоре я мечтал о картошке. Теперь, когда у меня есть картошка, я совершенно не мечтаю о Мордоре.',
    ],
  ],
  [
    'tihon',
    'Мерри',
    [
      [-0.82, -9.6, 6],
      [-1.38, -7.42, 1],
      [-0.93, -6.25, 2],
      [-0.68, -8.6, 2],
    ],
    [
      'У меня есть прекрасный план. Правда, Пиппин уже знает о нём, поэтому вероятность успеха значительно снизилась.',
      'Я считаю, что любое собрание должно начинаться с еды. И желательно ею же заканчиваться.',
      'Когда-то я сражался с Королём-чародеем. Теперь пытаюсь договориться с Пиппином о том, кто платит за эль. Второе оказалось сложнее.',
      'Если всё пошло не по плану, просто скажи, что это и был план.',
    ],
  ],
  [
    'plyusha',
    'Пиппин',
    [
      [0.83, -9.46, 6],
      [1.41, -8.04, 3],
      [0.58, -6.91, 2],
      [0.74, -8.5, 1],
    ],
    [
      'Гэндальф называл меня болваном. Думаю, это было что-то вроде почётного звания.',
      'Я больше не трогаю загадочные магические предметы. Без крайней необходимости. Или сильного любопытства.',
      'Ты случайно не знаешь, когда обед? Нет, предыдущий обед я прекрасно помню.',
      'Я стараюсь учиться на своих ошибках. Но их так много, что обучение займёт некоторое время.',
    ],
  ],
]
const beasts = [
  [
    'pony',
    'pony',
    [
      [-3.45, 4.82, 5],
      [-5.48, 5.63, 3],
      [-7.6, 5.37, 7],
      [-5.31, 4.87, 1],
    ],
  ],
  [
    'chestnut',
    'hen',
    [
      [-2.69, 2.05, 1],
      [-1.62, 1.98, 2],
      [-0.6, 3.4, 1],
    ],
  ],
  [
    'pepper',
    'hen',
    [
      [9.75, -3.3, 2],
      [9.6, -5.94, 1],
      [9.81, -4.58, 2],
    ],
  ],
  [
    'corn',
    'hen',
    [
      [1.88, -9.4, 1],
      [2.45, -10.65, 2],
      [1.75, -10.39, 1],
    ],
  ],
]
export function cast() {
  return [...people, ...beasts].map(([id, name, points, lines], i) => {
    const kind = lines ? 'person' : name
    const route = points.map(([x, z, rest]) => ({ x, z, rest }))
    const { x, z, rest } = route[0]
    return {
      id,
      kind,
      route,
      name,
      lines,
      x,
      z,
      wait: rest,
      index: 0,
      yaw: [0.56, 1, 1.2, 0.9, -0.85, 1.14, -0.6, 1, 1][i],
      phase: (kind === 'hen' ? i + 2 : i) * 2,
      speed: lines ? 0.78 : kind === 'hen' ? 1.1 : 0.58,
      joy: 0,
      walking: false,
      range: kind === 'pony' ? 2.15 : 1.85,
      actions: lines
        ? ['Поговорить · ' + name]
        : kind === 'pony'
          ? ['Покормить', 'Погладить']
          : ['Погладить'],
    }
  })
}
export function line(actor, save) {
  const i = (save.lines[actor.id] || 0) % actor.lines.length
  save.lines[actor.id] = (i + 1) % actor.lines.length
  return actor.lines[i]
}
export const bearing = (a, b) => Math.atan2(b.x - a.x, b.z - a.z)
export function step(a, player, dt) {
  a.joy = Math.max(0, a.joy - dt)
  a.wait = Math.max(0, a.wait - dt)
  a.walking = false
  const next = a.route[(a.index + 1) % a.route.length]
  const close = distance(a, player) < (a.kind === 'pony' ? 2.08 : 1.12)
  const look = !!a.joy || (close && a.kind === 'pony')
  if (a.wait && !look) return
  const angle = bearing(a, look ? player : next) - a.yaw
  const turn = Math.atan2(Math.sin(angle), Math.cos(angle))
  a.yaw += Math.sign(turn) * Math.min(Math.abs(turn), 3 * dt)
  if (
    look ||
    Math.abs(turn) > 0.35 ||
    (close && a.kind !== 'hen' && distance(player, next) < distance(a, next))
  )
    return
  const d = distance(a, next),
    stride = Math.min(d, a.speed * dt)
  if (d) {
    a.x += ((next.x - a.x) * stride) / d
    a.z += ((next.z - a.z) * stride) / d
  }
  a.phase += stride * (a.kind === 'hen' ? 19 : 7)
  a.walking = true
  if (d <= stride) {
    a.wait = next.rest
    a.index = (a.index + 1) % a.route.length
  }
}
// Each little exchange holds the speakers at their meeting point.
export function moments(actors, time) {
  const [, , , merry, pippin] = actors
  const beat = time % 30
  if (
    beat >= 8 ||
    merry.location ||
    pippin.location ||
    distance(merry, pippin) >= 2.4
  )
    return []
  merry.wait = pippin.wait = 0.5
  merry.yaw = bearing(merry, pippin)
  pippin.yaw = bearing(pippin, merry)
  return beat < 4 ? [merry, merry.lines[1]] : [pippin, pippin.lines[2]]
}

// Back up along the line of sight first, then try short side steps near furniture.
export function dialogueSpot(player, speaker, space, others) {
  const gap = ['ada', 'ruta'].includes(speaker.id) ? 1.24 : 1.14
  const d = distance(player, speaker)
  if (d >= gap) return player
  const angle = bearing(speaker, player)
  const neighbours = others
    .filter((a) => a !== speaker && a.kind !== 'hen')
    .map((a) => ({
      x: a.x,
      z: a.z,
      r: a.kind === 'pony' ? 0.97 : a.lines ? 0.8 : 0.55,
    }))
  for (const radius of [gap, 1.04, 0.96]) {
    if (d >= radius) break
    for (let i = 0; i < 13; i++) {
      const yaw = angle + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 12
      const x = speaker.x + Math.sin(yaw) * radius
      const z = speaker.z + Math.cos(yaw) * radius
      if (
        space.width
          ? Math.abs(x) > space.width - 0.43 || Math.abs(z) > space.depth - 0.43
          : Math.hypot(x, z) > limit
      )
        continue
      const spot = { x, z }
      if (
        clearView(player, spot, space.circles, 0.258) &&
        clearView(speaker, spot, space.circles, 0.09) &&
        neighbours.every(
          (n) =>
            distance(spot, n) >= n.r &&
            (distance(player, n) < n.r
              ? distance(spot, n) > distance(player, n)
              : clearView(player, spot, [n])),
        )
      )
        return spot
    }
  }
  return player
}
