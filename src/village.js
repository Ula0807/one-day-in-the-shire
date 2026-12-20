import { joyUI } from './joyUI.js'
import { scripts } from './joyText.js'
import { findTopics } from './findTalk.js'
import { reaction } from './joys.js'
import { relics } from './relics.js'
import { campaign, dialogueButton, goods, itemDetails } from './campaign.js'
import { lines } from './dialogues.js'
import { recipe, signal } from './story.js'
import { Room, entrances } from './rooms.js'
import { Vector3 } from 'three'
import { icon } from './icons.js'
import { figure } from './figures.js'
import { cast, step, line, moments, bearing, dialogueSpot } from './actors.js'
import {
  items,
  harvest,
  nearby,
  take,
  tend,
  distance,
  clearView,
} from './play.js'
import { gatherings } from './models.js'
import { height } from './terrain.js'
import { replaceProgress, newGame, newDay } from './storage.js'

const el = (id) => document.getElementById(id)
export function village(
  scene,
  camera,
  hero,
  rig,
  obstacles,
  input,
  save,
  write,
  audio,
  redraw,
) {
  const player = hero.root.position
  const drawFinds = gatherings(scene)
  const actors = cast()
  const poses = actors.map((a) => figure(scene, a))
  const targets = [...entrances, ...harvest, ...obstacles.benches]
  let quiet = false,
    seated = null,
    time = 0,
    speaker
  const rooms = new Map()
  let room, doorstep
  const joy = joyUI(save, write, input)
  const secrets = relics(scene, save)
  secrets.update(player)
  const story = campaign({
    joys: joy.log,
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
  })
  function crossDoor(obj) {
    input.reset()
    if (obj.enter) {
      if (!rooms.has(obj.id)) rooms.set(obj.id, new Room(obj))
      room = rooms.get(obj.id)
      doorstep = player.clone()
      room.scene.add(hero.root)
      player.copy(room.spawn)
      hero.root.rotation.y = Math.PI
      rig.transition(room, 0, player)
      notify(obj.pub ? 'Зелёный дракон' : 'Дом Бильбо Бэггинса')
    } else {
      const angle = room.door.a
      room = null
      scene.add(hero.root)
      player.copy(doorstep)
      hero.root.rotation.y = angle
      rig.transition(null, angle, player)
      toastEnd = 0
    }
    joy.pause()
    secrets.transition(room)
    joy.log.door(room?.door.id)
    story.transition(room)
    audio.transition(room)
    el('aside').hidden = true
    el('focus').hidden = true
  }
  const chat = el('chat')
  const topics = el('topics'),
    quote = el('quote'),
    next = el('next'),
    leave = el('leave')
  let strawScript, strawLine, exchange, answered, reply
  function ordinary() {
    topics.hidden = true
    quote.hidden = false
    leave.textContent = 'Попрощаться'
    next.hidden = false
    reply = strawScript ? null : reaction(save, speaker.id)
    if (reply) {
      el('speaker').textContent = speaker.name
      quote.textContent = reply.text
    } else talk()
  }
  function chooseTopic() {
    exchange = null
    answered = false
    reply = null
    const choices = strawScript ? [] : findTopics(save.joys.found, speaker.id)
    if (!choices.length) return ordinary()
    el('speaker').textContent = speaker.name
    quote.hidden = next.hidden = true
    topics.hidden = false
    leave.textContent = 'Уйти'
    topics.replaceChildren()
    function option(label, handler) {
      topics.append(
        dialogueButton(label, () => {
          if (!chat.open || topics.hidden) return
          handler()
          chat.scrollTop = 0
          next.focus()
        }),
      )
    }
    option('Обычный разговор', ordinary)
    for (const { label, lines } of choices) {
      option(label, () => {
        exchange = lines
        topics.hidden = true
        quote.hidden = next.hidden = false
        el('speaker').textContent = 'Ульяна'
        quote.textContent = lines[0]
      })
    }
    if (chat.open) topics.firstChild.focus()
  }
  function talk() {
    if (strawScript) {
      el('speaker').textContent = strawLine === 1 ? 'Пугало' : 'Ульяна'
      quote.textContent = strawScript[strawLine]
      next.hidden = strawLine === strawScript.length - 1
      return
    }
    el('speaker').textContent = speaker.name
    quote.textContent = line(speaker, save)
    write()
  }
  function confirmLine() {
    if (!chat.open) return
    joy.log.talk(speaker.id, reply)
    reply = null
  }
  next.onclick = () => {
    if (!chat.open || next.hidden) return
    if (exchange) {
      if (answered) {
        next.textContent = 'Дальше →'
        chooseTopic()
      } else {
        el('speaker').textContent = speaker.name
        answered = true
        quote.textContent = exchange[1]
        next.textContent = 'К темам'
      }
      return
    }
    if (strawScript) {
      if (chat.open && strawLine + 1 < strawScript.length) {
        strawLine++
        talk()
      }
      return
    }
    confirmLine()
    talk()
  }
  leave.onclick = () => {
    if (exchange || !topics.hidden) return chat.close()
    if (strawScript) {
      if (chat.open && strawLine === strawScript.length - 1)
        joy.log.finishScare(save.joys.scare)
    } else confirmLine()
    chat.close()
  }
  function faceSpeaker(a) {
    input.reset()
    const spot = dialogueSpot(player, a, room || obstacles, story.extra)
    player.set(spot.x, room ? 0 : height(spot.x, spot.z), spot.z)
    const facing = bearing(a, player)
    hero.root.rotation.y = bearing(player, a)
    hero.animate(0, 0, false)
    if (a.lines) {
      a.wait = 1.6
      a.walking = false
      a.yaw = facing
      poses[actors.indexOf(a)](player, time, true)
    }
    if (room) {
      const root = room.scene.getObjectByName(a.id)
      root.position.y = 0
      root.rotation.z = 0
      rig.update(player, 0)
      redraw(room.scene)
      return
    }
    // Let both faces clear the bottom sheet, preferring the less obstructed side.
    const x = (a.x + player.x) / 2,
      z = (a.z + player.z) / 2
    const targetY = (height(a.x, a.z) + player.y) / 2
    let reach = 0
    for (const side of [1, -1]) {
      const angle = facing + side * 1.04,
        s = Math.sin(angle),
        c = Math.cos(angle)
      const len = obstacles.boom(x, z, s, c, camera.aspect < 1 ? 3.5 : 2.03)
      if (len <= reach) continue
      reach = len
      camera.position.set(x + s * len, targetY + 1.35, z + c * len)
      camera.lookAt(x, targetY + (camera.aspect < 1 ? 0.89 : 0.8), z)
    }
    redraw()
  }
  function sit(obj) {
    input.reset()
    if (seated) {
      if (quiet) rig.leaveView()
      quiet = false
      player.copy(seated)
      seated = null
    } else {
      quiet = obj.id === 'quiet'
      if (quiet) rig.faceVillage(obj.a)
      seated = player.clone()
      const offset = 0.095
      hero.seatEdge = obj.seatFront == null ? null : obj.seatFront - offset
      player.set(
        obj.x + offset * Math.sin(obj.a),
        room ? 0 : height(obj.x, obj.z),
        obj.z + offset * Math.cos(obj.a),
      )
      hero.root.rotation.y = obj.a
    }
  }
  const tip = new Vector3()
  let selected,
    choice,
    pressed,
    toastEnd = 0
  const inventory = el('inventory'),
    actions = el('actions'),
    act = el('act')
  const paused = () => !!document.querySelector('dialog[open]')
  function notify(text) {
    el('toast').textContent = text
    el('toast').hidden = false
    toastEnd = Date.now() + (text.length > 40 ? 5200 : 2500)
  }
  function showItem(kind) {
    const slots = el('slots')
    for (const node of slots.children)
      node.setAttribute('aria-pressed', String(node.dataset.kind === kind))
    const [title, desc] = itemDetails(save, kind)
    el('detail').innerHTML = '<strong>' + title + '</strong><p>' + desc + '</p>'
  }
  function bag() {
    input.reset()
    el('slots').replaceChildren()
    el('wallet').innerHTML = icon('coins') + ' ' + save.story.coins + ' монет'
    for (const [kind, count] of Object.entries({
      ...save.bag,
      ...save.story.goods,
    })) {
      const [name] = items[kind] || goods[kind]
      const slot = document.createElement('button')
      slot.type = 'button'
      slot.dataset.kind = kind
      slot.setAttribute('aria-label', name + ' ' + count)
      slot.innerHTML = icon(kind) + '<span>' + count + '</span>'
      slot.onclick = () => showItem(kind)
      el('slots').append(slot)
    }
    showItem(Object.keys(items).find((k) => save.bag[k]) || 'apple')
    el('collected').textContent = 'Всего собрано за прогулки · ' + save.total
    inventory.showModal()
  }
  el('bag').innerHTML = icon('bag')
  el('bag').onclick = bag
  for (const d of document.querySelectorAll('dialog'))
    d.addEventListener('close', () => {
      input.reset()
      pressed = null
    })
  el('reset').onclick = () => el('confirm').showModal()
  el('restart').onclick = () => el('warning').showModal()
  let restarting = false
  function reset(dialog, create) {
    if (restarting || !el(dialog).open) return
    restarting = true
    input.reset()
    joy.pause()
    audio.reset()
    if (replaceProgress(save, create(save))) location.reload()
    else {
      restarting = false
      el(dialog).close()
      el('options').close()
      notify('Хранилище браузера недоступно')
    }
  }
  el('erase').onclick = () => reset('confirm', newDay)
  el('deleteProgress').onclick = () => reset('warning', newGame)
  function available() {
    const radioLabel = audio.broadcasting ? 'Выключить радио' : 'Включить радио'
    if (seated) {
      const stand = { label: 'Встать', key: 'stand' }
      return quiet ? [{ label: radioLabel, key: 'quiet/1' }, stand] : [stand]
    }
    const list = nearby(
      player,
      rig.yaw,
      [...(room ? room.targets : targets), ...story.extra, ...secrets.targets],
      room?.circles || obstacles.circles,
      save,
      Date.now(),
    )
    for (const entry of list)
      if (entry.key === 'quiet/1') entry.label = radioLabel
    const quests = story.actions()
    return [
      ...quests,
      ...list.filter(
        // Quest actions stay first. A resident with unlocked topics also
        // keeps their regular action in the existing cycle.
        (e) =>
          !e.obj.lines ||
          !quests.some((q) => q.obj === e.obj) ||
          findTopics(save.joys.found, e.obj.id).length > 0,
      ),
    ]
  }
  function update() {
    const list = available()
    if (!list.some((a) => a.key === choice)) choice = null
    const current = list.find((a) => a.key === choice) || list[0]
    if (current?.key !== selected?.key || current?.label !== selected?.label) {
      act.textContent = current?.label || ''
      selected = current
    }
    actions.hidden = !current
    el('change').hidden = list.length < 2
    return list
  }
  function cycle() {
    const list = update()
    if (list.length > 1) {
      choice =
        list[(list.findIndex((a) => a.key === selected.key) + 1) % list.length]
          .key
      update()
    }
  }
  function perform(key) {
    if (paused() || !key) return
    const entry = available().find((a) => a.key === key)
    if (!entry || selected?.key !== key) return
    const { obj } = entry
    if (!obj?.cup) hero.release()
    if (key === 'quiet/1') audio.toggleRadio(joy.log.heard, notify)
    else if (key === 'stand' || obj.bench) sit(obj)
    else if (obj.enter || obj.exit) crossDoor(obj)
    else if (entry.quest) {
      hero.root.rotation.y = bearing(player, obj)
      if (obj.lines) faceSpeaker(obj)
      if (entry.quest.id === 'cups') audio.mug()
      story.perform(entry)
    } else if (obj.lines || obj.id === 'scarecrow') {
      faceSpeaker(obj)
      speaker = obj
      strawScript = obj.id === 'scarecrow' ? scripts[save.joys.scare] : null
      strawLine = 0
      next.textContent = 'Дальше →'
      chooseTopic()
      chat.showModal()
      chat.scrollTop = 0
    } else if (obj.relic) {
      hero.root.rotation.y = bearing(player, obj)
      if (obj.remove) hero.reach()
      joy.interact(obj)
    } else if (room) {
      hero.root.rotation.y = bearing(player, obj)
      if (obj.cup) hero.drink(obj.cup)
      else hero.reach()
      if (room.door.pub && obj.id.endsWith('-mug')) audio.mug()
      notify(obj.use())
      if (obj.id === 'tea-mug') joy.log.tea()
    } else if (obj.actions) {
      const now = Date.now(),
        before = obj.ready
      const response = tend(save, obj, entry.label === 'Покормить', now)
      if (before !== obj.ready && obj.kind === 'sheep') {
        notify(lines.pet[Math.floor(Math.random() * lines.pet.length)])
      } else notify(response)
      if (before !== obj.ready) {
        hero.root.rotation.y = bearing(player, obj)
        hero.reach()
        joy.log.commit()
      }
    } else if (take(save, obj, Date.now())) {
      hero.reach()
      joy.log.gather(obj.kind)
      signal('item', obj.kind)
      const n = Object.keys(recipe).indexOf(obj.kind)
      notify(
        n >= 0 && save.story.q === 1 && save.story.step === 0
          ? lines.gather[n]
          : items[obj.kind][0] + ' +1',
      )
    }
    choice = key === 'quiet/1' ? key : null
    update()
  }
  act.onpointerdown = (e) => {
    pressed = {
      key: selected?.key,
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
    }
  }
  act.onpointercancel = () => {
    pressed = null
  }
  act.onpointerup = (e) => {
    if (
      pressed?.id === e.pointerId &&
      Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) < 12 &&
      document.elementFromPoint(e.clientX, e.clientY) === act
    )
      perform(pressed.key)
    pressed = null
  }
  act.onclick = (e) => {
    if (!e.detail && !e.pointerType) perform(selected?.key)
  }
  el('change').onclick = cycle
  window.addEventListener('keydown', (e) => {
    if (e.repeat || paused() || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.code === 'KeyE') perform(selected?.key)
    if (e.code === 'KeyQ') cycle()
    if (e.code === 'KeyJ') el('book').click()
    if (e.code === 'KeyI') bag()
  })
  function project(node, obj, offset) {
    node.hidden = !obj
    if (!obj) return
    tip
      .set(obj.x, (room ? 0 : height(obj.x, obj.z)) + offset, obj.z)
      .project(camera)
    node.hidden =
      tip.z > 1 ||
      tip.z < -1 ||
      Math.abs(tip.x) > 0.98 ||
      Math.abs(tip.y) > 0.97
    node.style.left = ((tip.x + 1) * innerWidth) / 2 + 'px'
    node.style.top = ((1 - tip.y) * innerHeight) / 2 + 'px'
  }
  let lastX = player.x,
    lastZ = player.z
  function tick(dt, elapsed) {
    const now = Date.now()
    camera.updateMatrixWorld()
    story.tick(dt)
    joy.tick(elapsed, now > toastEnd)
    if (!room && (player.x !== lastX || player.z !== lastZ)) {
      lastX = player.x
      lastZ = player.z
      secrets.update(player)
      if (!seated) joy.log.visit(player)
    }
    if (room) {
      room.tick(dt, camera.position)
      update()
      el('toast').hidden = now > toastEnd
      project(
        el('focus'),
        selected?.quest || selected?.obj?.relic ? null : selected?.obj,
        selected?.obj?.marker ?? 1.32,
      )
      return
    }
    time += dt
    for (const a of story.street) step(a, player, dt)
    const [talker, text] = moments(actors, time)
    actors.forEach((a, i) => {
      if (!a.location) poses[i](player, time)
    })
    const happy = story.extra
      .filter((a) => a.joy > 0)
      .sort((a, b) => b.joy - a.joy)[0]
    const subject = happy || talker
    const aside = el('aside')
    aside.hidden = true
    if (
      subject &&
      !rig.viewingTavern &&
      distance(subject, player) < 6 &&
      clearView(player, subject, obstacles.circles)
    ) {
      const message = happy ? '♥' : text
      if (aside.textContent !== message) aside.textContent = message
      aside.classList.toggle('heart', !!happy)
      project(aside, subject, subject.kind === 'sheep' ? 1.24 : 2.03)
    }
    drawFinds(save, player, now)
    update()
    el('toast').hidden = now > toastEnd
    const obj = selected?.quest || selected?.obj?.relic ? null : selected?.obj
    project(
      el('focus'),
      obj === subject && !aside.hidden ? null : obj,
      obj?.lines || obj?.kind === 'pony' ? 1.93 : obj?.actions ? 1.18 : 0.82,
    )
  }
  function canMove(x, z) {
    if (!secrets.clear(room, player, x, z)) return false
    for (const a of room ? story.extra : story.street) {
      if (a.kind === 'hen') continue
      const next = (x - a.x) ** 2 + (z - a.z) ** 2
      if (
        next < (a.kind === 'pony' ? 0.97 : a.lines ? 0.86 : 0.62) ** 2 &&
        next < distance(player, a) ** 2
      )
        return false
    }
    return true
  }
  return {
    paused,
    tick,
    canMove,
    get room() {
      return room
    },
    get seated() {
      return !!seated
    },
  }
}
