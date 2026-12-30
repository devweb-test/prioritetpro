import {initRequestForm} from "../request-form.js"

export function initRequests(dialog, getModel) {
  const form = dialog.querySelector('form')
  const fields = form.elements
  const title = dialog.querySelector('h2')
  const equipment = dialog.querySelector('[data-configuration]')
  const designation = dialog.querySelector('.machine-model')
  const remaining = dialog.querySelector('[data-more-models]')
  const resetSubmission = initRequestForm(form)
  const drafts = new Map()
  let key, paused

  // Контакты общие, а комментарий и вложение принадлежат конкретному запросу.
  function selectDraft(next, message = '') {
    if (key === next) return
    if (key) drafts.set(key, {message: fields.message.value, file: fields.file.files[0],
      deadline: fields.deadline.value})
    key = next
    const draft = drafts.get(key)
    fields.message.value = draft?.message ?? message
    fields.deadline.value = draft?.deadline || ''
    setFile(draft?.file)
    fields.personal.checked = fields.policy.checked = false
  }

  function setFile(file) {
    fields.file.value = ''
    if (file) {
      const transfer = new DataTransfer()
      transfer.items.add(file)
      fields.file.files = transfer.files
    }
    fields.file.dispatchEvent(new Event('change'))
  }

  // The home page and a reloaded catalog cannot rely on the same form DOM.
  // Consume the previous entry's draft on return. Keep it out of the URL.
  const inputs = [...fields].filter(field => field.name && !['hidden','file'].includes(field.type))
  function snapshot() {
    const values = {}
    for (const field of inputs) {
      if (field.disabled) continue
      values[field.name] = field.type === 'checkbox' ? field.checked : field.value
    }
    return {values,file:fields.file.files[0]}
  }

  function restore({values,file}) {
    for (const field of inputs) {
      if (field.disabled) continue
      if (field.type === 'checkbox') field.checked = values[field.name] === true
      else field.value = values[field.name] ?? ''
    }
    if (file) setFile(file)
  }

  document.querySelector('.machine-page')?.addEventListener('click', event => {
    const opener = event.target.closest('[data-doc]')
    if (opener && !dialog.open) open({...opener.dataset, models:[getModel()]})
  })

  function open({doc, variant, personal, year, models = [], more = '', selection = '', tender = false}) {
    if (dialog.open) return
    const custom = personal !== undefined
    const configuration = custom ? 'Индивидуальная комплектация' : variant || ''
    const quote = doc === 'КП'
    const general = doc === 'Подбор'
    const period = year ? 'Планируем поставку в ' + year + ' году.' : ''
    selectDraft(selection ? 'Подбор|' + selection : [models.map(m => m.key), doc, configuration, year].join('|'), period)
    title.textContent = general ? 'Заявка на подбор техники' : quote ? (selection ? 'Запрос КП' : 'Запрос коммерческого предложения') :
      doc === 'ТЗ для тендера' ? 'Запрос технического задания для тендера' : 'Запрос технического задания'
    if (year) title.textContent = 'Заявка на ' + year + ' год'
    designation.hidden = !models.length
    designation.parentElement.hidden = !models.length && !general && !configuration
    designation.replaceChildren()
    const [model] = models
    if (model) {
      const name = document.createElement('span')
      const base = document.createElement('span')
      name.textContent = model.name
      base.className = 'machine-model__chassis'
      base.textContent = '[ ' + model.base + ' ]'
      designation.append(name,' ',base)
    }
    remaining.hidden = !more
    remaining.textContent = more
    remaining.title = models.slice(1).map(m => m.name+' [ '+m.base+' ]').join('\n')
    equipment.hidden = !configuration && !general
    equipment.textContent = selection || (variant ? 'Комплектация «' + variant.replaceAll('«','„').replaceAll('»','“') + '»' : configuration)
    fields.purpose.value = doc
    fields.model.value = models.map(m => m.name).join(' / ')
    fields.chassis.value = models.map(m => m.base).join(' / ')
    fields.configuration.value = configuration
    fields.selection.value = selection
    fields.company.disabled = Boolean(selection)
    fields.company.parentElement.hidden = fields.company.disabled
    fields.deadline.disabled = !selection || !tender
    fields.deadline.parentElement.hidden = fields.deadline.disabled
    fields.message.placeholder = custom ? 'Какая комплектация вам нужна?' :
      general ? 'Что ещё важно учесть при подборе?' :
      quote ? (selection ? 'Комплектация и желаемый срок поставки' : models.length ? 'Количество машин, город и желаемый срок поставки' : 'Какая техника нужна, количество, город и срок поставки') :
      'Требования к шасси, надстройке и оборудованию'
    for (const field of form.querySelectorAll('.is-invalid')) {
      field.classList.remove('is-invalid')
      field.removeAttribute('aria-invalid')
    }
    resetSubmission()
    if (selection) return
    if (window.lenis && !window.lenis.isStopped) {
      paused = window.lenis
      paused.stop()
    }
    dialog.showModal()
    dialog.scrollTop = 0
  }

  dialog.querySelector('.home-search__close').onclick = () => dialog.close()
  // Старые браузеры без closedby.
  if (!('closedBy' in dialog)) dialog.addEventListener('click', event => {
    if (event.target === dialog && event.clientY < dialog.getBoundingClientRect().top) dialog.close()
  })
  dialog.addEventListener('close', () => {
    if (dialog.open) return
    paused?.start()
    paused = null
  })
  // The same form lives in the results while the deck is open. Keep the
  // controls and event handlers intact when returning to the product drawer.
  const panel = document.querySelector('.feedback--selection')
  const body = panel.querySelector('.feedback__body')
  const sheet = selectionSheet(panel,body,form)
  const submit = form.querySelector('[type=submit] span')
  function detach() {
    if (panel.hidden) return
    sheet.close()
    dialog.append(...body.children)
    panel.hidden = true
    submit.textContent = 'Отправить'
  }
  panel.closest('dialog').addEventListener('close', detach)
  function inline(options) {
    if (!options) return detach()
    if (panel.hidden) {
      body.append(...dialog.children)
      panel.hidden = false
      panel.scrollTop = body.scrollTop = 0
      sheet.close()
      submit.textContent = 'Отправить заявку'
    }
    open(options)
    sheet.summary(options.count)
  }
  const api = {open,inline,snapshot,restore}
  window.PrioritetQuoteApi = api
  return api
}

