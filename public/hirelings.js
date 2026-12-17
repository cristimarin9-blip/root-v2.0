import {
  vagabond,
  sites,
  short,
  random,
  has,
  available,
  hand,
  drop,
  draw,
  suit,
  type,
  cardName,
  score,
  log,
  logBattle,
  damage,
  canPlace,
  matches,
  military,
  fight,
  ally,
  ruler,
} from './woodland.js'
import { sample, water, label } from './maps.js'

// The first ten pairs correspond to the faction with the same index.
export const pairs = [
  [
    'ForestPatrol',
    'FelinePhysicians',
    'March and battle or return wounded patrols.',
    'Spend a matching card to rescue defeated warriors.',
  ],
  [
    'LastDynasty',
    'BluebirdNobles',
    'Advance the flock together and attack.',
    'Win ties for rule and score per three ruled clearings.',
  ],
  [
    'SpringUprising',
    'RabbitScouts',
    'Roll a suit, then place a rebel or revolt.',
    'Discard a matching card to take the higher defense roll.',
  ],
  [
    'TheExile',
    'TheBrigand',
    'Move and attack with clubs. Donate items for cards and points.',
    'Loot a ruin or use an item to steal a card.',
  ],
  [
    'RiverfolkFlotilla',
    'OtterDivers',
    'Draw for everyone at the boat, sail and attack.',
    'Ignore rule when moving to or from the river.',
  ],
  [
    'WarmSunProphets',
    'LizardEnvoys',
    'Force warriors to move from a Prophet clearing.',
    'Take a common-suit card from the top five discards.',
  ],
  [
    'SunwardExpedition',
    'MoleArtisans',
    'Establish a foothold and attack or reinforce footholds.',
    'Recover item cards at the end of your turn.',
  ],
  [
    'CorvidSpies',
    'RavenSentries',
    'Send spies to fight or steal from enemies nearby.',
    'Deal an extra hit at your buildings and tokens.',
  ],
  [
    'FlameBearers',
    'RatSmugglers',
    'Burn enemies at every flame, then spread the fire.',
    'Discard item cards to move or battle.',
  ],
  [
    'VaultKeepers',
    'BadgerBodyguards',
    'Grow the vault network or recruit at every vault.',
    'Ignore the first hit in battle.',
  ],
  [
    'FuriousProtector',
    'StoicProtector',
    'Block placement and trample a warrior of every faction.',
    'The Protector shields your pieces in its clearing.',
  ],
  [
    'HighwayBandits',
    'BanditGang',
    'Ambush travelers and recruit on your own journeys.',
    'Place a gang or recruit at each one.',
  ],
  [
    'PopularBand',
    'StreetBand',
    'Lure warriors and stop enemies who arrive this turn.',
    'Place musicians to stop enemies after they move in.',
  ],
]
export const hireText = (id) => {
  const p = pairs.find((p) => p.includes(id))
  return p[p.indexOf(id) + 2]
}
const passive = [
  'FelinePhysicians',
  'BluebirdNobles',
  'RabbitScouts',
  'OtterDivers',
  'MoleArtisans',
  'RavenSentries',
  'BadgerBodyguards',
]
const fixed = [
  'StoicProtector',
  'FuriousProtector',
  'RiverfolkFlotilla',
  'HighwayBandits',
  'TheExile',
]
export const eligiblePairs = (seats) =>
  pairs.map((_, i) => i).filter((i) => i >= 10 || !seats.includes(i))
