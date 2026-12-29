// Keep the original controls and event targets, including the keyboard order.
// The dock stays in the document flow and releases before the feature slider.
export function mountSections(root, landing) {
  const find = selector => root.querySelector(selector)
  const model = find('#model')
  const header = document.querySelector('.site-logo + .header')
  const bar = find('.machine-showroom__bar')
  const choice = bar.querySelector('.machine-choice')
  const back = choice.querySelector('.machine-hero__back')
  const offer = bar.querySelector('.machine-offer')
  const head = find('.machine-hero__head')
  const nav = bar.querySelector('nav')
  const spread = document.createElement('div')
  spread.className = 'model-spread'
  model.after(spread)
  head.querySelector('h1').prepend(back)
  find('.machine-hero__facts').append(offer)
  offer.querySelector('.machine-offer__amount').prepend(offer.querySelector('[data-price]'))
  // Only the pinned row shows these. Keep one picker so its focus, deck
  // position and disclosure state survive both scrolling and resizing.
  const exit = back.cloneNode(false)
  exit.className = 'machine-hero__back model-dock__back'
  exit.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    back.click()
  })
  choice.prepend(exit)
  choice.insertAdjacentHTML('beforeend', `
    <div class="model-dock__current button machine-model"><span></span> <span class="machine-model__chassis"></span></div>`)
  bar.className = 'model-dock'
  nav.className = 'model-dock__links'
  nav.insertAdjacentHTML('afterbegin','<button type="button" data-section="overview">Описание</button>')
  // The full-width package section follows documents on the detail page.
  nav.append(nav.querySelector('[data-section="packages"]'))
  const quote = offer.querySelector('[data-doc="КП"]').cloneNode(true)
  quote.classList.add('model-dock__quote')
  quote.setAttribute('aria-label','Получить КП')
  quote.querySelector('.cta-verb').textContent = 'Получить '
  quote.inert = true
  nav.after(quote)
  spread.append(bar,find('#overview'),find('#film'),find('#gallery'),find('#features'),find('.machine-params--split'))
  const profile = find('.machine-profile__aside')

  nav.querySelector('[data-section="documents"]').textContent = 'Документы'
  const links = Array.from(nav.querySelectorAll('button'))
  for (const link of links) {
    link.classList.remove('caption')
    link.classList.add('param')
    link.setAttribute('aria-controls', link.dataset.section)
  }
  let active, frame = 0
  const menuHeight = () => {
    if (header.classList.contains('header--fixed')) return header.offsetHeight
    const cap = parseFloat(getComputedStyle(document.documentElement).fontSize)
    return Math.max(header.offsetHeight, cap * 4.5)
  }
  const dockHeight = () => bar.offsetHeight
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function update() {
    frame = 0
    if (root.hidden) return
    const menu = header.classList.contains('header--fixed') ? menuHeight() : 0
    const rect = spread.getBoundingClientRect()
    const pinned = rect.top <= menu + 1
    bar.classList.toggle('is-docked',pinned)
    if (quote.inert === pinned) quote.inert = !pinned
    const threshold = menu + dockHeight() + Math.min(innerHeight * .28,230)
    const visible = links.filter(link => !link.hidden)
    let current
    if (rect.top <= threshold && rect.bottom > dockHeight()) {
      for (const button of visible) {
        const section = find('#'+button.dataset.section)
        // Short document lists stop lower to keep the vehicle card on screen.
        const limit = button.dataset.section === 'documents' ? landing(section,threshold) : threshold
        if (section.getBoundingClientRect().top <= limit + 1) current = button
      }
      if (!find('#comparison').hidden && find('#comparison').getBoundingClientRect().top <= threshold)
        current = visible.find(link => link.dataset.section === 'packages')
    }
    if (active === current) return
    active?.removeAttribute('aria-current')
    active = current
    current?.setAttribute('aria-current','location')
    if (nav.scrollWidth > nav.clientWidth) {
      const left = current ? current.offsetLeft - (nav.clientWidth-current.offsetWidth)/2 : 0
      nav.scrollTo({left,behavior:reduced.matches ? 'instant' : 'smooth'})
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update)
  }
  const sizes = new ResizeObserver(() => {
    if (root.hidden) return
    // The profile can reach its height-based width cap before the grid does.
    // Match both endpoints of the 8cqi cut on the card, even at that cap.
    const card = profile.getBoundingClientRect()
    profile.style.setProperty('--profile-height', card.height+'px')
    spread.style.setProperty('--profile-end', (card.right - spread.getBoundingClientRect().left)+'px')
    spread.style.setProperty('--profile-cut', card.width * .08+'px')
    bar.style.setProperty('--quote-width',quote.offsetWidth+'px')
    spread.style.setProperty('--dock-height', dockHeight()+'px')
    spread.style.setProperty('--head-height', menuHeight()+'px')
    schedule()
  })
  for (const el of [header,bar,spread,profile,quote]) sizes.observe(el)
  addEventListener('scroll',schedule,{passive:true})
  schedule()
  return {schedule,menuHeight,dockHeight}
}
