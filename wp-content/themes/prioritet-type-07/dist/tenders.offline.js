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

  // prioritet-pro/wp-content/themes/prioritet-type-07/dist/tenders.js
  (() => {
    const section = document.querySelector("#form");
    const form = section.querySelector(".form");
    const resetSubmission = initRequestForm(form);
    const title = section.querySelector("#form-title");
    const lead = section.querySelector(".feedback__response");
    const message = form.elements.message;
    const fileLabel = form.querySelector(".form__file span");
    const initial = { title: title.textContent, placeholder: message.placeholder, file: fileLabel.textContent };
    const drafts = /* @__PURE__ */ new Map();
    let registryPrefill = "";
    document.querySelectorAll('a[href="#form"]').forEach((action) => {
      action.addEventListener("click", () => {
        const purpose = form.elements.purpose;
        const next = action.dataset.request || "tender";
        const registry = next === "registry";
        if (next !== purpose.value) {
          drafts.set(purpose.value, message.value);
          message.value = drafts.get(next) || "";
          purpose.value = next;
        }
        title.textContent = registry ? action.textContent.trim() : initial.title;
        lead.hidden = registry;
        message.placeholder = registry ? "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043C\u043E\u0434\u0435\u043B\u044C, \u0448\u0430\u0441\u0441\u0438 \u0438\u043B\u0438 \u043D\u043E\u043C\u0435\u0440 \u0437\u0430\u043F\u0438\u0441\u0438" : initial.placeholder;
        fileLabel.textContent = registry ? "\u041F\u0440\u0438\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u0444\u0430\u0439\u043B" : initial.file;
        if (registry && (!message.value || message.value === registryPrefill)) {
          registryPrefill = document.getElementById("registry-query").value.trim();
          message.value = registryPrefill;
        }
        resetSubmission();
      });
    });
  })();
  (() => {
    const box = document.getElementById("registry");
    const field = box.querySelector("input");
    const status = box.querySelector("[role=status]");
    const table = document.getElementById("registry-results");
    const more = box.querySelector("[data-more]");
    const cards = new Map(Array.from(document.querySelectorAll(".tender-record"), (link) => [link.dataset.record, link]));
    const PAGE = 6;
    const twins = { \u0410: "A", \u0412: "B", \u0415: "E", \u0401: "E", \u041A: "K", \u041C: "M", \u041D: "H", \u041E: "O", \u0420: "P", \u0421: "C", \u0422: "T", \u0423: "Y", \u0425: "X" };
    const words = (text) => text.toUpperCase().replace(/[АВЕЁКМНОРСТУХ]/g, (c) => twins[c]).match(/[A-ZА-Я0-9]+/g) || [];
    const plural = (n) => {
      const a = n % 10, b = n % 100;
      return a === 1 && b !== 11 ? "\u0437\u0430\u043F\u0438\u0441\u044C" : a > 1 && a < 5 && (b < 12 || b > 14) ? "\u0437\u0430\u043F\u0438\u0441\u0438" : "\u0437\u0430\u043F\u0438\u0441\u0435\u0439";
    };
    let records;
    let matches = [];
    async function load() {
      const response = await fetch(new URL(window.OFFLINE_ROOT + "wp-content/themes/prioritet-type-07/tenders/documents/registry-2026-12-28.json", location.href).href);
      if (!response.ok) throw new Error("registry");
      return (await response.json()).map(([number, official, until, model, modification, chassis]) => {
        const alias = cards.get(number)?.dataset.model || "";
        const terms = words([official, model, modification, chassis, alias].join(" "));
        return { number, until, model, modification, chassis, terms };
      });
    }
    function cell(tag, text, label) {
      const el = document.createElement(tag);
      el.textContent = text;
      if (label) el.dataset.label = label;
      return el;
    }
    function result({ number, until, model, modification, chassis }) {
      const row = document.createElement("tr");
      const name = cell("th", model);
      name.scope = "row";
      if (modification && !model.includes(modification)) name.append(cell("span", "\u041C\u043E\u0434\u0438\u0444\u0438\u043A\u0430\u0446\u0438\u044F " + modification));
      const code = cell("td", number, "\u0417\u0430\u043F\u0438\u0441\u044C \u2116");
      code.className = "tender-table__number";
      const original = cards.get(number);
      if (original) {
        const link = cell("a", number);
        link.href = original.href;
        link.target = "_blank";
        link.rel = "noopener";
        code.replaceChildren(link);
      }
      const date = cell("time", until.split("-").reverse().join("."));
      date.dateTime = until;
      const valid = cell("td", "", "\u0414\u0435\u0439\u0441\u0442\u0432\u0443\u0435\u0442 \u0434\u043E");
      valid.append(date);
      row.append(name, cell("td", chassis || "\u2014", "\u0428\u0430\u0441\u0441\u0438"), code, valid);
      return row;
    }
    function showNext(limit) {
      const body = table.tBodies[0];
      const start = body.rows.length;
      body.append(...matches.slice(start, start + limit).map(result));
      more.hidden = body.rows.length >= matches.length;
    }
    more.addEventListener("click", () => showNext(20));
    field.addEventListener("input", async () => {
      const query = field.value;
      const tokens = words(query);
      status.textContent = "";
      table.tBodies[0].replaceChildren();
      table.hidden = more.hidden = true;
      if (!tokens.length) return;
      try {
        records || (records = load());
        const entries = await records;
        if (field.value !== query) return;
        matches = entries.filter(({ number, terms }) => tokens.every((t) => number.startsWith(t) || terms.some((word, i) => word.startsWith(t) || terms[i + 1] && word + terms[i + 1] === t)));
        status.textContent = matches.length ? "\u041D\u0430\u0439\u0434\u0435\u043D\u043E: " + matches.length + " " + plural(matches.length) : "\u0421\u043E\u0432\u043F\u0430\u0434\u0435\u043D\u0438\u0439 \u0432 \u0437\u0430\u043F\u0438\u0441\u044F\u0445 \u0437\u0430\u0432\u043E\u0434\u0430 \u043D\u0435\u0442.";
        table.hidden = !matches.length;
        showNext(PAGE);
      } catch {
        records = null;
        if (field.value === query) status.textContent = "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u0437\u0430\u043F\u0438\u0441\u0438 \u0440\u0435\u0435\u0441\u0442\u0440\u0430.";
      }
    });
  })();
})();
