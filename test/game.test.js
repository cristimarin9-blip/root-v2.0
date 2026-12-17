import test from 'node:test'
import assert from 'node:assert/strict'
import {
  available,
  start,
  actions,
  choose,
  play,
  ruler,
  wood,
  hand,
  count,
  links,
  commitments,
} from '../public/game.js'
import { deck } from '../public/deck.js'

function take(g, kind, fields = {}, n) {
  const a = actions(g).find(
    (a) =>
      a.kind === kind && Object.keys(fields).every((k) => a[k] === fields[k]),
  )
  assert.ok(a, 'Missing action ' + kind + ' ' + JSON.stringify(fields))
  play(g, a, n)
}

test('autumn connections are reciprocal and the Eyrie rule ties', () => {
  for (const [i, neighbors] of links.entries())
    for (const j of neighbors) assert.ok(links[j].includes(i))
  assert.equal(ruler({ w: [1, 1, 0, 0], p: [] }), 1)
  assert.equal(ruler({ w: [1, 0, 1, 1], p: [] }), -1)
  assert.equal(ruler({ w: [1, 1, 0, 0], p: ['sawmill'] }), 0)
})
test('wood cannot cross an enemy supply line', () => {
  const g = start({ seed: 14 })
  g.board[4].w[1] = 4
  g.board[9].w[1] = 4
  g.board[8].w[1] = 4
  assert.ok(!actions(g).some((a) => a.kind === 'Build' && a.i === 1))
  g.board[4].w[1] = 0
  take(g, 'Build', { t: 'workshop', i: 1 })
  assert.equal(wood(g), 0)
  assert.equal(g.players[0].vp, 2)
  assert.equal(count(g, 'workshop'), 2)
})
test('one recruitment and a two-move march', () => {
  const g = start()
  take(g, 'Recruit')
  assert.equal(g.board[8].w[0], 2)
  assert.ok(!actions(g).some((a) => a.kind === 'Recruit'))
  take(g, 'Move', { i: 8, j: 0 })
  take(g, 'Move', { i: 0, j: 4 })
  assert.equal(g.left, 1)
  assert.equal(g.board[4].w[0], 2)
})
test('decree follows order, enters turmoil and rotates leaders', () => {
  const g = start({ leader: 0 })
  take(g, 'End')
  g.players[1].hand = ['fox-anvil']
  g.players[1].vp = 4
  take(g, 'Decree', { order: 'Recruit' })
  take(g, 'Next')
  assert.equal(g.queue[0].kind, 'Recruit')
  take(g, 'Turmoil')
  assert.equal(g.players[1].vp, 2)
  take(g, 'Leader', { leader: 1 })
  assert.equal(g.leader, 1)
  assert.equal(commitments(g).length, 2)
})
test('the Alliance can establish a base and train an officer', () => {
  const g = start()
  g.f = 2
  g.stage = 'Birdsong'
  g.board[3].p = ['sympathy']
  g.support = ['rabbit-bake_sale', 'bird-ambush']
  g.players[2].hand = ['rabbit-cobbler']
  take(g, 'Revolt', { i: 3 })
  take(g, 'Next')
  take(g, 'Train')
  take(g, 'Next')
  assert.equal(g.left, 2)
  assert.equal(g.board[3].w[0], 0)
  assert.equal(count(g, 'base'), 1)
})
test('the Vagabond can explore a ruin just once', () => {
  const g = start()
  g.f = 3
  g.stage = 'Daylight'
  take(g, 'Explore')
  assert.equal(g.players[3].items.at(-1), 'boot')
  assert.equal(g.players[3].vp, 1)
  assert.ok(!actions(g).some((a) => a.kind === 'Explore'))
})
test('restored games replay the same battle', () => {
  const g = start({ seed: 24 })
  const saved = JSON.parse(JSON.stringify(g))
  for (const game of [g, saved]) take(game, 'Battle', { i: 11, d: 3 })
  assert.deepEqual(g, saved)
})
test('complete games preserve cards, pieces and scores', () => {
  const winners = new Set()
  for (let seed = 0; seed < 120; seed++) {
    const g = start({
      seed,
      seats: [0, 1, 2, 3].slice(0, 2 + (seed % 3)),
      leader: seed % 4,
    })
    for (let step = 0; step < 1500 && g.winner === null; step++) {
      const [a, n] = choose(g)
      assert.ok(a)
      play(g, a, n)
      assert.equal(
        g.deck.length +
          g.discard.length +
          g.support.length +
          g.decree.length +
          g.players.reduce((s, p) => s + p.hand.length + p.effects.length, 0),
        deck.length,
      )
      assert.ok(g.board.every((b) => b.wood >= 0 && b.w.every((n) => n >= 0)))
      assert.ok(g.players.every((p) => p.vp >= 0))
      assert.ok(g.left >= 0)
      assert.ok(wood(g) <= 8)
      assert.ok(g.board.reduce((s, b) => s + b.w[2], g.officers) <= 10)
      assert.ok(hand(g).every((k) => typeof k === 'string'))
    }
    assert.notEqual(g.winner, null, 'stalled game ' + seed)
    assert.ok(g.players[g.winner].vp >= g.goal)
    winners.add(g.winner)
  }
  assert.equal(winners.size, 4)
})

