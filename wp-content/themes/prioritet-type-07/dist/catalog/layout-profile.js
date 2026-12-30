import {mountSections} from "./sections.js"

export function createLayoutProfile(root) {
  const find = selector => root.querySelector(selector)
  const dock = mountSections(root, landing)
  const aside = find('.machine-profile__aside')
  const compact = matchMedia('(width <= 56rem), (height < 38rem)')
  const inset = () => dock.dockHeight() + (compact.matches ? 25 : 36)
  // The final section may be shorter than the pinned half of the spread.
  function landing(target, space) {
    if (compact.matches || !aside.parentElement.contains(target)) return space
    const available = aside.parentElement.getBoundingClientRect().bottom - target.getBoundingClientRect().top
    return Math.max(space, Math.min(125,innerHeight * .2) + aside.offsetHeight - available)
  }
  function jump(section) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const top = section === find('#model')
    const alignSection = section.id === 'features' || section.id === 'warranty'
    const target = top ? find('h1') : alignSection ? section : section.querySelector('h2') || section
    target.focus({preventScroll:true})
    const rail = dock.dockHeight()
    const menu = target.getBoundingClientRect().top < inset() ? dock.menuHeight() : 0
    const inside = aside.parentElement.contains(target)
    const space = inside ? landing(target,inset() + menu) : rail + menu + 32
    const offset = alignSection ? -rail - menu : -space - (section === find('#overview') ? 12 : 0)
    const mode = section.id === 'comparison' ? 'compare' : section.id
    history.replaceState(history.state,'',window.offlineCatalogHash().split('/')[0] + (top ? '' : '/' + mode))
    if (top) {
      if (window.lenis) window.lenis.scrollTo(0,{duration:.85,immediate:reduced})
      else window.scrollTo({top:0,behavior:reduced ? 'instant' : 'smooth'})
      return
    }
    if (window.lenis) {
      window.lenis.resize()
      window.lenis.scrollTo(target,{offset,duration:.85,immediate:reduced})
    } else window.scrollTo({top:scrollY+target.getBoundingClientRect().top+offset,behavior:reduced?'instant':'smooth'})
  }
  for (const control of root.querySelectorAll('[data-section]')) {
    control.onclick = () => jump(document.getElementById(control.dataset.section))
  }
  // Retain a visible spec or section when using the picker below the hero.
  function capture() {
    const y = inset()
    if (aside.parentElement.getBoundingClientRect().top > y+12) return null
    const row = [...root.querySelectorAll('[data-field]')].find(el => el.getBoundingClientRect().bottom > y)
    if (row && row.getBoundingClientRect().top < innerHeight*.5) {
      return {field:row.dataset.field,top:row.getBoundingClientRect().top}
    }
    const section = [...root.querySelectorAll('.machine-profile__body section:not([hidden])')]
      .find(el => el.getBoundingClientRect().bottom > y)
    return section ? {section:section.id} : null
  }
  function offset(anchor) {
    if (!anchor) return 0
    const row = anchor.field && [...root.querySelectorAll('[data-field]')].find(el =>
      el.dataset.field.toLowerCase() === anchor.field.toLowerCase())
    const section = anchor.section && document.getElementById(anchor.section)
    const dest = row || (section && !section.hidden ? section : find('#specifications')).querySelector('h2')
    const delta = dest.getBoundingClientRect().top - landing(dest, row ? anchor.top : inset())
    // Scrolling up also reveals the site's header. Keep the matching row below it.
    if (delta < 0 && !compact.matches) return scrollY + dest.getBoundingClientRect().top -
      landing(dest, Math.max(inset()+dock.menuHeight(),row ? anchor.top : 0))
    return scrollY + delta
  }
  return {capture,offset,jump,schedule:dock.schedule,compact}
}
