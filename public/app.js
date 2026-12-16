import {
  start,
  actions,
  play,
  choose,
  factions,
  short,
  art,
  sites,
  suits,
  coords,
  links,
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
const card = (k) => img(k, 'card', cardName(k))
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
let g = read(key, null),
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
]
function setup() {
  screen = 'setup'
  const { seats, humans, leader } = config
  app.innerHTML = `<section class="setup">
 <div class="setupbar">${btn('home', '‹ Back', 'small')}<h2>${solo ? 'Solo Play' : 'Pass &amp; Play'}</h2>${icon('settings', 'gear', 'Settings')}</div>
 <p>${solo ? 'Choose your faction' : 'Choose a faction to switch between player and computer'}</p>
 <div class="factions">${factions
   .map((name, f) =>
     btn(
       'pick-' + f,
       `
 <div class="portrait">${img(art[f])}</div><h3>${name}</h3>
 <div class="role">${img(humans.includes(f) ? 'person' : 'bot')}${humans.includes(f) ? (solo ? 'You' : 'Player ' + (humans.indexOf(f) + 1)) : 'Computer'}</div><p>${tips[f]}</p>`,
       'faction f' +
         f +
         (humans.includes(f) ? ' selected' : '') +
         (seats.includes(f) ? '' : ' absent'),
     ),
   )
   .join('')}</div>
 <div class="setup-controls">
 <label>Factions <select id="seats">${[2, 3, 4].map((n) => `<option ${seats.length === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
 <label>Eyrie leader <select id="leader">${leaders.map((l, i) => `<option value="${i}" ${leader === i ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
 <label>Victory <select id="goal">${[15, 30].map((n) => `<option value="${n}" ${config.goal === n ? 'selected' : ''}>${n} VP</option>`).join('')}</select></label>
 </div>${stripe('start', 'Start Game')}</section>`
}
function settings() {
  modal(
    'Settings',
    `<div class="settings">${['music', 'sound'].map((id) => `<label>${id === 'music' ? 'Music' : 'Sound effects'}<input type="range" id="${id}" min="0" max="100" value="${prefs[id]}"></label>`).join('')}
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
 <h3>Move &amp; battle</h3>
 <p>Move any number of your warriors along one path. You must rule either end. Count warriors and buildings to decide who rules. The Eyrie win ties. The Vagabond moves freely and never rules.</p>
 <p>Roll two dice from 0 to 3. The attacker takes the higher roll unless the Alliance defends. Each side deals up to its warrior count in hits. Remove warriors first. A defenseless target takes an extra hit. Ambushes and battle effects trigger automatically.</p>
 <h3>Cards &amp; crafting</h3>
 <p>Bird cards are wild. Craft during Daylight using workshops, roosts, sympathy or hammers in the indicated suits. A crafting piece can be used once per turn. End your turn to draw. Excess cards above five are discarded automatically.</p>
 ${tips
   .map(
     (t, i) =>
       `<h3>${head(i)} ${factions[i]}</h3><p>${t} ${
         [
           'Sawmills produce one wood each at dawn. Spend three actions. March gives two moves in succession. Recruit once at every recruiter. Overwork spends a matching card for wood. Discard a bird card for an extra action. Field Hospitals automatically save groups of at least two cats with a matching card.',
           'Add one or two cards, at most one bird. Recruit, move, battle and build in order, matching the clearing suit. A move matches its origin. An impossible order causes turmoil. Lose a point per bird including viziers and change leaders.',
           'Revolt before spreading. Pay matching supporters. Three enemy warriors increase the spread cost. Mobilize cards for supporters or train officers with base suits. Each officer gives an evening action. Organize replaces a warrior with sympathy.',
           'Slip once for free before acting. Spend actions to travel, explore, aid with matching cards or quest with a matching card and two actions. Quests score for each completed quest of that suit. Damage reduces actions and prevents battle until repaired. Rest ends your turn.',
         ][i]
       }</p>`,
   )
   .join('')}
 <p><em>This browser adaptation uses simplified rules, especially for items, card timing and automated decisions.</em></p>${stripe('close', 'Got it')}`,
    'guide',
  )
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
function details(f) {
  const p = g.players[f]
  modal(
    factions[f],
    `<div class="detail">${img(art[f])}<p>${tips[f]}</p><h3>${p.vp} / ${g.goal} VP</h3></div>
 <p>${
   [
     ['sawmill', 'workshop', 'recruiter']
       .map((t) => title(t) + 's ' + count(g, t))
       .join(' · ') +
       ' · Wood ' +
       wood(g),
     leaders[g.leader] +
       ' · ' +
       count(g, 'roost') +
       ' roosts<br>' +
       commitments(g)
         .map((c) => suitImg(suit(c.card)) + c.kind)
         .join(' '),
     count(g, 'sympathy') +
       ' sympathy · ' +
       count(g, 'base') +
       ' bases · ' +
       g.officers +
       ' officers · ' +
       g.support.length +
       ' supporters',
     g.damaged +
       ' damaged · ' +
       g.quests.join(' / ') +
       ' quests (fox, rabbit, mouse)',
   ][f]
 }</p><p>Cards in hand · ${p.hand.length}</p>
 <p>Crafted powers · ${p.effects.map(cardName).join(', ') || 'None'}</p>
 <p>Items · ${p.items.map(title).join(', ') || 'None'}</p>`,
  )
}
function status() {
  const { f, left, stage } = g
  if (!human(g)) return 'Computer is playing…'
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
    (f === 3 && g.slip ? ' · Free slip' : '')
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
  ][g.f]
const hints = {
  Build: 'Choose an open slot in a clearing you rule.',
  Recruit: 'Add one warrior at each recruiter, once per turn.',
  Move: 'Choose a starting clearing, then a destination.',
  Battle: 'Choose a clearing and an opposing faction.',
  Overwork: 'Spend a matching card to produce one wood at a sawmill.',
  Craft: 'Craft with the matching suits shown on the card.',
  Decree: 'Choose a card and its order. Bird cards match any suit.',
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
      (filter.i == null || a.i === filter.i) &&
      (!filter.card || a.card === filter.card),
  )
function marker(b, i) {
  const s = suits[i],
    selected = filter.i === i
  const highlight =
    (filter.kind || filter.card || filter.i != null) &&
    active().some((a) => (filter.i != null ? a.j : a.i) === i)
  const pieces =
    b.p
      .map((t) => img((t === 'base' ? 'base_' + s : t) + 'Token', 'token', t))
      .join('') +
    (b.ruin ? img('ruinToken', 'token', 'ruin') : '') +
    (b.wood ? img('woodToken', 'token', 'wood') + b.wood : '')
  const warriors = b.w
    .map((n, f) =>
      n ? `<b class="unit f${f}">${head(f)}${f === 3 ? '' : n}</b>` : '',
    )
    .join('')
  return `<button data-id="site-${i}" aria-label="${sites[i]} · ${s}" title="${sites[i]}" style="left:${coords[i][0]}%;top:${coords[i][1]}%" class="site ${highlight ? 'highlight' : ''} ${selected ? 'selected' : ''}"><span>${suitImg(s)}${warriors}</span>${pieces ? '<span>' + pieces + '</span>' : ''}</button>`
}
function controls() {
  if (!human(g))
    return `<div class="thinking">${img(art[g.f])}<p>${g.log[0].text}</p></div>${btn('skip', 'Finish computer turns', 'small')}`
  const filtered = filter.kind || filter.i != null || filter.card
  if (filtered) {
    let info = ''
    if (filter.i != null) {
      const i = filter.i,
        b = g.board[i]
      info = `<h3>${suitImg(suits[i])} ${sites[i]}</h3><p>${short[ruler(b)] || 'Nobody'} rule here · ${[...b.p, b.ruin ? 'ruin' : '', b.wood ? b.wood + ' wood' : ''].filter(Boolean).map(title).join(', ') || 'No buildings'}</p>`
    }
    if (
      filter.i == null &&
      hints[filter.kind] &&
      !(filter.kind === 'Recruit' && g.f)
    )
      info += '<p>' + hints[filter.kind] + '</p>'
    if (filter.card)
      info += `<button class="peek" data-id="inspect">${card(filter.card)}</button>`
    const list = active()
    let content
    if (
      filter.i == null &&
      !filter.card &&
      list.length > 0 &&
      list.every((a) => a.i != null)
    ) {
      content = [...new Set(list.map((a) => a.i))]
        .map((i) => btn('site-' + i, suitImg(suits[i]) + sites[i], 'choice'))
        .join('')
    } else {
      content =
        list
          .map((a) =>
            btn(
              'do-' + options.indexOf(a),
              (a.card
                ? suitImg(suit(a.card))
                : a.required
                  ? suitImg(a.required)
                  : '') +
                '<b>' +
                showName(a.kind) +
                '</b> ' +
                a.label,
              'choice',
            ),
          )
          .join('') || '<p>No actions available here right now.</p>'
    }
    return `<div class="selecting">${btn('cancel', '‹ All actions', 'small')} ${filter.kind ? '<strong>' + showName(filter.kind) + '</strong>' : ''}${info}${content}</div>`
  }
  const advance = options.find((a) => a.kind === 'End' || a.kind === 'Next')
  const kinds = [
    ...new Set(options.filter((a) => a !== advance).map((a) => a.kind)),
  ]
  return `<div class="actions">${kinds.map((k) => btn('kind-' + k, img(icons[k]) + showName(k), 'action')).join('')}</div>
 ${g.f === 1 ? '<div class="queue">' + (g.stage === 'Birdsong' ? commitments(g) : g.queue).map((c) => '<span>' + suitImg(suit(c.card)) + c.kind + '</span>').join('') + '</div>' : ''}
 ${advance ? stripe('do-' + options.indexOf(advance), advance.label) : ''}`
}
function save() {
  saved = write(key, g)
}
function board() {
  screen = 'board'
  clearTimeout(timer)
  track()
  const { f, seats, players, stage, winner } = g
  if (winner !== null) {
    app.innerHTML = `<section class="end"><div class="sheet">${img(art[winner])}<h2>${factions[winner]} win!</h2><p>Round ${g.round} · ${players[winner].vp} victory points</p>
  <h3>${seats.map((p) => head(p) + players[p].vp).join(' &nbsp; ')}</h3>${stripe('home', 'Main Menu')}</div></section>`
    return
  }
  if (g.pass) {
    app.innerHTML = `<section class="end"><div class="sheet">${img(art[f])}<p>Pass the device to</p><h2>${factions[f]}</h2>${stripe('ready', 'Begin turn')}${btn('home', 'Main Menu', 'small')}</div></section>`
    return
  }
  options = human(g) ? actions(g) : []
  app.innerHTML = `<section class="game">
 <header><div class="round">Round ${g.round}<br>${img('vp', 'suit')}${g.goal} VP</div>
 ${seats.map((p) => btn('faction-' + p, head(p) + '<span>' + short[p] + '</span> ' + players[p].vp, 'score f' + p + (p === f ? ' current' : ''), 'aria-label="' + factions[p] + ' ' + players[p].vp + ' points"')).join('')}
 <div class="tools">${icon('log', 'log', 'Game log')}${icon('rules', 'book', 'How to play')}${icon('settings', 'gear', 'Settings')}</div></header>
 <div class="table"><div class="map">${g.board.map(marker).join('')}</div></div>
 <aside class="f${f}"><div class="turn">${img(stage === 'Birdsong' ? 'dawn' : stage === 'Evening' ? 'dusk' : 'day')}<div><h3>${factions[f]}</h3>${stage} · Round ${g.round}</div></div>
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
  if (!human(g) && !popup.open)
    timer = setTimeout(computer, prefs.fast ? 90 : 780)
}
function computer() {
  if (screen !== 'board' || human(g) || popup.open || g.winner !== null) return
  play(g, ...choose(g))
  save()
  if (human(g)) sound('ui-turnbanner')
  else if (g.battle && !prefs.fast) sound('ui-battle-diceroll1')
  board()
}
function perform(a, n) {
  const before = structuredClone(g)
  play(g, a, n)
  if (before.f === g.f && g.winner === null) {
    if (
      g.battle ||
      a.kind === 'Battle' ||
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
  board()
  if (g.winner !== null) return
  if (g.battle) {
    const { f, d, dice, a, r, i } = g.battle
    sound('ui-battle-diceroll1')
    modal(
      'Battle at ' + sites[i],
      `<div class="dice">${[f, d].map((p, j) => `<div>${head(p)}<h3>${short[p]}</h3><b>${dice[j]}</b><p>${j ? r : a} hits dealt</p></div>`).join('')}</div>${stripe('close', 'Continue')}`,
    )
  } else if (g.reveal != null) {
    modal(
      short[g.reveal] + ' hand',
      g.players[g.reveal].hand.map(card).join(''),
      'guide',
    )
    g.reveal = null
    save()
  }
}
function closeModal() {
  popup.close()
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
      solo = cmd === 'solo'
      config = {
        seats: [0, 1, 2, 3],
        humans: solo ? [0] : [0, 1, 2, 3],
        goal: 30,
        leader: 0,
      }
      setup()
      break
    case 'pick':
      if (!config.seats.includes(v)) {
        config.seats = [0, 1, 2, 3].slice(0, v + 1)
        if (!solo) {
          config.humans.push(v)
          setup()
          return
        }
      }
      if (solo) config.humans = [v]
      else if (config.humans.includes(v)) {
        if (config.humans.length > 2)
          config.humans = config.humans.filter((f) => f !== v)
        else
          return modal(
            'Pass & Play',
            '<p>Keep at least two human players. Select a computer faction to add another player.</p>',
          )
      } else config.humans.push(v)
      setup()
      break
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
      popup.close()
      g = start(config)
      filter = {}
      history = []
      save()
      board()
      break
    case 'ready':
      g.pass = false
      board()
      break
    case 'log':
      modal(
        'Game Log',
        g.log
          .map(
            (e) =>
              `<p class="entry">${head(e.f)} <b>${e.turn}</b> · ${e.text}</p>`,
          )
          .join(''),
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
    case 'kind':
      filter = { kind: val }
      board()
      break
    case 'card':
      filter = { card: hand(g)[v] }
      sound('ui-button-rulespageturn')
      board()
      break
    case 'inspect':
      modal(cardName(filter.card), card(filter.card), 'inspected')
      break
    case 'site': {
      if (!human(g)) return
      const action = active().find((a) => a.j === v && filter.i != null)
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
      if (a.max > 1) {
        modal(
          'Move warriors',
          `<p>${a.label}</p><input type="range" id="quantity" min="1" max="${a.max}" value="${a.max}"><h3 id="amount">${a.max}</h3>${stripe('move-' + v, 'Move')}`,
        )
        return
      }
      if (
        a.kind === 'End' &&
        g.left > 0 &&
        (g.f === 0 || g.f === 3 || (g.f === 2 && g.stage === 'Evening'))
      )
        return modal(
          'End turn?',
          `<p>You have ${g.left} unused action(s).</p>${stripe('end-' + v, 'End turn')}${btn('close', 'Keep playing', 'small')}`,
        )
      perform(a)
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
document.addEventListener('click', (e) => {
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
  if (id === 'quantity') document.querySelector('#amount').textContent = value
  if (['music', 'sound', 'fast'].includes(id)) {
    prefs[id] = id === 'fast' ? checked : Number(value)
    write('root.settings', prefs)
    track()
  }
})
document.addEventListener('change', (e) => {
  const { id, value } = e.target
  if (id === 'seats') {
    config.seats = [0, 1, 2, 3].slice(0, Number(value))
    config.humans = solo
      ? [config.seats.includes(config.humans[0]) ? config.humans[0] : 0]
      : [...config.seats]
    setup()
  } else if (id === 'leader' || id === 'goal') config[id] = Number(value)
  else if (id === 'sound') sound('ui-button1')
})
home()