const edge = (i, j) => [i, j].sort((a, b) => a - b).join('-')
export function setupHires(g, c) {
  g.hirelings = []
  if (!c.hires?.length) return
  const pool = eligiblePairs(g.seats)
  const selected = [...new Set(c.hires.filter((x) => pool.includes(x)))].slice(
    0,
    3,
  )
  while (selected.length < 3)
    selected.push(
      sample(
        g,
        pool.filter((x) => !selected.includes(x)),
      ),
    )
  g.claimed = 0
  selected.forEach((x, k) => {
    const down =
      c.side?.toLowerCase() === 'demoted' ||
      (c.side?.toLowerCase() !== 'promoted' && k >= 5 - g.seats.length)
    const id = pairs[x][+down],
      units = g.board.map(() => 0)
    const h = {
      id,
      down,
      controller: null,
      turns: 0,
      units,
      paths: [],
      reserve: 0,
      clubs: 3,
    }
    const at = (i, n = 1) => (units[i] += n)
    switch (id) {
      case 'ForestPatrol':
        units.fill(1)
        break
      case 'LastDynasty':
        at(3, 5)
        break
      case 'SpringUprising':
        at(4)
        at(7)
        break
      case 'TheExile':
        at(11)
        break
      case 'RiverfolkFlotilla':
        at(g.river[0])
        break
      case 'WarmSunProphets':
        g.board.forEach((b, i) => {
          if (b.ruin) at(i)
        })
        break
      case 'SunwardExpedition':
        at(8, 3)
        break
      case 'CorvidSpies':
        at(1)
        at(g.suits.findIndex((s, i) => i !== 1 && s === g.suits[1]))
        break
      case 'FlameBearers':
        at(3)
        at(6)
        break
      case 'VaultKeepers':
        at(5, 2)
        break
      case 'FuriousProtector':
        at(10)
        break
      case 'HighwayBandits':
        for (const i of [1, 3]) h.paths.push(edge(i, g.links[i][0]))
        break
      case 'PopularBand':
        at(4)
        at(6)
    }
    g.hirelings.push(h)
  })
  syncHires(g)
}
export function syncHires(g) {
  if (!g.hirelings.length) return
  const nobles =
    g.hirelings.find((h) => h.id === 'BluebirdNobles')?.controller ?? null
  g.board.forEach((b, i) => {
    b.allied = {}
    b.neutral = 0
    b.guard = null
    b.shield = null
    b.nobles = nobles
    for (const h of g.hirelings) {
      const f = h.controller,
        n = h.units[i]
      if (!n) continue
      if (h.id === 'FuriousProtector') b.guard = f ?? -1
      if (h.id === 'StoicProtector') b.shield = f
      if (fixed.includes(h.id)) continue
      if (f == null) b.neutral = Math.max(b.neutral, n)
      else b.allied[f] = (b.allied[f] || 0) + n
    }
  })
}
export function assign(g, h, f, permanent = false) {
  h.controller = f
  const leading = g.seats.every((d) => g.players[f].vp >= g.players[d].vp)
  h.turns = permanent ? -1 : 1 + Math.floor(random(g) * (leading ? 2 : 4))
  if (
    !h.units.some(Boolean) &&
    [
      'StoicProtector',
      'BanditGang',
      'PopularBand',
      'StreetBand',
      'WarmSunProphets',
      'SpringUprising',
    ].includes(h.id)
  ) {
    const i = g.board.findIndex((b) => has(b, f))
    h.units[i < 0 ? 6 : i] = 1
  }
  log(
    g,
    short[f] +
      ' control ' +
      label(h.id) +
      (permanent ? '' : ' for ' + h.turns + ' turns.'),
  )
  syncHires(g)
}
export function endHires(g) {
  if (!g.hirelings.length) return
  const f = g.f
  if (ally(g, f, 'BluebirdNobles'))
    score(g, f, Math.floor(g.board.filter((b) => ruler(b) === f).length / 3))
  for (const h of g.hirelings) if (h.controller === f && h.turns > 0) h.turns--
  g.claims = Math.max(
    0,
    Math.min(3, Math.floor(g.players[f].vp / 4)) - g.claimed,
  )
}
export function handoff(g, add) {
  if (!g.hirelings.length) return false
  const due = g.hirelings.find((h) => h.controller === g.f && h.turns === 0)
  if (due) {
    if (add)
      for (const d of g.seats)
        if (d !== g.f)
          add(
            'Give',
            label(due.id) + ' to ' + short[d],
            { id: due.id, d },
            30 - g.players[d].vp,
          )
    return true
  }
  const free = g.hirelings.filter((h) => h.controller == null)
  if (g.claims && free.length) {
    if (add)
      for (const h of free)
        add('Hire', label(h.id) + ' · ' + hireText(h.id), { id: h.id }, 5)
    return true
  }
  return false
}
export function travel(g, i, j) {
  const { board, f } = g
  for (const h of g.hirelings) {
    if (h.id === 'HighwayBandits' && h.paths.includes(edge(i, j))) {
      if (h.controller !== f) damage(g, j, f, 1, h.controller ?? -1)
      else if (!vagabond(f) && available(g, f) > 0 && canPlace(board[j], f))
        board[j].w[f]++
    }
    if (
      ['PopularBand', 'StreetBand'].includes(h.id) &&
      h.controller !== f &&
      h.units[j]
    )
      board[j].stop = f
  }
}
const foes = (g, i) =>
  g.seats.filter(
    (d) => d !== g.f && has(g.board[i], d) && g.board[i].shield !== d,
  )
