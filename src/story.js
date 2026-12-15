import { lines } from './dialogues.js'

export const recipe = { apple: 3, honey: 1, mushroom: 3, mint: 2 }
export const guests = ['tihon', 'plyusha', 'ruta', 'olh', 'ada']
// The street has no room id. Derive locations on load as well as after each action.
export function locationFor(id, s) {
  if (s.q === 5 || (s.q === 4 && (id === 'tihon' || s.invited.includes(id))))
    return 'tavern'
  if (id === 'ada' && s.q >= 1) return 'study'
}
export const flock = [
  ['Облачко', 13.3, 8.1, 4.52, 7.46, 'у воды'],
  ['Пушинка', 0, -21, 5.57, 7.91, 'за таверной'],
  ['Булочка', -18, 1, 6.52, 7.41, 'на холме за яблонями'],
]
export const fold = { x: 5.5, z: 7.18 }
const phases = [
  'Утро',
  'Позднее утро',
  'Полдень',
  'Вторая половина дня',
  'Закат',
  'Вечер',
  'Праздничная ночь',
]
// The lanterns open the inn for guests. Starting the party completes the last quest.
export function dayStage({ q, step }) {
  if (q === 5) return 6
  if (q === 4 && step === 5) return 5
  return q
}
export const chapters = [
  {
    title: 'Дело о пропавшем пироге',
    giver: 'ruta',
    reward: 25,
    item: 'pie',
    art: 'pie',
    start: 'sam',
    end: 'samEnd',
    desc: 'Помогите Сэму вернуть яблочный пирог к вечернему празднику.',
    where: 'Найдите Сэма у грядок за прудом.',
    tasks: [
      [
        'sill',
        'Осмотреть окно',
        'Осмотрите правый подоконник дома с красной дверью рядом с грядками.',
        'sill',
      ],
      [
        'crumbs',
        'Изучить крошки',
        'Найдите след крошек на дорожке от дома Сэма.',
      ],
      ['tihon', 'Спросить Мерри', 'Расспросите Мерри у таверны.', 'merry'],
      [
        'plyusha',
        'Спросить Пиппина',
        'Поговорите с Пиппином у таверны.',
        'pippin',
      ],
      [
        'pie',
        'Забрать пирог',
        'Загляните за дерево справа от входа в таверну.',
        'pie',
      ],
    ],
  },
  {
    title: 'Чай, грибы и прочие неприятности',
    giver: 'ada',
    room: 'study',
    reward: 30,
    item: 'basket',
    art: 'tea',
    start: 'tea',
    end: 'teaEnd',
    desc: 'Соберите угощения к чаю. Бильбо ждёт вас у себя дома.',
    where: 'Зайдите в дом с зелёной дверью у сада и поговорите с Бильбо.',
    tasks: [
      [
        'recipe',
        '',
        'Соберите яблоки и мёд в саду, грибы под деревьями и мяту у воды.',
      ],
    ],
  },
  {
    title: 'Неожиданное наследство',
    giver: 'olh',
    reward: 50,
    item: 'keepsake',
    art: 'chest',
    start: 'inheritance',
    end: 'inheritanceEnd',
    desc: lines.inheritance[2],
    where: 'Поговорите с Фродо между прудом и деревней.',
    tasks: [
      ['oak', 'Осмотреть дуб', 'Найдите старый дуб на дальнем берегу пруда.'],
      ['stone', 'Осмотреть камень', 'Осмотрите камень рядом с дубом.'],
      ['key', 'Взять ключ', 'Найдите старинный ключ в траве у камня.', 'key'],
      ['cache', 'Найти сундук', 'Отыщите сундук дальше по берегу.'],
      [
        'unlock',
        'Открыть ключом',
        'Откройте найденный сундук старинным ключом.',
        'chest',
      ],
    ],
  },
  {
    title: 'Операция «Шерстяной побег»',
    giver: 'ruta',
    reward: 35,
    item: 'cheese',
    art: 'cheese',
    start: 'farm',
    end: 'farmEnd',
    desc: 'Верните трёх овечек в загон между изгородью и прудом. Их можно вести вместе.',
    where: 'Поговорите с Сэмом у грядок.',
    tasks: [['flock', '', 'Найдите овечек и позовите их за собой.']],
  },
  {
    title: 'Праздник, который почти не сорвался',
    giver: 'tihon',
    room: 'tavern',
    reward: 100,
    art: 'ale',
    start: 'party',
    desc: 'Устройте праздник в «Зелёном драконе» и соберите друзей.',
    where: 'Войдите в таверну и поговорите с Мерри у сцены.',
    tasks: [
      ['pie', 'Поставить пирог', 'Поставьте пирог на стол у камина.'],
      [
        'basket',
        'Поставить корзину',
        'Поставьте корзину на стол справа от входа.',
      ],
      ['cheese', 'Положить сыр', 'Положите сыр на стол слева от входа.'],
      ['cups', 'Расставить кружки', 'Расставьте кружки у барной стойки.'],
      ['lamps', 'Зажечь фонарики', 'Зажгите фонарики у сцены.'],
      [
        'invite',
        'Пригласить',
        'Пригласите Фродо, Сэма и Пиппина в деревне и Бильбо у него дома. Мерри уже в таверне.',
      ],
    ],
  },
]
export function restoreStory(raw) {
  const q = Number.isInteger(raw?.q) && raw.q >= 0 && raw.q <= 5 ? raw.q : 0
  const step =
    Number.isInteger(raw?.step) &&
    raw.step >= 0 &&
    raw.step <= [5, 0, 5, 0, 5][q]
      ? raw.step
      : -1
  const s = {
    q,
    step,
    invited: [],
    sheep: [0, 0, 0],
    pets: Number.isSafeInteger(raw?.pets) && raw.pets >= 0 ? raw.pets : 0,
  }
  if (q > 3) s.sheep = [2, 2, 2]
  if (q === 3 && step >= 0)
    s.sheep = s.sheep.map((_, i) =>
      [1, 2].includes(raw.sheep?.[i]) ? raw.sheep[i] : 0,
    )
  if (q === 4 && step === 5 && Array.isArray(raw.invited))
    s.invited = raw.invited.filter(
      (id, i) => guests.includes(id) && raw.invited.indexOf(id) === i,
    )
  return sync(s)
}
// Balances and one-off items come from milestones, never a second reward ledger.
function sync(s) {
  const { q, step } = s
  if (q === 4 && step >= 0 && !s.invited.includes('tihon'))
    s.invited.unshift('tihon')
  if (q === 5) s.invited = [...guests]
  s.phase = phases[dayStage(s)]
  s.coins =
    chapters.slice(0, q).reduce((n, c) => n + c.reward, 0) +
    (q === 2 && step === 5 ? 50 : 0)
  s.goods = {}
  if ((q > 0 || (q === 0 && step === 5)) && !(q > 4 || (q === 4 && step >= 1)))
    s.goods.pie = 1
  if (q >= 2 && (q < 4 || step < 2) && q < 5) s.goods.basket = 1
  if (q === 2 && step >= 3 && step < 5) s.goods.key = 1
  if (q >= 3 || (q === 2 && step === 5)) s.goods.keepsake = 1
  if (q === 4 && step < 3) s.goods.cheese = 1
  return s
}
export function objective(save) {
  const s = save.story,
    c = chapters[s.q]
  if (!c) return null
  const first = s.step < 0,
    task = c.tasks[s.step]
  const ready =
    !first &&
    (!task ||
      (task[0] === 'recipe' &&
        Object.entries(recipe).every(([k, n]) => save.bag[k] >= n)) ||
      (task[0] === 'flock' && s.sheep.every((v) => v === 2)) ||
      (task[0] === 'invite' && s.invited.length === guests.length))
  if (first || ready)
    return {
      id: c.giver,
      room: c.room,
      start: first,
      finish: ready,
      label: first
        ? 'Взять задание'
        : s.q === 4
          ? 'Начать праздник'
          : 'Сдать задание',
      goal: first
        ? c.where
        : s.q === 4
          ? 'Начните праздник у Мерри в таверне.'
          : s.q === 1
            ? 'Отнесите угощения Бильбо домой.'
            : s.q === 2
              ? 'Вернитесь к Фродо у пруда.'
              : 'Вернитесь к Сэму у грядок.',
      script: first ? c.start : c.end,
    }
  const [id, label, goal, script] = task
  return {
    id,
    label,
    goal,
    script,
    room: s.q === 4 && id !== 'invite' ? 'tavern' : undefined,
  }
}
export const events = new EventTarget()
export function signal(type, detail) {
  events.dispatchEvent(new CustomEvent(type, { detail }))
}
export function token(s) {
  return [s.q, s.step, s.invited.length, ...s.sheep].join('/')
}
export function advance(save, expected, id) {
  const s = save.story,
    o = objective(save)
  if (!o || expected !== token(s)) return false
  const before = s.coins,
    goods = s.goods
  if (o.id === 'flock') {
    const i = flock.findIndex(([name]) => name === id)
    if (i < 0 || s.sheep[i]) return false
    s.sheep[i] = 1
  } else if (o.id === 'invite') {
    if (!guests.includes(id) || s.invited.includes(id)) return false
    s.invited.push(id)
  } else {
    if (o.id !== id || id === 'recipe') return false
    if (o.finish) {
      if (s.q === 1)
        for (const [k, n] of Object.entries(recipe)) save.bag[k] -= n
      s.q++
      if (s.q === 5) save.stats.completed++
      s.step = -1
    } else s.step++
  }
  sync(s)
  if (o.start) signal('quest-start', s.q + 1)
  for (const kind of Object.keys(s.goods))
    if (!goods[kind]) signal('item', kind)
  if (s.coins > before) signal('reward', s.coins - before)
  if (o.finish) signal('quest-end', s.q)
  if (s.q === 5) signal('story-end', s.coins)
  return true
}
