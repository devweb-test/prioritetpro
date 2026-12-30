import {analyse, preparePlates} from "./plates.js"

function element(tag, value = '', className = '') {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = value
  return node
}

function quote(name) {
  const button = element('button','','package-plate__action button')
  const label = element('span')
  label.append(element('span', 'Запросить ', 'cta-verb'), 'КП')
  button.append(label)
  button.type = 'button'
  button.dataset.doc = 'КП'
  button.setAttribute('aria-haspopup','dialog')
  button.setAttribute('aria-controls','request')
  button.dataset.variant = name
  button.setAttribute('aria-label','Запросить КП — ' + name)
  return button
}

function differenceFilter(root, matrix) {
  const differences = root.querySelector('[data-differences]')
  differences.onchange = () => {
    for (const group of matrix.querySelectorAll('tbody')) {
      const rows = [...group.querySelectorAll('[data-identical]')]
      for (const row of rows) row.hidden = differences.checked && row.dataset.identical === 'true'
      group.hidden = rows.every(row => row.hidden)
    }
  }
  return differences
}

export function createComparison(root, jump) {
  const compact = root.querySelector('#packages')
  const full = root.querySelector('#comparison')
  const matrix = full.querySelector('.machine-compare__matrix')
  const differences = differenceFilter(full,matrix)
  const expand = compact.querySelector('[data-expand]')
  const collapse = full.querySelector('[data-collapse]')
  const renderPlates = preparePlates(compact,full)
  function setOpen(open) {
    full.hidden = !open
    expand.setAttribute('aria-expanded',String(open))
    expand.firstElementChild.textContent = open ? 'К сравнению комплектаций' : 'Сравнить комплектации'
  }
  expand.onclick = () => { setOpen(true); jump(full) }
  collapse.onclick = () => { setOpen(false); jump(compact) }

  return function render(model) {
    const {options,brochure} = model.offer
    compact.hidden = !options
    setOpen(false)
    matrix.replaceChildren()
    differences.checked = false
    const facts = options && analyse(options)
    renderPlates(model, facts && {...facts, common: []}, quote)
    if (!options) return
    const {items,note,sections,reference} = options
    full.querySelector('[data-comparison-note]').hidden = !note
    full.querySelector('[data-comparison-note]').textContent = note
    compact.querySelector('[data-offer-note]').textContent = note
    const sheet = full.querySelector('[data-sheet]')
    sheet.hidden = !brochure
    if (brochure) sheet.href = brochure
    const table = element('table')
    const head = table.createTHead().insertRow()
    const identity = element('th',model.name + ' [ ' + model.base + ' ]','name')
    identity.scope = 'col'
    const thumb = new Image()
    thumb.src = model.hero
    thumb.alt = ''
    identity.append(thumb)
    head.append(identity)
    for (const {name, price, enquiry} of facts.plates) {
      const cell = element('th')
      const tier = element('span',name.replace('Расширенная','Расши\u00adренная').replace('Максимальная','Макси\u00adмальная'),'eyebrow')
      cell.scope = 'col'
      cell.append(tier,element('strong',price,'machine-compare__price'),quote(enquiry))
      head.append(cell)
    }
    for (const [title,entries] of sections) {
      const body = table.createTBody()
      const heading = element('th')
      heading.scope = 'rowgroup'
      heading.colSpan = items.length+1
      const toggle = element('button','','accordion__summary')
      const mark = element('span','','accordion__plus')
      mark.setAttribute('aria-hidden','true')
      toggle.append(element('span',title,'accordion__title'),mark)
      toggle.type = 'button'
      toggle.setAttribute('aria-expanded','true')
      toggle.onclick = () => {
        const folded = body.classList.toggle('is-folded')
        toggle.setAttribute('aria-expanded',String(!folded))
      }
      heading.append(toggle)
      body.insertRow().append(heading)
      for (const [label,...values] of entries) {
        const row = body.insertRow()
        row.dataset.identical = String(values.every(v => v === values[0]))
        const term = element('th',label,'caption')
        term.scope = 'row'
        row.append(term)
        for (const value of values) {
          const td = row.insertCell()
          if (typeof value === 'boolean') {
            td.textContent = value ? '✓' : '—'
            td.setAttribute('aria-label',value ? 'Включено' : 'Не указано')
            td.classList.toggle('is-included',value)
          } else td.textContent = value
        }
      }
    }
    matrix.append(table)
  }
}

