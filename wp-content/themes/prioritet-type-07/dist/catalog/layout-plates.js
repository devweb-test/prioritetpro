// Everything on the plates is derived from the comparison matrix, so the plates,
// the table and the enquiry can never disagree about what a package contains.
const tie = text => String(text).replace(/(^|\s)(с|и|в|к|на|за|по|№) /gi, '$1$2\u00a0').replace(/(\d) (?=\S)/g, '$1\u00a0')

function span(className, text) {
  const node = document.createElement('span')
  node.className = className
  if (text) node.textContent = tie(text)
  return node
}

const same = cells => cells.every(value => value === cells[0])
const isFlag = value => typeof value === 'boolean'

// Use tier names only for three cumulative sets. Preserve the wording from
// the specification in the enquiry so sales can identify the exact option.
const tierNames = ['Базовая', 'Расширенная', 'Максимальная']
const tierLeads = ['В комплекте', 'Всё из базовой', 'Всё из расширенной']

export function analyse({items, sections}) {
  const rows = sections.flatMap(([, entries]) => entries)
  // Shared figures (chassis, engine…) are shown once, above the plates.
  const common = rows.filter(([, ...cells]) => same(cells) && !isFlag(cells[0]))
  const own = rows.filter(row => !common.includes(row))
  // A ladder: every next package keeps the previous one and adds something to it.
  const ladder = items.length === tierNames.length &&
    own.every(([, ...cells]) => cells.every(isFlag) && cells.every((value, i) => !i || value >= cells[i - 1])) &&
    items.every((_, i) => !i || own.some(([, ...cells]) => cells[i] !== cells[i - 1]))
  const plates = items.map(([title, count, price], i) => {
    const stem = title.toLowerCase()
    const lines = own.filter(([, ...cells]) => cells[i] && (!ladder || !i || cells[i] !== cells[i - 1]))
    // The feature that names the package goes first.
    lines.sort((a, b) => stem.includes(b[0].toLowerCase().slice(0, 8)) - stem.includes(a[0].toLowerCase().slice(0, 8)))
    const name = ladder ? tierNames[i] : title
    const sameAsPrevious = i > 0 && own.every(([, ...cells]) => cells[i] === cells[i - 1])
    return {
      name, price,
      enquiry: ladder ? name + ' (' + title.replace(/^С /, 'с ') + ')' : title,
      lead: ladder ? tierLeads[i] : 'В комплекте',
      note: sameAsPrevious ? 'Различия с предыдущим исполнением уточните в КП' : '',
      lines: lines.map(([label, ...cells]) => [label.replace(', позиций', ''),
        isFlag(cells[i]) ? '' : label.endsWith(', позиций') ? count : cells[i]])
    }
  })
  return {common, ladder, plates}
}

function makePlate({name, price, lead, lines, note}, index, ladder, plate) {
  const item = document.createElement('li')
  item.className = 'package-list__item'
  plate.className = 'package-plate'
  plate.setAttribute('aria-label', 'Запросить КП — ' + name + ', ' + price)

  const face = span('package-plate__face')
  const amount = span('package-plate__price')
  const [number, ...units] = price.split(/\s+/)
  amount.append(span('package-plate__number', number), span('package-plate__unit', units.join('\u00a0')))
  const details = span('package-plate__details')
  details.id = 'package-details-' + index
  plate.setAttribute('aria-describedby', details.id)
  details.append(span('package-plate__lead name', lead))
  for (const [label, value] of lines) {
    const line = span('package-plate__line text' + (index && ladder ? ' is-added' : ''))
    line.append(span('', label))
    if (value) line.append(' ', span('package-plate__value caption', value))
    details.append(line)
  }
  if (note) details.append(span('package-plate__note small', note))
  const action = span('package-plate__action button', 'Запросить КП')
  face.append(span('package-plate__title eyebrow', name), amount, span('package-plate__rule'), details, action)

  plate.replaceChildren(span('package-plate__shadow'), span('package-plate__sheet'),
    span('package-plate__sheet package-plate__sheet--upper'), face)
  // The light stays at the top. Its travel is limited to ±14% of the card.
  plate.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || !trackLight.matches) return
    const x = Math.max(0, Math.min(1, event.offsetX / plate.clientWidth))
    face.style.setProperty('--shift', ((x - .5) * 28).toFixed(1) + '%')
  })
  plate.addEventListener('pointerleave', () => face.style.removeProperty('--shift'))
  item.append(plate)
  return item
}

const trackLight = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')

export function preparePlates(compact, full) {
  // End the sticky profile at the edge of the full-width package section.
  full.before(compact)
  compact.classList.add('machine-packages')
  const title = compact.querySelector('h2')
  title.id = 'package-heading'
  compact.setAttribute('aria-labelledby', title.id)
  const note = compact.querySelector('[data-offer-note]')
  const common = document.createElement('div')
  common.className = 'machine-packages__common'
  const list = document.createElement('ul')
  list.className = 'package-list'
  list.setAttribute('aria-label', 'Варианты оснащения')
  note.after(common, list)
  const tail = document.createElement('div')
  tail.className = 'machine-packages__foot'
  list.after(tail)
  tail.append(compact.querySelector('[data-expand]'))

  // Hold the pressed state under the opening dialog, release it when the dialog closes.
  const dialog = document.getElementById('request')
  list.addEventListener('click', event => {
    const plate = event.target.closest('.package-plate')
    if (!plate) return
    plate.classList.add('is-pressed')
    dialog.addEventListener('close', () => plate.classList.remove('is-pressed'), {once: true})
  })

  return (model, facts, quote) => {
    const {options} = model.offer
    list.replaceChildren()
    common.replaceChildren()
    if (!options) return
    const {items, reference, discrepancy} = options
    note.hidden = !reference && !discrepancy
    common.hidden = !facts.common.length
    const figures = document.createElement('dl')
    common.append(span('name', 'Во всех исполнениях'), figures)
    figures.append(...facts.common.map(([label, value]) => {
      const pair = document.createElement('div')
      const term = document.createElement('dt')
      const data = document.createElement('dd')
      term.className = 'text'
      data.className = 'name'
      const counted = label.endsWith(', позиций')
      term.textContent = label.replace(', позиций', '')
      data.textContent = tie(counted ? items[0][1] : value)
      pair.append(term, data)
      return pair
    }))
    list.append(...facts.plates.map((row, index) => makePlate(row, index, facts.ladder, quote(row.enquiry))))
  }
}
