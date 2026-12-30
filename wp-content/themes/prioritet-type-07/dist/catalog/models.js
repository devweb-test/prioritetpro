// Shared by the catalogue and its detached cards on the home page.
const catalogVehicle = (() => {
  // The positions of the lamps belong to a specific photograph, shared by some models.
  const lightSets = new Map([
    ['valdai12.png', 'valdai12'],
    ['311-brodo.png', '311'],
    ['4572-krona-min.png', '4572'],
    ['4579-amt-hong-min.png', '4579'],
    ['4595-k5-min.png', '4595'],
    ['4608-az-60-50-min.png', '4608'],
    ['4613-az-34-43263-min.png', '4613'],
    ['4701-atsl-3-50-24-2-min.png', '4701'],
    ['4726-az-3-50-rl-min.png', '4726'],
    ['4786-az-7-70-min.png', '4786'],
    ['4983-jac-30-min.png', '4983'],
    ['4994-kamaz-apt-5resh-min.png', '4994'],
    ['4998-pns-110-min.png', '4998'],
    ['5636-larn_min.png', '5636'],
    ['5655-az-30-jac-kzn_min.png', '5655'],
    ['5662-az32_min.png', '5662'],
    ['5675-az-steel-old_min.png', '5675'],
    ['5692-az-50_min.png', '5692'],
    ['5699-APP-sollers_min.png', '5699'],
    ['5708-ppp48-kamaz_min.png', '5708'],
    ['5714-pp38-amt_min.png', '5714'],
    ['5719-pp38-33-100_min.png', 'ppp'],
    ['5721-aps-30-50_min.png', '5721'],
    ['5725-az-70-ural_min.png', '5725'],
    ['5738-az-10-40_min.png', '5738'],
    ['5742-apt-90-100_min.png', '5742'],
    ['5783-az-1k_min.png', '5783'],
    ['5789-anr-1k_min.png', '5789'],
    ['aa12.webp', 'aa'],
    ['al52-hero.webp', 'al'],
    ['azl60.webp', 'acl'],
    ['sollers-poj_min_green.webp', 'app-sollers-st9'],
  ])
  const cache = new WeakMap()
  function vehicle(link) {
    if (cache.has(link)) return cache.get(link)
    const {key, hero, doors, ladder} = link.dataset
    const base = link.querySelector('.card__name span').textContent.replace(/[\[\]]/g,'').trim()
    const title = link.querySelector('.card__name').firstChild.textContent.trim()
    const type = link.querySelector('.card__type').textContent
    const data = link.parentElement.dataset
    const offer = machineOffers[key]
    if (offer) {
      const {available,delivery,count} = offer
      offer.status = available === null ? 'Наличие по запросу' : available ? 'В наличии' + (count ? ' · ' + count + ' шт.' : '') :
        !delivery ? 'Под заказ' : delivery.length === 4 ? 'Поставка в ' + delivery + ' г.' : 'Поставка ' + delivery + ' дней'
      data.stock = available ? '1' : '0'
    }
    const specs = Object.fromEntries([...link.querySelectorAll('dt')].map(term =>
      [term.textContent.split(' -')[0],term.nextElementSibling.textContent.trim()]))
    const metrics = [], details = []
    function add(value, unit, label) {
      if (value) metrics.push([String(value).replace('.',','),unit,label])
    }
    const number = label => specs[label]?.match(/[\d\s,./]+/)?.[0].replace(/\s*\/\s*/g,'/').trim()
    add(ladder,'м',key === 'al' ? 'Рабочая высота' : 'Высота лестницы')
    add(number('выдвижная стрела'),'м','Стрела')
    const liftCapacity = number('грузоподъёмность лифта')
    if (liftCapacity) add((key === 'al' ? '≥' : '') + liftCapacity,'кг','Нагрузка лифта')
    if (key === 'al') {
      add('≥360','°','Вращение')
      add('26,5','т','Полная масса')
      details.push(['Установка на опоры','до 30 с'],['Габариты, м','12 × 2,5 × 3,95'])
    }
    add(number('цистерна с водой') || data.water,'м³','Вода')
    add(number('мощность насоса') || data.pump,'л/с','Подача насоса')
    add(number('емкость для порошка'),'л','Ёмкость для порошка')
    add(number('баллоны с воздухом'),'шт.','Баллоны')
    add(number('катушка рукавная'),'м','Рукав')
    add(data.foam && Number(data.foam).toLocaleString('ru-RU'),'л','Бак для пены')
    add(data.crew,'чел.','Боевой расчёт')
    const wheels = specs.шасси?.match(/\d[xх×]\d$/)?.[0].replace(/[xх]/,'×')
    if (metrics.length > 4) {
      const [v,u,l] = metrics.splice(3,1)[0]
      details.push([l,v + ' ' + u])
    }
    if (metrics.length < 4) add(wheels,'','Колёсная формула')
    if (doors && metrics.length < 4) add(doors,'','Двери кабины')
    else if (doors) details.unshift(['Кабина',doors+' двери'])
    if (specs.насос) details.unshift(['Насос',specs.насос])
    if (specs['вращение лестницы'] && key !== 'al') details.push(['Вращение лестницы',specs['вращение лестницы']])
    details.unshift(['Шасси',specs.шасси?.replace(/(\d)[xх](\d)$/,'$1×$2') || base])
    for (const [value,unit,label] of metrics) {
      if (label === 'Колёсная формула' && details[0][1].includes(value)) continue
      details.push([label,value + (unit && unit !== '°' ? ' ' : '') + unit])
    }
    const model = {key, link, name:title, base, type, hero, metrics, details,
      thumbnail:new URL(link.querySelector('img').getAttribute('src'),location.origin+'/catalog/').href, stock:data.stock === '1',
      film:key==='aa' ? '-aa-12' : key==='al' ? '-al-52' : ''}
    model.offer = offer || {}
    model.category = data.category.split(' ')[0]
    model.make = data.chassis
    model.lift = Number(ladder || number('выдвижная стрела')) || null
    model.brandURL = window.offlineCatalogURL()+'?chassis='+encodeURIComponent(model.make)+'#catalog-results'
    if (model.make === 'sollers') {
      model.logo = (new URL(window.OFFLINE_ROOT+"wp-content/themes/prioritet-type-07/catalog/media/chassis-sollers.svg",location.href).href)
    } else if (['kamaz','jac','gaz','ural','amt'].includes(model.make)) {
      model.logo = '/wp-content/themes/prioritet-type-07/dist/assets/svg/catalog-chassis-'+model.make+'.svg'
    }
    if (link.dataset.sceneImage) {
      model.poster = link.dataset.sceneImage
      model.video = link.dataset.sceneVideo || ''
    } else {
      const background = link.dataset.background
      const suffix = background === 'standard' ? '' :
        ['forest','al-52','aa-12'].includes(background) ? '-' + background : model.film
      model.poster = '/wp-content/themes/prioritet-type-07/dist/assets/img/machine/machine-hero' + suffix + '-poster.webp'
      model.video = '/wp-content/themes/prioritet-type-07/assets/video/machine-hero' + suffix + '.mp4'
    }
    link.style.setProperty('--landscape','url("' + model.poster + '")')
    const set = lightSets.get(hero?.split('/').pop())
    if (set) {
      const base = (new URL(window.OFFLINE_ROOT+"wp-content/themes/prioritet-type-07/catalog/lights/",location.href).href) + set
      model.lights = {beacons:base + '.svg', headlights:base + '-headlights.svg'}
    }
    if (model.offer.specs?.length) model.details = model.offer.specs
    cache.set(link,model)
    return model
  }
  return vehicle
})()