// Общий диалог главной и каталога. Под ним остаются колода и заполненная форма.
export function initModelComparison(models,apply,removeCard) {
  const dialog = document.getElementById('compare-models')
  const byKey = new Map(models.map(model => [model.key,model]))
  const matrix = dialog.querySelector('.machine-compare__matrix')
  const differences = differenceFilter(dialog,matrix)
  const controls = element('div','','machine-deck__controls machine-deck__controls--compare')
  function arrow(direction,label,step) {
    const button = element('button','','machine-deck__'+direction)
    button.type = 'button'
    button.setAttribute('aria-label',label)
    button.onclick = () => {
      const column = matrix.querySelector('thead th:nth-child(2)')
      matrix.scrollBy({left:step * column.getBoundingClientRect().width})
    }
    controls.append(button)
    return button
  }
  const prev = arrow('prev','Предыдущая модель',-1)
  const next = arrow('next','Следующая модель',1)
  function syncControls() {
    const end = matrix.scrollWidth - matrix.clientWidth
    controls.hidden = end <= 1
    prev.disabled = matrix.scrollLeft <= 1
    next.disabled = matrix.scrollLeft >= end - 1
  }
  matrix.addEventListener('scroll',syncControls,{passive:true})
  new ResizeObserver(syncControls).observe(matrix)

  const submit = dialog.querySelector('[data-apply-comparison]')
  function restore(keepPosition = false) {
    const [route,ids = ''] = window.offlineCatalogHash().slice(1).split('/')
    const list = route === 'compare'
      ? [...new Set(ids.split(','))].map(id => byKey.get(id)).filter(Boolean)
      : []
    if (!list.length) {
      if (dialog.open) dialog.close()
      return
    }
    const fromQuiz = history.state?.comparison === 'quiz'
    submit.onclick = () => {
      const transfer = () => apply(list,fromQuiz)
      if (history.state?.comparison || history.state?.fromSelection) {
        addEventListener('popstate',transfer,{once:true})
        history.back()
      } else {
        close()
        transfer()
      }
    }
    function remove(model) {
      if (!fromQuiz) removeCard(model)
      const index = list.indexOf(model)
      const remaining = list.filter(item => item !== model)
      if (!remaining.length) return close()
      history.replaceState(history.state,'','#compare/'+remaining.map(item => item.key).join(','))
      restore(true)
      matrix.querySelectorAll('.machine-compare__remove')[Math.min(index,remaining.length-1)].focus({preventScroll:true})
    }
    renderModelComparison(matrix,list,controls,remove)
    if (!keepPosition) differences.checked = false
    differences.closest('label').hidden = !matrix.querySelector('[data-identical="true"]') ||
      !matrix.querySelector('[data-identical="false"]')
    if (differences.closest('label').hidden) differences.checked = false
    differences.onchange()
    if (!dialog.open) dialog.showModal()
    if (!keepPosition) matrix.scrollLeft = matrix.scrollTop = 0
    syncControls()
  }
  function close() {
    if (history.state?.comparison || history.state?.fromSelection) return history.back()
    // По прямой ссылке остаёмся на странице сайта.
    history.replaceState(history.state,'',(window.OFFLINE_ROUTE_PATH||window.OFFLINE_ORIGINAL_PATH) + location.search)
    dialog.close()
  }
  dialog.querySelector('.machine-deck__close').onclick = close
  dialog.oncancel = event => {
    event.preventDefault()
    close()
  }
  addEventListener('popstate',() => restore())
  restore()
  return (list,source = 'cards') => {
    const keys = list.map(model => model.key).join(',')
    history.pushState({...history.state,comparison:source},'','#compare/'+keys)
    restore()
  }
}

// Сопоставляем значения, сохраняя исходные подписи конкретной модели.
// Внутри одной категории могут быть разные типы техники.
function comparisonValue(label, value) {
  if (!value) return ''
  const text = value.trim().replace(/\s+/g,' ')
  if (label === 'Тип техники' && text === 'Автоцистерна пожарная') return 'Пожарная автоцистерна'
  return text.replace(/^(\d+)[.,]0+(?= |$)/,'$1')
}

