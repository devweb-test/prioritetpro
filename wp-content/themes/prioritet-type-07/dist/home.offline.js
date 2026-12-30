(() => {
  // prioritet-pro/wp-content/themes/prioritet-type-07/dist/catalog/deck.js
  var plural = new Intl.PluralRules("ru");
  var countModels = (n) => n + " " + { one: "\u043C\u043E\u0434\u0435\u043B\u044C", few: "\u043C\u043E\u0434\u0435\u043B\u0438", many: "\u043C\u043E\u0434\u0435\u043B\u0435\u0439" }[plural.select(n)];
  function initDeck(panorama, results) {
    const dialog = document.querySelector("#deck");
    const field = dialog.querySelector(".machine-deck__field");
    const title = dialog.querySelector("#deck-title");
    const context = dialog.querySelector(".machine-deck__context");
    const selectAll = dialog.querySelector("[data-select-all]");
    const controls = dialog.querySelector(".machine-deck__controls");
    const position = controls.querySelector(".machine-deck__position");
    const questions = dialog.querySelector(".machine-deck__questions");
    const actions = dialog.querySelector(".machine-deck__actions");
    const number = dialog.querySelector(".machine-deck__number");
    let onPick, renderOffer;
    const prev = dialog.querySelector(".machine-deck__prev");
    const next = dialog.querySelector(".machine-deck__next");
    const template = document.querySelector("#deck-model");
    let trigger = panorama?.trigger;
    const scene = document.querySelector(".machine-hero--showroom");
    const slots = /* @__PURE__ */ new Map();
    let center, models, moving = false, drag = null, suppressClick = false;
    let wheelSum = 0, lastWheel = 0, wheelDirection = 0, lockUntil = 0;
    const within = (n) => Math.max(0, Math.min(models.length - 1, n));
    const clamp = (n, limit) => Math.max(-limit, Math.min(limit, n));
    let phase = 0, goal = 0, drive = 0, speed = 0, frame = 0, lastTime = 0, trackTimer, focusCenter = false;
    const motion = panorama?.motionOff || matchMedia("(prefers-reduced-motion: reduce)");
    const reduce = () => motion.matches;
    const pitch = () => field.querySelector(".machine-deck__slot").getBoundingClientRect().width * Number(getComputedStyle(field).getPropertyValue("--step"));
    const edgeLimit = 0.14, edgePullRate = 19, edgeReturnRate = 44;
    const beyondEdge = () => center + phase !== within(center + phase);
    let recoiling = false;
    function fitNames(cards) {
      const lines = cards.flatMap((slot) => [...slot.querySelectorAll(".card__name > span")]);
      if (!lines.length) return;
      for (const line of lines) line.style.removeProperty("--line-fit");
      field.classList.add("is-measuring");
      const range = document.createRange();
      const fits = lines.map((line) => {
        range.selectNodeContents(line);
        const width = range.getBoundingClientRect().width;
        const available = line.getBoundingClientRect().width;
        return available && width > available ? (available - 0.5) / width : 1;
      });
      field.classList.remove("is-measuring");
      lines.forEach((line, i) => {
        if (fits[i] < 1) line.style.setProperty("--line-fit", fits[i]);
      });
    }
    const cardSizes = new ResizeObserver((entries) => fitNames(entries.map((entry) => entry.target)));
    document.fonts.addEventListener("loadingdone", () => fitNames([...slots.values()]));
    function card(model) {
      const slot = template.content.firstElementChild.cloneNode(true);
      slot.style.setProperty("--landscape", model.link.style.getPropertyValue("--landscape"));
      const button = slot.querySelector(".machine-deck__pick");
      const here = !onPick && model === panorama?.model;
      const get = (selector2) => slot.querySelector(selector2);
      button.setAttribute("aria-current", String(here));
      button.setAttribute("aria-label", model.name + " \xB7 " + model.base + (here ? " \xB7 \u041E\u0442\u043A\u0440\u044B\u0442\u0430" : ""));
      get(".machine-deck__face").classList.toggle("card--stock", model.stock);
      get(".card__type").textContent = model.type;
      get(".machine-deck__designation").textContent = model.name;
      get(".machine-deck__chassis").textContent = "[ " + model.base + " ]";
      get("img").src = model.thumbnail;
      const badge = get(".machine-deck__inventory");
      badge.hidden = !model.offer.status;
      badge.textContent = model.offer.status || "";
      badge.classList.toggle("is-order", !model.stock);
      get(".machine-deck__pick-footer span").textContent = here ? "\u0422\u0435\u043A\u0443\u0449\u0430\u044F \u043C\u043E\u0434\u0435\u043B\u044C" : "";
      const params = get(".card__params");
      params.id = "params-" + model.key;
      button.setAttribute("aria-describedby", params.id);
      for (const [value, unit, label] of model.metrics.slice(0, 3)) {
        const row = document.createElement("div");
        const key = document.createElement("dt");
        const reading = document.createElement("dd");
        key.textContent = label + " -";
        reading.textContent = value + (unit && unit !== "\xB0" ? " " : "") + unit;
        row.append(key, reading);
        params.append(row);
      }
      if (onPick && renderOffer) {
        renderOffer(get(".machine-deck__leaf"), model);
      }
      button.addEventListener("click", () => {
        if (suppressClick || moving) return;
        choose(model, slot);
      });
      function preview(e) {
        if (e.pointerType === "mouse" && !drag && !moving && (!frame || Math.abs(speed) < 0.22) && !trackTimer) {
          highlight(Number(slot.dataset.offset) ? slot : null);
        }
      }
      button.addEventListener("pointerenter", preview);
      button.addEventListener("pointermove", preview);
      slot.addEventListener("pointerleave", () => {
        if (!moving && slot.classList.contains("raised")) highlight(null);
      });
      return slot;
    }
    function highlight(slot) {
      for (const node of slots.values()) node.classList.toggle("raised", node === slot);
    }
    function arrange() {
      const followFocus = focusCenter || field.contains(document.activeElement);
      const total = models.length;
      const first = Math.max(0, center - 3);
      const last = Math.min(total - 1, center + 3);
      for (const [index, slot] of slots) {
        if (index >= first && index <= last) continue;
        cardSizes.unobserve(slot);
        slot.remove();
        slots.delete(index);
      }
      for (let index = first; index <= last; index++) {
        const offset = index - center;
        let slot = slots.get(index);
        if (!slot) {
          slot = card(models[index]);
          slots.set(index, slot);
          field.insertBefore(slot, slots.get(index + 1) || null);
          cardSizes.observe(slot);
        }
        slot.dataset.offset = offset;
        slot.style.setProperty("--distance", Math.abs(offset));
        for (const control of slot.querySelectorAll("button,input")) control.tabIndex = offset ? -1 : 0;
      }
      prev.disabled = center === 0;
      next.disabled = center === total - 1;
      if (followFocus) slots.get(center).querySelector("button").focus({ preventScroll: true });
      const countText = document.createElement("b");
      countText.textContent = String(center + 1).padStart(2, "0");
      position.replaceChildren(countText, " / " + String(total).padStart(2, "0"));
      position.setAttribute("aria-label", center + 1 + " \u0438\u0437 " + total + " \xB7 " + models[center].name + " \xB7 " + models[center].base);
    }
    function slide(slot, distance, extra = 0) {
      const u = Math.abs(distance);
      const clearance = u < 1 ? Math.sign(distance) * 0.066 * (4 * u * (1 - u)) ** 2 : 0;
      const x = distance + clearance;
      slot.style.transform = "translate3d(calc(" + x * 100 + "% * var(--step) + " + extra + "%),0,0)";
      return Math.abs(x);
    }
    function liftAt(x) {
      const r = 0.14;
      if (x >= 1) return 0;
      if (x < r) return 1 - x * x / (2 * r * (1 - r));
      if (x > 1 - r) return (1 - x) ** 2 / (2 * r * (1 - r));
      return (1 - x - r / 2) / (1 - r);
    }
    const rise = (slot, level) => {
      slot.firstElementChild.style.translate = "0 calc(" + -level + " * var(--lift))";
    };
    function paint() {
      const crossed = within(center + Math.round(phase)) - center;
      if (crossed) {
        phase -= crossed;
        goal -= crossed;
        drive -= crossed;
        center += crossed;
        arrange();
      }
      const t = beyondEdge() ? 0 : Math.min(1, Math.abs(phase) * 2);
      field.style.setProperty("--reveal", 1 - t * t * (3 - 2 * t));
      for (const [index, slot] of slots) {
        const d = index - center - phase;
        const x = slide(slot, d);
        rise(slot, liftAt(x));
      }
    }
    function stop() {
      clearTimeout(trackTimer);
      trackTimer = null;
      cancelAnimationFrame(frame);
      frame = 0;
      recoiling = false;
    }
    function pull(distance) {
      const here = center + phase;
      const target = here + distance;
      const edge = within(target);
      const excess = target - edge;
      if (reduce()) phase = edge - center;
      else if (excess * distance > 0) {
        const held = Math.max(0, Math.sign(distance) * (here - edge));
        const remaining = Math.max(0, edgeLimit - held);
        const stretch = remaining * (1 - Math.exp(-0.5 * (Math.abs(excess) - held) / edgeLimit));
        phase = edge - center + Math.sign(distance) * (held + stretch);
      } else phase = target - center;
      paint();
      goal = 0;
      return center + phase - here;
    }
    function pushEdge(delta) {
      if (reduce()) return;
      clearTimeout(trackTimer);
      trackTimer = null;
      highlight(null);
      focusCenter = false;
      const side = Math.sign(delta);
      const maxSpeed = 1.7 * edgePullRate * Math.max(0, edgeLimit - Math.abs(phase));
      const impulse = maxSpeed * (1 - Math.exp(-Math.abs(delta) / edgeLimit));
      speed = side * Math.min(maxSpeed, (recoiling ? side * speed : 0) + impulse);
      drive = goal = 0;
      recoiling = true;
      if (!frame) {
        lastTime = performance.now();
        frame = requestAnimationFrame(settle);
      }
    }
    const omega = 14;
    function settle(now) {
      const dt = Math.max(0, Math.min((now - lastTime) / 1e3, 0.05));
      lastTime = now;
      const returning = phase !== 0 && speed * phase <= 0;
      const rate = recoiling ? returning ? edgeReturnRate : edgePullRate : omega;
      const decay = Math.exp(-rate * dt);
      const error = phase - goal;
      const linear = speed + rate * error;
      const force = (drive - goal) * rate * rate * dt;
      const offset = (error + dt * (linear + force * 0.5)) * decay;
      phase = goal + offset;
      speed = (linear + force) * decay - rate * offset;
      drive = goal + (drive - goal) * decay;
      if (reduce() || Math.abs(offset) < 4e-4 && Math.abs(speed) < 8e-3 && Math.abs(drive - goal) < 4e-4) {
        phase = drive = goal;
        speed = 0;
        frame = 0;
        recoiling = false;
        paint();
        focusCenter = false;
        return;
      }
      paint();
      frame = requestAnimationFrame(settle);
    }
    function snap(to) {
      goal = within(center + to) - center;
      recoiling = !goal && beyondEdge();
      if (frame) return;
      const remaining = goal - phase;
      if (recoiling) {
        drive = 0;
        const room = speed * phase > 0 ? edgeLimit - Math.abs(phase) : Math.abs(phase);
        speed = clamp(speed, edgePullRate * Math.max(0, room));
      } else if (speed * remaining > 0) {
        speed = clamp(speed, omega * Math.abs(remaining));
        drive = phase + clamp(2 * speed / omega, Math.abs(remaining));
      } else {
        drive = phase;
      }
      lastTime = performance.now();
      if (reduce()) settle(lastTime);
      else frame = requestAnimationFrame(settle);
    }
    function turn(step, keyboard = false) {
      if (moving || drag) return;
      clearTimeout(trackTimer);
      trackTimer = null;
      highlight(null);
      focusCenter = keyboard;
      const target = within(center + goal + step) - center;
      if (target !== goal || phase) snap(target);
      else if (keyboard) slots.get(center).querySelector("button").focus({ preventScroll: true });
    }
    function present(opener, heading, summary, list, pick, selected) {
      if (moving) return;
      stop();
      drag = null;
      trigger = opener;
      models = list || [];
      onPick = pick;
      phase = speed = goal = drive = 0;
      lockUntil = wheelSum = lastWheel = wheelDirection = 0;
      focusCenter = suppressClick = false;
      title.textContent = heading;
      context.textContent = summary;
      questions.hidden = !!list;
      field.hidden = !list;
      controls.hidden = models.length < 2;
      dialog.querySelector("#deck-help").hidden = controls.hidden;
      if (controls.hidden) field.removeAttribute("aria-describedby");
      else field.setAttribute("aria-describedby", "deck-help");
      actions.hidden = !pick;
      selectAll.hidden = !pick || models.length < 2;
      number.hidden = !!list;
      dialog.classList.toggle("machine-deck--asking", !list);
      dialog.scrollTop = 0;
      dialog.querySelector(".machine-deck__stage").scrollTop = 0;
      dialog.classList.toggle("machine-deck--matches", !!pick);
      dialog.classList.remove("leaving", "screening", "extracting", "folding");
      cardSizes.disconnect();
      field.replaceChildren();
      slots.clear();
      if (list) {
        center = pick ? Math.max(0, models.findIndex((m) => m.key === selected)) : models.indexOf(panorama.model);
        arrange();
        paint();
      }
      if (!dialog.open) {
        dialog.showModal();
        trigger.setAttribute("aria-expanded", "true");
      }
      if (pick || !list) title.focus({ preventScroll: true });
      else {
        scene.classList.add("is-covered");
        document.dispatchEvent(new Event("hero:cover"));
      }
    }
    function open(opener) {
      if (panorama.models.length < 2 || dialog.open) return;
      const { models: models2, selectionTitle } = panorama;
      const heading = selectionTitle || (results.filtered ? "\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u044B \u043F\u043E\u0438\u0441\u043A\u0430" : "\u0412\u044B\u0431\u043E\u0440 \u043C\u043E\u0434\u0435\u043B\u0438");
      present(opener, heading, selectionTitle ? countModels(models2.length) : results.summary(), models2);
    }
    const transitions = (node, property) => Promise.allSettled(node.getAnimations().filter((a) => !property || a.transitionProperty === property).map((a) => a.finished));
    async function collect(slot) {
      if (reduce()) return;
      slot.classList.add("pressed");
      await transitions(slot.querySelector(".machine-deck__face"), "translate");
      if (!dialog.open || !slot.isConnected) return;
      slot.classList.remove("pressed");
      slot.classList.add("picked");
      highlight(null);
      dialog.classList.add("extracting");
      const offset = Number(slot.dataset.offset);
      rise(slot, offset ? 0.85 : 1.85);
      for (const [index, other] of slots) {
        if (offset * (offset - (index - center)) > 0) {
          slide(other, index - center - phase, -Math.sign(offset) * 12);
        }
      }
      await transitions(dialog.querySelector(".machine-deck__top"), "opacity");
      if (!dialog.open || !slot.isConnected) return;
      dialog.classList.add("folding");
      for (const [index, other] of slots) {
        const inset = other === slot ? 0 : (index - center) * 1.5;
        other.style.transform = "translate3d(" + inset + "%,0,0)";
        rise(other, other === slot ? 1.85 : 1);
      }
      dialog.classList.add("screening");
      await transitions(dialog, "background-color");
    }
    async function choose(model, slot) {
      if (moving || !dialog.open) return;
      moving = true;
      stop();
      if (slot && onPick) {
        await collect(slot);
        if (!dialog.open || !slot.isConnected) return;
        dialog.close();
        onPick(model);
        return;
      }
      if (slot) {
        const [prepared] = await Promise.all([panorama.prepare(model), collect(slot)]);
        if (!dialog.open || !slot.isConnected) return;
        panorama.pick(model, prepared);
      } else if (panorama?.model && window.offlineCatalogHash().endsWith("/deck")) {
        panorama.pick(panorama.model);
      }
      scene?.classList.remove("is-covered");
      document.dispatchEvent(new Event("hero:cover"));
      dialog.classList.add("leaving");
      await transitions(dialog);
      if (!dialog.open) return;
      dialog.close();
      trigger.focus({ preventScroll: true });
    }
    for (const opener of document.querySelectorAll(".machine-picker")) {
      opener.addEventListener("click", () => open(opener));
    }
    dialog.addEventListener("close", () => {
      if (dialog.open) return;
      moving = false;
      stop();
      drag = null;
      dialog.getAnimations().forEach((a) => a.cancel());
      cardSizes.disconnect();
      field.replaceChildren();
      slots.clear();
      trigger.setAttribute("aria-expanded", "false");
      scene?.classList.remove("is-covered");
      document.dispatchEvent(new Event("hero:cover"));
    });
    dialog.querySelector(".machine-deck__close").onclick = () => choose();
    prev.onclick = () => turn(-1);
    next.onclick = () => turn(1);
    dialog.oncancel = (e) => {
      e.preventDefault();
      choose();
    };
    dialog.addEventListener("click", (e) => {
      if (!onPick && !suppressClick && (e.target === dialog || e.target === field)) choose();
    });
    dialog.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || controls.hidden || e.target.closest(".feedback")) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        turn(e.key === "ArrowLeft" ? -1 : 1, true);
      } else if (e.key === "Enter" && e.target.matches(".machine-deck__pick") && focusCenter && frame && slots.has(center + goal)) {
        e.preventDefault();
        choose(models[center + goal], slots.get(center + goal));
      }
    });
    dialog.addEventListener("wheel", (e) => {
      if (onPick && (!field.contains(e.target) || dialog.scrollHeight > dialog.clientHeight && Math.abs(e.deltaY) >= Math.abs(e.deltaX))) return;
      if (e.ctrlKey || moving || drag || controls.hidden) return;
      e.preventDefault();
      const now = performance.now();
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && !e.deltaMode) {
        const delta = e.deltaX / pitch();
        const here = center + phase;
        const end2 = within(here + delta);
        if ((here + delta - end2) * delta > 0) {
          const inside = (end2 - here) * delta > 0 ? end2 - here : 0;
          if (inside) pull(inside);
          pushEdge(delta - inside);
          return;
        }
        stop();
        highlight(null);
        focusCenter = false;
        speed = 0;
        pull(delta);
        if (beyondEdge()) snap(0);
        else trackTimer = setTimeout(() => {
          trackTimer = null;
          snap(0);
        }, 100);
        return;
      }
      const amount = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (!amount) return;
      const direction = Math.sign(amount);
      if (now - lastWheel > 160 || direction !== wheelDirection) {
        wheelSum = 0;
        lockUntil = 0;
      }
      wheelDirection = direction;
      lastWheel = now;
      if (now < lockUntil) return;
      const pixels = amount * (e.deltaMode ? 30 : 1);
      if (!goal && direction * phase >= 0 && within(center + direction) === center) {
        pushEdge(pixels / pitch());
        return;
      }
      wheelSum += pixels;
      if (Math.abs(wheelSum) >= 38) {
        turn(Math.sign(wheelSum));
        lockUntil = now + 310;
        wheelSum = 0;
      }
    }, { passive: false });
    field.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0 || moving || controls.hidden || e.target.closest(".machine-deck__offer")) return;
      suppressClick = false;
      const slot = e.target.closest(".machine-deck__slot");
      drag = { id: e.pointerId, x: e.clientX, last: e.clientX, pitch: pitch(), time: e.timeStamp, slot };
      slot?.classList.add("pressed");
      if (frame || trackTimer) stop();
    });
    field.addEventListener("pointermove", (e) => {
      if (drag?.id !== e.pointerId || moving) return;
      if (Math.abs(e.clientX - drag.x) < 6 && !suppressClick) return;
      if (!suppressClick) {
        drag.slot?.classList.remove("pressed");
        field.setPointerCapture(e.pointerId);
        stop();
        highlight(null);
        focusCenter = false;
        speed = 0;
        suppressClick = true;
      }
      const dt = Math.max(1, e.timeStamp - drag.time);
      const delta = (drag.last - e.clientX) / drag.pitch;
      const travel = pull(delta);
      speed += (clamp(1e3 * travel / dt, 10) - speed) * (1 - Math.exp(-dt / 36));
      drag.last = e.clientX;
      drag.time = e.timeStamp;
    });
    function end(e) {
      if (drag?.id !== e.pointerId) return;
      const elapsed = e.timeStamp - drag.time;
      drag.slot?.classList.remove("pressed");
      drag = null;
      if (moving) return;
      if (!suppressClick) {
        if (phase) snap(0);
        return;
      }
      speed *= e.type === "pointerup" ? Math.exp(-elapsed / 72) : 0;
      const travel = clamp(speed * 0.19, Math.min(2, models.length - 1));
      snap(Math.round(phase + travel));
      setTimeout(() => {
        suppressClick = false;
      }, 100);
    }
    field.addEventListener("pointerup", end);
    field.addEventListener("pointercancel", end);
    field.addEventListener("lostpointercapture", (e) => {
      if (e.target === field) end(e);
    });
    return {
      questions,
      actions,
      present,
      number,
      field,
      selectAll,
      get current() {
        return models[center];
      },
      set offer(fn) {
        renderOffer = fn;
      }
    };
  }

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

  // prioritet-pro/wp-content/themes/prioritet-type-07/dist/catalog/request.js
  function initRequests(dialog, getModel) {
    const form = dialog.querySelector("form");
    const fields = form.elements;
    const title = dialog.querySelector("h2");
    const equipment = dialog.querySelector("[data-configuration]");
    const designation = dialog.querySelector(".machine-model");
    const remaining = dialog.querySelector("[data-more-models]");
    const resetSubmission = initRequestForm(form);
    const drafts = /* @__PURE__ */ new Map();
    let key, paused;
    function selectDraft(next, message = "") {
      if (key === next) return;
      if (key) drafts.set(key, {
        message: fields.message.value,
        file: fields.file.files[0],
        deadline: fields.deadline.value
      });
      key = next;
      const draft = drafts.get(key);
      fields.message.value = draft?.message ?? message;
      fields.deadline.value = draft?.deadline || "";
      setFile(draft?.file);
      fields.personal.checked = fields.policy.checked = false;
    }
    function setFile(file) {
      fields.file.value = "";
      if (file) {
        const transfer = new DataTransfer();
        transfer.items.add(file);
        fields.file.files = transfer.files;
      }
      fields.file.dispatchEvent(new Event("change"));
    }
    const inputs = [...fields].filter((field) => field.name && !["hidden", "file"].includes(field.type));
    function snapshot() {
      const values = {};
      for (const field of inputs) {
        if (field.disabled) continue;
        values[field.name] = field.type === "checkbox" ? field.checked : field.value;
      }
      return { values, file: fields.file.files[0] };
    }
    function restore({ values, file }) {
      for (const field of inputs) {
        if (field.disabled) continue;
        if (field.type === "checkbox") field.checked = values[field.name] === true;
        else field.value = values[field.name] ?? "";
      }
      if (file) setFile(file);
    }
    document.querySelector(".machine-page")?.addEventListener("click", (event) => {
      const opener = event.target.closest("[data-doc]");
      if (opener && !dialog.open) open({ ...opener.dataset, models: [getModel()] });
    });
    function open({ doc, variant, personal, year, models = [], more = "", selection = "", tender = false }) {
      if (dialog.open) return;
      const custom = personal !== void 0;
      const configuration = custom ? "\u0418\u043D\u0434\u0438\u0432\u0438\u0434\u0443\u0430\u043B\u044C\u043D\u0430\u044F \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u044F" : variant || "";
      const quote = doc === "\u041A\u041F";
      const general = doc === "\u041F\u043E\u0434\u0431\u043E\u0440";
      const period = year ? "\u041F\u043B\u0430\u043D\u0438\u0440\u0443\u0435\u043C \u043F\u043E\u0441\u0442\u0430\u0432\u043A\u0443 \u0432 " + year + " \u0433\u043E\u0434\u0443." : "";
      selectDraft(selection ? "\u041F\u043E\u0434\u0431\u043E\u0440|" + selection : [models.map((m) => m.key), doc, configuration, year].join("|"), period);
      title.textContent = general ? "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u043F\u043E\u0434\u0431\u043E\u0440 \u0442\u0435\u0445\u043D\u0438\u043A\u0438" : quote ? selection ? "\u0417\u0430\u043F\u0440\u043E\u0441 \u041A\u041F" : "\u0417\u0430\u043F\u0440\u043E\u0441 \u043A\u043E\u043C\u043C\u0435\u0440\u0447\u0435\u0441\u043A\u043E\u0433\u043E \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u044F" : doc === "\u0422\u0417 \u0434\u043B\u044F \u0442\u0435\u043D\u0434\u0435\u0440\u0430" ? "\u0417\u0430\u043F\u0440\u043E\u0441 \u0442\u0435\u0445\u043D\u0438\u0447\u0435\u0441\u043A\u043E\u0433\u043E \u0437\u0430\u0434\u0430\u043D\u0438\u044F \u0434\u043B\u044F \u0442\u0435\u043D\u0434\u0435\u0440\u0430" : "\u0417\u0430\u043F\u0440\u043E\u0441 \u0442\u0435\u0445\u043D\u0438\u0447\u0435\u0441\u043A\u043E\u0433\u043E \u0437\u0430\u0434\u0430\u043D\u0438\u044F";
      if (year) title.textContent = "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 " + year + " \u0433\u043E\u0434";
      designation.hidden = !models.length;
      designation.parentElement.hidden = !models.length && !general && !configuration;
      designation.replaceChildren();
      const [model] = models;
      if (model) {
        const name = document.createElement("span");
        const base = document.createElement("span");
        name.textContent = model.name;
        base.className = "machine-model__chassis";
        base.textContent = "[ " + model.base + " ]";
        designation.append(name, " ", base);
      }
      remaining.hidden = !more;
      remaining.textContent = more;
      remaining.title = models.slice(1).map((m) => m.name + " [ " + m.base + " ]").join("\n");
      equipment.hidden = !configuration && !general;
      equipment.textContent = selection || (variant ? "\u041A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u044F \xAB" + variant.replaceAll("\xAB", "\u201E").replaceAll("\xBB", "\u201C") + "\xBB" : configuration);
      fields.purpose.value = doc;
      fields.model.value = models.map((m) => m.name).join(" / ");
      fields.chassis.value = models.map((m) => m.base).join(" / ");
      fields.configuration.value = configuration;
      fields.selection.value = selection;
      fields.company.disabled = Boolean(selection);
      fields.company.parentElement.hidden = fields.company.disabled;
      fields.deadline.disabled = !selection || !tender;
      fields.deadline.parentElement.hidden = fields.deadline.disabled;
      fields.message.placeholder = custom ? "\u041A\u0430\u043A\u0430\u044F \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u044F \u0432\u0430\u043C \u043D\u0443\u0436\u043D\u0430?" : general ? "\u0427\u0442\u043E \u0435\u0449\u0451 \u0432\u0430\u0436\u043D\u043E \u0443\u0447\u0435\u0441\u0442\u044C \u043F\u0440\u0438 \u043F\u043E\u0434\u0431\u043E\u0440\u0435?" : quote ? selection ? "\u041A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u044F \u0438 \u0436\u0435\u043B\u0430\u0435\u043C\u044B\u0439 \u0441\u0440\u043E\u043A \u043F\u043E\u0441\u0442\u0430\u0432\u043A\u0438" : models.length ? "\u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u043C\u0430\u0448\u0438\u043D, \u0433\u043E\u0440\u043E\u0434 \u0438 \u0436\u0435\u043B\u0430\u0435\u043C\u044B\u0439 \u0441\u0440\u043E\u043A \u043F\u043E\u0441\u0442\u0430\u0432\u043A\u0438" : "\u041A\u0430\u043A\u0430\u044F \u0442\u0435\u0445\u043D\u0438\u043A\u0430 \u043D\u0443\u0436\u043D\u0430, \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E, \u0433\u043E\u0440\u043E\u0434 \u0438 \u0441\u0440\u043E\u043A \u043F\u043E\u0441\u0442\u0430\u0432\u043A\u0438" : "\u0422\u0440\u0435\u0431\u043E\u0432\u0430\u043D\u0438\u044F \u043A \u0448\u0430\u0441\u0441\u0438, \u043D\u0430\u0434\u0441\u0442\u0440\u043E\u0439\u043A\u0435 \u0438 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u044E";
      for (const field of form.querySelectorAll(".is-invalid")) {
        field.classList.remove("is-invalid");
        field.removeAttribute("aria-invalid");
      }
      resetSubmission();
      if (selection) return;
      if (window.lenis && !window.lenis.isStopped) {
        paused = window.lenis;
        paused.stop();
      }
      dialog.showModal();
      dialog.scrollTop = 0;
    }
    dialog.querySelector(".home-search__close").onclick = () => dialog.close();
    if (!("closedBy" in dialog)) dialog.addEventListener("click", (event) => {
      if (event.target === dialog && event.clientY < dialog.getBoundingClientRect().top) dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (dialog.open) return;
      paused?.start();
      paused = null;
    });
    const panel = document.querySelector(".feedback--selection");
    const body = panel.querySelector(".feedback__body");
    const sheet = selectionSheet(panel, body, form);
    const submit = form.querySelector("[type=submit] span");
    function detach() {
      if (panel.hidden) return;
      sheet.close();
      dialog.append(...body.children);
      panel.hidden = true;
      submit.textContent = "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C";
    }
    panel.closest("dialog").addEventListener("close", detach);
    function inline(options) {
      if (!options) return detach();
      if (panel.hidden) {
        body.append(...dialog.children);
        panel.hidden = false;
        panel.scrollTop = body.scrollTop = 0;
        sheet.close();
        submit.textContent = "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0437\u0430\u044F\u0432\u043A\u0443";
      }
      open(options);
      sheet.summary(options.count);
    }
    const api = { open, inline, snapshot, restore };
    window.PrioritetQuoteApi = api;
    return api;
  }
  function selectionSheet(panel, body, form) {
    const deck = panel.closest("dialog");
    const stage = deck.querySelector(".machine-deck__stage");
    const handle = panel.querySelector(".feedback__handle");
    const preview = panel.querySelector(".feedback__preview");
    const label = preview.querySelector("p");
    const send = preview.querySelector("button");
    const submit = form.querySelector("[type=submit]");
    const compact = matchMedia("(width < 60rem), (height < 34rem)");
    let expanded = false, drag, models = 0;
    function summary(n = models) {
      models = n;
      send.hidden = submit.hidden;
      label.textContent = submit.hidden ? form.querySelector(".form__confirmation .name").textContent : n ? "\u0417\u0430\u043F\u0440\u043E\u0441 \u041A\u041F \xB7 " + n : "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u043F\u043E\u0434\u0431\u043E\u0440 \u0442\u0435\u0445\u043D\u0438\u043A\u0438";
    }
    function show(open) {
      expanded = compact.matches && open && !panel.hidden;
      drag = null;
      panel.classList.remove("is-dragging");
      panel.style.removeProperty("--sheet-offset");
      panel.classList.toggle("is-expanded", expanded);
      stage.inert = expanded;
      body.inert = compact.matches && !expanded;
      handle.setAttribute("aria-expanded", String(expanded));
      handle.setAttribute("aria-label", expanded ? "\u0421\u0432\u0435\u0440\u043D\u0443\u0442\u044C \u0437\u0430\u044F\u0432\u043A\u0443" : "\u0420\u0430\u0437\u0432\u0435\u0440\u043D\u0443\u0442\u044C \u0437\u0430\u044F\u0432\u043A\u0443");
      if (!expanded) summary();
    }
    compact.addEventListener("change", () => show(false));
    deck.addEventListener("cancel", (e) => {
      if (!expanded) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      show(false);
      handle.focus({ preventScroll: true });
    }, true);
    send.onclick = () => {
      if (submit.hidden) return;
      form.requestSubmit(submit);
      if (submit.hidden) {
        summary();
        handle.focus({ preventScroll: true });
        return;
      }
      show(true);
      const first = form.querySelector(".is-invalid, :invalid");
      first?.focus({ preventScroll: true });
      first?.scrollIntoView({ block: "center", behavior: "instant" });
    };
    handle.onclick = () => show(!expanded);
    panel.addEventListener("pointerdown", (e) => {
      if (!compact.matches || !e.isPrimary || e.button !== 0 || !(e.target === handle || preview.contains(e.target) && !send.contains(e.target))) return;
      drag = { id: e.pointerId, y: e.clientY, travel: panel.offsetHeight - handle.offsetHeight - preview.offsetHeight };
      panel.setPointerCapture(e.pointerId);
    });
    panel.addEventListener("pointermove", (e) => {
      if (drag?.id !== e.pointerId) return;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dy) < 5) return;
      drag.moved = true;
      panel.classList.add("is-dragging");
      const offset = (expanded ? 0 : drag.travel) + dy;
      panel.style.setProperty("--sheet-offset", Math.max(0, Math.min(drag.travel, offset)) + "px");
    });
    panel.addEventListener("pointerup", (e) => {
      if (drag?.id !== e.pointerId) return;
      const dy = e.clientY - drag.y;
      show(!drag.moved ? !expanded : Math.abs(dy) >= 30 ? dy < 0 : expanded);
      handle.focus({ preventScroll: true });
    });
    panel.addEventListener("lostpointercapture", (e) => {
      if (drag?.id === e.pointerId) show(expanded);
    });
    return { close: () => show(false), summary };
  }

  // prioritet-pro/wp-content/themes/prioritet-type-07/dist/catalog/layout-plates.js
  var trackLight = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");

  // prioritet-pro/wp-content/themes/prioritet-type-07/dist/catalog/compare.js
  function element(tag, value = "", className = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = value;
    return node;
  }
  function differenceFilter(root, matrix) {
    const differences = root.querySelector("[data-differences]");
    differences.onchange = () => {
      for (const group of matrix.querySelectorAll("tbody")) {
        const rows = [...group.querySelectorAll("[data-identical]")];
        for (const row of rows) row.hidden = differences.checked && row.dataset.identical === "true";
        group.hidden = rows.every((row) => row.hidden);
      }
    };
    return differences;
  }
  function initModelComparison(models, apply, removeCard) {
    const dialog = document.getElementById("compare-models");
    const byKey = new Map(models.map((model) => [model.key, model]));
    const matrix = dialog.querySelector(".machine-compare__matrix");
    const differences = differenceFilter(dialog, matrix);
    const controls = element("div", "", "machine-deck__controls machine-deck__controls--compare");
    function arrow(direction, label, step) {
      const button = element("button", "", "machine-deck__" + direction);
      button.type = "button";
      button.setAttribute("aria-label", label);
      button.onclick = () => {
        const column = matrix.querySelector("thead th:nth-child(2)");
        matrix.scrollBy({ left: step * column.getBoundingClientRect().width });
      };
      controls.append(button);
      return button;
    }
    const prev = arrow("prev", "\u041F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0430\u044F \u043C\u043E\u0434\u0435\u043B\u044C", -1);
    const next = arrow("next", "\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0430\u044F \u043C\u043E\u0434\u0435\u043B\u044C", 1);
    function syncControls() {
      const end = matrix.scrollWidth - matrix.clientWidth;
      controls.hidden = end <= 1;
      prev.disabled = matrix.scrollLeft <= 1;
      next.disabled = matrix.scrollLeft >= end - 1;
    }
    matrix.addEventListener("scroll", syncControls, { passive: true });
    new ResizeObserver(syncControls).observe(matrix);
    const submit = dialog.querySelector("[data-apply-comparison]");
    function restore(keepPosition = false) {
      const [route, ids = ""] = window.offlineCatalogHash().slice(1).split("/");
      const list = route === "compare" ? [...new Set(ids.split(","))].map((id) => byKey.get(id)).filter(Boolean) : [];
      if (!list.length) {
        if (dialog.open) dialog.close();
        return;
      }
      const fromQuiz = history.state?.comparison === "quiz";
      submit.onclick = () => {
        const transfer = () => apply(list, fromQuiz);
        if (history.state?.comparison || history.state?.fromSelection) {
          addEventListener("popstate", transfer, { once: true });
          history.back();
        } else {
          close();
          transfer();
        }
      };
      function remove(model) {
        if (!fromQuiz) removeCard(model);
        const index = list.indexOf(model);
        const remaining = list.filter((item) => item !== model);
        if (!remaining.length) return close();
        history.replaceState(history.state, "", "#compare/" + remaining.map((item) => item.key).join(","));
        restore(true);
        matrix.querySelectorAll(".machine-compare__remove")[Math.min(index, remaining.length - 1)].focus({ preventScroll: true });
      }
      renderModelComparison(matrix, list, controls, remove);
      if (!keepPosition) differences.checked = false;
      differences.closest("label").hidden = !matrix.querySelector('[data-identical="true"]') || !matrix.querySelector('[data-identical="false"]');
      if (differences.closest("label").hidden) differences.checked = false;
      differences.onchange();
      if (!dialog.open) dialog.showModal();
      if (!keepPosition) matrix.scrollLeft = matrix.scrollTop = 0;
      syncControls();
    }
    function close() {
      if (history.state?.comparison || history.state?.fromSelection) return history.back();
      history.replaceState(history.state, "", (window.OFFLINE_ROUTE_PATH || window.OFFLINE_ORIGINAL_PATH) + location.search);
      dialog.close();
    }
    dialog.querySelector(".machine-deck__close").onclick = close;
    dialog.oncancel = (event) => {
      event.preventDefault();
      close();
    };
    addEventListener("popstate", () => restore());
    restore();
    return (list, source = "cards") => {
      const keys = list.map((model) => model.key).join(",");
      history.pushState({ ...history.state, comparison: source }, "", "#compare/" + keys);
      restore();
    };
  }
  function comparisonValue(label, value) {
    if (!value) return "";
    const text = value.trim().replace(/\s+/g, " ");
    if (label === "\u0422\u0438\u043F \u0442\u0435\u0445\u043D\u0438\u043A\u0438" && text === "\u0410\u0432\u0442\u043E\u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u043F\u043E\u0436\u0430\u0440\u043D\u0430\u044F") return "\u041F\u043E\u0436\u0430\u0440\u043D\u0430\u044F \u0430\u0432\u0442\u043E\u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430";
    return text.replace(/^(\d+)[.,]0+(?= |$)/, "$1");
  }
  function renderModelComparison(matrix, models, controls, remove) {
    const table = matrix.querySelector("table");
    table.replaceChildren();
    const header = table.createTHead().insertRow();
    const parameters = element("th", "\u041F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B", "name");
    parameters.scope = "col";
    parameters.prepend(controls);
    header.append(parameters);
    for (const model of models) {
      const cell = element("th");
      cell.scope = "col";
      const link = element("a", "", "machine-compare__model");
      link.href = "/catalog/#" + model.key;
      link.target = "_blank";
      link.rel = "noopener";
      link.setAttribute("aria-label", model.name + " [ " + model.base + " ] \u2014 \u043E\u0442\u043A\u0440\u044B\u0442\u044C \u0432 \u043D\u043E\u0432\u043E\u0439 \u0432\u043A\u043B\u0430\u0434\u043A\u0435");
      const image = new Image();
      image.alt = "";
      image.src = model.thumbnail;
      const title = element("span", model.name, "card__name card__name--compact");
      title.append(element("span", "[\xA0" + model.base + "\xA0]"));
      link.append(image, title);
      const discard = element("button", "", "machine-deck__close machine-compare__remove");
      discard.type = "button";
      discard.title = "\u0423\u0431\u0440\u0430\u0442\u044C \u0438\u0437 \u0441\u0440\u0430\u0432\u043D\u0435\u043D\u0438\u044F";
      discard.setAttribute("aria-label", discard.title + " \u2014 " + model.name + " [ " + model.base + " ]");
      discard.onclick = () => remove(model);
      cell.append(discard, link);
      header.append(cell);
    }
    const specs = models.map((m) => {
      const values = /* @__PURE__ */ new Map([["\u0422\u0438\u043F \u0442\u0435\u0445\u043D\u0438\u043A\u0438", m.type], ["\u041F\u043E\u0441\u0442\u0430\u0432\u043A\u0430", m.offer.status]]);
      if (m.offer.price) values.set("\u0421\u0442\u043E\u0438\u043C\u043E\u0441\u0442\u044C", m.offer.price + " \u20BD");
      for (const [value, unit, label] of m.metrics) {
        const field = ["\u0412\u044B\u0441\u043E\u0442\u0430 \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B", "\u0420\u0430\u0431\u043E\u0447\u0430\u044F \u0432\u044B\u0441\u043E\u0442\u0430", "\u0421\u0442\u0440\u0435\u043B\u0430"].includes(label) ? "\u0412\u044B\u0441\u043E\u0442\u0430 \u043F\u043E\u0434\u044A\u0451\u043C\u0430" : label;
        values.set(field, value + (unit && unit !== "\xB0" ? " " : "") + unit);
      }
      return values;
    });
    const body = table.createTBody();
    for (const label of new Set(specs.flatMap((data) => [...data.keys()]))) {
      const values = specs.map((data) => data.get(label));
      const identical = new Set(values.map((value) => comparisonValue(label, value))).size === 1;
      const row = body.insertRow();
      row.dataset.identical = String(identical);
      const name = element("th", label, "param");
      name.scope = "row";
      if (!identical) name.setAttribute("aria-label", label + " \u2014 \u0435\u0441\u0442\u044C \u0440\u0430\u0437\u043B\u0438\u0447\u0438\u044F");
      row.append(name);
      for (const value of values) row.insertCell().textContent = value || "\u2014";
    }
  }
  function cardActions(request, openComparison) {
    const chosen = /* @__PURE__ */ new Map();
    const bar = element("div", "", "card-comparison");
    const show = element("button", "", "button");
    const hide = element("button", "", "machine-deck__close");
    show.type = hide.type = "button";
    show.setAttribute("aria-haspopup", "dialog");
    show.setAttribute("aria-controls", "compare-models");
    show.onclick = () => openComparison([...chosen.keys()]);
    hide.setAttribute("aria-label", "\u0421\u043A\u0440\u044B\u0442\u044C \u043F\u0430\u043D\u0435\u043B\u044C \u0441\u0440\u0430\u0432\u043D\u0435\u043D\u0438\u044F");
    hide.onclick = () => {
      bar.hidden = true;
    };
    bar.hidden = true;
    bar.append(show, hide);
    document.body.append(bar);
    function remove(model) {
      chosen.get(model)?.(false);
    }
    function attach(link, model) {
      const row = element("div", "", "card__actions");
      const name = model.name + " [ " + model.base + " ]";
      const compare = element("button", "", "btn-slant btn-slant--outline btn-slant--compact");
      const quote = element("button", "", "btn-slant btn-slant--red btn-slant--compact");
      compare.type = quote.type = "button";
      const content = element("span");
      content.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
      <path d="M5 20V10m7 10V3m7 17V7"/><path d="m4 12 5 5L20 6"/>
    </svg>`;
      const label = element("span", "\u0412 \u0441\u0440\u0430\u0432\u043D\u0435\u043D\u0438\u0435");
      content.append(label);
      compare.append(content);
      compare.setAttribute("aria-pressed", "false");
      compare.setAttribute("aria-label", "\u0412 \u0441\u0440\u0430\u0432\u043D\u0435\u043D\u0438\u0435 \u2014 " + name);
      compare.onclick = () => toggle(!chosen.has(model));
      function toggle(active) {
        if (active) chosen.set(model, toggle);
        else chosen.delete(model);
        compare.setAttribute("aria-pressed", String(active));
        label.textContent = active ? "\u0414\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E" : "\u0412 \u0441\u0440\u0430\u0432\u043D\u0435\u043D\u0438\u0435";
        show.textContent = "\u0421\u0440\u0430\u0432\u043D\u0438\u0442\u044C \xB7 " + chosen.size;
        bar.hidden = chosen.size < 2;
      }
      quote.append(element("span", "\u041F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u041A\u041F"));
      quote.setAttribute("aria-haspopup", "dialog");
      quote.setAttribute("aria-controls", "request");
      quote.setAttribute("aria-label", "\u041F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u041A\u041F \u2014 " + name);
      quote.onclick = () => request.open({ doc: "\u041A\u041F", models: [model] });
      row.append(compare, quote);
      link.after(row);
    }
    return { attach, remove };
  }

  // prioritet-pro/wp-content/themes/prioritet-type-07/dist/catalog/selection.js
  var catalog = new URL("/catalog/", new URL(window.OFFLINE_ROOT, location.href).href);
  async function homeCatalog() {
    const response = await fetch(catalog);
    if (!response.ok) throw new Error("\u041A\u0430\u0442\u0430\u043B\u043E\u0433 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D");
    const template = document.createElement("template");
    template.innerHTML = await response.text();
    const source = template.content;
    if (!source.querySelector(".catalog-grid__link")) throw new Error("\u041A\u0430\u0442\u0430\u043B\u043E\u0433 \u043F\u0443\u0441\u0442");
    document.body.append(...source.querySelectorAll("#deck, #deck-model, #deck-result, #request, #compare-models"));
    return source;
  }
  function span(role, text) {
    const node = document.createElement("span");
    node.className = role;
    node.textContent = text;
    return node;
  }
  function picture(url) {
    const img = new Image();
    img.alt = "";
    img.draggable = false;
    img.src = url;
    return img;
  }
  function selector(source, deck, opener, request, navigation, models, openComparison) {
    const groups = [...source.querySelectorAll(".catalog-group[data-group]")];
    const brands = new Map([...source.querySelectorAll("button[data-chassis]")].map((node) => [node.dataset.chassis, node.getAttribute("aria-label")]));
    const { questions, actions, present, selectAll } = deck;
    const { inline } = request;
    const answers = questions.querySelector(".machine-deck__answers");
    const back = questions.querySelector(".machine-deck__back");
    const skip = questions.querySelector(".machine-deck__skip");
    const compare = actions.querySelector("[data-compare-results]");
    const path = [];
    const selected = /* @__PURE__ */ new Set();
    const data = (model) => model.link.parentElement.dataset;
    const water = (model) => Number(data(model).water);
    const category = () => path[0]?.option.key;
    const stages = [
      {
        key: "type",
        title: "\u041A\u0430\u043A\u0430\u044F \u0442\u0435\u0445\u043D\u0438\u043A\u0430 \u043D\u0443\u0436\u043D\u0430?",
        skip: "\u041F\u043E\u043A\u0430 \u043D\u0435 \u0437\u043D\u0430\u044E",
        options: (list) => groups.map((group) => {
          const key = group.dataset.group;
          const matches = list.filter((m) => data(m).category.split(" ").includes(key));
          const lead = matches.find((m) => m.category === key) || matches[0];
          return { key, matches, label: group.querySelector(".content-block__title").textContent.trim(), image: lead?.thumbnail };
        })
      },
      {
        key: "lift",
        title: "\u041A\u0430\u043A\u0430\u044F \u0432\u044B\u0441\u043E\u0442\u0430 \u043F\u043E\u0434\u044A\u0451\u043C\u0430 \u043D\u0443\u0436\u043D\u0430?",
        skip: "\u041B\u044E\u0431\u0430\u044F \u0432\u044B\u0441\u043E\u0442\u0430",
        categories: ["23"],
        options: (list) => thresholds(list, (m) => m.lift, "\u043C", "\u0412\u044B\u0441\u043E\u0442\u0430")
      },
      {
        key: "agent",
        title: "\u041A\u0430\u043A\u043E\u0439 \u0432\u0438\u0434 \u0442\u0443\u0448\u0435\u043D\u0438\u044F \u043D\u0443\u0436\u0435\u043D?",
        skip: "\u041B\u044E\u0431\u043E\u0439 \u0432\u0430\u0440\u0438\u0430\u043D\u0442",
        categories: ["20"],
        options: (list) => [
          { key: "foam", label: "\u041F\u0435\u043D\u043D\u043E\u0435 \u0442\u0443\u0448\u0435\u043D\u0438\u0435", matches: list.filter((m) => m.type.includes("\u043F\u0435\u043D\u043D\u043E\u0433\u043E")) },
          { key: "powder", label: "\u041F\u043E\u0440\u043E\u0448\u043A\u043E\u0432\u043E\u0435 \u0442\u0443\u0448\u0435\u043D\u0438\u0435", matches: list.filter((m) => m.type.includes("\u043F\u043E\u0440\u043E\u0448\u043A\u043E\u0432\u043E\u0433\u043E")) }
        ].map((o) => ({ ...o, image: o.matches[0]?.thumbnail }))
      },
      {
        key: "pump",
        title: "\u041A\u0430\u043A\u0430\u044F \u043F\u043E\u0434\u0430\u0447\u0430 \u043D\u0430\u0441\u043E\u0441\u0430 \u043D\u0443\u0436\u043D\u0430?",
        skip: "\u041B\u044E\u0431\u0430\u044F \u043F\u043E\u0434\u0430\u0447\u0430",
        categories: ["22"],
        options: (list) => thresholds(list, (m) => Number(data(m).pump), "\u043B/\u0441", "\u041F\u043E\u0434\u0430\u0447\u0430 \u043D\u0430\u0441\u043E\u0441\u0430")
      },
      {
        key: "crew",
        title: "\u0421\u043A\u043E\u043B\u044C\u043A\u043E \u043C\u0435\u0441\u0442 \u043D\u0443\u0436\u043D\u043E \u0434\u043B\u044F \u0440\u0430\u0441\u0447\u0451\u0442\u0430?",
        skip: "\u041D\u0435\u0432\u0430\u0436\u043D\u043E",
        categories: ["21", "26"],
        options: (list) => thresholds(list, (m) => Number(data(m).crew), "\u0447\u0435\u043B.", "\u0420\u0430\u0441\u0447\u0451\u0442")
      },
      {
        key: "tank",
        title: "\u041D\u0443\u0436\u043D\u0430 \u043B\u0438 \u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u0441 \u0432\u043E\u0434\u043E\u0439?",
        categories: ["23"],
        options: (list) => {
          const capacities = [...new Set(list.map(water).filter((n) => n > 0))].sort((a, b) => a - b);
          if (!capacities.length) return [];
          return [
            { key: "optional", label: "\u0426\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u043D\u0435 \u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u0430", matches: list },
            ...capacities.map((value) => ({
              key: String(value),
              label: "\u0426\u0438\u0441\u0442\u0435\u0440\u043D\u0430 " + value + " \u043C\xB3",
              value,
              unit: "\u043C\xB3",
              matches: list.filter((m) => water(m) === value)
            }))
          ];
        }
      },
      {
        key: "water",
        title: "\u041A\u0430\u043A\u043E\u0439 \u043D\u0443\u0436\u0435\u043D \u0437\u0430\u043F\u0430\u0441 \u0432\u043E\u0434\u044B?",
        skip: "\u041B\u044E\u0431\u043E\u0439 \u043E\u0431\u044A\u0451\u043C",
        categories: ["18"],
        options: (list) => [
          { key: "small", label: "\u0414\u043E 3 \u043C\xB3", value: "3", unit: "\u043C\xB3", prefix: "\u0414\u043E", matches: list.filter((m) => water(m) > 0 && water(m) <= 3) },
          { key: "medium", label: "3,1\u20136 \u043C\xB3", value: "3,1\u20136", unit: "\u043C\xB3", matches: list.filter((m) => water(m) > 3 && water(m) <= 6) },
          { key: "large", label: "\u0411\u043E\u043B\u0435\u0435 6 \u043C\xB3", value: "6", unit: "\u043C\xB3", prefix: "\u0411\u043E\u043B\u0435\u0435", matches: list.filter((m) => water(m) > 6) }
        ]
      },
      {
        key: "make",
        title: "\u041A\u0430\u043A\u043E\u0435 \u0448\u0430\u0441\u0441\u0438 \u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442?",
        skip: "\u041B\u044E\u0431\u043E\u0435 \u0448\u0430\u0441\u0441\u0438",
        options: (list) => [...brands].map(([key, label]) => {
          const matches = list.filter((m) => m.make === key);
          return { key, label, matches, logo: matches[0]?.logo, image: matches[0]?.thumbnail };
        })
      },
      {
        key: "when",
        title: "\u041A\u043E\u0433\u0434\u0430 \u043D\u0443\u0436\u043D\u0430 \u0442\u0435\u0445\u043D\u0438\u043A\u0430?",
        options: (list) => [
          { key: "stock", label: "\u0422\u043E\u043B\u044C\u043A\u043E \u0432 \u043D\u0430\u043B\u0438\u0447\u0438\u0438", matches: list.filter((m) => m.stock) },
          { key: "soon", label: "\u0412 \u0431\u043B\u0438\u0436\u0430\u0439\u0448\u0438\u0435 \u0442\u0440\u0438 \u043C\u0435\u0441\u044F\u0446\u0430", matches: list.filter((m) => m.stock || Number(m.offer.delivery) > 0 && Number(m.offer.delivery) <= 90) },
          { key: "tender", label: "\u041F\u043B\u0430\u043D\u0438\u0440\u0443\u0435\u0442\u0441\u044F \u0442\u0435\u043D\u0434\u0435\u0440", matches: list },
          { key: "later", label: "\u0418\u0437\u0443\u0447\u0430\u044E \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B", matches: list }
        ]
      }
    ];
    function thresholds(list, read, unit, label) {
      return [...new Set(list.map(read).filter((n) => n > 0))].sort((a, b) => a - b).map((value) => ({
        key: String(value),
        label: label + " \u043E\u0442 " + value + " " + unit,
        prefix: "\u041E\u0442",
        value,
        unit,
        matches: list.filter((m) => read(m) >= value)
      }));
    }
    function choice(option, stage) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "machine-deck__answer";
      const { label, image, logo, value, prefix, matches } = option;
      if (image) button.append(picture(image));
      if (logo) {
        const mark = span("machine-deck__mark", "");
        mark.style.setProperty("--logo", 'url("' + logo + '")');
        button.append(mark);
      } else if (value) {
        const reading = span("metric-value", value);
        if (prefix) reading.prepend(span("metric-unit", prefix + " "));
        reading.append(span("metric-unit", " " + option.unit));
        button.append(reading);
      } else button.append(span("name", label));
      const showCount = stage.key !== "when" || ["stock", "soon"].includes(option.key);
      if (showCount) button.append(span("caption", countModels(matches.length)));
      button.setAttribute("aria-label", label + (showCount ? ", " + countModels(matches.length) : ""));
      button.onclick = () => advance(stage, option);
      return button;
    }
    function advance(stage, option, saved) {
      path.push({ stage, option });
      show(stages.indexOf(stage) + 1, saved);
    }
    function goBack() {
      inline(null);
      show(stages.indexOf(path.pop().stage));
    }
    function start(saved) {
      inline(null);
      path.length = 0;
      selected.clear();
      if (saved?.compared && !Object.keys(saved.selection).length) return finish(models, saved);
      show(0, saved);
    }
    function finish(list, saved) {
      const compared = saved?.compared;
      if (compared) list = compared.map((key) => models.find((model) => model.key === key)).filter(Boolean);
      actions.querySelector(".machine-deck__back").hidden = !path.length;
      const tender = path.at(-1)?.option.key === "tender";
      const selection = path.map((x) => x.option.label).filter(Boolean).join(" \xB7 ") || (compared ? "\u0418\u0437 \u0441\u0440\u0430\u0432\u043D\u0435\u043D\u0438\u044F" : "\u0412\u0441\u0435 \u043C\u043E\u0434\u0435\u043B\u0438");
      const heading = compared ? "\u0418\u0437 \u0441\u0440\u0430\u0432\u043D\u0435\u043D\u0438\u044F" : list.length === 1 ? "\u0412\u0430\u043C \u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442" : "\u0412\u0430\u043C \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0442";
      actions.querySelector("a").hidden = !tender;
      for (const m of selected) if (!list.includes(m)) selected.delete(m);
      for (const key of saved?.chosen || []) {
        const match2 = list.find((m) => m.key === key);
        if (match2) selected.add(match2);
      }
      function update() {
        const chosen = list.length === 1 && !compared ? list : [...selected];
        const comparison = list.length < 10 && chosen.length < 2 ? list : chosen;
        compare.hidden = comparison.length < 2;
        compare.querySelector("span").textContent = "\xB7 " + comparison.length;
        compare.onclick = compare.hidden ? null : () => openComparison(comparison, "quiz");
        selectAll.firstElementChild.textContent = selected.size === list.length ? "\u0421\u043D\u044F\u0442\u044C \u0432\u044B\u0431\u043E\u0440" : "\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u0432\u0441\u0435";
        const more = chosen.length > 1 ? "\u0438 \u0435\u0449\u0451 " + countModels(chosen.length - 1) : "";
        inline({
          doc: chosen.length ? "\u041A\u041F" : "\u041F\u043E\u0434\u0431\u043E\u0440",
          models: chosen,
          more,
          selection,
          tender,
          count: chosen.length ? countModels(chosen.length) : ""
        });
      }
      selectAll.onclick = () => {
        const check = selected.size < list.length;
        if (check) list.forEach((m) => selected.add(m));
        else selected.clear();
        for (const input of deck.field.querySelectorAll(".machine-deck__offer input")) input.checked = check;
        update();
      };
      function visit(model) {
        const selection2 = Object.fromEntries(path.map(({ stage, option }) => [stage.key, option.key || "any"]));
        const chosen = [...selected].map((m) => m.key);
        history.replaceState({ ...history.state, last: model.key, selection: selection2, compared, chosen, draft: request.snapshot() }, "");
        const matches = list.map((m) => m.key);
        if (navigation) navigation.openSelection(model.key, matches);
        else {
          const fragment = [model.key, "from-selection", matches.join(",")];
          location.assign(new URL("#" + fragment.join("/"), catalog));
        }
      }
      deck.offer = (leaf, model) => {
        if (list.length < 2 && !compared) return;
        const offer = document.querySelector("#deck-result").content.firstElementChild.cloneNode(true);
        const input = offer.querySelector("input");
        input.checked = selected.has(model);
        input.setAttribute("aria-label", "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432 \u0437\u0430\u044F\u0432\u043A\u0443 " + model.name + " [ " + model.base + " ]");
        input.onchange = () => {
          if (input.checked) selected.add(model);
          else selected.delete(model);
          update();
        };
        leaf.append(offer);
      };
      update();
      if (saved?.draft) request.restore(saved.draft);
      present(opener, heading, countModels(list.length), list, visit, saved?.last);
    }
    function show(index, saved) {
      const list = path.at(-1)?.option.matches || models;
      const stage = stages[index];
      if (!stage || path.length && list.length === 1) return finish(list, saved);
      if (stage.categories && !stage.categories.includes(category())) return show(index + 1, saved);
      const options = stage.options(list).filter((o) => o.matches.length);
      if (!options.length || options.length === 1 && options[0].matches.length === list.length) return show(index + 1, saved);
      const key = saved?.selection[stage.key];
      const restored = stage.skip && key === "any" ? { matches: list } : options.find((o) => o.key === key);
      if (restored) return advance(stage, restored, saved);
      const body = document.createElement("div");
      body.className = "machine-deck__choices";
      body.dataset.stage = stage.key;
      body.append(...options.map((option) => choice(option, stage)));
      const steps = back.parentElement;
      steps.hidden = stage.key === "type";
      const inGroup = ["type", "make", "lift"].includes(stage.key);
      if (inGroup) body.append(skip);
      else steps.append(skip);
      skip.classList.toggle("machine-deck__answer", stage.key === "make");
      answers.replaceChildren(body);
      answers.scrollTop = 0;
      back.hidden = !path.length;
      skip.hidden = !stage.skip;
      skip.textContent = stage.skip || "";
      skip.onclick = () => advance(stage, { matches: list });
      deck.number.textContent = String(path.length + 1).padStart(2, "0");
      deck.number.setAttribute("aria-label", "\u0428\u0430\u0433 " + (path.length + 1));
      const summary = [countModels(list.length), ...path.map((x) => x.option.label).filter(Boolean)].join("  /  ");
      present(opener, stage.title, summary);
    }
    back.onclick = actions.querySelector(".machine-deck__back").onclick = goBack;
    actions.querySelector("[data-restart]").onclick = () => start();
    function apply(list, fromQuiz) {
      if (!fromQuiz) path.length = 0;
      selected.clear();
      const compared = list.map((model) => model.key);
      finish(list, { compared, chosen: compared });
    }
    return { start, apply };
  }
  function initSelection(navigation, results) {
    const opener = document.querySelector("[data-select-machine]");
    function mount(source) {
      const models = [...source.querySelectorAll(".catalog-grid__link")].map(catalogVehicle);
      const request = initRequests(document.getElementById("request"), () => navigation?.model);
      const openComparison = initModelComparison(models, (list, quiz) => apply(list, quiz), (model) => remove(model));
      const { start, apply } = selector(source, initDeck(navigation, results), opener, request, navigation, models, openComparison);
      const { attach, remove } = cardActions(request, openComparison);
      if (navigation) for (const model of models) attach(model.link, model);
      return { start, models, request, openComparison, attach };
    }
    const ready2 = navigation ? Promise.resolve(mount(document)) : homeCatalog().then(mount);
    async function launch(saved) {
      if (opener.ariaBusy === "true") return;
      opener.ariaBusy = "true";
      try {
        const { start } = await ready2;
        start(saved);
      } catch (error) {
        console.error(error);
        if (!navigation) location.assign(new URL("#selection", catalog));
      } finally {
        opener.ariaBusy = "false";
      }
    }
    opener.addEventListener("click", () => launch());
    function restore() {
      const saved = history.state;
      if (!saved?.selection && location.hash !== "#selection") return;
      const { selection, compared, chosen, draft, ...rest } = saved || {};
      history.replaceState(rest, "", location.hash === "#selection" ? (window.OFFLINE_ROUTE_PATH || window.OFFLINE_ORIGINAL_PATH) + location.search : location.href);
      launch(selection ? saved : void 0);
    }
    addEventListener("pageshow", restore);
    addEventListener("popstate", restore);
    return ready2;
  }

  // prioritet-pro/wp-content/themes/prioritet-type-07/dist/home.js
  var page = document.querySelector(".home-page");
  var ready = initSelection();
  window.PrioritetCatalogReady = ready;
  var filters = [...page.querySelectorAll(".home-category[data-category]")];
  var match = page.querySelector(".home-match");
  var track = page.querySelector(".home-stock__list");
  var family = page.querySelector("[data-model-family]");
  var catalogURL = new URL(family.pathname, new URL(window.OFFLINE_ROOT, location.href).href);
  var modelLink = page.querySelector(".home-hero__model");
  var plural2 = new Intl.PluralRules("ru");
  var hasCategory = (model, id) => model.link.parentElement.dataset.category.split(/\s+/).includes(id);
  function renderCatalog({ models, attach }) {
    const category = new URL(family.href).searchParams.get("category");
    family.firstElementChild.append(" \xB7 " + models.filter((m) => hasCategory(m, category)).length);
    const stock = models.filter((m) => m.stock);
    track.replaceChildren(...stock.map((model) => {
      const link = document.createElement("a");
      link.className = "home-stock__link";
      link.style.setProperty("--landscape", model.link.style.getPropertyValue("--landscape"));
      link.href = window.offlineProductURL(model.key);
      const card = model.link.querySelector(".card").cloneNode(true);
      card.querySelector(".card__media img").src = model.thumbnail;
      card.classList.add("card--stock");
      const badge = card.querySelector(".card__badge") || document.createElement("span");
      badge.className = "card__badge";
      badge.textContent = model.offer.status || "\u0412 \u043D\u0430\u043B\u0438\u0447\u0438\u0438";
      card.prepend(badge);
      link.append(card);
      const item = document.createElement("div");
      item.append(link);
      attach(link, model);
      return item;
    }));
    const recount = (selected) => {
      match.hidden = !selected.length;
      if (match.hidden) return;
      const categories = selected.filter((key) => key !== "stock");
      const available = selected.includes("stock");
      const list = available ? stock : models;
      const n = list.filter((m) => !categories.length || categories.some((id) => hasCategory(m, id))).length;
      const url = new URL(catalogURL);
      if (available) url.searchParams.set("stock", "1");
      if (categories.length) url.searchParams.set("category", categories.join(","));
      url.hash = "catalog-results";
      match.querySelector("a").href = url;
      match.querySelector(".home-match__num").textContent = n;
      match.querySelector(".home-match__noun").textContent = { one: "\u043C\u0430\u0448\u0438\u043D\u0430", few: "\u043C\u0430\u0448\u0438\u043D\u044B", many: "\u043C\u0430\u0448\u0438\u043D" }[plural2.select(n)];
    };
    const press = (button, active) => {
      button.setAttribute("aria-pressed", String(active));
      button.classList.toggle("is-pressed", active);
    };
    function restoreFilters() {
      const selected = history.state?.homeCategories || [];
      for (const button of filters) press(button, selected.includes(button.dataset.category));
      recount(selected);
    }
    filters.forEach((button) => button.addEventListener("click", () => {
      press(button, button.getAttribute("aria-pressed") !== "true");
      const homeCategories = filters.filter((f) => f.getAttribute("aria-pressed") === "true").map((f) => f.dataset.category);
      history.replaceState({ ...history.state, homeCategories }, "");
      recount(homeCategories);
    }));
    restoreFilters();
    addEventListener("popstate", restoreFilters);
  }
  ready.then(renderCatalog).catch((error) => {
    console.error(error);
    track.closest("section").hidden = true;
    filters.forEach((button) => button.onclick = () => {
      const key = button.dataset.category;
      location.assign("/catalog/?" + (key === "stock" ? "stock=1" : "category=" + key) + "#catalog-results");
    });
  });
  page.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-doc]");
    if (!button) return;
    const { doc, year, forModel } = button.dataset;
    try {
      const { models, request } = await ready;
      const target = new URL(modelLink.href);
      const model = forModel !== void 0 && models.find((m) => m.key === target.hash.slice(1) || new URL(window.offlineProductURL(m.key)).pathname.replace(/index\.html$/, "") === target.pathname.replace(/index\.html$/, ""));
      if (forModel !== void 0 && !model) return location.assign(modelLink.href);
      request.open({ doc, year, models: model ? [model] : [] });
    } catch (error) {
      console.error(error);
      location.assign(forModel !== void 0 ? modelLink.href : "/contacts/");
    }
  });
  (() => {
    const mediaPreference = matchMedia("(prefers-reduced-motion: reduce)");
    if (track) {
      const cards = () => [...track.children];
      const slide = (direction) => {
        const [first, second] = cards();
        if (!second) return;
        const stride = second.offsetLeft - first.offsetLeft;
        const x = track.scrollLeft;
        const limit = track.scrollWidth - track.clientWidth;
        const index = direction < 0 ? Math.ceil((x - 1) / stride) - 1 : Math.floor((x + 1) / stride) + 1;
        track.scrollTo({ left: Math.max(0, Math.min(limit, index * stride)), behavior: mediaPreference.matches ? "instant" : "smooth" });
      };
      track.addEventListener("keydown", (e) => {
        if (e.target !== track || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        if (e.key === "Home" || e.key === "End") track.scrollLeft = e.key === "Home" ? 0 : track.scrollWidth;
        else slide(e.key === "ArrowRight" ? 1 : -1);
      });
      const snapTo = (x) => {
        const pad = parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
        const limit = track.scrollWidth - track.clientWidth;
        const points = cards().map((c) => c.offsetLeft - pad).concat(limit);
        const target = points.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a, 0);
        return Math.max(0, Math.min(limit, target));
      };
      let drag = null;
      let moved = false;
      track.addEventListener("pointerdown", (e) => {
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        drag = { id: e.pointerId, x: e.clientX, left: track.scrollLeft, t: e.timeStamp, v: 0, captured: false };
        moved = false;
      });
      track.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x;
        if (!moved && Math.abs(dx) < 5) return;
        if (!drag.captured) {
          track.setPointerCapture(e.pointerId);
          track.classList.add("is-dragging");
          drag.captured = true;
        }
        moved = true;
        const prev = track.scrollLeft;
        track.scrollLeft = drag.left - dx;
        const dt = Math.max(1, e.timeStamp - drag.t);
        drag.v = 0.8 * ((track.scrollLeft - prev) / dt) + 0.2 * drag.v;
        drag.t = e.timeStamp;
      });
      const release = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const { v, captured } = drag;
        drag = null;
        if (!captured) return;
        track.classList.remove("is-dragging");
        const glide = mediaPreference.matches ? 0 : v * 260;
        const target = snapTo(track.scrollLeft + glide);
        track.classList.add("is-gliding");
        track.scrollTo({ left: target, behavior: mediaPreference.matches ? "instant" : "smooth" });
        const restore = () => {
          track.classList.remove("is-gliding");
        };
        if (mediaPreference.matches || Math.abs(target - track.scrollLeft) < 1) restore();
        else if ("onscrollend" in window) track.addEventListener("scrollend", restore, { once: true });
        else setTimeout(restore, 600);
      };
      track.addEventListener("pointerup", release);
      track.addEventListener("pointercancel", release);
      track.addEventListener("click", (e) => {
        if (moved) {
          e.preventDefault();
          e.stopPropagation();
          moved = false;
        }
      }, true);
      track.addEventListener("dragstart", (e) => e.preventDefault());
    }
    const videos = Array.from(page.querySelectorAll(".home-hero video"));
    const forest = page.querySelector('.home-hero__film[data-scene="0"] video');
    forest.defaultPlaybackRate = forest.playbackRate = 2;
    const visible = /* @__PURE__ */ new Set();
    let paused = mediaPreference.matches;
    function syncVideos() {
      videos.forEach((video) => {
        const scene = video.closest(".home-hero__film");
        const inactive = scene && scene.dataset.scene !== scene.closest(".home-hero").dataset.slide;
        if (paused || !visible.has(video) || document.hidden || inactive || video.closest(".is-covered")) {
          video.pause();
        } else if (video.paused) {
          video.play().catch(() => {
          });
        }
      });
    }
    mediaPreference.addEventListener("change", () => {
      paused = mediaPreference.matches;
      syncVideos();
    });
    document.addEventListener("visibilitychange", syncVideos);
    page.addEventListener("hero:cover", syncVideos);
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target));
      syncVideos();
    }, { threshold: 0.1 });
    videos.forEach((video) => observer.observe(video));
    syncVideos();
  })();
  (() => {
    const hero = document.querySelector(".home-hero");
    const arrows = document.querySelector(".home-hero-cut .slider-arrows");
    const panels = [...hero.querySelectorAll("[data-panel]")];
    const title = hero.querySelector("h1");
    const titleLink = title.querySelector("a");
    const modelTargets = hero.querySelectorAll("[data-krona-link]");
    function syncModelLinks() {
      for (const link of modelTargets) {
        if (hero.dataset.slide === "0") link.href = modelLink.href;
        else link.removeAttribute("href");
      }
    }
    syncModelLinks();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let index = 0;
    function show(step) {
      const focusInPanel = panels[index].contains(document.activeElement) || document.activeElement === titleLink;
      panels[index].hidden = true;
      index = (index + step + panels.length) % panels.length;
      const panel = panels[index];
      panel.hidden = false;
      hero.dataset.slide = panel.dataset.panel;
      const words = panel.dataset.head.split("|");
      syncModelLinks();
      titleLink.firstElementChild.textContent = words[0];
      titleLink.lastElementChild.textContent = words[1];
      arrows.querySelector("b").textContent = String(index + 1).padStart(2, "0");
      hero.dispatchEvent(new CustomEvent("hero:cover", { bubbles: true }));
      if (focusInPanel) panel.querySelector("a,button").focus({ preventScroll: true });
      if (!reduce.matches) {
        title.getAnimations().filter((a) => a.id === "slide-in").forEach((a) => a.cancel());
        title.animate([{ opacity: 0, translate: "0 .55rem" }, { opacity: 1, translate: "0 0" }], {
          id: "slide-in",
          duration: 550,
          easing: "cubic-bezier(.2,.7,.2,1)"
        });
      }
    }
    arrows.querySelectorAll("button").forEach((b) => b.onclick = () => show(Number(b.dataset.step)));
    for (const area of [hero, arrows]) area.addEventListener("keydown", (e) => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      show(e.key === "ArrowRight" ? 1 : -1);
    });
    let origin, moved;
    hero.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      moved = false;
      origin = [e.clientX, e.clientY];
    });
    hero.addEventListener("pointerup", (e) => {
      if (!origin || !e.isPrimary) return;
      const dx = e.clientX - origin[0], dy = e.clientY - origin[1];
      origin = null;
      moved = Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.8;
      if (moved) show(dx < 0 ? 1 : -1);
    });
    hero.addEventListener("pointercancel", () => {
      origin = null;
    });
    hero.addEventListener("click", (e) => {
      if (moved && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    }, true);
  })();
  (() => {
    if (!Reveal.supported) return;
    const wide = window.matchMedia("(min-width: 1025px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    setupReveal();
    function setupReveal() {
      const rowOf = (item) => {
        const row = item.dataset.revealRow;
        return row ? page.querySelectorAll(`[data-reveal-row="${row}"]`) : item;
      };
      page.querySelectorAll(".home-hero [data-reveal]").forEach((item) => item.classList.add("is-shown"));
      page.querySelectorAll("[data-reveal]:not(.home-category):not(.home-hero [data-reveal])").forEach((group) => Reveal.observe(group, { group: rowOf(group) }));
      const grid = page.querySelector(".home-categories__grid");
      if (grid) {
        Reveal.observe(grid, { threshold: 0.2, group: grid.querySelectorAll(".home-category[data-reveal]") });
      }
      page.classList.add("is-reveal-ready");
    }
    const hero = page.querySelector(".home-hero");
    if (!hero) return;
    const layers = [...hero.querySelectorAll("[data-hero-depth]")];
    const fleet = hero.querySelector(".home-hero__stage");
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = hero.getBoundingClientRect();
      const covered = rect.bottom <= 0;
      if (covered !== hero.classList.contains("is-covered")) {
        hero.classList.toggle("is-covered", covered);
        hero.dispatchEvent(new CustomEvent("hero:cover", { bubbles: true }));
      }
      if (covered) return;
      const y = reduce.matches ? 0 : Math.max(0, -rect.top);
      layers.forEach((el) => {
        const depth = wide.matches ? Number(el.dataset.depthWide) : Number(el.dataset.heroDepth);
        el.style.setProperty("--hero-y", (y * (1 - depth)).toFixed(1) + "px");
      });
      fleet.style.setProperty("--hero-scale", wide.matches ? 1 - 0.05 * y / rect.height : 1);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    reduce.addEventListener("change", onScroll);
    window.addEventListener("resize", onScroll);
    update();
  })();
})();
