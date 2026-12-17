import { printedVP } from './deck.js'
import {
  draw,
  drop,
  hand,
  score,
  available,
  canPlace,
  has,
  damage,
  cardName,
  suit,
  type,
  log,
  count,
  matches,
} from './woodland.js'

export const bots = [
  [
    'Mechanical Marquise',
    'MechanicalMarquise',
    ['Iron Will', 'Hospitals', 'Fortified', 'Blitz'],
  ],
  [
    'Electric Eyrie',
    'ElectricEyrie',
    ['War Tax', 'Swoop', 'Relentless', 'Nobility'],
  ],
  [
    'Automated Alliance',
    'AutomatedAlliance',
    ['Informants', 'Popularity', 'Veterans', 'Wildfire'],
  ],
  [
    'Vagabot',
    'Vagabot_Head',
    ['Marksman', 'Helper', 'Berserker', 'Adventurer'],
  ],
]
export function clockSetup(g, c) {
  g.bots = {}
  for (const f of g.seats)
    if (!g.players[f].human && bots[f] && c.bots?.[f]) g.bots[f] = c.bots[f]
}
export function clockBegin(g, items) {
  const f = g.f,
    bot = g.bots?.[f]
  if (!bot) return
  const cards = []
  draw(g, cards)
  g.order = cards[0] || null
  if (!g.order) return
  log(g, bots[f][0] + ' · ' + suit(g.order) + ' · ' + cardName(g.order))
  const item = items[type(g.order)]
  if (
    item &&
    g.stock[item] &&
    !(g.forge?.includes(item) && g.stock[item] === 1)
  ) {
    g.stock[item]--
    g.players[f].items.push(item)
    score(g, f, printedVP[item])
  }
  if (bot.level === 'Nightmare') draw(g, hand(g))
}
export function clockEnd(g) {
  const f = g.f,
    bot = g.bots?.[f]
  if (!bot) return
  if (g.order) drop(g, [g.order], g.order)
  g.order = null
  if (bot.traits.includes('Swoop')) {
    const b = g.board.find((c) => !has(c, f) && canPlace(c, f))
    if (b) b.w[f] += Math.min(2, available(g, f))
  }
  if (bot.traits.includes('Relentless'))
    g.board.forEach((b, i) => {
      if (b.w[f])
        for (const d of g.seats)
          if (d !== f && !b.w[d] && has(b, d)) damage(g, i, d, 80, f)
    })
  if (bot.traits.includes('Wildfire') && count(g, 'sympathy') < 10) {
    const b = g.board.find((c) => canPlace(c, f) && !c.p.includes('sympathy'))
    if (b) b.p.push('sympathy')
  }
  if (bot.traits.includes('Berserker')) g.damaged = Math.max(0, g.damaged - 1)
  if (
    bot.level === 'Nightmare' ||
    (bot.level === 'Challenging' && g.round % 2 === 0)
  )
    score(g, f, 1)
}
export function clockChoose(g, options) {
  const { f, order } = g
  const bot = g.bots[f],
    ordered = order ? suit(order) : 'bird'
  const rank = (a) => {
    if (a.kind === 'Craft') return -100
    let n = a.weight
    if (a.i != null && (!order || matches(g, a.i, order))) n += 2
    if (a.card && suit(a.card) === ordered) n += 1
    if (a.kind === 'Battle' && bot.traits.includes('Berserker'))
      n += g.board[a.i].w.reduce((s, v) => s + v, 0)
    if (
      ['Quest', 'Journey'].includes(a.kind) &&
      bot.traits.includes('Adventurer')
    )
      n += 7
    if (a.i != null) n -= (a.i + 1) / 100
    if (a.d != null) n -= a.d / 1000
    if (bot.level === 'Easy' && a.kind === 'End' && g.left === 1) n += 6
    return n
  }
  return options.reduce((a, b) => (rank(a) >= rank(b) ? a : b))
}