// Use the card readings for consistent units across different vehicle families.
function renderModelComparison(matrix,models,controls,remove) {
  const table = matrix.querySelector('table')
  table.replaceChildren()
  const header = table.createTHead().insertRow()
  const parameters = element('th','Параметры','name')
  parameters.scope = 'col'
  parameters.prepend(controls)
  header.append(parameters)
  for (const model of models) {
    const cell = element('th')
    cell.scope = 'col'
    const link = element('a','','machine-compare__model')
    link.href = '/catalog/#' + model.key
    link.target = '_blank'
    link.rel = 'noopener'
    link.setAttribute('aria-label',model.name + ' [ ' + model.base + ' ] — открыть в новой вкладке')
    const image = new Image()
    image.alt = ''
    image.src = model.thumbnail
    const title = element('span',model.name,'card__name card__name--compact')
    title.append(element('span','[\u00a0'+model.base+'\u00a0]'))
    link.append(image,title)
    const discard = element('button','','machine-deck__close machine-compare__remove')
    discard.type = 'button'
    discard.title = 'Убрать из сравнения'
    discard.setAttribute('aria-label',discard.title+' — '+model.name+' [ '+model.base+' ]')
    discard.onclick = () => remove(model)
    cell.append(discard,link)
    header.append(cell)
  }
  const specs = models.map(m => {
    const values = new Map([['Тип техники',m.type],['Поставка',m.offer.status]])
    if (m.offer.price) values.set('Стоимость',m.offer.price+' ₽')
    for (const [value,unit,label] of m.metrics) {
      const field = ['Высота лестницы','Рабочая высота','Стрела'].includes(label) ? 'Высота подъёма' : label
      values.set(field,value+(unit && unit !== '°' ? ' ' : '')+unit)
    }
    return values
  })
  const body = table.createTBody()
  for (const label of new Set(specs.flatMap(data => [...data.keys()]))) {
    const values = specs.map(data => data.get(label))
    const identical = new Set(values.map(value => comparisonValue(label,value))).size === 1
    const row = body.insertRow()
    row.dataset.identical = String(identical)
    const name = element('th',label,'param')
    name.scope = 'row'
    if (!identical) name.setAttribute('aria-label',label + ' — есть различия')
    row.append(name)
    for (const value of values) row.insertCell().textContent = value || '—'
  }
}

// Общая пара действий для сетки и ленты. Выбор в подборщике остаётся независимым.
export function cardActions(request, openComparison) {
  const chosen = new Map()
  const bar = element('div', '', 'card-comparison')
  const show = element('button', '', 'button')
  const hide = element('button', '', 'machine-deck__close')
  show.type = hide.type = 'button'
  show.setAttribute('aria-haspopup', 'dialog')
  show.setAttribute('aria-controls', 'compare-models')
  show.onclick = () => openComparison([...chosen.keys()])
  hide.setAttribute('aria-label', 'Скрыть панель сравнения')
  hide.onclick = () => { bar.hidden = true }
  bar.hidden = true
  bar.append(show, hide)
  document.body.append(bar)

  function remove(model) {
    chosen.get(model)?.(false)
  }

  function attach(link, model) {
    const row = element('div', '', 'card__actions')
    const name = model.name + ' [ ' + model.base + ' ]'
    const compare = element('button', '', 'btn-slant btn-slant--outline btn-slant--compact')
    const quote = element('button', '', 'btn-slant btn-slant--red btn-slant--compact')
    compare.type = quote.type = 'button'
    const content = element('span')
    content.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
      <path d="M5 20V10m7 10V3m7 17V7"/><path d="m4 12 5 5L20 6"/>
    </svg>`
    const label = element('span', 'В сравнение')
    content.append(label)
    compare.append(content)
    compare.setAttribute('aria-pressed', 'false')
    compare.setAttribute('aria-label', 'В сравнение — ' + name)
    compare.onclick = () => toggle(!chosen.has(model))
    function toggle(active) {
      if (active) chosen.set(model,toggle)
      else chosen.delete(model)
      compare.setAttribute('aria-pressed', String(active))
      label.textContent = active ? 'Добавлено' : 'В сравнение'
      show.textContent = 'Сравнить · ' + chosen.size
      bar.hidden = chosen.size < 2
    }
    quote.append(element('span', 'Получить КП'))
    quote.setAttribute('aria-haspopup', 'dialog')
    quote.setAttribute('aria-controls', 'request')
    quote.setAttribute('aria-label', 'Получить КП — ' + name)
    quote.onclick = () => request.open({doc:'КП', models:[model]})
    row.append(compare, quote)
    link.after(row)
  }
  return {attach,remove}
}
