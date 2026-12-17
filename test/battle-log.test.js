import test from 'node:test'
import assert from 'node:assert/strict'
import { start, fight, actions, play } from '../public/game.js'
import { playHire } from '../public/hirelings.js'
import { battleOutcome, battlePanel } from '../public/combat.js'

function arena(attacker = 0, defender = 1) {
  const g = start({ seats: [attacker, defender], seed: 23, leader: 0 })
  for (const p of g.players) p.hand = []
  const b = g.board[1]
  b.w.fill(0)
  b.w[attacker] = 3
  b.w[defender] = 1
  b.p = []
  b.wood = 0
  g.seed = 1500 // 3 and 1
  return g
}
test('battle logs count each piece removed and survive save and resume', () => {
  const g = arena()
  g.board[1].p = ['roost', 'roost']
  play(
    g,
    actions(g).find((a) => a.kind === 'Battle' && a.i === 1),
  )
  const report = g.log.find((e) => e.battle).battle
  assert.deepEqual(report.sides, [
    { f: 0, lost: { warrior: 1 } },
    { f: 1, lost: { warrior: 1, roost: 2 } },
  ])
  assert.deepEqual(report.hits, [3, 1])
  assert.deepEqual(report.dice, [3, 1])
  g.board[1].w[0] = 14
  g.board[1].p.push('roost')
  assert.deepEqual(JSON.parse(JSON.stringify(g.log))[0].battle, report)
  assert.equal(g.log.filter((e) => e.text.startsWith('Battle ·')).length, 0)
})
test('excess hits, wood, and Fortified buildings use actual removal counts', () => {
  const g = arena(1, 0)
  const b = g.board[1]
  b.w[0] = 0
  b.wood = 1
  b.p = ['sawmill', 'workshop']
  g.scenario = 'Fortified'
  fight(g, 1, 0)
  const { sides, hits } = g.log[0].battle
  assert.deepEqual(hits, [4, 0])
  assert.deepEqual(sides[1].lost, { wood: 1, sawmill: 1 })
  assert.deepEqual(sides[0].lost, {})
  assert.deepEqual(b.p, ['workshop'])
})
test('ambush losses count once including when no dice are rolled', () => {
  for (const n of [1, 3]) {
    const g = arena()
    g.board[1].w[0] = n
    g.players[1].hand = ['bird-ambush']
    fight(g, 1, 1)
    const { sides, dice, ambushed } = g.log[0].battle
    assert.equal(ambushed, true)
    assert.equal(!!dice, n === 3)
    assert.equal(sides[0].lost.warrior, n)
    assert.deepEqual(sides[1].lost, n === 1 ? {} : { warrior: 1 })
  }
})
test('battle log distinguishes returned warriors and capped item damage', () => {
  const g = arena(1, 0)
  g.board[1].w[0] = 2
  g.players[0].hand = ['bird-sappers']
  fight(g, 1, 0)
  assert.deepEqual(g.log[0].battle.sides[1], {
    f: 0,
    lost: { warrior: 2 },
    returned: 2,
  })
  const v = arena(0, 3)
  v.damaged = v.players[3].items.length - 1
  fight(v, 1, 3)
  assert.deepEqual(v.log[0].battle.sides[1], { f: 3, lost: {}, damaged: 1 })
})
test('plot losses preserve visible faces and keep hidden ones private', () => {
  for (const face of [null, 'snare']) {
    const g = arena(0, 7)
    g.board[1].p = ['plot']
    g.board[1].plot = { kind: 'snare', face }
    fight(g, 1, 7)
    assert.deepEqual(g.log[0].battle.sides[1].lost, {
      warrior: 1,
      [face || 'plot']: 1,
    })
  }
})
test('hireling attacks record casualties on both sides', () => {
  const g = arena()
  const units = g.board.map(() => 0)
  units[0] = 2
  g.hirelings = [{ id: 'LastDynasty', units, controller: 0 }]
  playHire(g, { kind: 'Ally', id: 'LastDynasty', i: 0, to: 1 })
  assert.deepEqual(g.log[0].battle.sides, [
    { hire: 'LastDynasty', lost: { warrior: 1 } },
    { f: 1, lost: { warrior: 1 } },
  ])
})

