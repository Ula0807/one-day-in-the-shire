// Two streaming elements share the same Web Audio clock. Only the outgoing
// track and its successor ever play together, including at the inn loop.
const fade = 2.5
const tracks = {
  shire_day: { next: 'exploration', trim: 1.33, level: 1 },
  exploration: { next: 'shire_day', trim: 0.66, level: 0.84 },
  tavern: { next: 'tavern', trim: 0, level: 0.91 },
}

export function ramp(param, value, time, duration = 0.04) {
  const start = param.value
  param.cancelScheduledValues(time)
  param.setValueAtTime(start, time)
  param.linearRampToValueAtTime(value, time + duration)
}

export function soundtrack(ctx, output, base) {
  const decks = [0, 1].map(() => {
    const media = new Audio()
    const gain = ctx.createGain()
    gain.gain.value = 0
    ctx.createMediaElementSource(media).connect(gain)
    gain.connect(output)
    return { media, volume: gain.gain, name: null }
  })
  let current, pending, room, timer
  let world = 'shire_day',
    position = 0
  let blocked = false
  const other = (d) => decks[d === decks[0] ? 1 : 0]
  const wanted = () => (room === 'tavern' ? 'tavern' : world)
  const level = (name) => tracks[name].level * (room === 'study' ? 0.32 : 1)
  const left = (d) =>
    d.media.duration - d.media.currentTime - tracks[d.name].trim

  function pause(d) {
    d.media.pause()
    if (d.name === world && d.media.currentTime > 0)
      position = d.media.currentTime
    d.until = 0
  }
  function prepare(d, name, restart = false) {
    if (d.name === name && !d.media.error) {
      // Reset a finished playlist entry once, including a deck that paused
      // in the silent tail. Seeking a paused MP3 to zero can stall WebKit.
      if ((restart && d.played) || d.media.ended) {
        d.media.load()
        d.played = false
      }
      return
    }
    pause(d)
    d.name = name
    d.played = false
    d.media.preload = 'auto'
    const offset = name === world ? position : 0
    d.media.onloadedmetadata = offset
      ? () => {
          d.media.onloadedmetadata = null
          d.media.currentTime = offset
        }
      : null
    d.media.src = base + 'music/' + name + '.mp3'
  }
  function playing(request) {
    const { d, name } = request
    if (request !== pending) return
    pending = null
    const now = ctx.currentTime
    if (current && current !== d) {
      ramp(current.volume, 0, now, fade)
      current.until = now + fade
    }
    if (name !== 'tavern' && name !== world) {
      world = name
      position = 0
    }
    current = d
    ramp(d.volume, level(name), now, fade)
  }
  function begin(d, name, restart = false) {
    prepare(d, name, restart)
    const request = (pending = { d, name, start: d.media.currentTime })
    d.until = 0
    d.played = true
    d.media
      .play()
      .then(() => playing(request))
      .catch(() => {
        if (pending !== request) return
        pending = null
        blocked = true // Retry from a gesture, never in a tight autoplay loop.
      })
  }
  function update() {
    if (!timer) return
    for (const d of decks) if (d.until && ctx.currentTime >= d.until) pause(d)
    if (pending) {
      // WebKit can deliver samples after a seek without resolving play().
      // A progressing media clock also confirms that playback has started.
      const m = pending.d.media
      if (
        !m.paused &&
        !m.seeking &&
        m.readyState >= 2 &&
        m.currentTime > pending.start + 0.06
      )
        playing(pending)
      return
    }
    if (blocked) return
    const name = wanted()
    if (current?.name !== name) {
      const spare = other(current)
      // Let a previous playlist overlap finish before reusing its element.
      if (spare.until && spare.name !== name) return
      begin(spare, name)
      return
    }
    const next = other(current)
    if (next.until) return
    const remaining = left(current)
    if (current.media.ended || remaining <= fade)
      begin(next, tracks[name].next, true)
    else if (remaining < 10) prepare(next, tracks[name].next, true)
  }
  return {
    zone(id) {
      if (room === id) return
      room = id
      if (pending && (id === 'tavern') !== (pending.name === 'tavern')) {
        pause(pending.d)
        pending = null
      }
      if (current && current.name === wanted())
        ramp(current.volume, level(current.name), ctx.currentTime, fade)
      update()
    },
    resume() {
      if (!timer) {
        timer = setInterval(update, 180)
        // Authorize both elements during the first gesture on WebKit.
        const spare = other(current || decks[0])
        if (!spare.name && !spare.media.src) {
          spare.media.src = base + 'sfx/button_click.wav'
          spare.media.play().catch(() => {})
        }
      }
      blocked = false
      if (
        current?.media.paused &&
        !current.media.ended &&
        !pending &&
        current.name === wanted()
      )
        begin(current, current.name)
      else update()
    },
    fadeOut() {
      clearInterval(timer)
      timer = null
      pending = null
      for (const d of decks) ramp(d.volume, 0, ctx.currentTime, 0.39)
    },
    suspend() {
      clearInterval(timer)
      timer = null
      pending = null
      for (const d of decks) {
        pause(d)
        ramp(d.volume, 0, ctx.currentTime, 0)
      }
    },
    dispose() {
      this.suspend()
      for (const { media } of decks) {
        media.removeAttribute('src')
        media.load()
      }
    },
  }
}
