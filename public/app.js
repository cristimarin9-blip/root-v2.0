import { groupActions, cardPicker, targetLabel } from './card-choice.js'
import { battlePanel, runBattle } from './combat.js'
import { fitMap, mapZoom } from './map-zoom.js'
import {
  layout,
  place,
  mountain,
  passCenter,
  animatePieces,
  mapFeatures,
  itemSpaces,
} from './tabletop.js'
import { factionBoard } from './faction-board.js'
import { installZoom, clearZoom } from './zoom.js'
import { bots } from './clockwork.js'
import {
  draftPool,
  start,
  actions,
  play,
  choose,
  factions,
  short,
  art,
  sites,
  suit,
  cardName,
  title,
  count,
  wood,
  ruler,
  hand,
  human,
  leaders,
  commitments,
} from './game.js'
import { vagabond, traveler, isBuilding, free, owner } from './woodland.js'
import { maps, landmarks, label, restoreMap } from './maps.js'
import { pairs, hireText, eligiblePairs } from './hirelings.js'
import {
  challenges,
  preset,
  levels,
  modifier,
  legendary,
} from './challenges.js'
import { characters, powers } from './extras.js'
import { oppressed } from './expansions.js'

const app = document.querySelector('#app'),
  popup = document.querySelector('#popup')
const img = (id, cls = '', alt = '') =>
  `<img class="${cls}" src="art/${id}.webp" alt="${alt}" draggable="false">`
const btn = (id, label, cls = '', attrs = '') =>
  `<button data-id="${id}" class="${cls}" ${attrs}>${label}</button>`
const icon = (id, asset, label) =>
  btn(id, img(asset), 'icon', `aria-label="${label}" title="${label}"`)
const stripe = (id, label, bg = 'solo') => btn(id, label, 'stripe ' + bg)
const head = (f) => img('head' + f, 'head', short[f])
const suitImg = (s) => img('suit-' + s, 'suit', s)
const card = (k) => {
  const id = k.split('-')[1],
    info = powers[id]
  if (!info) return img(k, 'card', cardName(k))
  return (
    '<span class="ecard card">' +
    suitImg(suit(k)) +
    img('crd_CraftedCard_' + id, 'powericon') +
    '<b>' +
    cardName(k) +
    '</b><span>' +
    info[1] +
    '</span><small>' +
    info[0].split(' ').map(suitImg).join('') +
    '</small></span>'
  )
}
const read = (key, def) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? def
  } catch {
    return def
  }
}
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
const key = 'root.match.2'
let g = restoreMap(read(key, null)),
  prefs = read('root.settings', { music: 30, sound: 60, fast: false })
let screen,
  solo,
  config,
  options = [],
  filter = {},
  history = [],
  timer,
  music,
  musicName,
  saved = true
function sound(name) {
  if (!prefs.sound) return
  const fx = new Audio('audio/' + name + '.mp3')
  fx.volume = prefs.sound / 100
  fx.play().catch(() => {})
  return fx
}
function track() {
  const name =
    screen === 'board'
      ? g.winner === null
        ? 'playmatloop'
        : 'winning'
      : 'menuloop'
  if (musicName !== name) {
    music?.pause()
    musicName = name
    music = new Audio('audio/music-' + name + '.mp3')
    music.loop = name !== 'winning'
  }
  music.volume = prefs.music / 100
  if (prefs.music && music.paused) music.play().catch(() => {})
  if (!prefs.music) music.pause()
}
function modal(name, content, cls = '') {
  clearZoom()
  clearTimeout(timer)
  popup.className = cls
  popup.innerHTML = `<div class="modal-head"><h2>${name}</h2>${icon('close', 'close', 'Close')}</div>${content}`
  if (!popup.open) popup.showModal()
  popup.scrollTop = 0
}
function home() {
  clearTimeout(timer)
  screen = 'home'
  popup.close()
  const resume = g && g.winner === null
  app.innerHTML = `<section class="home">
 <div class="cast" aria-hidden="true">${img('bird')}${img('fox')}${img('cat')}${img('raccoon')}</div>
 <div class="leaves">${Array.from({ length: 12 }, (_, i) => `<i style="left:${i * 8}%;animation-delay:-${i * 3.7}s;animation-duration:${12 + i * 0.57}s"></i>`).join('')}</div>
 <div class="utilities">${icon('settings', 'gear', 'Settings')}</div>
 <div class="menu">
 <h1>${img('logo', '', 'Root')}<span>A Game of Woodland Might and Right</span></h1>
 <nav>${resume ? stripe('continue', 'Continue Game', 'resume') : ''}${stripe('solo', 'Solo Play')}${stripe('multi', 'Pass &amp; Play', 'multi')}${stripe('rules', 'How to Play', 'rules')}</nav>
 </div><button class="credits" data-id="credits">Game by Cole Wehrle &nbsp; • &nbsp; Art by Kyle Ferrin</button>
 </section>`
  if (music) track()
}
const tips = [
  'Build sawmills, workshops and recruiters. Connect your wood supply through clearings you rule.',
  'Add cards to the Decree and carry out the orders. Score every evening for your roosts.',
  'Spread sympathy with supporters. Revolt to establish bases, then train officers.',
  'Explore ruins, help factions and complete quests. Rest to repair damaged items.',
  'Sell services and establish trade posts. Keep funds in reserve to earn dividends.',
  'Reveal cards to recruit and tend gardens. Use acolytes to convert your rivals.',
  'Dig tunnels, sway ministers and build a network of markets and citadels.',
  'Hide plots, trick rivals and flip plots to score. Defend your hidden plans.',
  'Lead the warlord, incite mobs and hoard items. Score for clearings free of rivals.',
  'Deploy waystations, delve for relics and recover them with your retinue.',
  'Share the quest deck with the other Vagabond and search each ruin for two items.',
]
const mapTitle = (k) => maps[k].label
const extraIcon = (k) => 'icon_Landmark_' + k
const hireArt = (id) => 'ill_Hirelings_' + id
const challengeIcon = (id) =>
  id === 'Branches' ? 'leaf' : 'ui_Challenge_' + id
const picked = (id, html, on, cls = 'tile') =>
  btn(id, html, cls + (on ? ' chosen' : ''), 'aria-pressed="' + !!on + '"')
const chooseSetting = (name, caption, options) =>
  '<label>' +
  caption +
  ' <select id="' +
  name +
  '">' +
  options
    .map(
      (v) =>
        '<option ' +
        (v === config[name] ? 'selected' : '') +
        '>' +
        v +
        '</option>',
    )
    .join('') +
  '</select></label>'
const optionsBar = () =>
  `<div class="worldbar">${btn('world-map', img(maps[config.map].art) + mapTitle(config.map) + ' · Map &amp; extras', 'small')}${solo ? btn('world-challenges', img('star') + 'Challenges', 'small') : ''}</div>`
let draft
function draftChoices() {
  return draft.pool.filter(
    (f) =>
      f !== draft.locked || draft.seats.some((x) => draft.militant.includes(x)),
  )
}
function nextDraft() {
  while (
    draft.index >= 0 &&
    !config.humans.includes(config.seats[draft.index])
  ) {
    const f = draftChoices()[0]
    draft.seats[draft.index] = f
    draft.pool.splice(draft.pool.indexOf(f), 1)
    draft.hands[draft.index--].splice(3)
  }
  if (draft.index < 0) {
    const humans = draft.seats.filter((_, i) =>
      config.humans.includes(config.seats[i]),
    )
    const draftHands = Object.fromEntries(
      draft.seats.map((f, i) => [f, draft.hands[i]]),
    )
    config = {
      ...config,
      seats: draft.seats,
      draftHands,
      humans,
      draft: false,
      bots: {},
      hires: config.hires.length ? [-1] : [],
    }
    draft = null
    click('new')
    return
  }
  draft.kept = []
  draft.chosen = null
  if (!solo)
    modal(
      'Pass to seat ' + (draft.index + 1),
      stripe('revealDraft', 'Show my cards'),
    )
  else drawDraft()
}
function drawDraft() {
  const { index, chosen, hands, kept } = draft
  modal(
    'Faction draft · Seat ' + (index + 1),
    '<p>Choose one faction and keep three cards. Militant factions unlock the last insurgent.</p><div class="draftpool">' +
      draftChoices()
        .map((f) =>
          picked('draftPick-' + f, head(f) + short[f], chosen === f, 'small'),
        )
        .join('') +
      '</div><div class="draftcards">' +
      hands[index]
        .map((k, i) =>
          picked('keep-' + i, card(k), kept.includes(i), 'draftcard'),
        )
        .join('') +
      '</div>' +
      (chosen != null && kept.length === 3
        ? stripe('lock', 'Confirm ' + short[chosen])
        : '<p>' + kept.length + ' / 3 cards selected</p>'),
    'world',
  )
}
function botPanel() {
  const cpu = config.seats.filter((f) => f < 4 && !config.humans.includes(f))
  return (
    '<p>Clockwork opponents reveal an order card each turn. They prioritize its suit and craft available order items for their printed points.</p>' +
    (!cpu.length
      ? '<p>Assign a computer to a base faction to enable its bot.</p>'
      : '') +
    cpu
      .map((f) => {
        const [name, art, traits] = bots[f],
          bot = config.bots[f]
        return (
          '<div class="botrow">' +
          img(art) +
          '<div>' +
          picked('bot-' + f, name, !!bot, 'small') +
          (bot
            ? ' <select aria-label="' +
              name +
              ' difficulty" id="botlevel-' +
              f +
              '">' +
              ['Easy', 'Medium', 'Challenging', 'Nightmare']
                .map(
                  (x) =>
                    '<option ' +
                    (x === bot.level ? 'selected' : '') +
                    '>' +
                    x +
                    '</option>',
                )
                .join('') +
              '</select><div>' +
              traits
                .map((t, i) =>
                  picked(
                    'trait-' + (f * 4 + i),
                    t,
                    bot.traits.includes(t),
                    'small',
                  ),
                )
                .join('') +
              '</div>'
            : '') +
          '</div></div>'
        )
      })
      .join('') +
    '<p>In a draft the chosen factions use standard computer opponents.</p>'
  )
}

