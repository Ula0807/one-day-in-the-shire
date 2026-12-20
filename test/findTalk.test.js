import assert from 'node:assert/strict'
import test from 'node:test'
import { cast } from '../src/actors.js'
import { isHeroLine, lines } from '../src/dialogues.js'
import { findTopics } from '../src/findTalk.js'
import { finds } from '../src/joyText.js'
import { joys, progress, reaction } from '../src/joys.js'
import { fresh } from '../src/play.js'
import { guests } from '../src/story.js'
import { restore } from '../src/storage.js'

const speakers = {
  mysterious_ring: ['ada', 'olh'],
  lost_pipe: ['tihon', 'plyusha'],
  gandalf_hat: ['ruta', 'plyusha'],
  dragon_coin: ['ada', 'tihon'],
}

test('Восемь бесед только со своими собеседниками, все семь предметов остаются', () => {
  assert.equal(Object.keys(finds).length, 7)
  const exchanges = new Set()
  for (const id of guests) {
    assert.deepEqual(findTopics([], id), [])
    for (const item of Object.keys(finds)) {
      const topics = findTopics([item], id)
      assert.equal(topics.length, speakers[item]?.includes(id) ? 1 : 0)
      for (const { lines } of topics) {
        assert.equal(lines.length, 2)
        assert.ok(lines[0].endsWith('?') && lines[1].length > 0)
        exchanges.add(lines.join('\n'))
      }
    }
  }
  assert.equal(exchanges.size, 8)
})

test('Уже прочитанные реакции не закрывают темы и не сбрасывают прогресс старого сохранения', () => {
  const old = fresh()
  old.joys = {
    found: ['dragon_coin', 'mysterious_ring'],
    people: ['olh'],
    seen: ['ada/mysterious_ring'],
    flowers: ['daisy', 'poppy', 'lavender'],
  }
  old.achievements = ['my_precious', 'flower_soul']
  old.lines.ada = 3
  const save = restore(JSON.stringify(old))
  joys(
    save,
    () => {},
    () => assert.fail('Незапланированная награда'),
  )
  const before = structuredClone(save)
  const scores = progress(save)
  const reply = reaction(save, 'ada')
  for (let i = 0; i < 2; i++) {
    assert.deepEqual(
      findTopics(save.joys.found, 'ada').map((t) => t.label),
      ['Рассказать о найденном кольце', 'Показать драконью монету'],
    )
  }
  assert.deepEqual(reaction(save, 'ada'), reply)
  assert.deepEqual(progress(save), scores)
  assert.deepEqual(save, before)
})

test('В приглашении Мерри только Ульяна задаёт вопрос перед первой репликой о программе', () => {
  const scene = [...lines.party, ...lines.tihon]
  assert.deepEqual(
    scene.filter((_, i) => isHeroLine('party', i)),
    ['Мерри, мы устраиваем праздник в „Зелёном драконе“. Ты с нами?'],
  )
  assert.equal(
    scene[lines.party.length],
    'Праздник? Прекрасно. Я отвечаю за культурную программу.',
  )
})

test('Видимые имена жителей и обе реплики каждой темы совпадают с авторским текстом', () => {
  const expected = [
    [
      'mysterious_ring',
      'Бильбо',
      'Бильбо, я нашла кольцо. Вы ничего не теряли?',
      'Молодость, терпение и несколько родственников. Кольцо, к счастью, не моё.',
    ],
    [
      'mysterious_ring',
      'Фродо',
      'Фродо, как думаешь, стоит примерить это кольцо?',
      'Разумеется. Что может пойти не так? В худшем случае испортишь себе отпуск. И географию Средиземья.',
    ],
    [
      'lost_pipe',
      'Мерри',
      'Мерри, случайно не твоя трубка?',
      'Нет. Свою я одолжил Пиппину. Теперь она официально считается пропавшей без вести.',
    ],
    [
      'lost_pipe',
      'Пиппин',
      'Пиппин, ты не терял трубку?',
      'Свою — нет. Чужую — вполне возможно. Я не веду настолько подробный учёт.',
    ],
    [
      'gandalf_hat',
      'Сэм',
      'Сэм, как думаешь, это шляпа волшебника?',
      'Вполне возможно. Если он придёт за ней, не приглашай его на чай. Господин Фродо однажды пригласил. До сих пор ноги болят.',
    ],
    [
      'gandalf_hat',
      'Пиппин',
      'Как думаешь, мне пойдёт эта шляпа?',
      'Безусловно. Гэндальф в такой годами раздаёт сомнительные советы, и никто даже не просит показать диплом.',
    ],
    [
      'dragon_coin',
      'Бильбо',
      'Бильбо, вы когда-нибудь видели такую монету?',
      'Видел целую гору подобных. Владелец оказался весьма вспыльчивым. Переговоры о скидке не состоялись.',
    ],
    [
      'dragon_coin',
      'Мерри',
      'Мерри, как думаешь, сколько стоит эта монета?',
      'Если дракон мёртв — прилично. Если жив — примерно столько же, сколько твои похороны.',
    ],
  ]
  const residents = cast().filter((actor) => actor.lines)
  for (const [item, name, question, answer] of expected) {
    const matches = residents.filter((actor) => actor.name === name)
    assert.equal(matches.length, 1, name)
    const topics = findTopics([item], matches[0].id)
    assert.deepEqual(
      topics.map((topic) => topic.lines),
      [[question, answer]],
      name + ' · ' + item,
    )
  }
})