test('seats support any order, require distinct factions and default to a human first seat', () => {
  for (const seats of [[9], [4, 4], [0, 1, 2, 3, 4, 5, 6], [9, 10], [2, '4']])
    assert.throws(() => start({ seats }), /distinct factions/)
  const g = start({ seats: [4, 5, 6, 7, 8, 9] })
  assert.equal(g.f, 4)
  assert.equal(g.players[4].human, true)
  assert.equal(count(g, 'keep') + count(g, 'roost'), 0)
  assert.ok(g.board.every((b) => b.w.slice(0, 4).every((n) => n === 0)))
})
test('Riverfolk earn payments for services and spend funds on trade posts', () => {
  const g = start({ seats: [0, 4], seed: 1 })
  const merch = g.players[4].hand[0]
  take(g, 'Service', { merch })
  assert.equal(hand(g).at(-1), merch)
  assert.equal(g.payments[0], 2)
  assert.ok(!actions(g).some((a) => a.kind === 'Service'))
  take(g, 'End')
  assert.equal(g.payments[0], 0)
  assert.equal(g.left, 5)
  take(g, 'Trade')
  assert.equal(g.funds, 3)
  assert.equal(count(g, 'post'), 1)
  assert.equal(g.players[4].vp, 2)
  take(g, 'Next')
  take(g, 'Price', { service: 'Card', cost: 3 })
  take(g, 'End')
  assert.equal(actions(g).find((a) => a.service === 'Card').cost, 3)
  take(g, 'End')
  assert.equal(g.players[4].vp, 3)
})
test('Cult converts in the Outcast suit, reveals cards and scores each suit once', () => {
  const g = start({ seats: [5, 0], seed: 22 })
  const cult = g.players[5]
  cult.hand = ['mouse-ambush', 'mouse-codebreakers', 'mouse-root_tea']
  take(g, 'Convert', { i: 5, d: 0 })
  assert.equal(g.acolytes, 1)
  assert.equal(g.board[5].w[0], 0)
  take(g, 'Next')
  take(g, 'Garden', { i: 1 })
  take(g, 'Score')
  assert.equal(cult.vp, 2)
  assert.ok(!actions(g).some((a) => a.kind === 'Score'))
  assert.equal(g.revealed.length, 1)
  take(g, 'End')
  assert.equal(g.revealed.length, 0)
  assert.ok(cult.hand.includes('mouse-ambush'))
  take(g, 'End')
  assert.equal(g.outcast, 'mouse')
  assert.equal(g.hated, false)
})
test('Duchy dig deploys the Burrow and ministers grant actions', () => {
  const g = start({ seats: [6, 0], seed: 12 })
  g.players[6].hand = ['mouse-ambush', 'fox-anvil', 'rabbit-bake_sale']
  take(g, 'Dig', { i: 1 })
  assert.equal(g.burrow, 0)
  assert.equal(g.board[1].w[6], 4)
  assert.ok(actions(g).some((a) => a.kind === 'Move' && a.i === 1 && a.j === 3))
  take(g, 'Next')
  take(g, 'Sway', { name: 'Marshal' })
  assert.equal(g.players[6].vp, 1)
  take(g, 'End')
  take(g, 'End')
  take(g, 'Move', { office: 'Marshal' })
  assert.equal(g.left, 2)
  assert.ok(!actions(g).some((a) => a.office === 'Marshal'))
})
test('Corvid plots stay hidden in the log, take a card on a wrong guess and flip', () => {
  const g = start({ seats: [7, 0], seed: 1 })
  g.players[7].hand = ['mouse-ambush']
  g.players[0].hand = ['mouse-root_tea']
  take(g, 'Recruit', { s: 'mouse' })
  take(g, 'Next')
  take(g, 'Plot', { i: 1, plot: 'snare' })
  assert.doesNotMatch(g.log[0].text, /snare/i)
  take(g, 'End')
  take(g, 'Expose', { i: 1, guess: 'bomb' })
  assert.ok(g.players[7].hand.includes('mouse-root_tea'))
  take(g, 'End')
  take(g, 'Flip', { i: 1 })
  assert.equal(g.players[7].vp, 1)
  take(g, 'Next')
  take(g, 'End')
  assert.ok(!actions(g).some((a) => a.i === 1 && a.kind === 'Move'))
})
test('Hundreds gain items in the hoard and raze ruins at dawn', () => {
  const g = start({ seats: [8, 0], seed: 3 })
  g.players[8].hand = ['fox-anvil']
  take(g, 'Mood', { mood: 'Jubilant' })
  take(g, 'Craft', { item: 'hammer' })
  assert.deepEqual(g.hoard, ['hammer'])
  assert.equal(g.players[8].vp, 2)
  take(g, 'Advance', { i: 7, j: 3 }, 4)
  take(g, 'Move', { i: 3, j: 11 }, 3)
  take(g, 'Incite', { i: 11 })
  take(g, 'End')
  take(g, 'End')
  assert.equal(g.board[11].ruin, null)
  assert.deepEqual(g.hoard, ['hammer', 'boot'])
  assert.ok(!actions(g).some((a) => a.mood === 'Jubilant'))
  take(g, 'Mood', { mood: 'Stubborn' })
  assert.equal(g.left, 2)
  assert.equal(g.advances, 2)
})
test('Keepers recover a relic with a matching waystation after save and resume', () => {
  const g = start({ seats: [9, 0], seed: 8 })
  const { kind, value } = g.board[5].cache
  take(g, 'Encamp', { i: 5, relic: kind })
  take(g, 'Next')
  take(g, 'Delve', { i: 5, m: 5 })
  const saved = JSON.parse(JSON.stringify(g))
  take(saved, 'Recover', { i: 5 })
  assert.equal(saved.players[9].vp, value)
  assert.equal(saved.board[5].cache, null)
  assert.equal(saved.board[5].relics.length, 0)
  assert.equal(saved.left, 1)
})

