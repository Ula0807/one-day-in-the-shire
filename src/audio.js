import { receiverAudio } from './radio.js'
import { corner } from './corner.js'
import { events } from './story.js'
import { pond } from './terrain.js'
import { ramp, soundtrack } from './music.js'

const defaults = { master: 75, music: 60, effects: 65, ambience: 55 }
export function preferences(raw) {
  const values = { muted: raw?.muted === true }
  for (const [key, fallback] of Object.entries(defaults))
    values[key] = Number.isFinite(raw?.[key])
      ? Math.max(0, Math.min(100, raw[key]))
      : fallback
  return values
}

function near(distance, inner, outer) {
  const t = Math.max(0, Math.min(1, (distance - inner) / (outer - inner)))
  return 1 - t * t * (3 - 2 * t)
}

// Return [gain, pan] for audible sources. Camera yaw defines the listener's right.
export function environment(x, z, yaw, fire, birds = 1) {
  function local(u, v, inner, outer, level) {
    const dx = u - x,
      dz = v - z,
      d = Math.hypot(dx, dz)
    return [
      level * near(d, inner, outer),
      (0.62 * (dx * Math.cos(yaw) - dz * Math.sin(yaw))) / Math.max(1, d),
    ]
  }
  if (fire) return { fireplace: local(fire.x, fire.z, 1.3, 9, 0.84) }
  const village = near(Math.hypot(x, z), 8, 23)
  const [song, pan] = local(-5, 1, 1, 7, 0.095)
  return {
    birds: [(0.09 + 0.19 * village + song) * birds, pan * song * 6],
    wind: [0.12 + 0.31 * (1 - village), 0],
    river: local(...pond, 4.2, 10, 0.45),
  }
}

export function footsteps(random = Math.random) {
  let phase = 0,
    last = 0
  return (distance, running, onPath) => {
    if (distance <= 0) {
      phase = 0
      return
    }
    phase += distance / (running ? 1.04 : 0.78)
    if (phase < 1) return
    phase %= 1
    last = (last + 1 + Math.floor(random() * 2)) % 3
    return (onPath() ? 'path' : 'grass') + '_step_' + (last + 1)
  }
}

const blend = 0.25
// Blend the tail into the beginning of each mono ambience clip once at decode.
// The loop wraps to the sample immediately after the blended prefix.
export function seam(buffer) {
  const samples = buffer.getChannelData(0)
  const n = Math.floor(buffer.sampleRate * blend)
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI) / (2 * n)
    const j = samples.length - n + i
    samples[j] = samples[j] * Math.cos(a) + samples[i] * Math.sin(a)
  }
}

