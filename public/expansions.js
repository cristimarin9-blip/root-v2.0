import {
  vagabond,
  sites,
  short,
  title,
  cardName,
  suit,
  match,
  matches,
  free,
  available,
  has,
  count,
  hand,
  ruler,
  random,
  draw,
  drop,
  discard,
  score,
  damage,
  fight,
  military,
  canPlace,
  owner,
  isBuilding,
  removePiece,
} from './woodland.js'

const colors = ['fox', 'mouse', 'rabbit']
const plots = ['bomb', 'snare', 'raid', 'extortion']
const relicTypes = ['tablet', 'figure', 'jewelry']
const ministers = [
  ['Marshal', 2, 'Move'],
  ['Captain', 2, 'Battle'],
  ['Foremole', 2, 'Build'],
  ['Brigadier', 3, 'Move or battle'],
  ['Banker', 3, 'Score discards of one suit'],
  ['Mayor', 3, 'Move or battle'],
  ['Baron of Dirt', 4, 'Score markets'],
  ['Earl of Stone', 4, 'Score citadels'],
  ['Duchess of Mud', 4, 'Score 2 VP with all three tunnels'],
]
const offices = ['Move', 'Delve', 'Recover']
const matching = (g, i) => [...new Set(hand(g).filter((k) => matches(g, i, k)))]
const gardens = (g, s) =>
  g.board.reduce(
    (n, b, i) =>
      n + (g.suits[i] === s ? b.p.filter((t) => t === 'garden').length : 0),
    0,
  )
const gardenPoints = (n) => [0, 0, 2, 2, 3, 4][n]
const enemyAt = (g, i, f) =>
  g.seats.filter((d) => d !== f && has(g.board[i], d))
