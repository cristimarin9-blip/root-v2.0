import test from 'node:test'
import assert from 'node:assert/strict'
import {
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
  const g = start()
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
