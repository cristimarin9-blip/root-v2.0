export const vagabond = (f) => f === 3 || f === 10
export const traveler = (g, f) => (f === 10 ? g.second : g)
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
  'Second Vagabond',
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
  'Vagabond II',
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
  'vRanger',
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
export const matches = (g, i, k) => g.board[i].city || match(k, g.suits[i])
export const ally = (g, f, id) =>
  g.hirelings?.some((h) => h.controller === f && h.id === id)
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
  !b.scorched &&
  (b.guard == null || b.guard === f) &&
  (f === 0 || !b.p.includes('keep')) &&
  (f === 7 || b.plot?.face !== 'snare')
export const river = [4, 9, 10, 6, 3]
export function adjacent(g, i) {
  const dest = new Set(g.links[i])
  const river = g.river
  if (
    (g.f === 4 ||
      g.boat ||
      effect(g, g.f, 'boat_builders') ||
      g.scenario === 'Riverway') &&
    river.includes(i)
  ) {
    const k = river.indexOf(i)
    for (const j of g.map === 'lake' ? river : [river[k - 1], river[k + 1]])
      if (j != null && j !== i) dest.add(j)
  }
  if (effect(g, g.f, 'tunnels') && g.board[i].p.some((t) => owner[t] === g.f))
    g.board.forEach((b, j) => {
      if (i !== j && b.p.some((t) => owner[t] === g.f)) dest.add(j)
    })
  if (g.f === 6 && g.board[i].p.includes('tunnel'))
    g.board.forEach((b, j) => {
      if (i !== j && b.p.includes('tunnel')) dest.add(j)
    })
  return [...dest]
}
export const free = (b, i) =>
  (b.slots ?? spaces[i]) +
  Number(!!b.tree) -
  Number(!!b.ruin) -
  b.p.filter(isBuilding).length
export const has = (b, f) =>
  b.w[f] > 0 || b.p.some((t) => owner[t] === f) || (!f && b.wood > 0)
