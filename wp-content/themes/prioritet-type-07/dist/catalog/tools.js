// A self-contained specification sheet. Only the user's Print button opens
// the system dialog. The source is the same record used by the on-page table.
function makeSheet(phone) {
  const dialog = document.createElement('dialog')
  dialog.className = 'machine-sheet'
  dialog.setAttribute('aria-labelledby','sheet-model')
  dialog.setAttribute('data-lenis-prevent','')
  dialog.innerHTML = `
    <button class="dismiss home-search__close" type="button" aria-label="Закрыть">×</button>
    <p class="param"></p>
    <h2 class="h2" id="sheet-model"></h2>
    <img alt="">
    <table aria-label="Технические характеристики"><tbody></tbody></table>
    <footer class="param"></footer>
    <button type="button" class="btn-slant btn-slant--red"><span>Распечатать</span></button>`
  document.body.append(dialog)
  const get = selector => dialog.querySelector(selector)
  get('.dismiss').onclick = () => dialog.close()
  get('.btn-slant').onclick = () => window.print()
  get('footer').textContent = 'Приоритет   ·   ' + phone.textContent.trim() + '   ·   prioritetmiass.ru'
  return model => {
    get('p').textContent = model.type
    get('h2').textContent = model.name + ' [ ' + model.base + ' ]'
    get('img').src = model.hero
    const table = get('tbody')
    table.replaceChildren()
    for (const [label, value] of model.details) {
      const row = table.insertRow()
      const key = document.createElement('th')
      key.scope = 'row'
      key.textContent = label
      row.append(key)
      row.insertCell().textContent = value
    }
    dialog.showModal()
    dialog.scrollTop = 0
  }
}

export function mountTools(root, compact) {
  const get = selector => root.querySelector(selector)
  const aside = get('.machine-profile__aside')
  const docs = get('.machine-docs')
  const section = get('#documents')
  const tab = get('.model-dock [data-section="documents"]')
  const specs = get('#specifications')
  const phone = document.querySelector('.header__phone a[href^="tel:"]')
  const sheet = makeSheet(phone)
  const tools = document.createElement('div')
  tools.className = 'machine-tools'
  tools.setAttribute('role','group')
  tools.setAttribute('aria-label','Действия с моделью')
  tools.innerHTML = `
    <a class="machine-tools__phone"></a>
    <button class="machine-tools__print param" type="button" aria-haspopup="dialog">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M6 2h12v5H6zm-4 6h17l3 3v7h-3v4H5v-4H2zm5 7v5h10v-5zm10-5v2h2v-2z"/></svg>
      Версия для печати
    </button>`
  const [call, print] = tools.children
  call.textContent = phone.textContent.trim()
  call.href = phone.getAttribute('href')
  call.setAttribute('aria-label','Горячая линия · ' + phone.textContent.trim())
  print.setAttribute('aria-label','Версия для печати')

  const list = docs.querySelector('.documentation-list')
  const request = docs.querySelector('[data-doc="ТЗ"]')

  function documents(model) {
    const {document:file,brochure} = model.offer
    const download = get('#manager [download]')
    const source = file || brochure
    const jac = model.key === 'ats-3-0-30-jac-n120-m'
    download.hidden = !source
    if (source) {
      download.href = model.offer.download || source
      download.querySelector('span').textContent = jac ? 'Скачать ТЗ АЦ-3,0-40' : 'Скачать документацию'
    } else download.removeAttribute('href')
    list.replaceChildren()
    const attach = (url,title) => {
      if (!url) return
      const cell = document.createElement('li')
      cell.className = 'documentation-list__cell'
      const link = document.createElement('a')
      link.className = 'documentation-list__item'
      link.href = url
      link.target = '_blank'
      link.rel = 'noopener'
      link.innerHTML = '<span class="file-header-container"><span class="file-type-text"></span></span><span class="file-foot"><span class="file-name"></span></span>'
      link.querySelector('.file-type-text').textContent = url.split('.').pop().toUpperCase()
      link.querySelector('.file-name').textContent = title
      cell.append(link)
      list.append(cell)
    }
    attach(file,jac ? 'ТЗ АЦ-3,0-40 (JAC N120)' : 'Техническая документация')
    attach(brochure,jac ? 'Комплектации и цены АЦ-3,0-40/4' : 'Комплектации и цены')
    list.hidden = !list.childElementCount
  }

  // The dock replaces the side card on narrow or short screens.
  function arrange() {
    const host = compact.matches ? specs : aside
    if (tools.parentElement !== host) host.append(tools)
    if (compact.matches && request.parentElement !== docs) docs.append(request)
    if (!compact.matches && request.parentElement !== tools) tools.prepend(request)
    tab.hidden = section.hidden = list.hidden && !compact.matches
  }
  compact.addEventListener('change', arrange)
  return model => {
    documents(model)
    print.onclick = () => sheet(model)
    arrange()
  }
}
