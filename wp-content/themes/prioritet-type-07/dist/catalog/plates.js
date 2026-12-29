import {preparePlates as prepareLayout} from "./layout-plates.js"
export {analyse} from "./layout-plates.js"

// Retain the package matrix as the single source, including the original
// nonbreaking spaces and counts. Use the same roles as the scene's metrics.
export function preparePlates(compact, full) {
  const render = prepareLayout(compact, full)
  const common = compact.querySelector('.machine-packages__common')
  const personal = full.querySelector('[data-personal]')
  const sheet = full.querySelector('[data-sheet]')
  personal.before(sheet)
  personal.classList.remove('btn-slant--red')
  personal.firstElementChild.textContent = 'Запросить КП на\u00a0свою комплектацию'
  sheet.setAttribute('download', '')
  for (const note of [compact.querySelector('[data-offer-note]'), full.querySelector('[data-comparison-note]')]) {
    note.classList.replace('small', 'text')
  }

  return (model, facts, quote) => {
    render(model, facts, quote)
    for (const note of compact.querySelectorAll('.package-plate__note')) note.classList.replace('small', 'param')
    if (!facts?.common.length) return
    const list = common.querySelector('dl')
    common.firstElementChild.id = 'package-common-title'
    list.setAttribute('aria-labelledby', 'package-common-title')
    for (const pair of list.children) {
      const [term, value] = pair.children
      term.className = 'metric-label'
      value.className = 'metric-value'
      const parts = value.textContent.match(/^(\d+(?:[.,×/\s]\d+)*)\s+(.+)$/u)
      if (!parts) continue
      const unit = document.createElement('small')
      unit.className = 'metric-unit'
      unit.textContent = parts[2]
      value.replaceChildren(parts[1], '\u00a0', unit)
    }
  }
}