function createMixer(base) {
  const ctx = new AudioContext()
  // Keep the 24 kHz mono clips at source rate even on a 48 kHz device.
  const decoder = new OfflineAudioContext(1, 1, 24000)
  const master = ctx.createGain()
  master.connect(ctx.destination)
  const buses = { master }
  // An independent multiplier keeps the player's ambience slider live
  // during the song and both fades, including a setting of zero.
  const world = ctx.createGain()
  world.connect(master)
  for (const key of ['music', 'effects', 'ambience']) {
    buses[key] = ctx.createGain()
    buses[key].connect(key === 'ambience' ? world : master)
  }
  const music = soundtrack(ctx, buses.music, base)
  const buffers = new Map(),
    loops = new Map(),
    effects = new Map()
  function load(path) {
    if (!buffers.has(path)) {
      const result = fetch(base + path)
        .then((r) => {
          if (!r.ok) throw Error(r.status)
          return r.arrayBuffer()
        })
        .then((data) => decoder.decodeAudioData(data))
        .then((buffer) => {
          if (path.startsWith('ambience/')) seam(buffer)
          return buffer
        })
        .catch(() => {
          buffers.delete(path)
          return null
        })
      buffers.set(path, result)
    }
    return buffers.get(path)
  }

  function ambience(sources) {
    for (const [name, loop] of loops) {
      if (sources[name]?.[0] > 0) continue
      loops.delete(name)
      if (loop.source) {
        ramp(loop.volume, 0, ctx.currentTime, 0.16)
        loop.source.stop(ctx.currentTime + 0.17)
      }
    }
    for (const [name, [volume, pan]] of Object.entries(sources)) {
      if (!volume) continue
      let loop = loops.get(name)
      if (!loop) {
        loop = {}
        loops.set(name, loop)
        const path = 'ambience/' + name + '.mp3'
        load(path).then((buffer) => {
          if (loops.get(name) !== loop) return
          if (!buffer) {
            loops.delete(name)
            return
          }
          const node = ctx.createBufferSource(),
            gain = ctx.createGain(),
            stereo = ctx.createStereoPanner()
          node.buffer = buffer
          node.loop = true
          node.loopStart = blend
          gain.gain.value = 0
          node.connect(gain).connect(stereo).connect(buses.ambience)
          node.onended = () => {
            node.disconnect()
            gain.disconnect()
            stereo.disconnect()
          }
          loop.source = node
          loop.volume = gain.gain
          loop.pan = stereo.pan
          stereo.pan.value = loop.balance
          ramp(loop.volume, loop.level, ctx.currentTime, 0.6)
          node.start()
        })
      }
      if (loop.volume && volume !== loop.level)
        ramp(loop.volume, volume, ctx.currentTime, 0.2)
      if (loop.pan && pan !== loop.balance)
        ramp(loop.pan, pan, ctx.currentTime, 0.2)
      loop.level = volume
      loop.balance = pan
    }
  }

  let generation = 0,
    stride = 0
  async function play(name, level, delay = 0) {
    const version = generation,
      turn = stride,
      at = ctx.currentTime
    const buffer = await load('sfx/' + name + '.wav')
    if (!buffer || generation !== version || ctx.state !== 'running') return
    const step = name.includes('_step_')
    if (step && turn !== stride) return
    if (ctx.currentTime - at > (step ? 0.1 : 1.2)) return
    const key = step ? 'step' : name
    const previous = effects.get(key)
    if (previous) {
      if (ctx.currentTime - previous.at < 0.065) return
      ramp(previous.volume, 0, ctx.currentTime, 0.018)
      previous.node.stop(ctx.currentTime + 0.02)
    }
    const node = ctx.createBufferSource(),
      gain = ctx.createGain()
    gain.gain.value = level
    node.buffer = buffer
    node.connect(gain).connect(buses.effects)
    node.onended = () => {
      if (effects.get(key)?.node === node) effects.delete(key)
      node.disconnect()
      gain.disconnect()
    }
    effects.set(key, { node, volume: gain.gain, at: ctx.currentTime })
    node.start(Math.max(ctx.currentTime, at + delay))
  }
  function stopEffects() {
    generation++
    for (const { node } of effects.values()) node.stop()
    effects.clear()
  }
  return {
    ctx,
    radio: (allowed) =>
      receiverAudio(ctx, buses.music, music, base, allowed, world.gain),
    walk(surface) {
      if (!surface) {
        stride++
        return
      }
      for (let i = 1; i <= 3; i++)
        load('sfx/' + surface + '_step_' + i + '.wav')
    },
    music,
    ambience,
    play,
    volumes(settings, initial = false) {
      for (const [key, bus] of Object.entries(buses)) {
        const value =
          key === 'master' && settings.muted ? 0 : settings[key] / 100
        if (initial) bus.gain.value = value
        else ramp(bus.gain, value, ctx.currentTime)
      }
      if (!settings.effects || settings.muted || !settings.master) stopEffects()
    },
    suspend() {
      stopEffects()
      music.suspend()
      ctx.suspend().catch(() => {})
    },
    dispose() {
      stopEffects()
      ambience({})
      music.dispose()
      ctx.close().catch(() => {})
    },
  }
}

