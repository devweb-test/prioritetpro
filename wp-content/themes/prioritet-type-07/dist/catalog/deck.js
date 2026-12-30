const plural = new Intl.PluralRules('ru')
export const countModels = n => n+' '+({one:'модель',few:'модели',many:'моделей'})[plural.select(n)]

export function initDeck(panorama,results) {
  const dialog = document.querySelector('#deck')
  const field = dialog.querySelector('.machine-deck__field')
  const title = dialog.querySelector('#deck-title')
  const context = dialog.querySelector('.machine-deck__context')
  const selectAll = dialog.querySelector('[data-select-all]')
  const controls = dialog.querySelector('.machine-deck__controls')
  const position = controls.querySelector('.machine-deck__position')
  const questions = dialog.querySelector('.machine-deck__questions')
  const actions = dialog.querySelector('.machine-deck__actions')
  const number = dialog.querySelector('.machine-deck__number')
  let onPick, renderOffer
  const prev = dialog.querySelector('.machine-deck__prev')
  const next = dialog.querySelector('.machine-deck__next')
  const template = document.querySelector('#deck-model')
  let trigger = panorama?.trigger
  const scene = document.querySelector('.machine-hero--showroom')
  const slots = new Map()
  let center, models, moving = false, drag = null, suppressClick = false
  let wheelSum = 0, lastWheel = 0, wheelDirection = 0, lockUntil = 0
  const within = n => Math.max(0,Math.min(models.length - 1,n))
  const clamp = (n,limit) => Math.max(-limit,Math.min(limit,n))
  let phase=0, goal=0, drive=0, speed=0, frame=0, lastTime=0, trackTimer, focusCenter=false
  const motion = panorama?.motionOff || matchMedia('(prefers-reduced-motion: reduce)')
  const reduce = () => motion.matches
  const pitch = () => field.querySelector('.machine-deck__slot').getBoundingClientRect().width * Number(getComputedStyle(field).getPropertyValue('--step'))
  const edgeLimit = .14, edgePullRate = 19, edgeReturnRate = 44
  const beyondEdge = () => center+phase !== within(center+phase)
  let recoiling = false

  // Measure the two lines independently at the role's normal size. Only
  // mounted cards participate, and sliding the rail doesn't resize them.
  function fitNames(cards) {
    const lines = cards.flatMap(slot => [...slot.querySelectorAll('.card__name > span')])
    if (!lines.length) return
    for (const line of lines) line.style.removeProperty('--line-fit')
    field.classList.add('is-measuring')
    const range = document.createRange()
    const fits = lines.map(line => {
      range.selectNodeContents(line)
      const width = range.getBoundingClientRect().width
      const available = line.getBoundingClientRect().width
      return available && width > available ? (available - .5) / width : 1
    })
    field.classList.remove('is-measuring')
    lines.forEach((line,i) => {
      if (fits[i] < 1) line.style.setProperty('--line-fit',fits[i])
    })
  }
  const cardSizes = new ResizeObserver(entries => fitNames(entries.map(entry => entry.target)))
  document.fonts.addEventListener('loadingdone', () => fitNames([...slots.values()]))

  function card(model) {
    const slot = template.content.firstElementChild.cloneNode(true)
    slot.style.setProperty('--landscape',model.link.style.getPropertyValue('--landscape'))
    const button = slot.querySelector('.machine-deck__pick')
    const here = !onPick && model === panorama?.model
    const get = selector => slot.querySelector(selector)
    button.setAttribute('aria-current',String(here))
    button.setAttribute('aria-label',model.name + ' · ' + model.base + (here?' · Открыта':''))
    get('.machine-deck__face').classList.toggle('card--stock',model.stock)
    get('.card__type').textContent = model.type
    get('.machine-deck__designation').textContent = model.name
    get('.machine-deck__chassis').textContent = '[ ' + model.base + ' ]'
    get('img').src = model.thumbnail
    const badge = get('.machine-deck__inventory')
    badge.hidden = !model.offer.status
    badge.textContent = model.offer.status || ''
    badge.classList.toggle('is-order',!model.stock)
    get('.machine-deck__pick-footer span').textContent = here ? 'Текущая модель' : ''
    // Keep the stage's three readings, using the home card's type and rhythm.
    const params = get('.card__params')
    params.id = 'params-' + model.key
    button.setAttribute('aria-describedby',params.id)
    for (const [value,unit,label] of model.metrics.slice(0,3)) {
      const row = document.createElement('div')
      const key = document.createElement('dt')
      const reading = document.createElement('dd')
      key.textContent = label + ' -'
      reading.textContent = value + (unit && unit !== '°' ? ' ' : '') + unit
      row.append(key,reading)
      params.append(row)
    }
    if (onPick && renderOffer) {
      renderOffer(get('.machine-deck__leaf'),model)
    }
    button.addEventListener('click', () => {
      if (suppressClick || moving) return
      choose(model,slot)
    })
    function preview(e) {
      if (e.pointerType === 'mouse' && !drag && !moving && (!frame || Math.abs(speed)<.22) && !trackTimer) {
        highlight(Number(slot.dataset.offset) ? slot : null)
      }
    }
    button.addEventListener('pointerenter',preview)
    button.addEventListener('pointermove',preview)
    slot.addEventListener('pointerleave', () => {
      if (!moving && slot.classList.contains('raised')) highlight(null)
    })
    return slot
  }

  function highlight(slot) {
    for (const node of slots.values()) node.classList.toggle('raised',node === slot)
  }

  // Indices always refer to the filtered catalogue. Keep a buffer on each
  // side of the centre, stopping exactly at the first and last matches.
  function arrange() {
    const followFocus = focusCenter || field.contains(document.activeElement)
    const total = models.length
    const first = Math.max(0,center - 3)
    const last = Math.min(total-1,center + 3)
    for (const [index,slot] of slots) {
      if (index >= first && index <= last) continue
      cardSizes.unobserve(slot)
      slot.remove()
      slots.delete(index)
    }
    for (let index=first; index<=last; index++) {
      const offset = index - center
      let slot = slots.get(index)
      if (!slot) {
        slot = card(models[index])
        slots.set(index,slot)
        field.insertBefore(slot,slots.get(index+1) || null)
        cardSizes.observe(slot)
      }
      slot.dataset.offset = offset
      slot.style.setProperty('--distance',Math.abs(offset))
      for (const control of slot.querySelectorAll('button,input')) control.tabIndex = offset ? -1 : 0
    }
    prev.disabled = center === 0
    next.disabled = center === total-1
    if (followFocus) slots.get(center).querySelector('button').focus({preventScroll:true})
    const countText = document.createElement('b')
    countText.textContent = String(center+1).padStart(2,'0')
    position.replaceChildren(countText,' / '+String(total).padStart(2,'0'))
    position.setAttribute('aria-label',(center+1)+' из '+total+' · '+models[center].name+' · '+models[center].base)
  }

  // Keep the original overlap and the clearance at the change of stacking order.
  function slide(slot, distance, extra=0) {
    const u = Math.abs(distance)
    const clearance = u<1 ? Math.sign(distance)*.066*(4*u*(1-u))**2 : 0
    const x = distance + clearance
    slot.style.transform = 'translate3d(calc('+x*100+'% * var(--step) + '+extra+'%),0,0)'
    return Math.abs(x)
  }
  function liftAt(x) {
    // Keep the middle straight and round only the takeoff and landing.
    const r = .14
    if (x >= 1) return 0
    if (x < r) return 1 - x*x/(2*r*(1-r))
    if (x > 1-r) return (1-x)**2/(2*r*(1-r))
    return (1-x-r/2)/(1-r)
  }
  const rise = (slot,level) => {
    slot.firstElementChild.style.translate = '0 calc('+(-level)+' * var(--lift))'
  }

  // phase, goal and drive are in card pitches. Speed is in pitches per second.
  function paint() {
    const crossed = within(center + Math.round(phase)) - center
    if (crossed) {
      phase -= crossed
      goal -= crossed
      drive -= crossed
      center += crossed
      arrange()
    }
    // Let the sky and the two edges follow the same spring as the card.
    // At the handover both faces are closed, even if a drag reverses.
    const t = beyondEdge() ? 0 : Math.min(1,Math.abs(phase)*2)
    field.style.setProperty('--reveal',1 - t*t*(3-2*t))
    for (const [index,slot] of slots) {
      const d = index - center - phase
      const x = slide(slot,d)
      rise(slot,liftAt(x))
    }
  }
  function stop() {
    clearTimeout(trackTimer)
    trackTimer = null
    cancelAnimationFrame(frame)
    frame = 0
    recoiling = false
  }
  function pull(distance) {
    const here = center + phase
    const target = here + distance
    const edge = within(target)
    const excess = target - edge
    // At an end, start with half the finger travel and progressively stiffen.
    // Reverse one-to-one so a long pull never creates dead travel.
    if (reduce()) phase = edge - center
    else if (excess * distance > 0) {
      const held = Math.max(0,Math.sign(distance)*(here-edge))
      const remaining = Math.max(0,edgeLimit-held)
      const stretch = remaining * (1-Math.exp(-.5*(Math.abs(excess)-held)/edgeLimit))
      phase = edge - center + Math.sign(distance)*(held + stretch)
    } else phase = target - center
    paint()
    goal = 0
    return center+phase-here
  }
  // Wheel momentum is a series of impulses, not a held pointer. Keep the
  // spring running between them, even during the tail of a trackpad gesture.
  function pushEdge(delta) {
    if (reduce()) return
    clearTimeout(trackTimer)
    trackTimer = null
    highlight(null)
    focusCenter = false
    const side = Math.sign(delta)
    const maxSpeed = 1.7*edgePullRate*Math.max(0,edgeLimit-Math.abs(phase))
    const impulse = maxSpeed*(1-Math.exp(-Math.abs(delta)/edgeLimit))
    speed = side*Math.min(maxSpeed,(recoiling ? side*speed : 0)+impulse)
    drive = goal = 0
    recoiling = true
    if (!frame) {
      lastTime = performance.now()
      frame = requestAnimationFrame(settle)
    }
  }
  // A critically damped spring follows a soft target. Integrate analytically
  // so a retarget preserves position, velocity and acceleration at any refresh rate.
  const omega = 14
  function settle(now) {
    const dt = Math.max(0,Math.min((now-lastTime)/1000,.05))
    lastTime = now
    // Keep the outward impulse soft. Stiffen the spring at the turn without
    // restarting the motion or losing the velocity of an inward flick.
    const returning = phase !== 0 && speed*phase <= 0
    const rate = recoiling ? (returning ? edgeReturnRate : edgePullRate) : omega
    const decay = Math.exp(-rate*dt)
    const error = phase-goal
    const linear = speed + rate*error
    const force = (drive-goal)*rate*rate*dt
    const offset = (error + dt*(linear + force*.5))*decay
    phase = goal + offset
    speed = (linear + force)*decay - rate*offset
    drive = goal + (drive-goal)*decay
    if (reduce() || (Math.abs(offset)<.0004 && Math.abs(speed)<.008 && Math.abs(drive-goal)<.0004)) {
      phase = drive = goal
      speed = 0
      frame = 0
      recoiling = false
      paint()
      focusCenter = false
      return
    }
    paint()
    frame = requestAnimationFrame(settle)
  }
  function snap(to) {
    goal = within(center + to) - center
    recoiling = !goal && beyondEdge()
    if (frame) return
    // At release, preserve momentum up to the stopping distance available.
    // Do not push the spring's target past the requested card.
    const remaining = goal - phase
    if (recoiling) {
      // Start restoring on release, with just the momentum the edge can absorb.
      drive = 0
      const room = speed*phase > 0 ? edgeLimit-Math.abs(phase) : Math.abs(phase)
      speed = clamp(speed,edgePullRate*Math.max(0,room))
    } else if (speed*remaining > 0) {
      speed = clamp(speed,omega*Math.abs(remaining))
      drive = phase + clamp(2*speed/omega,Math.abs(remaining))
    } else {
      drive = phase
    }
    lastTime = performance.now()
    if (reduce()) settle(lastTime)
    else frame = requestAnimationFrame(settle)
  }
  function turn(step, keyboard=false) {
    if (moving || drag) return
    clearTimeout(trackTimer)
    trackTimer = null
    highlight(null)
    focusCenter = keyboard
    const target = within(center+goal+step) - center
    if (target !== goal || phase) snap(target)
    else if (keyboard) slots.get(center).querySelector('button').focus({preventScroll:true})
  }
  function present(opener, heading, summary, list, pick, selected) {
    if (moving) return
    stop()
    drag = null
    trigger = opener
    models = list || []
    onPick = pick
    phase = speed = goal = drive = 0
    lockUntil = wheelSum = lastWheel = wheelDirection = 0
    focusCenter = suppressClick = false
    title.textContent = heading
    context.textContent = summary
    questions.hidden = !!list
    field.hidden = !list
    controls.hidden = models.length < 2
    dialog.querySelector('#deck-help').hidden = controls.hidden
    if (controls.hidden) field.removeAttribute('aria-describedby')
    else field.setAttribute('aria-describedby','deck-help')
    actions.hidden = !pick
    selectAll.hidden = !pick || models.length < 2
    number.hidden = !!list
    dialog.classList.toggle('machine-deck--asking',!list)
    dialog.scrollTop = 0
    dialog.querySelector('.machine-deck__stage').scrollTop = 0
    dialog.classList.toggle('machine-deck--matches',!!pick)
    dialog.classList.remove('leaving','screening','extracting','folding')
    cardSizes.disconnect()
    field.replaceChildren()
    slots.clear()
    if (list) {
      center = pick ? Math.max(0,models.findIndex(m => m.key === selected)) : models.indexOf(panorama.model)
      arrange()
      paint()
    }
    if (!dialog.open) {
      dialog.showModal()
      trigger.setAttribute('aria-expanded','true')
    }
    if (pick || !list) title.focus({preventScroll:true})
    else {
      scene.classList.add('is-covered')
      document.dispatchEvent(new Event('hero:cover'))
    }
  }

  function open(opener) {
    if (panorama.models.length < 2 || dialog.open) return
    const {models,selectionTitle} = panorama
    const heading = selectionTitle || (results.filtered ? 'Результаты поиска' : 'Выбор модели')
    present(opener,heading,selectionTitle ? countModels(models.length) : results.summary(),models)
  }

  const transitions = (node,property) => Promise.allSettled(node.getAnimations()
    .filter(a=>!property || a.transitionProperty === property).map(a=>a.finished))

  async function collect(slot) {
    if (reduce()) return
    slot.classList.add('pressed')
    await transitions(slot.querySelector('.machine-deck__face'),'translate')
    if (!dialog.open || !slot.isConnected) return
    slot.classList.remove('pressed')
    slot.classList.add('picked')
    highlight(null)
    dialog.classList.add('extracting')
    const offset = Number(slot.dataset.offset)
    rise(slot,offset ? .85 : 1.85)
    // Let the underlying edge clear while the chosen card is still rising.
    for (const [index,other] of slots) {
      if (offset * (offset - (index-center)) > 0) {
        slide(other,index-center-phase,-Math.sign(offset)*12)
      }
    }
    await transitions(dialog.querySelector('.machine-deck__top'),'opacity')
    if (!dialog.open || !slot.isConnected) return
    dialog.classList.add('folding')
    for (const [index,other] of slots) {
      const inset = other === slot ? 0 : (index-center)*1.5
      other.style.transform = 'translate3d('+inset+'%,0,0)'
      rise(other,other === slot ? 1.85 : 1)
    }
    // The last part of the glide continues through the crossfade.
    dialog.classList.add('screening')
    await transitions(dialog,'background-color')
  }

  async function choose(model,slot) {
    if (moving || !dialog.open) return
    moving = true
    stop()
    if (slot && onPick) {
      await collect(slot)
      if (!dialog.open || !slot.isConnected) return
      dialog.close()
      onPick(model)
      return
    }
    if (slot) {
      // Start the full camera move during the last part of the fold.
      const [prepared] = await Promise.all([panorama.prepare(model),collect(slot)])
      if (!dialog.open || !slot.isConnected) return
      panorama.pick(model,prepared)
    } else if (panorama?.model && window.offlineCatalogHash().endsWith('/deck')) {
      panorama.pick(panorama.model)
    }
    scene?.classList.remove('is-covered')
    document.dispatchEvent(new Event('hero:cover'))
    dialog.classList.add('leaving')
    await transitions(dialog)
    if (!dialog.open) return
    dialog.close()
    trigger.focus({preventScroll:true})
  }
  for (const opener of document.querySelectorAll('.machine-picker')) {
    opener.addEventListener('click', () => open(opener))
  }
  dialog.addEventListener('close', () => {
    // A direct link to another deck can reopen the dialog before close fires.
    if (dialog.open) return
    moving = false
    stop()
    drag = null
    dialog.getAnimations().forEach(a=>a.cancel())
    cardSizes.disconnect()
    field.replaceChildren()
    slots.clear()
    trigger.setAttribute('aria-expanded','false')
    scene?.classList.remove('is-covered')
    document.dispatchEvent(new Event('hero:cover'))
  })
  dialog.querySelector('.machine-deck__close').onclick = () => choose()
  prev.onclick = () => turn(-1)
  next.onclick = () => turn(1)
  dialog.oncancel = e => { e.preventDefault(); choose() }
  dialog.addEventListener('click', e => {
    if (!onPick && !suppressClick && (e.target === dialog || e.target === field)) choose()
  })
  dialog.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || controls.hidden || e.target.closest('.feedback')) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      turn(e.key === 'ArrowLeft' ? -1 : 1,true)
    } else if (e.key === 'Enter' && e.target.matches('.machine-deck__pick') && focusCenter && frame && slots.has(center+goal)) {
      e.preventDefault()
      choose(models[center+goal],slots.get(center+goal))
    }
  })
  dialog.addEventListener('wheel', e => {
    if (onPick && (!field.contains(e.target) || (dialog.scrollHeight > dialog.clientHeight && Math.abs(e.deltaY) >= Math.abs(e.deltaX)))) return
    if (e.ctrlKey || moving || drag || controls.hidden) return
    e.preventDefault()
    const now = performance.now()
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && !e.deltaMode) {
      const delta = e.deltaX / pitch()
      const here = center + phase
      const end = within(here + delta)
      if ((here + delta - end)*delta > 0) {
        // Consume any distance still inside the rail before applying resistance.
        const inside = (end-here)*delta > 0 ? end-here : 0
        if (inside) pull(inside)
        pushEdge(delta-inside)
        return
      }
      stop()
      highlight(null)
      focusCenter = false
      speed = 0
      pull(delta)
      if (beyondEdge()) snap(0)
      else trackTimer = setTimeout(()=>{trackTimer = null; snap(0)},100)
      return
    }
    const amount = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX
    if (!amount) return
    const direction = Math.sign(amount)
    if (now - lastWheel > 160 || direction !== wheelDirection) {
      wheelSum = 0
      lockUntil = 0
    }
    wheelDirection = direction
    lastWheel = now
    if (now < lockUntil) return
    const pixels = amount * (e.deltaMode ? 30 : 1)
    if (!goal && direction*phase >= 0 && within(center+direction) === center) {
      pushEdge(pixels / pitch())
      return
    }
    wheelSum += pixels
    if (Math.abs(wheelSum) >= 38) {
      turn(Math.sign(wheelSum))
      lockUntil = now+310
      wheelSum = 0
    }
  },{passive:false})

  field.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || moving || controls.hidden || e.target.closest('.machine-deck__offer')) return
    suppressClick = false
    const slot = e.target.closest('.machine-deck__slot')
    drag = {id:e.pointerId,x:e.clientX,last:e.clientX,pitch:pitch(),time:e.timeStamp,slot}
    slot?.classList.add('pressed')
    if (frame || trackTimer) stop()
  })
  field.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId || moving) return
    if (Math.abs(e.clientX-drag.x)<6 && !suppressClick) return
    if (!suppressClick) {
      drag.slot?.classList.remove('pressed')
      field.setPointerCapture(e.pointerId)
      stop()
      highlight(null)
      focusCenter = false
      speed = 0
      suppressClick = true
    }
    const dt = Math.max(1,e.timeStamp-drag.time)
    const delta = (drag.last-e.clientX)/drag.pitch
    const travel = pull(delta)
    speed += (clamp(1000*travel/dt,10)-speed) * (1-Math.exp(-dt/36))
    drag.last = e.clientX
    drag.time = e.timeStamp
  })
  function end(e) {
    if (drag?.id !== e.pointerId) return
    const elapsed = e.timeStamp - drag.time
    drag.slot?.classList.remove('pressed')
    drag = null
    if (moving) return
    if (!suppressClick) {
      if (phase) snap(0)
      return
    }
    speed *= e.type === 'pointerup' ? Math.exp(-elapsed/72) : 0
    const travel = clamp(speed*.19,Math.min(2,models.length-1))
    snap(Math.round(phase+travel))
    setTimeout(()=>{suppressClick=false},100)
  }
  field.addEventListener('pointerup',end)
  field.addEventListener('pointercancel',end)
  field.addEventListener('lostpointercapture', e => {
    // При передаче касания от кнопки к колоде событие кнопки всплывает сюда.
    // Завершаем жест только при потере захвата самой колодой.
    if (e.target === field) end(e)
  })

  return {questions, actions, present, number, field, selectAll,
    get current() { return models[center] },
    set offer(fn) { renderOffer = fn }}
}
