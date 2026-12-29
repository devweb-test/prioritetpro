import {createLayoutProfile} from "./layout-profile.js"
import {createComparison} from "./compare.js"
import {mountTools} from "./tools.js"

// The pinned card uses the same face as the picker, without the rail or
// selection button. The profile keeps ownership of the live offer and links.
function mountProfileCard(root) {
  const aside = root.querySelector('.machine-profile__aside')
  const template = document.getElementById('deck-model')
  const card = template.content.querySelector('.machine-deck__face').cloneNode(true)
  const offer = root.querySelector('.machine-offer').cloneNode(true)
  const brand = document.createElement('a')
  brand.className = 'machine-profile__brand'
  const type = card.querySelector('.card__type')
  const amount = offer.querySelector('.machine-offer__amount')

  card.classList.add('card--profile')
  card.querySelector('.machine-deck__inventory').replaceWith(offer.querySelector('[data-availability]'))
  card.querySelector('.machine-deck__designation').dataset.name = ''
  card.querySelector('img').dataset.portrait = ''
  card.querySelector('.machine-deck__chassis').append('[ ',brand,' ]')
  card.querySelector('.card__params').replaceWith(offer)
  card.querySelector('.machine-deck__pick-footer').remove()
  aside.append(card)

  return model => {
    card.classList.toggle('card--stock', model.stock)
    type.textContent = model.type
    amount.hidden = !model.offer.price
  }
}

export function createProfile(root, story) {
  const find = selector => root.querySelector(selector)
  const renderCard = mountProfileCard(root)
  const layout = createLayoutProfile(root)
  const compare = createComparison(root, layout.jump)
  const back = root.querySelector('.machine-hero__title .machine-hero__back')
  const exit = root.querySelector('.model-dock__back')
  const current = root.querySelector('.model-dock__current')
  const overview = root.querySelector('#overview')
  const gallery = root.querySelector('#gallery')
  const features = root.querySelector('#features')
  const labels = root.querySelectorAll('.machine-model')
  const tools = mountTools(root, layout.compact)

  function render(m,index,total,filtered,selectionTitle) {
    const {offer,base} = m
    const [label] = base.split(' ')
    for (const brand of root.querySelectorAll('.machine-brand, .machine-profile__brand')) {
      brand.href = m.brandURL
      brand.title = 'Показать машины на шасси '+label
      brand.setAttribute('aria-label',base+' — '+brand.title)
      brand.textContent = base
    }
    document.getElementById('machine-cats').dataset.current = m.category
    back.querySelector('span').textContent = history.state?.fromSelection ? 'К подбору' : filtered ? 'К результатам поиска' : 'К каталогу'
    back.setAttribute('aria-label',back.textContent.trim())
    find('h1').setAttribute('aria-label',m.name + ' [ ' + m.base + ' ]')
    const picker = find('.machine-picker')
    const count = (index + 1) + ' из ' + total
    picker.hidden = total < 2
    picker.classList.toggle('machine-picker--selection',!!selectionTitle)
    picker.title = selectionTitle || 'Выбрать другую модель'
    picker.setAttribute('aria-label',picker.title + ', ' + count)
    picker.querySelector('.name').textContent = picker.title
    picker.querySelector('.machine-picker__count').textContent = selectionTitle ? total : ''
    for (const badge of root.querySelectorAll('[data-availability]')) {
      badge.hidden = !offer.status
      badge.textContent = offer.status || ''
      badge.classList.toggle('is-order',!offer.available)
    }
    for (const price of root.querySelectorAll('[data-price]')) {
      price.parentElement.hidden = !offer.price && !offer.status
      price.hidden = !offer.price
      price.textContent = offer.price ? offer.price+' ₽' : ''

    }
    find('[data-name]').textContent = m.name
    find('[data-section="packages"]').hidden = !offer.options
    gallery.hidden = !offer.photos || offer.photos.length === offer.features?.length
    renderCard(m)
    story(m)
    find('[data-portrait]').src = m.hero
    for (const group of root.querySelectorAll('[data-photos] [data-production-gallery]')) {
      group.hidden = group.dataset.productionGallery !== m.key
    }
    find('#equipment').hidden = !offer.equipment?.length
    find('#equipment h2').textContent = offer.options ? 'Оснащение по комплектации' : 'Оснащение'
    find('.machine-equipment').replaceChildren(...(offer.equipment || []).map(text => {
      const item = document.createElement('li')
      item.textContent = text
      return item
    }))
    compare(m)
    overview.classList.toggle('photo-band--cut-bottom', gallery.hidden && features.hidden)
    features.classList.toggle('photo-band--cut-bottom', !features.hidden)
    gallery.classList.toggle('photo-band--cut-bottom', !gallery.hidden && features.hidden)
    exit.href = back.href
    exit.title = back.getAttribute('aria-label')
    exit.setAttribute('aria-label', exit.title)
    const chassisLabel = '[ ' + base + ' ]'
    for (const label of labels) {
      const [name, chassis] = label.children
      name.textContent = m.name
      chassis.textContent = chassisLabel
    }
    current.title = m.name + ' ' + chassisLabel
    tools(m)
    layout.schedule()
  }

  return {...layout, render}
}