test('every pairing and 100 six-player games finish with cards and warriors accounted for', () => {
  const wins = Array(10).fill(0)

  let seed = 0
  function simulate(seats) {
    const g = start({ seats, seed: seed++ })
    for (
      let step = 0;
      step < 1000 && g.winner === null && g.round < 45;
      step++
    ) {
      const [a, n] = choose(g)
      play(g, a, n)
      for (const f of seats)
        if (f !== 3) assert(available(g, f) >= 0, 'supply ' + f)
      assert(
        g.board.every((b) => b.w.every((w) => w >= 0)),
        'negative warrior',
      )
      assert(g.left >= 0, 'negative actions')
      assert.equal(
        g.deck.length +
          g.discard.length +
          g.players.reduce((n, p) => n + p.hand.length + p.effects.length, 0) +
          g.decree.length +
          g.support.length +
          (g.retinue?.length - 3 || 0) +
          (g.revealed?.length || 0),
        deck.length,
        'cards',
      )
    }
    assert.ok(
      seats.includes(g.winner),
      'stalled game ' + (seed - 1) + ' with seats ' + seats,
    )
    assert.ok(g.players[g.winner].vp >= g.goal)
    wins[g.winner]++
  }
  for (let i = 0; i < 10; i++)
    for (let j = i + 1; j < 10; j++)
      for (let n = 0; n < 3; n++) simulate([i, j])
  for (let i = 0; i < 100; i++)
    simulate([4, 5, 6, 7, 8, 9].map((x) => (x + i) % 10))
  assert.ok(wins.every((n) => n > 0))
})

test('item cards grant the printed VP and supply item for all Eyrie leaders', () => {
  const faces = [
    [
      'bag',
      1,
      'bird-birdy_bindle fox-gently_used_knapsack mouse-mouse_in_a_sack rabbit-smugglers_trail',
    ],
    [
      'boot',
      1,
      'bird-woodland_runners rabbit-a_visit_to_friends fox-travel_gear mouse-travel_gear',
    ],
    ['crossbow', 1, 'bird-crossbow mouse-crossbow'],
    ['sword', 2, 'bird-arms_trader fox-foxfolk_steel mouse-sword'],
    ['tea', 2, 'fox-root_tea mouse-root_tea rabbit-root_tea'],
    ['hammer', 2, 'fox-anvil'],
    ['coin', 3, 'mouse-investments fox-protection_racket rabbit-bake_sale'],
  ]
  for (const [item, vp, names] of faces)
    for (const card of names.split(' ')) {
      for (let leader = 0; leader < 4; leader++) {
        const g = start({ seats: [1, 0], leader, seed: 1 })
        g.stage = 'Daylight'
        g.players[1].hand = [card]
        g.board[0].p = ['roost']
        g.board[0].city = g.board[2].city = true
        const a = actions(g).find((a) => a.kind === 'Craft')
        assert.equal(a?.vp, vp, card)
        assert.equal(a.item, item, card)
        play(g, a)
        assert.equal(g.players[1].vp, vp, card)
        assert.deepEqual(g.players[1].items, [item])
      }
    }
})