const eligible = (g, i) => canPlace(g.board[i], g.f)
const addWarriors = (g, i, f, n) => {
  if (canPlace(g.board[i], f))
    g.board[i].w[f] += Math.min(n, Math.max(0, available(g, f)))
}
function removeToken(b, t) {
  const index = b.p.indexOf(t)
  if (index >= 0) b.p.splice(index, 1)
}
function placeLord(g, i) {
  g.lord = i
  addWarriors(g, i, 8, 1)
}
export function setupExpansion(g) {
  const { seats, board } = g
  // Keep faction indices stable across player orders and older save files.
  if (seats.includes(4)) {
    Object.assign(g, {
      funds: 3,
      payments: Array(10).fill(0),
      prices: { Card: 2, Riverboats: 1, Mercenaries: 2 },
      posts: [],
    })
    for (const i of g.river.slice(0, 4)) board[i].w[4] = 1
  }
  if (seats.includes(5)) {
    Object.assign(g, {
      acolytes: 2,
      outcast: 'fox',
      hated: false,
      lostSouls: { fox: 0, mouse: 0, rabbit: 0 },
    })
    board[1].p.push('garden')
    board[1].w[5] = 4
    board[5].w[5] = 1
  }
  if (seats.includes(6)) {
    Object.assign(g, {
      burrow: 3,
      ministers: [],
      lostCrowns: { 2: 0, 3: 0, 4: 0 },
    })
    board[3].p.push('tunnel')
    board[3].w[6] = 2
    for (const i of g.links[3]) board[i].w[6] = 2
  }
  if (seats.includes(7)) for (const i of [1, 7, 9]) board[i].w[7] = 1
  if (seats.includes(8)) {
    Object.assign(g, { lord: 7, mood: '', hoard: [] })
    board[7].p.push('stronghold')
    board[7].w[8] = 5
  }
  if (seats.includes(9)) {
    g.recovered = [0, 0, 0]
    g.retinue = offices.map((order) => ({ order, card: 'bird-retainer' }))
    board[5].w[9] = 4
    board[2].w[9] = 4
    // A relic cache at each forest edge. Distribute all four relics of each kind.
    const pool = relicTypes.flatMap((kind) =>
      [1, 2, 2, 3].map((value) => ({ kind, value })),
    )
    for (const b of board)
      b.cache = pool.splice(Math.floor(random(g) * pool.length), 1)[0]
  }
}
export function craftPieces(g) {
  const kinds = {
    4: ['post'],
    5: ['garden'],
    6: ['market', 'citadel'],
    7: ['plot'],
    8: ['stronghold'],
    9: ['station'],
  }
  return g.board.flatMap((b, i) =>
    g.f === 5 && !b.city && g.suits[i] !== g.outcast
      ? []
      : b.p
          .filter((t) => kinds[g.f].includes(t))
          .map(() => (b.city ? 'wild' : g.suits[i])),
  )
}
function raze(g, i) {
  const b = g.board[i]
  if (b.ruin) {
    g.hoard.push(b.ruin)
    b.ruin = b.extraRuin || null
    b.extraRuin = null
  }
  for (const d of enemyAt(g, i, 8)) {
    if (vagabond(d)) continue
    for (const t of [...b.p])
      if (owner[t] === d) {
        removePiece(g, i, t, 8)
        score(g, 8, 1)
      }
    if (!d && b.wood) {
      score(g, 8, b.wood)
      b.wood = 0
    }
  }
}
const stat = (n) => (n >= 6 ? 4 : n >= 3 ? 3 : n >= 1 ? 2 : 1)
export function ratStats(g) {
  const command = g.hoard.filter((t) =>
    ['boot', 'bag', 'coin'].includes(t),
  ).length
  return [stat(command), stat(g.hoard.length - command)]
}
export function beginExpansion(g) {
  const { f, board } = g
  g.stage = 'Birdsong'
  g.left = 0
  if (f === 4) {
    const previousFunds = g.funds
    const income = g.payments.reduce((a, b) => a + b, 0)
    g.funds = Math.min(15, g.funds + (income || 2))
    g.payments.fill(0)
    if (count(g, 'post')) score(g, 4, Math.floor(previousFunds / 2))
    g.left = g.funds
    g.stage = 'Daylight'
    g.priced = []
  }
  if (f === 5) {
    const max = Math.max(...Object.values(g.lostSouls))
    const leaders = colors.filter((s) => g.lostSouls[s] === max)
    const next = leaders.length === 1 ? leaders[0] : g.outcast
    g.hated = next === g.outcast
    g.outcast = next
    g.lostSouls = { fox: 0, mouse: 0, rabbit: 0 }
    g.revealed = []
    g.scored = []
  }
  if (f === 6) {
    if (!g.tier || g.scenario !== 'BurrowWarfare')
      g.burrow += Math.min(
        Math.max(0, available(g, 6)),
        [1, 2, 4, 6][count(g, 'citadel')] -
          Number(g.scenario === 'BurrowWarfare'),
      )
    g.left = 2
    g.stage = 'Daylight'
    g.swayed = false
    g.revealed = []
  }
  if (f === 7) {
    g.plotted = 0
    g.exerted = false
  }
  if (f === 8) {
    board.forEach((b, i) => {
      if (
        (!g.tier ||
          g.scenario !== 'Temperamental' ||
          ['Rowdy', 'Wrathful'].includes(g.mood)) &&
        b.p.includes('mob')
      )
        raze(g, i)
    })
    board.forEach((b, i) => {
      if (b.p.includes('stronghold')) addWarriors(g, i, 8, 1)
    })
    if (g.lord != null) addWarriors(g, g.lord, 8, ratStats(g)[1])
    else {
      const i = board.findIndex((b) => b.w[8])
      if (i >= 0) g.lord = i
      else
        placeLord(
          g,
          board.findIndex((b) => canPlace(b, 8)),
        )
    }
  }
  if (f === 9) {
    g.encamped = []
    g.recruitedAt = []
    g.retinueUsed = []
    if (!board.some((b) => b.w[9]))
      addWarriors(
        g,
        board.findIndex((b) => canPlace(b, 9)),
        9,
        4,
      )
  }
}
export function oppressed(g) {
  return g.board.filter(
    (b, i) => ruler(b) === 8 && !enemyAt(g, i, 8).some((d) => !vagabond(d)),
  ).length
}
export function endExpansion(g) {
  const f = g.f
  if (f === 4) return 1
  if (f === 5 || f === 6) {
    for (const c of [...g.revealed])
      if (suit(c) === 'bird' && f === 6) drop(g, g.revealed, c)
    hand(g).push(...g.revealed.splice(0))
    if (f === 5) return 1 + colors.filter((s) => gardens(g, s) >= 2).length
    return 1 + count(g, 'market')
  }
  if (f === 7)
    return g.exerted
      ? 0
      : 1 + g.board.filter((b) => b.plot?.face === 'extortion').length
  if (f === 8) {
    const n =
      g.scenario === 'InfiltrationMission'
        ? g.board.filter(
            (b) =>
              b.w[8] &&
              ruler(b) >= 0 &&
              ruler(b) !== 8 &&
              (!g.tier ||
                b.w[ruler(b)] +
                  b.p.filter((t) => owner[t] === ruler(b)).length >=
                  4),
          ).length
        : oppressed(g)
    score(g, 8, n >= 6 ? 4 : n >= 4 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0)
    return g.mood === 'Rowdy' ? 2 : 1
  }
  for (const b of g.board) {
    if (
      g.scenario === 'DeliveryMission' &&
      (g.tier ? b.p.includes('base') || b.p.includes('keep') : b.w[3]) &&
      b.relics
    )
      for (const relic of b.relics.splice(0)) {
        g.recovered[relicTypes.indexOf(relic.kind)]++
        score(g, 9, relic.value)
      }
    if (
      g.scenario === 'WintersChill'
        ? g.tier
          ? b.w[9] && !b.relics?.length
          : b.w[9] === 1
        : b.w[9] >= 4
    )
      b.w[9]--
  }
  return 1 + count(g, 'station')
}

