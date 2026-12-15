import { awards, finds, scripts, reader } from './joyText.js'
import { joys, progress } from './joys.js'
import { signal } from './story.js'

const el = (id) => document.getElementById(id)
function icon(id) {
  const image = new Image(68, 68)
  image.alt = ''
  image.src =
    import.meta.env.BASE_URL +
    'joy/' +
    (Object.hasOwn(finds, id) ? 'collectible_' : 'achievement_') +
    id +
    '.png'
  return image
}
function line(tag, text) {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

function tabs(dialog, base, extra, draw) {
  const [first, second] = dialog.querySelectorAll('.tabs button')
  function select(on) {
    first.setAttribute('aria-pressed', String(!on))
    second.setAttribute('aria-pressed', String(on))
    base.hidden = on
    extra.hidden = !on
    if (on) {
      draw(extra)
      extra.scrollTop = 0
    }
    dialog.scrollTop = 0
  }
  first.onclick = () => select(false)
  second.onclick = () => select(true)
  dialog.addEventListener('close', () => select(false))
}
function card(list, id, [title, description]) {
  const row = document.createElement('article')
  const body = document.createElement('div')
  body.append(line('strong', title), line('p', description))
  row.append(icon(id), body)
  list.append(row)
  return body
}

export function joyUI(save, write, input) {
  const notice = el('joyNotice'),
    queue = []
  const log = joys(save, write, (id) => queue.push(id))
  const j = save.joys
  function read(id) {
    input.reset()
    const [title, text] = reader[id]
    el('readTitle').textContent = title
    el('paper').textContent = text
    el('reader').showModal()
    el('reader').scrollTop = 0
    el('paper').scrollTop = 0
    if (id === 'grave') log.readGrave()
  }
  tabs(el('inventory'), el('resources'), el('collection'), (list) => {
    list.replaceChildren(line('h4', 'Найдено: ' + j.found.length + ' из 7'))
    if (!j.found.length)
      list.append(
        line('p', 'Шир полон маленьких тайн. Стоит лишь присмотреться'),
      )
    for (const id of j.found) {
      const body = card(list, id, finds[id])
      if (reader[id]) {
        const b = line(
          'button',
          id === 'bilbo_book' ? 'Открыть книгу' : 'Прочитать письмо',
        )
        b.type = 'button'
        b.onclick = () => read(id)
        body.append(b)
      }
    }
  })
  tabs(el('journal'), el('pages'), el('awards'), (list) => {
    const scores = progress(save)
    const unlocked = (id) => save.achievements.includes(id)
    list.replaceChildren(
      line(
        'h4',
        'Получено: ' + Object.keys(awards).filter(unlocked).length + ' из 21',
      ),
    )
    for (const [id, data] of Object.entries(awards)) {
      const done = unlocked(id)
      if (!done && !data[2]) {
        card(list, 'locked', ['???', 'Это маленькая тайна Шира'])
        continue
      }
      const body = card(list, id, data)
      if (!done) body.parentElement.className = 'muted'
      if (data[2]) {
        const [n, max] = scores[id]
        body.append(line('small', 'Условие: ' + data[2]))
        const bar = document.createElement('progress')
        bar.max = max
        bar.value = Math.min(max, n)
        bar.setAttribute('aria-label', data[0])
        const status = line(
          'footer',
          Math.min(n, max) + '/' + max + (id === 'under_the_stars' ? ' с' : ''),
        )
        status.prepend(bar)
        body.append(status)
      }
    }
  })
  function scare() {
    input.reset()
    const dialog = el('straw'),
      next = el('listen'),
      index = j.scare,
      script = scripts[index]
    let i = 0
    function show() {
      el('strawName').textContent = i === 1 ? 'Пугало' : 'Ульяна'
      el('strawLine').textContent = script[i]
      next.textContent = i === script.length - 1 ? 'Попрощаться' : 'Дальше →'
    }
    next.onclick = () => {
      if (!dialog.open) return
      if (++i < script.length) show()
      else {
        dialog.close()
        log.finishScare(index)
      }
    }
    show()
    dialog.showModal()
  }
  let left = 0,
    active = false
  function pause() {
    active = false
    log.flush()
  }
  window.addEventListener('blur', pause)
  window.addEventListener('pagehide', pause)
  document.addEventListener('visibilitychange', pause)
  const observer = new MutationObserver(pause)
  for (const d of document.querySelectorAll('dialog'))
    observer.observe(d, { attributeFilter: ['open'] })
  function tick(seconds, clear) {
    if (!document.hasFocus()) {
      active = false
      return
    }
    // The game loop stops on dialogs and hidden tabs. Discard the first interval on resume.
    if (active) log.walk(seconds)
    active = true
    if (!clear) {
      notice.hidden = true
      return
    }
    if (left <= 0 && queue.length) {
      const id = queue.shift(),
        item = finds[id]
      const title = line('div', (item || awards[id])[0])
      title.prepend(
        line('strong', item ? 'Коллекция пополнена!' : 'Новое достижение!'),
      )
      notice.replaceChildren(icon(id), title)
      left = 3
      signal(item ? 'item' : 'achievement', id)
    }
    const hide = left <= 0
    if (notice.hidden !== hide) notice.hidden = hide
    if (left > 0) left -= Math.min(seconds, 0.3)
  }
  return {
    log,
    tick,
    pause,
    interact(obj) {
      if (obj.id === 'grave') read('grave')
      else if (obj.id === 'scarecrow') scare()
      else if (log.find(obj.id)) {
        obj.remove()
        if (reader[obj.id]) read(obj.id)
      }
    },
  }
}
