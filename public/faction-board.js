import {
  art,
  available,
  commitments,
  count,
  human,
  leaders,
  orders,
  sites,
  title,
  traveler,
  vagabond,
} from './woodland.js'
import { prices, rewards, tracks } from './game.js'
import { oppressed, ratStats } from './expansions.js'

const suits = ['fox', 'rabbit', 'mouse']
const group = (name, body, cls = '') =>
  `<div class="matGroup ${cls}"><h3>${name}</h3>${body}</div>`
const row = (values) =>
  '<div class="matRow">' +
  values.map((v) => '<span>' + v + '</span>').join('') +
  '</div>'

// Only public information, except for the active human's own private cards.
export function factionBoard(g, f, { img, card, item, head, suitImg, tips }) {
  const p = g.players[f],
    own = g.f === f && human(g)
  const icon = (t) => img(t + 'Token', 'matToken', title(t))
  const bySuit = (t, s) =>
    g.board.reduce(
      (n, b, i) =>
        n + (g.suits[i] === s ? b.p.filter((k) => k === t).length : 0),
      0,
    )
  const cards = (list) =>
    '<div class="matCards">' + list.map(card).join('') + '</div>'
  const inventory = (list) => row(list.map(item))
  const track = (
    name,
    type,
    max,
    used = count(g, type),
    values = [],
    costs = [],
  ) => {
    const spaces = Array.from({ length: Math.max(max, used) }, (_, n) => {
      const face = n < used ? (values[n] ?? '✓') : icon(type)
      return `<div class="socket ${n < used ? 'spent' : ''}">${face}${costs.length ? '<small>' + costs[n] + '</small>' : ''}</div>`
    })
    return `<div class="matTrack"><b>${name} <small>${used}/${max}</small></b><div>${spaces.join('')}</div></div>`
  }
  const lanes = (keys, orders) =>
    '<div class="orderLanes">' +
    keys
      .map((k) =>
        group(
          k,
          orders
            .filter((c) => (c.kind || c.order) === k)
            .map((c) => {
              const fixed = ['bird-vizier', 'bird-retainer'].includes(c.card)
              return fixed
                ? suitImg('bird') +
                    '<small>' +
                    title(c.card.split('-')[1]) +
                    '</small>'
                : card(c.card)
            })
            .join(''),
        ),
      )
      .join('') +
    '</div>'
  const show = () => {
    switch (f) {
      case 0:
        return (
          group(
            'Buildings · wood cost',
            tracks
              .map((t, n) =>
                track(
                  title(t),
                  t,
                  6,
                  count(g, t),
                  rewards[n].map((x) => x + ' VP'),
                  prices,
                ),
              )
              .join(''),
            'wide',
          ) +
          group(
            'Wood on the map',
            g.board.some((b) => b.wood)
              ? row(
                  g.board.flatMap((b, i) =>
                    b.wood ? [icon('wood') + b.wood + ' · ' + sites[i]] : [],
                  ),
                )
              : 'None',
          ) +
          group(
            'Keep',
            g.board.some((b) => b.p.includes('keep'))
              ? icon('keep') +
                  sites[g.board.findIndex((b) => b.p.includes('keep'))]
              : 'Destroyed',
          )
        )
      case 1:
        return (
          group(
            'Decree · ' + (g.pickLeader ? 'Leader pending' : leaders[g.leader]),
            lanes(orders, g.pickLeader ? [] : commitments(g)),
            'wide',
          ) +
          group(
            'Roosts · evening points',
            track(
              'Roost',
              'roost',
              7,
              count(g, 'roost'),
              [0, 1, 2, 3, 4, 4, 5].map((x) => x + ' VP'),
            ),
            'wide',
          )
        )
      case 2:
        return (
          group(
            'Bases',
            row(
              suits.map(
                (s) =>
                  suitImg(s) +
                  (bySuit('base', s) ? 'Built' : icon('base_' + s)),
              ),
            ),
          ) +
          group('Officers', head(2) + ' × ' + g.officers) +
          group(
            'Sympathy',
            track(
              'Tokens',
              'sympathy',
              10,
              count(g, 'sympathy'),
              [0, 1, 1, 1, 2, 2, 3, 3, 4, 4],
            ),
            'wide',
          ) +
          group(
            'Supporters · ' + g.support.length,
            own ? cards(g.support) : 'Face down',
            'wide',
          )
        )
      case 3:
      case 10: {
        const v = traveler(g, f),
          bonus = ['tea', 'coin', 'bag']
        return (
          group(
            v.character + ' · equipment',
            row(
              bonus.map(
                (t) => item(t) + ' × ' + p.items.filter((k) => k === t).length,
              ),
            ),
          ) +
          group(
            'Satchel',
            inventory(p.items.filter((t) => !bonus.includes(t))),
          ) +
          group(
            'Damage',
            row(
              Array.from({ length: v.damaged }, () =>
                img('close', 'suit', 'Damaged'),
              ),
            ) +
              v.damaged +
              ' of ' +
              p.items.length +
              ' items damaged',
          ) +
          group('Quests', row(suits.map((s, i) => suitImg(s) + v.quests[i]))) +
          group(
            'Relationships',
            row(
              g.seats
                .filter((n) => !vagabond(n))
                .map(
                  (n) =>
                    head(n) +
                    (v.partner === n
                      ? 'Coalition'
                      : v.relations[n] < 0
                        ? 'Hostile'
                        : v.relations[n] === 0
                          ? 'Neutral'
                          : 'Aid ' + v.relations[n]),
                ),
            ),
            'wide',
          )
        )
      }
      case 4:
        return (
          group(
            'Trading posts',
            suits
              .map((s) =>
                track(
                  suitImg(s),
                  'post',
                  3,
                  g.posts.filter((t) => t === s).length,
                ),
              )
              .join(''),
          ) +
          group(
            'Service prices',
            row(Object.entries(g.prices).map(([k, v]) => k + ' × ' + v)),
          ) +
          group('Funds', icon('funds') + g.funds) +
          group(
            'Payments',
            row(
              g.payments.flatMap((n, i) => (n ? [head(i) + ' × ' + n] : [])),
            ) + (g.payments.some(Boolean) ? '' : 'None'),
          ) +
          group('Cards for sale', cards(p.hand), 'wide')
        )
      case 5:
        return (
          group(
            'Gardens',
            suits
              .map((s) => track(suitImg(s), 'garden', 5, bySuit('garden', s)))
              .join(''),
          ) +
          group(
            'Lost souls',
            row(suits.map((s) => suitImg(s) + g.lostSouls[s])) +
              '<p>' +
              suitImg(g.outcast) +
              (g.hated ? 'Hated' : 'Outcast') +
              '</p>' +
              head(f) +
              g.acolytes +
              ' acolytes',
          )
        )
      case 6:
        return (
          group(
            'Duchy · ' + g.burrow + ' in the Burrow',
            ['citadel', 'market', 'tunnel']
              .map((t) => track(title(t), t, 3))
              .join(''),
          ) +
          group(
            'Ministers',
            [2, 3, 4]
              .map(
                (rank) =>
                  '<p>' +
                  ['Squires', 'Nobles', 'Lords'][rank - 2] +
                  ' · ' +
                  g.lostCrowns[rank] +
                  ' crowns lost</p>' +
                  row(
                    g.ministers
                      .filter((m) => m.rank === rank)
                      .map((m) => m.name),
                  ),
              )
              .join(''),
          )
        )
      case 7:
        return (
          group(
            'Plots',
            own
              ? ['bomb', 'snare', 'raid', 'extortion']
                  .map((t) =>
                    track(
                      title(t),
                      t,
                      2,
                      g.board.filter((b) => b.plot?.kind === t).length,
                    ),
                  )
                  .join('')
              : track('Plots', 'plot', 8),
          ) +
          group(
            'In the woodland',
            row(
              g.board.flatMap((b, i) =>
                b.plot
                  ? [
                      icon(b.plot.face || (own ? b.plot.kind : 'plot')) +
                        sites[i],
                    ]
                  : [],
              ),
            ),
          )
        )
      case 8: {
        const [command, prowess] = ratStats(g)
        const leads = (t) => ['boot', 'bag', 'coin'].includes(t)
        return (
          group(
            'Warlord · ' + (g.mood || 'No mood'),
            icon('warlord') +
              (sites[g.lord] || 'Defeated') +
              ' · ' +
              oppressed(g) +
              ' oppressed',
          ) +
          group('Strongholds', track('Built', 'stronghold', 6)) +
          group('Command · ' + command, inventory(g.hoard.filter(leads))) +
          group(
            'Prowess · ' + prowess,
            inventory(g.hoard.filter((t) => !leads(t))),
          )
        )
      }
      case 9:
        return (
          group(
            'Retinue',
            lanes(['Move', 'Delve', 'Recover'], g.retinue),
            'wide',
          ) +
          group(
            'Waystations',
            track('Built', 'station', 3) +
              row(
                g.board.flatMap((b, i) =>
                  b.station ? [icon(b.station) + sites[i]] : [],
                ),
              ),
          ) +
          group(
            'Recovered relics',
            row(
              ['tablet', 'figure', 'jewelry'].map(
                (t, i) => icon(t) + ' × ' + g.recovered[i],
              ),
            ),
          )
        )
    }
  }
  const identity = vagabond(f) ? traveler(g, f).character : null
  const hero = identity && identity !== 'Classic' ? 'v' + identity : art[f]
  return `<div class="matBanner">${img(hero)}<div><h3>${p.vp} / ${g.goal} VP · ${p.hand.length} cards</h3>${vagabond(f) ? identity : head(f) + Math.max(0, available(g, f)) + ' warriors in supply'}<p>${tips[f]}</p></div></div>
 <div class="matGrid">${show()}
 ${g.f === f && [5, 6].includes(f) && g.revealed?.length ? group('Revealed cards', cards(g.revealed), 'wide') : ''}
 ${g.bots?.[f] && g.f === f && g.order ? group('Order card', cards([g.order])) : ''}
 ${vagabond(f) || f === 8 ? '' : group('Crafted items', p.items.length ? inventory(p.items) : 'None')}
 ${group('Crafted powers', p.effects.length ? cards(p.effects) : 'None')}
 ${own && f !== 4 && p.hand.length ? group('Your hand', cards(p.hand), 'wide') : ''}
 </div>`
}