export function audioManager(save, write, player, rig, onPath, daylight) {
  const settings = (save.sound = preferences(save.sound))
  const step = footsteps()
  let mixer,
    radio,
    room,
    fire,
    surface,
    elapsed = 0,
    hidden = document.hidden,
    disposed = false
  const enabled = () => !hidden && settings.master && !settings.muted
  const allowed = () => enabled() && settings.music && !disposed
  const radius = () => Math.hypot(player.x - corner.x, player.z - corner.z)
  const inside = () => !room && radius() <= 5
  function spatial() {
    if (!mixer) return
    mixer.ambience(
      enabled() && settings.ambience
        ? environment(player.x, player.z, rig.yaw, fire, daylight.birds)
        : {},
    )
  }
  function cue(name, volume, delay) {
    if (enabled() && settings.effects) mixer?.play(name, volume, delay)
  }
  function wake() {
    if (!enabled() || disposed) return
    if (!mixer) {
      if (!window.AudioContext || !window.OfflineAudioContext) return
      try {
        mixer = createMixer(import.meta.env.BASE_URL + 'audio/')
      } catch {
        return
      }
      mixer.volumes(settings, true)
      mixer.music.zone(room)
      spatial()
    }
    if (mixer.ctx.state !== 'running') mixer.ctx.resume().catch(() => {})
    if (settings.music && !radio?.busy) mixer.music.resume()
  }
  function visibility(off) {
    if (hidden === off) return
    hidden = off
    radio?.hold(off)
    if (off) mixer?.suspend()
    else if (mixer && enabled()) {
      // A quick return may precede the asynchronous 'suspended' state change.
      mixer.ctx.resume().catch(() => {})
      if (settings.music && !radio?.busy) mixer.music.resume()
    }
  }
  function change(key, value) {
    settings[key] = value
    mixer?.volumes(settings)
    if (!enabled() || !settings.music) {
      radio?.stop(false)
      mixer?.music.suspend()
    }
    if (enabled()) wake()
    spatial()
    write()
  }
  for (const key of Object.keys(defaults)) {
    const input = document.getElementById('sound-' + key)
    const out = input.nextElementSibling
    input.value = settings[key]
    out.textContent = input.value + '%'
    input.oninput = () => {
      out.textContent = input.value + '%'
      change(key, Number(input.value))
    }
  }
  const mute = document.getElementById('sound-muted')
  mute.checked = settings.muted
  mute.onchange = () => change('muted', mute.checked)

  // Pointer-up and touch-end are important for unlock on iOS. A blocked resume
  // can be retried on the next gesture without constructing another context.
  const controller = new AbortController()
  const listen = (target, type, fn) =>
    target.addEventListener(type, fn, {
      capture: true,
      signal: controller.signal,
    })
  for (const type of [
    'pointerdown',
    'pointerup',
    'touchend',
    'keydown',
    'click',
  ])
    listen(document, type, wake)
  listen(document, 'click', (e) => {
    if (e.target.closest('button,summary')) cue('button_click', 0.24)
  })
  listen(document, 'visibilitychange', () => visibility(document.hidden))
  listen(window, 'pageshow', () => visibility(document.hidden))
  listen(window, 'pagehide', (e) => {
    if (e.persisted) visibility(true)
    else {
      disposed = true
      controller.abort()
      radio?.dispose()
      mixer?.dispose()
    }
  })
  listen(events, 'quest-start', () => cue('quest_received', 0.45))
  listen(events, 'quest-end', () => cue('quest_completed', 0.49, 0.82))
  listen(events, 'achievement', () => cue('coin_pickup', 0.38, 0.24))
  listen(events, 'reward', () => cue('coin_pickup', 0.38, 0.24))
  listen(events, 'item', () => cue('item_pickup', 0.39))
  return {
    reset() {
      radio?.stop(false)
      mixer?.suspend()
    },
    get broadcasting() {
      return !!radio?.active
    },
    toggleRadio(complete, notify) {
      if (radio?.active) return radio.stop()
      if (!allowed()) return notify('Включите музыку и звук в настройках')
      wake()
      if (!mixer) return notify('Радио недоступно в этом браузере')
      radio ??= mixer.radio(allowed)
      if (inside()) radio.start(inside, complete, notify)
    },
    transition(next) {
      radio?.stop(false)
      room = next?.door.id
      fire = next?.targets.find((t) => t.id === 'fire')
      surface = undefined
      mixer?.walk(null)
      step(0)
      mixer?.music.zone(room)
      spatial()
      cue(next ? 'door_open' : 'door_close', 0.48)
    },
    mug() {
      cue('mug_clink', 0.36)
    },
    move(dt, distance, running) {
      if (!mixer || !enabled()) return
      if (radio?.active) radio.move(radius())
      elapsed += dt
      if (elapsed >= 0.1) {
        spatial()
        elapsed = 0
      }
      if (!settings.effects) return
      const ground =
        distance > 0
          ? room || onPath(player.x, player.z)
            ? 'path'
            : 'grass'
          : undefined
      if (surface !== ground) {
        mixer.walk(ground)
        surface = ground
      }
      const name = step(distance, running, () => surface === 'path')
      if (name) cue(name, running ? 0.34 : 0.28)
    },
  }
}
