import { heroic } from './challenges.js'
import {
  vagabond,
  traveler,
  hand,
  suit,
  type,
  cardName,
  title,
  draw,
  drop,
  damage,
  has,
  sites,
  matches,
  score,
  fight,
  effect,
  spend,
  military,
  short,
  available,
  canPlace,
  ruler,
  random,
} from './woodland.js'
import { deck } from './deck.js'
import { sample } from './maps.js'
import { assign, setupHires, syncHires } from './hirelings.js'

export const characters = {
  Thief: ['boot sword torch tea', 'Steal a random card from a neighbor.'],
  Tinker: ['boot hammer bag torch', 'Retrieve a matching discard.'],
  Ranger: [
    'boot sword crossbow torch',
    'Repair three items and end your turn.',
  ],
  Arbiter: [
    'boot sword sword torch',
    'Aid a defender in your clearing with your swords for a point.',
  ],
  Scoundrel: [
    'boot boot crossbow torch',
    'Spend the torch to scorch one clearing permanently.',
  ],
  Vagrant: ['boot coin torch', 'Provoke a battle between two other factions.'],
  Adventurer: ['boot hammer torch', 'Damage an item to improvise a quest.'],
  Harrier: ['sword crossbow coin torch', 'Glide to any clearing.'],
  Ronin: ['boot boot sword torch', 'Deal an extra hit with your sword.'],
}
const questNames = [
  'fox-errand',
  'fox-fundraising',
  'fox-give_a_speech',
  'fox-logisitics_help',
  'fox-repair_a_shed',
  'mouse-escort',
  'mouse-expel_bandits',
  'mouse-fend_off_a_bear',
  'mouse-guard_duty',
  'mouse-logistics_help',
  'rabbit-errand',
  'rabbit-expel_bandits',
  'rabbit-fend_off_a_bear',
  'rabbit-give_a_speech',
  'rabbit-guard_duty',
]
export const powers = {
  boat_builders: ['rabbit', 'Treat rivers as paths.'],
  charm_offensive: ['rabbit', 'Draw a card and give a rival one point.'],
  coffin_makers: [
    'rabbit rabbit',
    'Gain one point per five fallen warriors at dawn.',
  ],
  corvid_planners: ['bird', 'Move without needing rule.'],
  eyrie_emigre: ['fox rabbit', 'Move and then battle at your destination.'],
  false_orders: ['mouse', 'Discard to force half an enemy army down a path.'],
  fox_informants: ['fox', 'Exchange evening draws for a discarded ambush.'],
  fox_partisans: ['fox', 'Hit harder here and discard other suits.'],
  league_of_adventurous_mice: ['mouse', 'Use an item to move or battle.'],
  master_engravers: ['mouse mouse', 'Earn an extra point per item crafted.'],
  mouse_partisans: ['mouse', 'Hit harder here and discard other suits.'],
  murine_broker: ['mouse', 'Draw when a rival crafts an item.'],
  propaganda_bureau: [
    'mouse mouse',
    'Discard to replace a matching enemy warrior.',
  ],
  rabbit_partisans: ['rabbit', 'Hit harder here and discard other suits.'],
  saboteurs: ['bird', 'Discard to destroy a crafted power.'],
  soup_kitchens: ['bird', 'Tokens count twice for rule.'],
  swap_meet: ['rabbit', 'Trade a hand card for a random rival card.'],
  tunnels: ['fox', 'Move between clearings with your buildings or tokens.'],
}
const dominance = ['bird', 'fox', 'mouse', 'rabbit'].map(
  (s) => s + '-dominance',
)
const alternates = Object.entries(powers).map(([name, [cost]], i) => [
  ['fox', 'rabbit', 'mouse', 'bird'][i % 4] + '-' + name,
  cost.split(' '),
])
export const costs = Object.fromEntries([
  ...deck,
  ...alternates,
  ...dominance.map((k) => [k, []]),
])
export function prepareDeck(g, c, items) {
  g.secondChoice = c.secondChoice ?? null
  g.character = c.character || 'Classic'
  g.difficulty = c.difficulty || 'Normal'
  g.tier = c.tier || 0
  g.scenario = c.scenario || ''
  g.alt = !!c.alt
  g.dominance = !!c.dominance
  if (g.alt)
    g.deck = [
      ...g.deck.filter((k) => items[type(k)] || type(k) === 'ambush'),
      ...alternates.flatMap(([k], i) => (i < 6 ? [k, k] : [k])),
    ]
  if (g.dominance) g.deck.push(...dominance)
  if (g.scenario === 'FairFight')
    g.deck = g.deck.filter((k) => type(k) !== 'ambush')
  if (g.scenario === 'Scrappy')
    g.deck = g.deck
      .filter((k) => type(k) !== 'armorers')
      .flatMap((k) =>
        ['sappers', 'brutal_tactics', 'command_warren'].includes(type(k))
          ? [k, k]
          : [k],
      )
  if (g.scenario === 'WinterTinkerTown') {
    g.deck = g.deck.filter((k) => items[type(k)])
    for (const k in g.stock) g.stock[k] = 100
  }
}
export function setupExtra(g, items) {
  const { scenario: s, players: p, board: b } = g
  if (g.seats.includes(10)) {
    if (g.character === 'Classic') g.character = 'Thief'
    let other = g.secondChoice
    if (!characters[other] || other === g.character)
      other = g.character === 'Ranger' ? 'Tinker' : 'Ranger'
    g.second = {
      character: other,
      damaged: 0,
      relations: p.map(() => 0),
      quests: [0, 0, 0],
    }
    p[10].items = characters[other][0].split(' ')
    b[11].w[10] = 1
    const pool = [
      'sword',
      'bag',
      'hammer',
      'boot',
      'sword',
      'bag',
      'hammer',
      'boot',
    ]
    for (const c of b)
      if (c.ruin) {
        c.ruin = sample(g, pool)
        c.extraRuin = sample(g, pool)
      }
  }
  if (g.seats.includes(3) && characters[g.character]) {
    p[3].items = characters[g.character][0].split(' ')
    const pool = questNames.slice()
    g.questDeck = questNames.map(() => sample(g, pool))
  }
  if (s === 'AssemblyLine')
    for (const d of g.seats.slice(1)) p[d].vp = [10, 15, 25][g.tier]
  if (
    ['WinWin', 'Domination'].includes(s) &&
    !hand(g).some((k) => type(k) === 'dominance')
  ) {
    const i = g.deck.findIndex((k) => type(k) === 'dominance')
    if (i >= 0) hand(g).push(...g.deck.splice(i, 1))
  }
  if (g.tier) {
    if (
      (!heroic[s] && g.tier === 1) ||
      [
        'Medic',
        'WinterTinkerTown',
        'LongGame',
        'GoneFishing',
        'AngryOtters',
      ].includes(s)
    )
      for (const d of g.seats.slice(1))
        p[d].vp = ['GoneFishing', 'AngryOtters'].includes(s)
          ? 3
          : g.tier === 2
            ? 10
            : 5
    if (s === 'CastleSiege' && g.tier === 2) b[0].w[0] += 3
    if (s === 'WinterDelivery') b[2].w[1] = 2
    if (s === 'WinterWarriors') g.deck.push(...g.support.splice(0))
    if (s === 'Medic' || s === 'Scrappy')
      for (const d of g.seats.slice(1)) p[d].effects.push('bird-brutal_tactics')
    if (s === 'DredgingTheLake') g.deck.push(...hand(g).splice(0))
    if (s === 'WinWin')
      for (const k of [...hand(g)])
        if (type(k) !== 'dominance') drop(g, hand(g), k)
  }
  if (s === 'Builder' || s === 'WinterWork') {
    for (const [i, c] of b.entries()) {
      if (s === 'Builder') c.w[0] = Number([0, 4, 8].includes(i))
      c.p = c.p.map((t) =>
        ['sawmill', 'workshop', 'recruiter'].includes(t)
          ? s === 'Builder'
            ? 'sawmill'
            : 'workshop'
          : t,
      )
    }
  }
  if (s === 'Statehood' || s === 'WinterWarriors') {
    b[3].w[2] = s === 'Statehood' ? 1 : 3
    g.officers = 1
    if (s === 'Statehood') b[3].p.push('base')
  }
  if (s === 'AngryOtters' && !g.tier) {
    p[4].effects.push('bird-brutal_tactics')
  }
  if (s === 'CorvidCrafting')
    for (const [n, k] of hand(g).entries()) {
      if (items[type(k)]) continue
      const idx = g.deck.findIndex((c) => items[type(c)])
      ;[g.deck[idx], hand(g)[n]] = [k, g.deck[idx]]
    }
  if (s === 'CoalitionBusting') {
    g.hirelings.length = 1
    assign(g, g.hirelings[0], g.f, true)
    g.claimed = 3
    g.team = g.seats.slice(1)
  }
  if (s === 'MercenaryMayhem') {
    const original = g.hirelings
    setupHires(g, { hires: [7, 8, 9], side: 'promoted' })
    g.hirelings = [...original, g.hirelings[0]]
    assign(g, g.hirelings[3], 0, true)
    g.claimed = 3
  }
  if (s === 'Branches') g.forests = b.map(() => b[0].w.map(() => 0))
}
export function dawn(g) {
  const { scenario: s, f, board, players } = g,
    p = players[f]
  if (effect(g, f, 'coffin_makers')) {
    score(g, f, Math.floor((g.fallen || 0) / 5))
    g.fallen = 0
  }
  if (p.dom) {
    const wins =
      p.dom === 'bird'
        ? [
            [0, 2],
            [1, 3],
          ].some((pair) => pair.every((i) => ruler(board[i]) === f))
        : board.filter(
            (b, i) => ruler(b) === f && (b.city || g.suits[i] === p.dom),
          ).length >= 3
    if (wins) g.winner = f
  }
  if (s === 'RestlessSouls' && f === 5 && g.round > 1 && g.discard.length) {
    const h = g.discard.splice(-7)
    for (const k of [...hand(g)]) drop(g, hand(g), k)
    hand(g).push(...h)
  }
  if (s === 'WinterDelivery') {
    if (f === 1) for (const b of board) b.egg = !b.w[1] && random(g) < 0.4
    else {
      const b = board.find((c) => c.egg && has(c, f))
      if (b) {
        b.egg = false
        score(g, f, 1)
      }
    }
  }
  if (s === 'GoneFishing') g.fish = []
  if (s === 'Temperamental' && f === 8) rollMood(g)
  if (s === 'MercenaryMayhem' && f === 6) {
    for (const h of g.hirelings.slice(0, 3)) {
      h.controller = null
      h.turns = 0
    }
    syncHires(g)
  }
}
function rollMood(g) {
  const choices = [
    'Wrathful',
    'Stubborn',
    'Rowdy',
    'Jubilant',
    'Relentless',
    'Grandiose',
    'Bitter',
  ].filter((x) => x !== g.mood && x !== g.forcedMood)
  g.forcedMood = sample(g, choices)
}
export function extras(g, add) {
  const { board, f, players, scenario: s } = g,
    role = traveler(g, f).character,
    h = hand(g)
  if (s === 'NoLords' && !g.lordChosen)
    for (const name of g.tier
      ? ['Marshal', 'Captain', 'Foremole']
      : ['Baron of Dirt', 'Earl of Stone', 'Duchess of Mud'])
      add('Lord', name, { name }, 30)
  if (s === 'MercenaryMayhem' && f === 6 && !g.used.includes('Contract'))
    for (const a of g.hirelings.slice(0, 3))
      add('Contract', title(a.id), { id: a.id }, 30)
  if (
    s === 'Temperamental' &&
    f === 8 &&
    g.stage === 'Birdsong' &&
    !g.used.includes('Reroll')
  )
    add('Reroll', 'Roll a different mood', {}, 1)
  if (g.stage !== 'Daylight') return
  if (s === 'Branches' && !g.used.includes('Forest'))
    board.forEach((b, i) => {
      const n = g.forests[i][f]
      if (b.w[f]) add('Forest', 'Enter woods by ' + sites[i], { i }, 3)
      if (n) {
        for (const to of [i, ...g.links[i]])
          add('Forest', 'Return to ' + sites[to], { i, to }, 1)
        for (const d of g.seats)
          if (d !== f && g.forests[i][d])
            add('Forest', 'Fight ' + short[d], { i, d }, 4)
      }
    })
  if (
    g.dominance &&
    players[f].vp >= 10 &&
    !players[f].dom &&
    !(vagabond(f) && traveler(g, f).partner != null)
  ) {
    for (const card of h)
      if (type(card) === 'dominance') {
        if (vagabond(f)) {
          const rivals = g.seats.filter((d) => !vagabond(d))
          for (const d of rivals)
            if (players[d].vp === Math.min(...rivals.map((n) => players[n].vp)))
              add(
                'Coalition',
                'Join ' + short[d],
                { card, d },
                s === 'WinWin' ? 50 : -2,
              )
        } else
          add(
            'Dominance',
            title(suit(card)) +
              ' · ' +
              (suit(card) === 'bird'
                ? 'Opposite corners'
                : 'Rule three matching clearings'),
            { card },
            s === 'Domination' ? 50 : -2,
          )
      }
  }
  if (vagabond(f) && g.left > 0 && characters[role]) {
    const i = board.findIndex((b) => b.w[f]),
      b = board[i],
      rivals = g.seats.filter((d) => !vagabond(d) && has(b, d))
    if (!g.used.includes('Special')) {
      const special = (l, data = {}, w = 4) =>
        add('Special', role + ' · ' + l, { i, ...data }, w)
      if (role === 'Thief')
        for (const d of rivals)
          if (players[d].hand.length) special('Steal from ' + short[d], { d })
      if (role === 'Tinker')
        for (const take of new Set(g.discard))
          if (matches(g, i, take))
            special('Recover ' + cardName(take), { take })
      if (
        role === 'Scoundrel' &&
        players[f].items.includes('torch') &&
        !b.p.includes('keep')
      )
        special('Scorch ' + sites[i], {}, rivals.length >= 2 ? 8 : -1)
      if (role === 'Harrier')
        board.forEach((c, j) => {
          if (j !== i && !c.scorched)
            special('Glide to ' + sites[j], { j, max: 1 })
        })
      if (role === 'Ranger' && traveler(g, f).damaged)
        special('Repair three and rest', {}, 8)
      if (role === 'Vagrant')
        for (const x of rivals)
          if (b.w[x])
            for (const d of rivals)
              if (x !== d) special(short[x] + ' attacks ' + short[d], { d, x })
    }
    if (!(g.tier && s === 'WinterTinkerTown'))
      for (const quest of g.questDeck.slice(0, 3)) {
        const improvise = !matches(g, i, quest)
        if (
          improvise &&
          (role !== 'Adventurer' ||
            traveler(g, f).damaged >= players[f].items.length ||
            g.used.includes('improvise'))
        )
          continue
        if (g.left < 2) continue
        for (const reward of ['Points', 'Draw 2'])
          add(
            'Journey',
            cardName(quest) + ' · ' + reward + (improvise ? ' · Damage 1' : ''),
            { quest, reward, i, improvise },
            reward === 'Points' ? 11 : 2,
          )
      }
  }
  if (!g.alt) return
  for (const c of players[f].effects) {
    const key = type(c)
    if (g.used.includes(key)) continue
    const use = (l, data = {}, w = 3) =>
      add('Ability', cardName(c) + ' · ' + l, { key, ...data }, w)
    if (key === 'fox_informants' && g.discard.some((k) => type(k) === 'ambush'))
      use('Take an ambush instead of drawing', {}, 0)
    if (
      key === 'eyrie_emigre' ||
      (key === 'league_of_adventurous_mice' && players[f].items.length)
    )
      for (const kind of key === 'eyrie_emigre' ? ['Move'] : ['Move', 'Battle'])
        military(g, (_, l, a) => use(l, a), kind)
    for (const d of g.seats)
      if (d !== f) {
        const enemy = players[d]
        if (key === 'charm_offensive')
          use('Draw and reward ' + short[d], { d }, 1)
        if (key === 'saboteurs')
          for (const t of enemy.effects) use('Remove ' + cardName(t), { t, d })
        if (key === 'swap_meet' && enemy.hand.length)
          for (const card of new Set(h))
            use('Trade with ' + short[d], { d, card })
        if (vagabond(d)) continue
        if (key === 'false_orders' || key === 'propaganda_bureau')
          board.forEach((b, i) => {
            if (!b.w[d] || b.shield === d) return
            if (key === 'false_orders')
              for (const to of g.links[i])
                if (!board[to].scorched)
                  use(short[d] + ' → ' + sites[to], { d, i, to })
            if (
              key === 'propaganda_bureau' &&
              !vagabond(f) &&
              available(g, f) > 0 &&
              canPlace(b, f)
            )
              for (const card of new Set(h))
                if (matches(g, i, card))
                  use('Convert ' + short[d] + ' · ' + sites[i], { card, i, d })
          })
      }
  }
}
export function playExtra(g, a, move, finish) {
  const { key, kind, i, j, d, card, to } = a,
    { board, players, f } = g,
    role = traveler(g, f).character,
    h = hand(g),
    b = board[i]
  if (kind === 'Contract')
    assign(
      g,
      g.hirelings.find((x) => x.id === a.id),
      f,
      true,
    )
  else if (kind === 'Reroll') rollMood(g)
  else if (kind === 'Lord') {
    g.ministers.push({ name: a.name, rank: g.tier ? 2 : 4 })
    g.lordChosen = true
  } else if (kind === 'Forest') {
    if (d != null) g.forests[i][d]--
    else if (to != null) {
      board[to].w[f]++
      g.forests[i][f]--
    } else {
      b.w[f]--
      g.forests[i][f]++
    }
  } else if (kind === 'Dominance' || kind === 'Coalition') {
    h.splice(h.indexOf(card), 1)
    players[f].declaration = card
    if (vagabond(f)) traveler(g, f).partner = d
    else players[f].dom = suit(card)
  } else if (kind === 'Journey') {
    g.questDeck.splice(g.questDeck.indexOf(a.quest), 1)
    const n = ++traveler(g, f).quests[
      ['fox', 'rabbit', 'mouse'].indexOf(suit(a.quest))
    ]
    if (a.reward === 'Points') score(g, f, n)
    else draw(g, h, 2)
    if (a.improvise) {
      traveler(g, f).damaged++
      g.used.push('improvise')
    }
    g.left -= 2
  } else if (kind === 'Special') {
    g.left--
    if (role === 'Ranger') {
      traveler(g, f).damaged = Math.max(0, traveler(g, f).damaged - 3)
      finish(g)
      return true
    }
    if (role === 'Thief') h.push(sample(g, players[d].hand))
    if (role === 'Harrier') move()
    if (role === 'Tinker')
      h.push(...g.discard.splice(g.discard.lastIndexOf(a.take), 1))
    if (role === 'Scoundrel') {
      players[f].items.splice(players[f].items.indexOf('torch'), 1)
      for (const other of g.seats)
        if (other !== f && has(b, other))
          damage(g, i, other, vagabond(other) ? 3 : 80, f)
      b.scorched = true
    }
    if (role === 'Vagrant') {
      const old = players[a.x].vp
      g.f = a.x
      fight(g, i, d)
      g.f = f
      const gain = Math.max(0, players[a.x].vp - old)
      players[a.x].vp -= gain
      if (g.winner === a.x) g.winner = null
      score(g, f, gain)
    }
  } else if (kind === 'Ability') {
    if (key === 'fox_informants') {
      g.informant = true
      h.push(
        ...g.discard.splice(
          g.discard.findIndex((k) => type(k) === 'ambush'),
          1,
        ),
      )
    }
    if (key === 'charm_offensive') {
      draw(g, h)
      score(g, d, 1)
    }
    if (key === 'saboteurs') {
      spend(g, f, key)
      drop(g, players[d].effects, a.t)
    }
    if (key === 'swap_meet') {
      const e = players[d].hand
      const give = h.splice(h.indexOf(card), 1)[0]
      h.push(sample(g, e))
      e.push(give)
    }
    if (key === 'false_orders') {
      const n = Math.ceil(b.w[d] / 2)
      board[to].w[d] += n
      b.w[d] -= n
      if (d === 8 && g.lord === i) g.lord = to
      spend(g, f, key)
    }
    if (key === 'propaganda_bureau') {
      drop(g, h, card)
      damage(g, i, d, 1, f)
      b.w[f]++
    }
    if (j != null) move()
    if (key === 'eyrie_emigre') {
      const foe = g.seats.find((x) => x !== f && has(board[j], x))
      if (foe != null && board[j].w[f]) fight(g, j, foe)
      else spend(g, f, key)
    }
    if (key === 'league_of_adventurous_mice' && d != null) fight(g, i, d)
  } else return false
  g.used.push(key || kind)
  return true
}
