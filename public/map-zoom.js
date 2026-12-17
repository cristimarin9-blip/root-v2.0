// Keep the viewport across board repaints. A new match or handoff starts at fit.
let scale = 1,
  x = 0,
  y = 0
const clamp = (v, n) => Math.max(-n, Math.min(n, v))
export function fitMap() {
  scale = 1
  x = y = 0
}
const resize = new ResizeObserver((entries) => {
  for (const { target } of entries) if (target.isConnected) target.refreshMap()
})
export function mapZoom(map) {
  const table = map.parentElement
  table.insertAdjacentHTML(
    'beforeend',
    `<div class="mapZoom" role="group" aria-label="Map zoom">
  <button aria-label="Zoom out">−</button><button aria-label="Fit map"></button><button aria-label="Zoom in">+</button></div>`,
  )
  const [less, reset, more] = table.querySelectorAll('.mapZoom button')
  function render() {
    x = clamp(x, Math.max(0, (map.offsetWidth * scale - table.clientWidth) / 2))
    y = clamp(
      y,
      Math.max(0, (map.offsetHeight * scale - table.clientHeight) / 2),
    )
    map.style.transform = `translate(${x}px,${y}px) scale(${scale})`
    map.classList.toggle('pannable', scale > 1)
    reset.textContent = Math.round(scale * 100) + '%'
    less.disabled = scale === 1
    more.disabled = scale === 4
  }
  function zoom(factor, px = 0, py = 0) {
    const next = Math.max(1, Math.min(4, scale * factor))
    x = px + ((x - px) * next) / scale
    y = py + ((y - py) * next) / scale
    scale = next
    render()
  }
  less.onclick = () => zoom(1 / 1.4)
  more.onclick = () => zoom(1.4)
  reset.onclick = () => {
    fitMap()
    render()
  }
  table.tabIndex = 0
  table.setAttribute(
    'aria-label',
    'Map. Use plus and minus to zoom, arrow keys to pan, 0 to fit.',
  )
  table.onkeydown = (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    switch (e.key) {
      case '=':
      case '+':
        more.click()
        break
      case '-':
        less.click()
        break
      case '0':
        reset.click()
        break
      case 'ArrowUp':
        y += 50
        break
      case 'ArrowDown':
        y -= 50
        break
      case 'ArrowLeft':
        x += 50
        break
      case 'ArrowRight':
        x -= 50
        break
      default:
        return
    }
    e.preventDefault()
    render()
  }
  function relative(e) {
    const rect = table.getBoundingClientRect()
    return [
      e.clientX - rect.left - rect.width / 2,
      e.clientY - rect.top - rect.height / 2,
    ]
  }
  table.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) return
      e.preventDefault()
      zoom(
        Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), 160) * 0.0025),
        ...relative(e),
      )
    },
    { passive: false },
  )
  let dragging = false
  const fingers = new Map()
  function gesture() {
    const [a, b = a] = fingers.values()
    return [
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])),
    ]
  }
  map.onpointerdown = (e) => {
    if (e.button !== 0 || fingers.size >= 2) return
    dragging = !!fingers.size
    fingers.set(e.pointerId, relative(e))
    // Capture on the original control so a tap can still select it.
    e.target.setPointerCapture(e.pointerId)
  }
  map.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return
    const [cx, cy, d] = gesture()
    const pt = relative(e)
    if (!dragging && Math.hypot(pt[0] - cx, pt[1] - cy) < 5) return
    dragging = true
    fingers.set(e.pointerId, pt)
    const [mx, my, dist] = gesture()
    x += mx - cx
    y += my - cy
    zoom(dist / d, mx, my)
  }
  map.onpointerup =
    map.onpointercancel =
    map.onlostpointercapture =
      (e) => fingers.delete(e.pointerId)
  map.addEventListener(
    'click',
    (e) => {
      if (dragging && e.detail) {
        e.stopPropagation()
        e.preventDefault()
      }
    },
    true,
  )
  resize.disconnect()
  table.refreshMap = render
  resize.observe(table)
  render()
  return scale
}
