export const factions = [
  'Marquise de Cat',
  'Eyrie Dynasties',
  'Woodland Alliance',
  'Vagabond',
  'Riverfolk Company',
  'Lizard Cult',
  'Underground Duchy',
  'Corvid Conspiracy',
  'Lord of the Hundreds',
  'Keepers in Iron',
]
export const short = [
  'Cats',
  'Eyrie',
  'Alliance',
  'Vagabond',
  'Riverfolk',
  'Cult',
  'Duchy',
  'Corvids',
  'Hundreds',
  'Keepers',
]
export const art = [
  'cat',
  'bird',
  'mouse',
  'raccoon',
  'hero4',
  'hero5',
  'hero6',
  'hero7',
  'hero8',
  'hero9',
]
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
export const owner = {
  keep: 0,
  sawmill: 0,
  workshop: 0,
  recruiter: 0,
  roost: 1,
  base: 2,
  sympathy: 2,
  post: 4,
  garden: 5,
  market: 6,
  citadel: 6,
  tunnel: 6,
  plot: 7,
  mob: 8,
  stronghold: 8,
  station: 9,
}
export const leaders = ['Despot', 'Commander', 'Charismatic', 'Builder']
const viziers = [
  ['Move', 'Build'],
  ['Move', 'Battle'],
  ['Recruit', 'Battle'],
  ['Recruit', 'Move'],
]
export const orders = ['Recruit', 'Move', 'Battle', 'Build']
export const suit = (k) => k.split('-')[0]
export const type = (k) => k.split('-')[1]
export const title = (k) =>
  k.replaceAll('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())
export const cardName = (k) => title(type(k))
export const match = (k, s) => suit(k) === 'bird' || suit(k) === s
export const sum = (a) => a.reduce((x, y) => x + y, 0)
export const count = (g, t) =>
  sum(g.board.map((b) => b.p.filter((p) => p === t).length))
export const isBuilding = (t) =>
  [
    'sawmill',
    'recruiter',
    'workshop',
    'roost',
    'base',
    'garden',
    'market',
    'citadel',
    'stronghold',
    'station',
  ].includes(t)
export const canPlace = (b, f) =>
  (f === 0 || !b.p.includes('keep')) && (f === 7 || b.plot?.face !== 'snare')
export const river = [4, 9, 10, 6, 3]
export function adjacent(g, i) {
  const dest = new Set(links[i])
  if ((g.f === 4 || g.boat) && river.includes(i)) {
    const k = river.indexOf(i)
    for (const j of [river[k - 1], river[k + 1]]) if (j != null) dest.add(j)
  }
  if (g.f === 6 && g.board[i].p.includes('tunnel'))
    g.board.forEach((b, j) => {
      if (i !== j && b.p.includes('tunnel')) dest.add(j)
    })
  return [...dest]
}
export const free = (b, i) =>
  spaces[i] - Number(!!b.ruin) - b.p.filter(isBuilding).length
export const has = (b, f) =>
  b.w[f] > 0 || b.p.some((t) => owner[t] === f) || (!f && b.wood > 0)
export const available = (g, f) =>
  [25, 20, 10, 1, 15, 25, 20, 15, 20, 15][f] -
  sum(g.board.map((b) => b.w[f] || 0)) -
  (f === 2 ? g.officers : f === 5 ? g.acolytes : f === 6 ? g.burrow : 0) -
  (g.payments?.[f] || 0)
export const hand = (g) => g.players[g.f].hand
export const human = (g) => g.players[g.f].human
export const wood = (g) => sum(g.board.map((b) => b.wood))
export const commitments = (g) => [
  ...viziers[g.leader].map((kind) => ({ kind, card: 'bird-vizier' })),
  ...g.decree,
]
export function ruler(b) {
  if (b.p.includes('garden')) return 5
  const power = b.w.map((w, i) =>
    i === 3 ? 0 : w + b.p.filter((t) => isBuilding(t) && owner[t] === i).length,
  )
  const max = Math.max(...power)
  if (!max) return -1
  if (power[1] === max) return 1
  return power.indexOf(max) === power.lastIndexOf(max) ? power.indexOf(max) : -1
}
export function random(g) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0
  return g.seed / 4294967296
}
export function draw(g, hand, n = 1) {
  for (let i = 0; i < n; i++) {
    if (!g.deck.length) g.deck = g.discard.splice(0)
    if (!g.deck.length) break
    hand.push(...g.deck.splice(Math.floor(random(g) * g.deck.length), 1))
  }
}
export function drop(g, hand, k) {
  if (!hand.includes(k)) return
  discard(g, hand.splice(hand.indexOf(k), 1)[0])
}
export function discard(g, k) {
  g.discard.push(k)
  if (g.lostSouls && suit(k) !== 'bird') g.lostSouls[suit(k)]++
}
export function log(g, msg) {
  g.log.unshift({ turn: g.round, f: g.f, text: msg })
  g.log.length = Math.min(100, g.log.length)
}
export function score(g, f, v) {
  if (!v || g.winner !== null) return
  const player = g.players[f]
  player.vp = Math.max(0, player.vp + v)
  log(g, short[f] + ' ' + (v > 0 ? '+' : '') + v + ' VP')
  if (player.vp >= g.goal) g.winner = f
}
export function supporter(g, k) {
  if (count(g, 'base') || g.support.length < 5) {
    if (k) g.support.push(k)
    else draw(g, g.support)
  } else if (k) discard(g, k)
}
export function outrage(g, f, i) {
  if (f === 2) return
  const h = g.players[f].hand,
    k = h.find((c) => match(c, suits[i]))
  supporter(g, k ? h.splice(h.indexOf(k), 1)[0] : null)
  log(g, 'Outrage at ' + sites[i] + ' adds a supporter.')
}
export function removePiece(g, i, t, by) {
  const b = g.board[i],
    f = owner[t]
  if (!b.p.includes(t)) return
  b.p.splice(b.p.indexOf(t), 1)
  if (t === 'station') delete b.station
  if (t === 'post') g.funds = Math.ceil(g.funds / 2)
  if (t === 'plot') {
    if (b.plot.kind === 'raid')
      for (const j of links[i])
        if (available(g, 7) > 0 && canPlace(g.board[j], 7)) g.board[j].w[7]++
    delete b.plot
  }
  if (t === 'garden' || t === 'market' || t === 'citadel') {
    const cards = g.players[f].hand
    if (cards.length)
      drop(g, cards, cards[Math.floor(random(g) * cards.length)])
    if (f === 6 && g.ministers.length) {
      const minister = g.ministers.sort((a, b) => a.rank - b.rank).pop()
      g.lostCrowns[minister.rank]++
      log(g, 'Price of Failure · dismissed ' + minister.name)
    }
  }
  if (t === 'sympathy') outrage(g, by, i)
  if (t === 'base') {
    for (const c of [...g.support])
      if (match(c, suits[i])) drop(g, g.support, c)
    g.officers = Math.floor(g.officers / 2)
    while (!count(g, 'base') && g.support.length > 5)
      drop(g, g.support, g.support[0])
  }
}
export function damage(g, i, f, n, by, inBattle = false) {
  const b = g.board[i]
  if (f === 3) {
    g.damaged = Math.min(g.players[3].items.length, g.damaged + n)
    return
  }
  const lost = Math.min(n, b.w[f])
  b.w[f] -= lost
  if (f === 5 && inBattle && by === g.f) g.acolytes += lost
  if (f === 8 && g.lord === i && !b.w[8]) g.lord = null
  if (by === 3 && lost) {
    score(g, 3, lost - Number(g.relations[f] !== -1))
    g.relations[f] = -1
  }
  let vp = 0
  for (let j = lost; j < n; j++) {
    const t = b.p.find((t) => owner[t] === f)
    if (!f && b.wood) b.wood--
    else if (t) removePiece(g, i, t, by)
    else break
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
export const effect = (g, f, t) =>
  g.players[f].effects.some((c) => type(c) === t)
export function spend(g, f, t) {
  const a = g.players[f].effects,
    k = a.find((c) => type(c) === t)
  if (k) {
    drop(g, a, k)
    return 1
  }
  return 0
}
export function fight(g, i, d) {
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
  if (g.mercenaries && d !== 4 && b.w[4])
    a += Math.min(b.w[4], Math.max(0, dice[0] - strength(f)))
  if (a && spend(g, d, 'armorers')) a = 0
  if (r && spend(g, f, 'armorers')) r = 0
  if (!strength(d)) a++
  if (d === 7 && b.plot && !b.plot.face) r++
  if (f === 8 && g.lord === i && g.mood === 'Wrathful') a++
  if (d === 8 && g.lord === i && g.mood === 'Stubborn') a = Math.max(0, a - 1)
  if (b.relics?.length) {
    if (d === 9) a = Math.max(0, a - 1)
    if (f === 9) r = Math.max(0, r - 1)
  }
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
  damage(g, i, d, a, f, true)
  damage(g, i, f, r, d, true)
  g.battle = { dice, f, d, i, a, r }
}
export function military(g, add, kind, required = 'bird') {
  const { f, board } = g
  board.forEach((b, i) => {
    if (required !== 'bird' && suits[i] !== required) return
    const at = { i }
    if (
      kind === 'Recruit' &&
      canPlace(b, f) &&
      b.p.includes(f === 1 ? 'roost' : 'base') &&
      available(g, f) >= (f === 1 && g.leader === 2 ? 2 : 1)
    )
      add(kind, sites[i], at, 5 - b.w[f] * 0.1)
    if (
      kind === 'Build' &&
      ruler(b) === 1 &&
      free(b, i) > 0 &&
      !b.p.includes('roost') &&
      canPlace(b, f) &&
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
      if (f !== 7 && b.plot?.face === 'snare') return
      for (const j of adjacent(g, i)) {
        const dst = board[j]
        if (
          ![3, 7].includes(f) &&
          !(f === 8 && g.lord === i) &&
          ruler(b) !== f &&
          ruler(dst) !== f
        )
          continue
        const max = b.w[f]
        let weight = 1
        if (f === 4) weight += !dst.p.includes('post') ? 2 : 0
        if (f === 6) weight += !has(dst, 6) && max > 1 ? 5 : 0
        if (f === 7) weight += !dst.plot && max > 1 && !dst.w[7] ? 5 : 0
        if (f === 8) weight += !dst.w[8] && max > 1 ? 7 : 0
        if (f === 9)
          weight += max > 1 && (!dst.w[9] || dst.p.includes('station')) ? 5 : 0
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
