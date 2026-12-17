import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import {
  start,
  actions,
  play,
  choose,
  hand,
  available,
  draftPool,
  matches,
  score,
  damage,
  free,
  ruler,
} from '../public/game.js'
import { maps, landmarks, restoreMap } from '../public/maps.js'
import { characters, powers } from '../public/extras.js'
import { pairs, assign, hireText } from '../public/hirelings.js'
import { bots } from '../public/clockwork.js'
import { challenges, preset, legendary } from '../public/challenges.js'
function take(g, kind, where = () => true) {
  const a = actions(g).find((a) => a.kind === kind && where(a))
  assert.ok(a, 'Missing ' + kind + ' in ' + g.stage)
  play(g, a)
  return a
}
test('map graphs, suits and ruins are valid and match-local', () => {
  for (const map of Object.keys(maps)) {
    const g = start({ map, seed: 1 })
    assert.equal(g.suits.length, 12)
    for (const s of ['fox', 'rabbit', 'mouse'])
      assert.equal(g.suits.filter((k) => k === s).length, 4)
    assert.equal(g.board.filter((b) => b.ruin).length, 4)
    const seen = new Set([0])
    for (const i of seen)
      for (const j of g.links[i]) {
        assert.ok(g.links[j].includes(i))
        seen.add(j)
      }
    assert.equal(seen.size, 12)
    assert.deepEqual(g.suits, start({ map, seed: 1 }).suits)
  }
  const old = start()
  for (const k of [
    'map',
    'suits',
    'links',
    'river',
    'hirelings',
    'landmarks',
    'closed',
  ])
    delete old[k]
  assert.equal(restoreMap(old).map, 'autumn')
  take(old, 'End')
})
test('clear a Mountain path once per turn. Tower scores at dusk', () => {
  const g = start({ map: 'mountain', seats: [0, 2], seed: 2 })
  const copy = structuredClone(g)
  const [x, y] = g.closed[0]
  assert.ok(!g.links[x].includes(y))
  take(g, 'Clear', (a) => a.pass === 0)
  assert.equal(g.players[0].vp, 1)
  assert.equal(g.closed.length, 5)
  assert.ok(g.links[x].includes(y) && g.links[y].includes(x))
  assert.ok(!copy.links[x].includes(y))
  assert.ok(!actions(g).some((a) => a.kind === 'Clear'))
  take(g, 'End')
  assert.equal(g.players[0].vp, 2)
})
test('the Lake Ferry carries warriors to any coast and draws once', () => {
  const g = start({ map: 'lake', seats: [0, 2] })
  assert.equal(actions(g).filter((a) => a.kind === 'Sail').length, 3)
  take(g, 'Sail', (a) => a.j === 2)
  assert.equal(g.landmarks.Ferry, 2)
  assert.equal(g.board[2].w[0], 2)
  assert.equal(hand(g).length, 4)
  assert.ok(!actions(g).some((a) => a.kind === 'Sail'))
})
test('Black Market exchanges, Lost City suits, Treetop space and Forge bonus', () => {
  const g = start({
    landmarks: Object.keys(landmarks),
    seats: [0, 1],
    seed: 18,
  })
  const { LostCity: i, ElderTreetop: j, LegendaryForge: k } = g.landmarks
  const market = g.market[0]
  take(g, 'Market', (a) => a.slot === 0)
  assert.ok(hand(g).includes(market))
  assert.ok(!actions(g).some((a) => a.kind === 'Market'))
  for (const s of ['fox', 'mouse', 'rabbit'])
    assert.ok(matches(g, i, s + '-ambush'))
  const b = g.board[j]
  assert.equal(free(b, j) - free({ ...b, tree: false }, j), 1)
  g.forge = ['hammer']
  g.stock.hammer = 1
  g.players[0].hand = ['fox-anvil']
  g.board[0].p.push('workshop')
  g.board[k].w[0] = 0
  const workshop = g.board[k].p.splice(0)
  assert.ok(!actions(g).some((a) => a.item === 'hammer'))
  g.board[k].w[0] = 1
  g.board[k].p.push(...workshop)
  take(g, 'Craft', (a) => a.item === 'hammer')
  assert.equal(hand(g).length, 1)
  assert.equal(g.players[0].vp, 3)
  assert.equal(g.forge.length, 0)
})
test('hireling contracts award all crossed thresholds, survive saves and transfer', () => {
  let g = start({ seats: [0, 1], hires: [2, 7, 10], seed: 101 })
  score(g, 0, 12)
  take(g, 'End')
  assert.equal(g.stage, 'Contracts')
  for (let i = 0; i < 3; i++) take(g, 'Hire')
  assert.equal(g.f, 1)
  assert.ok(g.hirelings.every((h) => h.controller === 0 && h.turns > 0))
  g = JSON.parse(JSON.stringify(g))
  for (const h of g.hirelings) h.turns = 1
  for (let i = 0; g.f === 1 && i < 50; i++) play(g, ...choose(g))
  assert.equal(g.f, 0)
  take(g, 'Ally', (a) => a.id === 'FuriousProtector')
  take(g, 'End')
  for (let i = 0; i < 3; i++) take(g, 'Give')
  assert.ok(g.hirelings.every((h) => h.controller === 1))
})
test('all thirteen pairs work on either side and respect seated faction exclusions', () => {
  for (const [i, pair] of pairs.entries())
    for (const side of ['Promoted', 'Demoted']) {
      const seats = [(i + 1) % 10, (i + 2) % 10]
      const g = start({ seats, hires: [i], side, seed: 112 })
      const h = g.hirelings[0]
      assert.equal(h.id, pair[Number(side === 'Demoted')])
      assert.ok(hireText(h.id))
      assign(g, h, g.f)
      assert.ok(actions(g).length)
      assert.ok(
        g.hirelings.every((h) => !seats.some((f) => pairs[f].includes(h.id))),
      )
    }
  const g = start({ seats: [0, 1, 2, 3], hires: [0, 5, 9] })
  assert.equal(g.hirelings.filter((h) => h.down).length, 2)
})
test('two travelers share quests and have separate inventories and damage', () => {
  const g = start({
    seats: [3, 10, 0],
    character: 'Thief',
    secondChoice: 'Ranger',
    seed: 91,
  })
  assert.equal(g.questDeck.length, 15)
  assert.equal(g.board.filter((b) => b.extraRuin).length, 4)
  take(g, 'Explore')
  assert.ok(g.board[11].ruin)
  take(g, 'End')
  take(g, 'Explore')
  assert.equal(g.board[11].ruin, null)
  damage(g, 11, 10, 2, 0)
  assert.equal(g.damaged, 0)
  assert.equal(g.second.damaged, 2)
  assert.equal(g.players[10].vp, 1)
})
test('dominance checks control at dawn and removes the point victory', () => {
  const g = start({ seats: [0, 1, 2], dominance: true })
  g.players[0].hand = ['fox-dominance']
  score(g, 0, 10)
  take(g, 'Dominance')
  score(g, 0, 30)
  assert.equal(g.winner, null)
  assert.ok(
    g.board.filter((b, i) => g.suits[i] === 'fox' && ruler(b) === 0).length >=
      3,
  )
  take(g, 'End')
  for (let n = 0; g.f !== 0 && n < 100; n++) play(g, ...choose(g))
  assert.equal(g.winner, 0)
})
test('draft returns unpicked cards, Clockwork uses an order and restores deterministically', () => {
  const seats = [0, 1, 2, 3]
  const d = draftPool({ seats, alt: true }, 9)
  assert.equal(new Set(d.pool).size, 5)
  assert.ok(d.militant.includes(d.pool[0]))
  const draftHands = Object.fromEntries(
    seats.map((i) => [i, d.hands[i].slice(0, 3)]),
  )
  const g = start({
    seats,
    alt: true,
    draftHands,
    bots: { 1: { level: 'Challenging', traits: ['Swoop'] } },
  })
  assert.deepEqual(hand(g), draftHands[0])
  take(g, 'End')
  assert.ok(g.order)
  assert.deepEqual(choose(g), choose(JSON.parse(JSON.stringify(g))))
})
test('all selectable content has artwork', () => {
  const files = [
    ...Object.values(maps).map((m) => m.art),
    ...Object.keys(landmarks).map((k) => 'icon_Landmark_' + k),
    ...pairs.flatMap((p) => p.slice(0, 2).map((n) => 'ill_Hirelings_' + n)),
    ...Object.keys(characters).map((n) => 'v' + n),
    ...Object.keys(powers).map((k) => 'crd_CraftedCard_' + k),
    ...Object.keys(challenges).map((k) =>
      k === 'Branches' ? 'leaf' : 'ui_Challenge_' + k,
    ),
    ...bots.map((b) => b[1]),
  ]
  for (const name of files)
    assert.ok(
      existsSync(new URL('../public/art/' + name + '.webp', import.meta.url)),
      name,
    )
})
function simulate(config) {
  const g = start(config)
  const total = () =>
    g.deck.length +
    g.discard.length +
    g.support.length +
    g.decree.length +
    g.players.reduce(
      (n, p) => n + p.hand.length + p.effects.length + Number(!!p.declaration),
      0,
    ) +
    (g.revealed?.length || 0) +
    (g.artisans?.length || 0) +
    (g.market?.length || 0) +
    (g.retinue?.length - 3 || 0) +
    Number(!!g.order)
  const cards = total()
  for (let step = 0; step < 1200 && g.winner == null; step++) {
    play(g, ...choose(g))
    assert.equal(total(), cards, 'cards ' + config.seed + ' ' + g.log[0].text)
    for (const f of g.seats)
      assert.ok(available(g, f) >= 0, 'reserve ' + f + ' seed ' + config.seed)
    assert.ok(
      g.board.every((b) => b.w.every((n) => Number.isInteger(n) && n >= 0)),
    )
  }
  assert.ok(g.seats.includes(g.winner), 'stalled ' + JSON.stringify(config))
}
test('every solo challenge completes across three seeds', () => {
  assert.equal(Object.keys(challenges).length, 52)
  for (const id of Object.keys(challenges))
    for (let seed = 0; seed < 3; seed++) simulate({ ...preset(id), seed })
})
test('160 mixed games with landmarks, hirelings and alternate deck', () => {
  for (let seed = 0; seed < 160; seed++)
    simulate({
      seats: [seed % 10, (seed + 3) % 10, (seed + 7) % 10],
      seed,
      character: Object.keys(characters)[seed % 9],
      hires: [-1],
      map: Object.keys(maps)[seed % 4],
      alt: true,
      dominance: true,
      landmarks: Object.keys(landmarks),
    })
})
test('Clockwork, dual Vagabond and six-seat matches finish', () => {
  for (let seed = 0; seed < 40; seed++)
    simulate({
      seats: [3, 10, 0, 1, 2, 8],
      seed,
      hires: [-1],
      alt: true,
      character: 'Ranger',
      bots: Object.fromEntries(
        bots.map((b, f) => [
          f,
          { level: 'Challenging', traits: [b[2][seed % 4]] },
        ]),
      ),
    })
})

test('Heroic and Legendary challenge variants finish', () => {
  for (const id of Object.keys(challenges))
    for (let seed = 0; seed < 3; seed++) simulate({ ...preset(id, 1), seed })
  for (const id of Object.keys(legendary))
    for (let seed = 0; seed < 3; seed++) simulate({ ...preset(id, 2), seed })
})