test('Warlord replaces exactly one lost warrior only when the clearing is emptied', () => {
  for (const n of [1, 3, 4]) {
    const g = arena(0, 8)
    g.lord = 1
    g.board[1].w[8] = n
    fight(g, 1, 8)
    const losses = g.log[0].battle.sides[1].lost
    assert.equal(losses.warlord || 0, n <= 3 ? 1 : 0)
    assert.equal((losses.warrior || 0) + (losses.warlord || 0), Math.min(n, 3))
    assert.equal(g.lord, n <= 3 ? null : 1)
    assert.deepEqual(g.battle.sides, g.log[0].battle.sides)
  }
})

test('wood-only battles retain a target and the same counts on replay', () => {
  const g = arena(1, 0)
  g.board[1].wood = 2
  g.board[1].w[0] = 0
  // Eyrie can battle through the decree, so resolve the combat directly.
  fight(g, 1, 0)
  const saved = JSON.parse(JSON.stringify(g))
  assert.equal(saved.battle.target, 'wood')
  assert.deepEqual(saved.battle.sides[1].lost, { wood: 2 })
  assert.deepEqual(saved.battle.sides, saved.log[0].battle.sides)
})

test('an ambush without dice reports only the pieces that were actually lost', () => {
  const g = arena()
  g.board[1].w[0] = 1
  g.players[1].hand = ['bird-ambush']
  fight(g, 1, 1)
  assert.equal(g.battle.dice, null)
  assert.deepEqual(g.battle.sides, [
    { f: 0, lost: { warrior: 1 } },
    { f: 1, lost: {} },
  ])
  assert.deepEqual(g.battle.sides, g.log[0].battle.sides)
})

test('battle results report victory and defeat by actual losses without changing the game', () => {
  const g = arena()
  g.board[1].p = ['roost', 'roost']
  fight(g, 1, 1)
  const saved = JSON.stringify(g)
  assert.deepEqual(battleOutcome(g.battle.sides), ['Victory', 'Defeat'])
  const html = battlePanel(g.battle, g.map, (id) => id)
  assert.match(html, /Cats<strong>Victory/)
  assert.match(html, /Eyrie<strong>Defeat/)
  assert.match(html, /Lost Warrior\s×1 · Roost\s×2/)
  assert.equal(JSON.stringify(g), saved)
})

test('a defender can win without a roll and equal casualties draw even on unequal rolls', () => {
  const g = arena()
  g.board[1].w[0] = 1
  g.players[1].hand = ['bird-ambush']
  fight(g, 1, 1)
  assert.equal(g.battle.dice, null)
  assert.deepEqual(battleOutcome(g.battle.sides), ['Defeat', 'Victory'])
  assert.match(
    battlePanel(g.battle, g.map, (id) => id),
    /No losses/,
  )
  const tie = arena()
  fight(tie, 1, 1)
  assert.deepEqual(tie.battle.dice, [3, 1])
  assert.deepEqual(battleOutcome(tie.battle.sides), ['Draw', 'Draw'])
})

test('returned warriors offset losses and only newly damaged items count', () => {
  const g = arena(1, 0)
  g.board[1].w[0] = 2
  g.players[0].hand = ['bird-sappers']
  fight(g, 1, 0)
  assert.deepEqual(battleOutcome(g.battle.sides), ['Defeat', 'Victory'])
  assert.match(
    battlePanel(g.battle, g.map, (id) => id),
    /2 returned/,
  )
  const v = arena(0, 3)
  v.damaged = v.players[3].items.length - 1
  fight(v, 1, 3)
  assert.deepEqual(battleOutcome(v.battle.sides), ['Victory', 'Defeat'])
  assert.match(
    battlePanel(v.battle, v.map, (id) => id),
    /1 item damaged/,
  )
  fight(v, 1, 3)
  assert.deepEqual(battleOutcome(v.battle.sides), ['Draw', 'Draw'])
})