export const available = (g, f) =>
  [25, 20, 10, 1, 15, 25, 20, 15, 20, 15, 1][f] -
  sum(g.board.map((b) => b.w[f] || 0)) -
  (f === 2 ? g.officers : f === 5 ? g.acolytes : f === 6 ? g.burrow : 0) -
  (g.payments?.[f] || 0) -
  (g.forests ? sum(g.forests.map((w) => w[f])) : 0)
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
    vagabond(i)
      ? 0
      : w + b.p.filter((t) => isBuilding(t) && owner[t] === i).length,
  )
  for (const [f, n] of Object.entries(b.allied || {}))
    if (!vagabond(+f)) power[f] += n
  if (b.soup != null)
    for (const f of b.soup)
      power[f] += 2 * b.p.filter((t) => !isBuilding(t) && owner[t] === f).length
  const max = Math.max(...power)
  if (b.neutral >= max) return -1
  if (max && b.nobles != null && power[b.nobles] === max) return b.nobles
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
export function log(g, msg, f = g.f, battle) {
  const entry = { turn: g.round, f, text: msg }
  if (battle) entry.battle = battle
  g.log.unshift(entry)
  g.log.length = Math.min(100, g.log.length)
}
export function score(g, f, v) {
  if (f < 0 || !v || g.winner !== null) return
  const player = g.players[f]
  if (player.dom || (vagabond(f) && traveler(g, f).partner != null)) return
  if (
    f === g.seats[0] &&
    (['ShippingEmpire', 'RuleRoost', 'WinterJourneyNorth'].includes(
      g.scenario,
    ) ||
      (g.scenario === 'TheTower' && ruler(g.board[g.landmarks.Tower]) !== f))
  )
    return
  player.vp = Math.max(0, player.vp + v)
  log(g, short[f] + ' ' + (v > 0 ? '+' : '') + v + ' VP', f)
  checkWin(g, f)
}
export function checkWin(g, f) {
  const { board, scenario: s, players } = g,
    p = players[f]
  if (
    g.winner != null ||
    p.dom ||
    (vagabond(f) && traveler(g, f).partner != null)
  )
    return
  let win = p.vp >= g.goal
  if (f === g.seats[0])
    switch (s) {
      case 'ShippingEmpire':
        win = g.river.every((i) => board[i].p.includes('post'))
        break
      case 'RuleRoost':
        win = count(g, 'roost') === 7
        break
      case 'WinterJourneyNorth':
        win = [0, 4, 9, 1].every((i) => ruler(board[i]) === f)
        break
      case 'Domination':
      case 'WinWin':
        return
      case 'CastleSiege':
        win &&= !count(g, 'keep')
        break
      case 'BaseSupport':
        win &&= count(g, 'base') === 3
        break
      case 'Pacifist':
        win &&= !g.tier || g.relations.some((n) => n >= 2)
        break
      case 'GrandPlan':
        win &&=
          board.every((b) => has(b, f)) &&
          (!g.tier ||
            new Set(board.filter((b) => b.plot).map((b) => b.plot.kind))
              .size === 4)
        break
      case 'DigIt':
        win &&=
          board.slice(0, 4).every((b) => b.p.includes('tunnel')) &&
          (!g.tier || board[g.landmarks.Tower].p.includes('tunnel'))
        break
      case 'GrandGarden': {
        const sizes = g.suits.map((s) =>
          sum(
            board.map((b, i) =>
              g.suits[i] === s ? b.p.filter((t) => t === 'garden').length : 0,
            ),
          ),
        )
        win &&= g.tier ? Math.min(...sizes) >= 3 : Math.max(...sizes) >= 5
        break
      }
      case 'LegendaryCrafting':
        win &&= p.crafts >= (g.tier ? 5 : 4)
        break
      case 'IronRitual': {
        const corners = board.slice(0, 4).filter((_, i) => !g.tier || i !== 2)
        const ritual = (kinds, remaining) =>
          !kinds.length ||
          remaining.some(
            (b) =>
              b.relics?.some((r) => (g.tier ? r.value : r.kind) === kinds[0]) &&
              ritual(
                kinds.slice(1),
                remaining.filter((c) => c !== b),
              ),
          )
        win &&= ritual(
          g.tier ? [1, 2, 3] : ['tablet', 'jewelry', 'figure'],
          corners,
        )
        break
      }
    }
  if (win) g.winner = f
}
export function supporter(g, k) {
  if (count(g, 'base') || g.support.length < 5) {
    if (k) g.support.push(k)
    else draw(g, g.support)
  } else if (k) discard(g, k)
}
export function outrage(g, f, i) {
  if (f === 2 || f < 0) return
  const h = g.players[f].hand,
    k = h.find((c) => matches(g, i, c))
  supporter(g, k ? h.splice(h.indexOf(k), 1)[0] : null)
  log(g, 'Outrage at ' + sites[i] + ' adds a supporter.')
}
export function removePiece(g, i, t, by) {
  const b = g.board[i],
    f = owner[t]
  if (!b.p.includes(t)) return
  if (
    b.tree &&
    isBuilding(t) &&
    free(b, i) <= 0 &&
    b.p.filter(isBuilding).at(-1) === t
  )
    score(g, by, 1)
  b.p.splice(b.p.indexOf(t), 1)
  if (
    (g.scenario === 'WarTax' || g.bots?.[1]?.traits.includes('War Tax')) &&
    by === 1
  )
    score(g, f, -1)
  if (g.scenario === 'RuleRoost' && t === 'roost') score(g, by, g.tier ? 3 : 2)
  if (t === 'station') delete b.station
  if (t === 'post') g.funds = Math.ceil(g.funds / 2)
  if (t === 'plot') {
    if (b.plot.kind === 'raid')
      for (const j of g.links[i])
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
    for (const c of [...g.support]) if (matches(g, i, c)) drop(g, g.support, c)
    g.officers = Math.floor(g.officers / 2)
    while (!count(g, 'base') && g.support.length > 5)
      drop(g, g.support, g.support[0])
  }
}
// Collect removals at the point of damage. Excess hits, protections and
// warriors that return before the end of the fight change the final totals.
export function damage(g, i, f, n, by, inBattle = false, side) {
  function removed(piece, amount = 1) {
    if (side && amount) side.lost[piece] = (side.lost[piece] || 0) + amount
  }
  function returned(amount) {
    if (side) side.returned = (side.returned || 0) + amount
  }
  const b = g.board[i]
  if (vagabond(f)) {
    const v = traveler(g, f)
    const before = v.damaged
    v.damaged = Math.min(g.players[f].items.length, v.damaged + n)
    if (side)
      side.damaged = (side.damaged || 0) + Math.max(0, v.damaged - before)
    return
  }
  if (b.shield === f && f !== by) return
  const lost = Math.min(n, b.w[f])
  b.w[f] -= lost
  // The last Hundreds warrior in the Warlord's clearing is the Warlord.
  const lordLost = f === 8 && g.lord === i && lost > 0 && !b.w[8]
  removed('warrior', lost - Number(lordLost))
  if (lordLost) removed('warlord')
  if (lost && g.alt && g.seats.some((x) => effect(g, x, 'coffin_makers')))
    g.fallen = (g.fallen || 0) + lost
  if (g.scenario === 'BurrowWarfare' && inBattle && f === 6) g.burrow += lost
  if (g.scenario === 'AngryOtters' && by === 4)
    g.funds = Math.min(15, g.funds + lost)
  if (g.scenario === 'Conquest') {
    if (by === 5 && g.f === 5 && inBattle)
      g.acolytes += Math.min(available(g, 5), lost)
  } else if (f === 5 && inBattle && by === g.f) g.acolytes += lost
  if (f === 8 && g.lord === i && !b.w[8]) g.lord = null
  if (vagabond(by) && lost) {
    score(g, by, lost - Number(traveler(g, by).relations[f] !== -1))
    traveler(g, by).relations[f] = -1
  }
  let vp = 0
  for (let j = lost; j < n; j++) {
    const t = b.p.find((t) => owner[t] === f)
    if (!f && b.wood) {
      b.wood--
      removed('wood')
    } else if (t) {
      if (
        inBattle &&
        (g.scenario === 'Fortified' ||
          g.bots?.[0]?.traits.includes('Fortified')) &&
        f === 0 &&
        isBuilding(t) &&
        ++j >= n
      )
        break
      removed(
        t === 'base'
          ? 'base_' + g.suits[i]
          : t === 'plot'
            ? b.plot.face || 'plot'
            : t,
      )
      removePiece(g, i, t, by)
      if (
        (g.scenario === 'Popularity' ||
          g.bots?.[2]?.traits.includes('Popularity')) &&
        t === 'sympathy'
      )
        continue
    } else break
    vp++
  }
  score(g, by, vp + Number(vp > 0 && by === 1 && !g.leader))
  if (lost && f !== 5 && ally(g, f, 'FelinePhysicians')) {
    const h = g.players[f].hand,
      k = h.find((c) => matches(g, i, c))
    const home = g.board.find((b) => has(b, f) && canPlace(b, f))
    if (k && home) {
      drop(g, h, k)
      home.w[f] += lost
      returned(lost)
      return
    }
  }
  if (
    f === 0 &&
    lost >= (g.scenario === 'Medic' ? 1 : 2) &&
    g.board[0].p.includes('keep')
  ) {
    const h = g.players[0].hand,
      k = h.find((c) => matches(g, i, c))
    if (g.bots?.[0]?.traits.includes('Hospitals') && inBattle && g.f !== 0) {
      g.board[0].w[0] += 2
      returned(Math.min(lost, 2))
      return
    }
    if (k || g.scenario === 'Medic') {
      if (g.scenario !== 'Medic') drop(g, h, k)
      g.board[0].w[0] += lost
      returned(lost)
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
    if (t === 'soup_kitchens')
      for (const b of g.board) b.soup = b.soup?.filter((x) => x !== f)
    drop(g, a, k)
    return 1
  }
  return 0
}
export function logBattle(g, i, sides, dice, hits, ambushed = false) {
  const names = sides.map((side) =>
    side.hire ? side.hire.replace(/([a-z])([A-Z])/g, '$1 $2') : short[side.f],
  )
  const summary =
    names.join(' vs ') +
    ' at ' +
    sites[i] +
    (dice ? ' · rolled ' + dice.join(' / ') : ambushed ? ' · Ambush' : '') +
    (hits ? ' · hits ' + hits.join(' / ') : '')
  log(g, summary, g.f, { i, sides, dice, hits, ambushed })
}

export function fight(g, i, d) {
  const f = g.f,
    b = g.board[i]
  const units = [b.w[f], b.w[d]]
  const attacker = { f, lost: {} },
    defender = { f: d, lost: {} }
  const sides = [attacker, defender]
  const target = d === 0 && b.wood ? 'wood' : b.p.find((t) => owner[t] === d)
  let ambushed = false
  if (
    f === 3 &&
    (g.scenario === 'Marksman' || g.bots?.[3]?.traits.includes('Marksman'))
  )
    damage(g, i, d, 1, f, false, defender)
  if (g.bots?.[f]) g.used.push('botAttack')
  const ambush = (p) =>
    g.players[p].hand.find((c) => type(c) === 'ambush' && matches(g, i, c))
  if (ambush(d) && !effect(g, f, 'scouting_party')) {
    drop(g, g.players[d].hand, ambush(d))
    if (ambush(f)) {
      drop(g, hand(g), ambush(f))
      log(g, 'Ambush foiled.')
    } else {
      ambushed = true
      damage(g, i, f, 2, d, false, attacker)
    }
  }
  if (!b.w[f] || g.winner !== null) {
    logBattle(g, i, sides, null, null, ambushed)
    if (ambushed)
      g.battle = {
        dice: null,
        f,
        d,
        i,
        a: 0,
        r: 2,
        units,
        target,
        ambushed,
        sides,
      }
    return
  }
  const strength = (p) =>
    vagabond(p)
      ? Math.max(
          0,
          g.players[p].items.filter((t) => t === 'sword').length -
            traveler(g, p).damaged,
        )
      : b.w[p]
  const roll = () => Math.floor(random(g) * 4)
  const scout =
    ally(g, d, 'RabbitScouts') &&
    g.players[d].hand.find((c) => matches(g, i, c))
  if (scout) drop(g, g.players[d].hand, scout)
  if (
    d === 2 &&
    g.bots?.[2]?.traits.includes('Informants') &&
    !b.w[2] &&
    b.p.includes('sympathy')
  )
    damage(g, i, f, 1, 2, false, attacker)
  const dice = [roll(), roll()].sort((a, b) =>
    scout ||
    (d === 2 && (!g.bots?.[2] || g.bots[2].traits.includes('Veterans')))
      ? a - b
      : b - a,
  )
  let a = Math.min(dice[0], strength(f)),
    r = Math.min(dice[1], strength(d))
  if (g.mercenaries && d !== 4 && b.w[4])
    a += Math.min(b.w[4], Math.max(0, dice[0] - strength(f)))
  if (a && spend(g, d, 'armorers')) a = 0
  if (r && spend(g, f, 'armorers')) r = 0
  if (!strength(d)) a++
  if (d === 7 && b.plot && !b.plot.face && g.scenario !== 'OffensiveAgents') r++
  if (f === 7 && b.plot && !b.plot.face && g.scenario === 'OffensiveAgents') a++
  if (g.scenario === 'NavalWarfare') {
    const coast = g.tier ? g.landmarks.Ferry === i : g.river.includes(i)
    if ((f === 4 && coast) || (d === 4 && !coast)) a++
    if ((d === 4 && coast) || (f === 4 && !coast)) r++
  }
  if (traveler(g, f).character === 'Ronin' && vagabond(f)) a++
  for (const v of g.seats)
    if (
      vagabond(v) &&
      traveler(g, v).character === 'Arbiter' &&
      !vagabond(f) &&
      !vagabond(d) &&
      b.w[v] &&
      traveler(g, v).damaged === 0
    ) {
      r += Math.max(0, Math.min(2, dice[1] - strength(d)))
      score(g, v, 1)
    }
  if (g.alt)
    for (const p of [f, d])
      for (const s of ['fox', 'rabbit', 'mouse'])
        if ((b.city || g.suits[i] === s) && effect(g, p, s + '_partisans')) {
          if (p === f) a++
          else r++
          const h = g.players[p].hand
          for (const k of [...h]) if (suit(k) !== s) drop(g, h, k)
          break
        }
  if (f === 8 && g.lord === i && g.mood === 'Wrathful') a++
  if (d === 8 && g.lord === i && g.mood === 'Stubborn') a = Math.max(0, a - 1)
  if (ally(g, f, 'RavenSentries') && b.p.some((t) => owner[t] === f)) a++
  if (ally(g, d, 'RavenSentries') && b.p.some((t) => owner[t] === d)) r++
  if (ally(g, d, 'BadgerBodyguards')) a = Math.max(0, a - 1)
  if (ally(g, f, 'BadgerBodyguards')) r = Math.max(0, r - 1)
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
  damage(g, i, d, a, f, true, defender)
  damage(g, i, f, r, d, true, attacker)
  logBattle(g, i, sides, dice, [a, r], ambushed)
  g.battle = { dice, f, d, i, a, r, units, target, ambushed, sides }
}
export function military(g, add, kind, required = 'bird') {
  const { f, board } = g
  board.forEach((b, i) => {
    if (required !== 'bird' && !b.city && g.suits[i] !== required) return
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
    if (
      kind === 'Battle' &&
      !(
        g.bots?.[f]?.traits.includes('Adventurer') &&
        g.used.includes('botAttack')
      ) &&
      !(g.scenario === 'Pacifist' && f === 3) &&
      !(g.scenario === 'MobJustice' && f === 8 && !b.p.includes('mob')) &&
      (!vagabond(f) || traveler(g, f).damaged === 0)
    ) {
      for (const d of g.seats)
        if (
          d !== f &&
          b.shield !== d &&
          !(g.team?.includes(d) && g.team.includes(f)) &&
          !(
            (vagabond(f) && d === traveler(g, f).partner) ||
            (vagabond(d) && f === traveler(g, d).partner)
          ) &&
          has(b, d) &&
          (!vagabond(d) || traveler(g, d).damaged < g.players[d].items.length)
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
      if (b.stop === f || (f !== 7 && b.plot?.face === 'snare')) return
      for (const j of adjacent(g, i)) {
        const dst = board[j]
        if (dst.scorched) continue
        if (
          ![3, 7, 10].includes(f) &&
          !effect(g, f, 'corvid_planners') &&
          !(
            ally(g, f, 'OtterDivers') &&
            (g.river.includes(i) || g.river.includes(j))
          ) &&
          !(f === 8 && g.lord === i) &&
          ruler(b) !== f &&
          ruler(dst) !== f
        )
          continue
        const restricted =
          g.scenario === 'Trailblazer' &&
          f === 6 &&
          g.links[i].includes(j) &&
          !g.opened?.includes([i, j].sort().join('-')) &&
          !(b.p.includes('tunnel') && dst.p.includes('tunnel'))
        if (restricted && g.tier) continue
        const max = restricted ? 1 : b.w[f]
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
        if (vagabond(f)) weight += dst.ruin ? 7 : 0
        if (f === 2) weight += !dst.p.includes('sympathy') ? 3 : 0
        add(kind, sites[i] + ' → ' + sites[j], { i, j, max }, weight)
      }
    }
  })
}
