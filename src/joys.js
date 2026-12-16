import { chapters, guests, dayStage } from './story.js'
import { awards, finds, replies, scripts } from './joyText.js'
import { places, districts } from './places.js'

const flowers = ['daisy', 'poppy', 'lavender']
const jobs = chapters.map((c) => c.start)
const collection = Object.keys(finds)
const firstLetter = 'plyusha/mysterious_letter'
const reactions = replies.map(([who, source, text], i) => {
  const key = who + '/' + source
  const follow = replies.slice(0, i).some(([a, b]) => who === a && source === b)
  return { who, source, text, id: key + (follow ? '/again' : ''), follow }
})

export function reaction(save, who) {
  const { seen, found } = save.joys
  const available = reactions.filter(
    (r) =>
      r.who === who &&
      !seen.includes(r.id) &&
      (found.includes(r.source) || save.achievements.includes(r.source)),
  )
  return (
    available.find((r) => r.follow && seen.includes(firstLetter)) ||
    available.find((r) => !r.follow)
  )
}

function add(list, id) {
  if (list.includes(id)) return false
  list.push(id)
  return true
}

function credit(j, story) {
  // The inheritance pays out at the chest, one scene before the chapter ends.
  for (let i = 0; i < chapters.length; i++) {
    const done = i < story.q
    if (done) add(j.quests, jobs[i])
    if (
      (done || (i === 2 && story.q === 2 && story.step === 5)) &&
      add(j.paid, jobs[i])
    )
      j.earned += chapters[i].reward
  }
}

function read(save) {
  const raw = save.joys
  const j = {}
  for (const [field, allowed] of Object.entries({
    flowers,
    quests: jobs,
    paid: jobs,
    people: guests,
    visits: places,
    found: collection,
    seen: reactions.map((r) => r.id),
  })) {
    const list = raw?.[field]
    j[field] = Array.isArray(list)
      ? [...new Set(list.filter((id) => allowed.includes(id)))]
      : []
  }
  for (const field of [
    'apple',
    'mushroom',
    'pub',
    'rounds',
    'earned',
    'scare',
  ]) {
    const n = raw?.[field]
    j[field] = Number.isSafeInteger(n) && n >= 0 ? n : 0
  }
  if (j.scare >= scripts.length) j.scare = 0
  for (const field of ['tea', 'grave', 'restart', 'listened'])
    j[field] = raw?.[field] === true
  j.night = Number.isFinite(raw?.night) ? Math.max(0, raw.night) : 0
  if (!raw) {
    const { q, step } = save.story
    const prior = Math.max(0, save.stats.completed - Number(q === 5))
    if (prior) {
      j.earned = prior * chapters.reduce((n, c) => n + c.reward, 0)
      j.quests = [...jobs]
    }
    // Only completed scripted scenes are provable. The old line cursor advanced on open.
    if (prior || q > 0 || step >= 0) add(j.people, 'ruta')
    if (prior || q > 0 || step >= 3) add(j.people, 'tihon')
    if (prior || q > 0 || step >= 4) add(j.people, 'plyusha')
    if (prior || q > 1 || (q === 1 && step >= 0)) add(j.people, 'ada')
    if (prior || q > 2 || (q === 2 && step >= 0)) add(j.people, 'olh')
    // These scenes were only playable indoors. Don't guess how many times the player returned.
    if (j.people.includes('ada')) add(j.visits, 'study')
    if (prior || q === 5 || (q === 4 && step >= 0)) add(j.visits, 'tavern')
  }
  credit(j, save.story)
  return j
}

export function progress(save) {
  const j = save.joys
  return {
    sheep_friend: [save.story.pets, 10],
    pony_diplomat: [save.stats.feeds, 5],
    mushroom_fever: [j.mushroom, 30],
    apple_tycoon: [j.apple, 50],
    flower_soul: [j.flowers.length, flowers.length],
    tavern_regular: [j.pub, 10],
    party_of_the_century: [j.quests.length, jobs.length],
    under_the_stars: [Math.floor(j.night), 120],
    another_beautiful_day: [+j.restart, 1],
    wizard_was_here: [+j.found.includes('gandalf_hat'), 1],
    local_celebrity: [j.people.length, guests.length],
    wealthy_hobbit: [j.earned, 240],
    road_is_calling: [j.visits.length, places.length],
    serious_tea: [+j.tea, 1],
    lord_of_sheep: [save.story.pets, 50],
    very_important_person: [+!!j.scare, 1],
    second_breakfast: [+j.quests.includes(jobs[0]), 1],
    there_and_back: [j.rounds, 5],
    silent_companion: [+j.grave, 1],
    my_precious: [+j.found.includes('mysterious_ring'), 1],
    keeper_of_wonders: [j.found.length, collection.length],
    own_wave: [+j.listened, 1],
  }
}

export function nextJoys(j) {
  return {
    ...j,
    paid: [],
    restart: j.restart || j.quests.length === jobs.length,
  }
}

export function joys(save, write, announce) {
  const j = (save.joys = read(save))
  let inside,
    pending = 0
  function commit() {
    const scores = progress(save)
    for (const id of Object.keys(awards)) {
      const [n, max] = scores[id]
      if (n >= max && add(save.achievements, id)) announce(id)
    }
    pending = 0
    write()
  }
  commit()
  function talk(id, reply) {
    if (!guests.includes(id)) return
    add(j.people, id)
    if (reply && reply === reaction(save, id)) add(j.seen, reply.id)
    commit()
  }
  return {
    talk,
    commit,
    heard() {
      if (j.listened) return
      j.listened = true
      commit()
    },
    plot(id) {
      credit(j, save.story)
      if (guests.includes(id)) add(j.people, id)
      commit()
    },
    gather(kind) {
      if (flowers.includes(kind)) add(j.flowers, kind)
      if (kind === 'mushroom' || kind === 'apple') j[kind]++
      commit()
    },
    find(id) {
      if (!collection.includes(id) || !add(j.found, id)) return false
      announce(id)
      commit()
      return true
    },
    finishScare(index) {
      if (index !== j.scare) return
      j.scare = index === scripts.length - 1 ? 1 : index + 1
      commit()
    },
    readGrave() {
      j.grave = true
      commit()
    },
    tea() {
      j.tea = true
      commit()
    },
    door(id) {
      if (id === 'study' || id === 'tavern') {
        if (inside) return
        inside = id
        add(j.visits, id)
        if (id === 'tavern') j.pub++
      } else if (!id && inside) {
        if (inside === 'study') j.rounds++
        inside = undefined
      } else return
      commit()
    },
    visit({ x, z }) {
      if (inside || j.visits.length === places.length) return
      for (const [id, u, v, r] of districts) {
        if ((x - u) ** 2 + (z - v) ** 2 <= r * r && add(j.visits, id)) commit()
      }
    },
    walk(seconds) {
      if (
        inside ||
        dayStage(save.story) !== 6 ||
        !(seconds > 0 && seconds <= 1)
      )
        return
      const before = j.night
      j.night += seconds
      pending += seconds
      if (before < 120 && j.night >= 120) commit()
      else if (pending >= 3) {
        write()
        pending = 0
      }
    },
    flush() {
      if (pending) {
        write()
        pending = 0
      }
    },
  }
}