test('Clockwork orders score the printed item value', () => {
  const g = start({
    seats: [0, 1],
    seed: 1,
    bots: { 1: { level: 'Medium', traits: [] } },
  })
  g.deck = ['rabbit-bake_sale', 'rabbit-bake_sale']
  take(g, 'End')
  assert.equal(g.players[1].vp, 3)
  assert.deepEqual(g.players[1].items, ['coin'])
})

test('only the Eyrie player gets the opening choice and remains in Birdsong', () => {
  const g = start({ seats: [0, 1], humans: [0, 1] })
  assert.ok(!actions(g).some((a) => a.kind === 'Leader'))
  take(g, 'End')
  assert.ok(g.pass)
  assert.deepEqual(
    actions(g).map((a) => a.leader),
    [0, 1, 2, 3],
  )
  take(g, 'Leader', { leader: 2 })
  assert.equal(g.leader, 2)
  assert.equal(g.f, 1)
  assert.equal(g.stage, 'Birdsong')
  assert.ok(actions(g).some((a) => a.kind === 'Decree'))
  const picks = new Set()
  for (let seed = 1; seed <= 40; seed++) {
    const ai = start({ seed })
    assert.ok(!ai.pickLeader)
    picks.add(ai.leader)
    assert.equal(ai.leader, start({ seed }).leader)
  }
  assert.ok(picks.size > 1)
})

test('battle display keeps starting unit counts even if ambush prevents dice', () => {
  const g = start({ seed: 100 })
  g.board[0].w[1] = 3
  g.players[0].hand = []
  g.players[1].hand = ['bird-ambush']
  take(g, 'Battle', { i: 0, d: 1 })
  assert.equal(g.battle.dice, null)
  assert.equal(g.battle.r, 2)
  assert.deepEqual(g.battle.units, [1, 3])
  assert.equal(g.board[0].w[0], 0)
})

test('the Duchy can split the Burrow across deployments without losing warriors', () => {
  const g = start({ seats: [6, 0], seed: 12 })
  const a = actions(g).find((a) => a.kind === 'Deploy')
  assert.equal(a.min, 1)
  assert.equal(a.max, 4)
  const startCount = g.board[a.i].w[6]
  const supply = available(g, 6)
  play(g, a, 2)
  assert.equal(g.left, 1)
  assert.equal(g.burrow, 2)
  assert.equal(g.board[a.i].w[6], startCount + 2)
  assert.equal(available(g, 6), supply)
  assert.match(g.log[0].text, /2 warriors from Burrow/)
  const again = actions(g).find((a) => a.kind === 'Deploy')
  assert.equal(again.max, 2)
  play(g, again, 2)
  assert.equal(g.burrow, 0)
  assert.equal(g.board[a.i].w[6], startCount + 4)
  assert.equal(g.left, 0)
})
test('digging allows zero through four Burrow warriors and spends one card and action', () => {
  for (const [stock, n] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [3, 2],
    [6, 4],
  ]) {
    const g = start({ seats: [6, 0], seed: 12 })
    g.burrow = stock
    const a = actions(g).find((a) => a.kind === 'Dig')
    assert.equal(a.min, 0)
    assert.equal(a.max, Math.min(stock, 4))
    const before = g.board[a.i].w[6]
    const cards = hand(g).length
    play(g, a, n)
    assert.equal(hand(g).length, cards - 1)
    assert.equal(g.left, 1)
    assert.equal(g.burrow, stock - n)
    assert.equal(g.board[a.i].w[6], before + n)
    assert.ok(g.board[a.i].p.includes('tunnel'))
    assert.equal(
      actions(g).some((a) => a.kind === 'Deploy'),
      stock > n,
    )
  }
})
test('invalid Burrow amounts leave cards, log, warriors and actions untouched', () => {
  const g = start({ seats: [6, 0], seed: 12 })
  g.burrow = 6
  for (const kind of ['Dig', 'Deploy']) {
    const a = actions(g).find((a) => a.kind === kind)
    const saved = structuredClone(g)
    for (const n of [a.min - 1, a.max + 1, 1.5, NaN]) {
      play(g, a, n)
      assert.deepEqual(g, saved)
    }
  }
})
