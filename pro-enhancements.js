/* Shared inquiry actions and a capacity selector; no remote submission service. */
(() => {
  'use strict';
  const root = new URL(window.OFFLINE_ROOT || './', location.href);
  const enhancementVersion=new URL(document.currentScript.src).searchParams.get('v')||'1';
  let nativeQuoteReady;
  function loadNativeQuote(){
    if(window.PrioritetOpenQuote)return Promise.resolve();
    if(!nativeQuoteReady)nativeQuoteReady=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=new URL('wp-content/themes/prioritet-type-07/dist/native-quote.offline.js?v='+enhancementVersion,root).href;
      script.onload=resolve;
      script.onerror=()=>{nativeQuoteReady=null;reject(new Error('Не удалось открыть форму КП'));};
      document.head.append(script);
    });
    return nativeQuoteReady;
  }
  const icon = path => '<svg class="pro-icon" aria-hidden="true" viewBox="0 0 24 24">' + path + '</svg>';
  const closeIcon = icon('<path d="m6 6 12 12M6 18 18 6"/>');
  const translations = {
    ru: {call:'Заказать звонок', quote:'Получить КП', introCall:'Оставьте номер телефона — специалист свяжется с вами в рабочее время завода.', introQuote:'Расскажите о нужной технике. Уточним комплектацию и подготовим коммерческое предложение.', name:'Ваше имя', phone:'Телефон', email:'Электронная почта', message:'Задача и пожелания', consent:'Согласен на обработку персональных данных на условиях', policy:'политики конфиденциальности', submit:'Отправить заявку', note:'Откроется почтовая программа. Отправьте подготовленное письмо, чтобы мы получили заявку.', status:'Письмо подготовлено. Отправьте его в почтовой программе. Если она не открылась, напишите на sale@prioritetmiass.ru.', invalid:'Укажите полный номер телефона с кодом страны.', close:'Закрыть форму'},
    en: {call:'Request a call', quote:'Request a quote', introCall:'Leave your phone number. Our specialist will contact you during business hours.', introQuote:'Tell us about the equipment you need. We will discuss the specification and prepare a quotation.', name:'Your name', phone:'Phone', email:'Email', message:'Requirements', consent:'I agree to personal data processing under the', policy:'privacy policy', submit:'Send request', note:'Your email app will open. Send the prepared email to submit your request.', status:'The email is ready. Send it in your email app. If it did not open, contact sale@prioritetmiass.ru.', invalid:'Enter a complete phone number including the country code.', close:'Close form'},
    es: {call:'Solicitar llamada', quote:'Solicitar oferta', introCall:'Deje su teléfono. Un especialista le contactará en horario laboral.', introQuote:'Describa el equipo que necesita. Acordaremos la configuración y prepararemos una oferta.', name:'Su nombre', phone:'Teléfono', email:'Correo electrónico', message:'Requisitos', consent:'Acepto el tratamiento de datos personales según la', policy:'política de privacidad', submit:'Enviar solicitud', note:'Se abrirá su aplicación de correo. Envíe el mensaje preparado para presentar su solicitud.', status:'El correo está preparado. Envíelo desde su aplicación. Si no se abrió, escriba a sale@prioritetmiass.ru.', invalid:'Indique el número completo con código de país.', close:'Cerrar formulario'}
  };
  const language = document.documentElement.lang.slice(0,2);
  const t = translations[language] || translations.ru;
  const policyURL = 'https://prioritetmiass.ru/privacy-policy/';
  function control(label, name, type, required) {
    return '<label class="form__control"><span class="form__label">' + label + (required ? ' *' : '') + '</span><input class="form__field" name="' + name + '" type="' + type + '" autocomplete="' + (type === 'tel' ? 'tel' : name) + '" maxlength="' + (type === 'tel' ? '35' : '150') + '"' + (required ? ' required' : '') + '></label>';
  }
  function formMarkup() {
    return '<form class="pro-inquiry" data-pro-inquiry action="mailto:sale@prioritetmiass.ru" method="post" enctype="text/plain">' +
      '<p class="pro-inquiry__context" data-pro-context hidden></p>' +
      '<div class="pro-inquiry__grid">' + control(t.name,'name','text',false) + control(t.phone,'phone','tel',true) + '</div>' +
      '<div data-pro-extra>' + control(t.email,'email','email',false) + '</div>' +
      '<label class="form__control" data-pro-extra><span class="form__label">' + t.message + '</span><textarea class="form__area" name="message" rows="3" maxlength="3000"></textarea></label>' +
      '<label class="form__check"><input name="consent" type="checkbox" required><span>' + t.consent + ' <a href="' + policyURL + '" target="_blank" rel="noopener">' + t.policy + '</a>.</span></label>' +
      '<button class="btn-slant" type="submit"><span>' + t.submit + '</span></button>' +
      '<p class="pro-inquiry__note">' + t.note + '</p><p class="pro-inquiry__status" role="status" hidden></p></form>';
  }
  let dialog;
  let returnFocus;
  async function openInquiry(mode, context) {
    if(mode==='quote'){
      await loadNativeQuote();
      return window.PrioritetOpenQuote(context);
    }
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'pro-dialog';
      dialog.setAttribute('aria-labelledby','pro-dialog-title');
      dialog.innerHTML = '<button class="pro-dialog__close" type="button" aria-label="' + t.close + '">' + closeIcon + '</button>' +
        '<h2 id="pro-dialog-title"></h2><p class="pro-dialog__intro"></p>' + formMarkup();
      document.body.append(dialog);
      dialog.querySelector('.pro-dialog__close').addEventListener('click',() => dialog.close());
      dialog.addEventListener('click',event => {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
      });
      dialog.addEventListener('close',() => {
        if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
      });
    }
    returnFocus = document.activeElement;
    const form = dialog.querySelector('form');
    form.reset();
    form.elements.phone.setCustomValidity('');
    form.dataset.proMode = mode;
    dialog.querySelector('h2').textContent = mode === 'call' ? t.call : t.quote;
    dialog.querySelector('.pro-dialog__intro').textContent = mode === 'call' ? t.introCall : t.introQuote;
    form.querySelectorAll('[data-pro-extra]').forEach(node => { node.hidden = mode === 'call'; });
    const summary = form.querySelector('[data-pro-context]');
    summary.textContent = context || '';
    summary.hidden = !context;
    form.querySelector('.pro-inquiry__status').hidden = true;
    dialog.showModal();
    form.elements.name.focus({preventScroll:true});
  }
  document.addEventListener('click',event => {
    const button = event.target.closest('[data-pro-request]');
    if (!button) return;
    event.preventDefault();
    // Close the native menu before placing the new inquiry in the top layer.
    const menu = document.getElementById('menu-curtain');
    if (menu?.open) {
      const close = menu.querySelector('.header__burger button');
      if (close) close.click();
      else menu.close();
    }
    const selection = document.querySelector('[data-pro-selection]');
    openInquiry(button.dataset.proRequest, button.dataset.proModel || (button.hasAttribute('data-pro-use-selection') ? selection?.textContent : '')).catch(()=>{
      location.href=new URL('contacts/',root).href;
    });
  });
  // Capture before the snapshot's document-level demo-form handler.
  window.addEventListener('submit',event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.matches('[data-pro-inquiry]')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const phone = form.elements.phone;
    const digits = phone.value.replace(/\D/g,'');
    phone.setCustomValidity(/^[1-9]\d{9,14}$/.test(digits) ? '' : t.invalid);
    if (!form.reportValidity()) return;
    const fields = new FormData(form);
    const mode = form.dataset.proMode || 'quote';
    const context = form.querySelector('[data-pro-context]')?.textContent.trim();
    const lines = [(mode === 'call' ? t.call : t.quote), context, '', t.name + ': ' + (fields.get('name') || '—'), t.phone + ': ' + fields.get('phone')];
    if (mode !== 'call') lines.push(t.email + ': ' + (fields.get('email') || '—'), t.message + ': ' + (fields.get('message') || '—'));
    lines.push('', 'Согласие на обработку персональных данных: дано.', 'Страница: ' + location.href);
    const mailto = 'mailto:sale@prioritetmiass.ru?subject=' + encodeURIComponent(mode === 'call' ? 'Заказать звонок — Приоритет' : 'Коммерческое предложение — Приоритет') + '&body=' + encodeURIComponent(lines.filter(line => line != null).join('\n'));
    form.action = mailto;
    const status = form.querySelector('.pro-inquiry__status');
    status.textContent = t.status;
    status.hidden = false;
    window.location.href = mailto;
  }, true);
  document.addEventListener('input',event => {
    if (event.target.matches('[data-pro-inquiry] input[type=tel]')) event.target.setCustomValidity('');
  });
  const lineup = document.querySelector('[data-pro-lineup]');
  if (!lineup) return;
  const range = lineup.querySelector('[data-pro-range]');
  const volumes = range.dataset.values.split(',').map(Number);
  const cards = [...lineup.querySelectorAll('[data-pro-volume]')];
  const rail = lineup.querySelector('.pro-model-grid');
  const more = lineup.querySelector('[data-pro-more]');
  const mobile = matchMedia('(max-width:743px)');
  let volume = 6, brand = '', shown = 3;
  const format = number => new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1}).format(number);
  const arrows = [...lineup.querySelectorAll('[data-pro-rail]')];
  function syncArrows() {
    arrows.forEach(button => { button.disabled = Number(button.dataset.proRail) < 0 ? rail.scrollLeft <= 2 : rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2; });
  }
  function render() {
    lineup.querySelectorAll('[data-pro-filter-volume]').forEach(button => { button.setAttribute('aria-pressed',String(button.dataset.proFilterVolume === (volume == null ? '' : String(volume)))); });
    lineup.querySelectorAll('[data-pro-filter-brand]').forEach(button => { button.setAttribute('aria-pressed',String(button.dataset.proFilterBrand === brand)); });
    lineup.querySelector('[data-pro-water-value]').textContent = volume == null ? 'Все' : format(volume);
    lineup.querySelector('[data-pro-water-unit]').textContent = volume == null ? 'объёмы' : 'м³';
    lineup.querySelector('.pro-water-metric').classList.toggle('is-any',volume == null);
    range.setAttribute('aria-valuetext',volume == null ? 'Любой объём' : format(volume) + ' м³ воды');
    lineup.querySelector('[data-pro-liters]').textContent = volume == null ? 'Выберите подходящую вместимость' : new Intl.NumberFormat('ru-RU').format(volume * 1000) + ' л воды';
    lineup.querySelector('.pro-tank').style.setProperty('--water-level',(volume == null ? 100 : volume / Math.max(...volumes) * 100) + '%');
    if (volume != null) range.value = volumes.indexOf(volume);
    const matched = cards.filter(card => (volume == null || Number(card.dataset.proVolume) === volume) && (!brand || card.dataset.proBrand === brand));
    cards.forEach(card => { card.hidden = !matched.includes(card) || (!mobile.matches && matched.indexOf(card) >= shown); });
    lineup.querySelector('[data-pro-count]').textContent = matched.length;
    lineup.querySelector('.pro-lineup-empty').hidden = matched.length > 0;
    more.hidden = mobile.matches || matched.length <= shown;
    lineup.querySelector('.pro-rail-controls').hidden = !mobile.matches || matched.length < 2;
    lineup.querySelector('[data-pro-selection]').textContent = 'Автоцистерна: ' + (volume == null ? 'любой объём' : format(volume) + ' м³ воды') + '; шасси: ' + (brand || 'любое') + '.';
    rail.scrollLeft = 0;
    requestAnimationFrame(syncArrows);
  }
  lineup.addEventListener('click',event => {
    const water = event.target.closest('[data-pro-filter-volume]');
    const chassis = event.target.closest('[data-pro-filter-brand]');
    if (water) { volume = water.dataset.proFilterVolume === '' ? null : Number(water.dataset.proFilterVolume); shown = 3; render(); }
    if (chassis) { brand = chassis.dataset.proFilterBrand; shown = 3; render(); }
  });
  range.addEventListener('input',() => { volume = volumes[Number(range.value)]; shown = 3; render(); });
  more.addEventListener('click',() => { shown += 3; render(); });
  arrows.forEach(button => button.addEventListener('click',() => {
    const card = cards.find(card => !card.hidden);
    rail.scrollBy({left:Number(button.dataset.proRail) * ((card?.getBoundingClientRect().width || rail.clientWidth) + 16),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth'});
  }));
  rail.addEventListener('scroll',syncArrows,{passive:true});
  if ('ResizeObserver' in window) new ResizeObserver(syncArrows).observe(rail);
  mobile.addEventListener('change',render);
  render();
})();
