// Positions on the illustrated boards, measured on a 900 by 650 reference plane.
// The last location in a clearing is held for its ruin until it is explored.
const plots = {
  autumn: [
    [[82, 84]],
    [
      [783, 139],
      [804, 171],
    ],
    [[727, 560]],
    [[134, 528]],
    [
      [462, 50],
      [510, 45],
    ],
    [
      [780, 347],
      [820, 315],
    ],
    [
      [491, 512],
      [522, 474],
    ],
    [
      [336, 582],
      [355, 548],
    ],
    [
      [73, 297],
      [114, 240],
    ],
    [
      [346, 173],
      [398, 223],
    ],
    [
      [553, 293],
      [589, 314],
      [548, 336],
    ],
    [
      [279, 385],
      [316, 354],
    ],
  ],
  winter: [
    [
      [109, 83],
      [146, 104],
    ],
    [
      [785, 151],
      [749, 182],
    ],
    [
      [761, 546],
      [747, 578],
    ],
    [
      [105, 516],
      [152, 521],
    ],
    [
      [335, 126],
      [349, 94],
    ],
    [[826, 391]],
    [
      [536, 486],
      [514, 461],
    ],
    [
      [339, 540],
      [327, 573],
    ],
    [
      [122, 271],
      [157, 296],
    ],
    [
      [548, 144],
      [512, 170],
    ],
    [
      [581, 293],
      [539, 279],
    ],
    [
      [317, 345],
      [363, 344],
    ],
  ],
}
// The warrior group stands on the free ground beside the building footprints.
const camps = {
  autumn: [
    [126, 91],
    [745, 164],
    [768, 547],
    [86, 529],
    [495, 88],
    [834, 353],
    [547, 514],
    [306, 549],
    [119, 283],
    [399, 179],
    [611, 282],
    [267, 343],
  ],
  winter: [
    [110, 126],
    [804, 192],
    [798, 559],
    [131, 482],
    [387, 123],
    [864, 375],
    [565, 444],
    [293, 526],
    [163, 249],
    [573, 177],
    [558, 332],
    [328, 300],
  ],
}
export function layout(map, [x, y], i, size, tree) {
  const cx = x * 9,
    cy = y * 6.5
  const slots =
    plots[map]?.[i].map((pair) => pair.slice()) ??
    Array.from({ length: size }, (_, n) => [
      cx + 34 * (n - (size - 1) / 2),
      cy + 18,
    ])
  if (tree) {
    // Choose the least crowded edge for the extra Elder Treetop space.
    const candidates = [
      [cx + 58, cy + 24],
      [cx - 48, cy + 25],
      [cx + 54, cy - 19],
      [cx - 32, cy - 36],
    ]
    const room = (pt) =>
      Math.min(
        ...[...slots, camps[map]?.[i] ?? [cx, cy - 19]].map((q) =>
          Math.hypot(q[0] - pt[0], q[1] - pt[1]),
        ),
      )
    slots.push(candidates.sort((a, b) => room(b) - room(a))[0])
  }
  return { slots, camp: camps[map]?.[i] ?? [cx, cy - 18] }
}
export const place = ([x, y]) => 'left:' + x / 9 + '%;top:' + y / 6.5 + '%'

// Centre of the two rows of six craftable items, and space for the
// off-map Burrow. Lake and Mountain have no printed item silhouettes.
export const mapFeatures = {
  autumn: { supply: [284, 35], burrow: [831, 465] },
  winter: { supply: [534, 54], burrow: [700, 290] },
  lake: { supply: [246, 31], burrow: [802, 49] },
  mountain: { supply: [264, 33], burrow: [826, 52] },
}
const itemRows = [
  ['bag', 'boot', 'crossbow', 'sword', 'tea', 'coin'],
  ['bag', 'boot', 'hammer', 'sword', 'tea', 'coin'],
]
export function itemSpaces({ stock, forge }) {
  return itemRows.flatMap((row, r) =>
    row.map((k) => {
      const first = r === 0 || !itemRows[0].includes(k)
      const filled = stock[k] > (first ? 0 : 1)
      return {
        kind: k,
        filled,
        reserved: filled && first && !!forge?.includes(k),
      }
    }),
  )
}

