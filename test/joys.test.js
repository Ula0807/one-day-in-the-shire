import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { awards, finds, reader, replies, scripts } from '../src/joyText.js'
import { joys, progress, reaction } from '../src/joys.js'
import { places, districts } from '../src/places.js'
import { models } from '../src/keepsakes.js'
import { fresh, tend, take, harvest } from '../src/play.js'
import { guests, restoreStory } from '../src/story.js'
import { restore, newDay } from '../src/storage.js'

function run(raw = fresh()) {
  const save = restore(JSON.stringify(raw)),
    messages = []
  const log = joys(
    save,
    () => {},
    (id) => messages.push(id),
  )
  return {
    save,
    log,
    messages,
    j: save.joys,
    has: (id) => save.achievements.includes(id),
  }
}
const repeat = (n, f) => {
  for (let i = 0; i < n; i++) f(i)
}
const ids = Object.keys(finds)

test('21 условие, 14 открытых описаний, комплект из 29 прозрачных PNG и девять объёмных моделей', () => {
  const keys = Object.keys(awards)
  assert.equal(keys.length, 21)
  assert.deepEqual(Object.keys(progress(run().save)), keys)
  assert.ok(
    Object.values(awards).every((a, i) => a.length === (i < 14 ? 3 : 2)),
  )
  const files = [...keys, 'locked']
    .map((id) => 'achievement_' + id + '.png')
    .concat(ids.map((id) => 'collectible_' + id + '.png'))
  assert.deepEqual(readdirSync('public/joy').sort(), files.sort())
  for (const file of files) {
    const bytes = readFileSync('public/joy/' + file)
    assert.equal(bytes.toString('ascii', 1, 4), 'PNG')
    assert.equal(bytes.readUInt32BE(16), 256)
    assert.equal(bytes.readUInt32BE(20), 256)
    assert.equal(bytes[25], 6)
  }
  assert.deepEqual(Object.keys(models), [...ids, 'grave', 'scarecrow'])
  for (const create of Object.values(models)) {
    const g = create()
    for (const a of Object.values(g.attributes))
      assert.ok(a.array.every(Number.isFinite))
    g.computeBoundingBox()
    for (const k of ['x', 'y', 'z'])
      assert.ok(g.boundingBox.max[k] > g.boundingBox.min[k])
  }
})
test('Старое сохранение, награда за наследство, частичный прогресс и повторный вход', () => {
  const { save, j, has } = run({
    ...fresh(),
    stats: { feeds: 5, completed: 1 },
    story: { pets: 49, q: 2, step: 5, coins: 9000 },
    bag: { apple: 55, mushroom: 33, daisy: 12 },
    total: 101,
    quality: 'low',
    sound: { music: 19 },
  })
  assert.deepEqual([j.earned, j.quests.length, j.paid.length], [345, 5, 3])
  assert.ok(
    has('sheep_friend') && has('pony_diplomat') && !has('lord_of_sheep'),
  )
  assert.ok(!has('another_beautiful_day'))
  assert.deepEqual(
    [j.apple, j.mushroom, j.flowers.length, j.rounds, j.pub, j.night],
    [0, 0, 0, 0, 0, 0],
  )
  assert.deepEqual(j.visits, ['study', 'tavern'])
  const again = run(save)
  assert.deepEqual(again.save, save)
  assert.deepEqual(again.messages, [])
  const finished = run({ ...fresh(), story: { q: 5 }, stats: { completed: 2 } })
  assert.equal(finished.j.earned, 480)
  assert.equal(
    run({ ...fresh(), lines: { ada: 8, olh: 3 } }).j.people.length,
    0,
  )
})
test('Сундук оплачивается один раз, повторы глав в другой день приносят только деньги', () => {
  const { log, j, save } = run()
  save.story.coins = 250
  log.plot()
  assert.equal(j.earned, 0)
  for (const [q, step, earned] of [
    [1, -1, 25],
    [2, 4, 55],
    [2, 5, 105],
    [3, -1, 105],
    [4, 0, 140],
    [5, -1, 240],
  ]) {
    save.story = restoreStory({ q, step })
    log.plot()
    log.plot()
    assert.equal(j.earned, earned)
    assert.equal(j.quests.length, q)
    assert.equal(save.achievements.includes('wealthy_hobbit'), earned >= 240)
    assert.equal(save.achievements.includes('party_of_the_century'), q === 5)
    assert.ok(save.achievements.includes('second_breakfast'))
  }
  assert.ok(!run(save).has('another_beautiful_day'))
  const next = run(newDay(save))
  assert.ok(next.has('another_beautiful_day'))
  next.save.story = restoreStory({ q: 1 })
  next.log.plot()
  assert.equal(next.j.earned, 265)
  assert.equal(next.j.quests.length, 5)
  assert.deepEqual(next.messages, ['another_beautiful_day'])
  assert.deepEqual(run(newDay(next.save)).messages, [])
})
test('Успехи и отказы животных, общий счётчик овечек', () => {
  const { save, has, log, messages } = run()
  const pony = { kind: 'pony' },
    sheep = { kind: 'sheep' }
  tend(save, pony, true, 0)
  log.commit()
  assert.equal(save.stats.feeds, 0)
  save.bag.apple = 5
  repeat(5, (i) => {
    tend(save, pony, true, i * 3000)
    tend(save, pony, true, i * 3000)
    log.commit()
    assert.equal(has('pony_diplomat'), i === 4)
  })
  repeat(51, (i) => {
    tend(save, sheep, false, i * 3000)
    tend(save, sheep, false, i * 3000)
    log.commit()
    assert.equal(has('sheep_friend'), i >= 9)
    assert.equal(has('lord_of_sheep'), i >= 49)
  })
  assert.equal(save.story.pets, 51)
  assert.deepEqual(messages, ['pony_diplomat', 'sheep_friend', 'lord_of_sheep'])
})
test('Сбор после восстановления, виды цветов и сохранение при смене дня', () => {
  const { save, j, log, has } = run()
  function gather(kind, i) {
    const obj = harvest.find((h) => h.kind === kind)
    const now = 1000000 + i * 200000
    if (take(save, obj, now)) log.gather(kind)
    assert.equal(take(save, obj, now), false)
  }
  repeat(50, (i) => {
    gather('apple', i)
    assert.equal(has('apple_tycoon'), i === 49)
  })
  repeat(30, (i) => {
    gather('mushroom', i)
    assert.equal(has('mushroom_fever'), i === 29)
  })
  gather('daisy', 1)
  gather('daisy', 2)
  gather('mint', 1)
  gather('poppy', 1)
  assert.equal(j.flowers.length, 2)
  const next = run(newDay(save))
  next.log.gather('lavender')
  assert.ok(next.has('flower_soul'))
  assert.equal(next.j.apple, 50)
  assert.ok(!next.has('another_beautiful_day'))
})
test('Только переходы через двери, уникальные места, полный цикл и чай', () => {
  const { save, log, has, j } = run()
  for (const [, x, z] of districts) repeat(2, () => log.visit({ x, z }))
  assert.equal(j.visits.length, districts.length)
  repeat(10, (i) => {
    log.door('tavern')
    log.door('tavern')
    log.door()
    log.door()
    assert.equal(has('tavern_regular'), i === 9)
  })
  assert.equal(j.pub, 10)
  log.door('study')
  assert.equal(j.visits.length, places.length)
  assert.ok(has('road_is_calling') && !has('serious_tea'))
  log.tea()
  const next = run(save)
  assert.ok(next.has('serious_tea'))
  next.log.door()
  assert.equal(next.j.rounds, 0)
  repeat(5, (i) => {
    next.log.door('study')
    next.log.door('study')
    next.log.door()
    next.log.door()
    assert.equal(next.has('there_and_back'), i === 4)
  })
  assert.equal(next.j.rounds, 5)
})
test('Вечер, интерьер, длительный пропуск кадров и ночь между сессиями', () => {
  const { log, j, save } = run({ ...fresh(), story: { q: 4, step: 5 } })
  log.walk(1)
  save.story = restoreStory({ q: 5 })
  log.door('study')
  log.walk(1)
  log.door()
  log.walk(60)
  assert.equal(j.night, 0)
  repeat(119, () => log.walk(1))
  const next = run(save)
  next.log.walk(0.75)
  assert.ok(!next.has('under_the_stars'))
  next.log.walk(0.25)
  assert.ok(next.has('under_the_stars'))
})
test('Семь уникальных находок отдельно от ресурсов, двух пасхалок и кошелька', () => {
  const { log, j, save, has } = run()
  for (const id of ['grave', 'scarecrow', 'apple', 'coins'])
    assert.ok(!log.find(id))
  log.readGrave()
  log.readGrave()
  assert.ok(has('silent_companion') && !has('very_important_person'))
  assert.equal(scripts.length, 8)
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 1]) {
    assert.equal(scripts[i][1], '…')
    assert.equal(j.scare, i)
    log.finishScare(i)
    log.finishScare(i)
    assert.equal(j.scare, i === 7 ? 1 : i + 1)
  }
  assert.ok(has('very_important_person'))
  ids.forEach((id, i) => {
    assert.ok(log.find(id) && !log.find(id))
    assert.equal(has('keeper_of_wonders'), i === 6)
  })
  assert.ok(has('wizard_was_here') && has('my_precious'))
  assert.deepEqual([j.earned, save.total, save.story.coins], [0, 0, 0])
  assert.deepEqual(save.bag, fresh().bag)
  assert.equal(reader.bilbo_book[1].match(/Правило №/g).length, 6)
  assert.match(reader.mysterious_letter[1], /Лучше принеси три пирога\.$/)
  const next = run(newDay(save))
  assert.deepEqual(next.j, j)
  assert.ok(ids.every((id) => !next.log.find(id)))
  assert.deepEqual(next.messages, [])
})
test('Две реакции Пиппина строго по очереди, остальные независимы, у всех пяти сохраняется история', () => {
  const { save, log, j } = run()
  for (const who of guests) assert.equal(reaction(save, who), undefined)
  log.find('mysterious_letter')
  const first = reaction(save, 'plyusha')
  assert.equal(first, reaction(save, 'plyusha'))
  assert.equal(j.seen.length, 0)
  log.talk('plyusha', first)
  log.find('gandalf_hat')
  const next = run(newDay(save))
  const second = reaction(next.save, 'plyusha')
  assert.ok(second.follow && second.id !== first.id)
  next.log.talk('plyusha', second)
  assert.equal(next.j.people.length, 1)
  assert.equal(reaction(next.save, 'tihon').source, 'mysterious_letter')
  for (const id of ids) next.log.find(id)
  function exhaust() {
    for (const who of guests) {
      let r
      while ((r = reaction(next.save, who))) next.log.talk(who, r)
    }
  }
  exhaust()
  assert.equal(next.j.seen.length, 23)
  assert.ok(next.has('local_celebrity'))
  next.j.apple = 50
  next.j.pub = 10
  for (const f of ['poppy', 'daisy', 'lavender']) next.log.gather(f)
  exhaust()
  assert.equal(new Set(next.j.seen).size, 26)
  assert.equal(replies.length, 26)
  const again = run(newDay(next.save))
  for (const who of guests) assert.equal(reaction(again.save, who), undefined)
})
