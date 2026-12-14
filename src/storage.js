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
export function load() {
  try {
    return restore(localStorage.getItem(slot))
  } catch {
    return fresh()
  }
}
export function persist(save) {
  try {
    localStorage.setItem(slot, JSON.stringify(save))
    return true
  } catch {
    return false
  }
}
