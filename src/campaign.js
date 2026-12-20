import { lines, isHeroLine } from './dialogues.js'
import {
  advance,
  chapters,
  flock,
  fold,
  guests,
  locationFor,
  objective,
  recipe,
  token,
} from './story.js'
import { clues, festival, shepherd } from './storyWorld.js'
import { harvest, items, distance, nearby } from './play.js'
import { entrances } from './rooms.js'
import { icon } from './icons.js'

const el = (id) => document.getElementById(id)
export const goods = {
  pie: ['Яблочный пирог', 'Для праздничного стола в таверне.'],
  basket: ['Корзина угощений', 'Угощения от Бильбо для праздника.'],
  cheese: ['Сыр', 'Подарок Сэма к вечернему столу.'],
  key: ['Старинный ключ', 'Открывает сундук за прудом.'],
  keepsake: [
    'Памятная монета Бильбо',
    'Семейная реликвия. Хранится отдельно от золота.',
  ],
}
const label = (k) => items[k]?.[0] || goods[k][0]
export function itemDetails(save, kind) {
  const [name, description] = items[kind] || goods[kind]
  const detail = goods[kind] ? 'Сюжетный предмет' : save.bag[kind]
  return [name + ' · ' + detail, description]
}
export const dialogueButton = (text, handler) => {
  const b = document.createElement('button')
  // Ignore the synthetic click from the tap that opened the sheet.
  let pressed = false
  b.textContent = text
  b.onpointerdown = () => {
    pressed = true
  }
  b.onpointercancel = () => {
    pressed = false
  }
  b.onclick = (e) => {
    if (pressed || !e.detail) handler()
  }
  return b
}
function storyTalk(script, name, done) {
  const dialog = el('storyTalk'),
    controls = el('replies')
  // Merry is already hosting. Keep his invitation lines in this conversation.
  const pages =
    script === 'party' ? [...lines.party, ...lines.tihon] : lines[script]
  let index = 0
  function show() {
    const hero = isHeroLine(script, index)
    el('storySpeaker').textContent = hero ? 'Ульяна' : name
    el('words').textContent = pages[index]
    const last = index === pages.length - 1
    const next = () => {
      if (last) {
        dialog.close()
        done()
      } else {
        index++
        show()
      }
    }
    controls.replaceChildren()
    if (script === 'sam' && !index) {
      for (const answer of lines.answers)
        controls.append(dialogueButton(answer, next))
    } else
      controls.append(dialogueButton(last ? 'Продолжить' : 'Дальше →', next))
    dialog.scrollTop = 0
  }
  show()
  dialog.showModal()
}
function journal(save, people) {
  const s = save.story,
    c = chapters[s.q],
    o = objective(save)
  let html =
    '<div class="summary">' +
    s.phase +
    '<span>' +
    icon('coins') +
    s.coins +
    '</span></div>'
  if (c) {
    const n = c.tasks.length + 1
    let done = o.finish ? n - 1 : Math.max(s.step, 0)
    if (o.id === 'recipe')
      done =
        Object.entries(recipe).reduce(
          (sum, [k, num]) => sum + Math.min(save.bag[k], num),
          0,
        ) / 9
    if (o.id === 'flock') done = s.sheep.filter((v) => v === 2).length / 3
    if (o.id === 'invite') done += (s.invited.length - 1) / (guests.length - 1)
    html +=
      '<div class="chapter">' +
      icon(c.art) +
      '<div><small>Задание ' +
      (s.q + 1) +
      ' из 5 · ' +
      people[c.giver].name +
      '</small><h2>' +
      c.title +
      '</h2></div></div><p>' +
      c.desc +
      '</p>'
    let details = ''
    if (s.q === 1 && !o.start)
      details = Object.entries(recipe)
        .map(
          ([k, num]) =>
            '<span>' +
            icon(k) +
            label(k) +
            ' ' +
            Math.min(save.bag[k], num) +
            ' / ' +
            num +
            '</span>',
        )
        .join('')
    if (s.q === 3 && !o.start)
      details = flock
        .map(
          ([name, , , , , place], i) =>
            '<span>' +
            name +
            ' · ' +
            [place, 'идёт за вами', '✓ в загоне'][s.sheep[i]] +
            '</span>',
        )
        .join('')
    if (s.q === 4 && s.step === 5)
      details = guests
        .map(
          (id) =>
            '<span>' +
            (s.invited.includes(id) ? '✓ ' : '') +
            people[id].name +
            '</span>',
        )
        .join('')
    let goal = o.goal
    if (o.id === 'flock' && s.sheep.includes(1))
      goal = 'Приведите овечек к зелёным флажкам у изгороди.'
    html +=
      '<div class="task"><small>Выполнено · ' +
      Math.floor(done) +
      ' / ' +
      n +
      '</small><progress max="' +
      n +
      '" value="' +
      done +
      '"></progress><strong>' +
      goal +
      '</strong><div class="checks">' +
      details +
      '</div></div>'
    html +=
      '<div class="prize">Награда ' +
      icon('coins') +
      c.reward +
      (c.item ? icon(c.item) + label(c.item) : '') +
      '</div>'
  } else html += '<h2>' + lines.final[1] + '</h2>'
  html +=
    '<details ' +
    (!c ? 'open' : '') +
    '><summary>Завершено · ' +
    s.q +
    ' / 5</summary>' +
    chapters
      .slice(0, s.q)
      .map((q) => '<p>✓ ' + q.title + '</p>')
      .join('') +
    '</details>'
  el('pages').innerHTML = html
  el('journal').showModal()
  el('journal').scrollTop = 0
}
export function campaign({
  scene,
  player,
  actors,
  poses,
  save,
  obstacles,
  rig,
  input,
  write,
  notify,
  project,
  redraw,
  joys,
}) {
  const s = save.story,
    people = Object.fromEntries(
      actors.filter((a) => a.lines).map((a) => [a.id, a]),
    )
  const roots = Object.fromEntries(
    Object.keys(people).map((id) => [id, scene.getObjectByName(id)]),
  )
  const outside = clues(scene, obstacles),
    follow = shepherd(scene, save, player, notify, write)
  const herd = follow(0, 0)
  let room,
    party,
    street = [],
    outdoorTargets = [],
    visitors = [],
    time = 0
  el('book').innerHTML = icon('book')
  el('book').onclick = () => {
    input.reset()
    journal(save, people)
  }
  el('ending').textContent = lines.final[0]
  el('epilogue').textContent = lines.final[1]
  function refresh() {
    outside.update(s)
    party?.update(s)
    const seats = [
      [-1.28, -2.61],
      [1.33, -1.47],
      [-1.44, 0.36],
      [1.69, 0.55],
      [-0.3, -1.16],
    ]
    visitors = []
    for (const [i, id] of guests.entries()) {
      const a = people[id],
        root = roots[id]
      a.location = locationFor(id, s)
      if (!a.location) continue
      a.walking = false
      const [x, z] = a.location === 'study' ? [-0.18, -1.54] : seats[i]
      a.x = x
      a.z = z
      if (a.location === room?.door.id) {
        visitors.push(a)
        if (root.parent !== room.scene) room.scene.add(root)
      } else root.removeFromParent()
    }
    street = actors.filter((a) => !a.location)
    outdoorTargets = [...street.filter((a) => a.kind !== 'hen'), ...herd]
  }
  refresh()
  function transition(next) {
    room = next
    if (room?.door.pub) party ??= festival(room)
    refresh()
  }
  function actionable(o) {
    if (!o) return []
    if (o.id === 'invite')
      return guests
        .filter(
          (id) =>
            !s.invited.includes(id) && people[id].location === room?.door.id,
        )
        .map((id) => people[id])
    if (o.room !== room?.door.id) return []
    if (people[o.id])
      return people[o.id].location === room?.door.id ? [people[o.id]] : []
    if (o.id === 'flock') return herd.filter((a, i) => !s.sheep[i])
    if (o.id === 'recipe') return []
    const obj = room ? party?.points[o.id] : outside.points[o.id]
    return obj ? [obj] : []
  }
  function actions() {
    const o = objective(save)
    return actionable(o).flatMap((a) => {
      const id = o.id === 'flock' ? a.name : a.id
      const obj = {
        ...a,
        actions: [
          o.id === 'flock'
            ? 'Позвать · ' + id
            : o.label +
              (a.name && !['merry', 'pippin'].includes(o.script)
                ? ' · ' + a.name
                : ''),
        ],
      }
      const entries = nearby(
        player,
        rig.yaw,
        [obj],
        room?.circles || obstacles.circles,
        save,
        Date.now(),
      )
      return entries.map((e) => ({
        ...e,
        obj: a,
        key: 'quest/' + token(s) + '/' + id,
        quest: { id, o, expected: token(s) },
      }))
    })
  }
  function perform({ obj, quest: { id, o, expected } }) {
    const script = o.id === 'invite' ? id : o.script
    function complete() {
      const before = s.coins
      if (!advance(save, expected, id)) return
      joys.plot(script && obj.lines ? obj.id : null)
      refresh()
      if (s.q === 5) {
        tick(0)
        redraw(room.scene)
        el('final').showModal()
      } else if (o.id === 'flock')
        notify(lines.sheep[flock.findIndex(([name]) => name === id)])
      else if (s.coins > before)
        notify(
          '+' +
            (s.coins - before) +
            ' монет · ' +
            (o.id === 'unlock'
              ? 'Памятная монета Бильбо'
              : 'Задание выполнено'),
        )
      else if (o.finish) notify('Задание выполнено · ' + chapters[s.q].title)
      else if (o.id === 'invite')
        notify('Приглашено · ' + (s.invited.length - 1) + ' / 4')
      else notify(objective(save).goal)
    }
    input.reset()
    if (script) storyTalk(script, obj.name || chapters[s.q].title, complete)
    else complete()
  }
  function hint(o) {
    if (o.id === 'invite' && room && actionable(o).length)
      return [people.ada, people.ada.name]
    if (room && room.door.id !== o.room) return [room.targets[0], 'Выход']
    if (o.room && !room)
      return [
        entrances.find((e) => e.id === o.room),
        o.room === 'study' ? 'Дом Бильбо' : 'Зелёный дракон',
      ]
    if (o.id === 'flock' && s.sheep.includes(1)) return [fold, 'Загон']
    const points =
      o.id === 'recipe'
        ? harvest.filter(
            (h) =>
              save.bag[h.kind] < recipe[h.kind] &&
              !(save.until[h.id] > Date.now()),
          )
        : actionable(o)
    if (o.id === 'invite' && !s.invited.includes('ada'))
      points.push(entrances.find((e) => e.id === 'study'))
    const p = points.reduce(
      (best, a) =>
        !best || distance(a, player) < distance(best, player) ? a : best,
      null,
    )
    if (p?.id === 'study') return [p, 'Дом Бильбо']
    return [p, p?.name || items[p?.kind]?.[0] || o.label]
  }
  function tick(dt) {
    time += dt
    if (!room) follow(dt, time)
    for (const [i, a] of visitors.entries()) {
      const root = roots[a.id]
      poses[actors.indexOf(a)](player, time, true)
      root.position.set(
        a.x,
        s.q === 5 ? 0.06 * Math.abs(Math.sin(time * 3 + i)) : 0,
        a.z,
      )
      root.rotation.set(
        0,
        Math.atan2(player.x - a.x, player.z - a.z),
        s.q === 5 ? 0.085 * Math.sin(3 * time + i) : 0,
      )
    }
    const o = objective(save),
      pin = el('questPin'),
      guide = el('guide')
    const [dest, title] = o ? hint(o) : []
    if (!dest) {
      guide.hidden = pin.hidden = true
      return
    }
    const d = distance(dest, player)
    const npc = !!dest.lines
    const ready = npc && o.finish
    const symbol = ready ? '✓' : npc && o.start ? '!' : '◆'
    if (pin.textContent !== symbol) pin.textContent = symbol
    pin.className = ready ? 'ready' : npc ? 'npc' : ''
    project(
      pin,
      dest,
      npc ? 2.19 : dest.kind === 'sheep' ? 1.45 : (dest.marker ?? 1.56),
    )
    if (d > 22) pin.hidden = true
    guide.hidden = d < 1.45 && !pin.hidden
    if (!guide.hidden) {
      const caption = title + ' · ' + Math.ceil(d) + ' м'
      if (el('way').textContent !== caption) el('way').textContent = caption
      el('needle').style.transform =
        'rotate(' +
        (Math.atan2(dest.x - player.x, player.z - dest.z) + rig.yaw) +
        'rad)'
    }
  }
  return {
    transition,
    perform,
    actions,
    tick,
    get street() {
      return street
    },
    get extra() {
      return room ? visitors : outdoorTargets
    },
  }
}