const steal = (g, d) => {
  const h = g.players[d].hand
  if (h.length) hand(g).push(sample(g, h))
}
export function hireActions(g, add, items) {
  const { f, board } = g
  for (const h of g.hirelings) {
    const { id, units: u } = h
    const offer = (text, data = {}, w = 3) =>
      add('Ally', label(id) + ' · ' + text, { id, ...data }, w)
    if (
      id === 'TheExile' &&
      !g.used.includes('gift') &&
      u.some((n, i) => n && [i, ...g.links[i]].some((j) => has(board[j], f)))
    )
      for (const item of new Set(g.players[f].items))
        if (!vagabond(f)) offer('Give ' + item + ' · +1 VP', { item }, 5)
    if (h.controller !== f && !fixed.includes(id)) {
      u.forEach((n, i) => {
        if (
          !n ||
          !board[i].w[f] ||
          g.used.includes('Repel') ||
          (id === 'BanditGang' &&
            h.controller != null &&
            has(board[i], h.controller))
        )
          return
        const cards =
          id === 'SpringUprising'
            ? new Set(hand(g).filter((c) => matches(g, i, c)))
            : [null]
        for (const card of cards)
          add('Repel', label(id) + ' · ' + sites[i], { i, id, card }, 0.3)
      })
    }
    if (h.controller !== f || g.used.includes(id) || passive.includes(id))
      continue
    if (id === 'LizardEnvoys') {
      const top = g.discard.slice(-5),
        counts = top.map((c) => top.filter((k) => suit(k) === suit(c)).length)
      for (const [k, c] of top.entries())
        if (counts[k] === Math.max(...counts) && type(c) !== 'ambush')
          offer(cardName(c), { take: c })
    }
    if (id === 'RatSmugglers')
      for (const card of new Set(hand(g)))
        if (items[type(card)])
          for (const k of ['Move', 'Battle'])
            military(
              g,
              (_, l, a) =>
                offer(
                  k + ' · ' + l + ' · ' + cardName(card),
                  { ...a, card },
                  1,
                ),
              k,
            )
    if (
      ['VaultKeepers', 'SunwardExpedition', 'BanditGang'].includes(id) &&
      u.some(Boolean)
    )
      offer('Reinforce every post', { reinforce: true })
    board.forEach((b, i) => {
      const mine = has(b, f),
        target = foes(g, i).length,
        near = g.links[i].some((j) => u[j])
      const place = (w = 3) => offer(sites[i], { i }, w)
      if (id === 'TheBrigand' && mine) {
        if (b.ruin) offer('Loot ' + sites[i], { i, loot: true }, 6)
        if (g.players[f].items.length)
          for (const d of foes(g, i))
            if (g.players[d].hand.length)
              offer('Steal from ' + short[d], { i, d })
      }
      if (id === 'HighwayBandits' && mine)
        for (const to of g.links[i])
          if (!h.paths.includes(edge(i, to)))
            offer(sites[i] + ' ↔ ' + sites[to], { i, to })
      if (id === 'SpringUprising' && g.uprising === g.suits[i])
        place(u[i] && target ? 8 : 3)
      if (id === 'CorvidSpies' && target) {
        if (u[i]) offer('Steal at ' + sites[i], { i, theft: true }, 4)
        place()
      }
      if (id === 'FlameBearers' && (near || u[i] || !u.some(Boolean))) place()
      if (
        (id === 'SunwardExpedition' && !u[i]) ||
        (id === 'VaultKeepers' && !u[i] && (near || !u.some(Boolean))) ||
        (id === 'BanditGang' && mine && !u[i]) ||
        (id === 'StreetBand' && !u[i]) ||
        (id === 'PopularBand' && !u[i])
      )
        place()
      if (id === 'PopularBand' && u[i])
        offer('Gather at ' + sites[i], { i, gather: true })
      if (id === 'LastDynasty' && !u.some(Boolean) && i < 4) place()
      if (!u[i]) return
      if (id === 'ForestPatrol' && h.reserve)
        offer('Recover ' + h.reserve + ' patrols', { i, recover: true })
      if (id === 'WarmSunProphets')
        for (const d of g.seats)
          if (!vagabond(d) && b.w[d])
            for (const to of g.links[i])
              if (!board[to].scorched)
                offer(short[d] + ' → ' + sites[to], { i, d, to })
      if (
        [
          'ForestPatrol',
          'LastDynasty',
          'TheExile',
          'RiverfolkFlotilla',
          'FuriousProtector',
          'StoicProtector',
        ].includes(id)
      )
        for (const to of id === 'RiverfolkFlotilla' ? water(g, i) : g.links[i])
          if (!board[to].scorched)
            offer(
              sites[i] + ' → ' + sites[to],
              { i, to },
              foes(g, to).length ? 5 : 2,
            )
    })
  }
}
function strike(g, h, i) {
  const d = foes(g, i)[0]
  if (d == null) return
  const power =
    h.id === 'TheExile'
      ? h.clubs
      : h.id === 'RiverfolkFlotilla'
        ? 3
        : h.units[i]
  const roll = () => Math.floor(random(g) * 4)
  const [a, b] = [roll(), roll()].sort((a, b) => b - a)
  const hits = Math.min(b, g.board[i].w[d], power)
  const dealt = Math.min(power, a) + Number(!g.board[i].w[d])
  const attacker = { hire: h.id, lost: {} },
    defender = { f: d, lost: {} }
  damage(g, i, d, dealt, -1, false, defender)
  if (!fixed.includes(h.id)) {
    h.units[i] -= hits
    if (hits) attacker.lost.warrior = hits
  }
  logBattle(g, i, [attacker, defender], [a, b], [dealt, hits])
  if (h.id === 'ForestPatrol' && hits) h.reserve++
}
function force(g, d, i, to, n) {
  g.board[i].w[d] -= n
  g.board[to].w[d] += n
  if (d === 8 && g.lord === i) g.lord = to
}
export function playHire(g, a, move) {
  if (!['Ally', 'Repel', 'Give', 'Hire'].includes(a.kind)) return false
  const { id, i, to, d, kind } = a,
    { board, f } = g
  const h = g.hirelings.find((x) => x.id === id),
    u = h.units
  if (kind === 'Hire' || kind === 'Give') {
    if (kind === 'Hire') {
      g.claimed++
      g.claims--
    }
    assign(g, h, d ?? f)
    return true
  }
  if (a.item) {
    const items = g.players[f].items
    items.splice(items.indexOf(a.item), 1)
    h.clubs++
    draw(g, hand(g))
    score(g, f, 1)
    g.used.push('gift')
    return true
  }
  if (a.card) drop(g, hand(g), a.card)
  if (kind === 'Repel') {
    g.used.push(kind)
    const n = Math.min(u[i], board[i].w[f], 1 + Math.floor(random(g) * 3))
    const attacker = { f, lost: {} }
    if (u[i] > 1) damage(g, i, f, 1, -1, false, attacker)
    u[i] -= n
    logBattle(g, i, [attacker, { hire: id, lost: { warrior: n } }], null, null)
    if (id === 'ForestPatrol' && n) h.reserve++
    syncHires(g)
    return true
  }
  if (id !== 'RatSmugglers') g.used.push(id)
  switch (id) {
    case 'LizardEnvoys':
      hand(g).push(...g.discard.splice(g.discard.lastIndexOf(a.take), 1))
      break
    case 'RatSmugglers':
      if (a.j != null) move()
      else fight(g, i, d)
      break
    case 'TheBrigand':
      if (a.loot) {
        ;(f === 8 ? g.hoard : g.players[f].items).push(board[i].ruin)
        board[i].ruin = board[i].extraRuin || null
        board[i].extraRuin = null
      } else steal(g, d)
      break
    case 'HighwayBandits':
      if (h.paths.length >= 4) h.paths.shift()
      h.paths.push(edge(i, to))
      break
    case 'SpringUprising':
      if (u[i] && foes(g, i).length) {
        u[i]--
        for (const foe of foes(g, i))
          damage(g, i, foe, vagabond(foe) ? 3 : 80, -1)
      } else u[i]++
      break
    case 'WarmSunProphets':
      force(g, d, i, to, board[i].w[d])
      break
    case 'CorvidSpies':
      if (a.theft) for (const foe of foes(g, i)) steal(g, foe)
      else {
        u[i] += 2
        u.forEach((n, m) => {
          if (n) strike(g, h, m)
        })
      }
      break
    case 'FlameBearers':
      u.forEach((n, m) => {
        for (let k = 0; k < n; k++) {
          const foe = foes(g, m)[0]
          if (foe != null) damage(g, m, foe, 1, -1)
        }
      })
      u[i]++
      break
    case 'PopularBand':
    case 'StreetBand':
      if (a.gather) {
        for (const m of g.links[i]) {
          const foe = foes(g, m).find((d) => !vagabond(d) && board[m].w[d])
          if (foe != null) force(g, foe, m, i, 1)
        }
      } else u[i]++
      break
    case 'VaultKeepers':
    case 'SunwardExpedition':
    case 'BanditGang':
      if (a.reinforce)
        u.forEach((n, m) => {
          if (n) {
            if (id !== 'BanditGang') u[m]++
            else if (
              !vagabond(f) &&
              canPlace(board[m], f) &&
              available(g, f) > 0
            )
              board[m].w[f]++
          }
        })
      else {
        u[i] = id === 'SunwardExpedition' ? 3 : 1
        if (id !== 'BanditGang') strike(g, h, i)
      }
      break
    default:
      if (a.recover) {
        u[i] += h.reserve
        h.reserve = 0
        break
      }
      if (to == null) {
        u[i] = 5
        strike(g, h, i)
        break
      }
      if (id === 'RiverfolkFlotilla')
        for (const x of g.seats)
          if (has(board[i], x)) draw(g, g.players[x].hand)
      u[to] += u[i]
      u[i] = 0
      if (id === 'FuriousProtector') {
        for (const x of g.seats)
          if (!vagabond(x) && board[to].w[x]) damage(g, to, x, 1, -1)
      } else if (id !== 'StoicProtector') strike(g, h, to)
  }
  syncHires(g)
  return true
}
