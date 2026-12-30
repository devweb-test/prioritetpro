// Product routes retain the original catalogue permalinks.
export function connectPreview(page, results, scene, profile) {
  const {vehicle} = results
  const {prepare,motionOff} = scene
  const stage = page.querySelector('.machine-hero--showroom')
  const trigger = page.querySelector('.machine-picker')
  const back = page.querySelector('.machine-hero__back')
  const comparison = document.getElementById('compare-models')
  const resume = document.querySelector('.machine-deck__return')
  resume.onclick = () => history.back()
  let models = [], current, previousLink, selectionTitle = ''
  const path = () => window.offlineCatalogURL() + results.search
  const isPlain = e => !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0

  function returnTab(model) {
    resume.hidden = !history.state?.fromSelection || !model
    if (!resume.hidden) resume.querySelector('img').src = model.thumbnail
  }

  function setModel(index, prepared, fromCard = false) {
    current = models[index]
    returnTab(current)
    back.href = path() + (resume.hidden ? '#catalog-results' : '#selection')
    window.offlineSetPageMetadata(current.key)
    scene.render(current, {index,total:models.length,selectionTitle,filtered:results.filtered,prepared,fromCard})
  }
  function scroll(y) {
    if (window.lenis) {
      window.lenis.resize()
      window.lenis.scrollTo(y,{immediate:true,force:true})
    } else window.scrollTo({top:y,behavior:'instant'})
  }
  function view(showMachine) {
    results.page.hidden = results.heading.hidden = showMachine
    if (!showMachine) resume.hidden = true
    page.hidden = !showMachine
    document.documentElement.classList.toggle('viewing-machine',showMachine)
    window.dispatchEvent(new Event('resize'))
  }
  function showMachine(index, prepared, offset = 0) {
    view(true)
    scroll(0)
    stage.style.setProperty('--hero-y','0')
    stage.style.setProperty('--cut-x',offset+'px')
    setModel(index,prepared,!!prepared)
    if (prepared) {
      // Hold the catalog header out of the first frame as its sticky state clears.
      document.querySelector('.site-logo + .header')?.animate(
        [{opacity:0},{opacity:0,offset:.46},{opacity:1}],{duration:480,easing:'ease-out'})
    }
    stage.querySelector('h1').focus({preventScroll:true})
  }
  function showCatalog(target, anchor) {
    scene.hide()
    results.page.classList.toggle('quiet-pointer',!!target)
    view(false)
    window.offlineSetPageMetadata(null)
    const link = target && results.links.includes(target) ? target : null
    previousLink?.classList.remove('just-viewed')
    previousLink = link
    if (link) {
      link.classList.add('just-viewed')
      link.focus({preventScroll:true})
    }
    const dest = link || document.getElementById(anchor)
    if (!dest) { scroll(0); return }
    const place = () => {
      if (results.page.hidden) return
      const box = dest.getBoundingClientRect()
      const saved = history.state
      const sameRow = link && saved?.last === link.dataset.key && saved.width === innerWidth && saved.height === innerHeight
      const anchorOffset = dest.id === 'catalog-results' ? parseFloat(getComputedStyle(dest).scrollMarginTop) : 100
      const offset = sameRow ? saved.top : link ? Math.max(Math.min(innerHeight*.21,165),(innerHeight - box.height)/2) : anchorOffset
      scroll(scrollY + box.top - offset)
    }
    place()
    document.fonts.ready.then(place)
  }
  // Cut on the acceleration. Never interpolate the page, the card mask or
  // the two photographs. Only the direction of travel crosses the edit.
  const canMove = () => !motionOff.matches && !!page.animate
  let pending
  function release() {
    if (!pending) return
    pending.animation?.cancel()
    pending.link.classList.remove('pressed','returning')
    pending = null
  }
  async function enter(link) {
    if (pending?.link.classList.contains('pressed')) return
    release()
    const rect = link.getBoundingClientRect()
    const key = link.dataset.key
    history.replaceState({last:key,top:rect.top,width:innerWidth,height:innerHeight},
      '',path()+'#catalog-results')
    history.pushState({fromGrid:true},'',link.href)
    if (!canMove()) return route()
    models = results.links.map(vehicle)
    const index = models.findIndex(m => m.link === link)
    if (index < 0) return route()

    const shot = pending = {link}
    link.classList.add('pressed')
    const card = link.querySelector('.card')
    const press = card.getAnimations().filter(a => a.transitionProperty === 'scale')
    const [image] = await Promise.all([prepare(models[index]),Promise.allSettled(press.map(a => a.finished))])
    if (pending !== shot) return
    if (!canMove() || !image.naturalWidth || results.search !== location.search) return route()

    // An outer card starts moving inwards; the full-size truck picks up
    // on that side of centre. A single-column card needs much less zoom.
    const media = link.querySelector('.card__media').getBoundingClientRect()
    const offset = (media.x + media.width/2 - innerWidth/2)*.13
    const zoom = Math.min(.145,Math.max(.045,(innerWidth/media.width-1)*.078))
    const pivot = '50% '+(media.y-rect.y+media.height*.62)+'px'
    const push = 'translate3d('+(-offset*.7)+'px,-6px,0) scale('+(1+zoom)+')'
    shot.animation = link.animate([
      {transformOrigin:pivot,transform:'translate3d(0,0,0) scale(1)'},
      {transformOrigin:pivot,transform:push}
    ],{duration:158,easing:'cubic-bezier(.43,.025,.78,.62)',fill:'forwards'})
    await shot.animation.finished.catch(() => {})
    if (pending !== shot) return
    release()
    if (results.search !== location.search || !canMove()) return route()
    showMachine(index,image,offset)
  }

  function land(link) {
    // Back cuts directly to the saved row. Only the selected card settles.
    link.classList.add('returning')
    const shot = pending = {link}
    const card = link.querySelector('.card')
    shot.animation = card.animate([{scale:1.055},{scale:1}],
      {duration:255,easing:'cubic-bezier(.18,.72,.23,1)'})
    shot.animation.finished.then(() => {
      if (pending === shot) release()
    },() => {})
  }
  // The shared header sets its initial position on pageshow, before our first jump.
  const pageReady = document.readyState === 'complete' ? Promise.resolve() :
    new Promise(resolve => addEventListener('pageshow', resolve, {once:true}))
  function route() {
    release()
    for (const modal of document.querySelectorAll('dialog[open]')) {
      if (modal !== comparison) modal.close()
    }
    // Back/forward may cross an older set of filters. Rehydrate controls from its URL.
    if (location.search !== results.search) {
      location.reload()
      return
    }
    const parts = window.offlineCatalogHash().slice(1).split('/')
    // A selection started on Home crosses documents. Consume the temporary keys once.
    const marker = parts.indexOf('from-selection')
    if (marker > 0) {
      const [,keys] = parts.splice(marker)
      const fromSelection = !!document.referrer && new URL(document.referrer).origin === location.origin && new URL(document.referrer).pathname.replace(/index\.html$/,'') === new URL(window.OFFLINE_ROOT,location.href).pathname
      const matches = fromSelection && keys ? keys.split(',') : []
      history.replaceState({fromSelection,matches},'',window.offlineProductURL(parts[0],results.search,parts.length>1?'#'+parts.slice(1).join('/'):''))
    }
    const [key,mode] = parts
    const {fromSelection,matches} = history.state || {}
    const shortlist = fromSelection && matches?.includes(key)
    selectionTitle = shortlist ? 'Модели из подбора' : ''
    const links = fromSelection
      ? [...document.querySelectorAll('.catalog-grid__link')] : results.links
    models = (shortlist ? links.filter(link => matches.includes(link.dataset.key)) : links).map(vehicle)
    if (key === 'compare') {
      current = null
      return showCatalog()
    }
    const index = models.findIndex(m => m.key === key)
    if (index >= 0) {
      const permalink = window.offlineProductURL(key,results.search,mode?'#'+mode:'')
      if (location.href !== permalink) history.replaceState(history.state,'',permalink)
      showMachine(index)
      if (mode === 'deck' && !trigger.hidden) trigger.click()
      if (mode && mode !== 'deck') {
        Promise.all([document.fonts.ready, pageReady]).then(() => {
          if (window.offlineCatalogHash() !== '#' + key + '/' + mode) return
          if (mode === 'compare' && current.offer.options) page.querySelector('[data-expand]').click()
          else {
            const target = document.getElementById(mode)
            if (target?.matches('[data-page-anchor]') && page.contains(target) && !target.hidden) profile.jump(target)
            else profile.jump(page.querySelector('#specifications'))
          }
        })
      }
      return
    }
    const last = key !== 'filters' && (current?.link || models.find(m => m.key === history.state?.last)?.link)
    if (last && !history.state?.selection && last.dataset.key !== history.state?.last) history.replaceState({last:last.dataset.key},'')
    const returning = current && last && results.links.includes(last) && canMove()
    current = null
    showCatalog(last, key && key !== 'filters' ? 'catalog-results' : key)
    if (returning) land(last)
  }
  function finishCut() {
    if (pending) route()
  }
  addEventListener('resize',event => { if (event.isTrusted) finishCut() })
  addEventListener('pagehide',release)
  addEventListener('pageshow',event => { if (event.persisted) route() })
  motionOff.addEventListener('change',finishCut)
  const resumeHover = () => results.page.classList.remove('quiet-pointer')
  results.page.addEventListener('pointermove',resumeHover)
  results.page.addEventListener('pointerdown',resumeHover)
  results.page.addEventListener('focusin',event => {
    if (event.target.matches('.catalog-grid__link:focus-visible')) results.page.classList.add('quiet-pointer')
  })
  history.scrollRestoration = 'manual'
  // Normalise comma-separated URL parameters once, before enabling history navigation.
  if (location.search !== results.search) history.replaceState(history.state,'',path() + window.offlineCatalogHash())
  for (const link of results.page.querySelectorAll('.catalog-grid__link')) link.addEventListener('click', event => {
    event.stopPropagation()
    if (!isPlain(event)) return
    event.preventDefault()
    enter(link)
  })
  back.addEventListener('click',event => {
    if (!isPlain(event)) return
    event.preventDefault()
    if (history.state?.fromGrid || history.state?.fromSelection) history.back()
    else {
      history.replaceState({last:current.key},'',back.href)
      route()
    }
  })
  addEventListener('popstate',() => {
    // Закрытие таблицы поверх выдачи сохраняет прокрутку и фильтры.
    if (!results.page.hidden && results.search === location.search &&
        (history.state?.comparison || (comparison.open && ['', '#filters', '#catalog-results'].includes(window.offlineCatalogHash())))) return
    // Возврат из сравнения не должен перезапускать открытый подбор.
    if (document.querySelector('#deck[open]') && (comparison.open || history.state?.comparison)) return
    route()
  })
  return {
    start:route, trigger, motionOff, prepare,
    openSelection(target,matches) {
      history.pushState({fromSelection:true,last:target,matches},'',window.offlineProductURL(target,results.search))
      route()
    },
    get selectionTitle(){return selectionTitle},
    get models(){return models}, get model(){return current},
    pick(m,prepared) {
      history.replaceState(history.state,'',window.offlineProductURL(m.key,results.search))
      if (current !== m || prepared) {
        const anchor = profile.capture()
        setModel(models.indexOf(m),prepared)
        scroll(profile.offset(anchor))
      }
    }
  }
}
