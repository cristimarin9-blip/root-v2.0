import { deck } from './deck.js'
export const factions = [
  'Marquise de Cat',
  'Eyrie Dynasties',
  'Woodland Alliance',
  'Vagabond',
]
export const short = ['Cats', 'Eyrie', 'Alliance', 'Vagabond']
export const art = ['cat', 'bird', 'mouse', 'raccoon']
export const sites = [
  'Fox Hollow',
  'Pinecrest',
  'Briar Glen',
  'Lakeview',
  'Sunrise Hill',
  'Red Rock',
  'Willow Bend',
  'Oak Vale',
  'Mossbank',
  'Mill Creek',
  'Rivergate',
  'Fernwood',
]
export const coords = [
  [11, 14],
  [87, 23],
  [83, 86],
  [12, 81],
  [54, 11],
  [90, 52],
  [58, 76],
  [36, 87],
  [11, 40],
  [42, 28],
  [63, 49],
  [31, 55],
]
export const suits = [
  'fox',
  'mouse',
  'rabbit',
  'rabbit',
  'rabbit',
  'fox',
  'mouse',
  'fox',
  'mouse',
  'rabbit',
  'mouse',
  'fox',
]
export const links = [
  [4, 9, 8],
  [4, 5, 9],
  [5, 6, 10],
  [7, 8, 11],
  [0, 1],
  [1, 2, 10],
  [2, 7, 11],
  [3, 6],
  [0, 3],
  [0, 1, 11],
  [2, 5, 11],
  [3, 6, 9, 10],
]
const spaces = [1, 2, 1, 1, 2, 2, 2, 2, 2, 2, 3, 2]
const tracks = ['sawmill', 'workshop', 'recruiter']
const prices = [0, 1, 2, 3, 3, 4]
const rewards = [
  [0, 1, 2, 3, 4, 5],
  [0, 2, 2, 3, 4, 5],
  [0, 1, 2, 3, 3, 4],
]
const owner = {
  keep: 0,
  sawmill: 0,
  workshop: 0,
  recruiter: 0,
  roost: 1,
  base: 2,
  sympathy: 2,
}
export const leaders = ['Despot', 'Commander', 'Charismatic', 'Builder']
const viziers = [
  ['Move', 'Build'],
  ['Move', 'Battle'],
  ['Recruit', 'Battle'],
  ['Recruit', 'Move'],
]
export const orders = ['Recruit', 'Move', 'Battle', 'Build']
const items = {
  birdy_bindle: 'bag',
  gently_used_knapsack: 'bag',
  mouse_in_a_sack: 'bag',
  woodland_runners: 'boot',
  a_visit_to_friends: 'boot',
  travel_gear: 'boot',
  arms_trader: 'sword',
  foxfolk_steel: 'sword',
  sword: 'sword',
  crossbow: 'crossbow',
  root_tea: 'tea',
  anvil: 'hammer',
  investments: 'coin',
  protection_racket: 'coin',
  bake_sale: 'coin',
  smugglers_trail: 'coin',
}
const values = {
  bag: 1,
  boot: 1,
  sword: 2,
  crossbow: 1,
  tea: 2,
  hammer: 2,
  coin: 3,
}
export const suit = (k) => k.split('-')[0]
const type = (k) => k.split('-')[1]
export const title = (k) =>
  k.replaceAll('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())
export const cardName = (k) => title(type(k))
const match = (k, s) => suit(k) === 'bird' || suit(k) === s
const sum = (a) => a.reduce((x, y) => x + y, 0)
export const count = (g, t) =>
  sum(g.board.map((b) => b.p.filter((p) => p === t).length))
const free = (b, i) =>
  spaces[i] -
  Number(!!b.ruin) -
  b.p.filter((t) => !['keep', 'sympathy'].includes(t)).length
const has = (b, f) =>
  b.w[f] > 0 || b.p.some((t) => owner[t] === f) || (!f && b.wood > 0)
const available = (g, f) =>
  [25, 20, 10][f] - sum(g.board.map((b) => b.w[f])) - (f === 2 ? g.officers : 0)
export const hand = (g) => g.players[g.f].hand
export const human = (g) => g.players[g.f].human
export const wood = (g) => sum(g.board.map((b) => b.wood))
export const commitments = (g) => [
  ...viziers[g.leader].map((kind) => ({ kind, card: 'bird-vizier' })),
  ...g.decree,
]
export function ruler(b) {
  const power = b.w
    .slice(0, 3)
    .map(
      (w, i) =>
        w +
        b.p.filter((t) => !['keep', 'sympathy'].includes(t) && owner[t] === i)
          .length,
    )
  const max = Math.max(...power)
  return max === 0
    ? -1
    : power[1] === max
      ? 1
      : power[0] === power[2]
        ? -1
        : power.indexOf(max)
}
function random(g) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0
  return g.seed / 4294967296
}
function draw(g, hand, n = 1) {
  for (let i = 0; i < n; i++) {
    if (!g.deck.length) g.deck = g.discard.splice(0)
    if (!g.deck.length) break
    hand.push(...g.deck.splice(Math.floor(random(g) * g.deck.length), 1))
  }
}
function drop(g, hand, k) {
  if (hand.includes(k)) g.discard.push(...hand.splice(hand.indexOf(k), 1))
}
function log(g, msg) {
  g.log.unshift({ turn: g.round, f: g.f, text: msg })
  g.log.length = Math.min(100, g.log.length)
}
function score(g, f, v) {
  if (!v || g.winner !== null) return
  const player = g.players[f]
  player.vp = Math.max(0, player.vp + v)
  log(g, short[f] + ' ' + (v > 0 ? '+' : '') + v + ' VP')
  if (player.vp >= g.goal) g.winner = f
}
export function start({
  humans = [0],
  seats = [0, 1, 2, 3],
  goal = 30,
  seed = Date.now(),
  leader = 0,
} = {}) {
  const board = sites.map((_, i) => ({
    w: [
      i === 2 ? 0 : 1,
      i === 2 ? 6 : 0,
      0,
      i === 11 && seats.includes(3) ? 1 : 0,
    ],
    p: [],
    wood: 0,
    ruin: { 5: 'sword', 9: 'bag', 10: 'hammer', 11: 'boot' }[i] ?? null,
  }))
  board[0].p.push('keep', 'sawmill')
  board[8].p.push('recruiter')
  board[4].p.push('workshop')
  board[2].p.push('roost')
  const g = {
    board,
    goal,
    seed,
    log: [],
    winner: null,
    f: 0,
    seats,
    round: 1,
    deck: deck.map(([k]) => k),
    discard: [],
    players: factions.map((_, i) => ({
      hand: [],
      human: humans.includes(i),
      vp: 0,
      effects: [],
      items: [],
    })),
    leader,
    decree: [],
    retired: [],
    support: [],
    officers: 0,
    quests: [0, 0, 0],
    relations: [0, 0, 0],
    damaged: 0,
    stock: {
      sword: 2,
      bag: 2,
      boot: 2,
      crossbow: 1,
      coin: 2,
      hammer: 1,
      tea: 2,
    },
  }
  for (const f of seats) draw(g, g.players[f].hand, 3)
  if (seats.includes(2)) draw(g, g.support, 3)
  g.players[3].items = ['torch', 'boot', 'sword', 'tea']
  begin(g)
  return g
}
function begin(g) {
  const { f, board } = g
  Object.assign(g, {
    stage: f === 1 || f === 2 ? 'Birdsong' : 'Daylight',
    used: [],
    crafted: [],
    march: false,
    spread: false,
    recruited: false,
    added: 0,
    queue: [],
    left: 3,
    reveal: null,
  })
  g.pass = human(g) && g.players.filter((p) => p.human).length > 1
  log(g, factions[f] + ' begin their turn.')
  if (f === 0) {
    for (const b of board)
      for (const t of b.p) if (t === 'sawmill' && wood(g) < 8) b.wood++
  } else if (f === 1) {
    if (!hand(g).length) draw(g, hand(g))
    if (!count(g, 'roost')) {
      const i = board
        .map((b, i) => i)
        .filter((i) => free(board[i], i) > 0 && !board[i].p.includes('keep'))
        .sort((i, j) => sum(board[i].w) - sum(board[j].w))[0]
      if (i != null) {
        board[i].p.push('roost')
        board[i].w[1] += Math.min(3, available(g, 1))
      }
    }
  } else if (f === 2) g.left = 0
  else {
    g.left = Math.max(
      1,
      4 + g.players[3].items.filter((t) => t === 'tea').length - g.damaged,
    )
    g.slip = true
  }
}
function finish(g) {
  const { f, players } = g
  let n = 1
  if (f === 0)
    n += Number(count(g, 'recruiter') >= 3) + Number(count(g, 'recruiter') >= 5)
  if (f === 1) {
    const r = count(g, 'roost')
    score(g, 1, [0, 0, 1, 2, 3, 4, 4, 5][r])
    n += Number(r >= 3) + Number(r >= 6)
  }
  if (f === 2) n += count(g, 'base')
  if (f === 3) n += players[3].items.filter((t) => t === 'coin').length
  if (g.winner !== null) return
  draw(g, hand(g), n)
  while (hand(g).length > 5)
    drop(g, hand(g), hand(g).find((k) => suit(k) !== 'bird') || hand(g)[0])
  g.f = g.seats[(g.seats.indexOf(f) + 1) % g.seats.length]
  if (!g.f) g.round++
  begin(g)
}
function network(g, i) {
  const region = new Set([i])
  for (const j of region)
    for (const k of links[j]) if (ruler(g.board[k]) === 0) region.add(k)
  return [...region].sort((a, b) => g.board[b].wood - g.board[a].wood)
}
function supporter(g, k) {
  if (count(g, 'base') || g.support.length < 5) {
    if (k) g.support.push(k)
    else draw(g, g.support)
  } else if (k) g.discard.push(k)
}
function outrage(g, f, i) {
  if (f === 2) return
  const h = g.players[f].hand,
    k = h.find((c) => match(c, suits[i]))
  supporter(g, k ? h.splice(h.indexOf(k), 1)[0] : null)
  log(g, 'Outrage at ' + sites[i] + ' adds a supporter.')
}
function damage(g, i, f, n, by) {
  const b = g.board[i]
  if (f === 3) {
    g.damaged = Math.min(g.players[3].items.length, g.damaged + n)
    return
  }
  const lost = Math.min(n, b.w[f])
  b.w[f] -= lost
  if (by === 3 && lost) {
    score(g, 3, lost - Number(g.relations[f] !== -1))
    g.relations[f] = -1
  }
  let vp = 0
  for (let j = lost; j < n; j++) {
    const t = b.p.find((t) => owner[t] === f)
    if (!f && b.wood) b.wood--
    else if (t) {
      b.p.splice(b.p.indexOf(t), 1)
      if (t === 'sympathy') outrage(g, by, i)
      if (t === 'base') {
        for (const c of [...g.support])
          if (match(c, suits[i])) drop(g, g.support, c)
        g.officers = Math.floor(g.officers / 2)
        while (!count(g, 'base') && g.support.length > 5)
          drop(g, g.support, g.support[0])
      }
    } else break
    vp++
  }
  score(g, by, vp + Number(vp > 0 && by === 1 && !g.leader))
  if (f === 0 && lost >= 2 && g.board[0].p.includes('keep')) {
    const h = g.players[0].hand,
      k = h.find((c) => match(c, suits[i]))
    if (k) {
      drop(g, h, k)
      g.board[0].w[0] += lost
      log(g, 'Field Hospitals return ' + lost + ' warriors to the Keep.')
    }
  }
}
const effect = (g, f, t) => g.players[f].effects.some((c) => type(c) === t)
function spend(g, f, t) {
  const a = g.players[f].effects,
    k = a.find((c) => type(c) === t)
  if (k) {
    drop(g, a, k)
    return 1
  }
  return 0
}
function fight(g, i, d) {
  const f = g.f,
    b = g.board[i]
  const ambush = (p) =>
    g.players[p].hand.find((c) => type(c) === 'ambush' && match(c, suits[i]))
  if (ambush(d) && !effect(g, f, 'scouting_party')) {
    drop(g, g.players[d].hand, ambush(d))
    if (ambush(f)) {
      drop(g, hand(g), ambush(f))
      log(g, 'Ambush foiled.')
    } else {
      damage(g, i, f, 2, d)
      log(g, 'Ambush deals two hits.')
    }
  }
  if (!b.w[f] || g.winner !== null) return
  const strength = (p) =>
    p === 3
      ? Math.max(
          0,
          g.players[3].items.filter((t) => t === 'sword').length - g.damaged,
        )
      : b.w[p]
  const roll = () => Math.floor(random(g) * 4)
  const dice = [roll(), roll()].sort((a, b) => (d === 2 ? a - b : b - a))
  let a = Math.min(dice[0], strength(f)),
    r = Math.min(dice[1], strength(d))
  if (a && spend(g, d, 'armorers')) a = 0
  if (r && spend(g, f, 'armorers')) r = 0
  if (!strength(d)) a++
  if (f === 1 && g.leader === 1) a++
  if (effect(g, f, 'brutal_tactics')) {
    a++
    score(g, d, 1)
  }
  r += spend(g, d, 'sappers')
  log(
    g,
    short[f] +
      ' vs ' +
      short[d] +
      ' at ' +
      sites[i] +
      ' · rolled ' +
      dice.join(' / ') +
      ' · hits ' +
      a +
      ' / ' +
      r,
  )
  damage(g, i, d, a, f)
  damage(g, i, f, r, d)
  g.battle = { dice, f, d, i, a, r }
}
function craftActions(g, add) {
  const f = g.f,
    p = g.players[f]
  const sources = g.board.flatMap((b, i) =>
    f === 3
      ? b.w[3]
        ? p.items.filter((t) => t === 'hammer').map(() => suits[i])
        : []
      : b.p
          .filter((t) => t === ['workshop', 'roost', 'sympathy'][f])
          .map(() => suits[i]),
  )
  for (const s of g.crafted)
    if (sources.includes(s)) sources.splice(sources.indexOf(s), 1)
  for (const card of new Set(p.hand)) {
    const k = type(card),
      item = items[k],
      cost = deck.find(([c]) => c === card)[1]
    if (!cost.length || (item && !g.stock[item]) || effect(g, f, k)) continue
    const pool = [...sources],
      use = []
    for (const s of cost) {
      const idx = s === 'bird' ? 0 : pool.indexOf(s)
      if (idx < 0 || !pool.length) break
      use.push(...pool.splice(idx, 1))
    }
    if (use.length === cost.length) {
      const vp = item ? (f === 1 && g.leader !== 3 ? 1 : values[item]) : 0
      add(
        'Craft',
        cardName(card) + (vp ? ' · +' + vp + ' VP' : ''),
        { card, use, item, vp },
        10 + vp,
      )
    }
  }
}
function military(g, add, kind, required = 'bird') {
  const { f, board } = g
  board.forEach((b, i) => {
    if (required !== 'bird' && suits[i] !== required) return
    const at = { i }
    if (
      kind === 'Recruit' &&
      b.p.includes(f === 1 ? 'roost' : 'base') &&
      available(g, f) >= (f === 1 && g.leader === 2 ? 2 : 1)
    )
      add(kind, sites[i], at, 5 - b.w[f] * 0.1)
    if (
      kind === 'Build' &&
      ruler(b) === 1 &&
      free(b, i) > 0 &&
      !b.p.includes('roost') &&
      !b.p.includes('keep') &&
      count(g, 'roost') < 7
    )
      add(kind, 'Roost · ' + sites[i], at, 11)
    if (!b.w[f]) return
    if (kind === 'Battle' && (f !== 3 || g.damaged === 0)) {
      for (const d of g.seats)
        if (
          d !== f &&
          has(b, d) &&
          (d !== 3 || g.damaged < g.players[3].items.length)
        )
          add(
            kind,
            sites[i] + ' · ' + short[d],
            { i, d },
            (b.w[f] >= b.w[d] ? 6 : 2) +
              (b.p.some((t) => owner[t] === d) ? 2 : 0) +
              g.players[d].vp * 0.07,
          )
    }
    if (kind === 'Move' || kind === 'Slip') {
      for (const j of links[i]) {
        const dst = board[j]
        if (f !== 3 && ruler(b) !== f && ruler(dst) !== f) continue
        const max = b.w[f]
        let weight = 1
        if (f === 1)
          weight +=
            (!dst.p.includes('roost') && free(dst, j) > 0 && max > 1 ? 6 : 0) +
            (max > 2 ? 2 : 0)
        if (!f) weight += dst.w[1] && max > 1 ? 4 : 0
        if (f === 3) weight += dst.ruin ? 7 : 0
        if (f === 2) weight += !dst.p.includes('sympathy') ? 3 : 0
        add(kind, sites[i] + ' → ' + sites[j], { i, j, max }, weight)
      }
    }
  })
}
function powers(g, add) {
  const { f, board } = g
  for (const c of g.players[f].effects) {
    const k = type(c)
    if (g.used.includes(k)) continue
    const option = (name, more = {}) => add('Power', name, { k, ...more }, 7)
    if (k === 'royal_claim') option('Royal Claim')
    if (k === 'tax_collector' && f !== 3)
      board.forEach((b, i) => {
        if (b.w[f]) option('Tax · ' + sites[i], { i })
      })
    for (const d of g.seats)
      if (d !== f) {
        if (
          k === 'better_burrow_bank' ||
          (g.players[d].hand.length &&
            ['codebreakers', 'stand_and_deliver'].includes(k))
        )
          option(cardName(c) + ' · ' + short[d], { d })
      }
    const kind = { command_warren: 'Battle', cobbler: 'Move' }[k]
    if (kind) military(g, (_, label, data) => option(label, data), kind)
  }
}
export function actions(g) {
  if (g.winner !== null) return []
  const list = [],
    add = (kind, label, data = {}, weight = 0) =>
      list.push({ kind, label, ...data, weight })
  const { f, board, left, stage } = g,
    h = hand(g)
  const end = () => add('End', 'End turn', {}, 0.5)
  if (stage === 'Daylight') {
    craftActions(g, add)
    powers(g, add)
  }
  if (!f) {
    const lumber = wood(g)
    if (left > 0) {
      if (!g.recruited && count(g, 'recruiter') && available(g, 0))
        add(
          'Recruit',
          'All recruiters · +' +
            Math.min(count(g, 'recruiter'), available(g, 0)),
          {},
          7,
        )
      military(g, add, 'Battle')
      board.forEach((b, i) => {
        if (b.p.includes('sawmill') && lumber < 8)
          for (const card of new Set(h))
            if (match(card, suits[i]))
              add(
                'Overwork',
                sites[i] + ' · ' + cardName(card),
                { i, card },
                lumber < 2 ? 4 : 1,
              )
        if (ruler(b) !== 0 || free(b, i) <= 0) return
        const supply = network(g, i),
          total = sum(supply.map((j) => board[j].wood))
        tracks.forEach((t, m) => {
          const n = count(g, t),
            cost = prices[n],
            vp = rewards[m][n]
          if (cost <= total)
            add(
              'Build',
              title(t) + ' · ' + cost + ' wood · +' + vp + ' VP',
              { i, t, cost, vp, supply },
              12 + vp + (n < 2 && m === 0 ? 3 : 0) - n * 0.4,
            )
        })
      })
    }
    if (left > 0 || g.march) military(g, add, 'Move')
    for (const card of new Set(h))
      if (suit(card) === 'bird')
        add(
          'Extra',
          cardName(card) + ' · +1 action',
          { card },
          left === 0 ? 2 : 0,
        )
    end()
  } else if (f === 1) {
    if (stage === 'Birdsong') {
      for (const card of new Set(h)) {
        if (g.added >= 2 || (g.added && g.birdAdded && suit(card) === 'bird'))
          continue
        for (const order of orders) {
          let possible = false
          military(g, () => (possible = true), order, suit(card))
          const n = commitments(g).filter((c) => c.kind === order).length
          const w =
            order === 'Recruit'
              ? 9
              : order === 'Move'
                ? 6
                : order === 'Battle'
                  ? 5
                  : 4
          add(
            'Decree',
            order + ' · ' + cardName(card),
            { card, order },
            possible ? w - n * 2 + (suit(card) === 'bird' ? 1 : 0) : 0,
          )
        }
      }
      if (g.added || !list.length) add('Next', 'Begin Daylight', {}, 30)
    } else if (stage === 'Turmoil') {
      leaders.forEach((l, i) => {
        if (!g.retired.includes(i)) add('Leader', l, { leader: i }, 4 - i)
      })
    } else if (g.queue.length) {
      const kind = g.queue[0].kind
      const seen = new Set()
      for (const [index, c] of g.queue.entries()) {
        if (c.kind !== kind || seen.has(suit(c.card))) continue
        seen.add(suit(c.card))
        military(
          g,
          (k, l, a, w) =>
            add(
              k,
              l,
              { ...a, index, required: suit(c.card) },
              w + (suit(c.card) === 'bird' ? 0 : 2),
            ),
          kind,
          suit(c.card),
        )
      }
      if (!list.some((a) => a.kind === kind))
        add('Turmoil', 'Enter turmoil', {}, -1)
    } else end()
  } else if (f === 2) {
    if (stage === 'Birdsong') {
      const n = count(g, 'sympathy')
      board.forEach((b, i) => {
        if (b.p.includes('keep')) return
        const pay = g.support
          .filter((k) => match(k, suits[i]))
          .sort(
            (a, b) => Number(suit(a) === 'bird') - Number(suit(b) === 'bird'),
          )
        if (b.p.includes('sympathy')) {
          if (
            !g.spread &&
            pay.length >= 2 &&
            !board.some((c, j) => suits[i] === suits[j] && c.p.includes('base'))
          )
            add(
              'Revolt',
              sites[i] + ' · 2 supporters',
              { i, pay: pay.slice(0, 2) },
              13,
            )
        } else if (
          n < 10 &&
          (!n || links[i].some((j) => board[j].p.includes('sympathy')))
        ) {
          const cost =
            (n < 3 ? 1 : n < 6 ? 2 : 3) + Number(Math.max(b.w[0], b.w[1]) >= 3)
          if (pay.length >= cost)
            add(
              'Spread',
              sites[i] + ' · ' + cost + ' supporter' + (cost > 1 ? 's' : ''),
              { i, pay: pay.slice(0, cost) },
              8 - cost,
            )
        }
      })
      add('Next', 'Begin Daylight', {}, 0.1)
    } else if (stage === 'Daylight') {
      for (const card of new Set(h)) {
        if (count(g, 'base') || g.support.length < 5)
          add('Mobilize', cardName(card), { card }, 5)
        if (
          available(g, 2) > 0 &&
          board.some((b, i) => b.p.includes('base') && match(card, suits[i]))
        )
          add('Train', cardName(card), { card }, g.officers < 3 ? 7 : 1)
      }
      add('Next', 'Begin Evening', {}, 0.1)
    } else {
      if (left) {
        for (const k of ['Recruit', 'Battle', 'Move']) military(g, add, k)
        board.forEach((b, i) => {
          if (
            b.w[2] &&
            !b.p.includes('sympathy') &&
            !b.p.includes('keep') &&
            count(g, 'sympathy') < 10
          )
            add('Organize', sites[i], { i }, 10)
        })
      }
      end()
    }
  } else {
    const i = board.findIndex((b) => b.w[3]),
      b = board[i]
    if (g.slip) military(g, add, 'Slip')
    if (left > 0) {
      if (b.ruin) add('Explore', sites[i] + ' · ' + title(b.ruin), { i }, 14)
      military(g, add, 'Move')
      military(g, add, 'Battle')
      if (g.damaged) add('Repair', 'Repair one item', {}, 8)
      for (const card of new Set(h))
        if (match(card, suits[i])) {
          for (const d of g.seats)
            if (d !== 3 && has(b, d) && g.relations[d] >= 0)
              add('Aid', short[d] + ' · ' + cardName(card), { i, d, card }, 7)
          if (left >= 2)
            add('Quest', sites[i] + ' · ' + cardName(card), { i, card }, 10)
        }
    }
    add('Rest', 'Rest in the forest', {}, g.damaged >= 2 ? 10 : 0)
    end()
  }
  return list
}
function sympathy(g, b) {
  const n = count(g, 'sympathy')
  b.p.push('sympathy')
  score(g, 2, [0, 1, 1, 1, 2, 2, 3, 3, 4, 4][n])
}
export function play(g, a, n = 1) {
  const { f, board, players } = g,
    { kind, i, j, card, t, d, k } = a
  const h = hand(g),
    b = board[i],
    p = players[f]
  g.battle = null
  log(
    g,
    kind + ' · ' + a.label + (kind === 'Build' && !f ? ' at ' + sites[i] : ''),
  )
  if (kind === 'End') return finish(g)
  if (kind === 'Rest') {
    g.damaged = 0
    return finish(g)
  }
  if (kind === 'Craft') {
    g.crafted.push(...a.use)
    if (a.item) {
      drop(g, h, card)
      g.stock[a.item]--
      p.items.push(a.item)
      score(g, f, a.vp)
    } else if (type(card).startsWith('favor')) {
      drop(g, h, card)
      board.forEach((c, m) => {
        if (suits[m] === suit(card))
          for (const other of g.seats)
            if (other !== f && has(c, other))
              damage(g, m, other, other === 3 ? 3 : 80, f)
      })
    } else p.effects.push(...h.splice(h.indexOf(card), 1))
    return
  }
  const move = () => {
    const amount = Math.max(1, Math.min(a.max, n))
    b.w[f] -= amount
    board[j].w[f] += amount
    if (f !== 3 && board[j].p.includes('sympathy')) outrage(g, f, j)
  }
  if (kind === 'Power') {
    g.used.push(k)
    if (k === 'royal_claim') {
      score(g, f, board.filter((b) => ruler(b) === f).length)
      spend(g, f, k)
    }
    if (k === 'tax_collector') {
      b.w[f]--
      draw(g, h)
    }
    if (k === 'better_burrow_bank') {
      draw(g, h)
      draw(g, players[d].hand)
    }
    if (k === 'stand_and_deliver') {
      h.push(
        ...players[d].hand.splice(
          Math.floor(random(g) * players[d].hand.length),
          1,
        ),
      )
      score(g, d, 1)
    }
    if (k === 'codebreakers') g.reveal = d
    if (a.kind === 'Power' && j != null) move()
    else if (k === 'command_warren') fight(g, i, d)
    return
  }
  if (kind === 'Next') {
    if (g.stage === 'Birdsong') {
      g.stage = 'Daylight'
      if (f === 1)
        g.queue = orders.flatMap((k) =>
          commitments(g).filter((c) => c.kind === k),
        )
    } else {
      g.stage = 'Evening'
      g.left = g.officers
    }
    return
  }
  if (kind === 'Decree') {
    g.decree.push({ kind: a.order, card })
    g.added++
    g.birdAdded = suit(card) === 'bird'
    h.splice(h.indexOf(card), 1)
    return
  }
  if (kind === 'Turmoil') {
    score(g, 1, -commitments(g).filter((c) => suit(c.card) === 'bird').length)
    g.discard.push(...g.decree.map((c) => c.card))
    g.decree = []
    g.queue = []
    g.stage = 'Turmoil'
    g.retired.push(g.leader)
    if (g.retired.length === 4) g.retired = []
    return
  }
  if (kind === 'Leader') {
    g.leader = a.leader
    return finish(g)
  }
  if (kind === 'Extra') {
    drop(g, h, card)
    g.left++
    return
  }
  if (kind === 'Slip') {
    move()
    g.slip = false
    return
  }
  if (kind === 'Move') move()
  if (kind === 'Battle') fight(g, i, d)
  if (f === 0) {
    if (kind === 'Move' && g.march) {
      g.march = false
      return
    }
    g.march = kind === 'Move'
    if (kind === 'Recruit') {
      g.recruited = true
      for (const c of board)
        for (const t of c.p)
          if (t === 'recruiter' && available(g, 0) > 0) c.w[0]++
    }
    if (kind === 'Build') {
      let need = a.cost
      for (const m of a.supply) {
        const take = Math.min(board[m].wood, need)
        board[m].wood -= take
        need -= take
      }
      b.p.push(t)
      score(g, 0, a.vp)
    }
    if (kind === 'Overwork') {
      drop(g, h, card)
      b.wood++
    }
    g.left--
  } else if (f === 1) {
    if (kind === 'Build') b.p.push('roost')
    if (kind === 'Recruit') b.w[1] += g.leader === 2 ? 2 : 1
    g.queue.splice(a.index, 1)
  } else if (f === 2) {
    for (const c of a.pay || []) drop(g, g.support, c)
    if (kind === 'Spread') {
      sympathy(g, b)
      g.spread = true
    }
    if (kind === 'Revolt') {
      for (const d of g.seats)
        if (d !== 2 && has(b, d)) damage(g, i, d, d === 3 ? 3 : 80, 2)
      b.p.push('base')
      b.w[2] += Math.min(
        available(g, 2),
        board.filter(
          (c, m) => suits[i] === suits[m] && c.p.includes('sympathy'),
        ).length,
      )
      if (available(g, 2)) g.officers++
    }
    if (kind === 'Train') {
      drop(g, h, card)
      g.officers++
    }
    if (kind === 'Mobilize') supporter(g, h.splice(h.indexOf(card), 1)[0])
    if (kind === 'Organize') {
      b.w[2]--
      sympathy(g, b)
    }
    if (kind === 'Recruit') b.w[2]++
    if (g.stage === 'Evening') g.left--
  } else {
    g.slip = false
    if (kind === 'Explore') {
      p.items.push(b.ruin)
      b.ruin = null
      score(g, 3, 1)
    }
    if (kind === 'Repair') g.damaged--
    if (kind === 'Quest') {
      const s = ['fox', 'rabbit', 'mouse'].indexOf(suits[i])
      score(g, 3, ++g.quests[s])
      drop(g, h, card)
      g.left--
    }
    if (kind === 'Aid') {
      players[d].hand.push(...h.splice(h.indexOf(card), 1))
      if (players[d].items.length) p.items.push(players[d].items.pop())
      if (g.relations[d] >= 0) score(g, 3, Math.min(2, ++g.relations[d]))
    }
    g.left--
  }
}
export function choose(g) {
  const options = actions(g)
  const action = options
    .map((a) => ({ a, value: a.weight + random(g) * 0.55 }))
    .sort((a, b) => b.value - a.value)[0].a
  return [action, Math.max(1, (action.max || 1) - 1)]
}
