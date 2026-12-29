import {initDeck,countModels as count} from "./deck.js"
import {initRequests} from "./request.js"
import {initModelComparison,cardActions} from "./compare.js"

const catalog = new URL('/catalog/',new URL(window.OFFLINE_ROOT,location.href).href)

// Home uses the same catalogue, deck and request form. Only import these nodes.
async function homeCatalog() {
  const response = await fetch(catalog)
  if (!response.ok) throw new Error('Каталог недоступен')
  const template = document.createElement('template')
  template.innerHTML = await response.text()
  const source = template.content
  if (!source.querySelector('.catalog-grid__link')) throw new Error('Каталог пуст')
  document.body.append(...source.querySelectorAll('#deck, #deck-model, #deck-result, #request, #compare-models'))
  return source
}

function span(role, text) {
  const node = document.createElement('span')
  node.className = role
  node.textContent = text
  return node
}

function picture(url) {
  const img = new Image()
  img.alt = ''
  img.draggable = false
  img.src = url
  return img
}

function selector(source, deck, opener, request, navigation, models, openComparison) {
  const groups = [...source.querySelectorAll('.catalog-group[data-group]')]
  const brands = new Map([...source.querySelectorAll('button[data-chassis]')].map(node =>
    [node.dataset.chassis,node.getAttribute('aria-label')]))
  const {questions,actions,present,selectAll} = deck
  const {inline} = request
  const answers = questions.querySelector('.machine-deck__answers')
  const back = questions.querySelector('.machine-deck__back')
  const skip = questions.querySelector('.machine-deck__skip')
  const compare = actions.querySelector('[data-compare-results]')
  const path = []
  const selected = new Set()
  const data = model => model.link.parentElement.dataset
  const water = model => Number(data(model).water)
  const category = () => path[0]?.option.key
  const stages = [
    {
      key:'type', title:'Какая техника нужна?', skip:'Пока не знаю',
      options:list => groups.map(group => {
        const key = group.dataset.group
        const matches = list.filter(m => data(m).category.split(' ').includes(key))
        const lead = matches.find(m => m.category === key) || matches[0]
        return {key,matches,label:group.querySelector('.content-block__title').textContent.trim(),image:lead?.thumbnail}
      })
    },
    {
      key:'lift', title:'Какая высота подъёма нужна?', skip:'Любая высота',
      categories:['23'],
      options:list => thresholds(list,m => m.lift,'м','Высота')
    },
    {
      key:'agent', title:'Какой вид тушения нужен?', skip:'Любой вариант',
      categories:['20'],
      options:list => [
        {key:'foam',label:'Пенное тушение',matches:list.filter(m => m.type.includes('пенного'))},
        {key:'powder',label:'Порошковое тушение',matches:list.filter(m => m.type.includes('порошкового'))}
      ].map(o => ({...o,image:o.matches[0]?.thumbnail}))
    },
    {
      key:'pump', title:'Какая подача насоса нужна?', skip:'Любая подача',
      categories:['22'],
      options:list => thresholds(list,m => Number(data(m).pump),'л/с','Подача насоса')
    },
    {
      key:'crew', title:'Сколько мест нужно для расчёта?', skip:'Неважно',
      categories:['21','26'],
      options:list => thresholds(list,m => Number(data(m).crew),'чел.','Расчёт')
    },
    {
      key:'tank', title:'Нужна ли цистерна с водой?', categories:['23'],
      options:list => {
        const capacities = [...new Set(list.map(water).filter(n => n>0))].sort((a,b) => a-b)
        if (!capacities.length) return []
        return [
          {key:'optional',label:'Цистерна не обязательна',matches:list},
          ...capacities.map(value => ({
            key:String(value),label:'Цистерна '+value+' м³',value,unit:'м³',matches:list.filter(m=>water(m)===value)
          }))
        ]
      }
    },
    {
      key:'water', title:'Какой нужен запас воды?', skip:'Любой объём',
      categories:['18'],
      options:list => [
        {key:'small',label:'До 3 м³',value:'3',unit:'м³',prefix:'До',matches:list.filter(m => water(m)>0 && water(m)<=3)},
        {key:'medium',label:'3,1–6 м³',value:'3,1–6',unit:'м³',matches:list.filter(m => water(m)>3 && water(m)<=6)},
        {key:'large',label:'Более 6 м³',value:'6',unit:'м³',prefix:'Более',matches:list.filter(m => water(m)>6)}
      ]
    },
    {
      key:'make', title:'Какое шасси подходит?', skip:'Любое шасси',
      options:list => [...brands].map(([key,label]) => {
        const matches = list.filter(m => m.make === key)
        return {key,label,matches,logo:matches[0]?.logo,image:matches[0]?.thumbnail}
      })
    },
    {
      key:'when', title:'Когда нужна техника?',
      options:list => [
        {key:'stock',label:'Только в наличии',matches:list.filter(m => m.stock)},
        {key:'soon',label:'В ближайшие три месяца',matches:list.filter(m =>
          m.stock || (Number(m.offer.delivery)>0 && Number(m.offer.delivery)<=90))},
        {key:'tender',label:'Планируется тендер',matches:list},
        {key:'later',label:'Изучаю варианты',matches:list}
      ]
    }
  ]

  // Only offer thresholds present in the selected class. A greater reach or
  // capacity still satisfies a minimum. Unknown values never satisfy a threshold.
  function thresholds(list,read,unit,label) {
    return [...new Set(list.map(read).filter(n => n>0))].sort((a,b) => a-b).map(value => ({
      key:String(value),label:label+' от '+value+' '+unit,prefix:'От',value,unit,
      matches:list.filter(m => read(m)>=value)
    }))
  }
  function choice(option,stage) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'machine-deck__answer'
    const {label,image,logo,value,prefix,matches} = option
    if (image) button.append(picture(image))
    if (logo) {
      const mark = span('machine-deck__mark','')
      mark.style.setProperty('--logo','url("'+logo+'")')
      button.append(mark)
    } else if (value) {
      const reading = span('metric-value',value)
      if (prefix) reading.prepend(span('metric-unit',prefix+' '))
      reading.append(span('metric-unit',' '+option.unit))
      button.append(reading)
    } else button.append(span('name',label))
    const showCount = stage.key !== 'when' || ['stock','soon'].includes(option.key)
    if (showCount) button.append(span('caption',count(matches.length)))
    button.setAttribute('aria-label',label + (showCount ? ', '+count(matches.length) : ''))
    button.onclick = () => advance(stage,option)
    return button
  }

  function advance(stage,option,saved) {
    path.push({stage,option})
    show(stages.indexOf(stage)+1,saved)
  }
  function goBack() {
    inline(null)
    show(stages.indexOf(path.pop().stage))
  }
  function start(saved) {
    inline(null)
    path.length = 0
    selected.clear()
    if (saved?.compared && !Object.keys(saved.selection).length) return finish(models,saved)
    show(0,saved)
  }

  function finish(list,saved) {
    const compared = saved?.compared
    if (compared) list = compared.map(key => models.find(model => model.key === key)).filter(Boolean)
    actions.querySelector('.machine-deck__back').hidden = !path.length
    const tender = path.at(-1)?.option.key === 'tender'
    const selection = path.map(x => x.option.label).filter(Boolean).join(' · ') || (compared ? 'Из сравнения' : 'Все модели')
    const heading = compared ? 'Из сравнения' : list.length === 1 ? 'Вам подходит' : 'Вам подходят'
    actions.querySelector('a').hidden = !tender
    for (const m of selected) if (!list.includes(m)) selected.delete(m)
    for (const key of saved?.chosen || []) {
      const match = list.find(m => m.key === key)
      if (match) selected.add(match)
    }
    function update() {
      const chosen = list.length === 1 && !compared ? list : [...selected]
      // Небольшую подборку можно сравнить целиком, не добавляя её в заявку.
      const comparison = list.length < 10 && chosen.length < 2 ? list : chosen
      compare.hidden = comparison.length < 2
      compare.querySelector('span').textContent = '· '+comparison.length
      compare.onclick = compare.hidden ? null : () => openComparison(comparison,'quiz')
      selectAll.firstElementChild.textContent = selected.size === list.length ? 'Снять выбор' : 'Выбрать все'
      const more = chosen.length > 1 ? 'и ещё '+count(chosen.length-1) : ''
      inline({doc:chosen.length ? 'КП' : 'Подбор',models:chosen,more,selection,tender,
        count:chosen.length ? count(chosen.length) : ''})
    }
    selectAll.onclick = () => {
      const check = selected.size < list.length
      if (check) list.forEach(m => selected.add(m))
      else selected.clear()
      // Only neighbouring cards are mounted. New ones read the same Set in deck.offer.
      for (const input of deck.field.querySelectorAll('.machine-deck__offer input')) input.checked = check
      update()
    }
    function visit(model) {
      const selection = Object.fromEntries(path.map(({stage,option}) => [stage.key,option.key || 'any']))
      const chosen = [...selected].map(m=>m.key)
      history.replaceState({...history.state,last:model.key,selection,compared,chosen,draft:request.snapshot()},'')
      const matches = list.map(m => m.key)
      if (navigation) navigation.openSelection(model.key,matches)
      else {
        const fragment = [model.key,'from-selection',matches.join(',')]
        location.assign(new URL('#'+fragment.join('/'),catalog))
      }
    }
    deck.offer = (leaf,model) => {
      if (list.length < 2 && !compared) return
      const offer = document.querySelector('#deck-result').content.firstElementChild.cloneNode(true)
      const input = offer.querySelector('input')
      input.checked = selected.has(model)
      input.setAttribute('aria-label','Добавить в заявку '+model.name+' [ '+model.base+' ]')
      input.onchange = () => {
        if (input.checked) selected.add(model)
        else selected.delete(model)
        update()
      }
      leaf.append(offer)
    }
    update()
    if (saved?.draft) request.restore(saved.draft)
    present(opener,heading,count(list.length),list,visit,saved?.last)
  }

  function show(index,saved) {
    const list = path.at(-1)?.option.matches || models
    const stage = stages[index]
    if (!stage || (path.length && list.length === 1)) return finish(list,saved)
    if (stage.categories && !stage.categories.includes(category())) return show(index+1,saved)
    const options = stage.options(list).filter(o => o.matches.length)
    if (!options.length || (options.length === 1 && options[0].matches.length === list.length)) return show(index+1,saved)
    const key = saved?.selection[stage.key]
    const restored = stage.skip && key === 'any' ? {matches:list} : options.find(o => o.key === key)
    if (restored) return advance(stage,restored,saved)
    const body = document.createElement('div')
    body.className = 'machine-deck__choices'
    body.dataset.stage = stage.key
    body.append(...options.map(option => choice(option,stage)))
    // Move the existing unrestricted answer into the group it belongs to.
    const steps = back.parentElement
    steps.hidden = stage.key === 'type'
    const inGroup = ['type','make','lift'].includes(stage.key)
    if (inGroup) body.append(skip)
    else steps.append(skip)
    skip.classList.toggle('machine-deck__answer',stage.key === 'make')
    answers.replaceChildren(body)
    answers.scrollTop = 0
    back.hidden = !path.length
    skip.hidden = !stage.skip
    skip.textContent = stage.skip || ''
    skip.onclick = () => advance(stage,{matches:list})
    deck.number.textContent = String(path.length+1).padStart(2,'0')
    deck.number.setAttribute('aria-label','Шаг '+(path.length+1))
    const summary = [count(list.length),...path.map(x=>x.option.label).filter(Boolean)].join('  /  ')
    present(opener,stage.title,summary)
  }

  back.onclick = actions.querySelector('.machine-deck__back').onclick = goBack
  actions.querySelector('[data-restart]').onclick = () => start()
  function apply(list,fromQuiz) {
    if (!fromQuiz) path.length = 0
    selected.clear()
    const compared = list.map(model => model.key)
    finish(list,{compared,chosen:compared})
  }
  return {start,apply}
}

