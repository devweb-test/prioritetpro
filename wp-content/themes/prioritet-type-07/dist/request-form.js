// Контакты и сервис находятся в разметке. Заявки каталога и тендеров
// подключаются при создании формы, в том числе после загрузки подбора на главной.
document.querySelectorAll('form.form:not(.form--request)').forEach(initFormValidation);

function formatPhone(field) {
  const raw = field.value;
  const plus = raw.trimStart().startsWith('+');
  const digits = raw.replace(/\D/g, '');
  const domestic = digits.startsWith('7') || (!plus && digits.startsWith('8'));
  let formatted = (plus ? '+' : '') + digits;
  if (domestic || (!plus && digits.length === 10)) {
    const number = domestic ? digits.slice(1) : digits;
    formatted = domestic && digits[0] === '8' ? '8' : '+7';
    if (number) formatted += ' (' + number.slice(0, 3);
    if (number.length > 3) formatted += ') ' + number.slice(3, 6);
    if (number.length > 6) formatted += '-' + number.slice(6, 8);
    if (number.length > 8) formatted += '-' + number.slice(8);
  }
  if (raw === formatted) return;
  // Правка цифры в середине номера не переносит курсор в конец.
  const tail = raw.slice(field.selectionStart).replace(/\D/g, '').length;
  field.value = formatted;
  let caret = formatted.length;
  for (let left = tail; left && caret; ) {
    if (/\d/.test(formatted[--caret])) left--;
  }
  field.setSelectionRange(caret, caret);
}

function initFormValidation(form) {
  if (form.dataset.prioritetValidated === 'true') return;
  form.dataset.prioritetValidated = 'true';
  const {phone, email, inn} = form.elements;
  const names = form.querySelectorAll('[name="name"], [name="surname"]');
  for (const field of names) {
    field.pattern = String.raw`\p{L}[\p{L}\p{M}]*(?:[ '’\-][\p{L}\p{M}]+)*`;
    field.title = 'Используйте буквы, пробел, апостроф или дефис';
    field.addEventListener('input', event => {
      if (!event.isComposing) field.value = field.value.replace(/[^\p{L}\p{M} '’‑-]/gu, '').replaceAll('‑', '-');
    });
  }
  phone.inputMode = 'tel';
  phone.title = 'Укажите полный номер с кодом страны';
  phone.addEventListener('input', () => formatPhone(phone));
  email.title = 'Укажите адрес в формате name@example.ru';
  email.pattern = String.raw`[^@\s.]+(?:\.[^@\s.]+)*@[^@\s]+\.[a-zA-Z]{2,}`;
  if (inn) {
    inn.pattern = '[0-9]{10}([0-9]{2})?';
    inn.addEventListener('input', () => { inn.value = inn.value.replace(/\D/g, ''); });
  }

  function validate(field) {
    if (field === phone) {
      formatPhone(phone);
      const digits = phone.value.replace(/\D/g, '');
      const domestic = phone.value.startsWith('+7') || phone.value.startsWith('8');
      const valid = domestic ? digits.length === 11 : /^[1-9]\d{9,14}$/.test(digits);
      phone.setCustomValidity(phone.value && !valid ? phone.title : '');
    }
    const invalid = !field.validity.valid;
    field.classList.toggle('is-invalid', invalid);
    field.setAttribute('aria-invalid', String(invalid));
    return !invalid;
  }

  form.noValidate = true;
  form.addEventListener('focusout', ({target}) => {
    if (!target.matches('input.form__field')) return;
    if (target.name === 'name' || target.name === 'surname') target.value = target.value.trim();
    if (target.value) validate(target);
  });
  form.addEventListener('input', ({target}) => {
    if (target === phone) phone.setCustomValidity('');
    target.classList.remove('is-invalid');
    target.removeAttribute('aria-invalid');
  });
  form.addEventListener('submit', event => {
    let first;
    for (const field of form.querySelectorAll('input, textarea')) {
      if (!field.willValidate) continue;
      if (!validate(field)) first ??= field;
    }
    if (first) {
      event.preventDefault();
      first.focus();
    }
  });
}

export function initRequestForm(form) {
  initFormValidation(form);
  const picker = form.elements.file;
  const confirmation = form.querySelector('.form__confirmation');
  const status = form.querySelector('.form__file-status');
  const button = form.querySelector('button[type="submit"]');

  function resetSubmission() {
    confirmation.hidden = true;
    button.hidden = false;
  }

  picker.addEventListener('change', () => {
    resetSubmission();
    const file = picker.files[0];
    status.hidden = !file;
    status.replaceChildren();
    if (!file) return;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Удалить';
    remove.setAttribute('aria-label','Удалить вложение');
    remove.addEventListener('click', () => {
      picker.value = '';
      picker.dispatchEvent(new Event('change'));
      picker.focus();
    });
    status.append(file.name + ' · ', remove);
  });

  // Статическое превью. Общая валидация формы идёт до этого обработчика.
  form.addEventListener('submit', event => {
    if (event.defaultPrevented) return;
    event.preventDefault();
    if (button.hidden || !form.reportValidity()) return;
    button.hidden = true;
    confirmation.hidden = false;
  });
  form.addEventListener('input', resetSubmission);
  button.disabled = false;
  return resetSubmission;
}