let tier = 0,
  tab = 'map'
function world(which = tab, keep = false) {
  const scroll = keep ? popup.scrollTop : 0
  tab = which
  const c = config
  const fixed =
    c.map === 'lake' ? 'Ferry' : c.map === 'mountain' ? 'Tower' : null
  const tabs = {
    map: 'Maps',
    lands: 'Landmarks',
    hires: 'Hirelings',
    cards: 'Deck & heroes',
    bots: 'Clockwork',
    ...(solo ? { challenges: 'Challenges' } : {}),
  }
  let content = ''
  if (tab === 'bots') content = botPanel()
  if (tab === 'map')
    content = `
 <div class="mapgrid">${Object.entries(maps)
   .map(([id, m]) =>
     picked(
       'map-' + id,
       img(m.art) + '<b>' + m.label + '</b>',
       c.map === id,
       'maptile',
     ),
   )
   .join('')}</div>
 <p class="caption">${maps[c.map].description}</p>
 <div class="settingline">${picked('draft', 'Faction draft', c.draft, 'small')}${chooseSetting('difficulty', 'Computer', ['Easy', 'Normal', 'Hard'])}${c.map === 'autumn' ? picked('shuffle', 'Shuffle clearing suits', c.shuffle, 'small') : 'Balanced shuffled suits'}</div>${c.draft ? '<p>Draft from a random pool in reverse turn order. Each player chooses three of five cards. This replaces the current faction picks.</p>' : ''}`
  if (tab === 'lands')
    content = `<p>Choose up to two extra landmarks. ${fixed ? 'The ' + fixed + ' is included on this map.' : ''}</p>
 <div class="tiles">${Object.entries(landmarks)
   .map(([id, text]) =>
     picked(
       'land-' + id,
       img(extraIcon(id)) +
         '<span><b>' +
         label(id) +
         (id === fixed ? ' · Included' : '') +
         '</b>' +
         text +
         '</span>',
       id === fixed || c.landmarks.includes(id),
     ),
   )
   .join('')}</div>`
  if (tab === 'hires') {
    const available = eligiblePairs(c.seats)
    content = `<div class="settingline">${picked('randomhire', c.hires.length ? 'Hirelings on' : 'Enable hirelings', c.hires.length, 'small')}${chooseSetting('side', 'Sides', ['Auto', 'Promoted', 'Demoted'])}</div>
  <p>Select up to three pairs. Empty spaces fill randomly when enabled. Pairs tied to seated factions are excluded. Auto promotes ${Math.max(0, 5 - c.seats.length)} of three.</p>
  <div class="tiles">${available
    .map((x) => {
      const [up, down, u, d] = pairs[x],
        i = c.hires.indexOf(x)
      const n = i < 0 ? '' : i + 1 + ' · '
      return picked(
        'pair-' + x,
        '<span class="couple">' +
          img(hireArt(up)) +
          img(hireArt(down)) +
          '</span><span><b>' +
          n +
          label(up) +
          '</b>' +
          u +
          '<b>' +
          label(down) +
          '</b>' +
          d +
          '</span>',
        i >= 0,
      )
    })
    .join('')}</div>`
  }
  if (tab === 'cards') {
    content = `<div class="settingline">${picked('deck-base', 'Standard', !c.alt, 'small')}${picked('deck-alt', 'Exiles &amp; Partisans', c.alt, 'small')}${picked('dominance', 'Dominance cards', c.dominance, 'small')}</div>
  <p>${c.alt ? 'Adds 18 powers, including tunnels, partisans and sabotage.' : 'Standard crafting, items, ambushes and favors.'} ${c.dominance ? 'At 10 VP, play a dominance card to change your victory condition.' : ''}</p>
  ${
    c.seats.includes(3)
      ? '<div class="settingline">' +
        picked(
          'second',
          c.seats.length === 6 && !c.seats.includes(10)
            ? 'Replace ' +
                short[c.seats.findLast((d) => d !== 3)] +
                ' with a second Vagabond'
            : 'Second Vagabond',
          c.seats.includes(10),
          'small',
        ) +
        (c.seats.includes(10)
          ? chooseSetting(
              'secondChoice',
              'Character',
              Object.keys(characters).filter((k) => k !== c.character),
            )
          : '') +
        '</div>'
      : ''
  }
 <h3>Vagabond character</h3><p>${c.seats.includes(3) ? 'Choose a character to use the quest deck.' : 'Add the Vagabond to the lineup to use your choice.'}</p>
  <div class="tiles">${Object.entries({
    Classic: ['', 'Original browser rules and simple quests.'],
    ...characters,
  })
    .map(([name, [items, text]]) =>
      picked(
        'hero-' + name,
        img(name === 'Classic' ? 'head3' : 'v' + name) +
          '<span><b>' +
          name +
          '</b>' +
          text +
          '<small>' +
          items +
          '</small></span>',
        c.character === name,
      ),
    )
    .join('')}</div>`
  }
  if (tab === 'challenges') {
    const done = read('root.challenges', {})
    content = `<p>${Object.keys(done).length} / ${Object.keys(challenges).length} won · Choose a solo scenario with a preset lineup.</p><div class="tiles">${Object.entries(
      challenges,
    )
      .map(([id, [name, roster, map, text]]) =>
        btn(
          'challenge-' + id,
          img(challengeIcon(id)) +
            '<span><b>' +
            (done[id] ? '✓ ' : '') +
            name +
            (done[id] > 1 ? ' · ' + levels[done[id] - 1] : '') +
            '</b><small>' +
            short[+roster[0]] +
            ' · ' +
            mapTitle(map) +
            '</small>' +
            text +
            '</span>',
          'tile',
        ),
      )
      .join('')}</div>`
  }
  modal(
    'Game setup',
    '<div class="worldtabs">' +
      Object.entries(tabs)
        .map(([key, text]) => picked('world-' + key, text, key === tab, 'tab'))
        .join('') +
      '</div>' +
      content +
      '<div class="done">' +
      stripe('done', 'Back to lineup') +
      '</div>',
    'world',
  )
  popup.scrollTop = scroll
}
function toggleChoice(values, x, limit) {
  const i = values.indexOf(x)
  if (i !== -1) values.splice(i, 1)
  else {
    if (values.length >= limit) values.shift()
    values.push(x)
  }
}
function fieldGuide() {
  const s = challenges[g.scenario]
  const row = (art, name, text) =>
    '<div class="tile">' +
    img(art) +
    '<span><b>' +
    name +
    '</b>' +
    text +
    '</span></div>'
  const cards = g.hirelings
    .map((h) =>
      row(
        hireArt(h.id),
        label(h.id) +
          ' · ' +
          (h.controller == null
            ? 'Unclaimed'
            : short[h.controller] +
              (h.turns < 0 ? '' : ' · ' + h.turns + ' turns')),
        hireText(h.id) +
          (h.id === 'SpringUprising' && g.uprising
            ? ' Current roll · ' + title(g.uprising)
            : ''),
      ),
    )
    .join('')
  const lands = Object.entries(g.landmarks)
    .map(([k, i]) =>
      row(
        extraIcon(k),
        label(k) + ' · ' + sites[i],
        landmarks[k] +
          (k === 'LegendaryForge'
            ? ' Remaining · ' + (g.forge.join(', ') || 'none')
            : ''),
      ),
    )
    .join('')
  const hero = characters[g.character]
  modal(
    mapTitle(g.map) + ' · Field guide',
    `
 ${s ? '<h3>' + s[0] + ' · ' + levels[g.tier || 0] + '</h3><p>' + s[3] + ' ' + modifier(g.scenario, g.tier) + '</p>' : ''}
 <p>${maps[g.map].description} ${g.alt ? 'Exiles &amp; Partisans' : 'Standard deck'} · ${g.difficulty} computer</p>
 ${g.dominance ? '<p>Declare dominance at 10 VP. Start your turn ruling three matching clearings or two opposite corners for bird. The Vagabond joins a lowest-scoring rival.</p>' : ''}
 ${Object.entries(g.bots || {})
   .map(([f, b]) =>
     row(
       bots[f][1],
       bots[f][0] + ' · ' + b.level,
       b.traits.join(' · ') || 'No traits',
     ),
   )
   .join('')}
 ${g.second ? '<p>Second Vagabond · ' + g.second.character + ' · ' + characters[g.second.character][1] + '</p>' : ''}
 <div class="tiles">${lands}</div>
 ${cards ? '<h3>Hirelings</h3><p>Claim one at the end of a turn with 4, 8 or 12 points. At zero turns, choose another player to take control. Use Ally for actions or Repel to attack their pieces.</p><div class="tiles">' + cards + '</div>' : ''}
 ${
   g.questDeck
     ? '<h3>' +
       g.character +
       '</h3><p>' +
       hero[1] +
       ' Spend two actions in a matching clearing to complete a quest for points or two cards.</p>' +
       g.questDeck
         .slice(0, 3)
         .map((k) => img(k, 'card', cardName(k)))
         .join('')
     : ''
 }
 ${
   g.alt
     ? '<h3>Crafted powers</h3><div class="tiles">' +
       Object.entries(powers)
         .map(([k, [cost, text]]) =>
           row('crd_CraftedCard_' + k, title(k) + ' · ' + cost, text),
         )
         .join('') +
       '</div>'
     : ''
 }
 ${stripe('close', 'Continue')}`,
    'world',
  )
}
const marksAt = (i) =>
  Object.keys(g.landmarks).filter((k) => g.landmarks[k] === i)
