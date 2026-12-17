import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { free, isBuilding, owner, score, start } from '../public/game.js'
import { maps } from '../public/maps.js'
import { layout, itemSpaces, mapFeatures } from '../public/tabletop.js'
import { factionBoard } from '../public/faction-board.js'

function asset(name) {
  assert.ok(
    existsSync(new URL('../public/art/' + name + '.webp', import.meta.url)),
    name,
  )
  return '[' + name + ']'
}

function panel(g, f) {
  return factionBoard(g, f, {
    img: asset,
    card: (k) => 'card(' + k + ')',
    head: (i) => asset('head' + i),
    suitImg: (s) => asset('suit-' + s),
    item: (k) => asset('item-' + k),
    tips: [],
  })
}

test('the printed slots match capacity on every map, including ruins and the Elder Treetop', () => {
  for (const map of Object.keys(maps)) {
    const g = start({ map })
    g.board.forEach((b, i) => {
      const args = [
        map,
        maps[map].coords[i],
        i,
        free(b, i) + b.p.filter(isBuilding).length + Number(!!b.ruin),
      ]
      const { slots } = layout(...args, false)
      assert.equal(slots.length, args[3])
      const extended = layout(...args, true).slots
      assert.equal(new Set(extended.map(String)).size, slots.length + 1)
      assert.deepEqual(extended.slice(0, -1), slots)
      for (const [x, y] of extended)
        assert.ok(x > 0 && x < 900 && y > 0 && y < 650)
    })
  }
})
test('all player boards, miniatures and items have corresponding assets', () => {
  for (const seats of [
    [0, 1, 2, 3, 4, 10],
    [0, 5, 6, 7, 8, 9],
  ]) {
    const g = start({ seats })
    for (const f of seats) {
      asset('mini-' + f)
      assert.match(panel(g, f), /matGrid/)
    }
    for (const k of Object.keys(g.stock)) asset('item-' + k)
  }
  for (const t of Object.keys(owner).filter(isBuilding)) asset('mini-' + t)
})
test('opponent hands, supporter cards and hidden plots stay private while Riverfolk offers are public', () => {
  const g = start({ seats: [0, 1, 2, 4, 7] })
  g.board[1].plot = { kind: 'snare', face: null }
  g.board[1].p.push('plot')
  assert.doesNotMatch(panel(g, 1), /card\(/)
  assert.doesNotMatch(panel(g, 2), /card\(/)
  assert.doesNotMatch(panel(g, 7), /snare/i)
  for (const k of g.players[4].hand)
    assert.ok(panel(g, 4).includes('card(' + k + ')'))
  g.f = 7
  g.players[7].human = true
  assert.match(panel(g, 7), /snareToken/)
})
test('scoring outside a turn uses the scoring faction in the log', () => {
  const g = start()
  score(g, 2, 1)
  assert.equal(g.log[0].f, 2)
  assert.equal(g.f, 0)
})

test('each printed item space holds one copy in the order shown on the map', () => {
  const g = start()
  const slots = itemSpaces(g)
  assert.deepEqual(
    slots.map((s) => s.kind),
    [
      'bag',
      'boot',
      'crossbow',
      'sword',
      'tea',
      'coin',
      'bag',
      'boot',
      'hammer',
      'sword',
      'tea',
      'coin',
    ],
  )
  assert.ok(slots.every((s) => s.filled))
  g.forge = ['boot', 'hammer']
  g.stock.boot = 1
  g.stock.crossbow = 0
  const remaining = itemSpaces(g)
  assert.deepEqual(
    remaining.map((s, i) => (s.filled ? null : i)).filter((i) => i !== null),
    [2, 7],
  )
  assert.deepEqual(
    remaining.filter((s) => s.reserved).map((s) => s.kind),
    ['boot', 'hammer'],
  )
  g.stock.boot = 0
  assert.ok(remaining[1].filled)
  assert.ok(
    itemSpaces(g)
      .filter((s) => s.kind === 'boot')
      .every((s) => !s.filled && !s.reserved),
  )
})
test('every map has room for the supply and the Duchy Burrow in both views', () => {
  for (const name of ['mini-burrow', 'burrowToken', 'keepToken']) asset(name)
  for (const map of Object.keys(maps)) {
    const {
      supply: [x, y],
      burrow: [a, b],
    } = mapFeatures[map]
    assert.ok(x >= 98 && x <= 802 && y >= 25 && y <= 625, map)
    assert.ok(a >= 52 && a <= 848 && b >= 44 && b <= 606, map)
    assert.ok(Math.abs(a - x) > 150 || Math.abs(b - y) > 69, map)
  }
})

test('all six Mountain locks sit between their endpoints', async () => {
  const { passCenter } = await import('../public/tabletop.js')
  const { coords, closed } = maps.mountain
  const pins = closed.map(passCenter)
  assert.equal(new Set(pins.map(String)).size, 6)
  pins.forEach(([x, y], n) => {
    const [a, b] = closed[n].map((i) => coords[i])
    assert.ok(
      Math.hypot(x - (a[0] + b[0]) * 4.5, y - (a[1] + b[1]) * 3.25) < 36,
    )
  })
  asset('pass-lock')
})

test('combat meshes have complete triangles and animation samples', async () => {
  async function check(id, frames) {
    const { default: data } = await import('../public/' + id + '.js')
    const bytes = Buffer.from(data, 'base64')
    const vertices = bytes.readUInt16LE(0),
      indices = bytes.readUInt16LE(2)
    assert.equal(indices % 3, 0)
    assert.equal(
      bytes.length,
      4 + indices * 2 + vertices * (4 + 6 * frames),
      id,
    )
    for (let i = 0; i < indices; i++)
      assert.ok(bytes.readUInt16LE(4 + 2 * i) < vertices, id)
  }
  for (let i = 0; i <= 10; i++) {
    asset('fighter' + i)
    await check('fighter' + i, 24)
  }
  await check('die', 4)
  asset('battle-die')
  for (const map of Object.keys(maps)) asset('arena-' + map)
})
