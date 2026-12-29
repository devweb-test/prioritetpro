// Текст темы и динамических карточек. Не пересоздаём разметку и не трогаем атрибуты.
// Словарь согласован с inc/typograph.php (серверные заголовки и общие компоненты).
(() => {
  const words = new Set('а и в во к ко о об обо от ото с со у на по за из изо до для без при про над под не ни но да или как что из-за из-под перед после между через подо надо безо либо чтобы если чем зато'.split(' '));
  const skip = 'script,style,noscript,template,svg,math,pre,code,kbd,samp,textarea,input,select,option,[contenteditable]:not([contenteditable="false"]),[data-no-typograph],#wpadminbar,.mapboxgl-map';
  const inline = 'a,b,strong,i,em,mark,small,u,s,abbr,span';
  // Группируем только по горизонтальным пробелам. Не убираем авторские переводы строк.
  function format(text) {
    // Сокращение города остаётся с названием. «2026 г. Компания…» — конец предложения.
    const cities = text.replace(/(?<!\S)г\.[ \t]+(?=[А-ЯЁ])/gu,
      (match, offset) => /\d\s+$/.test(text.slice(0, offset)) ? match : 'г.\u00a0');
    return cities.replace(/(?<![^\s«“"(])([а-яё-]+)[ \t]+(?=[\p{L}\p{N}«“"№(])/giu,
      (match, word) => words.has(word.toLowerCase()) ? word + '\u00a0' : match);
  }

  function apply(node) {
    if (!node.parentElement || node.parentElement.closest(skip)) return;
    const value = node.data;
    if (!/[ \t]/.test(value) || !value.trim()) return;
    let next = format(value);
    // «в <strong>компании</strong>» и «<em>и</em> партнёры». Не пересекаем <br>.
    const right = node.nextSibling;
    if (/[ \t]$/.test(next) && right?.matches?.(inline) && right.textContent.trim()) {
      next = format(next + 'Я').slice(0, -1);
    }
    const left = node.previousSibling;
    if (/^[ \t]+\S/.test(next) && left?.matches?.(inline) && words.has(left.textContent.toLowerCase())) {
      next = next.replace(/^[ \t]+/, '\u00a0');
    }
    if (value !== next) node.data = next;
  }

  function scan(root) {
    if (root.nodeType === Node.TEXT_NODE) return apply(root);
    if (root.nodeType !== Node.ELEMENT_NODE || root.closest(skip)) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) apply(walker.currentNode);
  }

  scan(document.body);
  // Счётчики, поиск и подгрузка контента: только изменённые узлы, без повторного обхода страницы.
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') apply(record.target);
      else record.addedNodes.forEach(scan);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