function extraTokens(b, i) {
  return (
    marksAt(i)
      .map((k) => img(extraIcon(k), 'token landmark', label(k)))
      .join('') +
    g.hirelings
      .map((h) =>
        h.units[i]
          ? '<b class="hirepiece">' +
            img(hireArt(h.id), 'token', label(h.id)) +
            (h.units[i] > 1 ? h.units[i] : '') +
            '</b>'
          : '',
      )
      .join('') +
    (b.egg ? '<i class="egg"></i>' : '') +
    (b.scorched ? '×' : '') +
    (g.forests && g.forests[i].some(Boolean) ? img('leaf', 'token') : '')
  )
}
const flatPieces = () => prefs.pieces === '2d'
function mapSupply() {
  const craftable = new Set(
    options.filter((a) => a.kind === 'Craft').map((a) => a.item),
  )
  const cells = itemSpaces(g).map(({ kind, filled, reserved }) => {
    const ready =
      filled && craftable.has(kind) && (!reserved || g.stock[kind] === 1)
    const cls = [
      filled ? 'stocked' : 'taken',
      reserved ? 'forged' : '',
      ready ? 'readyItem' : '',
    ].join(' ')
    return `<span class="${cls}" data-item="${kind}" title="${title(kind)} · ${g.stock[kind]} left${reserved ? ' · Legendary Forge' : ''}">${filled ? item(kind) : ''}</span>`
  })
  return btn(
    'stock',
    cells.join(''),
    'supply',
    `aria-label="Craftable items" style="${place(mapFeatures[g.map].supply)}"`,
  )
}
function burrow() {
  if (!g.seats.includes(6)) return ''
  const count = g.burrow
  const label = `Duchy Burrow · ${count} warrior${count === 1 ? '' : 's'}`
  const terrain = img(flatPieces() ? 'burrowToken' : 'mini-burrow', 'den')
  const warrior = count
    ? img(flatPieces() ? 'head6' : 'mini-6', 'resident')
    : ''
  return btn(
    'burrow',
    terrain + warrior + `<span>Burrow <b>${count}</b></span>`,
    'burrow f6',
    `aria-label="${label}" title="${label}" style="${place(mapFeatures[g.map].burrow)}"`,
  )
}
function inspectBurrow() {
  const tunnels = g.board.flatMap((b, i) =>
    b.p.includes('tunnel') ? [suitImg(g.suits[i]) + sites[i]] : [],
  )
  const deploy = options.some((a) => a.kind === 'Deploy')
  modal(
    'Duchy Burrow',
    `<div class="burrowPanel">${img(flatPieces() ? 'burrowToken' : 'mini-burrow')}<h3>${head(6)} ${g.burrow} warrior${g.burrow === 1 ? '' : 's'} in the Burrow</h3>
  <p>Connected tunnels</p><div>${tunnels.join(' · ') || 'None'}</div>
  ${deploy ? stripe('deploy', 'Deploy via tunnel') : ''}
  ${btn('faction-6', 'Duchy board', 'small')}</div>`,
  )
}
function overlays() {
  const { coords } = maps[g.map]
  const pin = ([i, j], art, name) =>
    `<i class="pathpin" style="left:${(coords[i][0] + coords[j][0]) / 2}%;top:${(coords[i][1] + coords[j][1]) / 2}%">${img(art, '', name)}</i>`
  return (
    (g.map === 'mountain'
      ? img('mountain', 'terrainSource') +
        '<canvas class="terrain"></canvas>' +
        g.closed
          .map(
            (pair) =>
              `<span class="passLock" style="${place(passCenter(pair))}">${img('pass-lock', '', 'Blocked mountain pass')}</span>`,
          )
          .join('')
      : '') +
    g.hirelings
      .flatMap((h) =>
        h.paths.map((path) => pin(path.split('-'), hireArt(h.id), 'Bandits')),
      )
      .join('') +
    btn(
      'guide',
      mapTitle(g.map) + ' · ?',
      'fieldbutton',
      'aria-label="Field guide"',
    ) +
    mapSupply() +
    burrow()
  )
}

