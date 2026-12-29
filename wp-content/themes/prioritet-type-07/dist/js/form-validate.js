const PATTERNS = {
  surname: /^[А-Яа-яЁёA-Za-z][А-Яа-яЁёA-Za-z\s-]+$/,
  name: /^[А-Яа-яЁёA-Za-z][А-Яа-яЁёA-Za-z\s-]+$/,
  phone: /^\+?\d{10,15}$/,
  email: /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/,
  inn: /^(\d{10}|\d{12})$/,
};

const DIGITS_ONLY = ['phone', 'inn'];

function digitsOnly(el) {
  el.addEventListener('input', () => {
    const digits = el.value.replace(/\D/g, '');
    const phone = el.name === 'phone';
    const prefix = phone && el.value.startsWith('+') ? '+' : '';
    el.value = prefix + (phone ? digits.slice(0, 15) : digits);
  });
}

function lettersOnly(el) {
  el.addEventListener('input', () => {
    el.value = el.value.replace(/[^А-Яа-яЁёA-Za-z\s-]/g, '');
  });
}

function isValid(el) {
  if (el.matches(':disabled')) return true;
  const v = el.value.trim();
  if (el.type === 'checkbox') return el.checked;
  if (!v) return !el.required;
  const re = PATTERNS[el.name];
  return (!re || re.test(v)) && el.validity.valid;
}

document.querySelectorAll('form.form').forEach((form) => {
  form.noValidate = true;

  form.querySelectorAll('input, textarea').forEach((el) => {
    if (DIGITS_ONLY.includes(el.name)) { el.setAttribute('inputmode', 'numeric'); digitsOnly(el); }
    if (el.name === 'name' || el.name === 'surname') lettersOnly(el);
    el.setAttribute('autocomplete', el.name === 'phone' ? 'tel' : el.name === 'email' ? 'email' : 'on');
  });

  form.addEventListener('submit', (e) => {
    let first = null;
    form.querySelectorAll('[required], input[name="inn"]').forEach((f) => {
      const bad = !isValid(f);
      f.classList.toggle('is-invalid', bad);
      f.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad && !first) first = f;
    });
    if (first) { e.preventDefault(); first.focus(); }
  });

  const clear = (e) => {
    if (e.target.matches('[required], input[name="inn"]')) {
      e.target.classList.remove('is-invalid');
      e.target.setAttribute('aria-invalid', 'false');
    }
  };
  form.addEventListener('input', clear);
  form.addEventListener('change', clear);
});
