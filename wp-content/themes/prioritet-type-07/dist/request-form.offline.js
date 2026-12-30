(() => {
  // prioritet-pro/wp-content/themes/prioritet-type-07/dist/request-form.js
  document.querySelectorAll("form.form:not(.form--request)").forEach(initFormValidation);
  function formatPhone(field) {
    const raw = field.value;
    const plus = raw.trimStart().startsWith("+");
    const digits = raw.replace(/\D/g, "");
    const domestic = digits.startsWith("7") || !plus && digits.startsWith("8");
    let formatted = (plus ? "+" : "") + digits;
    if (domestic || !plus && digits.length === 10) {
      const number = domestic ? digits.slice(1) : digits;
      formatted = domestic && digits[0] === "8" ? "8" : "+7";
      if (number) formatted += " (" + number.slice(0, 3);
      if (number.length > 3) formatted += ") " + number.slice(3, 6);
      if (number.length > 6) formatted += "-" + number.slice(6, 8);
      if (number.length > 8) formatted += "-" + number.slice(8);
    }
    if (raw === formatted) return;
    const tail = raw.slice(field.selectionStart).replace(/\D/g, "").length;
    field.value = formatted;
    let caret = formatted.length;
    for (let left = tail; left && caret; ) {
      if (/\d/.test(formatted[--caret])) left--;
    }
    field.setSelectionRange(caret, caret);
  }
  function initFormValidation(form) {
    if (form.dataset.prioritetValidated === "true") return;
    form.dataset.prioritetValidated = "true";
    const { phone, email, inn } = form.elements;
    const names = form.querySelectorAll('[name="name"], [name="surname"]');
    for (const field of names) {
      field.pattern = String.raw`\p{L}[\p{L}\p{M}]*(?:[ '’\-][\p{L}\p{M}]+)*`;
      field.title = "\u0418\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439\u0442\u0435 \u0431\u0443\u043A\u0432\u044B, \u043F\u0440\u043E\u0431\u0435\u043B, \u0430\u043F\u043E\u0441\u0442\u0440\u043E\u0444 \u0438\u043B\u0438 \u0434\u0435\u0444\u0438\u0441";
      field.addEventListener("input", (event) => {
        if (!event.isComposing) field.value = field.value.replace(/[^\p{L}\p{M} '’‑-]/gu, "").replaceAll("\u2011", "-");
      });
    }
    phone.inputMode = "tel";
    phone.title = "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043F\u043E\u043B\u043D\u044B\u0439 \u043D\u043E\u043C\u0435\u0440 \u0441 \u043A\u043E\u0434\u043E\u043C \u0441\u0442\u0440\u0430\u043D\u044B";
    phone.addEventListener("input", () => formatPhone(phone));
    email.title = "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0430\u0434\u0440\u0435\u0441 \u0432 \u0444\u043E\u0440\u043C\u0430\u0442\u0435 name@example.ru";
    email.pattern = String.raw`[^@\s.]+(?:\.[^@\s.]+)*@[^@\s]+\.[a-zA-Z]{2,}`;
    if (inn) {
      inn.pattern = "[0-9]{10}([0-9]{2})?";
      inn.addEventListener("input", () => {
        inn.value = inn.value.replace(/\D/g, "");
      });
    }
    function validate(field) {
      if (field === phone) {
        formatPhone(phone);
        const digits = phone.value.replace(/\D/g, "");
        const domestic = phone.value.startsWith("+7") || phone.value.startsWith("8");
        const valid = domestic ? digits.length === 11 : /^[1-9]\d{9,14}$/.test(digits);
        phone.setCustomValidity(phone.value && !valid ? phone.title : "");
      }
      const invalid = !field.validity.valid;
      field.classList.toggle("is-invalid", invalid);
      field.setAttribute("aria-invalid", String(invalid));
      return !invalid;
    }
    form.noValidate = true;
    form.addEventListener("focusout", ({ target }) => {
      if (!target.matches("input.form__field")) return;
      if (target.name === "name" || target.name === "surname") target.value = target.value.trim();
      if (target.value) validate(target);
    });
    form.addEventListener("input", ({ target }) => {
      if (target === phone) phone.setCustomValidity("");
      target.classList.remove("is-invalid");
      target.removeAttribute("aria-invalid");
    });
    form.addEventListener("submit", (event) => {
      let first;
      for (const field of form.querySelectorAll("input, textarea")) {
        if (!field.willValidate) continue;
        if (!validate(field)) first ?? (first = field);
      }
      if (first) {
        event.preventDefault();
        first.focus();
      }
    });
  }
  function initRequestForm(form) {
    initFormValidation(form);
    const picker = form.elements.file;
    const confirmation = form.querySelector(".form__confirmation");
    const status = form.querySelector(".form__file-status");
    const button = form.querySelector('button[type="submit"]');
    function resetSubmission() {
      confirmation.hidden = true;
      button.hidden = false;
    }
    picker.addEventListener("change", () => {
      resetSubmission();
      const file = picker.files[0];
      status.hidden = !file;
      status.replaceChildren();
      if (!file) return;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "\u0423\u0434\u0430\u043B\u0438\u0442\u044C";
      remove.setAttribute("aria-label", "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435");
      remove.addEventListener("click", () => {
        picker.value = "";
        picker.dispatchEvent(new Event("change"));
        picker.focus();
      });
      status.append(file.name + " \xB7 ", remove);
    });
    form.addEventListener("submit", (event) => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      if (button.hidden || !form.reportValidity()) return;
      button.hidden = true;
      confirmation.hidden = false;
    });
    form.addEventListener("input", resetSubmission);
    button.disabled = false;
    return resetSubmission;
  }
})();