let seatIndex = 0
function setup() {
  screen = 'setup'
  if (!config.seats.includes(3) && config.seats.includes(10)) {
    config.seats[config.seats.indexOf(10)] = 3
    config.humans = config.humans.map((d) => (d === 10 ? 3 : d))
  }
  config.hires = config.hires.filter(
    (x) => x === -1 || x >= 10 || !config.seats.includes(x),
  )
  const { seats, humans } = config
  const selected = seats[seatIndex]
  const role = (i) =>
    humans.includes(seats[i])
      ? solo
        ? 'You'
        : 'Player ' + (humans.indexOf(seats[i]) + 1)
      : 'CPU'
  app.innerHTML = `<section class="setup">
 <div class="setupbar">${btn('home', '‹ Back', 'small')}<h2>${solo ? 'Solo Play' : 'Pass &amp; Play'}</h2>${icon('settings', 'gear', 'Settings')}</div>
 <div class="lineup">${seats.map((f, i) => btn('seat-' + i, head(f) + '<span>' + role(i) + '<small>' + short[f] + '</small></span>', 'seat f' + f + (i === seatIndex ? ' picked' : ''), 'aria-pressed="' + (i === seatIndex) + '"')).join('')}</div>
 <div class="picknote">Choose a faction for ${role(seatIndex) === 'CPU' ? 'computer ' + (seatIndex + 1) : role(seatIndex) === 'You' ? 'yourself' : role(seatIndex)}${solo ? '' : btn('toggle', humans.includes(selected) ? 'Switch to CPU' : 'Switch to player', 'small')}</div>
 <div class="gallery">${factions
   .slice(0, 10)
   .map((name, f) => {
     const index = seats.indexOf(f)
     return btn(
       'pick-' + f,
       `<div class="portrait">${img(art[f])}${index === -1 ? '' : '<span>' + role(index) + '</span>'}</div><h3>${name}</h3>`,
       'candidate f' + f + (f === selected ? ' picked' : ''),
       'aria-pressed="' + (f === selected) + '" title="' + tips[f] + '"',
     )
   })
   .join('')}</div>
 ${optionsBar()}<div class="picktip">${tips[selected]}</div>
 <div class="setup-controls">
 <label>Seats <select id="seats">${[2, 3, 4, 5, 6].map((n) => `<option ${seats.length === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
 <label>Victory <select id="goal">${[15, 30].map((n) => `<option value="${n}" ${config.goal === n ? 'selected' : ''}>${n} VP</option>`).join('')}</select></label>
 ${stripe('start', config.draft ? 'Start Draft' : 'Start Game')}</div></section>`
}
function resizeSeats(amount) {
  const { seats, humans } = config
  const playerSeats = humans
    .map((f) => seats.indexOf(f))
    .filter((i) => i < amount)
  seats.splice(amount)
  for (let f = 0; seats.length < amount; f++)
    if (!seats.includes(f)) {
      if (!solo) playerSeats.push(seats.length)
      seats.push(f)
    }
  if (!solo)
    for (let i = 0; playerSeats.length < 2; i++)
      if (!playerSeats.includes(i)) playerSeats.push(i)
  config.humans = playerSeats.map((i) => seats[i])
  seatIndex = Math.min(seatIndex, amount - 1)
  setup()
}

function settings() {
  modal(
    'Settings',
    `<div class="settings">${['music', 'sound'].map((id) => `<label>${id === 'music' ? 'Music' : 'Sound effects'}<input type="range" id="${id}" min="0" max="100" value="${prefs[id]}"></label>`).join('')}
 <fieldset class="pieceStyle"><legend>Map pieces</legend>
 ${[
   ['3d', '3D miniatures', 'mini-0', 'mini-sawmill'],
   ['2d', '2D tokens', 'head0', 'sawmillToken'],
 ]
   .map(
     ([value, label, unit, building]) =>
       `<label><input type="radio" name="pieces" value="${value}" ${(flatPieces() ? '2d' : '3d') === value ? 'checked' : ''}><span>${img(unit)}${img(building)}</span>${label}</label>`,
   )
   .join('')}
 </fieldset>
 <label>Fast computer turns <input type="checkbox" id="fast" ${prefs.fast ? 'checked' : ''}></label>
 ${document.fullscreenEnabled ? btn('fullscreen', document.fullscreenElement ? 'Exit full screen' : 'Full screen', 'small') : ''}
 ${btn('rules', 'How to Play', 'small')}
 ${screen === 'board' ? stripe('home', 'Main Menu', 'rules') + '<p>' + (saved ? 'Your progress is saved in this browser.' : 'Storage unavailable. Progress lasts until this page closes.') + '</p>' : ''}</div>`,
  )
}
function rules() {
  modal(
    'How to Play',
    `${img('tutorial', 'reader')}<h3>Rule the woodland</h3>
 <p>Reach ${screen === 'board' ? g.goal : 30} victory points first. Each faction scores differently. Removing rival buildings or tokens earns one point each. You can also craft items to score.</p>
 <p>Select a clearing to see its pieces and actions, or choose an action to highlight your options. Tap a card to see how to use it. The scroll shows recent turns.</p>
 <h3>Maps, hirelings and challenges</h3>
 <p>Use Map &amp; extras in the lineup to choose a map, additional landmarks, three hirelings, a card deck and a Vagabond character. In Solo Play, open Challenges for preset games. Tap a warrior or score to inspect its faction board. Select an action to target a clearing instead. Hold a card to enlarge it on a touchscreen, or hover with a mouse. Choose an action and its target, then pick the card to use. Tap a card in your hand to inspect it. Tap the item spaces for crafting options. Tap the Burrow to check warriors and tunnels. Pinch or scroll to zoom, drag to pan and tap the percentage to fit the map. Switch between 3D miniatures and 2D tokens in Settings. Tap the map name during play to read active rules, see quest cards and check remaining control turns.</p>
 <h3>Move &amp; battle</h3>
 <p>Move any number of your warriors along one path. You must rule either end. Count warriors and buildings to decide who rules. The Eyrie win ties. A garden gives the Cult rule. Corvids and the warlord move freely. The Vagabond moves freely and never rules.</p>
 <p>Roll two dice from 0 to 3. The attacker takes the higher roll unless the Alliance defends. Each side deals up to its warrior count in hits. Remove warriors first. A defenseless target takes an extra hit. Ambushes and battle effects trigger automatically. The battle display awards victory to the side with fewer losses. Each removed piece or newly damaged item counts once. Returned warriors cancel their loss. Equal losses mean a draw. These labels have no effect on points or control of clearings.</p>
 <h3>Cards &amp; crafting</h3>
 <p>Bird cards are wild. Craft during Daylight with workshops, roosts, sympathy, hammers, trade posts, Outcast gardens, markets, citadels, plots, strongholds or waystations in the indicated suits. Every faction earns the VP printed on crafted items. A crafting piece can be used once per turn. End your turn to draw. Excess cards above five are discarded automatically.</p>
 ${tips
   .map(
     (t, i) =>
       `<h3>${head(i)} ${factions[i]}</h3><p>${t} ${
         [
           'Sawmills produce one wood each at dawn. Spend three actions. March gives two moves in succession. Recruit once at every recruiter. Overwork spends a matching card for wood. Discard a bird card for an extra action. Field Hospitals automatically save groups of at least two cats with a matching card.',
           'Add one or two cards, at most one bird. Recruit, move, battle and build in order, matching the clearing suit. A move matches its origin. An impossible order causes turmoil. Lose a point per bird including viziers and change leaders.',
           'Revolt before spreading. Pay matching supporters. Three enemy warriors increase the spread cost. Mobilize cards for supporters or train officers with base suits. Each officer gives an evening action. Organize replaces a warrior with sympathy.',
           'Slip once for free before acting. Spend actions to travel, explore, aid with matching cards or quest with a matching card and two actions. Quests score for each completed quest of that suit. Damage reduces actions and prevents battle until repaired. Rest ends your turn.',
         ][i] || factionRules[i - 4]
       }</p>`,
   )
   .join('')}
 <p><em>This browser adaptation uses simplified rules, especially for items, card timing and automated decisions.</em></p>${stripe('close', 'Got it')}`,
    'guide',
  )
}
const factionRules = [
  'Commit funds to move, fight and draw. Spend one to recruit on the river, or two to build a post in a ruled clearing for two points and a warrior. Each suit has three posts. Set service prices in the evening. Buyers pay with reserve warriors until your next turn. With a post, earn one point per pair of saved funds before collecting payments. No sales bring two funds.',
  'The most discarded suit is the Outcast. If it stays the same it becomes hated, reducing conspiracy costs by one. Use acolytes there to convert warriors, sanctify rival buildings or crusade. Lost defenders become acolytes. In Daylight reveal a matching card to recruit or build a garden where you rule. Gardens always rule. Discard to score once per suit with at least two gardens. Reveal a bird to sacrifice.',
  'Move through tunnels and deploy warriors from the Burrow. Citadels add recruits, markets add draws. Spend two actions, then use each minister once. Sway one minister by revealing two to four cards matching separate occupied clearings. Bird cards are discarded. Losing a building costs a card and the highest ranked minister.',
  'Flip a plot protected by a warrior to score for all face-up plots. Bomb clears enemies, Extortion steals cards, Snare blocks placement and exit, and removing a Raid recruits nearby. Recruit across one suit by discarding. Take three actions and optionally exert for a fourth instead of drawing. Rivals can expose a plot by guessing it with a matching card. A wrong guess gives you the card.',
  'Mobs raze rival tokens and buildings at dawn and collect items under ruins. Pick a different mood each turn. Command your army or advance with the warlord. Crafted items score their printed points and enter the hoard. Boots, bags and coins increase command, other items increase prowess. Oppress one, three, four or six uncontested clearings for one to four points.',
  'Replace a warrior with a waystation or decamp to retrieve it. Discard matching cards to recruit in pairs. Each retinue card permits one matching action. Delve from a ruled clearing for a nearby relic. Move it with warriors to a matching station and recover it for points. Completing a set adds two. High-value relics can cost a retinue card. Add new cards each evening. Groups of four or more lose one warrior at dusk.',
]
function extensionInfo(f) {
  switch (f) {
    case 10:
      return (
        g.second.character +
        ' · ' +
        g.second.damaged +
        ' damaged · ' +
        g.second.quests.join('/') +
        ' quests'
      )
    case 4:
      return g.funds + ' funds · ' + count(g, 'post') + ' posts'
    case 5:
      return (
        suitImg(g.outcast) +
        (g.hated ? 'Hated' : 'Outcast') +
        ' · ' +
        g.acolytes +
        ' acolytes'
      )
    case 6:
      return g.burrow + ' in Burrow · ' + g.ministers.length + ' ministers'
    case 7:
      return (
        count(g, 'plot') +
        ' plots · ' +
        g.board.filter((b) => b.plot?.face).length +
        ' face up'
      )
    case 8:
      return (
        (g.mood || 'Choose mood') +
        ' · ' +
        g.hoard.length +
        ' items · ' +
        oppressed(g) +
        ' oppressed'
      )
    case 9:
      return (
        g.recovered.reduce((x, y) => x + y, 0) +
        ' relics · ' +
        count(g, 'station') +
        ' stations'
      )
  }
}
function extensionStatus() {
  const { stage, f, left } = g
  if (stage === 'Evening')
    return {
      4: 'Set prices for your services.',
      6: g.swayed ? 'Minister swayed' : 'Sway one minister.',
      9: 'Add cards to the retinue.',
    }[f]
  if (stage === 'Birdsong')
    return {
      5: 'Conspire in the Outcast suit.',
      7: 'Flip plots or recruit.',
      8: 'Choose a new mood.',
      9: 'Encamp, decamp or recruit.',
    }[f]
  if (f === 4) return left + ' funds available'
  if (f === 5) return hand(g).length + ' cards for rituals'
  if (f === 8) return left + ' command · ' + g.advances + ' advances'
  if (f === 9) return left + ' retinue actions'
  return left + ' action' + (left === 1 ? '' : 's') + ' left'
}
function token(b, t) {
  if (t === 'plot')
    return b.plot?.face || (g.f === 7 && human(g) ? b.plot?.kind : 'plot')
  return t
}
function specialPieces(b, i) {
  const names = [
    ...marksAt(i).map(label),
    ...g.hirelings
      .filter((h) => h.units[i])
      .map((h) => label(h.id) + ' × ' + h.units[i]),
  ]
  if (b.city) names.push('all suits')
  if (g.river.includes(i)) names.push(g.map === 'lake' ? 'coastal' : 'river')
  if (b.extraRuin) names.push('second ruin item')
  if (b.scorched) names.push('scorched')
  if (b.egg) names.push('egg')
  if (g.forests)
    g.forests[i].forEach((n, f) => {
      if (n) names.push(short[f] + ' in forest × ' + n)
    })
  if (g.lord === i) names.push('warlord')
  if (b.cache) names.push(b.cache.kind + ' cache')
  if (b.station) names.push(b.station + ' waystation')
  if (b.plot)
    names.push(
      b.plot.face ||
        (g.f === 7 && human(g) ? b.plot.kind + ' (hidden)' : 'hidden plot'),
    )
  for (const r of b.relics || []) names.push(r.kind + ' (' + r.value + ')')
  return names
}
const newIcons = {
  Sail: 'icon_Landmark_Ferry',
  Clear: 'trail',
  Market: 'icon_Landmark_BlackMarket',
  Hire: 'star',
  Ally: 'star',
  Give: 'aid',
  Repel: 'battle',
  Contract: 'star',
  Reroll: 'warlordToken',
  Lord: 'swayToken',
  Forest: 'leaf',
  Ability: 'book',
  Journey: 'quest',
  Special: 'head3',
  Dominance: 'vp',
  Coalition: 'aid',
  Service: 'servicesToken',
  Expose: 'Corvid_Flip',
  Trade: 'Riv_TradingPost',
  Price: 'fundsToken',
  Draw: 'Riv_Draw',
  Garden: 'Liz_Build',
  Sacrifice: 'Liz_Sacrifice',
  Score: 'Liz_Score',
  Convert: 'Liz_Convert',
  Sanctify: 'Liz_Sanctify',
  Dig: 'Duchy_Dig',
  Deploy: 'tunnelToken',
  Sway: 'swayToken',
  Minister: 'swayToken',
  Plot: 'Corvid_Plot',
  Trick: 'Corvid_Trick',
  Flip: 'Corvid_Flip',
  Exert: 'day',
  Mood: 'warlordToken',
  Incite: 'mobToken',
  Advance: 'warlordToken',
  Encamp: 'stationToken',
  Decamp: 'stationToken',
  Delve: 'delveToken',
  Recover: 'recoverToken',
  Enlist: 'log',
}
function actionArt(k) {
  if (k === 'Special' && characters[traveler(g, g.f).character])
    return 'v' + traveler(g, g.f).character
  if (k === 'Recruit' && g.f >= 4)
    return [
      'Riv_Recruit',
      'Liz_Recruit',
      'Duchy_Recruit',
      'Corvid_Recruit',
      'head8',
      'head9',
    ][g.f - 4]
  if (k === 'Build' && g.f === 8) return 'strongholdToken'
  if (k === 'Move' && g.f === 5) return 'Liz_CrusadeI'
  if (k === 'Craft' && g.f === 8) return 'hoardToken'
  return newIcons[k] || icons[k]
}

const icons = {
  Move: 'march',
  Slip: 'march',
  Recruit: 'recruit',
  Build: 'build',
  Battle: 'battle',
  Overwork: 'overwork',
  Craft: 'craft',
  Power: 'book',
  Extra: 'day',
  Decree: 'log',
  Leader: 'bird',
  Turmoil: 'close',
  Revolt: 'revolt',
  Spread: 'spread',
  Train: 'head2',
  Mobilize: 'draw',
  Organize: 'spread',
  Explore: 'explore',
  Quest: 'quest',
  Aid: 'aid',
  Rest: 'dusk',
  Repair: 'build',
}
const showName = (k) => (k === 'Move' && !g.f ? 'March' : k)
// Inline the blade so it stays legible even in a phone-sized supply slot.
function swordIcon(cls) {
  return `<svg class="swordIcon ${cls}" viewBox="0 0 64 64" role="img" aria-label="Sword">
    <g stroke="#291910" stroke-width="3.5" stroke-linejoin="round">
      <path fill="#a56232" d="M5 54 20 37 27 44 10 59Z"/>
      <path fill="#a6bfd6" d="M16 36 43 9 60 4 55 21 28 48Z"/>
      <path fill="#fffdf1" stroke="none" d="M19 36 44 11 57 7 24 41Z"/>
      <path fill="#efb63f" d="M7 33 13 27 19 35 29 45 37 51 31 57 25 49 15 39Z"/>
      <circle cx="9" cy="55" r="6" fill="#e6a839"/>
    </g>
    <path fill="#9e3826" d="M18 41 23 36 28 41 23 46Z"/>
  </svg>`
}
const item = (k) =>
  k === 'sword' ? swordIcon('item') : img('item-' + k, 'item', title(k))

// Keep the original illustrated card and Battle tile when available.
// Image errors do not bubble, so listen in capture phase for new board renders.
document.addEventListener(
  'error',
  ({ target }) => {
    if (!(target instanceof HTMLImageElement)) return
    const src = target.getAttribute('src')
    if (src === 'art/mouse-sword.webp') {
      target.outerHTML = `<span class="ecard card">${suitImg('mouse')}${swordIcon('powericon')}<b>Sword</b><span>+2 VP · Then discard</span><small>${suitImg('fox')}${suitImg('fox')}</small></span>`
    } else if (src === 'art/battle.webp') {
      target.outerHTML = swordIcon(
        target.classList.contains('eventIcon') ? 'eventIcon' : '',
      )
    }
  },
  true,
)
function supply() {
  const crafts = options.filter((a) => a.kind === 'Craft' && a.item)
  const inventory = Object.entries(g.stock)
    .map(
      ([k, n]) =>
        `<div class="inventoryItem ${n ? '' : 'empty'}">${item(k)}<b>${title(k)} × ${n}</b>${g.forge?.includes(k) ? '<small>1 at the Forge</small>' : ''}</div>`,
    )
    .join('')
  modal(
    'Craftable items',
    `<div class="inventory">${inventory}</div><h3>Craft now</h3>${crafts.length ? '<div class="offers">' + crafts.map((a) => btn('craftnow-' + options.indexOf(a), card(a.card) + '<span>' + item(a.item) + ' +' + a.vp + ' VP</span>', 'offer')).join('') + '</div>' : '<p>No item cards can be crafted this phase.</p>'}`,
  )
}
function battleArt(piece) {
  return isBuilding(piece) || piece === 'keep'
    ? 'mini-' + piece
    : piece + 'Token'
}
function lossSummary({ f, hire, lost, damaged, returned }, onField = false) {
  const name = hire ? label(hire) : short[f]
  const pieces = Object.entries(lost)
    .map(([piece, count]) => {
      const warrior = piece === 'warrior'
      const art = warrior
        ? hire
          ? hireArt(hire)
          : (flatPieces() ? 'head' : 'mini-') + f
        : flatPieces()
          ? piece + 'Token'
          : battleArt(piece)
      const pieceName = warrior ? name + ' warrior' : title(piece)
      if (onField)
        return `<span>${img(art, '', pieceName)}<b>−${count}</b></span>`
      return `<span class="lossPiece" title="${pieceName}">${img(art, '', pieceName)} ×${count}</span>`
    })
    .join('')
  if (onField) return pieces
  const losses =
    damaged != null
      ? `${damaged} item${damaged === 1 ? '' : 's'} damaged`
      : pieces
        ? 'Lost ' + pieces
        : '0 lost'
  return `<div class="losses">${losses}${returned ? '<small>' + returned + ' returned</small>' : ''}</div>`
}
function battleEntry({ turn, f, battle }) {
  const { i, sides, dice, hits, ambushed } = battle
  const rows = sides
    .map((side, index) => {
      const { f, hire } = side
      const name = hire ? label(hire) : short[f]
      const portrait = hire ? img(hireArt(hire), 'head') : head(f)
      const roll = dice
        ? `Roll ${dice[index]} · ${hits[index]} hit${hits[index] === 1 ? '' : 's'} dealt`
        : ''
      return `<div class="lossRow ${hire ? 'hireSide' : 'f' + f}">${portrait}<div><strong>${name}</strong><small>${roll}</small></div>
      ${lossSummary(side)}</div>`
    })
    .join('')
  return `<div class="entry battleEntry f${f}">
    <div class="battleHeading">${img('battle', 'eventIcon')}<b>Battle · ${sites[i]}</b><span>Round ${turn}</span></div>
    ${ambushed ? '<small>Ambush · ' + short[sides[1].f] + ' dealt 2 hits' + (dice ? ' before the roll' : '') + '</small>' : ''}${rows}</div>`
}
function details(f) {
  modal(
    factions[f],
    factionBoard(g, f, { img, card, item, head, suitImg, tips }),
    'factionBoard f' + f,
  )
}
function status() {
  const { f, left, stage } = g
  if (g.bots?.[f])
    return (
      bots[f][0] +
      (g.order ? ' · ' + suitImg(suit(g.order)) + cardName(g.order) : '')
    )
  if (!human(g)) return 'Computer is playing…'
  if (stage === 'Contracts') return 'Choose a hireling or its next controller.'
  if (g.players[f].dom) return title(g.players[f].dom) + ' dominance'
  if (vagabond(f) && traveler(g, f).partner != null)
    return 'Allied with ' + short[traveler(g, f).partner]
  if (
    f === g.seats[0] &&
    ['ShippingEmpire', 'RuleRoost', 'WinterJourneyNorth'].includes(g.scenario)
  )
    return challenges[g.scenario][0] + ' · ' + left + ' actions'
  if (f >= 4 && f < 10) return extensionStatus()
  if (f === 1) {
    if (stage === 'Birdsong')
      return g.added
        ? 'Add another card or begin Daylight.'
        : 'Add a card to the Decree.'
    if (stage === 'Turmoil') return 'Select a new leader.'
    return g.queue.length
      ? 'Decree · ' + g.queue[0].kind + ' (' + g.queue.length + ' left)'
      : 'Decree complete'
  }
  if (f === 2 && stage !== 'Evening')
    return stage === 'Birdsong'
      ? 'Revolt or spread sympathy.'
      : 'Craft, mobilize or train.'
  return (
    left +
    ' action' +
    (left === 1 ? '' : 's') +
    ' left' +
    (f === 0 && g.march ? ' · Free move' : '') +
    (vagabond(f) && g.slip ? ' · Free slip' : '')
  )
}
const resources = () =>
  [
    img('woodToken', 'suit') +
      wood(g) +
      ' wood · ' +
      count(g, 'sawmill') +
      ' sawmill' +
      (count(g, 'sawmill') === 1 ? '' : 's'),
    leaders[g.leader] +
      ' · ' +
      count(g, 'roost') +
      ' roost' +
      (count(g, 'roost') === 1 ? '' : 's'),
    g.officers +
      ' officers · ' +
      (g.support.map((k) => suitImg(suit(k))).join('') || 'No supporters'),
    g.players[3].items.length + ' items · ' + g.damaged + ' damaged',
  ][g.f] ?? extensionInfo(g.f)
const hints = {
  Sail: 'Move by water and draw a card. The Ferry travels with you.',
  Clear: 'Spend any card to permanently open a pass and score a point.',
  Market: 'Trade one card for a face-down market card.',
  Ally: 'Open the field guide on the map for hireling rules.',
  Repel: 'Attack an enemy hireling once on your turn.',
  Journey: 'Spend two actions on a quest. Choose points or two cards.',
  Trade:
    'Spend two funds to place one post and one warrior in a ruled clearing.',
  Service:
    'Pay with reserve warriors to buy a card, travel by river or hire otters for battles this turn.',
  Price: 'Set one price per service, from one to four warriors.',
  Expose:
    'Guess the plot. A correct guess removes it. A wrong guess gives the Corvids your card.',
  Garden: 'Reveal a card to build a matching garden in a clearing you rule.',
  Score: 'Discard a matching card to score the gardens in its suit.',
  Deploy: 'Choose a tunnel, then how many warriors to move from the Burrow.',
  Dig: 'Choose a clearing and a matching card. Move up to four warriors from the Burrow.',
  Sway: 'Reveal matching cards from separate clearings with your pieces.',
  Plot: 'Spend warriors to place a hidden plot. Each additional plot costs one more warrior.',
  Advance: 'Move the warlord or attack at the warlord’s clearing.',
  Encamp: 'Replace one warrior with a matching waystation.',
  Delve: 'Take a relic from this clearing or a neighboring cache.',
  Recover: 'Return relics at matching waystations for points.',
  Enlist:
    'Choose a retinue column, then add a card. A difficult delve or recovery can cost you the card.',
  Build: 'Choose an open slot in a clearing you rule.',
  Recruit: 'Add one warrior at each recruiter, once per turn.',
  Move: 'Choose a starting clearing, then a destination.',
  Battle: 'Choose a clearing and an opposing faction.',
  Overwork: 'Spend a matching card to produce one wood at a sawmill.',
  Craft: 'Craft with the matching suits shown on the card.',
  Decree: 'Choose the order, then add a card. Bird cards match any suit.',
  Extra: 'Spend a bird card for one extra action.',
  Spread: 'Spend matching supporters to place sympathy.',
  Revolt: 'Spend two supporters to remove rivals and establish a base.',
  Mobilize: 'Move a card from your hand into your supporters.',
  Train: 'Spend a card matching a base to gain one officer.',
  Organize: 'Replace an Alliance warrior with sympathy.',
  Quest: 'Spend two actions and a matching card to score a quest.',
  Aid: 'Give a matching card to a faction here to improve relations.',
  Slip: 'Move to a neighboring clearing for free.',
  Rest: 'Repair all your items and end the turn.',
}
const active = () =>
  options.filter(
    (a) =>
      (!filter.kind || a.kind === filter.kind) &&
      (filter.j == null || a.j === filter.j) &&
      (filter.i == null || a.i === filter.i),
  )
function marker(b, i) {
  const s = g.suits[i],
    [x, y] = maps[g.map].coords[i],
    selected = filter.i === i
  const targeted = filter.kind || filter.i != null
  const highlight =
    targeted && active().some((a) => (filter.i != null ? a.j : a.i) === i)
  const buildings = b.p.filter(isBuilding)
  const total = free(b, i) + buildings.length + Number(!!b.ruin)
  const { slots, camp } = layout(
    g.map,
    [x, y],
    i,
    total - Number(!!b.tree),
    b.tree,
  )
  const ground = slots
    .map((xy, n) => {
      const blocked = b.ruin ? total - 1 - Number(!!b.tree) : -1
      const ruin = n === blocked
      const index = blocked >= 0 && n > blocked ? n - 1 : n
      const t = ruin ? null : buildings[index]
      const art = t === 'base' ? 'base_' + s : t
      const tile = ruin
        ? img('ruinToken', 'ruins', 'Ruin')
        : t
          ? flatPieces()
            ? img(art + 'Token', 'flatBuilding', title(t))
            : img('mini-' + t, 'model', title(t)) +
              img(art + 'Token', 'seal', title(t))
          : ''
      const ordinal = buildings
        .slice(0, index + 1)
        .filter((v) => v === t).length
      return `<span class="footprint ${t ? 'occupied f' + owner[t] : ruin ? 'occupied' : 'vacant'}" data-at="${i}" ${t ? 'data-piece="' + t + '" data-slot="' + ordinal + '"' : ''} style="${place(xy)}">${tile}</span>`
    })
    .join('')
  const tokens =
    extraTokens(b, i) +
    b.p
      .filter((t) => !isBuilding(t))
      .map((t) =>
        img(
          t === 'keep' && !flatPieces() ? 'mini-keep' : token(b, t) + 'Token',
          'token ' + t,
          t,
        ),
      )
      .join('') +
    (g.lord === i ? img('warlordToken', 'token', 'Warlord') : '') +
    (b.cache
      ? img(b.cache.kind + 'Token', 'token cache', b.cache.kind + ' cache')
      : '') +
    (b.relics || [])
      .map((r) => img(r.kind + 'Token', 'token', r.kind) + r.value)
      .join('') +
    (b.wood ? img('woodToken', 'token', 'Wood') + b.wood : '')
  const size = b.w.filter(Boolean).length
  const crowded = size > 1
  const center = crowded
    ? [
        x * 9,
        Math.max(
          75,
          Math.min(...slots.map((pt) => pt[1])) - (size > 3 ? 50 : 36),
        ),
      ]
    : camp
  const badgePosition = [
    Math.max(
      19,
      Math.min(
        x * 9 - (b.city || size >= 3 ? 66 : 53),
        center[0] - 35,
        ...slots.map((pt) => pt[0] - 34),
      ),
    ),
    y * 6.5 + (crowded ? 14 : -13),
  ]
  if (g.map === 'autumn' && i === 4) badgePosition[1] = 84
  if (g.map === 'winter' && i === 5 && crowded) center[0] = 807
  if (crowded && i === 4 && g.map === 'autumn') center[1] = 90
  if (crowded && i === 4 && g.map === 'winter') center[1] = 50
  const warriors = b.w
    .map((n, f) => {
      if (!n) return ''
      const label = factions[f] + (vagabond(f) ? '' : ' × ' + n)
      const content =
        img((flatPieces() ? 'head' : 'mini-') + f, 'figure', short[f]) +
        (vagabond(f) ? '' : '<b>' + n + '</b>')
      const attr = `data-at="${i}" data-piece="${f}" title="${label}" aria-label="${label}"`
      return btn(
        targeted ? 'site-' + i : 'faction-' + f,
        content,
        'unit f' + f,
        attr,
      )
    })
    .join('')
  const badge = b.city
    ? ['fox', 'mouse', 'rabbit'].map(suitImg).join('')
    : suitImg(s)
  const tag = (xy, cls, inner) =>
    `<span style="${place(xy)}" class="${cls}">${inner}</span>`
  return `<div class="clearing ${highlight ? 'highlight' : ''} ${selected ? 'selected' : ''}">
 ${btn('site-' + i, '', 'site', `style="left:${x}%;top:${y}%" title="${sites[i]}" aria-label="${sites[i]} · ${s}"`)}
 ${tag(badgePosition, 'suitmark', badge)}
 ${ground}
 ${tag([Math.min(852, Math.max(48, center[0])), center[1]], 'camp count' + size, warriors)}
 ${tokens ? tag([x * 9, Math.min(Math.max(y * 6.5 + 43, ...slots.map((pt) => pt[1] + 31)), 605)], 'extras', tokens) : ''}
 </div>`
}
function controls() {
  if (!human(g))
    return `<div class="thinking">${img(art[g.f])}<p>${g.log[0].text}</p></div>${btn('skip', 'Finish computer turns', 'small')}`
  const filtered = filter.kind || filter.i != null
  if (filtered) {
    let info = ''
    if (filter.i != null) {
      const i = filter.i,
        b = g.board[i]
      info = `<h3>${suitImg(g.suits[i])} ${sites[i]}</h3><p>${short[ruler(b)] || 'Nobody'} rule here · ${[...b.p.filter((t) => !['plot', 'station'].includes(t)), ...specialPieces(b, i), b.ruin ? 'ruin' : '', b.wood ? b.wood + ' wood' : ''].filter(Boolean).map(title).join(', ') || 'No buildings'}</p>`
    }
    if (
      filter.i == null &&
      hints[filter.kind] &&
      !(filter.kind === 'Recruit' && g.f)
    )
      info += '<p>' + hints[filter.kind] + '</p>'
    let list = active()
    if (filter.kind === 'Service') {
      const offers = list.filter((a) => a.merch)
      if (offers.length)
        info +=
          '<div class="offers shop">' +
          offers
            .map((a) =>
              btn(
                'do-' + options.indexOf(a),
                card(a.merch) +
                  '<span>' +
                  head(g.f) +
                  ' × ' +
                  a.cost +
                  '</span>',
                'offer',
                'aria-label="Buy ' + a.label + '"',
              ),
            )
            .join('') +
          '</div>'
      list = list.filter((a) => !a.merch)
      if (!list.length)
        return (
          '<div class="selecting">' +
          btn('cancel', '‹ All actions', 'small') +
          info +
          '</div>'
        )
    }
    let content
    const groups = groupActions(list)
    if (
      filter.i == null &&
      !groups.some((group) => group.field) &&
      list.length > 0 &&
      list.every((a) => a.i != null)
    ) {
      content = [...new Set(list.map((a) => a.i))]
        .map((i) => btn('site-' + i, suitImg(g.suits[i]) + sites[i], 'choice'))
        .join('')
    } else {
      content =
        groups
          .map((group) => {
            const a = group.first
            const suitIcon = a.required
              ? suitImg(a.required)
              : group.field && a.i != null
                ? suitImg(g.suits[a.i])
                : ''
            return btn(
              'do-' + options.indexOf(a),
              suitIcon +
                '<b>' +
                showName(a.kind) +
                '</b> ' +
                targetLabel(group) +
                (group.field
                  ? '<span class="nextCard" aria-hidden="true"> ›</span>'
                  : ''),
              'choice',
            )
          })
          .join('') || '<p>No actions available here right now.</p>'
    }
    return `<div class="selecting">${btn('cancel', '‹ All actions', 'small')} ${filter.kind ? '<strong>' + showName(filter.kind) + '</strong>' : ''}${info}${content}</div>`
  }
  const advance = options.find((a) => a.kind === 'End' || a.kind === 'Next')
  const kinds = [
    ...new Set(options.filter((a) => a !== advance).map((a) => a.kind)),
  ]
  return `<div class="actions">${kinds.map((k) => btn('kind-' + k, img(actionArt(k)) + showName(k), 'action')).join('')}</div>
 ${g.f === 9 && g.stage === 'Daylight' ? '<div class="queue">' + g.retinue.map((r, i) => (g.retinueUsed.includes(i) ? '' : '<span>' + suitImg(suit(r.card)) + r.order + '</span>')).join('') + '</div>' : g.f === 1 ? '<div class="queue">' + (g.stage === 'Birdsong' ? commitments(g) : g.queue).map((c) => '<span>' + suitImg(suit(c.card)) + c.kind + '</span>').join('') + '</div>' : ''}
 ${advance ? stripe('do-' + options.indexOf(advance), advance.label) : ''}`
}
function save() {
  saved = write(key, g)
}
function board(before, previousBurrow) {
  clearZoom()
  screen = 'board'
  clearTimeout(timer)
  track()
  const { f, seats, players, stage, winner } = g
  if (winner !== null) {
    const team = g.team?.includes(winner)
      ? g.team
      : [
          winner,
          ...seats.filter(
            (d) => vagabond(d) && traveler(g, d).partner === winner,
          ),
        ]
    if (g.scenario && team.includes(seats[0]))
      write('root.challenges', {
        ...read('root.challenges', {}),
        [g.scenario]: Math.max(
          read('root.challenges', {})[g.scenario] || 0,
          (g.tier || 0) + 1,
        ),
      })
    app.innerHTML = `<section class="end"><div class="sheet">${img(art[winner])}<h2>${team.map((n) => factions[n]).join(' & ')} win!</h2><p>Round ${g.round} · ${players[winner].vp} victory points</p>
  <h3>${seats.map((p) => head(p) + players[p].vp).join(' &nbsp; ')}</h3>${stripe('home', 'Main Menu')}</div></section>`
    return
  }
  if (g.pass) {
    fitMap()
    app.innerHTML = `<section class="end"><div class="sheet">${img(art[f])}<p>Pass the device to</p><h2>${factions[f]}</h2>${stripe('ready', 'Begin turn')}${btn('home', 'Main Menu', 'small')}</div></section>`
    return
  }
  options = human(g) ? actions(g) : []
  if (f === 1 && g.pickLeader) {
    app.innerHTML = `<section class="end"><div class="sheet opening">
    <h2>${head(1)} Choose your Eyrie leader</h2>
    <p>Your opening hand</p><div>${hand(g).map(card).join('')}</div>
    <p>Each leader starts with two loyal viziers.</p>
    ${options
      .map(({ label, leader }) =>
        btn(
          'opening-' + leader,
          '<b>' +
            label +
            '</b><br>' +
            commitments({ ...g, leader })
              .map((c) => c.kind)
              .join(' + '),
          'small',
        ),
      )
      .join('')}
    </div></section>`
    return
  }
  app.innerHTML = `<section class="game seats-${seats.length}">
 <header><div class="round">Round ${g.round}<br>${img('vp', 'suit')}${g.goal} VP</div>
 ${seats.map((p) => btn('faction-' + p, head(p) + '<span>' + short[p] + '</span> ' + players[p].vp, 'score f' + p + (p === f ? ' current' : ''), 'aria-label="' + factions[p] + ' ' + players[p].vp + ' points"')).join('')}
 <div class="tools">${icon('log', 'log', 'Game log')}${icon('rules', 'book', 'How to play')}${icon('settings', 'gear', 'Settings')}</div></header>
 <div class="table"><div class="map ${g.map} ${flatPieces() ? 'flat' : 'miniatures'}">${overlays()}${g.board.map(marker).join('')}</div></div>
 <aside class="f${f}"><button data-id="faction-${f}" class="turn">${head(f)}${img(stage === 'Birdsong' ? 'dawn' : stage === 'Evening' ? 'dusk' : 'day')}<div><h3>${factions[f]}</h3>${stage} · Round ${g.round}</div></button>
 <div class="status" aria-live="polite"><strong>${status()}</strong><div>${resources()}</div></div>
 <div class="choices">${controls()}</div>
 <div class="hand"><div>Hand · ${hand(g).length} ${history.length && human(g) ? btn('undo', '↶ Undo', 'undo') : ''}</div>
 ${
   human(g)
     ? hand(g)
         .map((k, i) => btn('card-' + i, card(k), 'handcard'))
         .join('')
     : ''
 }</div>
 </aside>
 </section>`
  const map = app.querySelector('.map')
  mountain(
    map.querySelector('.terrain'),
    map.querySelector('.terrainSource'),
    g.closed,
  )
  const scale = mapZoom(map)
  animatePieces(map, before, g.board, previousBurrow > g.burrow, scale)
  if (!human(g) && !popup.open)
    timer = setTimeout(computer, prefs.fast ? 190 : 780)
}
function computer() {
  if (screen !== 'board' || human(g) || popup.open || g.winner !== null) return
  const previousBurrow = g.burrow
  const prior = prefs.fast ? null : structuredClone(g.board)
  play(g, ...choose(g))
  save()
  if (human(g)) sound('ui-turnbanner')
  board(prior, previousBurrow)
  if (g.battle && !prefs.fast) showBattle(true)
}
function perform(a, n) {
  const before = structuredClone(g)
  play(g, a, n)
  if (before.f === g.f && g.winner === null) {
    if (
      g.battle ||
      (a.kind === 'Advance' && a.d != null) ||
      [
        'Battle',
        'Hire',
        'Give',
        'Repel',
        'Ally',
        'Ability',
        'Special',
        'Journey',
        'Market',
        'Sail',
        'Reroll',
        'End',
        'Rest',
        'Craft',
        'Flip',
        'Expose',
        'Draw',
        'Delve',
        'Sanctify',
        'Service',
      ].includes(a.kind) ||
      a.k === 'codebreakers' ||
      a.k === 'stand_and_deliver' ||
      a.k === 'tax_collector' ||
      a.k === 'better_burrow_bank'
    )
      history = []
    else history.push(before)
  } else history = []
  filter = {}
  save()
  board(before.board, before.burrow)
  if (g.battle) return showBattle(false)
  if (g.winner !== null) return
  if (g.reveal != null) {
    modal(
      short[g.reveal] + ' hand',
      g.players[g.reveal].hand.map(card).join(''),
      'guide',
    )
    g.reveal = null
    save()
  }
}
let stopBattle
function showBattle(auto) {
  const b = { ...g.battle }
  if (b.target) b.target = battleArt(b.target)
  modal(
    (b.dice ? 'Battle' : 'Ambush') + ' at ' + sites[b.i],
    battlePanel(b, g.map, img, lossSummary) +
      '<div class="combatActions">' +
      (b.ambushed && b.dice ? '<p>Ambush dealt 2 earlier hits.</p>' : '') +
      stripe('close', 'Continue') +
      btn('replay', 'Replay', 'small') +
      '</div>',
    'combat',
  )
  stopBattle = runBattle(popup, b, sound, auto ? closeModal : null)
}
let picker
function chooseCards(group) {
  picker = cardPicker(g, group)
  picker.selected = new Set()
  const { prompt, count, choices } = picker
  const label = targetLabel(group)
  const tiles = choices
    .map(({ cards, note, action }, i) => {
      const name = cards.map(cardName).join(' + ')
      return btn(
        'payment-' + i,
        cards.map(card).join('') +
          '<span>' +
          (action?.item ? item(action.item) : '') +
          name +
          (note ? ' · ' + note : '') +
          '</span>',
        'offer payment',
        count > 1 ? 'aria-pressed="false"' : '',
      )
    })
    .join('')
  modal(
    showName(group.first.kind) + (label ? ' · ' + label : ''),
    `<h3>${prompt}</h3><div class="offers">${tiles}</div>
    <div class="pickerButtons">${btn('close', 'Cancel', 'small')}${count > 1 ? btn('confirmCards', '', 'small', 'disabled') : ''}</div>`,
    'cardPicker',
  )
  if (count > 1) updatePicker()
}
function selectedCards() {
  return [...picker.selected].flatMap((i) => picker.choices[i].cards)
}
function updatePicker() {
  const { selected, count, choices, legal } = picker
  const chosen = selectedCards()
  popup.querySelectorAll('.payment').forEach((tile, i) => {
    const on = selected.has(i)
    tile.setAttribute('aria-pressed', String(on))
    tile.disabled =
      !on &&
      (selected.size === count || !legal([...chosen, ...choices[i].cards]))
  })
  const confirm = popup.querySelector('[data-id="confirmCards"]')
  confirm.disabled = chosen.length !== count || !legal(chosen)
  confirm.textContent = 'Confirm · ' + chosen.length + ' / ' + count
}
function spendCards(a) {
  picker = null
  popup.close()
  if (a.max > (a.min ?? 1)) return moveAmount(a)
  perform(a)
}
function moveAmount(a) {
  if (a.fromBurrow) {
    modal(
      a.kind === 'Dig' ? 'Dig a tunnel' : 'Deploy from Burrow',
      `<h3>${suitImg(g.suits[a.i])} ${a.label}</h3>
      <div class="burrowCounts" aria-live="polite">
        <div>${img(flatPieces() ? 'head6' : 'mini-6')}<b id="amount">${a.max}</b><span>Moving</span></div>
        <div>${img(flatPieces() ? 'burrowToken' : 'mini-burrow')}<b id="remaining">${g.burrow - a.max}</b><span>Left in Burrow</span></div>
      </div>
      <div class="burrowSlider">
        ${btn('fewer', '−', 'small', 'aria-label="Move one fewer warrior"')}
        <input type="range" aria-label="Warriors to move" id="quantity" min="${a.min}" max="${a.max}" value="${a.max}">
        ${btn('more', '+', 'small', 'aria-label="Move one more warrior"')}
      </div>
      ${stripe('move-' + options.indexOf(a), a.kind === 'Dig' ? 'Dig tunnel' : 'Deploy')}`,
      'burrowMove',
    )
    updateQuantity(popup.querySelector('#quantity'))
    return
  }
  modal(
    'Move warriors',
    `<p>${a.label}</p><input type="range" id="quantity" min="1" max="${a.max}" value="${a.max}"><h3 id="amount">${a.max}</h3>${stripe('move-' + options.indexOf(a), 'Move')}`,
  )
}
function updateQuantity(input) {
  const n = input.valueAsNumber
  popup.querySelector('#amount').textContent = n
  if (!popup.classList.contains('burrowMove')) return
  popup.querySelector('#remaining').textContent = g.burrow - n
  popup.querySelector('[data-id=fewer]').disabled = n <= Number(input.min)
  popup.querySelector('[data-id=more]').disabled = n >= Number(input.max)
}
function closeModal() {
  picker = null
  stopBattle?.()
  stopBattle = null
  clearZoom()
  popup.close()
  if (screen === 'setup') setup()
  if (screen === 'board') board()
}
function click(id) {
  sound('ui-button1')
  track()
  const [cmd, val] = id.split('-'),
    v = Number(val)
  switch (cmd) {
    case 'home':
      home()
      break
    case 'replay':
      stopBattle?.()
      showBattle(false)
      break
    case 'close':
      closeModal()
      break
    case 'settings':
      settings()
      break
    case 'rules':
      rules()
      break
    case 'fullscreen':
      ;(document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      )
        .then(settings)
        .catch(() => {})
      break
    case 'credits':
      modal(
        'Root',
        `<p>Game design by Cole Wehrle. Art by Kyle Ferrin.</p><p>Unofficial browser adaptation with artwork and audio from Root Digital by Dire Wolf and tabletop materials from the existing Root project. Original game by Leder Games.</p>`,
      )
      break
    case 'continue':
      filter = {}
      history = []
      board()
      break
    case 'solo':
    case 'multi':
      seatIndex = 0
      solo = cmd === 'solo'
      config = {
        seats: [0, 1, 2, 3],
        humans: solo ? [0] : [0, 1, 2, 3],
        goal: 30,
        bots: {},
        map: 'autumn',
        hires: [],
        landmarks: [],
        side: 'Auto',
        character: 'Classic',
        difficulty: 'Normal',
      }
      setup()
      break
    case 'bot':
      if (config.bots[v]) delete config.bots[v]
      else config.bots[v] = { level: 'Medium', traits: [] }
      world(tab, true)
      break
    case 'trait': {
      const f = Math.floor(v / 4)
      toggleChoice(config.bots[f].traits, bots[f][2][v % 4], 4)
      world(tab, true)
      break
    }
    case 'draft':
      config.draft = !config.draft
      world(tab, true)
      break
    case 'revealDraft':
      drawDraft()
      break
    case 'draftPick':
      draft.chosen = v
      drawDraft()
      break
    case 'keep':
      toggleChoice(draft.kept, v, 3)
      drawDraft()
      break
    case 'lock': {
      draft.seats[draft.index] = draft.chosen
      draft.pool.splice(draft.pool.indexOf(draft.chosen), 1)
      draft.hands[draft.index] = draft.kept.map(
        (i) => draft.hands[draft.index][i],
      )
      draft.index--
      nextDraft()
      break
    }
    case 'world':
      world(val)
      break
    case 'done':
      popup.close()
      setup()
      break
    case 'map':
      config.map = val
      world(tab, true)
      break
    case 'land': {
      if (!(
        (config.map === 'lake' && val === 'Ferry') ||
        (config.map === 'mountain' && val === 'Tower')
      ))
        toggleChoice(config.landmarks, val, 2)
      world(tab, true)
      break
    }
    case 'shuffle':
      config.shuffle = !config.shuffle
      world(tab, true)
      break
    case 'randomhire':
      config.hires = config.hires.length ? [] : [-1]
      world(tab, true)
      break
    case 'pair':
      config.hires = config.hires.filter((x) => x !== -1)
      toggleChoice(config.hires, v, 3)
      world(tab, true)
      break
    case 'second': {
      const ix = config.seats.indexOf(10)
      if (ix >= 0) {
        config.humans = config.humans.filter((d) => d !== 10)
        if (config.seats.length === 2) config.seats[ix] = 0
        else config.seats.splice(ix, 1)
        seatIndex = 0
        resizeSeats(config.seats.length)
      } else {
        if (config.seats.length === 6) {
          const i = config.seats.findLastIndex((d) => d !== 3)
          config.humans = config.humans.map((d) =>
            d === config.seats[i] ? 10 : d,
          )
          config.seats[i] = 10
        } else {
          config.seats.push(10)
          if (!solo) config.humans.push(10)
        }
        if (config.character === 'Classic') config.character = 'Thief'
        config.secondChoice =
          config.character === 'Ranger' ? 'Tinker' : 'Ranger'
      }
      world(tab, true)
      break
    }
    case 'hero':
      config.character = val
      if (config.seats.includes(10)) {
        if (val === 'Classic') config.character = 'Thief'
        if (config.secondChoice === config.character)
          config.secondChoice = val === 'Ranger' ? 'Tinker' : 'Ranger'
      }
      world(tab, true)
      break
    case 'deck':
      config.alt = val === 'alt'
      world(tab, true)
      break
    case 'dominance':
      config.dominance = !config.dominance
      world(tab, true)
      break
    case 'tier':
      tier = v
      return click('challenge-' + popup.dataset.challenge)
    case 'challenge': {
      if (popup.dataset.challenge !== val) tier = 0
      popup.dataset.challenge = val
      const [name, roster, map, text] = challenges[val]
      modal(
        name,
        img(challengeIcon(val), 'medal') +
          '<div class="settingline">' +
          levels
            .slice(0, legendary[val] ? 3 : 2)
            .map((name, k) => picked('tier-' + k, name, k === tier, 'small'))
            .join('') +
          '</div><p>' +
          mapTitle(map) +
          ' · ' +
          preset(val, tier)
            .seats.map((x) => short[x])
            .join(' / ') +
          '</p><p>' +
          text +
          '</p><p><b>' +
          modifier(val, tier) +
          '</b></p>' +
          stripe('begin-' + val, 'Play as ' + short[+roster[0]]) +
          btn('world-challenges', 'Back', 'small'),
      )
      break
    }
    case 'begin': {
      if (g && g.winner === null)
        return modal(
          'Replace saved game?',
          stripe('scenario-' + val, 'Replace & Play') +
            btn('world-challenges', 'Cancel', 'small'),
        )
      return click('scenario-' + val)
    }
    case 'scenario':
      config = preset(val, tier)
      return click('new')
    case 'guide':
      fieldGuide()
      break
    case 'seat':
      seatIndex = v
      setup()
      break
    case 'toggle': {
      const f = config.seats[seatIndex]
      if (config.humans.includes(f)) {
        if (config.humans.length <= 2)
          return modal('Pass & Play', '<p>Keep at least two human players.</p>')
        config.humans = config.humans.filter((x) => x !== f)
      } else config.humans.push(f)
      setup()
      break
    }
    case 'pick': {
      const { seats, humans } = config
      const players = humans.map((f) => seats.indexOf(f))
      const other = seats.indexOf(v)
      if (other !== -1) seats[other] = seats[seatIndex]
      seats[seatIndex] = v
      config.humans = players.map((i) => seats[i])
      setup()
      break
    }
    case 'start':
      if (g && g.winner === null)
        return modal(
          'Start a new game?',
          '<p>This will replace your saved game.</p>' +
            stripe('new', 'Replace & Play') +
            btn('close', 'Cancel', 'small'),
        )
      return click('new')
    case 'new':
      if (config.draft) {
        draft = draftPool(config)
        return nextDraft()
      }
      popup.close()
      fitMap()
      g = start(config)
      filter = {}
      history = []
      save()
      board()
      break
    case 'opening':
      if (g.pickLeader && g.f === 1 && human(g)) {
        play(g, options[v])
        history = []
        save()
        board()
      }
      break
    case 'ready':
      g.pass = false
      board()
      break
    case 'burrow':
      inspectBurrow()
      break
    case 'deploy':
      popup.close()
      filter = { kind: 'Deploy' }
      board()
      break
    case 'stock':
      supply()
      break
    case 'craftnow':
      popup.close()
      perform(options[v])
      break
    case 'log':
      modal(
        'Game Log',
        g.log
          .map((e) => {
            if (e.battle) return battleEntry(e)
            const kind = e.text.split(' · ')[0]
            const symbol = /begin their turn/.test(e.text)
              ? 'dawn'
              : / VP$/.test(e.text)
                ? 'vp'
                : newIcons[kind] ||
                  icons[kind] ||
                  { End: 'dusk', Next: 'day' }[kind] ||
                  'log'
            return `<div class="entry f${e.f}">${head(e.f)}<div><b>${short[e.f]} · Round ${e.turn}</b><div>${e.text}</div></div>${img(symbol, 'eventIcon', '')}</div>`
          })
          .join('') || '<p>The first turn has just begun.</p>',
        'journal',
      )
      break
    case 'faction':
      details(v)
      break
    case 'skip':
      clearTimeout(timer)
      for (let i = 0; i < 300 && !human(g) && g.winner === null; i++)
        play(g, ...choose(g))
      save()
      board()
      break
    case 'undo':
      if (history.length) {
        g = history.pop()
        save()
        filter = {}
        board()
      }
      break
    case 'cancel':
      filter = {}
      board()
      break
    case 'kind': {
      const groups = groupActions(options.filter((a) => a.kind === val))
      if (groups.length === 1 && groups[0].field) return chooseCards(groups[0])
      filter = { kind: val }
      board()
      break
    }
    case 'card': {
      const face = hand(g)[v]
      sound('ui-button-rulespageturn')
      modal(cardName(face), card(face), 'inspected')
      break
    }
    case 'payment': {
      const choice = picker?.choices[v]
      if (!choice) return
      if (picker.count === 1)
        return spendCards(choice.action ?? picker.resolve(choice.cards))
      if (!picker.selected.delete(v)) picker.selected.add(v)
      updatePicker()
      break
    }
    case 'confirmCards': {
      const cards = selectedCards()
      if (cards.length === picker.count && picker.legal(cards))
        spendCards(picker.resolve(cards))
      break
    }
    case 'site': {
      if (!human(g)) return
      const matches = active().filter((a) => a.j === v && filter.i != null)
      if (filter.kind) {
        const targets = groupActions(
          matches.length ? matches : active().filter((a) => a.i === v),
        )
        if (targets.length === 1 && targets[0].field)
          return chooseCards(targets[0])
        if (filter.kind === 'Deploy' && targets.length === 1)
          return click('do-' + options.indexOf(targets[0].first))
      }
      const action = matches.length === 1 ? matches[0] : null
      if (matches.length > 1) {
        filter.j = v
        board()
        break
      }
      if (action) return click('do-' + options.indexOf(action))
      if (filter.i === v) filter = {}
      else if (active().some((a) => a.i === v)) filter.i = v
      else filter = { i: v }
      board()
      break
    }
    case 'do': {
      const a = options[v]
      if (!a) return
      const group = groupActions(active()).find((group) => group.first === a)
      if (group?.field) return chooseCards(group)
      if (a.max > (a.min ?? 1)) return moveAmount(a)
      if (
        a.kind === 'End' &&
        g.left > 0 &&
        (g.f === 0 ||
          vagabond(g.f) ||
          g.f === 7 ||
          g.f === 8 ||
          (g.f === 2 && g.stage === 'Evening'))
      )
        return modal(
          'End turn?',
          `<p>You have ${g.left} unused action(s).</p>${stripe('end-' + v, 'End turn')}${btn('close', 'Keep playing', 'small')}`,
        )
      perform(a)
      break
    }
    case 'fewer':
    case 'more': {
      const input = popup.querySelector('#quantity')
      if (cmd === 'more') input.stepUp()
      else input.stepDown()
      updateQuantity(input)
      break
    }
    case 'move':
    case 'end':
      popup.close()
      perform(
        options[v],
        Number(document.querySelector('#quantity')?.value || 1),
      )
      break
  }
}
installZoom(popup)
document.addEventListener('click', (e) => {
  clearZoom()
  const button = e.target.closest('button[data-id]')
  if (button) click(button.dataset.id)
  else if (e.target === popup) {
    const b = popup.getBoundingClientRect()
    if (
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
      closeModal()
  }
})
popup.addEventListener('cancel', (e) => {
  e.preventDefault()
  closeModal()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !popup.open) {
    if (screen === 'board' && Object.keys(filter).length) click('cancel')
    else if (screen === 'setup') home()
    else settings()
  }
})
document.addEventListener('input', (e) => {
  const { id, value, checked } = e.target
  if (id === 'quantity') updateQuantity(e.target)
  if (['music', 'sound', 'fast'].includes(id)) {
    prefs[id] = id === 'fast' ? checked : Number(value)
    write('root.settings', prefs)
    track()
  }
})
document.addEventListener('change', (e) => {
  const { id, value } = e.target
  if (e.target.name === 'pieces') {
    prefs.pieces = value
    write('root.settings', prefs)
    if (screen === 'board') board()
    return
  }
  if (id.startsWith('botlevel-')) {
    config.bots[id.split('-')[1]].level = value
    return
  }
  if (id === 'difficulty' || id === 'side' || id === 'secondChoice') {
    config[id] = value
    return
  }
  if (id === 'seats') {
    resizeSeats(Number(value))
  } else if (id === 'goal') config[id] = Number(value)
  else if (id === 'sound') sound('ui-button1')
})
home()
