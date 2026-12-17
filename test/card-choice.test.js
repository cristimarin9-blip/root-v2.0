import test from 'node:test'
import assert from 'node:assert/strict'
import { start, actions, play, hand } from '../public/game.js'
import { groupActions, cardPicker, targetLabel } from '../public/card-choice.js'

function groups(g, kind) {
  return groupActions(actions(g).filter((a) => a.kind === kind))
}
test('Decree offers each order once, then the cards for that order', () => {
  const g = start({ seats: [1, 0], leader: 0, seed: 12 })
  g.players[1].hand = ['bird-ambush', 'bird-sappers', 'mouse-sword']
  const before = structuredClone(g)
  const orders = groups(g, 'Decree')
  assert.deepEqual(orders.map(targetLabel), [
    'Recruit',
    'Move',
    'Battle',
    'Build',
  ])
  const pick = cardPicker(g, orders[1])
  assert.equal(pick.choices.length, 3)
  assert.deepEqual(g, before)
  play(g, pick.choices[1].action)
  assert.deepEqual(g.decree, [{ kind: 'Move', card: 'bird-sappers' }])
  const second = cardPicker(g, groups(g, 'Decree')[0])
  assert.deepEqual(
    second.choices.map((o) => o.cards),
    [['mouse-sword']],
  )
})
test('Clear groups by pass and consumes only the chosen card', () => {
  const g = start({ map: 'mountain', seed: 42 })
  g.players[0].hand = ['fox-anvil', 'mouse-sword', 'bird-sappers']
  const passes = groups(g, 'Clear')
  assert.equal(passes.length, 6)
  const action = cardPicker(g, passes[2]).choices[1].action
  assert.equal(action.pass, 2)
  play(g, action)
  assert.deepEqual(hand(g), ['fox-anvil', 'bird-sappers'])
  assert.equal(g.closed.length, 5)
})
test('two identical supporters can be selected independently', () => {
  const g = start({ seats: [2, 0], seed: 88 })
  g.board[1].p.push('sympathy')
  g.suits[1] = 'mouse'
  g.support = ['bird-ambush', 'bird-ambush', 'mouse-sword', 'fox-anvil']
  const picker = cardPicker(g, groups(g, 'Revolt')[0])
  assert.equal(picker.choices.length, 3)
  assert.equal(picker.count, 2)
  assert.equal(picker.legal(['mouse-sword', 'fox-anvil']), false)
  play(g, picker.resolve(['bird-ambush', 'bird-ambush']))
  assert.deepEqual(g.support, ['mouse-sword', 'fox-anvil'])
})
test('Sway reserves a separate matching clearing per revealed card', () => {
  const g = start({ seats: [6, 0], seed: 12 })
  g.stage = 'Evening'
  g.board.forEach((b, i) => {
    b.w[6] = i < 2 ? 1 : 0
    b.p = []
  })
  g.suits[0] = 'fox'
  g.suits[1] = 'mouse'
  g.players[6].hand = [
    'fox-anvil',
    'fox-travel_gear',
    'mouse-sword',
    'bird-ambush',
    'rabbit-bake_sale',
  ]
  const picker = cardPicker(
    g,
    groups(g, 'Sway').find((group) => group.first.name === 'Marshal'),
  )
  assert.equal(picker.count, 2)
  assert.equal(picker.choices.length, 4)
  assert.ok(!picker.legal(['fox-anvil', 'fox-travel_gear']))
  const cards = ['bird-ambush', 'fox-anvil']
  assert.ok(picker.legal(cards))
  play(g, picker.resolve(cards))
  assert.deepEqual(g.revealed, cards)
})
test('crafting keeps the cost, item and points of the chosen card', () => {
  const g = start({ seed: 23 })
  g.players[0].hand = ['bird-ambush', 'mouse-sword', 'rabbit-bake_sale']
  for (const i of [0, 4]) {
    g.board[i].city = true
    g.board[i].p = ['workshop']
  }
  const options = groups(g, 'Craft')
  assert.equal(options.length, 1)
  const picker = cardPicker(g, options[0])
  assert.equal(picker.choices.length, 2)
  play(g, picker.choices[1].action)
  assert.equal(g.players[0].vp, 3)
  assert.deepEqual(g.players[0].items, ['coin'])
  assert.deepEqual(hand(g), ['bird-ambush', 'mouse-sword'])
})
