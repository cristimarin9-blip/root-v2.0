import { deck } from './deck.js'
import {
  factions,
  short,
  sites,
  links,
  suits,
  leaders,
  orders,
  title,
  cardName,
  suit,
  type,
  match,
  sum,
  free,
  available,
  has,
  count,
  hand,
  human,
  wood,
  commitments,
  ruler,
  random,
  draw,
  drop,
  discard,
  log,
  score,
  supporter,
  outrage,
  damage,
  effect,
  spend,
  fight,
  military,
  canPlace,
} from './woodland.js'
export * from './woodland.js'
import {
  setupExpansion,
  beginExpansion,
  endExpansion,
  expansionActions,
  playExpansion,
  services,
  serviceAction,
  craftPieces,
} from './expansions.js'
const tracks = ['sawmill', 'workshop', 'recruiter']
const prices = [0, 1, 2, 3, 3, 4]
const rewards = [
  [0, 1, 2, 3, 4, 5],
  [0, 2, 2, 3, 4, 5],
  [0, 1, 2, 3, 3, 4],
]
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
export function start({
  seats = [0, 1, 2, 3],
  humans = [seats[0]],
  goal = 30,
  seed = Date.now(),
  leader = 0,
} = {}) {
  if (
    seats.length < 2 ||
    seats.length > 6 ||
    new Set(seats).size !== seats.length ||
    seats.some((f) => !Number.isInteger(f) || !factions[f])
  )
    throw new Error('Choose two to six distinct factions.')
  const board = sites.map((_, i) => ({
    w: factions.map(() => 0),
    p: [],
    wood: 0,
    ruin: { 5: 'sword', 9: 'bag', 10: 'hammer', 11: 'boot' }[i] ?? null,
  }))
  if (seats.includes(0)) {
    board.forEach((b, i) => {
      if (i !== 2 || !seats.includes(1)) b.w[0] = 1
    })
    board[0].p.push('keep', 'sawmill')
    board[8].p.push('recruiter')
    board[4].p.push('workshop')
  }
  if (seats.includes(1)) {
    board[2].p.push('roost')
    board[2].w[1] = 6
  }
  if (seats.includes(3)) board[11].w[3] = 1
  const g = {
    board,
    goal,
    seed,
    log: [],
    winner: null,
    f: seats[0],
    seats,
    round: 1,
    deck: deck.map(([k]) => k),
    discard: [],
    players: factions.map((_, i) => ({
      hand: [],
      human: seats.includes(i) && humans.includes(i),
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
    relations: factions.map(() => 0),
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
  setupExpansion(g)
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
  g.boat = false
  g.mercenaries = false
  g.purchased = 0
  g.pass = human(g) && g.players.filter((p) => p.human).length > 1
  log(g, factions[f] + ' begin their turn.')
  if (f >= 4) return beginExpansion(g)
  if (f === 0) {
    for (const b of board)
      for (const t of b.p)
        if (t === 'sawmill' && canPlace(b, 0) && wood(g) < 8) b.wood++
  } else if (f === 1) {
    if (!hand(g).length) draw(g, hand(g))
    if (!count(g, 'roost')) {
      const i = board
        .map((b, i) => i)
        .filter((i) => free(board[i], i) > 0 && canPlace(board[i], 1))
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
  let n = f >= 4 ? endExpansion(g) : 1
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
  if (g.f === g.seats[0]) g.round++
  begin(g)
}
function network(g, i) {
  const region = new Set([i])
  for (const j of region)
    for (const k of links[j]) if (ruler(g.board[k]) === 0) region.add(k)
  return [...region].sort((a, b) => g.board[b].wood - g.board[a].wood)
}
function craftActions(g, add) {
  const f = g.f,
    p = g.players[f]
  const sources =
    f >= 4
      ? craftPieces(g)
      : g.board.flatMap((b, i) =>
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
      const vp =
        item && f !== 8 ? (f === 1 && g.leader !== 3 ? 1 : values[item]) : 0
      add(
        'Craft',
        cardName(card) + (vp ? ' · +' + vp + ' VP' : ''),
        { card, use, item, vp },
        10 + vp,
      )
    }
  }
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
  services(g, add)
  if (f >= 4) {
    expansionActions(g, add, end)
    return list
  }
  if (!f) {
    const lumber = wood(g)
    if (left > 0) {
      const recruits = Math.min(
        available(g, 0),
        sum(
          board.map((b) =>
            canPlace(b, 0) ? b.p.filter((t) => t === 'recruiter').length : 0,
          ),
        ),
      )
      if (!g.recruited && recruits > 0)
        add('Recruit', 'All recruiters · +' + recruits, {}, 7)
      military(g, add, 'Battle')
      board.forEach((b, i) => {
        if (b.p.includes('sawmill') && canPlace(b, 0) && lumber < 8)
          for (const card of new Set(h))
            if (match(card, suits[i]))
              add(
                'Overwork',
                sites[i] + ' · ' + cardName(card),
                { i, card },
                lumber < 2 ? 4 : 1,
              )
        if (ruler(b) !== 0 || free(b, i) <= 0 || !canPlace(b, 0)) return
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
      if (g.added || !list.some((a) => a.kind === 'Decree'))
        add('Next', 'Begin Daylight', {}, 30)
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
        if (!canPlace(b, 2)) return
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
            (n < 3 ? 1 : n < 6 ? 2 : 3) +
            Number(Math.max(...b.w.filter((_, p) => p !== 2)) >= 3)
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
            canPlace(b, 2) &&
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
    kind +
      ' · ' +
      (kind === 'Plot' ? sites[i] : a.label) +
      (kind === 'Build' && !f ? ' at ' + sites[i] : ''),
  )
  if (kind === 'Service' || kind === 'Expose') return serviceAction(g, a)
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
      if (f === 8) g.hoard.push(a.item)
      else p.items.push(a.item)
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
    if (f === 8 && g.lord === i) g.lord = j
    if (f === 9 && b.relics?.length)
      (board[j].relics ??= []).push(...b.relics.splice(0, amount))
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
      if (f === 8 && g.lord === i && !b.w[8]) g.lord = null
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
  if (f >= 4) return playExpansion(g, a, move)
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
    for (const { card } of g.decree) discard(g, card)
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
          if (t === 'recruiter' && canPlace(c, 0) && available(g, 0) > 0)
            c.w[0]++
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