// Other players can buy services and expose hidden plots before committing to battle.
export function services(g, add) {
  const { f, players, board } = g
  if (
    f !== 4 &&
    !vagabond(f) &&
    g.scenario !== 'AngryOtters' &&
    g.seats.includes(4) &&
    g.purchased < 1 + board.filter((b) => b.p.includes('post') && b.w[f]).length
  ) {
    const offer = (service, merch, weight) => {
      const cost = g.prices[service]
      if (available(g, f) >= cost)
        add(
          'Service',
          (merch ? cardName(merch) : service) +
            ' · ' +
            cost +
            (cost === 1 ? ' warrior' : ' warriors'),
          { service, cost, merch },
          weight,
        )
    }
    for (const k of new Set(players[4].hand))
      offer(
        'Card',
        k,
        hand(g).length === 0 && !g.purchased && g.prices.Card <= 2 ? 3 : -1,
      )
    if (!g.boat) offer('Riverboats', null, 0)
    if (!g.mercenaries)
      offer(
        'Mercenaries',
        null,
        board.some((b) => b.w[4] && b.w[f]) &&
          g.prices.Mercenaries === 1 &&
          g.players[4].vp < 12
          ? 1
          : -1,
      )
  }
  if (f !== 7 && g.seats.includes(7))
    board.forEach((b, i) => {
      if (!b.plot || b.plot.face || !has(b, f) || g.used.includes('expose' + i))
        return
      for (const card of matching(g, i))
        for (const guess of plots)
          add(
            'Expose',
            sites[i] + ' · ' + title(guess) + ' · ' + cardName(card),
            { i, guess, card },
            1,
          )
    })
}
export function serviceAction(g, a) {
  if (a.kind === 'Service') {
    g.payments[g.f] += a.cost
    g.purchased++
    if (a.service === 'Riverboats') g.boat = true
    if (a.service === 'Mercenaries') g.mercenaries = true
    if (a.merch) {
      const shop = g.players[4].hand
      hand(g).push(...shop.splice(shop.indexOf(a.merch), 1))
    }
  } else {
    const b = g.board[a.i]
    g.used.push('expose' + a.i)
    if (a.guess === b.plot.kind) {
      removePiece(g, a.i, 'plot', g.f)
      score(g, g.f, 1)
    } else g.players[7].hand.push(...hand(g).splice(hand(g).indexOf(a.card), 1))
  }
}
function riverfolk(g, add, end) {
  if (g.stage === 'Evening') {
    for (const [service, old] of Object.entries(g.prices)) {
      if (g.priced.includes(service)) continue
      for (let cost = 1; cost <= 4; cost++)
        if (cost !== old)
          add(
            'Price',
            service + ' · ' + old + ' → ' + cost,
            { service, cost },
            cost === 1 && service !== 'Card' ? 2 : 0,
          )
    }
    return end()
  }
  if (g.left > 0) {
    military(g, add, 'Move')
    military(g, add, 'Battle')
    if (hand(g).length < 5)
      add('Draw', 'Draw a card · commit 1 fund', {}, hand(g).length < 3 ? 4 : 1)
    for (const i of g.river)
      if (eligible(g, i) && available(g, 4) > 0)
        add(
          'Recruit',
          sites[i] + ' · spend 1 fund',
          { i },
          g.funds > 3 && g.board[i].w[4] < 2 ? 5 : 0,
        )
    if (g.left >= 2)
      g.board.forEach((b, i) => {
        if (
          ruler(b) < 0 ||
          !eligible(g, i) ||
          b.p.includes('post') ||
          g.posts.filter((s) => s === g.suits[i]).length >= 3
        )
          return
        add(
          'Trade',
          sites[i] + ' · spend 2 funds · +2 VP',
          { i },
          !count(g, 'post') ? 14 : g.funds >= 5 ? 9 : 0,
        )
      })
  }
  add('Next', 'Set prices', {}, 2)
}
function lizards(g, add, end) {
  const { board, outcast, acolytes, hated } = g
  if (g.stage === 'Birdsong') {
    const cost = 2 - Number(hated)
    if (acolytes >= cost) {
      for (const kind of ['Move', 'Battle'])
        military(
          g,
          (kind, label, data, w) =>
            add(kind, label + ' · ' + cost + ' acolytes', { ...data, cost }, w),
          kind,
          outcast,
        )
      board.forEach((b, i) => {
        if ((!b.city && g.suits[i] !== outcast) || !eligible(g, i)) return
        for (const d of enemyAt(g, i, 5)) {
          if (!vagabond(d) && b.w[d] && available(g, 5) > 0)
            add('Convert', sites[i] + ' · ' + short[d], { i, d, cost }, 5)
          if (acolytes > cost && gardens(g, outcast) < 5)
            for (const t of new Set(b.p))
              if (owner[t] === d && isBuilding(t))
                add(
                  'Sanctify',
                  sites[i] + ' · ' + title(t),
                  { i, d, t, cost: cost + 1 },
                  12,
                )
        }
      })
    }
    return add('Next', 'Begin rituals', {}, 1)
  }
  for (const card of new Set(hand(g))) {
    const s = suit(card)
    if (s === 'bird') {
      if (available(g, 5) > 0)
        add('Sacrifice', cardName(card) + ' · +1 acolyte', { card }, 4)
      continue
    }
    const n = gardens(g, s),
      vp = gardenPoints(n)
    if (vp && !g.scored.includes(s))
      add(
        'Score',
        title(s) + ' · ' + cardName(card) + ' · +' + vp + ' VP',
        { card, vp },
        13,
      )
    board.forEach((b, i) => {
      if ((!b.city && g.suits[i] !== s) || !eligible(g, i)) return
      if (available(g, 5) > 0)
        add(
          'Recruit',
          sites[i] + ' · ' + cardName(card),
          { i, card },
          free(b, i) > 0 && ruler(b) !== 5 ? 7 : 3,
        )
      if (n < 5 && ruler(b) === 5 && free(b, i) > 0)
        add(
          'Garden',
          sites[i] + ' · ' + cardName(card),
          { i, card },
          n === 1 ? 13 : 9,
        )
    })
  }
  end()
}
function reveal(g, card) {
  g.revealed.push(...hand(g).splice(hand(g).indexOf(card), 1))
}
function duchy(g, add, end) {
  const { board, ministers: sworn } = g
  if (g.stage === 'Evening') {
    const places = board.flatMap((b, i) => (has(b, 6) ? [g.suits[i]] : []))
    const cards = hand(g)
      .slice()
      .sort((a, b) => Number(suit(a) === 'bird') - Number(suit(b) === 'bird'))
      .filter((k) => {
        const i = places.findIndex((s) => match(k, s))
        if (i < 0) return false
        places.splice(i, 1)
        return true
      })
    if (!g.swayed)
      for (const [name, rank, ability] of ministers) {
        if (
          (g.scenario === 'NoLords' &&
            (rank === 4 || (g.tier && rank === 2))) ||
          cards.length < rank ||
          sworn.some((m) => m.name === name) ||
          sworn.filter((m) => m.rank === rank).length + g.lostCrowns[rank] >= 3
        )
          continue
        add(
          'Sway',
          name +
            ' · ' +
            ability +
            ' · reveal ' +
            rank +
            ' · +' +
            (rank - 1) +
            ' VP',
          { name, rank, cards: cards.slice(0, rank) },
          rank * 3 + (name === 'Banker' ? 2 : 0),
        )
      }
    return end()
  }
  const active = sworn.filter((m) => !g.used.includes(m.name))
  const byOffice = (kind, names) => {
    const office = active.find((m) => names.includes(m.name))?.name
    if (!office && !g.left) return
    military(
      g,
      (k, label, data, w) =>
        add(k, label + (office ? ' · ' + office : ''), { ...data, office }, w),
      kind,
    )
  }
  byOffice('Move', ['Marshal', 'Brigadier', 'Mayor'])
  byOffice('Battle', ['Captain', 'Brigadier', 'Mayor'])
  const office = active.find((m) => m.name === 'Foremole')?.name
  board.forEach((b, i) => {
    if (!eligible(g, i)) return
    if (g.left && g.burrow && b.p.includes('tunnel'))
      add(
        'Deploy',
        sites[i] + ' · ' + g.burrow + ' from Burrow',
        { i },
        b.w[6] < 2 ? 7 : 3,
      )
    if (
      g.left &&
      !b.p.includes('tunnel') &&
      (g.scenario === 'DigIt' || count(g, 'tunnel') < 3)
    )
      for (const card of matching(g, i))
        add(
          'Dig',
          sites[i] + ' · ' + cardName(card),
          { i, card },
          hand(g).length > 2 ? 7 : 2,
        )
    if ((g.left || office) && free(b, i) > 0 && ruler(b) === 6)
      for (const card of matching(g, i))
        for (const t of ['market', 'citadel'])
          if (
            !(g.tier && g.scenario === 'BurrowWarfare' && t === 'citadel') &&
            count(g, t) < 3
          )
            add(
              'Build',
              title(t) + ' · ' + cardName(card),
              { i, card, t, office },
              (t === 'market' ? 10 : 7) - count(g, t),
            )
  })
  if (g.left && available(g, 6) > 0)
    add('Recruit', 'One warrior in the Burrow', {}, 2)
  for (const { name } of active) {
    if (name === 'Banker')
      for (const s of new Set(hand(g).map(suit))) {
        const cards = hand(g).filter((c) => suit(c) === s)
        add(
          'Minister',
          'Banker · discard ' + title(s) + ' · +' + cards.length + ' VP',
          { office: name, cards, vp: cards.length },
          8,
        )
      }
    const vp = {
      'Baron of Dirt': count(g, 'market'),
      'Earl of Stone': count(g, 'citadel'),
      'Duchess of Mud': count(g, 'tunnel') === 3 ? 2 : 0,
    }[name]
    if (vp)
      add('Minister', name + ' · +' + vp + ' VP', { office: name, vp }, 15)
  }
  add('Next', 'Sway a minister', {}, 1)
}
function corvids(g, add, end) {
  const { board } = g
  if (g.stage === 'Birdsong') {
    board.forEach((b, i) => {
      if (b.plot && !b.plot.face && b.w[7])
        add('Flip', sites[i] + ' · ' + title(b.plot.kind), { i }, 12)
    })
    if (!g.recruited && available(g, 7) > 0)
      for (const card of new Set(hand(g)))
        for (const s of colors)
          if (match(card, s))
            add(
              'Recruit',
              title(s) + ' clearings · ' + cardName(card),
              { s, card },
              8 +
                board.filter(
                  (b, i) => g.suits[i] === s && b.plot && !b.plot.face,
                ).length,
            )
    return add('Next', 'Begin Daylight', {}, 1)
  }
  if (g.left) {
    military(g, add, 'Move')
    military(g, add, 'Battle')
    const cost = g.plotted + 1
    board.forEach((b, i) => {
      if (!b.plot && b.w[7] >= cost && eligible(g, i))
        for (const plot of plots) {
          if (
            g.tier &&
            g.scenario === 'OffensiveAgents' &&
            plot === 'extortion'
          )
            continue
          if (board.filter((c) => c.plot?.kind === plot).length >= 2) continue
          const weight =
            plot === 'bomb' ? (enemyAt(g, i, 7).length >= 2 ? 11 : 5) : 9
          add(
            'Plot',
            title(plot) +
              ' · ' +
              cost +
              (cost === 1 ? ' warrior' : ' warriors'),
            { i, plot, cost },
            weight + (b.w[7] > cost ? 2 : 0),
          )
        }
      if (b.plot)
        board.forEach((c, m) => {
          if (
            i < m &&
            c.plot &&
            !!c.plot.face === !!b.plot.face &&
            b.plot.kind !== c.plot.kind
          )
            add('Trick', sites[i] + ' ↔ ' + sites[m], { i, m }, 0)
        })
    })
  } else if (!g.exerted)
    add(
      'Exert',
      'One more action instead of drawing',
      {},
      hand(g).length >= 2 ? 2 : 0,
    )
  end()
}
function hundreds(g, add, end) {
  const { board, lord } = g
  if (g.stage === 'Birdsong') {
    for (const mood of [
      'Wrathful',
      'Stubborn',
      'Rowdy',
      'Jubilant',
      'Relentless',
      'Grandiose',
      'Lavish',
      'Bitter',
    ]) {
      if (mood === g.mood || (g.forcedMood && mood !== g.forcedMood)) continue
      const desc = {
        Wrathful: 'Deal an extra hit',
        Stubborn: 'Ignore one hit',
        Rowdy: 'Draw an extra card',
        Jubilant: 'Place a free mob',
        Relentless: 'Extra advance',
        Grandiose: 'Extra command',
        Lavish: 'Spend an item to recruit',
        Bitter: 'Recruit at mobs',
      }
      if (mood === 'Lavish' && (!g.hoard.length || lord == null)) continue
      add(
        'Mood',
        mood + ' · ' + desc[mood],
        { mood },
        mood === 'Jubilant' && board.some((b) => b.ruin && b.w[8]) ? 10 : 5,
      )
    }
    return
  }
  if (
    !g.used.includes('incite') &&
    count(g, 'mob') < (g.tier && g.scenario === 'MobJustice' ? 4 : 5)
  )
    board.forEach((b, i) => {
      if (b.w[8] && !b.p.includes('mob') && eligible(g, i)) {
        const cards = g.mood === 'Jubilant' ? [null] : matching(g, i)
        for (const card of cards)
          add(
            'Incite',
            sites[i] + (card ? ' · ' + cardName(card) : ' · Free'),
            { i, card },
            b.ruin ? 11 : 6,
          )
      }
    })
  if (g.left) {
    military(g, add, 'Move')
    military(g, add, 'Battle')
    board.forEach((b, i) => {
      if (
        ruler(b) === 8 &&
        free(b, i) > 0 &&
        eligible(g, i) &&
        (!g.tier ||
          g.scenario !== 'Temperamental' ||
          ['Grandiose', 'Lavish', 'Stubborn'].includes(g.mood)) &&
        count(g, 'stronghold') <
          (g.tier && g.scenario === 'MobJustice' ? 3 : 6) &&
        !b.p.includes('stronghold')
      )
        for (const card of matching(g, i))
          add(
            'Build',
            'Stronghold · ' + cardName(card),
            { i, card, t: 'stronghold' },
            10,
          )
    })
  }
  if (g.advances > 0 && lord != null)
    for (const k of ['Move', 'Battle'])
      military(
        g,
        (_, label, data, w) => {
          if (data.i === lord) add('Advance', k + ' · ' + label, data, w + 1)
        },
        k,
      )
  end()
}
function keepers(g, add, end) {
  const { board, retinue } = g
  if (g.stage === 'Birdsong') {
    board.forEach((b, i) => {
      if (!eligible(g, i)) return
      if (!g.encamped.includes(i)) {
        if (b.p.includes('station'))
          add('Decamp', sites[i] + ' · recover a warrior', { i }, 0)
        else if (b.w[9] && free(b, i) > 0 && count(g, 'station') < 3)
          for (const relic of relicTypes)
            add(
              'Encamp',
              sites[i] + ' · ' + title(relic),
              { i, relic },
              b.relics?.some((r) => r.kind === relic)
                ? 14
                : !count(g, 'station')
                  ? 9
                  : 1,
            )
      }
      if (
        b.p.includes('station') &&
        (!g.tier ||
          g.scenario !== 'DeliveryMission' ||
          b.relics?.some((r) => r.kind === b.station)) &&
        !g.recruitedAt.includes(i) &&
        available(g, 9) > 0
      )
        for (const card of matching(g, i))
          add(
            'Recruit',
            sites[i] + ' · ' + cardName(card) + ' · +2 warriors',
            { i, card },
            b.w[9] < 3 ? 8 : 0,
          )
    })
    return add('Next', 'Use retinue', {}, 2)
  }
  if (g.stage === 'Evening') {
    if (retinue.length < 10)
      for (const card of new Set(hand(g)))
        for (const order of offices)
          add(
            'Enlist',
            order + ' · ' + cardName(card),
            { card, order },
            hand(g).length > 1
              ? 5 - retinue.filter((r) => r.order === order).length
              : 0,
          )
    return end()
  }
  const unused = retinue
    .map((r, index) => ({ ...r, index }))
    .filter((r) => !g.retinueUsed.includes(r.index))
  const offered = new Set()
  for (const { order, card, index } of unused) {
    const required = suit(card)
    const key = order + required + card.endsWith('-retainer')
    if (offered.has(key)) continue
    offered.add(key)
    const movement = order === 'Delve' ? 'Battle' : 'Move'
    military(
      g,
      (k, label, data, w) => {
        const b = board[data.i],
          dst = board[data.j]
        if (
          k === 'Move' &&
          b.relics?.length &&
          dst.station === b.relics[0].kind
        )
          w = 14
        if (k === 'Move' && dst.cache && data.max >= 2) w += 3
        add(k, label + ' · ' + order, { ...data, index, required }, w)
      },
      movement,
      required,
    )
    board.forEach((b, i) => {
      if (!b.w[9] || !matches(g, i, card)) return
      if (
        order === 'Delve' &&
        ruler(b) === 9 &&
        !g.used.includes('delve' + i)
      ) {
        for (const m of [i, ...g.links[i]])
          if (board[m].cache) {
            const kind = board[m].cache.kind
            add(
              'Delve',
              title(kind) + ' near ' + sites[m],
              { i, index, m, required },
              kind === b.station ? 15 : 11,
            )
          }
      }
      if (g.scenario !== 'DeliveryMission' && order === 'Recover')
        for (const [m, r] of (b.relics || []).entries())
          if (r.kind === b.station) {
            const k = relicTypes.indexOf(r.kind)
            const bonus =
              g.recovered[k] === Math.min(...g.recovered) &&
              g.recovered.filter((n) => n === g.recovered[k]).length === 1
                ? 2
                : 0
            add(
              'Recover',
              title(r.kind) + ' · +' + (r.value + bonus) + ' VP',
              { i, m, index, required, k, vp: r.value + bonus },
              18,
            )
          }
    })
  }
  add('Next', 'Grow retinue', {}, 0.6)
}
export function expansionActions(g, add, end) {
  const generate = [riverfolk, lizards, duchy, corvids, hundreds, keepers][
    g.f - 4
  ]
  generate(g, add, end)
}
function nextPhase(g) {
  g.stage = g.stage === 'Birdsong' ? 'Daylight' : 'Evening'
  if (g.f === 5) g.left = hand(g).length
  if (g.f === 7) g.left = 3
  if (g.f === 9) g.left = g.retinue.length
}
function flip(g, i) {
  const b = g.board[i]
  b.plot.face = b.plot.kind
  score(
    g,
    7,
    g.scenario === 'CorvidCrafting'
      ? g.players[7].items.length
      : g.board.filter((c) => c.plot?.face).length,
  )
  if (b.plot.kind === 'bomb') {
    for (const d of enemyAt(g, i, 7)) damage(g, i, d, vagabond(d) ? 3 : 80, 7)
    removeToken(b, 'plot')
    delete b.plot
  } else if (b.plot.kind === 'extortion') {
    for (const d of enemyAt(g, i, 7)) {
      const h = g.players[d].hand
      if (h.length)
        hand(g).push(...h.splice(Math.floor(random(g) * h.length), 1))
    }
  }
}
export function playExpansion(g, a, move) {
  const { i, j, kind, card, d, t, cost, office } = a
  const { f, board } = g,
    b = board[i],
    h = hand(g)
  if (kind === 'Next') return nextPhase(g)
  if (kind === 'Move' || (kind === 'Advance' && j != null)) move()
  if (kind === 'Battle' || (kind === 'Advance' && d != null)) fight(g, i, d)
  if (f === 4) {
    if (kind === 'Price') {
      g.prices[a.service] = a.cost
      g.priced.push(a.service)
      return
    }
    if (kind === 'Trade') {
      g.posts.push(g.suits[i])
      b.p.push('post')
      addWarriors(g, i, 4, 1)
      g.funds -= 2
      g.left -= 2
      score(g, 4, 2)
    } else {
      if (kind === 'Recruit') {
        g.funds--
        b.w[4]++
      }
      if (kind === 'Draw') draw(g, h)
      g.left--
    }
  } else if (f === 5) {
    if (g.stage === 'Birdsong') {
      g.acolytes -= cost
      if (kind === 'Convert') {
        b.w[d]--
        b.w[5]++
        if (d === 8 && g.lord === i && !b.w[8]) g.lord = null
      }
      if (kind === 'Sanctify') {
        removePiece(g, i, t, 5)
        score(g, 5, 1)
        b.p.push('garden')
      }
    } else {
      if (kind === 'Score') {
        drop(g, h, card)
        g.scored.push(suit(card))
        score(g, 5, a.vp)
      } else {
        reveal(g, card)
        if (kind === 'Garden') b.p.push('garden')
        if (kind === 'Recruit') b.w[5]++
        if (kind === 'Sacrifice') g.acolytes++
      }
      g.left = h.length
    }
  } else if (f === 6) {
    if (kind === 'Sway') {
      for (const c of a.cards) reveal(g, c)
      g.ministers.push({ name: a.name, rank: a.rank })
      g.swayed = true
      score(g, 6, a.rank - 1)
      return
    }
    if (office) g.used.push(office)
    else g.left--
    if (kind === 'Deploy') {
      b.w[6] += g.burrow
      g.burrow = 0
    }
    if (kind === 'Recruit') g.burrow++
    if (kind === 'Dig') {
      drop(g, h, card)
      b.p.push('tunnel')
      const n = Math.min(4, g.burrow)
      b.w[6] += n
      g.burrow -= n
    }
    if (kind === 'Build') {
      reveal(g, card)
      b.p.push(t)
    }
    if (kind === 'Minister') {
      for (const c of a.cards || []) drop(g, h, c)
      score(g, 6, a.vp)
    }
  } else if (f === 7) {
    if (kind === 'Flip') return flip(g, i)
    if (kind === 'Recruit') {
      drop(g, h, card)
      g.recruited = true
      board.forEach((b, m) => {
        if (b.city || g.suits[m] === a.s) addWarriors(g, m, 7, 1)
      })
      return
    }
    if (kind === 'Exert') {
      g.exerted = true
      g.left++
      return
    }
    if (kind === 'Plot') {
      b.w[7] -= cost
      b.p.push('plot')
      b.plot = { kind: a.plot, face: null }
      g.plotted++
    }
    if (kind === 'Trick') [b.plot, board[a.m].plot] = [board[a.m].plot, b.plot]
    g.left--
  } else if (f === 8) {
    if (kind === 'Mood') {
      g.mood = a.mood
      g.stage = 'Daylight'
      if (g.mood === 'Bitter')
        board.forEach((c, m) => {
          if (c.p.includes('mob')) addWarriors(g, m, 8, 1)
        })
      if (g.mood === 'Lavish') {
        g.hoard.pop()
        addWarriors(g, g.lord, 8, 2)
      }
      const [command, prowess] = ratStats(g)
      g.left = command + Number(g.mood === 'Grandiose')
      g.advances = prowess + Number(g.mood === 'Relentless')
      return
    }
    if (kind === 'Incite') {
      if (card) drop(g, h, card)
      b.p.push('mob')
      g.used.push('incite')
      return
    }
    if (kind === 'Build') {
      b.p.push(t)
      drop(g, h, card)
    }
    if (kind === 'Advance') g.advances--
    else g.left--
  } else if (f === 9) {
    if (kind === 'Encamp') {
      g.encamped.push(i)
      b.w[9]--
      b.p.push('station')
      b.station = a.relic
    }
    if (kind === 'Decamp') {
      g.encamped.push(i)
      removeToken(b, 'station')
      delete b.station
      addWarriors(g, i, 9, 1)
    }
    if (kind === 'Recruit') {
      g.recruitedAt.push(i)
      drop(g, h, card)
      addWarriors(g, i, 9, 2)
    }
    if (kind === 'Enlist') {
      h.splice(h.indexOf(card), 1)
      g.retinue.push({ order: a.order, card })
    }
    if (a.index != null) {
      g.retinueUsed.push(a.index)
      g.left--
      let relic
      if (kind === 'Delve') {
        relic = board[a.m].cache
        board[a.m].cache = null
        ;(b.relics ??= []).push(relic)
        g.used.push('delve' + i)
      }
      if (kind === 'Recover') {
        relic = b.relics.splice(a.m, 1)[0]
        g.recovered[a.k]++
        score(g, 9, a.vp)
      }
      if (
        relic &&
        relic.value >
          board.filter((c, m) => g.suits[i] === g.suits[m] && ruler(c) === 9)
            .length
      ) {
        const order = g.retinue[a.index]
        if (!order.card.endsWith('-retainer')) {
          discard(g, order.card)
          g.retinue.splice(a.index, 1)
          g.retinueUsed = g.retinueUsed
            .filter((x) => x !== a.index)
            .map((x) => (x > a.index ? x - 1 : x))
        }
      }
    }
  }
}
