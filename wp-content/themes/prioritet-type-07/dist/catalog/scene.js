// The renderer consumes a machine record and presentation state. URL handling is external.
export function createScene(page, profile) {
  const stage = page.querySelector('.machine-hero--showroom')
  const frame = stage.querySelector('.machine-hero__frame')
  const kind = stage.querySelector('.machine-hero__type')
  const readings = stage.querySelector('.machine-hero__readings')
  const video = stage.querySelector('video')
  let truck = stage.querySelector('.machine-hero__vehicle')
  const lights = []

  function clearLights() {
    for (const {image} of lights) image.remove()
    lights.length = 0
  }

  function mountLights(model) {
    clearLights()
    if (!model.lights) return
    // Both passes share the camera transform but blend independently.
    for (const [part, file] of Object.entries(model.lights)) {
      const image = new Image()
      image.className = truck.className + ' machine-hero__light machine-hero__light--' + part
      image.alt = ''
      image.setAttribute('aria-hidden','true')
      truck.after(image)
      lights.push({image,file})
    }
  }

  function startLights() {
    // Each opening needs its own SVG animation clock, including Back/Forward.
    const run = Date.now()
    for (const {image,file} of lights) {
      image.width = truck.naturalWidth
      image.height = truck.naturalHeight
      image.src = file + '?run=' + run
    }
  }
  const name = stage.querySelector('.machine-hero__model')
  const identity = stage.querySelector('.machine-hero__head')
  const chassis = identity.querySelector('.machine-hero__chassis')
  // Move the existing category control, including its dialog and focus handlers.
  identity.prepend(kind)
  const drive = document.createElement('span')
  drive.className = 'machine-hero__drive'
  chassis.parentElement.after(drive)
  const portrait = page.querySelector('[data-portrait]')
  profile.onResize = fit
  const motionOff = matchMedia('(prefers-reduced-motion: reduce)')

  let current

  function showSpecs(model) {
    const layout = model.metrics.find(([, , label]) => label === 'Колёсная формула')
    const specs = model.details.find(([label]) => /^шасси/i.test(label))?.[1]
    const axle = /\b(\d{1,2})\s*[xх×*]\s*(\d)\b/i
    const base = Array.from(model.link.querySelectorAll('dt')).find(key => /^шасси/i.test(key.textContent))?.nextElementSibling?.textContent
    const value = layout?.[0] || specs?.match(axle)?.[0] || base?.match(axle)?.[0]
    drive.hidden = !value
    drive.textContent = value?.replace(axle,'$1×$2') || ''
    drive.setAttribute('aria-label','Колёсная формула ' + drive.textContent)
    const highlights = model.metrics.filter(metric => metric !== layout)
    readings.replaceChildren(...highlights.map(([value, unit, label]) => {
      const pair = document.createElement('div')
      const dt = document.createElement('dt'), dd = document.createElement('dd')
      dt.className = 'metric-label'
      dd.className = 'metric-value'
      dt.textContent = label
      dd.textContent = value
      if (unit) {
        const small = document.createElement('small')
        small.className = 'metric-unit'
        small.textContent = unit
        dd.append(small)
      }
      pair.append(dt,dd)
      return pair
    }))
    page.querySelector('#details').replaceChildren(...model.details.map(([label,value]) => {
      const row = document.createElement('tr')
      row.className = 'machine-params__row'
      row.dataset.field = label
      const key = document.createElement('th')
      key.scope = 'row'
      key.textContent = label
      const reading = document.createElement('td')
      reading.className = 'caption'
      reading.textContent = value
      row.append(key,reading)
      return row
    }))
  }
  // Sample each decoded image once. Measurements are in units of image height,
  // so transparent padding and different source resolutions do not set the scale.
  const silhouettes = new Map()
  function silhouette(image) {
    if (!image.complete || !image.naturalWidth) return
    const src = image.currentSrc || image.src
    if (silhouettes.has(src)) return silhouettes.get(src)
    const canvas = document.createElement('canvas')
    const w = canvas.width = 320
    const h = canvas.height = Math.max(1,Math.round(w*image.naturalHeight/image.naturalWidth))
    let pixels
    try {
      const ctx = canvas.getContext('2d')
      ctx.drawImage(image,0,0,w,h)
      pixels = ctx.getImageData(0,0,w,h).data
    } catch {
      // Leave the original contain fit for images without canvas read access.
      silhouettes.set(src,null)
      return
    }
    let count = 0, left = w, right = 0
    const roof = new Float32Array(w)
    const rows = new Uint16Array(h)
    const bottom = new Uint16Array(w)
    for (let x=0; x<w; x++) {
      for (let y=0; y<h; y++) {
        const alpha = pixels[4*(y*w+x)+3]
        if (alpha >= 170) { // exclude the soft shadow
          count++
          rows[y]++
          bottom[x] = y+1
        }
        if (alpha < 80 || roof[x]) continue
        roof[x] = (h-y)/h
        left = Math.min(left,x)
        right = x+1
      }
    }
    // The first substantial horizontal section distinguishes a cab / body
    // from thin structures spread over several otherwise transparent columns.
    const bodyRow = rows.findIndex(fill => fill >= (right-left)*.4)
    // A close wheel can straddle the centre. Sample the outer thirds of
    // the painted width so it cannot stand in for both axles.
    const third = Math.round((right-left)/3)
    const leftBottom = Math.max(0,...bottom.subarray(left,left+third))
    const rightBottom = Math.max(0,...bottom.subarray(right-third,right))
    const shape = count && count < w*h ? {
      body:bodyRow < 0 ? 0 : (h-bodyRow)/h,
      // The far axle can sit much higher in a three-quarter view.
      farInset:(h - (Math.min(leftBottom,rightBottom) || h))/h,
      area:count/(h*h), roof, h, mid:(left+right)/2, width:(right-left)/h
    } : null
    silhouettes.set(src,shape)
    return shape
  }

  // The pinned card uses the same silhouette. Centre the painted vehicle,
  // allowing for different transparent margins without stretching the image.
  function fitPortrait() {
    const shape = silhouette(portrait)
    const span = shape ? shape.width * shape.h / shape.roof.length : 1
    const centre = shape ? shape.mid / shape.roof.length : .5
    portrait.style.setProperty('--portrait-width', Math.min(112,90/span)+'%')
    portrait.style.setProperty('--portrait-offset', -100*centre+'%')
  }
  portrait.addEventListener('load',fitPortrait)

  function fitTruck() {
    if (!stage.classList.contains('is-optical')) return
    const shape = silhouette(truck)
    if (!shape) return
    const css = getComputedStyle(truck)
    const width = frame.clientWidth
    const clearance = parseFloat(css.marginBottom)
    const room = frame.clientHeight-clearance
    const height = Math.min(truck.clientHeight,truck.clientWidth*truck.naturalHeight/truck.naturalWidth)
    if (!height || !width) return

    // Read layout coordinates before the camera, parallax and text transforms.
    const mast = identity.offsetParent
    const stacked = mast === stage
    const headX = (stacked ? 0 : mast.offsetLeft) + identity.offsetLeft
    const headY = (stacked ? 0 : mast.offsetTop) + identity.offsetTop
    const chassisTop = headY + chassis.parentElement.offsetTop + chassis.offsetTop
    const chassisBottom = chassisTop + chassis.offsetHeight
    const mode = stage.dataset.composition
    const gap = Math.min(30,room*(stacked ? .055 : .058)) * (mode === 'close' ? .55 : 1)
    const labelEnd = headX + chassis.offsetWidth + gap
    const facts = readings.parentElement
    const statsStart = stacked ? Infinity : mast.offsetLeft + facts.offsetLeft - gap
    const statsBottom = stacked ? 0 : mast.offsetTop + facts.offsetTop + facts.offsetHeight
    // Match the resting composition for both the cut and the full entrance.
    const camera = parseFloat(css.getPropertyValue('--cam-s')) || 1.08
    const sideLimit = .978*width/(shape.width*height*camera)
    const cap = Number(css.getPropertyValue('--zoom-cap'))
    const target = Math.min((stacked ? 1.54 : 2.04)*room**2,.42*parseFloat(css.maxWidth)**2)
    const boom = mode === 'boom' && !stacked
    const auto = Math.min(cap, Math.max(1,Math.sqrt(target/shape.area)/height),sideLimit)
    // Presets set a target. The side and text checks still apply to every vehicle.
    const byWidth = fraction => Math.min(sideLimit, fraction*width/(shape.width*height))
    let desired = auto
    if (mode === 'close') desired = Math.min(sideLimit, auto*1.14)
    if (boom) desired = Math.min(sideLimit, Math.max(auto,byWidth(.85)))
    if (mode === 'long') desired = byWidth(.89)
    const dropFor = scale => Math.min(clearance,Math.max(0,scale-1)*height*.32)

    const baseline = frame.offsetTop + room
    // Only the upper equipment may overlap the chassis line, never the model.
    const detailLimit = boom ? chassisTop + chassis.offsetHeight*.52 : chassisBottom + gap
    const driveBelow = !drive.hidden && !drive.classList.contains('is-inline')
    const driveEnd = headX + drive.offsetWidth + gap
    const driveFloor = headY + drive.offsetTop + drive.offsetHeight + gap
    // By the time the model name is visible the camera is already slowing.
    const textCamera = 1 + (camera-1)*.5

    // The wheel formula is much narrower than the name. Tall equipment
    // can use the space alongside it, but never touch the type or the offer.
    function fits(scale) {
      const size = height * scale
      const floor = baseline + dropFor(scale)
      const pixel = size/shape.h
      if (floor - size*shape.body < chassisBottom + gap) return false
      for (let x=0; x<shape.roof.length; x++) {
        if (!shape.roof[x]) continue
        const dx = (x+.5-shape.mid)*pixel
        const reach = shape.roof[x]*size
        const y = floor-reach
        if (floor-reach*textCamera < chassisTop + gap*.35) return false
        const nearLeft = width/2+Math.min(dx,dx*camera)
        if (nearLeft < labelEnd && y < detailLimit) return false
        if (driveBelow && nearLeft < driveEnd && y < driveFloor) return false
        if (width/2+Math.max(dx,dx*camera) > statsStart && y < statsBottom + gap) return false
      }
      return true
    }
    let scale = desired
    if (!fits(scale)) {
      let low = Math.min(.85,scale), high = scale
      for (let i=0; i<10; i++) {
        const mid = (low+high)/2
        if (fits(mid)) low = mid
        else high = mid
      }
      scale = low
    }
    if (mode === 'compact') scale = Math.min(scale*.92,byWidth(stacked ? .86 : .74))
    const dx = (shape.roof.length/2-shape.mid)*height*scale/shape.h
    // Keep a strip of road behind the far tyre on steeply angled shots.
    // Never move the truck, its shadow or the registered light layers for this.
    const wheelRoom = (shape.farInset + .02*shape.width)*height*scale + clearance-dropFor(scale)
    frame.style.setProperty('--wheel-room',wheelRoom+'px')
    // Manual lowering may consume the extra margin, but never the far tyre.
    const floor = shape.farInset*height*scale + clearance-dropFor(scale)
    frame.style.setProperty('--wheel-floor',Math.ceil(floor + 1)+'px')
    for (const layer of frame.querySelectorAll('.machine-hero__vehicle')) {
      layer.style.setProperty('--optical-scale',scale)
      layer.style.setProperty('--optical-position',dx+'px '+dropFor(scale)+'px')
    }
  }

  function fit() {
    if (page.hidden) return
    // Measure both lines at the theme sizes before applying one shared scale.
    drive.classList.remove('is-inline')
    identity.style.removeProperty('--title-scale')
    const limit = parseFloat(getComputedStyle(identity).fontSize)
    let scale = Math.min(1, limit / parseFloat(getComputedStyle(name).fontSize))
    for (const line of [name,chassis]) {
      if (line.scrollWidth > line.clientWidth) scale = Math.min(scale, (line.clientWidth - 1) / line.scrollWidth)
    }
    identity.style.setProperty('--title-scale', String(scale))
    if (['boom','close','long'].includes(stage.dataset.composition) && !drive.hidden && identity.offsetParent !== stage) {
      // Keep the wheel formula next to the model only when the line has room.
      const range = document.createRange()
      range.selectNodeContents(name)
      const left = Math.ceil(range.getBoundingClientRect().width + limit*.28)
      if (left + drive.offsetWidth <= identity.clientWidth) {
        const top = name.parentElement.offsetTop + name.offsetTop + (name.offsetHeight-drive.offsetHeight)/2
        drive.style.setProperty('--drive-left',left+'px')
        drive.style.setProperty('--drive-top',top+'px')
        drive.classList.add('is-inline')
      }
    }
    fitTruck()
  }
  window.addEventListener('resize', fit)
  document.fonts.ready.then(fit)

  // Decode the actual replacement node while the previous scene is still intact.
  async function prepare(m) {
    const next = new Image()
    next.className = truck.className
    next.src = m.hero
    const ready = [next.decode()]
    if (m.poster !== current?.poster) {
      const still = new Image()
      still.src = m.poster
      ready.push(still.decode())
    }
    await Promise.allSettled(ready)
    silhouette(next)
    return next
  }

  function render(m, {index=0,total=1,selectionTitle,filtered=false,prepared,fromCard=false} = {}) {
    current = m
    frame.style.removeProperty('--wheel-room')
    stage.dataset.model = m.key
    stage.dataset.composition = m.link.dataset.composition || 'auto'
    stage.dataset.background = m.link.dataset.background || 'standard'
    stage.dataset.ground = m.link.dataset.ground || 'standard'
    stage.dataset.dimming = m.link.dataset.dimming || 'standard'
    frame.style.removeProperty('--wheel-floor')
    stage.dataset.chassisName = m.base
    stage.classList.toggle('from-card',fromCard)
    stage.classList.toggle('is-optical', m.optical !== false)
    const usePlatform = !m.film || m.key === 'al'
    stage.classList.toggle('is-autumn', usePlatform)
    // Reset the persistent title and video along with the new vehicle. The
    // measurements in fit() flush this state before the showroom entrance starts.
    stage.classList.add('is-resetting')
    stage.classList.toggle('is-loading', !prepared && !motionOff.matches)
    video.parentElement.className = usePlatform ? 'machine-hero__bg' : 'machine-hero__film'
    name.textContent = m.name
    kind.textContent = m.type
    profile.render(m,index,total,filtered,selectionTitle)
    showSpecs(m)
    if (video.dataset.film !== m.video || video.getAttribute('poster') !== m.poster) {
      video.dataset.film = m.video
      video.poster = m.poster
      if (m.video) video.src = m.video
      else {
        video.removeAttribute('src')
        video.load()
      }
    }
    if (prepared) {
      truck.replaceWith(prepared)
      truck = prepared
    } else {
      truck.style.removeProperty('--optical-scale')
      truck.style.removeProperty('--optical-position')
      truck.src = m.hero
    }
    truck.alt = m.type + ' ' + m.name + ' на шасси ' + m.base
    mountLights(m)
    fit()
    stage.classList.remove('is-resetting')
    if (prepared) {
      startLights()
    } else {
      Promise.allSettled([truck.decode(),document.fonts.ready]).then(() => {
        if (current !== m || page.hidden) return
        fit()
        stage.classList.remove('is-loading')
        startLights()
      })
    }
    document.dispatchEvent(new Event('hero:cover'))
  }

  function hide() {
    current = null
    clearLights()
    video.pause()
  }
  return {render,prepare,hide,motionOff}
}
