import {initRequestForm} from "./request-form.js";

(() => {
  const section = document.querySelector('#form');
  const form = section.querySelector('.form');
  const resetSubmission = initRequestForm(form);

  // Один бланк для ТЗ и выписки. При смене цели сохраняем введённый текст.
  const title = section.querySelector('#form-title');
  const lead = section.querySelector('.feedback__response');
  const message = form.elements.message;
  const fileLabel = form.querySelector('.form__file span');
  const initial = {title: title.textContent, placeholder: message.placeholder, file: fileLabel.textContent};
  const drafts = new Map();
  let registryPrefill = '';
  document.querySelectorAll('a[href="#form"]').forEach(action => {
    action.addEventListener('click', () => {
      const purpose = form.elements.purpose;
      const next = action.dataset.request || 'tender';
      const registry = next === 'registry';
      if (next !== purpose.value) {
        drafts.set(purpose.value, message.value);
        message.value = drafts.get(next) || '';
        purpose.value = next;
      }
      title.textContent = registry ? action.textContent.trim() : initial.title;
      lead.hidden = registry;
      message.placeholder = registry ? 'Укажите модель, шасси или номер записи' : initial.placeholder;
      fileLabel.textContent = registry ? 'Прикрепить файл' : initial.file;
      if (registry && (!message.value || message.value === registryPrefill)) {
        registryPrefill = document.getElementById('registry-query').value.trim();
        message.value = registryPrefill;
      }
      resetSubmission();
    });
  });
})();

// Поиск по реестровым наименованиям без автоматического сопоставления с моделями из каталога.
(() => {
  const box = document.getElementById('registry');
  const field = box.querySelector('input');
  const status = box.querySelector('[role=status]');
  const table = document.getElementById('registry-results');
  const more = box.querySelector('[data-more]');
  const cards = new Map(Array.from(document.querySelectorAll('.tender-record'), link =>
    [link.dataset.record, link]));
  const PAGE = 6;
  // В обозначениях смешаны кириллица и латиница: «58819А» и «58819A» должны находиться одинаково.
  const twins = {А:'A',В:'B',Е:'E',Ё:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',У:'Y',Х:'X'};
  const words = text => text.toUpperCase().replace(/[АВЕЁКМНОРСТУХ]/g, c => twins[c]).match(/[A-ZА-Я0-9]+/g) || [];
  const plural = n => {
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? 'запись' : a > 1 && a < 5 && (b < 12 || b > 14) ? 'записи' : 'записей';
  };
  let records;
  let matches = [];

  async function load() {
    const response = await fetch((new URL(window.OFFLINE_ROOT+"wp-content/themes/prioritet-type-07/tenders/documents/registry-2026-12-28.json",location.href).href));
    if (!response.ok) throw new Error('registry');
    // Поиск сохраняет официальное наименование, включая тип. Колонки взяты по тому же номеру записи.
    return (await response.json()).map(([number, official, until, model, modification, chassis]) => {
      const alias = cards.get(number)?.dataset.model || '';
      const terms = words([official, model, modification, chassis, alias].join(' '));
      return {number, until, model, modification, chassis, terms};
    });
  }

  function cell(tag, text, label) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (label) el.dataset.label = label;
    return el;
  }
  function result({number, until, model, modification, chassis}) {
    const row = document.createElement('tr');
    const name = cell('th', model);
    name.scope = 'row';
    if (modification && !model.includes(modification)) name.append(cell('span', 'Модификация ' + modification));
    const code = cell('td', number, 'Запись №');
    code.className = 'tender-table__number';
    const original = cards.get(number);
    if (original) {
      const link = cell('a', number);
      link.href = original.href;
      link.target = '_blank';
      link.rel = 'noopener';
      code.replaceChildren(link);
    }
    const date = cell('time', until.split('-').reverse().join('.'));
    date.dateTime = until;
    const valid = cell('td', '', 'Действует до');
    valid.append(date);
    row.append(name, cell('td', chassis || '—', 'Шасси'), code, valid);
    return row;
  }

  function showNext(limit) {
    const body = table.tBodies[0];
    const start = body.rows.length;
    body.append(...matches.slice(start, start + limit).map(result));
    more.hidden = body.rows.length >= matches.length;
  }

  more.addEventListener('click', () => showNext(20));
  field.addEventListener('input', async () => {
    const query = field.value;
    const tokens = words(query);
    status.textContent = '';
    table.tBodies[0].replaceChildren();
    table.hidden = more.hidden = true;
    if (!tokens.length) return;
    try {
      records ||= load();
      const entries = await records;
      if (field.value !== query) return;
      // АЛ52 и АЛ-52 эквивалентны. N120 не должно совпадать с кодом 5881J120.
      matches = entries.filter(({number, terms}) => tokens.every(t =>
        number.startsWith(t) ||
        terms.some((word, i) => word.startsWith(t) || (terms[i + 1] && word + terms[i + 1] === t))));
      status.textContent = matches.length ? 'Найдено: ' + matches.length + ' ' + plural(matches.length)
        : 'Совпадений в записях завода нет.';
      table.hidden = !matches.length;
      showNext(PAGE);
    } catch {
      records = null;
      if (field.value === query) status.textContent = 'Не удалось загрузить записи реестра.';
    }
  });
})();
