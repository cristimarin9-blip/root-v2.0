import {
  vagabond,
  coords,
  links,
  river,
  suits,
  random,
  sites,
  has,
  hand,
  draw,
  drop,
  score,
  ruler,
  cardName,
  match,
} from './woodland.js'

// Corners always run clockwise from the northwest. Only per-match copies are mutable.
export const maps = {
  autumn: {
    label: 'Autumn',
    art: 'board',
    coords,
    links,
    river,
    ruins: [5, 9, 10, 11],
    description: 'The familiar woodland, with fixed clearing suits.',
  },
  winter: {
    label: 'Winter',
    art: 'winter',
    coords: [
      [13, 14],
      [87, 25],
      [85, 85],
      [16, 80],
      [38, 19],
      [92, 60],
      [60, 74],
      [37, 85],
      [14, 42],
      [58, 25],
      [62, 47],
      [37, 51],
    ],
    paths: [
      [0, 4],
      [4, 9],
      [9, 1],
      [0, 8],
      [0, 11],
      [4, 11],
      [9, 10],
      [1, 10],
      [1, 5],
      [8, 3],
      [3, 11],
      [3, 7],
      [11, 7],
      [7, 6],
      [6, 10],
      [6, 2],
      [10, 2],
      [5, 2],
    ],
    river: [8, 11, 10, 5],
    ruins: [4, 7, 10, 11],
    slots: [2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2],
    description:
      'A frozen river splits the woodland. Cross between banks along the outer paths.',
  },
  lake: {
    label: 'Lake',
    art: 'lake',
    coords: [
      [11, 15],
      [90, 26],
      [83, 86],
      [11, 84],
      [45, 15],
      [89, 57],
      [48, 85],
      [31, 70],
      [10, 48],
      [70, 21],
      [68, 44],
      [30, 31],
    ],
    paths: [
      [0, 4],
      [4, 9],
      [9, 1],
      [1, 5],
      [5, 2],
      [2, 6],
      [6, 3],
      [3, 8],
      [8, 0],
      [0, 11],
      [8, 11],
      [11, 4],
      [4, 10],
      [9, 10],
      [10, 5],
      [3, 7],
      [7, 6],
    ],
    river: [11, 10, 2, 7],
    ruins: [5, 7, 10, 11],
    slots: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    description:
      'Four coastal clearings share a lake. Sail the Ferry between them to draw a card.',
  },
  mountain: {
    label: 'Mountain',
    art: 'mountain',
    coords: [
      [11, 21],
      [83, 26],
      [87, 75],
      [14, 77],
      [53, 21],
      [90, 49],
      [58, 79],
      [33, 63],
      [8, 55],
      [63, 59],
      [50, 42],
      [29, 36],
    ],
    paths: [
      [0, 8],
      [0, 11],
      [8, 3],
      [3, 7],
      [7, 11],
      [11, 10],
      [7, 10],
      [10, 4],
      [4, 9],
      [10, 9],
      [9, 1],
      [1, 5],
      [5, 2],
      [2, 9],
      [7, 6],
    ],
    closed: [
      [8, 11],
      [11, 4],
      [4, 1],
      [7, 9],
      [9, 5],
      [6, 2],
    ],
    river: [3, 11, 10, 9, 1],
    ruins: [7, 9, 10, 11],
    slots: [2, 2, 2, 2, 1, 2, 1, 2, 2, 2, 2, 2],
    description:
      'Discard a card to clear a pass for one point. Rule the Tower at dusk to score.',
  },
}
export const landmarks = {
  Ferry:
    'Move along the river or across the lake with the Ferry once per turn and draw a card.',
  Tower: 'Rule this clearing at the end of your turn to score one point.',
  BlackMarket:
    'If you have a piece here, swap a hand card for a face-down market card once each turn.',
  LostCity:
    'Counts as fox, rabbit and mouse for matching cards, crafting, orders and dominance.',
  ElderTreetop:
    'Adds a building slot. Removing an enemy building in the extra slot scores a bonus point.',
  LegendaryForge:
    'Four items are reserved here. Craft one with a piece here to draw a card and score an extra point.',
}
export const label = (k) => k.replace(/([a-z])([A-Z])/g, '$1 $2')
export const sample = (g, pool) =>
  pool.splice(Math.floor(random(g) * pool.length), 1)[0]