// Closed roads are printed on the playmat. Paint the surrounding mountain
// texture over each one independently without obscuring the main river.
const passes = {
  '8-11': [
    [95, 297],
    [192, 240],
    [222, 289],
    [129, 359],
    [103, 350],
  ],
  '11-4': [
    [284, 191],
    [397, 135],
    [435, 189],
    [317, 246],
    [298, 227],
  ],
  '4-1': [
    [542, 114],
    [691, 115],
    [696, 158],
    [652, 185],
    [531, 172],
  ],
  '7-9': [
    [350, 378],
    [495, 363],
    [522, 418],
    [357, 436],
  ],
  '9-5': [
    [611, 341],
    [756, 304],
    [773, 365],
    [621, 397],
  ],
  '6-2': [
    [561, 478],
    [704, 457],
    [728, 514],
    [566, 545],
  ],
}
export function passCenter(pair) {
  const outline = passes[pair.join('-')]
  return [0, 1].map(
    (axis) => outline.reduce((sum, p) => sum + p[axis], 0) / outline.length,
  )
}
let cached
export function mountain(canvas, source, closed) {
  if (!canvas) return
  const key = closed.map((p) => p.join('-')).join(',')
  const draw = () => {
    if (!canvas.isConnected) return
    if (cached?.key !== key) {
      const layer = document.createElement('canvas')
      layer.width = source.naturalWidth
      layer.height = source.naturalHeight
      const ctx = layer.getContext('2d'),
        sx = layer.width / 900,
        sy = layer.height / 650
      ctx.drawImage(source, 0, 0)
      ctx.scale(sx, sy)
      for (const pair of closed) {
        const outline = passes[pair.join('-')]
        if (!outline) continue
        ctx.save()
        const [x, y] = outline[0]
        ctx.beginPath()
        outline.forEach(([a, b], i) => {
          ctx.lineTo(a, b)
          const [c, d] = outline[(i + 1) % outline.length]
          const steps = Math.floor(Math.hypot(c - a, d - b) / 4)
          for (let j = 1; j < steps; j++) {
            const tooth = (j % 2 ? 1 : -1) * (1 + Math.sin(j * 5) * 1.5)
            ctx.lineTo(
              a + ((c - a) * j) / steps + tooth,
              b + ((d - b) * j) / steps + tooth,
            )
          }
        })
        ctx.closePath()
        ctx.clip()
        ctx.drawImage(
          source,
          679 * sx,
          540 * sy,
          216 * sx,
          105 * sy,
          x - 17,
          y - 78,
          219,
          160,
        )
        ctx.restore()
      }
      cached = { key, layer }
    }
    canvas.width = cached.layer.width
    canvas.height = cached.layer.height
    canvas.getContext('2d').drawImage(cached.layer, 0, 0)
  }
  if (source.naturalWidth) draw()
  else source.addEventListener('load', draw, { once: true })
}

// Only animate committed changes. Repainting a filter, modal or saved game is static.
export function animatePieces(map, before, after, fromBurrow, scale = 1) {
  if (!map || !before || matchMedia('(prefers-reduced-motion: reduce)').matches)
    return
  const origin = new Map()
  before.forEach((b, i) =>
    b.w.forEach((n, f) => {
      if (n > after[i].w[f]) origin.set(f, i)
    }),
  )
  for (const piece of map.querySelectorAll('[data-piece]')) {
    const { piece: type, at, slot } = piece.dataset,
      i = Number(at)
    const f = Number(type)
    if (Number.isNaN(f)) {
      if (before[i].p.filter((t) => t === type).length >= Number(slot)) continue
    } else if (before[i].w[f] >= after[i].w[f]) continue
    const from =
      f === 6 && fromBurrow
        ? map.querySelector('.burrow')
        : map.querySelector('[data-id="site-' + origin.get(f) + '"]')
    const box = piece.getBoundingClientRect(),
      start = from?.getBoundingClientRect()
    const dx = start
      ? start.left + start.width / 2 - box.left - box.width / 2
      : 0
    const dy = start
      ? start.top + start.height / 2 - box.top - box.height / 2
      : 0
    const jump = start
      ? Math.max(18, Math.hypot(dx, dy) * 0.23)
      : box.height * 0.8
    const frames = Array.from({ length: 17 }, (_, i) => {
      const t = i / 16
      const y = dy * (1 - t) - jump * (start ? 4 * t * (1 - t) : 1 - t * t)
      return {
        translate: (dx * (1 - t)) / scale + 'px ' + y / scale + 'px',
        opacity: start ? 1 : Math.min(1, t * 3),
        zIndex: 6,
      }
    })
    piece.animate(frames, { duration: start ? 440 : 310 })
  }
}
