// The live catalogue is the source of the order, labels and availability of every card.
// Restore both sets of controls before the existing range and filter scripts initialise.
const results = (() => {
  const page = document.querySelector('.catalog-page')
  const heading = document.querySelector('.header__body')
  const list = [...page.querySelectorAll('.catalog-grid__link')]
  const vehicle = catalogVehicle
  for (const link of list) {
    const record = vehicle(link)
    const {offer, stock:available} = record
    if (!offer.status) continue
    const card = link.querySelector('.card')
    card.classList.toggle('card--stock',available)
    let badge = card.querySelector('.card__badge')
    if (!badge) {
      badge = document.createElement('span')
      badge.className = 'card__badge'
      card.prepend(badge)
    }
    badge.classList.toggle('is-order', !available)
    badge.textContent = offer.status
    if (offer.photos?.length) {
      // Indices refer to the current gallery order, not file numbers.
      const picks = {"app-sollers-st9":[2,6,5],"acl":[6,7,1],"ats-4-0-40-4320-brodo":[0,1]}[record.key] || []
      offer.features = picks.map(i => offer.photos[i])
      const remaining = offer.photos.filter((_,i) => !picks.includes(i))
      if (remaining.length) addGallery(record,remaining)
    }
  }
  const params = new URLSearchParams(location.search)
  const normalize = value => value.toLocaleLowerCase('ru').replace(/[\s\[\]·.,/–—‑-]+/g, ' ').trim()
  const matches = (link, term) => normalize(link.querySelector('img').alt + ' ' +
    link.querySelector('.card__type').textContent + ' ' +
    link.querySelector('.card__name').textContent).includes(normalize(term))
  const query = params.get('q')?.trim() || ''
  const selected = (field, value) => (params.get(field) || '').split(',').includes(value)
  const buttons = page.querySelectorAll('button[data-category],button[data-chassis],[data-filter-stock]')
  for (const button of buttons) {
    const data = button.dataset
    const on = data.category ? selected('category', data.category) :
      data.chassis ? selected('chassis', data.chassis) : selected('stock', '1')
    button.setAttribute('aria-pressed', String(on))
    button.classList.toggle('is-pressed', on)
  }
  for (const range of page.querySelectorAll('.range-filter[data-filter]')) {
    const limits = params.get(range.dataset.filter)?.split(',').map(Number)
    if (limits?.length !== 2 || !limits.every(Number.isFinite) || limits[0] > limits[1]) continue
    range.querySelector('.min-input').value = limits[0]
    range.querySelector('.max-input').value = limits[1]
  }

  const queryBar = page.querySelector('.selection-query')
  queryBar.hidden = !query
  queryBar.firstElementChild.textContent = 'Поиск по технике · «' + query + '»'
  queryBar.lastElementChild.onclick = () => {
    const url = new URL(location.href)
    url.searchParams.delete('q')
    url.hash = 'catalog-results'
    location.assign(url)
  }

  const matchBar = page.querySelector('.home-match')
  const plural = new Intl.PluralRules('ru')
  let state, links = [], search = '', filtered = false
  page.addEventListener('catalog:change', ({detail}) => {
    state = detail
    const next = new URLSearchParams()
    if (query) next.set('q', query)
    if (detail.categories.length) next.set('category', detail.categories.join(','))
    if (detail.chassis.length) next.set('chassis', detail.chassis.join(','))
    if (detail.stock) next.set('stock', '1')
    for (const [key, values] of Object.entries(detail.ranges)) next.set(key, values.join(','))
    filtered = next.size > 0
    search = next.size ? '?' + next : ''
    if (query) {
      for (const link of list) {
        if (!link.parentElement.hidden && !matches(link, query)) link.parentElement.hidden = true
      }
      for (const group of page.querySelectorAll('.catalog-group')) {
        group.hidden = !group.querySelector('.catalog-grid__item:not([hidden])')
      }
    }
    links = list.filter(link => !link.parentElement.hidden)
    const n = links.length
    const noun = {one:'машина', few:'машины'}[plural.select(n)] || 'машин'
    if (matchBar) {
      matchBar.hidden = !detail.categories.length
      matchBar.querySelector('.home-match__num').textContent = n
      matchBar.querySelector('.home-match__noun').textContent = noun
    }
    if (query) {
      page.querySelectorAll('.catalog-filters__found-num').forEach(el => {
        el.textContent = n + ' ' + noun
      })
    }
    page.querySelector('.selection-empty').hidden = !!links.length
    for (const link of links) link.href = (window.OFFLINE_ROUTE_PATH||window.OFFLINE_ORIGINAL_PATH) + search + '#' + link.dataset.key
    if (!page.hidden && location.search !== search) {
      page.querySelector('.just-viewed')?.classList.remove('just-viewed')
      history.replaceState(null,'',(window.OFFLINE_ROUTE_PATH||window.OFFLINE_ORIGINAL_PATH) + search)
    }
  })

  function summary() {
    const labels = []
    if (query) labels.push('«' + query + '»')
    for (const tile of page.querySelectorAll('.catalog-categories [aria-pressed="true"]')) {
      if (tile.dataset.category !== 'stock') labels.push(tile.querySelector('.home-category__label').textContent.replace(/\s+/g,' '))
    }
    const marks = [...page.querySelectorAll('.catalog-filters__panel button[data-chassis][aria-pressed="true"]')]
    if (marks.length) labels.push([...new Set(marks.map(btn => btn.getAttribute('aria-label')))].join(', '))
    if (state.stock || state.categories.includes('stock')) labels.push('В наличии')
    const units = {pump:'л/с', water:'м³', foam:'л', crew:'чел.'}
    for (const [key, values] of Object.entries(state.ranges)) labels.push(values.join('–').replaceAll('.', ',') + ' ' + units[key])
    return labels.join('  /  ') || 'Все модели каталога'
  }

  // Local results retain the active selection when opening a model.
  function suggest(term) {
    return list.filter(link => matches(link, term)).map(link => ({
      url: '?q=' + encodeURIComponent(term) + '#' + link.dataset.key,
      desc: link.querySelector('.card__name').textContent
    }))
  }
  return {vehicle, page, heading, summary, suggest, query, get links() {return links}, get search() {return search}, get filtered() {return filtered}}
})()

