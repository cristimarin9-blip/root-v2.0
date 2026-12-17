let preview, hold, original
export function clearZoom() {
  clearTimeout(hold)
  preview?.remove()
  preview = original = null
}

export function installZoom(dialog) {
  let suppress
  function find(target) {
    if (!(target instanceof Element) || target.closest('.inspected,.cardZoom'))
      return
    return (
      target.closest('.card') ||
      target.closest('button')?.querySelector('.card')
    )
  }
  function show(card) {
    if (!card.isConnected) return
    clearZoom()
    original = card
    const anchor = card.getBoundingClientRect()
    preview = document.createElement('div')
    preview.className = 'cardZoom'
    preview.setAttribute('aria-hidden', 'true')
    preview.append(card.cloneNode(true))
    ;(dialog.open ? dialog : document.body).append(preview)
    const { width, height } = preview.getBoundingClientRect()
    const left =
      anchor.right + width + 18 < innerWidth
        ? anchor.right + 12
        : anchor.left - width - 12
    preview.style.left =
      Math.max(8, Math.min(innerWidth - width - 8, left)) + 'px'
    preview.style.top =
      Math.max(
        8,
        Math.min(
          innerHeight - height - 8,
          anchor.top + (anchor.height - height) / 2,
        ),
      ) + 'px'
  }
  document.addEventListener('pointerover', (e) => {
    const card = find(e.target)
    if (e.pointerType === 'mouse' && card && card !== find(e.relatedTarget))
      show(card)
  })
  document.addEventListener('pointerout', (e) => {
    if (find(e.target) !== find(e.relatedTarget)) clearZoom()
  })
  document.addEventListener('focusin', (e) => {
    const card = find(e.target)
    if (card && e.target.matches(':focus-visible')) show(card)
  })
  document.addEventListener('focusout', clearZoom)
  document.addEventListener('pointerdown', (e) => {
    suppress = null
    const card = find(e.target)
    if (card && e.pointerType !== 'mouse')
      hold = setTimeout(() => {
        suppress = card
        show(card)
      }, 380)
  })
  document.addEventListener('contextmenu', (e) => {
    if (find(e.target)) e.preventDefault()
  })
  document.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') clearZoom()
  })
  document.addEventListener('pointercancel', clearZoom)
  document.addEventListener(
    'click',
    (e) => {
      if (suppress && find(e.target) === suppress) {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
      suppress = null
    },
    true,
  )
  document.addEventListener(
    'scroll',
    () => {
      if (original?.matches(':hover') && !suppress) show(original)
      else clearZoom()
    },
    true,
  )
  window.addEventListener('resize', clearZoom)
  dialog.addEventListener('close', clearZoom)
}
