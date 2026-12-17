import {
  hand,
  has,
  match,
  matches,
  suit,
  short,
  sites,
  title,
  cardName,
} from './woodland.js'

// Keep each concrete action for resolution. Only the action menu combines
// alternatives that differ by the card, its cost or its scoring effects.
function source(a) {
  if (a.card) return 'card'
  if (a.pay?.length) return 'support'
  if (a.cards?.length) return a.kind === 'Sway' ? 'sway' : 'banker'
  if (a.quest) return 'quest'
  if (a.take) return 'take'
  if (a.dredge) return 'dredge'
  if (a.key === 'saboteurs') return 't'
}

export function groupActions(actions) {
  const groups = [],
    byTarget = new Map()
  for (const a of actions) {
    const field = source(a)
    if (!field) {
      groups.push({ first: a })
      continue
    }
    const id = JSON.stringify([
      field,
      a.kind,
      a.i,
      a.j,
      a.d,
      a.id,
      a.key,
      a.office,
      a.order,
      a.guess,
      a.pass,
      a.slot,
      a.name,
      a.s,
      a.reward,
      field === 't' ? null : a.t,
    ])
    if (!byTarget.has(id)) {
      const group = { field, first: a, actions: [] }
      groups.push(group)
      byTarget.set(id, group)
    }
    byTarget.get(id).actions.push(a)
  }
  return groups
}

export function targetLabel({ first: a, field }) {
  if (!field) return a.label
  if (field === 'banker') return 'Banker · discard one suit'
  if (field === 'quest') return a.reward
  if (field === 't') return 'Saboteurs · ' + short[a.d]
  if (a.key === 'fox_informants')
    return 'Fox Informants · Take an ambush instead of drawing'
  if (field === 'take')
    return (a.id ? title(a.id) + ' · ' : '') + 'Recover from discard'
  if (field === 'dredge') return sites[a.j] + ' · Recover from discard'
  if (field !== 'card') return a.label
  if (['Craft', 'Score', 'Dominance'].includes(a.kind)) return ''
  if (a.kind === 'Market') return 'Exchange for card ' + (a.slot + 1)
  const parts = a.label.split(' · ').filter((p) => p !== cardName(a.card))
  if (a.i != null && !a.label.includes(sites[a.i])) parts.unshift(sites[a.i])
  return parts.join(' · ')
}

// Match non-birds first so wild cards never take a required clearing.
function fitsSway(g, cards) {
  const places = g.board.flatMap((b, i) => (has(b, 6) ? [g.suits[i]] : []))
  return [...cards]
    .sort((a, b) => Number(suit(a) === 'bird') - Number(suit(b) === 'bird'))
    .every((c) => {
      const index = places.findIndex((s) => match(c, s))
      if (index < 0) return false
      places.splice(index, 1)
      return true
    })
}

export function cardPicker(g, group) {
  const { field, first: a, actions } = group
  const training = a.kind === 'Train' && g.scenario === 'Statehood'
  const count = training
    ? g.tier
      ? 3
      : 2
    : field === 'support'
      ? a.pay.length
      : field === 'sway'
        ? a.rank
        : 1
  const choices = []
  const verb = field === 'support' ? 'supporter' : 'card'
  const prompt =
    'Choose ' +
    (count === 1 ? 'a' : count) +
    ' ' +
    verb +
    (count === 1 ? '' : 's')
  if (field === 'support' || field === 'sway' || training) {
    function trainingAction(cards) {
      for (const action of actions) {
        const extra = cards.slice(),
          i = extra.indexOf(action.card)
        if (i < 0) continue
        extra.splice(i, 1)
        if (extra.every((c) => matches(g, 3, c))) return { ...action, extra }
      }
    }
    // Use positions, not card names, so identical copies can be spent together.
    const pool = field === 'support' ? g.support : hand(g)
    function legal(cards) {
      if (field === 'sway') return fitsSway(g, cards)
      if (field === 'support') return cards.every((c) => matches(g, a.i, c))
      return (
        !!trainingAction(cards) ||
        (cards.length < count && cards.every((c) => matches(g, 3, c)))
      )
    }
    for (const c of pool) if (legal([c])) choices.push({ cards: [c] })
    return {
      prompt,
      count,
      choices,
      legal,
      resolve(cards) {
        if (field === 'sway') return { ...a, cards }
        if (field === 'support') return { ...a, pay: cards }
        return trainingAction(cards)
      },
    }
  }
  for (const action of actions) {
    const cards = field === 'banker' ? action.cards : [action[field]]
    const note =
      field === 'banker' || action.kind === 'Score' || action.kind === 'Craft'
        ? action.vp
          ? '+' + action.vp + ' VP'
          : ''
        : action.improvise
          ? 'Damage 1'
          : action.kind === 'Dominance'
            ? action.label
            : ''
    choices.push({ cards, note, action })
  }
  return {
    prompt: field === 'banker' ? 'Choose a suit to discard' : prompt,
    count,
    choices,
  }
}
