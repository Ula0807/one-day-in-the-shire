import { ramp } from './music.js'

// Validate the browser's actual played ranges for this particular load.
// Small rounding differences at MP3 frame boundaries are allowed.
export function fullPlay(media) {
  const { duration, played } = media
  if (
    !media.ended ||
    media.error ||
    media.seeking ||
    media.muted ||
    media.volume === 0 ||
    media.playbackRate !== 1 ||
    !Number.isFinite(duration) ||
    duration <= 0
  )
    return false
  let through = 0
  for (let i = 0; i < played.length; i++) {
    if (played.start(i) > through + 0.065) return false
    through = played.end(i)
  }
  return through >= duration - 0.09 && media.currentTime >= duration - 0.09
}

// A single, lazy stream. The village decks are paused before the first
// sample of the song and resume at their old position after the fade.
export function receiverAudio(ctx, bus, music, base, allowed, world) {
  const media = new Audio()
  const gain = ctx.createGain()
  gain.gain.value = 0
  ctx.createMediaElementSource(media).connect(gain).connect(bus)
  let session,
    timer,
    tail = false,
    held = false
  const audible = () => !held && allowed() && ctx.state === 'running'
  let softened = false
  function soften(on) {
    if (on === softened) return
    softened = on
    ramp(world, on ? 0.25 : 1, ctx.currentTime, on ? 0.45 : 0.8)
  }
  // Ignore the silent Safari priming clip. Wait for real playback, including
  // after a buffering interruption, before lowering the village sounds.
  media.onplaying = () => {
    if (session?.started && !media.paused && audible()) soften(true)
  }
  media.onwaiting = media.onpause = () => soften(false)
  function pause() {
    soften(false)
    clearTimeout(timer)
    media.pause()
    tail = false
    ramp(gain.gain, 0, ctx.currentTime, 0)
  }
  function finish() {
    pause()
    music.suspend()
    if (allowed()) music.resume()
  }
  function stop(fade = true) {
    if (!session && !tail) return
    soften(false)
    session = null
    clearTimeout(timer)
    if (!fade || media.paused || !audible()) return finish()
    tail = true
    ramp(gain.gain, 0, ctx.currentTime, 0.32)
    timer = setTimeout(finish, 355)
  }
  function fail(s) {
    if (!s || s !== session) return
    stop(false)
    s.notify('Не удалось включить радио. Попробуйте ещё раз.')
  }
  function play(s) {
    if (!audible() || s !== session) return
    if (!s.started) {
      music.suspend()
      s.started = true
      media.src = base + 'music/secret_bench_crime_chronicle.mp3'
      media.load()
    }
    ramp(gain.gain, s.level, ctx.currentTime, 0)
    media.play().catch(() => {
      if (audible() && session === s && media.paused) fail(s)
    })
  }
  media.onerror = () => {
    if (media.error && session?.started) fail(session)
  }
  media.onseeking = () => {
    if (session?.started) session.invalid = true
  }
  media.onratechange = media.onvolumechange = () => {
    if (
      session?.started &&
      (media.playbackRate !== 1 || media.volume === 0 || media.muted)
    )
      session.invalid = true
  }
  media.onended = () => {
    if (!session?.started || !media.ended) return
    const s = session
    const completed = audible() && s.inside() && !s.invalid && fullPlay(media)
    stop(false)
    if (completed) s.complete()
  }
  function hold(value) {
    held = value
    if (!session && !tail) return
    if (tail) {
      finish()
      return
    }
    if (held || ctx.state !== 'running') {
      pause()
      music.suspend()
    } else if (session && media.paused) play(session)
  }
  const stateChanged = () => hold(held)
  ctx.addEventListener('statechange', stateChanged)
  return {
    get active() {
      return !!session
    },
    get busy() {
      return !!session || tail
    },
    start(inside, complete, notify) {
      if (session || tail || !allowed()) return
      const s = (session = {
        level: 0.92,
        inside,
        complete,
        notify,
        started: false,
      })
      // Use this gesture to authorize the element on mobile Safari. The
      // priming clip is silent on its own gain and never counts as listening.
      media.src = base + 'sfx/button_click.wav'
      media.play().catch(() => {})
      music.fadeOut()
      timer = setTimeout(() => play(s), 435)
    },
    move(d) {
      if (!session) return
      if (d > 5) return stop()
      const v = 0.92 - (0.69 * Math.max(0, d - 1.6)) / 3.4
      if (Math.abs(v - session.level) > 0.015) {
        session.level = v
        if (session.started) ramp(gain.gain, v, ctx.currentTime, 0.1)
      }
    },
    stop,
    hold,
    dispose() {
      session = null
      pause()
      ctx.removeEventListener('statechange', stateChanged)
      media.removeAttribute('src')
      media.load()
    },
  }
}