// On one-column layouts the existing form slides over the deck.
// Moving it never recreates inputs or clears a file selection.
function selectionSheet(panel,body,form) {
  const deck = panel.closest('dialog')
  const stage = deck.querySelector('.machine-deck__stage')
  const handle = panel.querySelector('.feedback__handle')
  const preview = panel.querySelector('.feedback__preview')
  const label = preview.querySelector('p')
  const send = preview.querySelector('button')
  const submit = form.querySelector('[type=submit]')
  const compact = matchMedia('(width < 60rem), (height < 34rem)')
  let expanded = false, drag, models = 0

  function summary(n = models) {
    models = n
    send.hidden = submit.hidden
    label.textContent = submit.hidden ? form.querySelector('.form__confirmation .name').textContent :
      n ? 'Запрос КП · ' + n : 'Заявка на подбор техники'
  }

  function show(open) {
    expanded = compact.matches && open && !panel.hidden
    drag = null
    panel.classList.remove('is-dragging')
    panel.style.removeProperty('--sheet-offset')
    panel.classList.toggle('is-expanded',expanded)
    stage.inert = expanded
    body.inert = compact.matches && !expanded
    handle.setAttribute('aria-expanded',String(expanded))
    handle.setAttribute('aria-label',expanded ? 'Свернуть заявку' : 'Развернуть заявку')
    if (!expanded) summary()
  }
  compact.addEventListener('change',() => show(false))
  deck.addEventListener('cancel',e => {
    if (!expanded) return
    e.preventDefault()
    e.stopImmediatePropagation()
    show(false)
    handle.focus({preventScroll:true})
  },true)

  // Both entry points run the same submit listeners, including site validation.
  send.onclick = () => {
    if (submit.hidden) return
    form.requestSubmit(submit)
    if (submit.hidden) {
      summary()
      handle.focus({preventScroll:true})
      return
    }
    show(true)
    const first = form.querySelector('.is-invalid, :invalid')
    first?.focus({preventScroll:true})
    first?.scrollIntoView({block:'center',behavior:'instant'})
  }
  handle.onclick = () => show(!expanded)
  panel.addEventListener('pointerdown',e => {
    if (!compact.matches || !e.isPrimary || e.button !== 0 ||
        !(e.target === handle || (preview.contains(e.target) && !send.contains(e.target)))) return
    drag = {id:e.pointerId, y:e.clientY, travel:panel.offsetHeight - handle.offsetHeight - preview.offsetHeight}
    panel.setPointerCapture(e.pointerId)
  })
  panel.addEventListener('pointermove',e => {
    if (drag?.id !== e.pointerId) return
    const dy = e.clientY - drag.y
    if (!drag.moved && Math.abs(dy) < 5) return
    drag.moved = true
    panel.classList.add('is-dragging')
    const offset = (expanded ? 0 : drag.travel) + dy
    panel.style.setProperty('--sheet-offset', Math.max(0,Math.min(drag.travel,offset))+'px')
  })
  panel.addEventListener('pointerup',e => {
    if (drag?.id !== e.pointerId) return
    const dy = e.clientY - drag.y
    show(!drag.moved ? !expanded : Math.abs(dy) >= 30 ? dy < 0 : expanded)
    handle.focus({preventScroll:true})
  })
  panel.addEventListener('lostpointercapture',e => {
    if (drag?.id === e.pointerId) show(expanded)
  })
  return {close:() => show(false), summary}
}
