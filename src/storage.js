import { nextJoys } from './joys.js'
import { restoreStory } from './story.js'
import { fresh, harvest, items } from './play.js'
export const slot = 'shire.walk'
export function restore(raw, now = Date.now()) {
  const data = fresh()
  let saved
  try {
    saved = JSON.parse(raw)
  } catch {
    return data
  }
  if (saved?.version !== data.version) return data
  data.story = restoreStory(saved.story)
  const valid = (n) => Number.isSafeInteger(n) && n >= 0 && n < 1e9
  for (const kind of Object.keys(items))
    if (valid(saved.bag?.[kind])) data.bag[kind] = saved.bag[kind]
  for (const { id, delay } of harvest) {
    const when = saved.until?.[id]
    if (Number.isFinite(when) && when > now)
      data.until[id] = Math.min(when, now + delay)
  }
  for (const key of Object.keys(data.stats))
    if (valid(saved.stats?.[key])) data.stats[key] = saved.stats[key]
  if (data.story.q === 5)
    data.stats.completed = Math.max(1, data.stats.completed)
  if (
    saved.sound &&
    typeof saved.sound === 'object' &&
    !Array.isArray(saved.sound)
  )
    data.sound = saved.sound
  if (Array.isArray(saved.achievements)) data.achievements = saved.achievements
  if (
    saved.joys &&
    typeof saved.joys === 'object' &&
    !Array.isArray(saved.joys)
  )
    data.joys = saved.joys
  if (valid(saved.total)) data.total = saved.total
  if (['low', 'medium', 'high'].includes(saved.quality))
    data.quality = saved.quality
  data.running = saved.running === true
  data.diagnostics = saved.diagnostics === true
  for (const [key, n] of Object.entries(saved.lines || {})) {
    if (/^[a-z]{1,15}$/.test(key) && valid(n)) data.lines[key] = n
  }
  return data
}
// Keep the v0.6 slot layout, including the lifetime sheep counter in story.
export function newDay(save) {
  const day = fresh()
  const { quality, running, diagnostics, sound, total, stats, achievements } =
    save
  day.story.pets = save.story.pets
  return {
    ...day,
    ...(save.joys && { joys: nextJoys(save.joys) }),
    quality,
    running,
    diagnostics,
    sound,
    total,
    stats: { ...stats },
    achievements,
  }
}
export function newGame({ quality, running, diagnostics, sound }) {
  return { ...fresh(), quality, running, diagnostics, sound: { ...sound } }
}

// Late pagehide / dialog callbacks still hold the previous object until reload.
const retired = new WeakSet()
export function replaceProgress(save, next) {
  if (retired.has(save) || !persist(next)) return false
  retired.add(save)
  return true
}

export function load() {
  try {
    return restore(localStorage.getItem(slot))
  } catch {
    return fresh()
  }
}
export function persist(save) {
  if (retired.has(save)) return false
  try {
    localStorage.setItem(slot, JSON.stringify(save))
    return true
  } catch {
    return false
  }
}