export function initSelection(navigation,results) {
  const opener = document.querySelector('[data-select-machine]')
  function mount(source) {
    const models = [...source.querySelectorAll('.catalog-grid__link')].map(catalogVehicle)
    const request = initRequests(document.getElementById('request'),() => navigation?.model)
    const openComparison = initModelComparison(models,(list,quiz) => apply(list,quiz),model => remove(model))
    const {start,apply} = selector(source,initDeck(navigation,results),opener,request,navigation,models,openComparison)
    const {attach,remove} = cardActions(request,openComparison)
    if (navigation) for (const model of models) attach(model.link,model)
    return {start,models,request,openComparison,attach}
  }
  // Одна загрузка на ленту, фильтры, подбор и все формы главной.
  const ready = navigation ? Promise.resolve(mount(document)) : homeCatalog().then(mount)
  async function launch(saved) {
    if (opener.ariaBusy === 'true') return
    opener.ariaBusy = 'true'
    try {
      const {start} = await ready
      start(saved)
    } catch (error) {
      console.error(error)
      if (!navigation) location.assign(new URL('#selection',catalog))
    } finally {
      opener.ariaBusy = 'false'
    }
  }
  opener.addEventListener('click',() => launch())
  function restore() {
    const saved = history.state
    if (!saved?.selection && location.hash !== '#selection') return
    const {selection,compared,chosen,draft,...rest} = saved || {}
    history.replaceState(rest,'',location.hash === '#selection' ? (window.OFFLINE_ROUTE_PATH||window.OFFLINE_ORIGINAL_PATH)+location.search : location.href)
    launch(selection ? saved : undefined)
  }
  addEventListener('pageshow',restore)
  addEventListener('popstate',restore)
  return ready
}
