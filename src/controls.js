export function controls(canvas, orbit, initial = false, changed = () => {}) {
  const pad = document.querySelector('#pad'),
    knob = pad.firstElementChild,
    run = document.querySelector('#run')
  const keys = new Set()
  let padId,
    lookId,
    running = false,
    x = 0,
    z = 0,
    lastX,
    lastY
  function drag(e) {
    const rect = pad.getBoundingClientRect(),
      r = rect.width * 0.36
    const dx = e.clientX - rect.x - rect.width / 2,
      dy = e.clientY - rect.y - rect.height / 2
    const k = Math.max(r, Math.hypot(dx, dy))
    x = dx / k
    z = dy / k
    knob.style.transform = `translate(${x * r}px,${z * r}px)`
  }
  function releasePad() {
    padId = undefined
    x = z = 0
    knob.style.transform = ''
  }
  function toggle() {
    running = !running
    changed(running)
    run.setAttribute('aria-pressed', String(running))
    run.querySelector('span').textContent = running ? 'Бег' : 'Шаг'
  }
  if (initial) toggle()
  // Secondary touches do not consistently synthesize click on iOS.
  let modePointer
  run.onpointerdown = (e) => {
    if (modePointer != null || e.button !== 0) return
    modePointer = e.pointerId
    run.setPointerCapture(modePointer)
  }
  run.onpointerup = (e) => {
    if (modePointer !== e.pointerId) return
    modePointer = undefined
    if (run.contains(document.elementFromPoint(e.clientX, e.clientY))) toggle()
  }
  run.onlostpointercapture = run.onpointercancel = (e) => {
    if (modePointer === e.pointerId) modePointer = undefined
  }
  run.onclick = (e) => {
    if (!e.detail && !e.pointerType) toggle()
  }
  function bind(el, down, move, end) {
    el.onpointerdown = (e) => {
      if (e.button === 0 && down(e)) el.setPointerCapture(e.pointerId)
    }
    el.onpointermove = move
    el.onlostpointercapture =
      el.onpointercancel =
      el.onpointerup =
        (e) => end(e.pointerId)
  }
  bind(
    pad,
    (e) => {
      if (padId == null) {
        padId = e.pointerId
        drag(e)
        return true
      }
    },
    (e) => {
      if (padId === e.pointerId) drag(e)
    },
    (id) => {
      if (id === padId) releasePad()
    },
  )
  bind(
    canvas,
    (e) => {
      if (lookId == null) {
        lookId = e.pointerId
        lastX = e.clientX
        lastY = e.clientY
        return true
      }
    },
    (e) => {
      if (e.pointerId === lookId) {
        orbit(e.clientX - lastX, e.clientY - lastY)
        lastX = e.clientX
        lastY = e.clientY
      }
    },
    (id) => {
      if (id === lookId) lookId = undefined
    },
  )
  window.onkeydown = (e) => keys.add(e.code)
  window.onkeyup = (e) => keys.delete(e.code)
  function reset() {
    keys.clear()
    releasePad()
    modePointer = undefined
    lookId = undefined
  }
  window.onblur = reset
  document.addEventListener('visibilitychange', reset)
  const key = (a, b) => Number(keys.has(a) || keys.has(b))
  return {
    reset,
    read: () => ({
      x: x + key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft'),
      z: z + key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp'),
      fast: running || keys.has('ShiftLeft') || keys.has('ShiftRight'),
    }),
  }
}