export function configureMap(g, config) {
  const name = config.map || 'autumn',
    m = maps[name]
  if (!m) throw Error('Unknown map')
  g.map = name
  g.river = m.river.slice()
  g.suits = suits.slice()
  if (name !== 'autumn' || config.shuffle) {
    const pool = g.suits.slice()
    g.suits = g.suits.map(() => sample(g, pool))
  }
  g.links = m.links ? structuredClone(links) : g.board.map(() => [])
  for (const [a, b] of m.paths || []) {
    g.links[a].push(b)
    g.links[b].push(a)
  }
  g.closed = structuredClone(m.closed || [])
  g.board.forEach((b, i) => {
    b.ruin = ['sword', 'bag', 'hammer', 'boot'][m.ruins.indexOf(i)] ?? null
    if (m.slots) b.slots = m.slots[i]
  })
  const picks = new Set(config.landmarks || [])
  if (name === 'lake') picks.add('Ferry')
  if (name === 'mountain') picks.add('Tower')
  g.landmarks = {}
  const occupied = new Set()
  for (const key of ['Ferry', 'Tower', ...Object.keys(landmarks).slice(2)]) {
    if (!picks.has(key)) continue
    const i =
      key === 'Ferry'
        ? g.river[0]
        : key === 'Tower'
          ? name === 'mountain'
            ? 10
            : 6
          : sample(
              g,
              g.board
                .map((_, n) => n)
                .filter((n) => n >= 4 && !occupied.has(n)),
            )
    g.landmarks[key] = i
    occupied.add(i)
    if (key === 'LostCity') g.board[i].city = true
    if (key === 'ElderTreetop') g.board[i].tree = true
    if (key === 'BlackMarket') draw(g, (g.market = []), 3)
    if (key === 'LegendaryForge') {
      const options = Object.keys(g.stock)
      g.forge = Array.from({ length: 4 }, () => sample(g, options))
    }
  }
}
export function restoreMap(g) {
  if (g && !g.map)
    Object.assign(g, {
      map: 'autumn',
      links: structuredClone(links),
      suits: suits.slice(),
      river: river.slice(),
      landmarks: {},
      closed: [],
      hirelings: [],
      character: 'Classic',
      difficulty: 'Normal',
      scenario: '',
    })
  return g
}
export function water(g, i) {
  const n = g.river.indexOf(i)
  if (n < 0) return []
  return g.map === 'lake'
    ? g.river.filter((x) => x !== i)
    : [g.river[n - 1], g.river[n + 1]].filter((x) => x != null)
}
export function mapActions(g, add) {
  const { board, f, landmarks: l } = g
  if (
    !g.used.includes('Market') &&
    l.BlackMarket != null &&
    has(board[l.BlackMarket], f)
  ) {
    for (const card of new Set(hand(g)))
      g.market.forEach((_, slot) =>
        add(
          'Market',
          cardName(card) + ' for card ' + (slot + 1),
          { slot, card },
          0.2,
        ),
      )
  }
  if (g.stage !== 'Daylight') return
  if (
    !(g.tier && g.scenario === 'Trailblazer' && f !== 6) &&
    !g.used.includes('Clear')
  )
    g.closed.forEach(([a, b], pass) => {
      if (!has(board[a], f) && !has(board[b], f)) return
      const [i, to] = has(board[a], f) ? [a, b] : [b, a]
      for (const card of new Set(hand(g)))
        add(
          'Clear',
          sites[i] + ' ↔ ' + sites[to] + ' · ' + cardName(card) + ' · +1 VP',
          { pass, i, card },
          4,
        )
    })
  if (l.Ferry != null && !g.used.includes('Sail')) {
    const i = l.Ferry,
      b = board[i]
    if (!b.w[f] || (b.plot?.face === 'snare' && f !== 7) || b.stop === f) return
    for (const j of water(g, i)) {
      if (board[j].scorched) continue
      if (
        !vagabond(f) &&
        f !== 7 &&
        ruler(b) !== f &&
        ruler(board[j]) !== f &&
        g.lord !== i
      )
        continue
      const base = { i, j, max: b.w[f] }
      add('Sail', sites[i] + ' → ' + sites[j] + ' · Draw 1', base, 3)
      if (g.scenario === 'DredgingTheLake' && f === g.seats[0])
        for (const dredge of new Set(g.discard))
          add(
            'Sail',
            sites[j] + ' · Take ' + cardName(dredge),
            { ...base, dredge },
            5,
          )
    }
  }
}
export function playMap(g, a, move) {
  const { card, kind, i, j, pass, slot } = a,
    h = hand(g)
  if (kind === 'Market') {
    const k = h.indexOf(card)
    ;[h[k], g.market[slot]] = [g.market[slot], h[k]]
  } else if (kind === 'Clear') {
    const [x, y] = g.closed.splice(pass, 1)[0]
    ;(g.opened ??= []).push([x, y].sort().join('-'))
    g.links[x].push(y)
    g.links[y].push(x)
    drop(g, h, card)
    score(g, g.f, 1)
  } else if (kind === 'Sail') {
    move()
    g.landmarks.Ferry = j
    if (a.dredge) h.push(...g.discard.splice(g.discard.indexOf(a.dredge), 1))
    else draw(g, h)
  } else return false
  g.used.push(kind)
  return true
}