// Construct preview figures before the shared gallery controller initialises.
// On the site, the existing production-gallery partial supplies this markup.
function addGallery(model,photos) {
  const box = document.createElement('div')
  box.className = 'production-gallery production-gallery--machine'
  box.dataset.productionGallery = model.key
  box.hidden = true
  box.setAttribute('role','group')
  box.setAttribute('aria-label','Фотографии ' + model.name + ' ' + model.base)
  box.setAttribute('aria-roledescription','карусель')
  box.innerHTML = '<div class="production-gallery__stage"></div>'
  if (photos.length > 1) {
    const total = String(photos.length).padStart(2,'0')
    box.insertAdjacentHTML('beforeend', `
      <div class="production-gallery__position" aria-live="polite" aria-atomic="true">
        <span data-gallery-current>01</span> / ${total}
      </div>
      <button class="production-gallery__side production-gallery__side--prev" type="button" data-gallery-prev aria-label="Предыдущее фото"></button>
      <button class="production-gallery__side production-gallery__side--next" type="button" data-gallery-next aria-label="Следующее фото"></button>`)
  }
  const stage = box.querySelector('.production-gallery__stage')
  photos.forEach((url,i) => {
    const figure = document.createElement('figure')
    const img = new Image()
    const label = document.createElement('figcaption')
    img.loading = 'lazy'
    img.draggable = false
    img.decoding = 'async'
    img.alt = url.caption || model.name + ' · ' + model.base
    img.src = url.src || url
    label.className = 'caption'
    label.textContent = url.caption || model.name + ' [ ' + model.base + ' ]'
    figure.hidden = i !== 0
    figure.className = 'production-gallery__slide'
    figure.append(img,label)
    stage.append(figure)
  })
  document.querySelector('[data-photos]').append(box)
}
