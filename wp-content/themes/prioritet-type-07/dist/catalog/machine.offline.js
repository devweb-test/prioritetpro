(() => {
  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/scene.js
  function createScene(page, profile2) {
    const stage = page.querySelector(".machine-hero--showroom");
    const frame = stage.querySelector(".machine-hero__frame");
    const kind = stage.querySelector(".machine-hero__type");
    const readings = stage.querySelector(".machine-hero__readings");
    const video = stage.querySelector("video");
    let truck = stage.querySelector(".machine-hero__vehicle");
    const lights2 = [];
    function clearLights() {
      for (const { image } of lights2) image.remove();
      lights2.length = 0;
    }
    function mountLights(model) {
      clearLights();
      if (!model.lights) return;
      for (const [part, file] of Object.entries(model.lights)) {
        const image = new Image();
        image.className = truck.className + " machine-hero__light machine-hero__light--" + part;
        image.alt = "";
        image.setAttribute("aria-hidden", "true");
        truck.after(image);
        lights2.push({ image, file });
      }
    }
    function startLights() {
      const run = Date.now();
      for (const { image, file } of lights2) {
        image.width = truck.naturalWidth;
        image.height = truck.naturalHeight;
        image.src = file + "?run=" + run;
      }
    }
    const name = stage.querySelector(".machine-hero__model");
    const identity = stage.querySelector(".machine-hero__head");
    const chassis = identity.querySelector(".machine-hero__chassis");
    identity.prepend(kind);
    const drive = document.createElement("span");
    drive.className = "machine-hero__drive";
    chassis.parentElement.after(drive);
    const portrait = page.querySelector("[data-portrait]");
    profile2.onResize = fit;
    const motionOff = matchMedia("(prefers-reduced-motion: reduce)");
    let current;
    function showSpecs(model) {
      const layout = model.metrics.find(([, , label]) => label === "\u041A\u043E\u043B\u0451\u0441\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0443\u043B\u0430");
      const specs = model.details.find(([label]) => /^шасси/i.test(label))?.[1];
      const axle = /\b(\d{1,2})\s*[xх×*]\s*(\d)\b/i;
      const base = Array.from(model.link.querySelectorAll("dt")).find((key) => /^шасси/i.test(key.textContent))?.nextElementSibling?.textContent;
      const value = layout?.[0] || specs?.match(axle)?.[0] || base?.match(axle)?.[0];
      drive.hidden = !value;
      drive.textContent = value?.replace(axle, "$1\xD7$2") || "";
      drive.setAttribute("aria-label", "\u041A\u043E\u043B\u0451\u0441\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0443\u043B\u0430 " + drive.textContent);
      const highlights = model.metrics.filter((metric) => metric !== layout);
      readings.replaceChildren(...highlights.map(([value2, unit, label]) => {
        const pair = document.createElement("div");
        const dt = document.createElement("dt"), dd = document.createElement("dd");
        dt.className = "metric-label";
        dd.className = "metric-value";
        dt.textContent = label;
        dd.textContent = value2;
        if (unit) {
          const small = document.createElement("small");
          small.className = "metric-unit";
          small.textContent = unit;
          dd.append(small);
        }
        pair.append(dt, dd);
        return pair;
      }));
      page.querySelector("#details").replaceChildren(...model.details.map(([label, value2]) => {
        const row = document.createElement("tr");
        row.className = "machine-params__row";
        row.dataset.field = label;
        const key = document.createElement("th");
        key.scope = "row";
        key.textContent = label;
        const reading = document.createElement("td");
        reading.className = "caption";
        reading.textContent = value2;
        row.append(key, reading);
        return row;
      }));
    }
    const silhouettes = /* @__PURE__ */ new Map();
    function silhouette(image) {
      if (!image.complete || !image.naturalWidth) return;
      const src = image.currentSrc || image.src;
      if (silhouettes.has(src)) return silhouettes.get(src);
      const canvas = document.createElement("canvas");
      const w = canvas.width = 320;
      const h = canvas.height = Math.max(1, Math.round(w * image.naturalHeight / image.naturalWidth));
      let pixels;
      try {
        const ctx = canvas.getContext("2d");
        ctx.drawImage(image, 0, 0, w, h);
        pixels = ctx.getImageData(0, 0, w, h).data;
      } catch {
        silhouettes.set(src, null);
        return;
      }
      let count = 0, left = w, right = 0;
      const roof2 = new Float32Array(w);
      const rows = new Uint16Array(h);
      const bottom = new Uint16Array(w);
      for (let x = 0; x < w; x++) {
        for (let y = 0; y < h; y++) {
          const alpha = pixels[4 * (y * w + x) + 3];
          if (alpha >= 170) {
            count++;
            rows[y]++;
            bottom[x] = y + 1;
          }
          if (alpha < 80 || roof2[x]) continue;
          roof2[x] = (h - y) / h;
          left = Math.min(left, x);
          right = x + 1;
        }
      }
      const bodyRow = rows.findIndex((fill) => fill >= (right - left) * 0.4);
      const third = Math.round((right - left) / 3);
      const leftBottom = Math.max(0, ...bottom.subarray(left, left + third));
      const rightBottom = Math.max(0, ...bottom.subarray(right - third, right));
      const shape = count && count < w * h ? {
        body: bodyRow < 0 ? 0 : (h - bodyRow) / h,
        // The far axle can sit much higher in a three-quarter view.
        farInset: (h - (Math.min(leftBottom, rightBottom) || h)) / h,
        area: count / (h * h),
        roof: roof2,
        h,
        mid: (left + right) / 2,
        width: (right - left) / h
      } : null;
      silhouettes.set(src, shape);
      return shape;
    }
    function fitPortrait() {
      const shape = silhouette(portrait);
      const span3 = shape ? shape.width * shape.h / shape.roof.length : 1;
      const centre = shape ? shape.mid / shape.roof.length : 0.5;
      portrait.style.setProperty("--portrait-width", Math.min(112, 90 / span3) + "%");
      portrait.style.setProperty("--portrait-offset", -100 * centre + "%");
    }
    portrait.addEventListener("load", fitPortrait);
    function fitTruck() {
      if (!stage.classList.contains("is-optical")) return;
      const shape = silhouette(truck);
      if (!shape) return;
      const css = getComputedStyle(truck);
      const width = frame.clientWidth;
      const clearance = parseFloat(css.marginBottom);
      const room = frame.clientHeight - clearance;
      const height = Math.min(truck.clientHeight, truck.clientWidth * truck.naturalHeight / truck.naturalWidth);
      if (!height || !width) return;
      const mast = identity.offsetParent;
      const stacked = mast === stage;
      const headX = (stacked ? 0 : mast.offsetLeft) + identity.offsetLeft;
      const headY = (stacked ? 0 : mast.offsetTop) + identity.offsetTop;
      const chassisTop = headY + chassis.parentElement.offsetTop + chassis.offsetTop;
      const chassisBottom = chassisTop + chassis.offsetHeight;
      const mode = stage.dataset.composition;
      const gap = Math.min(30, room * (stacked ? 0.055 : 0.058)) * (mode === "close" ? 0.55 : 1);
      const labelEnd = headX + chassis.offsetWidth + gap;
      const facts = readings.parentElement;
      const statsStart = stacked ? Infinity : mast.offsetLeft + facts.offsetLeft - gap;
      const statsBottom = stacked ? 0 : mast.offsetTop + facts.offsetTop + facts.offsetHeight;
      const camera = parseFloat(css.getPropertyValue("--cam-s")) || 1.08;
      const sideLimit = 0.978 * width / (shape.width * height * camera);
      const cap = Number(css.getPropertyValue("--zoom-cap"));
      const target = Math.min((stacked ? 1.54 : 2.04) * room ** 2, 0.42 * parseFloat(css.maxWidth) ** 2);
      const boom = mode === "boom" && !stacked;
      const auto = Math.min(cap, Math.max(1, Math.sqrt(target / shape.area) / height), sideLimit);
      const byWidth = (fraction) => Math.min(sideLimit, fraction * width / (shape.width * height));
      let desired = auto;
      if (mode === "close") desired = Math.min(sideLimit, auto * 1.14);
      if (boom) desired = Math.min(sideLimit, Math.max(auto, byWidth(0.85)));
      if (mode === "long") desired = byWidth(0.89);
      const dropFor = (scale2) => Math.min(clearance, Math.max(0, scale2 - 1) * height * 0.32);
      const baseline = frame.offsetTop + room;
      const detailLimit = boom ? chassisTop + chassis.offsetHeight * 0.52 : chassisBottom + gap;
      const driveBelow = !drive.hidden && !drive.classList.contains("is-inline");
      const driveEnd = headX + drive.offsetWidth + gap;
      const driveFloor = headY + drive.offsetTop + drive.offsetHeight + gap;
      const textCamera = 1 + (camera - 1) * 0.5;
      function fits(scale2) {
        const size = height * scale2;
        const floor2 = baseline + dropFor(scale2);
        const pixel = size / shape.h;
        if (floor2 - size * shape.body < chassisBottom + gap) return false;
        for (let x = 0; x < shape.roof.length; x++) {
          if (!shape.roof[x]) continue;
          const dx2 = (x + 0.5 - shape.mid) * pixel;
          const reach = shape.roof[x] * size;
          const y = floor2 - reach;
          if (floor2 - reach * textCamera < chassisTop + gap * 0.35) return false;
          const nearLeft = width / 2 + Math.min(dx2, dx2 * camera);
          if (nearLeft < labelEnd && y < detailLimit) return false;
          if (driveBelow && nearLeft < driveEnd && y < driveFloor) return false;
          if (width / 2 + Math.max(dx2, dx2 * camera) > statsStart && y < statsBottom + gap) return false;
        }
        return true;
      }
      let scale = desired;
      if (!fits(scale)) {
        let low = Math.min(0.85, scale), high = scale;
        for (let i = 0; i < 10; i++) {
          const mid = (low + high) / 2;
          if (fits(mid)) low = mid;
          else high = mid;
        }
        scale = low;
      }
      if (mode === "compact") scale = Math.min(scale * 0.92, byWidth(stacked ? 0.86 : 0.74));
      const dx = (shape.roof.length / 2 - shape.mid) * height * scale / shape.h;
      const wheelRoom = (shape.farInset + 0.02 * shape.width) * height * scale + clearance - dropFor(scale);
      frame.style.setProperty("--wheel-room", wheelRoom + "px");
      const floor = shape.farInset * height * scale + clearance - dropFor(scale);
      frame.style.setProperty("--wheel-floor", Math.ceil(floor + 1) + "px");
      for (const layer of frame.querySelectorAll(".machine-hero__vehicle")) {
        layer.style.setProperty("--optical-scale", scale);
        layer.style.setProperty("--optical-position", dx + "px " + dropFor(scale) + "px");
      }
    }
    function fit() {
      if (page.hidden) return;
      drive.classList.remove("is-inline");
      identity.style.removeProperty("--title-scale");
      const limit = parseFloat(getComputedStyle(identity).fontSize);
      let scale = Math.min(1, limit / parseFloat(getComputedStyle(name).fontSize));
      for (const line of [name, chassis]) {
        if (line.scrollWidth > line.clientWidth) scale = Math.min(scale, (line.clientWidth - 1) / line.scrollWidth);
      }
      identity.style.setProperty("--title-scale", String(scale));
      if (["boom", "close", "long"].includes(stage.dataset.composition) && !drive.hidden && identity.offsetParent !== stage) {
        const range = document.createRange();
        range.selectNodeContents(name);
        const left = Math.ceil(range.getBoundingClientRect().width + limit * 0.28);
        if (left + drive.offsetWidth <= identity.clientWidth) {
          const top = name.parentElement.offsetTop + name.offsetTop + (name.offsetHeight - drive.offsetHeight) / 2;
          drive.style.setProperty("--drive-left", left + "px");
          drive.style.setProperty("--drive-top", top + "px");
          drive.classList.add("is-inline");
        }
      }
      fitTruck();
    }
    window.addEventListener("resize", fit);
    document.fonts.ready.then(fit);
    async function prepare(m) {
      const next = new Image();
      next.className = truck.className;
      next.src = m.hero;
      const ready = [next.decode()];
      if (m.poster !== current?.poster) {
        const still = new Image();
        still.src = m.poster;
        ready.push(still.decode());
      }
      await Promise.allSettled(ready);
      silhouette(next);
      return next;
    }
    function render(m, { index = 0, total = 1, selectionTitle, filtered = false, prepared, fromCard = false } = {}) {
      current = m;
      frame.style.removeProperty("--wheel-room");
      stage.dataset.model = m.key;
      stage.dataset.composition = m.link.dataset.composition || "auto";
      stage.dataset.background = m.link.dataset.background || "standard";
      stage.dataset.ground = m.link.dataset.ground || "standard";
      stage.dataset.dimming = m.link.dataset.dimming || "standard";
      frame.style.removeProperty("--wheel-floor");
      stage.dataset.chassisName = m.base;
      stage.classList.toggle("from-card", fromCard);
      stage.classList.toggle("is-optical", m.optical !== false);
      const usePlatform = !m.film || m.key === "al";
      stage.classList.toggle("is-autumn", usePlatform);
      stage.classList.add("is-resetting");
      stage.classList.toggle("is-loading", !prepared && !motionOff.matches);
      video.parentElement.className = usePlatform ? "machine-hero__bg" : "machine-hero__film";
      name.textContent = m.name;
      kind.textContent = m.type;
      profile2.render(m, index, total, filtered, selectionTitle);
      showSpecs(m);
      if (video.dataset.film !== m.video || video.getAttribute("poster") !== m.poster) {
        video.dataset.film = m.video;
        video.poster = m.poster;
        if (m.video) video.src = m.video;
        else {
          video.removeAttribute("src");
          video.load();
        }
      }
      if (prepared) {
        truck.replaceWith(prepared);
        truck = prepared;
      } else {
        truck.style.removeProperty("--optical-scale");
        truck.style.removeProperty("--optical-position");
        truck.src = m.hero;
      }
      truck.alt = m.type + " " + m.name + " \u043D\u0430 \u0448\u0430\u0441\u0441\u0438 " + m.base;
      mountLights(m);
      fit();
      stage.classList.remove("is-resetting");
      if (prepared) {
        startLights();
      } else {
        Promise.allSettled([truck.decode(), document.fonts.ready]).then(() => {
          if (current !== m || page.hidden) return;
          fit();
          stage.classList.remove("is-loading");
          startLights();
        });
      }
      document.dispatchEvent(new Event("hero:cover"));
    }
    function hide() {
      current = null;
      clearLights();
      video.pause();
    }
    return { render, prepare, hide, motionOff };
  }

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/navigation.js
  function connectPreview(page, results2, scene2, profile2) {
    const { vehicle: vehicle2 } = results2;
    const { prepare, motionOff } = scene2;
    const stage = page.querySelector(".machine-hero--showroom");
    const trigger = page.querySelector(".machine-picker");
    const back = page.querySelector(".machine-hero__back");
    const comparison = document.getElementById("compare-models");
    const resume = document.querySelector(".machine-deck__return");
    resume.onclick = () => history.back();
    let models = [], current, previousLink, selectionTitle = "";
    const path = () => (window.OFFLINE_ROUTE_PATH || window.OFFLINE_ORIGINAL_PATH) + results2.search;
    const isPlain = (e) => !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0;
    function returnTab(model) {
      resume.hidden = !history.state?.fromSelection || !model;
      if (!resume.hidden) resume.querySelector("img").src = model.thumbnail;
    }
    function setModel(index, prepared, fromCard = false) {
      current = models[index];
      returnTab(current);
      back.href = path() + (resume.hidden ? "#catalog-results" : "#selection");
      document.title = current.name + " \xB7 " + current.base + " \xB7 \u041F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442";
      scene2.render(current, { index, total: models.length, selectionTitle, filtered: results2.filtered, prepared, fromCard });
    }
    function scroll(y) {
      if (window.lenis) {
        window.lenis.resize();
        window.lenis.scrollTo(y, { immediate: true, force: true });
      } else window.scrollTo({ top: y, behavior: "instant" });
    }
    function view(showMachine2) {
      results2.page.hidden = results2.heading.hidden = showMachine2;
      if (!showMachine2) resume.hidden = true;
      page.hidden = !showMachine2;
      document.documentElement.classList.toggle("viewing-machine", showMachine2);
      window.dispatchEvent(new Event("resize"));
    }
    function showMachine(index, prepared, offset = 0) {
      view(true);
      scroll(0);
      stage.style.setProperty("--hero-y", "0");
      stage.style.setProperty("--cut-x", offset + "px");
      setModel(index, prepared, !!prepared);
      if (prepared) {
        document.querySelector(".site-logo + .header")?.animate(
          [{ opacity: 0 }, { opacity: 0, offset: 0.46 }, { opacity: 1 }],
          { duration: 480, easing: "ease-out" }
        );
      }
      stage.querySelector("h1").focus({ preventScroll: true });
    }
    function showCatalog(target, anchor) {
      scene2.hide();
      results2.page.classList.toggle("quiet-pointer", !!target);
      view(false);
      document.title = "\u041A\u0430\u0442\u0430\u043B\u043E\u0433 \u043F\u0440\u043E\u0434\u0443\u043A\u0446\u0438\u0438 \xB7 \u041F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442";
      const link = target && results2.links.includes(target) ? target : null;
      previousLink?.classList.remove("just-viewed");
      previousLink = link;
      if (link) {
        link.classList.add("just-viewed");
        link.focus({ preventScroll: true });
      }
      const dest = link || document.getElementById(anchor);
      if (!dest) {
        scroll(0);
        return;
      }
      const place = () => {
        if (results2.page.hidden) return;
        const box = dest.getBoundingClientRect();
        const saved = history.state;
        const sameRow = link && saved?.last === link.dataset.key && saved.width === innerWidth && saved.height === innerHeight;
        const anchorOffset = dest.id === "catalog-results" ? parseFloat(getComputedStyle(dest).scrollMarginTop) : 100;
        const offset = sameRow ? saved.top : link ? Math.max(Math.min(innerHeight * 0.21, 165), (innerHeight - box.height) / 2) : anchorOffset;
        scroll(scrollY + box.top - offset);
      };
      place();
      document.fonts.ready.then(place);
    }
    const canMove = () => !motionOff.matches && !!page.animate;
    let pending;
    function release() {
      if (!pending) return;
      pending.animation?.cancel();
      pending.link.classList.remove("pressed", "returning");
      pending = null;
    }
    async function enter(link) {
      if (pending?.link.classList.contains("pressed")) return;
      release();
      const rect = link.getBoundingClientRect();
      const key = link.dataset.key;
      history.replaceState(
        { last: key, top: rect.top, width: innerWidth, height: innerHeight },
        "",
        path() + "#catalog-results"
      );
      history.pushState({ fromGrid: true }, "", link.href);
      if (!canMove()) return route();
      models = results2.links.map(vehicle2);
      const index = models.findIndex((m) => m.link === link);
      if (index < 0) return route();
      const shot = pending = { link };
      link.classList.add("pressed");
      const card = link.querySelector(".card");
      const press = card.getAnimations().filter((a) => a.transitionProperty === "scale");
      const [image] = await Promise.all([prepare(models[index]), Promise.allSettled(press.map((a) => a.finished))]);
      if (pending !== shot) return;
      if (!canMove() || !image.naturalWidth || results2.search !== location.search) return route();
      const media = link.querySelector(".card__media").getBoundingClientRect();
      const offset = (media.x + media.width / 2 - innerWidth / 2) * 0.13;
      const zoom = Math.min(0.145, Math.max(0.045, (innerWidth / media.width - 1) * 0.078));
      const pivot = "50% " + (media.y - rect.y + media.height * 0.62) + "px";
      const push = "translate3d(" + -offset * 0.7 + "px,-6px,0) scale(" + (1 + zoom) + ")";
      shot.animation = link.animate([
        { transformOrigin: pivot, transform: "translate3d(0,0,0) scale(1)" },
        { transformOrigin: pivot, transform: push }
      ], { duration: 158, easing: "cubic-bezier(.43,.025,.78,.62)", fill: "forwards" });
      await shot.animation.finished.catch(() => {
      });
      if (pending !== shot) return;
      release();
      if (results2.search !== location.search || !canMove()) return route();
      showMachine(index, image, offset);
    }
    function land(link) {
      link.classList.add("returning");
      const shot = pending = { link };
      const card = link.querySelector(".card");
      shot.animation = card.animate(
        [{ scale: 1.055 }, { scale: 1 }],
        { duration: 255, easing: "cubic-bezier(.18,.72,.23,1)" }
      );
      shot.animation.finished.then(() => {
        if (pending === shot) release();
      }, () => {
      });
    }
    const pageReady = document.readyState === "complete" ? Promise.resolve() : new Promise((resolve) => addEventListener("pageshow", resolve, { once: true }));
    function route() {
      release();
      for (const modal of document.querySelectorAll("dialog[open]")) {
        if (modal !== comparison) modal.close();
      }
      if (location.search !== results2.search) {
        location.reload();
        return;
      }
      const parts = location.hash.slice(1).split("/");
      const marker = parts.indexOf("from-selection");
      if (marker > 0) {
        const [, keys] = parts.splice(marker);
        const fromSelection2 = !!document.referrer && new URL(document.referrer).origin === location.origin && new URL(document.referrer).pathname === "/";
        const matches2 = fromSelection2 && keys ? keys.split(",") : [];
        history.replaceState({ fromSelection: fromSelection2, matches: matches2 }, "", path() + "#" + parts.join("/"));
      }
      const [key, mode] = parts;
      const { fromSelection, matches } = history.state || {};
      const shortlist = fromSelection && matches?.includes(key);
      selectionTitle = shortlist ? "\u041C\u043E\u0434\u0435\u043B\u0438 \u0438\u0437 \u043F\u043E\u0434\u0431\u043E\u0440\u0430" : "";
      const links = fromSelection ? [...document.querySelectorAll(".catalog-grid__link")] : results2.links;
      models = (shortlist ? links.filter((link) => matches.includes(link.dataset.key)) : links).map(vehicle2);
      if (key === "compare") {
        current = null;
        return showCatalog();
      }
      const index = models.findIndex((m) => m.key === key);
      if (index >= 0) {
        showMachine(index);
        if (mode === "deck" && !trigger.hidden) trigger.click();
        if (mode && mode !== "deck") {
          Promise.all([document.fonts.ready, pageReady]).then(() => {
            if (location.hash !== "#" + key + "/" + mode) return;
            if (mode === "compare" && current.offer.options) page.querySelector("[data-expand]").click();
            else {
              const target = document.getElementById(mode);
              if (target?.matches("[data-page-anchor]") && page.contains(target) && !target.hidden) profile2.jump(target);
              else profile2.jump(page.querySelector("#specifications"));
            }
          });
        }
        return;
      }
      const last = key !== "filters" && (current?.link || models.find((m) => m.key === history.state?.last)?.link);
      if (last && !history.state?.selection && last.dataset.key !== history.state?.last) history.replaceState({ last: last.dataset.key }, "");
      const returning = current && last && results2.links.includes(last) && canMove();
      current = null;
      showCatalog(last, key && key !== "filters" ? "catalog-results" : key);
      if (returning) land(last);
    }
    function finishCut() {
      if (pending) route();
    }
    addEventListener("resize", (event) => {
      if (event.isTrusted) finishCut();
    });
    addEventListener("pagehide", release);
    addEventListener("pageshow", (event) => {
      if (event.persisted) route();
    });
    motionOff.addEventListener("change", finishCut);
    const resumeHover = () => results2.page.classList.remove("quiet-pointer");
    results2.page.addEventListener("pointermove", resumeHover);
    results2.page.addEventListener("pointerdown", resumeHover);
    results2.page.addEventListener("focusin", (event) => {
      if (event.target.matches(".catalog-grid__link:focus-visible")) results2.page.classList.add("quiet-pointer");
    });
    history.scrollRestoration = "manual";
    if (location.search !== results2.search) history.replaceState(history.state, "", path() + location.hash);
    for (const link of results2.page.querySelectorAll(".catalog-grid__link")) link.addEventListener("click", (event) => {
      event.stopPropagation();
      if (!isPlain(event)) return;
      event.preventDefault();
      enter(link);
    });
    back.addEventListener("click", (event) => {
      if (!isPlain(event)) return;
      event.preventDefault();
      if (history.state?.fromGrid || history.state?.fromSelection) history.back();
      else {
        history.replaceState({ last: current.key }, "", back.href);
        route();
      }
    });
    addEventListener("popstate", () => {
      if (!results2.page.hidden && results2.search === location.search && (history.state?.comparison || comparison.open && ["", "#filters", "#catalog-results"].includes(location.hash))) return;
      if (document.querySelector("#deck[open]") && (comparison.open || history.state?.comparison)) return;
      route();
    });
    return {
      start: route,
      trigger,
      motionOff,
      prepare,
      openSelection(target, matches) {
        history.pushState({ fromSelection: true, last: target, matches }, "", path() + "#" + target);
        route();
      },
      get selectionTitle() {
        return selectionTitle;
      },
      get models() {
        return models;
      },
      get model() {
        return current;
      },
      pick(m, prepared) {
        history.replaceState(history.state, "", path() + "#" + m.key);
        if (current !== m || prepared) {
          const anchor = profile2.capture();
          setModel(models.indexOf(m), prepared);
          scroll(profile2.offset(anchor));
        }
      }
    };
  }

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/content.js
  var stories = {
    "az-2-0-40-gaz-valdaj-12": {
      heading: "\u0410\u0432\u0442\u043E\u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u043D\u0430 \u0448\u0430\u0441\u0441\u0438 \u0413\u0410\u0417 \u0412\u0430\u043B\u0434\u0430\u0439 12",
      description: "\u0412 \u0434\u0432\u0443\u0445\u0440\u044F\u0434\u043D\u043E\u0439 \u043A\u0430\u0431\u0438\u043D\u0435 \u0448\u0435\u0441\u0442\u044C \u043C\u0435\u0441\u0442. \u041A \u0437\u0430\u0434\u043D\u0435\u043C\u0443 \u0440\u044F\u0434\u0443 \u0432\u0435\u0434\u0443\u0442 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0435 \u0434\u0432\u0435\u0440\u0438 \u0441 \u043E\u0431\u0435\u0438\u0445 \u0441\u0442\u043E\u0440\u043E\u043D. \u0417\u0430 \u043A\u0430\u0431\u0438\u043D\u043E\u0439 \u0440\u0430\u0441\u043F\u043E\u043B\u043E\u0436\u0435\u043D\u044B \u043E\u0442\u0441\u0435\u043A\u0438 \u0441 \u043F\u043E\u0436\u0430\u0440\u043D\u044B\u043C\u0438 \u0440\u0443\u043A\u0430\u0432\u0430\u043C\u0438 \u0438 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u0435\u043C, \u0430 \u043D\u0430 \u043A\u0440\u044B\u0448\u0435 \u0437\u0430\u043A\u0440\u0435\u043F\u043B\u0435\u043D\u044B \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B.",
      figures: [
        ["4\xD72", "", "\u041A\u043E\u043B\u0451\u0441\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0443\u043B\u0430"],
        ["170", "\u043B. \u0441.", "\u041C\u043E\u0449\u043D\u043E\u0441\u0442\u044C \u0434\u0432\u0438\u0433\u0430\u0442\u0435\u043B\u044F"],
        ["110", "\u043A\u043C/\u0447", "\u041C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u0430\u044F \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u044C"],
        ["10,7", "\u0442", "\u041F\u043E\u043B\u043D\u0430\u044F \u043C\u0430\u0441\u0441\u0430"]
      ]
    },
    acl: {
      heading: "\u0422\u0443\u0448\u0435\u043D\u0438\u0435 \u0438 \u0440\u0430\u0431\u043E\u0442\u0430 \u043D\u0430 \u0432\u044B\u0441\u043E\u0442\u0435",
      description: "\u041D\u0430 \u043E\u0434\u043D\u043E\u043C \u0448\u0430\u0441\u0441\u0438 \u041A\u0410\u041C\u0410\u0417 43118 \u0440\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u044B \u0430\u0432\u0442\u043E\u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u0441 \u043D\u0430\u0441\u043E\u0441\u043E\u043C \u0438 \u0432\u044B\u0434\u0432\u0438\u0436\u043D\u0430\u044F \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u0430 \u0441 \u043B\u044E\u043B\u044C\u043A\u043E\u0439. \u0420\u0430\u0441\u0447\u0451\u0442 \u043C\u043E\u0436\u0435\u0442 \u043F\u043E\u0434\u0430\u0442\u044C \u0432\u043E\u0434\u0443 \u0438\u0437 \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u043E\u0433\u043E \u0437\u0430\u043F\u0430\u0441\u0430 \u0438 \u043F\u043E\u0434\u043D\u044F\u0442\u044C\u0441\u044F \u043A \u043E\u043A\u043D\u0430\u043C \u0432\u0435\u0440\u0445\u043D\u0438\u0445 \u044D\u0442\u0430\u0436\u0435\u0439. \u041F\u0443\u043B\u044C\u0442 \u0443 \u043E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u044F \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B \u043F\u043E\u0437\u0432\u043E\u043B\u044F\u0435\u0442 \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u043F\u043E\u0434\u044A\u0451\u043C\u043E\u043C \u0441 \u043F\u043B\u043E\u0449\u0430\u0434\u043A\u0438 \u043D\u0430\u0434\u0441\u0442\u0440\u043E\u0439\u043A\u0438.",
      figures: [
        ["160", "\u043A\u0433", "\u041D\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u043D\u0430 \u043B\u044E\u043B\u044C\u043A\u0443", "\u043E\u0442"],
        ["\u22127\u2026+75", "\xB0", "\u0423\u0433\u043E\u043B \u043F\u043E\u0434\u044A\u0451\u043C\u0430 \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B"],
        ["6\xD76", "", "\u041A\u043E\u043B\u0451\u0441\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0443\u043B\u0430"],
        ["300", "\u043B. \u0441.", "\u041C\u043E\u0449\u043D\u043E\u0441\u0442\u044C \u0434\u0432\u0438\u0433\u0430\u0442\u0435\u043B\u044F", "\u043E\u0442"]
      ],
      captions: [
        ["\u0412\u044B\u0434\u0432\u0438\u0436\u043D\u0430\u044F \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u0430", "\u0412 \u043F\u0443\u0442\u0438 \u0441\u0435\u043A\u0446\u0438\u0438 \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B \u0441\u043B\u043E\u0436\u0435\u043D\u044B \u0432\u0434\u043E\u043B\u044C \u043A\u0440\u044B\u0448\u0438. \u041D\u0430 \u043C\u0435\u0441\u0442\u0435 \u0438\u0445 \u0432\u044B\u0434\u0432\u0438\u0433\u0430\u044E\u0442 \u043D\u0430 \u0440\u0430\u0431\u043E\u0447\u0443\u044E \u0432\u044B\u0441\u043E\u0442\u0443 \u0434\u043E 18 \u043C\u0435\u0442\u0440\u043E\u0432.", "\u0421\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u0435 \u0441\u0435\u043A\u0446\u0438\u0438 \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B \u043D\u0430\u0434 \u043A\u0440\u044B\u0448\u0435\u0439 \u0410\u0426\u041B"],
        ["\u041F\u0443\u043B\u044C\u0442 \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u044F", "\u0423 \u043E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u044F \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B \u0440\u0430\u0441\u043F\u043E\u043B\u043E\u0436\u0435\u043D \u043F\u0443\u043B\u044C\u0442 \u0441 \u043F\u0440\u0438\u0431\u043E\u0440\u0430\u043C\u0438 \u0438 \u043E\u0440\u0433\u0430\u043D\u0430\u043C\u0438 \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u044F \u043F\u043E\u0434\u044A\u0451\u043C\u043E\u043C \u0441\u0435\u043A\u0446\u0438\u0439.", "\u041F\u0443\u043B\u044C\u0442 \u043D\u0430 \u043F\u043B\u043E\u0449\u0430\u0434\u043A\u0435 \u0440\u044F\u0434\u043E\u043C \u0441 \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u0435\u0439", "\u042D\u0440\u0433\u043E\u043D\u043E\u043C\u0438\u043A\u0430"],
        ["\u0411\u043E\u0440\u0442\u043E\u0432\u044B\u0435 \u043E\u0442\u0441\u0435\u043A\u0438", "\u041E\u0442\u0441\u0435\u043A\u0438 \u0441 \u0440\u0443\u043A\u0430\u0432\u0430\u043C\u0438 \u0438 \u0438\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442\u043E\u043C \u0437\u0430\u043A\u0440\u044B\u0432\u0430\u044E\u0442\u0441\u044F \u0448\u0442\u043E\u0440\u043D\u044B\u043C\u0438 \u0434\u0432\u0435\u0440\u044F\u043C\u0438, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043F\u043E\u0434\u043D\u0438\u043C\u0430\u044E\u0442\u0441\u044F \u0432\u0434\u043E\u043B\u044C \u0431\u043E\u0440\u0442\u0430.", "\u041E\u0442\u043A\u0440\u044B\u0442\u044B\u0435 \u043E\u0442\u0441\u0435\u043A\u0438 \u0441 \u0440\u0443\u043A\u0430\u0432\u0430\u043C\u0438 \u0438 \u0438\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442\u043E\u043C", "\u041A\u043E\u043C\u043F\u043E\u043D\u043E\u0432\u043A\u0430"]
      ]
    },
    "app-sollers-st9": {
      heading: "\u041F\u0438\u043A\u0430\u043F \u0434\u043B\u044F \u0441\u043F\u0430\u0441\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0445 \u0440\u0430\u0431\u043E\u0442",
      film: { preview: new URL(window.OFFLINE_ROOT + "wp-content/themes/prioritet-type-07/catalog/media/st9-teaser.mp4", location.href).href, poster: new URL(window.OFFLINE_ROOT + "wp-content/themes/prioritet-type-07/catalog/media/st9-teaser.webp", location.href).href, full: new URL(window.OFFLINE_ROOT + "wp-content/themes/prioritet-type-07/catalog/media/st9-full.mp4", location.href).href, duration: "04:33" },
      description: "\u041D\u0430 SOLLERS ST9 \u0441\u043F\u0430\u0441\u0430\u0442\u0435\u043B\u0438 \u0432\u044B\u0435\u0437\u0436\u0430\u044E\u0442 \u0434\u043B\u044F \u0440\u0430\u0437\u0432\u0435\u0434\u043A\u0438 \u0438 \u043E\u043A\u0430\u0437\u0430\u043D\u0438\u044F \u043F\u043E\u043C\u043E\u0449\u0438 \u043F\u0440\u0438 \u0414\u0422\u041F. \u0412 \u0440\u0430\u0441\u0448\u0438\u0440\u0435\u043D\u043D\u043E\u0439 \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u0438 \u0435\u0441\u0442\u044C \u0433\u0438\u0434\u0440\u0430\u0432\u043B\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0438\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442 \u0434\u043B\u044F \u0432\u0441\u043A\u0440\u044B\u0442\u0438\u044F \u0434\u0432\u0435\u0440\u0435\u0439, \u0433\u0435\u043D\u0435\u0440\u0430\u0442\u043E\u0440 \u0438 \u043E\u0441\u0432\u0435\u0442\u0438\u0442\u0435\u043B\u044C\u043D\u0430\u044F \u043C\u0430\u0447\u0442\u0430. \u0412 \u043C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u043E\u0439 \u0434\u043E\u0431\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0431\u0435\u0441\u043F\u0438\u043B\u043E\u0442\u043D\u0438\u043A \u0441 \u043A\u0430\u043C\u0435\u0440\u043E\u0439.",
      figures: [
        ["224", "\u043B. \u0441.", "\u041C\u043E\u0449\u043D\u043E\u0441\u0442\u044C \u0434\u0432\u0438\u0433\u0430\u0442\u0435\u043B\u044F"],
        ["3", "", "\u041F\u043E\u0434\u044A\u0451\u043C\u043D\u044B\u0435 \u0434\u0432\u0435\u0440\u0438 \u043A\u0443\u043D\u0433\u0430"],
        ["30", "", "\u041F\u043E\u0437\u0438\u0446\u0438\u0439 \u041F\u0422\u0412"],
        ["2,7", "\u0442", "\u041F\u043E\u043B\u043D\u0430\u044F \u043C\u0430\u0441\u0441\u0430"]
      ],
      captions: [
        ["\u0414\u043E\u0441\u0442\u0443\u043F \u0441 \u0442\u0440\u0451\u0445 \u0441\u0442\u043E\u0440\u043E\u043D", "\u041A\u0443\u043D\u0433 \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u0441 \u043E\u0431\u043E\u0438\u0445 \u0431\u043E\u0440\u0442\u043E\u0432 \u0438 \u0441\u0437\u0430\u0434\u0438. \u0417\u0430\u0434\u043D\u0438\u0439 \u0431\u043E\u0440\u0442 \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u044B \u043E\u0442\u043A\u0438\u0434\u044B\u0432\u0430\u0435\u0442\u0441\u044F.", "\u041A\u0443\u043D\u0433 \u043D\u0430 \u043F\u0438\u043A\u0430\u043F\u0435 SOLLERS ST9, \u0432\u0438\u0434 \u0441\u0437\u0430\u0434\u0438 \u0438 \u0441\u0431\u043E\u043A\u0443", "\u042D\u0440\u0433\u043E\u043D\u043E\u043C\u0438\u043A\u0430"],
        ["\u041F\u0435\u0440\u0435\u0432\u043E\u0437\u043A\u0430 \u0442\u0435\u0445\u043D\u0438\u043A\u0438", "\u0424\u0430\u0440\u043A\u043E\u043F \u0432\u0445\u043E\u0434\u0438\u0442 \u0432\u043E \u0432\u0441\u0435 \u0442\u0440\u0438 \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u0438. \u041D\u0430 \u0444\u043E\u0442\u043E \u043F\u043E\u043A\u0430\u0437\u0430\u043D \u0432\u0430\u0440\u0438\u0430\u043D\u0442 \u0441 \u043F\u0440\u0438\u0446\u0435\u043F\u043E\u043C \u0434\u043B\u044F \u043A\u0432\u0430\u0434\u0440\u043E\u0446\u0438\u043A\u043B\u0430.", "\u041F\u0438\u043A\u0430\u043F \u0441 \u043A\u0432\u0430\u0434\u0440\u043E\u0446\u0438\u043A\u043B\u043E\u043C \u043D\u0430 \u043F\u0440\u0438\u0446\u0435\u043F\u0435"],
        ["\u0420\u0430\u0437\u0432\u0435\u0434\u043A\u0430 \u0441 \u0432\u043E\u0437\u0434\u0443\u0445\u0430", "\u0412 \u043C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u0443\u044E \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u044E \u0432\u0445\u043E\u0434\u044F\u0442 \u043A\u043E\u043F\u0442\u0435\u0440 \xAB\u041C\u0430\u043B\u0430\u0445\u0438\u0442\xBB \u0438 \u043F\u043E\u0441\u0430\u0434\u043E\u0447\u043D\u0430\u044F \u043F\u043B\u043E\u0449\u0430\u0434\u043A\u0430 \u043D\u0430 \u043A\u0440\u044B\u0448\u0435 \u043A\u0443\u043D\u0433\u0430. \u041D\u0430 \u043C\u0435\u0441\u0442\u0435 \u043F\u0435\u0440\u0435\u0434\u043D\u0435\u0433\u043E \u043F\u0430\u0441\u0441\u0430\u0436\u0438\u0440\u0430 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u043F\u0443\u043B\u044C\u0442 \u0441 \u044D\u043A\u0440\u0430\u043D\u043E\u043C.", "\u0411\u0435\u0441\u043F\u0438\u043B\u043E\u0442\u043D\u0438\u043A \u043D\u0430\u0434 \u043F\u043E\u0441\u0430\u0434\u043E\u0447\u043D\u043E\u0439 \u043F\u043B\u043E\u0449\u0430\u0434\u043A\u043E\u0439 \u043D\u0430 \u043A\u0440\u044B\u0448\u0435 \u043A\u0443\u043D\u0433\u0430"]
      ]
    },
    "ats-4-0-40-4320-brodo": {
      heading: "\u0410\u0432\u0442\u043E\u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u0434\u043B\u044F \u0440\u0430\u0431\u043E\u0442\u044B \u043D\u0430 \u0432\u043E\u0434\u0435 \u0438 \u043D\u0430 \u0441\u0443\u0448\u0435",
      description: "\xAB\u0411\u0440\u043E\u0434\u043E\xBB \u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u0435 \u0438 \u0437\u0430\u043F\u0430\u0441 \u0432\u043E\u0434\u044B \u043D\u0430 \u0443\u0447\u0430\u0441\u0442\u043A\u0438, \u043E\u0442\u0440\u0435\u0437\u0430\u043D\u043D\u044B\u0435 \u043F\u0430\u0432\u043E\u0434\u043A\u043E\u043C. \u041D\u0430 \u0441\u0443\u0448\u0435 \u043C\u0430\u0448\u0438\u043D\u0430 \u0434\u0432\u0438\u0436\u0435\u0442\u0441\u044F \u043D\u0430 \u043F\u043E\u043B\u043D\u043E\u043F\u0440\u0438\u0432\u043E\u0434\u043D\u043E\u043C \u0448\u0430\u0441\u0441\u0438 \u0423\u0420\u0410\u041B-4320, \u043D\u0430 \u0432\u043E\u0434\u0435 \u2014 \u0441 \u043F\u043E\u043C\u043E\u0449\u044C\u044E \u0433\u0440\u0435\u0431\u043D\u044B\u0445 \u0432\u0438\u043D\u0442\u043E\u0432. \u0414\u043B\u044F \u043F\u043E\u0434\u0430\u0447\u0438 \u0432\u043E\u0434\u044B \u0441\u043B\u0443\u0436\u0438\u0442 \u043C\u043E\u0442\u043E\u043F\u043E\u043C\u043F\u0430.",
      figures: [
        ["7", "\u043A\u043C/\u0447", "\u0421\u043A\u043E\u0440\u043E\u0441\u0442\u044C \u043D\u0430 \u0432\u043E\u0434\u0435"],
        ["11", "\u043C\xB3", "\u041E\u0431\u044A\u0451\u043C \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u044B"],
        ["230", "\u043B. \u0441.", "\u041C\u043E\u0449\u043D\u043E\u0441\u0442\u044C \u0434\u0432\u0438\u0433\u0430\u0442\u0435\u043B\u044F"],
        ["6\xD76", "", "\u041A\u043E\u043B\u0451\u0441\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0443\u043B\u0430"]
      ],
      captions: [
        ["\u041E\u0442\u043A\u0438\u0434\u043D\u0430\u044F \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0430", "\u041F\u043E\u0434 \u0442\u0435\u043D\u0442\u043E\u043C \u0440\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u044B \u044D\u043B\u0430\u0441\u0442\u0438\u0447\u043D\u0430\u044F \u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u0434\u043B\u044F \u0432\u043E\u0434\u044B \u0438 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u0431\u0430\u043A \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F. \u0414\u043B\u044F \u043F\u043E\u0433\u0440\u0443\u0437\u043A\u0438 \u0437\u0430\u0434\u043D\u0438\u0439 \u0431\u043E\u0440\u0442 \u043E\u0442\u043A\u0438\u0434\u044B\u0432\u0430\u0435\u0442\u0441\u044F.", "\u0410\u0432\u0442\u043E\u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \xAB\u0411\u0440\u043E\u0434\u043E\xBB \u0441 \u0442\u0435\u043D\u0442\u043E\u043C \u043D\u0430 \u0441\u0443\u0448\u0435"],
        ["\u0414\u0432\u0438\u0436\u0435\u043D\u0438\u0435 \u043D\u0430 \u043F\u043B\u0430\u0432\u0443", "\u041A\u0430\u0431\u0438\u043D\u0430, \u043D\u0430\u0434\u0441\u0442\u0440\u043E\u0439\u043A\u0430 \u0438 \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0430 \u0433\u0435\u0440\u043C\u0435\u0442\u0438\u0437\u0438\u0440\u043E\u0432\u0430\u043D\u044B. \u0412 \u0434\u0432\u0443\u0445\u043C\u0435\u0441\u0442\u043D\u043E\u0439 \u043A\u0430\u0431\u0438\u043D\u0435 \u043F\u0440\u0435\u0434\u0443\u0441\u043C\u043E\u0442\u0440\u0435\u043D\u044B \u0432\u0435\u043D\u0442\u0438\u043B\u044F\u0446\u0438\u044F \u0438 \u043E\u0442\u043E\u043F\u043B\u0435\u043D\u0438\u0435.", "\xAB\u0411\u0440\u043E\u0434\u043E\xBB \u0432\u043E \u0432\u0440\u0435\u043C\u044F \u0438\u0441\u043F\u044B\u0442\u0430\u043D\u0438\u0439 \u043D\u0430 \u0432\u043E\u0434\u0435"]
      ]
    },
    al: {
      heading: "\u042D\u0432\u0430\u043A\u0443\u0430\u0446\u0438\u044F \u0441 \u0432\u0435\u0440\u0445\u043D\u0438\u0445 \u044D\u0442\u0430\u0436\u0435\u0439",
      description: "\u041D\u0430 \u0448\u0430\u0441\u0441\u0438 \u041A\u0410\u041C\u0410\u0417 6520 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430 \u0432\u044B\u0434\u0432\u0438\u0436\u043D\u0430\u044F \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u0430 \u0441 \u0440\u0430\u0431\u043E\u0447\u0435\u0439 \u0432\u044B\u0441\u043E\u0442\u043E\u0439 \u0434\u043E 52 \u043C. \u0412\u0434\u043E\u043B\u044C \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0430\u0435\u0442\u0441\u044F \u043B\u0438\u0444\u0442, \u0430 \u043D\u0430 \u0435\u0451 \u0432\u0435\u0440\u0448\u0438\u043D\u0435 \u043F\u0440\u0435\u0434\u0443\u0441\u043C\u043E\u0442\u0440\u0435\u043D\u0430 \u0441\u044A\u0451\u043C\u043D\u0430\u044F \u043B\u044E\u043B\u044C\u043A\u0430. \u041F\u0440\u0438 \u0441\u043B\u043E\u0436\u0435\u043D\u043D\u043E\u0439 \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u0435 \u043D\u0430 \u043A\u0440\u044E\u043A\u0435 \u043C\u043E\u0436\u043D\u043E \u043F\u043E\u0434\u043D\u0438\u043C\u0430\u0442\u044C \u0433\u0440\u0443\u0437\u044B \u043C\u0430\u0441\u0441\u043E\u0439 \u0434\u043E 2 \u0442.",
      figures: [
        ["20", "\u043C", "\u0411\u043E\u043A\u043E\u0432\u043E\u0439 \u0432\u044B\u043B\u0435\u0442", "\u043E\u0442"],
        ["18", "\u043C", "\u0412\u044B\u043B\u0435\u0442 \u043F\u0440\u0438 \u043F\u043E\u043B\u043D\u043E\u0439 \u043D\u0430\u0433\u0440\u0443\u0437\u043A\u0435", "\u043E\u0442"],
        ["30", "\u0441", "\u0423\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u043D\u0430 \u043E\u043F\u043E\u0440\u044B", "\u0434\u043E"],
        ["2", "\u0442", "\u0413\u0440\u0443\u0437 \u043F\u0440\u0438 \u0441\u043B\u043E\u0436\u0435\u043D\u043D\u043E\u0439 \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u0435", "\u0434\u043E"]
      ]
    },
    "atsl-3-0-50-24-43118": {
      heading: "\u041F\u043E\u0434\u044A\u0451\u043C \u043A \u043E\u043A\u043D\u0430\u043C \u0438 \u043F\u043E\u0434\u0430\u0447\u0430 \u0432\u043E\u0434\u044B",
      description: "\u0420\u0430\u0441\u0447\u0451\u0442 \u0432\u044B\u0435\u0437\u0436\u0430\u0435\u0442 \u043D\u0430 \u043F\u043E\u043B\u043D\u043E\u043F\u0440\u0438\u0432\u043E\u0434\u043D\u043E\u043C \u041A\u0410\u041C\u0410\u0417\u0435 \u0441 \u0446\u0438\u0441\u0442\u0435\u0440\u043D\u043E\u0439, \u043D\u0430\u0441\u043E\u0441\u043E\u043C \u0438 \u0432\u044B\u0434\u0432\u0438\u0436\u043D\u043E\u0439 \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u0435\u0439. \u0421 \u043B\u044E\u043B\u044C\u043A\u0438 \u043C\u043E\u0436\u043D\u043E \u0440\u0430\u0431\u043E\u0442\u0430\u0442\u044C \u0443 \u043E\u043A\u043E\u043D \u0438 \u043A\u0440\u043E\u0432\u043B\u0438, \u0430 \u0434\u043B\u044F \u043F\u0435\u0440\u0432\u043E\u0439 \u043F\u043E\u0434\u0430\u0447\u0438 \u0432\u043E\u0434\u044B \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C \u0437\u0430\u043F\u0430\u0441 \u0432 \u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0435.",
      figures: [
        ["180", "\u043A\u0433", "\u041D\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u043D\u0430 \u043B\u044E\u043B\u044C\u043A\u0443", "\u043E\u0442"],
        ["\u22127\u2026+75", "\xB0", "\u0423\u0433\u043E\u043B \u043F\u043E\u0434\u044A\u0451\u043C\u0430 \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B"],
        ["6\xD76", "", "\u041A\u043E\u043B\u0451\u0441\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0443\u043B\u0430"],
        ["310", "\u043B. \u0441.", "\u041C\u043E\u0449\u043D\u043E\u0441\u0442\u044C \u0434\u0432\u0438\u0433\u0430\u0442\u0435\u043B\u044F", "\u043E\u0442"]
      ]
    },
    "aps-3-0-50-43265-2": {
      heading: "\u0422\u0443\u0448\u0435\u043D\u0438\u0435 \u0447\u0435\u0440\u0435\u0437 \u043F\u0440\u0435\u0433\u0440\u0430\u0434\u0443",
      description: "\u0423\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u0413\u0410\u0420\u0422-50/300 \u043F\u0440\u043E\u0440\u0435\u0437\u0430\u0435\u0442 \u043F\u0440\u0435\u0433\u0440\u0430\u0434\u0443 \u0441\u0442\u0440\u0443\u0451\u0439 \u0432\u043E\u0434\u044B \u0441 \u0430\u0431\u0440\u0430\u0437\u0438\u0432\u043E\u043C. \u0427\u0435\u0440\u0435\u0437 \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u043D\u043E\u0435 \u043E\u0442\u0432\u0435\u0440\u0441\u0442\u0438\u0435 \u0440\u0430\u0441\u0447\u0451\u0442 \u043F\u043E\u0434\u0430\u0451\u0442 \u0432\u043E\u0434\u0443 \u0438\u043B\u0438 \u0432\u043E\u0434\u043E\u043F\u0435\u043D\u043D\u044B\u0439 \u0440\u0430\u0441\u0442\u0432\u043E\u0440. \u0420\u0443\u043A\u0430\u0432 \u0432\u044B\u0441\u043E\u043A\u043E\u0433\u043E \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F \u043D\u0430\u043C\u043E\u0442\u0430\u043D \u043D\u0430 \u043A\u0430\u0442\u0443\u0448\u043A\u0443, \u0430 \u0438\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442 \u0440\u0430\u0437\u043C\u0435\u0449\u0451\u043D \u043D\u0430 \u0432\u044B\u0434\u0432\u0438\u0436\u043D\u044B\u0445 \u0438 \u043F\u043E\u0432\u043E\u0440\u043E\u0442\u043D\u044B\u0445 \u043F\u043E\u043B\u043A\u0430\u0445.",
      figures: [
        ["3 000", "\u043B", "\u0426\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u0434\u043B\u044F \u0432\u043E\u0434\u044B"],
        ["100", "\u043C", "\u0420\u0443\u043A\u0430\u0432 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0438 \u0413\u0410\u0420\u0422"],
        ["2", "", "\u0420\u0435\u0437\u0435\u0440\u0432\u0443\u0430\u0440\u0430 \u0434\u043B\u044F \u0430\u0431\u0440\u0430\u0437\u0438\u0432\u0430"],
        ["4\xD74", "", "\u041A\u043E\u043B\u0451\u0441\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0443\u043B\u0430"]
      ]
    },
    "ats-3-0-30-jac-n120-mchs-2": {
      heading: "\u041B\u0438\u043A\u0432\u0438\u0434\u0430\u0446\u0438\u044F \u0440\u0430\u0437\u043B\u0438\u0432\u043E\u0432 \u043D\u0435\u0444\u0442\u0435\u043F\u0440\u043E\u0434\u0443\u043A\u0442\u043E\u0432",
      description: "\u0420\u0430\u0441\u0447\u0451\u0442 \u043E\u0433\u0440\u0430\u043D\u0438\u0447\u0438\u0432\u0430\u0435\u0442 \u0440\u0430\u0437\u043B\u0438\u0432 \u043F\u043E\u0434\u043F\u043E\u0440\u043D\u044B\u043C\u0438 \u0441\u0442\u0435\u043D\u043A\u0430\u043C\u0438 \u0438 \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442 \u043D\u0435\u0444\u0442\u0435\u043F\u0440\u043E\u0434\u0443\u043A\u0442\u044B \u0432 \u0440\u0430\u0437\u0431\u043E\u0440\u043D\u044B\u0435 \u0440\u0435\u0437\u0435\u0440\u0432\u0443\u0430\u0440\u044B. \u0414\u043B\u044F \u0440\u0430\u0431\u043E\u0442\u044B \u043D\u0430 \u0432\u043E\u0434\u0435 \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044C \u043C\u043E\u0436\u043D\u043E \u0434\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u044C \u0441\u043E\u0440\u0431\u0438\u0440\u0443\u044E\u0449\u0438\u043C\u0438 \u0431\u043E\u043D\u0430\u043C\u0438, \u043F\u0435\u0440\u0435\u043A\u0430\u0447\u0438\u0432\u0430\u044E\u0449\u0438\u043C\u0438 \u0441\u0442\u0430\u043D\u0446\u0438\u044F\u043C\u0438 \u0438 \u0440\u0430\u0441\u043F\u044B\u043B\u0438\u0442\u0435\u043B\u0435\u043C \u0441\u043E\u0440\u0431\u0435\u043D\u0442\u0430.",
      figures: [
        ["6", "", "\u0412\u0430\u043A\u0443\u0443\u043C\u043D\u044B\u0445 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043E\u043A"],
        ["12", "", "\u0420\u0435\u0437\u0435\u0440\u0432\u0443\u0430\u0440\u043E\u0432 \u0420\u041A-10"],
        ["20", "", "\u0420\u0443\u043A\u0430\u0432\u043E\u0432 DN 50"],
        ["4", "", "\u041E\u0441\u0432\u0435\u0442\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0435 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0438"]
      ]
    },
    "ppp-38-3-3-100-63934": {
      heading: "\u041F\u043E\u0434\u0430\u0447\u0430 \u043F\u0435\u043D\u044B \u043D\u0430 \u0432\u044B\u0441\u043E\u0442\u0435",
      description: "\u0421\u0442\u0440\u0435\u043B\u0430 \u043F\u043E\u0434\u043D\u0438\u043C\u0430\u0435\u0442 \u0432\u043E\u0434\u043E\u043F\u0435\u043D\u043D\u044B\u0439 \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u043D\u0430 \u0432\u044B\u0441\u043E\u0442\u0443 \u0434\u043E 38 \u043C. \u0421\u0442\u0432\u043E\u043B \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u043D\u0430 \u0431\u044B\u0441\u0442\u0440\u043E\u0441\u044A\u0451\u043C\u043D\u043E\u043C \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0438 \u0438 \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0434\u0438\u0441\u0442\u0430\u043D\u0446\u0438\u043E\u043D\u043D\u043E.",
      figures: [
        ["7,6", "\u043C", "\u0420\u0430\u0431\u043E\u0447\u0430\u044F \u0448\u0438\u0440\u0438\u043D\u0430 \u043E\u043F\u043E\u0440"],
        ["360", "\xB0", "\u041F\u043E\u0432\u043E\u0440\u043E\u0442 \u0441\u0442\u0440\u0435\u043B\u044B"],
        ["80", "\u043B/\u0441", "\u041F\u043E\u0434\u0430\u0447\u0430 \u043B\u0430\u0444\u0435\u0442\u043D\u043E\u0433\u043E \u0441\u0442\u0432\u043E\u043B\u0430"],
        ["70", "\u043C", "\u0414\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0441\u0442\u0440\u0443\u0438", "\u043E\u0442"]
      ]
    },
    "ats-3-0-50-4-43502-lk-krona": {
      heading: "\u0422\u0443\u0448\u0435\u043D\u0438\u0435 \u043B\u0435\u0441\u043D\u044B\u0445 \u043F\u043E\u0436\u0430\u0440\u043E\u0432",
      description: "\u0414\u043B\u044F \u0441\u0440\u0435\u0434\u0441\u0442\u0432\u0430 \xAB\u0421\u0438\u043B\u044C\u0432\u0430\u043D\xBB \u043D\u0430 \xAB\u041A\u0440\u043E\u043D\u0435\xBB \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u0430\u044F \u0451\u043C\u043A\u043E\u0441\u0442\u044C. \u0411\u044B\u0441\u0442\u0440\u043E\u0441\u044A\u0451\u043C\u043D\u044B\u0439 \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0434\u0438\u0441\u0442\u0430\u043D\u0446\u0438\u043E\u043D\u043D\u043E. \u0414\u043B\u044F \u0432\u044B\u0435\u0437\u0434\u0430 \u0441\u043E \u0441\u043B\u043E\u0436\u043D\u044B\u0445 \u0443\u0447\u0430\u0441\u0442\u043A\u043E\u0432 \u043D\u0430 \u043C\u0430\u0448\u0438\u043D\u0435 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430 \u044D\u043B\u0435\u043A\u0442\u0440\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u043B\u0435\u0431\u0451\u0434\u043A\u0430.",
      figures: [
        ["500", "\u043B", "\u0417\u0430\u043F\u0430\u0441 \u0441\u0440\u0435\u0434\u0441\u0442\u0432\u0430 \xAB\u0421\u0438\u043B\u044C\u0432\u0430\u043D\xBB"],
        ["7,5", "\u0442", "\u0422\u044F\u0433\u043E\u0432\u043E\u0435 \u0443\u0441\u0438\u043B\u0438\u0435 \u043B\u0435\u0431\u0451\u0434\u043A\u0438", "\u0434\u043E"],
        ["4\xD74", "", "\u041A\u043E\u043B\u0451\u0441\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0443\u043B\u0430"],
        ["12,6", "\u0442", "\u041F\u043E\u043B\u043D\u0430\u044F \u043C\u0430\u0441\u0441\u0430"]
      ]
    },
    "anr-3-0-130-65222-2": {
      heading: "\u041F\u0440\u043E\u043A\u043B\u0430\u0434\u043A\u0430 \u0440\u0443\u043A\u0430\u0432\u043D\u044B\u0445 \u043B\u0438\u043D\u0438\u0439",
      description: "\u0414\u0432\u0430 \u043F\u043E\u0433\u0440\u0443\u0436\u043D\u044B\u0445 \u043D\u0430\u0441\u043E\u0441\u0430 \u0441 \u0433\u0438\u0434\u0440\u043E\u043F\u0440\u0438\u0432\u043E\u0434\u043E\u043C \u0437\u0430\u0431\u0438\u0440\u0430\u044E\u0442 \u0432\u043E\u0434\u0443 \u0438\u0437 \u0438\u0441\u0442\u043E\u0447\u043D\u0438\u043A\u0430. \u0414\u043B\u044F \u043F\u0440\u043E\u043A\u043B\u0430\u0434\u043A\u0438 \u043C\u0430\u0433\u0438\u0441\u0442\u0440\u0430\u043B\u0438 \u0440\u0430\u0441\u0447\u0451\u0442 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u0442 \u0440\u0443\u043A\u0430\u0432\u0430 \u0434\u0438\u0430\u043C\u0435\u0442\u0440\u043E\u043C 150 \u043C\u043C. \u041F\u043E\u0441\u043B\u0435 \u0440\u0430\u0431\u043E\u0442\u044B \u0438\u0445 \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442 \u043C\u0435\u0445\u0430\u043D\u0438\u0437\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u0443\u0437\u0435\u043B. \u0420\u0443\u043A\u0430\u0432\u0430 \u043C\u0435\u043D\u044C\u0448\u0435\u0433\u043E \u0434\u0438\u0430\u043C\u0435\u0442\u0440\u0430 \u0445\u0440\u0430\u043D\u044F\u0442\u0441\u044F \u043D\u0430 \u0434\u0432\u0443\u0445 \u043A\u0430\u0442\u0443\u0448\u043A\u0430\u0445.",
      figures: [
        ["1 200", "\u043C", "\u0420\u0443\u043A\u0430\u0432\u0430 \u0434\u0438\u0430\u043C\u0435\u0442\u0440\u043E\u043C 150 \u043C\u043C"],
        ["400", "\u043C", "\u0420\u0443\u043A\u0430\u0432\u0430 \u0434\u0438\u0430\u043C\u0435\u0442\u0440\u043E\u043C 77 \u043C\u043C"],
        ["2 \xD7 50", "\u043B/\u0441", "\u041F\u043E\u0433\u0440\u0443\u0436\u043D\u044B\u0435 \u043D\u0430\u0441\u043E\u0441\u044B"],
        ["100", "\u043C", "\u041D\u0430\u043F\u043E\u0440 \u043E\u0441\u043D\u043E\u0432\u043D\u043E\u0433\u043E \u043D\u0430\u0441\u043E\u0441\u0430"]
      ]
    },
    "pns-110-43118": {
      heading: "\u041F\u043E\u0434\u0430\u0447\u0430 \u0432\u043E\u0434\u044B \u043E\u0442 \u0443\u0434\u0430\u043B\u0451\u043D\u043D\u043E\u0433\u043E \u0438\u0441\u0442\u043E\u0447\u043D\u0438\u043A\u0430",
      description: "\u041F\u0435\u0440\u0435\u0434\u0432\u0438\u0436\u043D\u0430\u044F \u043D\u0430\u0441\u043E\u0441\u043D\u0430\u044F \u0441\u0442\u0430\u043D\u0446\u0438\u044F \u043F\u043E\u0434\u0430\u0451\u0442 \u0432\u043E\u0434\u0443 \u043F\u043E \u043C\u0430\u0433\u0438\u0441\u0442\u0440\u0430\u043B\u044C\u043D\u044B\u043C \u0440\u0443\u043A\u0430\u0432\u043D\u044B\u043C \u043B\u0438\u043D\u0438\u044F\u043C \u043A \u043C\u0435\u0441\u0442\u0443 \u043F\u043E\u0436\u0430\u0440\u0430. \u0412 \u0437\u0430\u0434\u043D\u0435\u043C \u043E\u0442\u0441\u0435\u043A\u0435 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u043D\u0430\u0441\u043E\u0441 \u0441 \u0442\u0440\u0435\u043C\u044F \u0432\u0441\u0430\u0441\u044B\u0432\u0430\u044E\u0449\u0438\u043C\u0438 \u0438 \u0434\u0432\u0443\u043C\u044F \u043D\u0430\u043F\u043E\u0440\u043D\u044B\u043C\u0438 \u043F\u0430\u0442\u0440\u0443\u0431\u043A\u0430\u043C\u0438.",
      figures: [
        ["7,5", "\u043C", "\u0412\u044B\u0441\u043E\u0442\u0430 \u0432\u0441\u0430\u0441\u044B\u0432\u0430\u043D\u0438\u044F", "\u0434\u043E"],
        ["100", "\u043C", "\u041D\u0430\u043F\u043E\u0440 \u043D\u0430\u0441\u043E\u0441\u0430"],
        ["125", "\u043C\u043C", "\u0412\u0441\u0430\u0441\u044B\u0432\u0430\u044E\u0449\u0438\u0435 \u043F\u0430\u0442\u0440\u0443\u0431\u043A\u0438"],
        ["150", "\u043C\u043C", "\u041D\u0430\u043F\u043E\u0440\u043D\u044B\u0435 \u043F\u0430\u0442\u0440\u0443\u0431\u043A\u0438"]
      ]
    },
    "app-jac-sunray-2": {
      heading: "\u041F\u0435\u0440\u0432\u044B\u0439 \u0432\u044B\u0435\u0437\u0434 \u043D\u0430 \u043F\u043E\u0436\u0430\u0440",
      description: "\u0412 \u0448\u0442\u0430\u0442\u043D\u043E\u043C \u043A\u0443\u0437\u043E\u0432\u0435 SOLLERS \u0410\u0442\u043B\u0430\u043D\u0442 \u0440\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u044B \u0440\u0430\u0441\u0447\u0451\u0442 \u0438 \u0430\u0432\u0430\u0440\u0438\u0439\u043D\u043E-\u0441\u043F\u0430\u0441\u0430\u0442\u0435\u043B\u044C\u043D\u043E\u0435 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u0435. \u0414\u043B\u044F \u0442\u0443\u0448\u0435\u043D\u0438\u044F \u0432 \u043C\u0430\u0448\u0438\u043D\u0435 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u044B \u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u0438\u0437 \u043D\u0435\u0440\u0436\u0430\u0432\u0435\u044E\u0449\u0435\u0439 \u0441\u0442\u0430\u043B\u0438 \u0438 \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u043F\u043E\u0436\u0430\u0440\u043D\u0430\u044F \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u0432\u044B\u0441\u043E\u043A\u043E\u0433\u043E \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F.",
      figures: [
        ["150", "\u043B. \u0441.", "\u041C\u043E\u0449\u043D\u043E\u0441\u0442\u044C \u0434\u0432\u0438\u0433\u0430\u0442\u0435\u043B\u044F"],
        ["135", "\u043A\u043C/\u0447", "\u041C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u0430\u044F \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u044C"],
        ["2,67", "\u043C", "\u0412\u044B\u0441\u043E\u0442\u0430 \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044F"],
        ["4,05", "\u0442", "\u041F\u043E\u043B\u043D\u0430\u044F \u043C\u0430\u0441\u0441\u0430"]
      ]
    },
    "apt-9-0-100-65222": {
      heading: "\u0422\u0443\u0448\u0435\u043D\u0438\u0435 \u0432\u043E\u0437\u0434\u0443\u0448\u043D\u043E-\u043C\u0435\u0445\u0430\u043D\u0438\u0447\u0435\u0441\u043A\u043E\u0439 \u043F\u0435\u043D\u043E\u0439",
      description: "\u041D\u0430 \u043F\u043E\u043B\u043D\u043E\u043F\u0440\u0438\u0432\u043E\u0434\u043D\u043E\u043C \u041A\u0410\u041C\u0410\u0417\u0435 \u0432\u043E\u0434\u0430 \u0438 \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C \u0445\u0440\u0430\u043D\u044F\u0442\u0441\u044F \u0432 \u0440\u0430\u0437\u0434\u0435\u043B\u044C\u043D\u044B\u0445 \u0451\u043C\u043A\u043E\u0441\u0442\u044F\u0445. \u041D\u0430\u0441\u043E\u0441 \u0432 \u0437\u0430\u0434\u043D\u0435\u043C \u043E\u0442\u0441\u0435\u043A\u0435 \u043F\u043E\u0434\u0430\u0451\u0442 \u043E\u0433\u043D\u0435\u0442\u0443\u0448\u0430\u0449\u0438\u0439 \u0441\u043E\u0441\u0442\u0430\u0432 \u043A \u043B\u0430\u0444\u0435\u0442\u043D\u043E\u043C\u0443 \u0441\u0442\u0432\u043E\u043B\u0443. \u0414\u043B\u044F \u0440\u0430\u0441\u0447\u0451\u0442\u0430 \u043F\u0440\u0435\u0434\u0443\u0441\u043C\u043E\u0442\u0440\u0435\u043D\u0430 \u0447\u0435\u0442\u044B\u0440\u0451\u0445\u0434\u0432\u0435\u0440\u043D\u0430\u044F \u043A\u0430\u0431\u0438\u043D\u0430.",
      figures: [
        ["40", "\u043B/\u0441", "\u041F\u043E\u0434\u0430\u0447\u0430 \u043B\u0430\u0444\u0435\u0442\u043D\u043E\u0433\u043E \u0441\u0442\u0432\u043E\u043B\u0430"],
        ["100", "\u043C", "\u041D\u0430\u043F\u043E\u0440 \u043D\u0430\u0441\u043E\u0441\u0430"],
        ["6\xD76", "", "\u041A\u043E\u043B\u0451\u0441\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0443\u043B\u0430"],
        ["25", "\u0442", "\u041F\u043E\u043B\u043D\u0430\u044F \u043C\u0430\u0441\u0441\u0430"]
      ]
    },
    "ap-5000-kamaz-65115": {
      heading: "\u041F\u043E\u0434\u0430\u0447\u0430 \u043E\u0433\u043D\u0435\u0442\u0443\u0448\u0430\u0449\u0435\u0433\u043E \u043F\u043E\u0440\u043E\u0448\u043A\u0430",
      description: "\u0421\u0436\u0430\u0442\u044B\u0439 \u0432\u043E\u0437\u0434\u0443\u0445 \u0438\u0437 \u0431\u0430\u043B\u043B\u043E\u043D\u043E\u0432 \u0432\u044B\u0442\u0435\u0441\u043D\u044F\u0435\u0442 \u043F\u043E\u0440\u043E\u0448\u043E\u043A \u0438\u0437 \u0451\u043C\u043A\u043E\u0441\u0442\u0438. \u0420\u0430\u0441\u0447\u0451\u0442 \u043C\u043E\u0436\u0435\u0442 \u043D\u0430\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0435\u0433\u043E \u0447\u0435\u0440\u0435\u0437 \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u0441 \u043C\u0430\u0448\u0438\u043D\u044B \u0438\u043B\u0438 \u0440\u0430\u0437\u043C\u043E\u0442\u0430\u0442\u044C \u0440\u0443\u043A\u0430\u0432 \u0441 \u043A\u0430\u0442\u0443\u0448\u043A\u0438 \u0438 \u043F\u043E\u0434\u043E\u0439\u0442\u0438 \u043A \u043E\u0447\u0430\u0433\u0443 \u043F\u043E\u0436\u0430\u0440\u0430.",
      figures: [["40", "\u043A\u0433/\u0441", "\u041F\u043E\u0434\u0430\u0447\u0430 \u043B\u0430\u0444\u0435\u0442\u043D\u043E\u0433\u043E \u0441\u0442\u0432\u043E\u043B\u0430"], ["6\xD74", "", "\u041A\u043E\u043B\u0451\u0441\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0443\u043B\u0430"]]
    },
    aa: {
      heading: "\u0422\u0443\u0448\u0435\u043D\u0438\u0435 \u043F\u043E\u0436\u0430\u0440\u043E\u0432 \u043D\u0430 \u0430\u044D\u0440\u043E\u0434\u0440\u043E\u043C\u0435",
      description: "\u0410\u044D\u0440\u043E\u0434\u0440\u043E\u043C\u043D\u044B\u0439 \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044C \u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442 \u043A \u0432\u043E\u0437\u0434\u0443\u0448\u043D\u043E\u043C\u0443 \u0441\u0443\u0434\u043D\u0443 \u0432\u043E\u0434\u0443 \u0438 \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C \u0432 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0445 \u0451\u043C\u043A\u043E\u0441\u0442\u044F\u0445. \u041D\u0430 \u043F\u043E\u043B\u043D\u043E\u043F\u0440\u0438\u0432\u043E\u0434\u043D\u043E\u043C \u0448\u0430\u0441\u0441\u0438 \u041A\u0410\u041C\u0410\u0417 65222 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u044B \u043D\u0430\u0441\u043E\u0441 JOHSTADT NP 6000 \u0438 \u0434\u0432\u0430 \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0445 \u0441\u0442\u0432\u043E\u043B\u0430 \u2014 \u043D\u0430 \u043A\u0440\u044B\u0448\u0435 \u043A\u0430\u0431\u0438\u043D\u044B \u0438 \u043F\u0435\u0440\u0435\u0434 \u0431\u0430\u043C\u043F\u0435\u0440\u043E\u043C.",
      figures: [["12 000", "\u043B", "\u041E\u0431\u0449\u0438\u0439 \u0437\u0430\u043F\u0430\u0441 \u0432\u043E\u0434\u044B \u0438 \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F"], ["6\xD76", "", "\u041A\u043E\u043B\u0451\u0441\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0443\u043B\u0430"], ["4", "", "\u0414\u0432\u0435\u0440\u0438 \u043A\u0430\u0431\u0438\u043D\u044B"]]
    }
  };
  var pumpLift = {
    heading: "\u041F\u043E\u0434\u0430\u0447\u0430 \u043F\u0435\u043D\u044B \u0438 \u043F\u043E\u0434\u044A\u0451\u043C \u0433\u0440\u0443\u0437\u043E\u0432",
    description: "\u041F\u0440\u0438 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0435 \u043D\u0430 \u043E\u043F\u043E\u0440\u044B \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0430 \u0432\u044B\u0440\u0430\u0432\u043D\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438. \u0414\u0430\u0442\u0447\u0438\u043A\u0438 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u044F\u044E\u0442 \u043F\u0440\u0435\u043F\u044F\u0442\u0441\u0442\u0432\u0438\u044F \u0438 \u043A\u043E\u043D\u0442\u0440\u043E\u043B\u0438\u0440\u0443\u044E\u0442 \u043A\u043E\u043D\u0442\u0430\u043A\u0442 \u043E\u043F\u043E\u0440 \u0441 \u0437\u0435\u043C\u043B\u0451\u0439. \u0414\u043B\u044F \u0440\u0430\u0431\u043E\u0442\u044B \u0432 \u0440\u0435\u0436\u0438\u043C\u0435 \u043A\u0440\u0430\u043D\u0430 \u043F\u0440\u0435\u0434\u0443\u0441\u043C\u043E\u0442\u0440\u0435\u043D \u043A\u0440\u044E\u043A \u0441 \u0437\u0430\u0449\u0438\u0442\u043E\u0439 \u043E\u0442 \u043F\u0435\u0440\u0435\u0433\u0440\u0443\u0437\u043A\u0438.",
    figures: [
      ["2", "\u0442", "\u041D\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u043D\u0430 \u043A\u0440\u044E\u043A"],
      ["220", "\u0412", "\u0420\u043E\u0437\u0435\u0442\u043A\u0430 \u043D\u0430 \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0435"],
      ["21,6", "\u0442", "\u041F\u043E\u043B\u043D\u0430\u044F \u043C\u0430\u0441\u0441\u0430"]
    ]
  };
  var tankerCopy = {
    "ats-3-0-30-jac-n120-m": [
      "\u0422\u0443\u0448\u0435\u043D\u0438\u0435 \u0432\u043E\u0434\u043E\u0439 \u0438 \u043F\u0435\u043D\u043E\u0439",
      "\u0420\u0430\u0441\u0447\u0451\u0442 \u043C\u043E\u0436\u0435\u0442 \u043D\u0430\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0441\u0442\u0440\u0443\u044E \u0441 \u043B\u0430\u0444\u0435\u0442\u043D\u043E\u0433\u043E \u0441\u0442\u0432\u043E\u043B\u0430 \u043D\u0430 \u043A\u0440\u044B\u0448\u0435 \u043C\u0430\u0448\u0438\u043D\u044B \u0438\u043B\u0438 \u043F\u043E\u0434\u0430\u0442\u044C \u0432\u043E\u0434\u0443 \u043F\u043E \u0440\u0443\u043A\u0430\u0432\u043D\u043E\u0439 \u043B\u0438\u043D\u0438\u0438. \u041D\u0430 JAC N120 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u043A\u043E\u043C\u0431\u0438\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u043D\u0430\u0441\u043E\u0441 \u041D\u0426\u041F\u041A-40/100-4/400 \u0441 \u0434\u0432\u0443\u043C\u044F \u0441\u0442\u0443\u043F\u0435\u043D\u044F\u043C\u0438 \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F. \u0414\u043B\u044F \u0432\u043E\u0434\u044B \u0438 \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F \u043F\u0440\u0435\u0434\u0443\u0441\u043C\u043E\u0442\u0440\u0435\u043D\u044B \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0435 \u0451\u043C\u043A\u043E\u0441\u0442\u0438."
    ],
    "ats-4-0-50-4-63934": [
      "\u0414\u0438\u0441\u0442\u0430\u043D\u0446\u0438\u043E\u043D\u043D\u043E\u0435 \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u0441\u0442\u0432\u043E\u043B\u043E\u043C",
      "\u0411\u044B\u0441\u0442\u0440\u043E\u0441\u044A\u0451\u043C\u043D\u044B\u0439 \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u043F\u043E\u0437\u0432\u043E\u043B\u044F\u0435\u0442 \u043D\u0430\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u0441\u0442\u0440\u0443\u044E \u0441 \u043F\u0443\u043B\u044C\u0442\u0430. \u041A\u043E\u043C\u0431\u0438\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u043D\u0430\u0441\u043E\u0441 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u0432 \u0437\u0430\u0434\u043D\u0435\u043C \u043E\u0442\u0441\u0435\u043A\u0435. \u041A \u0440\u0443\u043A\u0430\u0432\u0430\u043C \u0438 \u0438\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442\u0443 \u0440\u0430\u0441\u0447\u0451\u0442 \u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442 \u0441 \u0431\u043E\u0440\u0442\u043E\u0432, \u043F\u043E\u0434\u043D\u044F\u0432 \u0448\u0442\u043E\u0440\u043D\u044B\u0435 \u0434\u0432\u0435\u0440\u0438."
    ],
    "ats-4-0-50-4-63934-3": [
      "\u041A\u0430\u0431\u0438\u043D\u0430 \u0440\u0430\u0441\u0447\u0451\u0442\u0430 \u0438 \u043F\u043E\u0436\u0430\u0440\u043D\u0430\u044F \u043D\u0430\u0434\u0441\u0442\u0440\u043E\u0439\u043A\u0430",
      "\u041D\u0430 \u041A\u0410\u041C\u0410\u0417\u0435 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430 \u0434\u0432\u043E\u0439\u043D\u0430\u044F \u043A\u0430\u0431\u0438\u043D\u0430 \u0441 \u0447\u0435\u0442\u044B\u0440\u044C\u043C\u044F \u0434\u0432\u0435\u0440\u044F\u043C\u0438. \u0414\u043B\u044F \u043A\u0430\u0431\u0438\u043D\u044B \u0431\u043E\u0435\u0432\u043E\u0433\u043E \u0440\u0430\u0441\u0447\u0451\u0442\u0430 \u0432\u044B\u0431\u0440\u0430\u043D\u0430 \u043A\u0430\u0440\u043A\u0430\u0441\u043D\u043E-\u043F\u0430\u043D\u0435\u043B\u044C\u043D\u0430\u044F \u043A\u043E\u043D\u0441\u0442\u0440\u0443\u043A\u0446\u0438\u044F. \u041D\u0430\u0434\u0441\u0442\u0440\u043E\u0439\u043A\u0430 \u0441\u043E\u0431\u0440\u0430\u043D\u0430 \u0438\u0437 \u0430\u043B\u044E\u043C\u0438\u043D\u0438\u0435\u0432\u043E\u0433\u043E \u043F\u0440\u043E\u0444\u0438\u043B\u044F, \u0430 \u043E\u0442\u0441\u0435\u043A\u0438 \u0441 \u0438\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442\u043E\u043C \u0437\u0430\u043A\u0440\u044B\u0432\u0430\u044E\u0442\u0441\u044F \u0448\u0442\u043E\u0440\u043D\u044B\u043C\u0438 \u0434\u0432\u0435\u0440\u044F\u043C\u0438."
    ],
    "ats-6-0-70-4320-2": [
      "\u041F\u043E\u0434\u043E\u0433\u0440\u0435\u0432 \u0446\u0438\u0441\u0442\u0435\u0440\u043D\u044B",
      "\u041D\u0430 \u0448\u0430\u0441\u0441\u0438 \u0423\u0420\u0410\u041B-4320 NEXT \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u044B \u0441\u0442\u0435\u043A\u043B\u043E\u043F\u043B\u0430\u0441\u0442\u0438\u043A\u043E\u0432\u044B\u0435 \u0451\u043C\u043A\u043E\u0441\u0442\u0438 \u0434\u043B\u044F \u0432\u043E\u0434\u044B \u0438 \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F. \u0414\u043B\u044F \u0440\u0430\u0431\u043E\u0442\u044B \u0432 \u0445\u043E\u043B\u043E\u0434\u043D\u043E\u0435 \u0432\u0440\u0435\u043C\u044F \u0433\u043E\u0434\u0430 \u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u0443\u0442\u0435\u043F\u043B\u0435\u043D\u0430 \u0438 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0430 \u0441\u0438\u0441\u0442\u0435\u043C\u043E\u0439 \u043F\u043E\u0434\u043E\u0433\u0440\u0435\u0432\u0430. \u041D\u0430\u0441\u043E\u0441 \u0440\u0430\u0437\u043C\u0435\u0449\u0451\u043D \u0432 \u0437\u0430\u0434\u043D\u0435\u043C \u043E\u0442\u0441\u0435\u043A\u0435."
    ],
    "ats-6-0-50-43118-2": [
      "\u041F\u043E\u0434\u0430\u0447\u0430 \u0432\u043E\u0434\u044B \u0441 \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044F",
      "\u0412 \u0437\u0430\u0434\u043D\u0435\u043C \u043E\u0442\u0441\u0435\u043A\u0435 \u0440\u0430\u0437\u043C\u0435\u0449\u0451\u043D \u043D\u0430\u0441\u043E\u0441 \u041D\u0426\u041F\u041D-50/100. \u0414\u043B\u044F \u0442\u0443\u0448\u0435\u043D\u0438\u044F \u0441 \u043C\u0430\u0448\u0438\u043D\u044B \u043F\u0440\u0435\u0434\u0443\u0441\u043C\u043E\u0442\u0440\u0435\u043D \u0431\u044B\u0441\u0442\u0440\u043E\u0441\u044A\u0451\u043C\u043D\u044B\u0439 \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B. \u0410\u043B\u044E\u043C\u0438\u043D\u0438\u0435\u0432\u0443\u044E \u043E\u0431\u0448\u0438\u0432\u043A\u0443 \u043D\u0430\u0434\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u043A\u0440\u0435\u043F\u044F\u0442 \u043A \u043A\u0430\u0440\u043A\u0430\u0441\u0443 \u0431\u0435\u0437 \u0441\u0432\u0430\u0440\u043A\u0438, \u0430 \u043E\u0442\u0441\u0435\u043A\u0438 \u0437\u0430\u043A\u0440\u044B\u0432\u0430\u044E\u0442 \u0448\u0442\u043E\u0440\u043D\u044B\u043C\u0438 \u0434\u0432\u0435\u0440\u044F\u043C\u0438."
    ],
    "ats-10-0-70-6520": [
      "\u0417\u0430\u043F\u0430\u0441 \u0432\u043E\u0434\u044B \u0438 \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F",
      "\u041D\u0430 \u0448\u0430\u0441\u0441\u0438 \u041A\u0410\u041C\u0410\u0417 6520 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u044B \u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u0434\u043B\u044F \u0432\u043E\u0434\u044B \u0438 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u0431\u0430\u043A \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F. \u0414\u043E \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F \u043A \u043D\u0430\u0440\u0443\u0436\u043D\u043E\u043C\u0443 \u0438\u0441\u0442\u043E\u0447\u043D\u0438\u043A\u0443 \u0440\u0430\u0441\u0447\u0451\u0442 \u043F\u043E\u0434\u0430\u0451\u0442 \u0432\u043E\u0434\u0443 \u0438\u0437 \u0446\u0438\u0441\u0442\u0435\u0440\u043D\u044B \u0447\u0435\u0440\u0435\u0437 \u043D\u0430\u0441\u043E\u0441 \u041D\u0426\u041F\u041D 40/100. \u0414\u0432\u0430 \u0440\u044F\u0434\u0430 \u0441\u0438\u0434\u0435\u043D\u0438\u0439 \u0432 \u043A\u0430\u0431\u0438\u043D\u0435 \u0438\u043C\u0435\u044E\u0442 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0435 \u0434\u0432\u0435\u0440\u0438."
    ]
  };
  function tanker(model) {
    const spec = (re) => model.details.find(([label]) => re.test(label))?.[1].trim() || "";
    const pump2 = spec(/^насосная установка/i);
    const monitor2 = spec(/ствол пожарный лафетный/i);
    const cabin = spec(/^кабина$/i);
    const engine = spec(/^двигатель$/i);
    const figures = [];
    function add(value, unit, label, prefix) {
      if (value) figures.push([value, unit, label, prefix]);
    }
    add(monitor2.match(/производительность\s+(\d+)\s*л/i)?.[1], "\u043B/\u0441", "\u041F\u043E\u0434\u0430\u0447\u0430 \u043B\u0430\u0444\u0435\u0442\u043D\u043E\u0433\u043E \u0441\u0442\u0432\u043E\u043B\u0430");
    add(pump2.match(/напор (?:насоса )?(\d+) м/i)?.[1], "\u043C", "\u041D\u0430\u043F\u043E\u0440 \u043D\u0430\u0441\u043E\u0441\u0430");
    add(pump2.match(/напор насоса не менее (\d+) м/i)?.[1], "\u043C", "\u041D\u0430\u043F\u043E\u0440 \u0432\u044B\u0441\u043E\u043A\u043E\u0439 \u0441\u0442\u0443\u043F\u0435\u043D\u0438", "\u043E\u0442");
    add(engine.match(/(\d+)\s*л\.\s*с\./i)?.[1], "\u043B. \u0441.", "\u041C\u043E\u0449\u043D\u043E\u0441\u0442\u044C \u0434\u0432\u0438\u0433\u0430\u0442\u0435\u043B\u044F");
    const wheels = spec(/^шасси/i).match(/\d[×xх*]\d$/i)?.[0].replace(/[xх*]/i, "\xD7");
    add(wheels, "", "\u041A\u043E\u043B\u0451\u0441\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0443\u043B\u0430");
    add(spec(/^максимальная скорость/i).match(/^\d+/)?.[0], "\u043A\u043C/\u0447", "\u041C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u0430\u044F \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u044C");
    const mass = spec(/^полная масса/i).replace(/\s/g, "").match(/^(\d+)кг$/i);
    if (mass) add((Number(mass[1]) / 1e3).toLocaleString("ru-RU"), "\u0442", "\u041F\u043E\u043B\u043D\u0430\u044F \u043C\u0430\u0441\u0441\u0430");
    add(cabin.match(/(\d)х?-дверн/i)?.[1], "", "\u0414\u0432\u0435\u0440\u0438 \u043A\u0430\u0431\u0438\u043D\u044B");
    if (figures.length < 4) add(spec(/^габарит/i).match(/^([\d,]+)/)?.[1], "\u043C", "\u0414\u043B\u0438\u043D\u0430 \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044F");
    let intro = tankerCopy[model.key];
    if (!intro && monitor2) intro = [
      "\u041F\u043E\u0434\u0430\u0447\u0430 \u0432\u043E\u0434\u044B \u0441 \u043B\u0430\u0444\u0435\u0442\u043D\u043E\u0433\u043E \u0441\u0442\u0432\u043E\u043B\u0430",
      "\u041D\u0430 \u0448\u0430\u0441\u0441\u0438 " + model.base + " \u0440\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u044B \u0441\u0442\u0430\u043B\u044C\u043D\u0430\u044F \u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u0438 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u0431\u0430\u043A \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F. \u0418\u0437 \u0437\u0430\u0434\u043D\u0435\u0433\u043E \u043E\u0442\u0441\u0435\u043A\u0430 \u043D\u0430\u0441\u043E\u0441 \u043F\u043E\u0434\u0430\u0451\u0442 \u0432\u043E\u0434\u0443 \u0432 \u0440\u0443\u043A\u0430\u0432\u043D\u044B\u0435 \u043B\u0438\u043D\u0438\u0438 \u0438\u043B\u0438 \u043A \u043B\u0430\u0444\u0435\u0442\u043D\u043E\u043C\u0443 \u0441\u0442\u0432\u043E\u043B\u0443. \u0414\u043B\u044F \u0440\u0430\u0441\u0447\u0451\u0442\u0430 \u043F\u0440\u0435\u0434\u0443\u0441\u043C\u043E\u0442\u0440\u0435\u043D\u0430 \u0446\u0435\u043B\u044C\u043D\u043E\u043C\u0435\u0442\u0430\u043B\u043B\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u0447\u0435\u0442\u044B\u0440\u0451\u0445\u0434\u0432\u0435\u0440\u043D\u0430\u044F \u043A\u0430\u0431\u0438\u043D\u0430."
    ];
    if (!intro) {
      const single = /2х?-дверн/i.test(cabin);
      const cab = single ? "\u043E\u0434\u0438\u043D\u0430\u0440\u043D\u043E\u0439 \u0434\u0432\u0443\u0445\u0434\u0432\u0435\u0440\u043D\u043E\u0439 \u043A\u0430\u0431\u0438\u043D\u043E\u0439 \u0434\u043B\u044F \u0442\u0440\u0451\u0445 \u0447\u0435\u043B\u043E\u0432\u0435\u043A" : "\u0434\u0432\u043E\u0439\u043D\u043E\u0439 \u0447\u0435\u0442\u044B\u0440\u0451\u0445\u0434\u0432\u0435\u0440\u043D\u043E\u0439 \u043A\u0430\u0431\u0438\u043D\u043E\u0439 \u0434\u043B\u044F \u0448\u0435\u0441\u0442\u0438 \u0447\u0435\u043B\u043E\u0432\u0435\u043A";
      intro = [
        single ? "\u0410\u0432\u0442\u043E\u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u0441 \u043E\u0434\u043D\u043E\u0440\u044F\u0434\u043D\u043E\u0439 \u043A\u0430\u0431\u0438\u043D\u043E\u0439" : "\u0414\u0432\u0435 \u0441\u0442\u0443\u043F\u0435\u043D\u0438 \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F",
        "\u041D\u0430 \u0448\u0430\u0441\u0441\u0438 " + model.base + " \u0441 " + cab + " \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u043A\u043E\u043C\u0431\u0438\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u043D\u0430\u0441\u043E\u0441 " + pump2 + ". \u0414\u043B\u044F \u043F\u043E\u0434\u0430\u0447\u0438 \u0432\u043E\u0434\u044B \u043F\u043E \u0440\u0443\u043A\u0430\u0432\u043D\u043E\u0439 \u043B\u0438\u043D\u0438\u0438 \u0440\u0430\u0441\u0447\u0451\u0442 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u0442 \u0441\u0442\u0443\u043F\u0435\u043D\u044C \u043D\u043E\u0440\u043C\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F, \u0430 \u0434\u043B\u044F \u0442\u043E\u043D\u043A\u043E\u0440\u0430\u0441\u043F\u044B\u043B\u0451\u043D\u043D\u043E\u0439 \u0441\u0442\u0440\u0443\u0438 \u2014 \u0441\u0442\u0443\u043F\u0435\u043D\u044C \u0432\u044B\u0441\u043E\u043A\u043E\u0433\u043E \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F."
      ];
    }
    return { heading: intro[0], description: intro[1], figures: figures.slice(0, 4) };
  }
  function overviewFor(model) {
    const item = stories[model.key] || (model.key.startsWith("ppp-48-") ? pumpLift : tanker(model));
    const figures = item.figures.filter(([, , label]) => !model.metrics.some(([, , shown]) => shown === label));
    return { ...item, figures };
  }

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/features.js
  var vehicle = (headline, detail, position = "50% 30%", zoom = 1) => ({ view: "vehicle", headline, detail, position, zoom });
  var photo = (poster, alt, headline, detail, view) => ({ poster: new URL(window.OFFLINE_ROOT + "wp-content/themes/prioritet-type-07/catalog/media/", location.href).href + poster, alt, headline, detail, view });
  var example = (file, alt) => (headline, detail) => ({ ...photo(file + ".webp", alt, headline, detail), example: "\u041F\u0440\u0438\u043C\u0435\u0440 \u0438\u0441\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F" });
  var support = (headline, detail, example2 = "\u0412\u0438\u0437\u0443\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u044F \u0410\u041B-52") => ({
    ...photo("al52-support.webp", "\u0412\u044B\u0434\u0432\u0438\u043D\u0443\u0442\u0430\u044F \u043E\u043F\u043E\u0440\u0430 \u0410\u041B-52 \u043D\u0430 \u043F\u043B\u043E\u0449\u0430\u0434\u043A\u0435", headline, detail, "level"),
    example: example2
  });
  var pumpLines = example("pump-lines", "\u0426\u0432\u0435\u0442\u043E\u0432\u0430\u044F \u043C\u0430\u0440\u043A\u0438\u0440\u043E\u0432\u043A\u0430 \u0442\u0440\u0443\u0431\u043E\u043F\u0440\u043E\u0432\u043E\u0434\u043E\u0432 \u0432 \u043D\u0430\u0441\u043E\u0441\u043D\u043E\u043C \u043E\u0442\u0441\u0435\u043A\u0435");
  var pump = (headline, detail) => pumpLines(
    headline,
    detail + " \u041F\u043E \u0446\u0432\u0435\u0442\u0443 \u0442\u0440\u0443\u0431\u043E\u043F\u0440\u043E\u0432\u043E\u0434\u0430 \u043E\u043F\u0435\u0440\u0430\u0442\u043E\u0440 \u0441\u0440\u0430\u0437\u0443 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u044F\u0435\u0442 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043C\u0430\u0433\u0438\u0441\u0442\u0440\u0430\u043B\u0438."
  );
  var monitor = example("monitor-base", "\u041B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u0438 \u0435\u0433\u043E \u043A\u0440\u0435\u043F\u043B\u0435\u043D\u0438\u0435");
  var jet = example("water-jet", "\u041F\u043E\u0434\u0430\u0447\u0430 \u0432\u043E\u0434\u044B \u0438\u0437 \u043B\u0430\u0444\u0435\u0442\u043D\u043E\u0433\u043E \u0441\u0442\u0432\u043E\u043B\u0430");
  var locker = example("mounts", "\u041F\u043E\u043B\u043A\u0430 \u0437\u0430 \u0448\u0442\u043E\u0440\u043D\u043E\u0439 \u0434\u0432\u0435\u0440\u044C\u044E");
  var coupling = example("coupling", "\u0421\u043E\u0435\u0434\u0438\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u0430\u044F \u0433\u043E\u043B\u043E\u0432\u043A\u0430 \u0440\u0443\u043A\u0430\u0432\u0430 \u043D\u0430 \u043F\u0430\u0442\u0440\u0443\u0431\u043A\u0435");
  var rear = "85% 55%";
  var roof = "50% 5%";
  var lights = example("locker-light", "\u041F\u043E\u0434\u0441\u0432\u0435\u0442\u043A\u0430 \u043F\u043E\u043B\u043E\u043A \u0432 \u043E\u0442\u0441\u0435\u043A\u0435")(
    "\u041E\u0441\u0432\u0435\u0449\u0435\u043D\u0438\u0435 \u043E\u0442\u0441\u0435\u043A\u043E\u0432",
    "\u041F\u0440\u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u0438\u0438 \u0434\u0432\u0435\u0440\u0438 \u0441\u0432\u0435\u0442 \u0432\u043A\u043B\u044E\u0447\u0430\u0435\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u0432 \u0442\u043E\u043C \u043E\u0442\u0441\u0435\u043A\u0435, \u043A\u043E\u0442\u043E\u0440\u044B\u043C \u043F\u043E\u043B\u044C\u0437\u0443\u0435\u0442\u0441\u044F \u0440\u0430\u0441\u0447\u0451\u0442."
  );
  var removable = monitor(
    "\u0411\u044B\u0441\u0442\u0440\u043E\u0441\u044A\u0451\u043C\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B",
    "\u041B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u041B\u0421-\u041F/\u042140\u0423 \u043A\u0440\u0435\u043F\u0438\u0442\u0441\u044F \u043A \u0442\u0440\u0443\u0431\u043E\u043F\u0440\u043E\u0432\u043E\u0434\u0443 \u043D\u0430 \u0431\u044B\u0441\u0442\u0440\u043E\u0441\u044A\u0451\u043C\u043D\u043E\u043C \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0438."
  );
  var crane = vehicle(
    "\u041A\u0440\u044E\u043A \u0434\u043B\u044F \u0433\u0440\u0443\u0437\u043E\u0432",
    "\u0412 \u0440\u0435\u0436\u0438\u043C\u0435 \u043A\u0440\u0430\u043D\u0430 \u043F\u043E\u0434\u044A\u0451\u043C\u043D\u0438\u043A \u0440\u0430\u0441\u0441\u0447\u0438\u0442\u0430\u043D \u043D\u0430 \u0433\u0440\u0443\u0437 \u0434\u043E 2 \u0442. \u0415\u0441\u043B\u0438 \u043F\u0435\u0440\u0435\u0433\u0440\u0443\u0437\u043A\u0430 \u043F\u0440\u0435\u0432\u044B\u0448\u0430\u0435\u0442 10 %, \u0434\u0430\u0442\u0447\u0438\u043A \u0431\u043B\u043E\u043A\u0438\u0440\u0443\u0435\u0442 \u0434\u0432\u0438\u0436\u0435\u043D\u0438\u0435.",
    roof
  );
  var equipment = (file, alt, detail, position, zoom) => ({
    ...photo("ptv-" + file + ".webp", alt, "\u0420\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u0438\u0435 \u041F\u0422\u0412", detail, "equipment"),
    position,
    zoom,
    example: "\u041F\u0440\u0438\u043C\u0435\u0440 \u0443\u043A\u043B\u0430\u0434\u043A\u0438"
  });
  var levelGauge = (file, alt, detail) => photo(
    "level-" + file + ".webp",
    alt,
    "\u0418\u043D\u0434\u0438\u043A\u0430\u0442\u043E\u0440 \u0443\u0440\u043E\u0432\u043D\u044F",
    detail,
    "level"
  );
  var cabGauge = levelGauge(
    "cab",
    "\u0414\u0432\u0435 \u0441\u0432\u0435\u0442\u043E\u0432\u044B\u0435 \u0448\u043A\u0430\u043B\u044B \u043D\u0430 \u0437\u0430\u0434\u043D\u0435\u0439 \u0441\u0442\u043E\u0439\u043A\u0435 \u043A\u0430\u0431\u0438\u043D\u044B \u0431\u043E\u0435\u0432\u043E\u0433\u043E \u0440\u0430\u0441\u0447\u0451\u0442\u0430",
    "\u0417\u0430\u043F\u0430\u0441 \u0432\u043E\u0434\u044B \u0438 \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F \u0432\u0438\u0434\u0435\u043D \u0441\u043D\u0430\u0440\u0443\u0436\u0438 \u043F\u043E \u0434\u0432\u0443\u043C \u0441\u0432\u0435\u0442\u043E\u0432\u044B\u043C \u0448\u043A\u0430\u043B\u0430\u043C \u0437\u0430 \u0434\u0432\u0435\u0440\u044C\u044E \u043A\u0430\u0431\u0438\u043D\u044B."
  );
  var jacGauge = levelGauge(
    "jac",
    "\u0421\u0438\u043D\u044F\u044F \u0438 \u0437\u0435\u043B\u0451\u043D\u0430\u044F \u0448\u043A\u0430\u043B\u044B \u043F\u043E\u0434 \u043E\u0431\u0449\u0438\u043C \u0441\u0442\u0435\u043A\u043B\u043E\u043C \u043C\u0435\u0436\u0434\u0443 \u0434\u0432\u0435\u0440\u044F\u043C\u0438 JAC N120",
    "\u0414\u0432\u0435 \u0441\u0432\u0435\u0442\u043E\u0432\u044B\u0435 \u0448\u043A\u0430\u043B\u044B \u043C\u0435\u0436\u0434\u0443 \u0434\u0432\u0435\u0440\u044F\u043C\u0438 \u043A\u0430\u0431\u0438\u043D\u044B \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442 \u0437\u0430\u043F\u0430\u0441 \u0432\u043E\u0434\u044B \u0438 \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F. \u0421\u0435\u043A\u0446\u0438\u0438 \u0441\u0432\u0435\u0442\u044F\u0442\u0441\u044F \u0441\u043A\u0432\u043E\u0437\u044C \u043E\u0431\u0449\u0435\u0435 \u0441\u0442\u0435\u043A\u043B\u043E."
  );
  var crewCab = [
    {
      ...example("seat-packs", "\u041F\u043E\u0434\u0433\u043E\u043B\u043E\u0432\u043D\u0438\u043A\u0438 \u0438 \u043A\u0440\u0435\u043F\u043B\u0435\u043D\u0438\u044F \u0434\u044B\u0445\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0445 \u0430\u043F\u043F\u0430\u0440\u0430\u0442\u043E\u0432")(
        "\u0421\u0438\u0434\u0435\u043D\u044C\u044F \u0440\u0430\u0441\u0447\u0451\u0442\u0430",
        "\u041A\u0440\u0435\u043F\u043B\u0435\u043D\u0438\u044F \u0434\u043B\u044F \u0434\u044B\u0445\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0445 \u0430\u043F\u043F\u0430\u0440\u0430\u0442\u043E\u0432 \u0432\u0441\u0442\u0440\u043E\u0435\u043D\u044B \u0432 \u0441\u043F\u0438\u043D\u043A\u0438 \u0441\u0438\u0434\u0435\u043D\u0438\u0439. \u0410\u043F\u043F\u0430\u0440\u0430\u0442 \u043D\u0430\u0445\u043E\u0434\u0438\u0442\u0441\u044F \u0437\u0430 \u043F\u043B\u0435\u0447\u0430\u043C\u0438 \u043F\u043E\u0436\u0430\u0440\u043D\u043E\u0433\u043E, \u0430 \u043C\u0435\u0441\u0442\u043E \u0434\u043B\u044F \u043D\u043E\u0433 \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u044B\u043C."
      ),
      clip: new URL(window.OFFLINE_ROOT + "wp-content/themes/prioritet-type-07/catalog/media/seat-packs.mp4", location.href).href,
      category: "\u042D\u0440\u0433\u043E\u043D\u043E\u043C\u0438\u043A\u0430 \u041A\u0411\u0420"
    },
    {
      ...example("crew-row", "\u041F\u0440\u043E\u0445\u043E\u0434 \u043C\u0435\u0436\u0434\u0443 \u0440\u044F\u0434\u043E\u043C \u0441\u0438\u0434\u0435\u043D\u0438\u0439 \u0438 \u043F\u0440\u043E\u0434\u043E\u043B\u044C\u043D\u044B\u043C \u043F\u043E\u0440\u0443\u0447\u043D\u0435\u043C")(
        "\u041F\u0440\u043E\u0445\u043E\u0434 \u0432 \u043A\u0430\u0431\u0438\u043D\u0435",
        "\u0418\u0437 \u043A\u0430\u0431\u0438\u043D\u044B \u0431\u043E\u0435\u0432\u043E\u0433\u043E \u0440\u0430\u0441\u0447\u0451\u0442\u0430 \u043C\u043E\u0436\u043D\u043E \u0432\u044B\u0439\u0442\u0438 \u043D\u0430 \u043B\u044E\u0431\u0443\u044E \u0441\u0442\u043E\u0440\u043E\u043D\u0443 \u043C\u0430\u0448\u0438\u043D\u044B. \u0412\u0434\u043E\u043B\u044C \u043F\u0440\u043E\u0445\u043E\u0434\u0430 \u043F\u0435\u0440\u0435\u0434 \u0441\u0438\u0434\u0435\u043D\u044C\u044F\u043C\u0438 \u0442\u044F\u043D\u0435\u0442\u0441\u044F \u043F\u043E\u0440\u0443\u0447\u0435\u043D\u044C, \u0437\u0430 \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0443\u0434\u043E\u0431\u043D\u043E \u0434\u0435\u0440\u0436\u0430\u0442\u044C\u0441\u044F \u043F\u0440\u0438 \u043F\u043E\u0441\u0430\u0434\u043A\u0435."
      ),
      category: "\u042D\u0440\u0433\u043E\u043D\u043E\u043C\u0438\u043A\u0430 \u041A\u0411\u0420"
    }
  ];
  var jacClip = (key, alt, headline, detail) => ({
    ...photo("jac-screen-" + key + ".webp", alt, headline, detail, "jac-screen"),
    clip: "/wp-content/themes/prioritet-type-07/catalog/media/jac-screen-" + key + ".mp4"
  });
  var jacPump = (detail) => jacClip(
    "pump",
    "\u0420\u0430\u0431\u043E\u0442\u0430\u044E\u0449\u0438\u0439 \u043F\u0443\u043B\u044C\u0442 \u0441\u043E \u0441\u0445\u0435\u043C\u043E\u0439 \u043F\u043E\u0434\u0430\u0447\u0438 \u0432\u043E\u0434\u044B \u0438 \u043F\u0435\u043D\u044B \u0432 \u043D\u0430\u0441\u043E\u0441\u043D\u043E\u043C \u043E\u0442\u0441\u0435\u043A\u0435",
    "\u041F\u0443\u043B\u044C\u0442 \u043D\u0430\u0441\u043E\u0441\u0430",
    detail
  );
  var jacDriver = jacClip(
    "driver",
    "\u042D\u043A\u0440\u0430\u043D \u0441\u043E \u0441\u0445\u0435\u043C\u043E\u0439 \u043D\u0430\u0441\u043E\u0441\u043D\u043E\u0439 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0438 \u0440\u044F\u0434\u043E\u043C \u0441 \u0440\u0443\u043B\u0451\u043C JAC N120",
    "\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u0438\u0437 \u043A\u0430\u0431\u0438\u043D\u044B",
    "\u0421 \u044D\u043A\u0440\u0430\u043D\u0430 \u0440\u044F\u0434\u043E\u043C \u0441 \u0440\u0443\u043B\u0451\u043C \u043C\u043E\u0436\u043D\u043E \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u043F\u043E\u0434\u0430\u0447\u0435\u0439 \u0432\u043E\u0434\u044B \u0438 \u043F\u0435\u043D\u044B. \u041D\u0430 \u0441\u0445\u0435\u043C\u0435 \u0432\u0438\u0434\u043D\u044B \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u0435, \u043E\u0431\u043E\u0440\u043E\u0442\u044B \u043D\u0430\u0441\u043E\u0441\u0430 \u0438 \u043E\u0441\u0442\u0430\u0442\u043E\u043A \u0432\u043E\u0434\u044B \u0438 \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F."
  );
  var jacCrew = (key) => ({
    ...jacClip(
      key,
      "\u0412\u0438\u0434 \u0447\u0435\u0440\u0435\u0437 \u043E\u0442\u043A\u0440\u044B\u0442\u0443\u044E \u0434\u0432\u0435\u0440\u044C \u043D\u0430 \u043F\u0440\u043E\u0445\u043E\u0434 \u0438 \u044D\u043A\u0440\u0430\u043D \u043D\u0430\u0434 \u043E\u043A\u043D\u043E\u043C \u0432 \u043A\u0430\u0431\u0438\u043D\u0435 \u0431\u043E\u0435\u0432\u043E\u0433\u043E \u0440\u0430\u0441\u0447\u0451\u0442\u0430",
      "\u041A\u0430\u0431\u0438\u043D\u0430 \u0440\u0430\u0441\u0447\u0451\u0442\u0430",
      "\u041D\u0430\u0434 \u043E\u043A\u043D\u043E\u043C \u043C\u0435\u0436\u0434\u0443 \u043A\u0430\u0431\u0438\u043D\u0430\u043C\u0438 \u0440\u0430\u0441\u043F\u043E\u043B\u043E\u0436\u0435\u043D \u0448\u0438\u0440\u043E\u043A\u0438\u0439 \u044D\u043A\u0440\u0430\u043D. \u041D\u0430 \u043D\u0451\u043C \u0440\u0430\u0441\u0447\u0451\u0442 \u0432\u0438\u0434\u0438\u0442 \u0437\u0430\u0434\u0430\u043D\u0438\u0435 \u043E\u0442 \u0448\u0442\u0430\u0431\u0430, \u043A\u0430\u0440\u0442\u0443 \u0438 \u0432\u0440\u0435\u043C\u044F \u0441 \u043C\u043E\u043C\u0435\u043D\u0442\u0430 \u0432\u044B\u0437\u043E\u0432\u0430."
    ),
    category: "\u042D\u0440\u0433\u043E\u043D\u043E\u043C\u0438\u043A\u0430 \u041A\u0411\u0420"
  });
  var features = {
    "az-2-0-40-gaz-valdaj-12": [
      photo("valdaj/06.webp?v=2", "\u0412\u0445\u043E\u0434 \u0432 \u043A\u0430\u0431\u0438\u043D\u0443 \u0438 \u0437\u0430\u0434\u043D\u0438\u0439 \u0440\u044F\u0434 \u0441\u0438\u0434\u0435\u043D\u0438\u0439", "\u041A\u0430\u0431\u0438\u043D\u0430 \u0431\u043E\u0435\u0432\u043E\u0433\u043E \u0440\u0430\u0441\u0447\u0451\u0442\u0430", "\u0412 \u0441\u043F\u0438\u043D\u043A\u0430\u0445 \u0441\u0438\u0434\u0435\u043D\u0438\u0439 \u0437\u0430\u0434\u043D\u0435\u0433\u043E \u0440\u044F\u0434\u0430 \u0437\u0430\u043A\u0440\u0435\u043F\u043B\u0435\u043D\u044B \u0434\u044B\u0445\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0435 \u0430\u043F\u043F\u0430\u0440\u0430\u0442\u044B. \u0412\u0445\u043E\u0434 \u0432 \u043A\u0430\u0431\u0438\u043D\u0443 \u043F\u043E\u0434\u0441\u0432\u0435\u0447\u0435\u043D \u043F\u043E \u0431\u043E\u043A\u0430\u043C \u0438 \u0441\u0432\u0435\u0440\u0445\u0443.", "valdaj-cab"),
      levelGauge("valdaj", "\u0421\u0438\u043D\u044F\u044F \u0438 \u0437\u0435\u043B\u0451\u043D\u0430\u044F \u0448\u043A\u0430\u043B\u044B \u043C\u0435\u0436\u0434\u0443 \u0434\u0432\u0435\u0440\u044F\u043C\u0438 \u043A\u0430\u0431\u0438\u043D\u044B \u0432 \u043A\u0440\u0430\u0441\u043D\u043E\u0439 \u0440\u0430\u043C\u043A\u0435", jacGauge.detail),
      photo("valdaj/01.webp?v=2", "\u041E\u0442\u043A\u0440\u044B\u0442\u044B\u0435 \u043E\u0442\u0441\u0435\u043A\u0438 \u043B\u0435\u0432\u043E\u0433\u043E \u0431\u043E\u0440\u0442\u0430", "\u042D\u0440\u0433\u043E\u043D\u043E\u043C\u0438\u043A\u0430 \u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F", "\u0420\u0443\u043A\u0430\u0432\u0430, \u0438\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442\u044B \u0438 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u0435 \u0440\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u044B \u043F\u043E \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u043C \u043E\u0442\u0441\u0435\u043A\u0430\u043C \u0432\u0434\u043E\u043B\u044C \u0431\u043E\u0440\u0442\u0430. \u0420\u0430\u0441\u0447\u0451\u0442 \u043C\u043E\u0436\u0435\u0442 \u0441\u0440\u0430\u0437\u0443 \u0432\u0437\u044F\u0442\u044C \u043D\u0443\u0436\u043D\u043E\u0435 \u0441\u043D\u0430\u0440\u044F\u0436\u0435\u043D\u0438\u0435, \u0430 \u043F\u043E\u0441\u043B\u0435 \u0440\u0430\u0431\u043E\u0442\u044B \u0432\u0435\u0440\u043D\u0443\u0442\u044C \u0435\u0433\u043E \u043D\u0430 \u043C\u0435\u0441\u0442\u043E.", "valdaj-lockers"),
      photo("valdaj/07.webp?v=2", "\u0411\u043E\u043A\u043E\u0432\u0430\u044F \u043F\u043E\u0434\u0441\u0432\u0435\u0442\u043A\u0430 \u0438 \u043F\u043E\u0434\u043F\u0438\u0441\u0430\u043D\u043D\u044B\u0435 \u043F\u043E\u043B\u043A\u0438 \u0432 \u043E\u0442\u0441\u0435\u043A\u0435 \u0441 \u041F\u0422\u0412", "\u041F\u043E\u0434\u0441\u0432\u0435\u0442\u043A\u0430 \u043E\u0442\u0441\u0435\u043A\u043E\u0432 \u0441 \u041F\u0422\u0412", "\u0412\u0441\u0442\u0440\u043E\u0435\u043D\u043D\u044B\u0435 \u0441\u0432\u0435\u0442\u0438\u043B\u044C\u043D\u0438\u043A\u0438 \u043F\u043E \u0431\u043E\u043A\u0430\u043C \u043E\u0442\u0441\u0435\u043A\u043E\u0432 \u043F\u043E\u0434\u0441\u0432\u0435\u0447\u0438\u0432\u0430\u044E\u0442 \u043F\u043E\u043B\u043A\u0438 \u0438 \u043A\u0440\u0435\u043F\u043B\u0435\u043D\u0438\u044F. \u0414\u0430\u0436\u0435 \u0432 \u0442\u0435\u043C\u043D\u043E\u0442\u0435 \u0432\u0438\u0434\u043D\u044B \u043F\u043E\u0434\u043F\u0438\u0441\u0438 \u0438 \u0442\u043E\u0447\u043A\u0438 \u0444\u0438\u043A\u0441\u0430\u0446\u0438\u0438 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u044F.", "valdaj-valves")
    ],
    // AL-52_6520, sections 4.9–4.11. The lift and the basket are separate devices.
    al: [
      vehicle("\u041B\u0438\u0444\u0442 \u0432\u0434\u043E\u043B\u044C \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B", "\u041F\u043E \u043D\u0430\u043F\u0440\u0430\u0432\u043B\u044F\u044E\u0449\u0435\u0439 \u043B\u0438\u0444\u0442 \u0441\u043F\u0443\u0441\u043A\u0430\u0435\u0442\u0441\u044F \u0434\u043E \u0437\u0435\u043C\u043B\u0438. \u0415\u0433\u043E \u0433\u0440\u0443\u0437\u043E\u043F\u043E\u0434\u044A\u0451\u043C\u043D\u043E\u0441\u0442\u044C \u2014 \u043D\u0435 \u043C\u0435\u043D\u0435\u0435 200 \u043A\u0433. \u0412 \u043B\u0438\u0444\u0442\u0435 \u0434\u0432\u0430 \u0440\u044F\u0434\u0430 \u043F\u043E\u0440\u0443\u0447\u043D\u0435\u0439 \u0438 \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u0437\u044F\u0449\u0438\u0439 \u043F\u043E\u043B.", "90% 16%", 1.9),
      vehicle("\u0421\u044A\u0451\u043C\u043D\u0430\u044F \u043B\u044E\u043B\u044C\u043A\u0430", "\u041D\u0430 \u0432\u0435\u0440\u0448\u0438\u043D\u0435 \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B \u0443\u0441\u0442\u0430\u043D\u0430\u0432\u043B\u0438\u0432\u0430\u044E\u0442 \u043B\u044E\u043B\u044C\u043A\u0443 \u0441 \u043E\u0442\u043A\u0438\u0434\u043D\u043E\u0439 \u0441\u0442\u0443\u043F\u0435\u043D\u044C\u043A\u043E\u0439 \u0438 \u043F\u0440\u043E\u0436\u0435\u043A\u0442\u043E\u0440\u043E\u043C. \u041F\u043E\u0441\u043B\u0435 \u0441\u043D\u044F\u0442\u0438\u044F \u0435\u0451 \u043C\u043E\u0436\u043D\u043E \u043A\u0430\u0442\u0438\u0442\u044C \u043D\u0430 \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0445 \u043A\u043E\u043B\u0451\u0441\u0430\u0445.", "0% 0%", 2.15),
      support("\u0412\u044B\u0434\u0432\u0438\u0436\u043D\u044B\u0435 \u043E\u043F\u043E\u0440\u044B", "\u041E\u043F\u043E\u0440\u044B \u043C\u043E\u0436\u043D\u043E \u0432\u044B\u0434\u0432\u0438\u0433\u0430\u0442\u044C \u043D\u0430 \u0440\u0430\u0437\u043D\u0443\u044E \u0434\u043B\u0438\u043D\u0443. \u0414\u0430\u0442\u0447\u0438\u043A\u0438 \u043D\u0430 \u043E\u043F\u043E\u0440\u0430\u0445 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u044F\u044E\u0442 \u043F\u0440\u0435\u043F\u044F\u0442\u0441\u0442\u0432\u0438\u044F \u0438 \u043A\u043E\u043D\u0442\u0430\u043A\u0442 \u0441 \u0437\u0435\u043C\u043B\u0451\u0439.")
    ],
    "atsl-3-0-50-24-43118": [
      vehicle("\u041F\u043E\u0434\u0430\u0447\u0430 \u0441 \u0432\u044B\u0441\u043E\u0442\u044B", "\u041D\u0430 \u0432\u0435\u0440\u0445\u043D\u0435\u043C \u043A\u043E\u043B\u0435\u043D\u0435 \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B \u043F\u0440\u043E\u043B\u043E\u0436\u0435\u043D \u0441\u0443\u0445\u043E\u0442\u0440\u0443\u0431. \u041F\u043E \u043D\u0435\u043C\u0443 \u043E\u0433\u043D\u0435\u0442\u0443\u0448\u0430\u0449\u0435\u0435 \u0432\u0435\u0449\u0435\u0441\u0442\u0432\u043E \u043F\u043E\u0441\u0442\u0443\u043F\u0430\u0435\u0442 \u043A \u0441\u044A\u0451\u043C\u043D\u043E\u043C\u0443 \u043B\u0430\u0444\u0435\u0442\u043D\u043E\u043C\u0443 \u0441\u0442\u0432\u043E\u043B\u0443.", roof),
      vehicle("\u0410\u0432\u0430\u0440\u0438\u0439\u043D\u044B\u0439 \u043F\u0440\u0438\u0432\u043E\u0434", "\u0414\u043B\u044F \u0440\u0430\u0431\u043E\u0442\u044B \u0433\u0438\u0434\u0440\u043E\u0441\u0438\u0441\u0442\u0435\u043C\u044B \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B \u043F\u0440\u0435\u0434\u0443\u0441\u043C\u043E\u0442\u0440\u0435\u043D \u0440\u0435\u0437\u0435\u0440\u0432\u043D\u044B\u0439 \u044D\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u0430\u0441\u043E\u0441. \u041F\u0438\u0442\u0430\u043D\u0438\u0435 \u043F\u043E\u0441\u0442\u0443\u043F\u0430\u0435\u0442 \u043E\u0442 \u0430\u043A\u043A\u0443\u043C\u0443\u043B\u044F\u0442\u043E\u0440\u043E\u0432 \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044F.", rear, 1.3),
      ...crewCab
    ],
    "ats-3-0-30-jac-n120": [
      vehicle("\u0411\u0435\u0441\u043A\u0430\u0440\u043A\u0430\u0441\u043D\u044B\u0439 \u043A\u0443\u0437\u043E\u0432", "\u041A\u0443\u0437\u043E\u0432 \u043D\u0430\u0434\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0441\u043E\u0431\u0438\u0440\u0430\u044E\u0442 \u0438\u0437 \u0430\u043B\u044E\u043C\u0438\u043D\u0438\u0435\u0432\u044B\u0445 \u043B\u0438\u0441\u0442\u043E\u0432 \u0431\u0435\u0437 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E\u0433\u043E \u043A\u0430\u0440\u043A\u0430\u0441\u0430. \u0412 \u043F\u0435\u0440\u0435\u0434\u043D\u0435\u0439 \u0447\u0430\u0441\u0442\u0438 \u043D\u0430\u0434\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u0441 \u0440\u0443\u0447\u043D\u044B\u043C \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435\u043C."),
      jacPump("\u041D\u0430 \u044D\u043A\u0440\u0430\u043D\u0435 \u0432\u0438\u0434\u043D\u0430 \u0441\u0445\u0435\u043C\u0430 \u043F\u043E\u0434\u0430\u0447\u0438 \u0432\u043E\u0434\u044B \u0438 \u043F\u0435\u043D\u044B. \u041F\u0440\u0438 \u0437\u0430\u0431\u043E\u0440\u0435 \u0432\u043E\u0434\u044B \u0438\u0437 \u0432\u043E\u0434\u043E\u0451\u043C\u0430 \u043E\u043F\u0435\u0440\u0430\u0442\u043E\u0440 \u0432\u043A\u043B\u044E\u0447\u0430\u0435\u0442 \u0432\u0430\u043A\u0443\u0443\u043C\u043D\u0443\u044E \u0441\u0438\u0441\u0442\u0435\u043C\u0443 \u0441 \u043F\u0443\u043B\u044C\u0442\u0430. \u041F\u043E\u0441\u043B\u0435 \u0437\u0430\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F \u043D\u0430\u0441\u043E\u0441\u0430 \u043E\u043D\u0430 \u043E\u0442\u043A\u043B\u044E\u0447\u0430\u0435\u0442\u0441\u044F \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438."),
      jacDriver,
      jacCrew("crew"),
      crewCab[0]
    ],
    "ats-3-0-30-jac-n120-m": [
      jet("\u041B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B", "\u0420\u0430\u0441\u0445\u043E\u0434 \u0432\u043E\u0434\u044B \u0447\u0435\u0440\u0435\u0437 \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u0410\u0426-3,0-30 \u041C \u0441\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442 40 \u043B/\u0441."),
      jacPump("\u041D\u0430 \u044D\u043A\u0440\u0430\u043D\u0435 \u0432\u0438\u0434\u043D\u044B \u0441\u0445\u0435\u043C\u0430 \u043F\u043E\u0434\u0430\u0447\u0438 \u0432\u043E\u0434\u044B \u0438 \u043F\u0435\u043D\u044B \u0438 \u043F\u043E\u043A\u0430\u0437\u0430\u043D\u0438\u044F \u0434\u0430\u0442\u0447\u0438\u043A\u043E\u0432. \u041D\u0430\u0441\u043E\u0441 \u041D\u0426\u041F\u041A\u201140/100\u20114/400 \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u043D\u0430 \u0441\u0442\u0443\u043F\u0435\u043D\u044F\u0445 \u043D\u043E\u0440\u043C\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u0438 \u0432\u044B\u0441\u043E\u043A\u043E\u0433\u043E \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F."),
      jacDriver,
      equipment(
        "jac-m",
        "\u0422\u0440\u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u044B\u0445 \u043E\u0442\u0441\u0435\u043A\u0430 JAC N120 \u0441 \u0440\u0443\u043A\u0430\u0432\u0430\u043C\u0438 \u0438 \u043F\u043E\u0436\u0430\u0440\u043D\u044B\u043C\u0438 \u0441\u0442\u0432\u043E\u043B\u0430\u043C\u0438",
        "\u0421\u0440\u0435\u0434\u043D\u0438\u0439 \u043E\u0442\u0441\u0435\u043A \u0440\u0430\u0441\u043F\u043E\u043B\u043E\u0436\u0435\u043D \u043D\u0430\u0434 \u043A\u043E\u043B\u0451\u0441\u043D\u043E\u0439 \u0430\u0440\u043A\u043E\u0439. \u0412 \u0431\u043E\u043B\u0435\u0435 \u0432\u044B\u0441\u043E\u043A\u043E\u043C \u0437\u0430\u0434\u043D\u0435\u043C \u043E\u0442\u0441\u0435\u043A\u0435 \u043C\u043E\u0436\u043D\u043E \u0440\u0430\u0437\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0440\u0443\u043A\u0430\u0432\u0430 \u0432 \u0441\u043A\u0430\u0442\u043A\u0430\u0445.",
        "97% 47%",
        1.38
      ),
      jacGauge,
      jacCrew("crew-m"),
      crewCab[0]
    ],
    "ats-2-0-40-4-jac-n120": [
      pump("\u041A\u043E\u043C\u0431\u0438\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u043D\u0430\u0441\u043E\u0441", "\u041D\u0430 \u043C\u0430\u0448\u0438\u043D\u0435 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u041D\u0426\u041F\u041A-40/100-4/400 \u0441\u043E \u0441\u0442\u0443\u043F\u0435\u043D\u044F\u043C\u0438 \u043D\u043E\u0440\u043C\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u0438 \u0432\u044B\u0441\u043E\u043A\u043E\u0433\u043E \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F."),
      ...crewCab
    ],
    "ats-5-0-40-4-jac-n200-2": [
      pump("\u041E\u0431\u043E\u0433\u0440\u0435\u0432 \u043E\u0442\u0441\u0435\u043A\u0430", "\u0412 \u0437\u0430\u0434\u043D\u0435\u043C \u043E\u0442\u0441\u0435\u043A\u0435 \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 \u043D\u0430\u0441\u043E\u0441\u043E\u043C \u041D\u0426\u041F\u041A-40/100-4/400 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u0430\u0432\u0442\u043E\u043D\u043E\u043C\u043D\u044B\u0439 \u043E\u0442\u043E\u043F\u0438\u0442\u0435\u043B\u044C."),
      vehicle("\u0420\u0443\u043A\u0430\u0432 \u043D\u0430 \u043A\u0430\u0442\u0443\u0448\u043A\u0435", "\u0414\u043B\u044F \u043F\u043E\u0434\u0430\u0447\u0438 \u0432\u043E\u0434\u044B \u043F\u043E\u0434 \u0432\u044B\u0441\u043E\u043A\u0438\u043C \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u0435\u043C \u043F\u0440\u0435\u0434\u0443\u0441\u043C\u043E\u0442\u0440\u0435\u043D \u0441\u0442\u0432\u043E\u043B-\u0440\u0430\u0441\u043F\u044B\u043B\u0438\u0442\u0435\u043B\u044C. \u0414\u043B\u0438\u043D\u0430 \u0440\u0443\u043A\u0430\u0432\u0430 \u043D\u0430 \u043A\u0430\u0442\u0443\u0448\u043A\u0435 \u2014 60 \u043C.", rear),
      { ...crewCab[0], detail: "\u0412 \u0441\u043F\u0438\u043D\u043A\u0430\u0445 \u0441\u0438\u0434\u0435\u043D\u0438\u0439 \u0437\u0430\u043A\u0440\u0435\u043F\u043B\u044F\u044E\u0442 \u0434\u044B\u0445\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0435 \u0430\u043F\u043F\u0430\u0440\u0430\u0442\u044B \u0441 \u043E\u0434\u043D\u0438\u043C \u0438\u043B\u0438 \u0434\u0432\u0443\u043C\u044F \u0431\u0430\u043B\u043B\u043E\u043D\u0430\u043C\u0438. \u041F\u043E\u0434 \u0441\u0438\u0434\u0435\u043D\u044C\u044F\u043C\u0438 \u0440\u0430\u0441\u043F\u043E\u043B\u043E\u0436\u0435\u043D \u0440\u0443\u043D\u0434\u0443\u043A." },
      crewCab[1]
    ],
    "ats-4-0-50-4-amt-4x2": [
      monitor("\u0421\u0442\u0430\u0446\u0438\u043E\u043D\u0430\u0440\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B", "\u041D\u0430 \u0430\u0432\u0442\u043E\u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0435 \u0410\u041C\u0422 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u041B\u0421\u0414-\u042140\u0423."),
      vehicle("\u041B\u0438\u043D\u0438\u044F \u0432\u044B\u0441\u043E\u043A\u043E\u0433\u043E \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F", "\u0412 \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442 \u0432\u0445\u043E\u0434\u0438\u0442 \u043A\u0430\u0442\u0443\u0448\u043A\u0430 \u0441 60-\u043C\u0435\u0442\u0440\u043E\u0432\u044B\u043C \u0440\u0443\u043A\u0430\u0432\u043E\u043C \u0432\u044B\u0441\u043E\u043A\u043E\u0433\u043E \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F.", rear),
      ...crewCab
    ],
    "ats-3-0-50-4-43502-2k": [
      vehicle("\u0418\u0441\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0435 1\u041A", "\u041D\u0430 \u041A\u0410\u041C\u0410\u0417\u0435 43502 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430 \u043E\u0434\u043D\u043E\u0440\u044F\u0434\u043D\u0430\u044F \u0434\u0432\u0443\u0445\u0434\u0432\u0435\u0440\u043D\u0430\u044F \u043A\u0430\u0431\u0438\u043D\u0430 \u043D\u0430 \u0442\u0440\u0438 \u043C\u0435\u0441\u0442\u0430.", "20% 50%"),
      pump("\u041F\u043E\u0434\u0430\u0447\u0430 \u0432\u043E\u0434\u044B", "\u0410\u0432\u0442\u043E\u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u043E\u0441\u043D\u0430\u0449\u0435\u043D\u0430 \u043A\u043E\u043C\u0431\u0438\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u043C \u043D\u0430\u0441\u043E\u0441\u043E\u043C \u041D\u0426\u041F\u041A-50/100-4/400.")
    ],
    "ats-3-0-50-4-43502-2k-2": [
      vehicle("\u041E\u0431\u043E\u0433\u0440\u0435\u0432 \u043E\u0442\u0441\u0435\u043A\u0430", "\u0412 \u0438\u0441\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0438 2\u041A \u0437\u0430\u0434\u043D\u0438\u0439 \u043E\u0442\u0441\u0435\u043A \u043D\u0430\u0434\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0434\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u043E \u043E\u0431\u043E\u0433\u0440\u0435\u0432\u0430\u0435\u0442\u0441\u044F.", rear),
      coupling("\u0417\u0430\u0431\u043E\u0440 \u0432\u043E\u0434\u044B", "\u041D\u0430\u0441\u043E\u0441 \u043C\u043E\u0436\u0435\u0442 \u0437\u0430\u0431\u0438\u0440\u0430\u0442\u044C \u0432\u043E\u0434\u0443 \u0438\u0437 \u0432\u043E\u0434\u043E\u0451\u043C\u0430 \u0438\u043B\u0438 \u043E\u0442 \u043F\u043E\u0436\u0430\u0440\u043D\u043E\u0433\u043E \u0433\u0438\u0434\u0440\u0430\u043D\u0442\u0430. \u041F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C \u043C\u043E\u0436\u043D\u043E \u043F\u043E\u0434\u0430\u0432\u0430\u0442\u044C \u0438\u0437 \u0432\u043D\u0435\u0448\u043D\u0435\u0439 \u0451\u043C\u043A\u043E\u0441\u0442\u0438."),
      cabGauge,
      ...crewCab
    ],
    "ats-3-2-40-4-43265": [
      vehicle("\u0421\u0442\u0435\u043A\u043B\u043E\u043F\u043B\u0430\u0441\u0442\u0438\u043A\u043E\u0432\u044B\u0435 \u0451\u043C\u043A\u043E\u0441\u0442\u0438", "\u0418 \u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u0434\u043B\u044F \u0432\u043E\u0434\u044B, \u0438 \u0431\u0430\u043A \u0434\u043B\u044F \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F \u0438\u0437\u0433\u043E\u0442\u043E\u0432\u043B\u0435\u043D\u044B \u0438\u0437 \u0441\u0442\u0435\u043A\u043B\u043E\u043F\u043B\u0430\u0441\u0442\u0438\u043A\u0430."),
      pump("\u0414\u0432\u0435 \u0441\u0442\u0443\u043F\u0435\u043D\u0438 \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F", "\u041D\u0430 \u041A\u0410\u041C\u0410\u0417\u0435 43265 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u043A\u043E\u043C\u0431\u0438\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u043D\u0430\u0441\u043E\u0441 \u041D\u0426\u041F\u041A 40/100-4/400 \u0434\u043B\u044F \u0440\u0430\u0431\u043E\u0442\u044B \u043F\u0440\u0438 \u043D\u043E\u0440\u043C\u0430\u043B\u044C\u043D\u043E\u043C \u0438 \u0432\u044B\u0441\u043E\u043A\u043E\u043C \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u0438."),
      cabGauge,
      ...crewCab
    ],
    "ats-4-0-50-4-63934-3": [
      vehicle("\u0410\u043B\u044E\u043C\u0438\u043D\u0438\u0435\u0432\u0430\u044F \u043D\u0430\u0434\u0441\u0442\u0440\u043E\u0439\u043A\u0430", "\u041A\u0430\u0440\u043A\u0430\u0441 \u0441\u043E\u0431\u0438\u0440\u0430\u044E\u0442 \u0438\u0437 \u0430\u043B\u044E\u043C\u0438\u043D\u0438\u0435\u0432\u043E\u0433\u043E \u043F\u0440\u043E\u0444\u0438\u043B\u044F. \u041B\u0438\u0441\u0442\u044B \u043E\u0431\u0448\u0438\u0432\u043A\u0438 \u043F\u0440\u0438\u043A\u043B\u0435\u0438\u0432\u0430\u044E\u0442 \u043A \u043D\u0435\u043C\u0443, \u0430 \u043E\u0442\u0441\u0435\u043A\u0438 \u0437\u0430\u043A\u0440\u044B\u0432\u0430\u044E\u0442 \u0448\u0442\u043E\u0440\u043D\u044B\u043C\u0438 \u0434\u0432\u0435\u0440\u044F\u043C\u0438."),
      lights,
      ...crewCab
    ],
    "ats-4-0-50-4-63934": [
      monitor("\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u0441 \u043F\u0443\u043B\u044C\u0442\u0430", "\u0411\u044B\u0441\u0442\u0440\u043E\u0441\u044A\u0451\u043C\u043D\u044B\u0439 \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u041B\u0421-\u041F/\u042140\u0423 \u043E\u0441\u043D\u0430\u0449\u0451\u043D \u0434\u0438\u0441\u0442\u0430\u043D\u0446\u0438\u043E\u043D\u043D\u044B\u043C \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435\u043C."),
      pump("\u041D\u0430\u0441\u043E\u0441 \u0432 \u0437\u0430\u0434\u043D\u0435\u043C \u043E\u0442\u0441\u0435\u043A\u0435", "\u041F\u0440\u0438 \u043D\u043E\u0440\u043C\u0430\u043B\u044C\u043D\u043E\u043C \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u0438 \u043D\u0430\u0441\u043E\u0441 \u043F\u043E\u0434\u0430\u0451\u0442 50 \u043B/\u0441 \u0441 \u043D\u0430\u043F\u043E\u0440\u043E\u043C 100 \u043C. \u041D\u0430 \u0441\u0442\u0443\u043F\u0435\u043D\u0438 \u0432\u044B\u0441\u043E\u043A\u043E\u0433\u043E \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F \u043D\u0430\u043F\u043E\u0440 \u0441\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442 \u043D\u0435 \u043C\u0435\u043D\u0435\u0435 400 \u043C \u043F\u0440\u0438 \u043F\u043E\u0434\u0430\u0447\u0435 4 \u043B/\u0441."),
      ...crewCab
    ],
    "ats-6-0-40-5557": [
      vehicle("\u0412\u043E\u043B\u043D\u043E\u043B\u043E\u043C\u044B \u0432 \u0446\u0438\u0441\u0442\u0435\u0440\u043D\u0435", "\u0412\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0438\u0435 \u043F\u0435\u0440\u0435\u0433\u043E\u0440\u043E\u0434\u043A\u0438 \u0433\u0430\u0441\u044F\u0442 \u043A\u043E\u043B\u0435\u0431\u0430\u043D\u0438\u044F \u0432\u043E\u0434\u044B \u043F\u0440\u0438 \u0440\u0430\u0437\u0433\u043E\u043D\u0435, \u0442\u043E\u0440\u043C\u043E\u0436\u0435\u043D\u0438\u0438 \u0438 \u043D\u0430 \u043F\u043E\u0432\u043E\u0440\u043E\u0442\u0430\u0445."),
      jet("\u041B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B", "\u041F\u0440\u043E\u0438\u0437\u0432\u043E\u0434\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0441\u0442\u0430\u0446\u0438\u043E\u043D\u0430\u0440\u043D\u043E\u0433\u043E \u0441\u0442\u0432\u043E\u043B\u0430 \u041B\u0421-\u042140\u0423 \u2014 40 \u043B/\u0441.")
    ],
    "ats-6-0-50-43118-2": [removable, lights, cabGauge, ...crewCab],
    "ats-6-0-70-4320-2": [
      vehicle("\u041F\u043E\u0434\u043E\u0433\u0440\u0435\u0432 \u0446\u0438\u0441\u0442\u0435\u0440\u043D\u044B", "\u0426\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u0443\u0442\u0435\u043F\u043B\u0435\u043D\u0430 \u0438 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0430 \u0441\u0438\u0441\u0442\u0435\u043C\u043E\u0439 \u0433\u0438\u0434\u0440\u043E\u043F\u043E\u0434\u043E\u0433\u0440\u0435\u0432\u0430. \u0426\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u0438 \u0431\u0430\u043A \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F \u0438\u0437\u0433\u043E\u0442\u043E\u0432\u043B\u0435\u043D\u044B \u0438\u0437 \u0441\u0442\u0435\u043A\u043B\u043E\u043F\u043B\u0430\u0441\u0442\u0438\u043A\u0430."),
      pump("\u041D\u0430\u0441\u043E\u0441\u043D\u044B\u0439 \u043E\u0442\u0441\u0435\u043A", "\u0412 \u0437\u0430\u0434\u043D\u0435\u043C \u043E\u0442\u0441\u0435\u043A\u0435 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u043D\u0430\u0441\u043E\u0441 \u041D\u0426\u041F\u041D 70/100. \u041F\u0440\u0438 \u043D\u0430\u043F\u043E\u0440\u0435 100 \u043C \u043E\u043D \u043F\u043E\u0434\u0430\u0451\u0442 70 \u043B/\u0441."),
      ...crewCab
    ],
    "ats-7-0-70-43118": [
      jet("\u041F\u043E\u0434\u0430\u0447\u0430 \u0447\u0435\u0440\u0435\u0437 \u0441\u0442\u0432\u043E\u043B", "\u041F\u043E\u0434\u0430\u0447\u0430 \u043D\u0430\u0441\u043E\u0441\u0430 \u0432 \u0437\u0430\u0434\u043D\u0435\u043C \u043E\u0442\u0441\u0435\u043A\u0435 \u0441\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442 70 \u043B/\u0441. \u0420\u0430\u0441\u0445\u043E\u0434 \u0447\u0435\u0440\u0435\u0437 \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u2014 60 \u043B/\u0441."),
      cabGauge,
      ...crewCab
    ],
    "ats-10-0-70-6520": [
      vehicle("\u041C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B \u0451\u043C\u043A\u043E\u0441\u0442\u0435\u0439", "\u0426\u0438\u0441\u0442\u0435\u0440\u043D\u0430 \u0434\u043B\u044F \u0432\u043E\u0434\u044B \u0438\u0437\u0433\u043E\u0442\u043E\u0432\u043B\u0435\u043D\u0430 \u0438\u0437 \u043A\u043E\u043D\u0441\u0442\u0440\u0443\u043A\u0446\u0438\u043E\u043D\u043D\u043E\u0439 \u0441\u0442\u0430\u043B\u0438, \u0431\u0430\u043A \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F \u2014 \u0438\u0437 \u043F\u043E\u043B\u0438\u044D\u0442\u0438\u043B\u0435\u043D\u0430 \u043D\u0438\u0437\u043A\u043E\u0433\u043E \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F."),
      pump("\u0417\u0430\u0431\u043E\u0440 \u0432\u043E\u0434\u044B", "\u0412 \u0437\u0430\u0434\u043D\u0435\u043C \u043E\u0442\u0441\u0435\u043A\u0435 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u043D\u0430\u0441\u043E\u0441 \u041D\u0426\u041F\u041D 40/100. \u041E\u043D \u043C\u043E\u0436\u0435\u0442 \u0437\u0430\u0431\u0438\u0440\u0430\u0442\u044C \u0432\u043E\u0434\u0443 \u0438\u0437 \u0432\u043E\u0434\u043E\u0451\u043C\u0430 \u0438\u043B\u0438 \u043E\u0442 \u043F\u043E\u0436\u0430\u0440\u043D\u043E\u0433\u043E \u0433\u0438\u0434\u0440\u0430\u043D\u0442\u0430."),
      equipment(
        "ac10",
        "\u0420\u0443\u0447\u043D\u043E\u0439 \u0438\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442 \u043D\u0430 \u043A\u0440\u0435\u043F\u043B\u0435\u043D\u0438\u044F\u0445 \u0432 \u0443\u0437\u043A\u043E\u043C \u043E\u0442\u0441\u0435\u043A\u0435 \u0437\u0430 \u043A\u0430\u0431\u0438\u043D\u043E\u0439",
        "\u0412 \u0443\u0437\u043A\u043E\u043C \u043E\u0442\u0441\u0435\u043A\u0435 \u0437\u0430 \u043A\u0430\u0431\u0438\u043D\u043E\u0439 \u0434\u043B\u0438\u043D\u043D\u044B\u0439 \u0440\u0443\u0447\u043D\u043E\u0439 \u0438\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442 \u043C\u043E\u0436\u043D\u043E \u0437\u0430\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u0432\u0435\u0440\u0442\u0438\u043A\u0430\u043B\u044C\u043D\u043E.",
        "49% 45%",
        1.65
      ),
      ...crewCab
    ],
    "ats-3-0-50-4-43502-lk-krona": [
      {
        ...photo(
          "krona-guard.webp",
          "\u0417\u0430\u0449\u0438\u0442\u043D\u0430\u044F \u0440\u0435\u0448\u0451\u0442\u043A\u0430 \u043F\u0435\u0440\u0435\u0434 \u043B\u043E\u0431\u043E\u0432\u044B\u043C \u0441\u0442\u0435\u043A\u043B\u043E\u043C \xAB\u041A\u0440\u043E\u043D\u044B\xBB \u0432 \u043B\u0435\u0441\u0443",
          "\u0417\u0430\u0449\u0438\u0442\u0430 \u043A\u0430\u0431\u0438\u043D\u044B",
          "\u041F\u0440\u0438 \u0434\u0432\u0438\u0436\u0435\u043D\u0438\u0438 \u0447\u0435\u0440\u0435\u0437 \u0433\u0443\u0441\u0442\u043E\u0439 \u043B\u0435\u0441 \u0432\u0435\u0442\u043A\u0438 \u0441\u043A\u043E\u043B\u044C\u0437\u044F\u0442 \u043F\u043E \u043C\u0435\u0442\u0430\u043B\u043B\u0438\u0447\u0435\u0441\u043A\u043E\u0439 \u0440\u0435\u0448\u0451\u0442\u043A\u0435 \u043F\u0435\u0440\u0435\u0434 \u043B\u043E\u0431\u043E\u0432\u044B\u043C \u0441\u0442\u0435\u043A\u043B\u043E\u043C."
        ),
        clip: new URL(window.OFFLINE_ROOT + "wp-content/themes/prioritet-type-07/catalog/media/krona-guard.mp4", location.href).href
      },
      {
        ...photo(
          "krona-spray.webp",
          "\u0424\u043E\u0440\u0441\u0443\u043D\u043A\u0438 \u043E\u0440\u043E\u0448\u0430\u044E\u0442 \u043A\u0430\u0431\u0438\u043D\u0443, \u043A\u0443\u0437\u043E\u0432 \u0438 \u043A\u043E\u043B\u0451\u0441\u0430 \u043B\u0435\u0441\u043D\u043E\u0439 \u0430\u0432\u0442\u043E\u0446\u0438\u0441\u0442\u0435\u0440\u043D\u044B",
          "\u0421\u0438\u0441\u0442\u0435\u043C\u0430 \u0441\u0430\u043C\u043E\u043E\u0440\u043E\u0448\u0435\u043D\u0438\u044F",
          "\u041A\u043E\u0433\u0434\u0430 \xAB\u041A\u0440\u043E\u043D\u0430\xBB \u0438\u0434\u0451\u0442 \u043F\u043E \u0433\u043E\u0440\u044F\u0449\u0435\u043C\u0443 \u043B\u0435\u0441\u0443, \u0441\u0438\u0441\u0442\u0435\u043C\u0430 \u043E\u0440\u043E\u0448\u0430\u0435\u0442 \u043A\u0430\u0431\u0438\u043D\u0443 \u0438 \u043A\u0443\u0437\u043E\u0432. \u041E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0435 \u0444\u043E\u0440\u0441\u0443\u043D\u043A\u0438 \u0432 \u043A\u043E\u043B\u0451\u0441\u043D\u044B\u0445 \u0430\u0440\u043A\u0430\u0445 \u043F\u043E\u0434\u0430\u044E\u0442 \u0432\u043E\u0434\u0443 \u043F\u0440\u044F\u043C\u043E \u043D\u0430 \u0448\u0438\u043D\u044B."
        ),
        clip: new URL(window.OFFLINE_ROOT + "wp-content/themes/prioritet-type-07/catalog/media/krona-spray.mp4", location.href).href
      },
      {
        ...photo(
          "aa-monitor.webp",
          "\u041F\u0435\u0440\u0435\u043D\u043E\u0441\u043D\u043E\u0439 \u043F\u0443\u043B\u044C\u0442 \u0438 \u043F\u043E\u0432\u043E\u0440\u043E\u0442 \u043B\u0430\u0444\u0435\u0442\u043D\u043E\u0433\u043E \u0441\u0442\u0432\u043E\u043B\u0430 \u043D\u0430 \u043A\u0440\u044B\u0448\u0435 \u0410\u0410-12,0-70",
          "\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u0441\u0442\u0432\u043E\u043B\u043E\u043C",
          "\u041D\u0430 \xAB\u041A\u0440\u043E\u043D\u0435\xBB \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u0431\u044B\u0441\u0442\u0440\u043E\u0441\u044A\u0451\u043C\u043D\u044B\u0439 \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u041B\u0421\u0414-(10-20) \u0423. \u041E\u043F\u0435\u0440\u0430\u0442\u043E\u0440 \u043D\u0430\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442 \u0435\u0433\u043E \u0441 \u043F\u043E\u043C\u043E\u0449\u044C\u044E \u0434\u0438\u0441\u0442\u0430\u043D\u0446\u0438\u043E\u043D\u043D\u043E\u0433\u043E \u043F\u0443\u043B\u044C\u0442\u0430."
        ),
        clip: new URL(window.OFFLINE_ROOT + "wp-content/themes/prioritet-type-07/catalog/media/aa-monitor.mp4", location.href).href,
        example: "\u041D\u0430 \u0432\u0438\u0434\u0435\u043E \u0410\u0410-12,0-70"
      }
    ],
    "ppp-48-65222": [
      support("\u0423\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u043D\u0430 \u043E\u043F\u043E\u0440\u044B", "\u0421\u0438\u0441\u0442\u0435\u043C\u0430 \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438 \u0432\u044B\u0440\u0430\u0432\u043D\u0438\u0432\u0430\u0435\u0442 \u043F\u043E\u0434\u044A\u0451\u043C\u043D\u0438\u043A. \u0414\u0430\u0442\u0447\u0438\u043A\u0438 \u043A\u043E\u043D\u0442\u0440\u043E\u043B\u0438\u0440\u0443\u044E\u0442 \u043A\u043E\u043D\u0442\u0430\u043A\u0442 \u043E\u043F\u043E\u0440 \u0441 \u0437\u0435\u043C\u043B\u0451\u0439.", "\u041D\u0430 \u043F\u0440\u0438\u043C\u0435\u0440\u0435 \u0410\u041B-52"),
      photo("ppp48-boom.png", "\u0421\u0442\u0440\u0435\u043B\u0430 \u041F\u041F\u041F-48 \u0432 \u0442\u0440\u0430\u043D\u0441\u043F\u043E\u0440\u0442\u043D\u043E\u043C \u043F\u043E\u043B\u043E\u0436\u0435\u043D\u0438\u0438", "\u0421\u043B\u0438\u0432 \u0432\u043E\u0434\u044B", "\u0412\u043E\u0434\u0430 \u0438\u0437 \u0431\u0430\u043B\u043A\u0438 \u0441\u043B\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438. \u0414\u043B\u044F \u0440\u0443\u0447\u043D\u043E\u0433\u043E \u0441\u043B\u0438\u0432\u0430 \u043F\u0440\u0435\u0434\u0443\u0441\u043C\u043E\u0442\u0440\u0435\u043D \u0440\u044B\u0447\u0430\u0433."),
      crane
    ],
    "ppp-48-amt-nv": [
      support("\u0423\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u043D\u0430 \u043E\u043F\u043E\u0440\u044B", "\u041F\u043E\u0434\u044A\u0451\u043C\u043D\u0438\u043A \u043E\u0441\u043D\u0430\u0449\u0451\u043D \u0441\u0438\u0441\u0442\u0435\u043C\u043E\u0439 \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u043E\u0433\u043E \u0432\u044B\u0440\u0430\u0432\u043D\u0438\u0432\u0430\u043D\u0438\u044F \u0438 \u0434\u0430\u0442\u0447\u0438\u043A\u0430\u043C\u0438 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u0430 \u043E\u043F\u043E\u0440 \u0441 \u0437\u0435\u043C\u043B\u0451\u0439.", "\u041D\u0430 \u043F\u0440\u0438\u043C\u0435\u0440\u0435 \u0410\u041B-52"),
      crane
    ],
    "ppp-38-3-3-100-63934": [
      vehicle("\u0414\u0432\u0430 \u043F\u0443\u043B\u044C\u0442\u0430", "\u041E\u043F\u0435\u0440\u0430\u0442\u043E\u0440 \u043C\u043E\u0436\u0435\u0442 \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u043F\u043E\u0432\u043E\u0440\u043E\u0442\u043D\u043E\u0439 \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u043E\u0439 \u0438 \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u043C \u0441\u0442\u0432\u043E\u043B\u043E\u043C \u0441 \u0440\u0430\u0431\u043E\u0447\u0435\u0433\u043E \u043C\u0435\u0441\u0442\u0430 \u043D\u0430 \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0435 \u0438\u043B\u0438 \u0441 \u043F\u0435\u0440\u0435\u043D\u043E\u0441\u043D\u043E\u0433\u043E \u043F\u0443\u043B\u044C\u0442\u0430.", roof),
      coupling("\u041F\u043E\u0434\u0430\u0447\u0430 \u043F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F", "\u041F\u0435\u043D\u043E\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C \u043C\u043E\u0436\u043D\u043E \u043F\u043E\u0434\u0430\u0432\u0430\u0442\u044C \u0438\u0437 \u0432\u0441\u0442\u0440\u043E\u0435\u043D\u043D\u043E\u0433\u043E \u0431\u0430\u043A\u0430 \u0438\u043B\u0438 \u0437\u0430\u0431\u0438\u0440\u0430\u0442\u044C \u043F\u043E \u0440\u0443\u043A\u0430\u0432\u0443 \u0438\u0437 \u0432\u043D\u0435\u0448\u043D\u0435\u0439 \u0451\u043C\u043A\u043E\u0441\u0442\u0438.")
    ],
    "aps-3-0-50-43265-2": [
      vehicle("\u0413\u0438\u0434\u0440\u043E\u0430\u0431\u0440\u0430\u0437\u0438\u0432\u043D\u0430\u044F \u0440\u0435\u0437\u043A\u0430", "\u0423\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u043E\u0441\u043D\u0430\u0449\u0435\u043D\u0430 \u0434\u0432\u0443\u043C\u044F \u0440\u0435\u0437\u0435\u0440\u0432\u0443\u0430\u0440\u0430\u043C\u0438 \u0434\u043B\u044F \u0430\u0431\u0440\u0430\u0437\u0438\u0432\u0430. \u041F\u043E\u043A\u0430 \u043E\u0434\u0438\u043D \u043F\u043E\u0434\u0430\u0451\u0442 \u0430\u0431\u0440\u0430\u0437\u0438\u0432 \u0432 \u0441\u0442\u0440\u0443\u044E \u0432\u043E\u0434\u044B, \u0432\u0442\u043E\u0440\u043E\u0439 \u043C\u043E\u0436\u043D\u043E \u0437\u0430\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C."),
      locker("\u041F\u043E\u043B\u043A\u0438 \u0434\u043B\u044F \u0438\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442\u0430", "\u0417\u0430 \u0448\u0442\u043E\u0440\u043D\u044B\u043C\u0438 \u0434\u0432\u0435\u0440\u044F\u043C\u0438 \u0440\u0430\u0441\u043F\u043E\u043B\u043E\u0436\u0435\u043D\u044B \u0432\u044B\u0434\u0432\u0438\u0436\u043D\u044B\u0435 \u0438 \u043F\u043E\u0432\u043E\u0440\u043E\u0442\u043D\u044B\u0435 \u043F\u043E\u043B\u043A\u0438 \u0434\u043B\u044F \u043F\u043E\u0436\u0430\u0440\u043D\u043E-\u0442\u0435\u0445\u043D\u0438\u0447\u0435\u0441\u043A\u043E\u0433\u043E \u0432\u043E\u043E\u0440\u0443\u0436\u0435\u043D\u0438\u044F."),
      cabGauge,
      { ...crewCab[0], detail: "\u041F\u043E\u0434\u0433\u043E\u043B\u043E\u0432\u043D\u0438\u043A\u0438 \u043E\u0442\u043A\u0438\u0434\u044B\u0432\u0430\u044E\u0442\u0441\u044F. \u0412 \u0441\u043F\u0438\u043D\u043A\u0430\u0445 \u0441\u0438\u0434\u0435\u043D\u0438\u0439 \u043F\u0440\u0435\u0434\u0443\u0441\u043C\u043E\u0442\u0440\u0435\u043D\u044B \u043A\u0440\u0435\u043F\u043B\u0435\u043D\u0438\u044F \u0434\u043B\u044F \u0434\u044B\u0445\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0445 \u0430\u043F\u043F\u0430\u0440\u0430\u0442\u043E\u0432 \u0441 \u043E\u0434\u043D\u0438\u043C \u0438\u043B\u0438 \u0434\u0432\u0443\u043C\u044F \u0431\u0430\u043B\u043B\u043E\u043D\u0430\u043C\u0438." },
      crewCab[1]
    ],
    "ats-3-0-30-jac-n120-mchs-2": [
      photo(
        "asa-kit.webp",
        "\u0412\u0430\u043A\u0443\u0443\u043C\u043D\u0430\u044F \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u0423\u0412\u041C-1, \u0440\u0435\u0437\u0435\u0440\u0432\u0443\u0430\u0440 \u0441 \u043A\u0440\u044B\u0448\u0435\u0439 \u0438 \u043F\u0435\u0440\u0435\u043D\u043E\u0441\u043D\u043E\u0435 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u0435",
        "\u0421\u0431\u043E\u0440 \u043D\u0435\u0444\u0442\u0435\u043F\u0440\u043E\u0434\u0443\u043A\u0442\u043E\u0432",
        "\u0412\u0430\u043A\u0443\u0443\u043C\u043D\u044B\u0435 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0438 \u0423\u0412\u041C-1 \u0441\u043E\u0431\u0438\u0440\u0430\u044E\u0442 \u043D\u0435\u0444\u0442\u0435\u043F\u0440\u043E\u0434\u0443\u043A\u0442\u044B. \u0414\u043B\u044F \u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E\u0433\u043E \u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F \u043D\u0430 \u043C\u0435\u0441\u0442\u0435 \u0440\u0430\u0437\u043B\u0438\u0432\u0430 \u0440\u0430\u0441\u0447\u0451\u0442 \u0440\u0430\u0437\u0432\u043E\u0440\u0430\u0447\u0438\u0432\u0430\u0435\u0442 \u043A\u0430\u0440\u043A\u0430\u0441\u043D\u044B\u0435 \u0440\u0435\u0437\u0435\u0440\u0432\u0443\u0430\u0440\u044B \u0420\u041A-10 \u0441 \u043A\u0440\u044B\u0448\u0435\u0439.",
        "asa-kit"
      ),
      photo(
        "asa-side.webp",
        "\u0411\u043E\u0440\u0442 \u0410\u0421\u0410 \u0441 \u043F\u043E\u0434\u043D\u044F\u0442\u044B\u043C\u0438 \u0448\u0442\u043E\u0440\u043D\u044B\u043C\u0438 \u0434\u0432\u0435\u0440\u044F\u043C\u0438 \u0438 \u0434\u0432\u0443\u043C\u044F \u0440\u044F\u0434\u0430\u043C\u0438 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u044F",
        "\u0414\u0432\u0430 \u044F\u0440\u0443\u0441\u0430 \u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F",
        "\u041D\u0430 \u0432\u0435\u0440\u0445\u043D\u0435\u043C \u044F\u0440\u0443\u0441\u0435 \u0441 \u043E\u0431\u043E\u0438\u0445 \u0431\u043E\u0440\u0442\u043E\u0432 \u0443\u043B\u043E\u0436\u0435\u043D\u044B 12 \u0440\u0430\u0437\u0431\u043E\u0440\u043D\u044B\u0445 \u0440\u0435\u0437\u0435\u0440\u0432\u0443\u0430\u0440\u043E\u0432. \u041F\u043E\u0434 \u043D\u0438\u043C\u0438 \u0440\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u044B \u0448\u0435\u0441\u0442\u044C \u0432\u0430\u043A\u0443\u0443\u043C\u043D\u044B\u0445 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043E\u043A.",
        "asa-side"
      ),
      photo(
        "asa-vacuum.webp",
        "\u0423\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u0423\u0412\u041C-1 \u0432 \u043E\u0440\u0430\u043D\u0436\u0435\u0432\u043E\u0439 \u0440\u0430\u043C\u0435 \u043D\u0430 \u043D\u0438\u0436\u043D\u0435\u043C \u044F\u0440\u0443\u0441\u0435 \u043E\u0442\u0441\u0435\u043A\u0430",
        "\u0412\u0430\u043A\u0443\u0443\u043C\u043D\u0430\u044F \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430",
        "\u041F\u0440\u043E\u0438\u0437\u0432\u043E\u0434\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u043E\u0434\u043D\u043E\u0439 \u0423\u0412\u041C-1 \u0434\u043E\u0441\u0442\u0438\u0433\u0430\u0435\u0442 30 \u043C\xB3/\u0447. \u0427\u0442\u043E\u0431\u044B \u0432\u044B\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0443, \u0440\u0430\u0441\u0447\u0451\u0442 \u0432\u044B\u043A\u0430\u0442\u044B\u0432\u0430\u0435\u0442 \u0435\u0451 \u0438\u0437 \u043E\u0442\u0441\u0435\u043A\u0430 \u043F\u043E \u043F\u0430\u043D\u0434\u0443\u0441\u0430\u043C.",
        "asa-vacuum"
      ),
      photo(
        "asa-rear.webp",
        "\u041E\u0442\u043A\u0440\u044B\u0442\u044B\u0435 \u0437\u0430\u0434\u043D\u0438\u0435 \u043E\u0442\u0441\u0435\u043A\u0438 \u0410\u0421\u0410 \u0441 \u0433\u0435\u043D\u0435\u0440\u0430\u0442\u043E\u0440\u0430\u043C\u0438 \u0432 \u043D\u0438\u0436\u043D\u0435\u043C \u0440\u044F\u0434\u0443",
        "\u0417\u0430\u0434\u043D\u0438\u0435 \u043E\u0442\u0441\u0435\u043A\u0438",
        "\u0412 \u043A\u0430\u0436\u0434\u043E\u043C \u0438\u0437 \u0434\u0432\u0443\u0445 \u043E\u0442\u0441\u0435\u043A\u043E\u0432 \u0441\u0432\u0435\u0440\u0445\u0443 \u0443\u043B\u043E\u0436\u0435\u043D\u044B \u0434\u0435\u0441\u044F\u0442\u044C \u0440\u0443\u043A\u0430\u0432\u043E\u0432 DN 50 \u0434\u043B\u0438\u043D\u043E\u0439 \u043F\u043E 20 \u043C. \u0412\u043D\u0438\u0437\u0443 \u0437\u0430\u043A\u0440\u0435\u043F\u043B\u0435\u043D\u044B \u043F\u043E \u0434\u0432\u0430 \u044D\u043B\u0435\u043A\u0442\u0440\u043E\u0433\u0435\u043D\u0435\u0440\u0430\u0442\u043E\u0440\u0430.",
        "asa-rear"
      )
    ],
    "anr-3-0-130-65222-2": [
      photo("anr-bay.jpg", "\u0420\u0443\u043A\u0430\u0432\u043D\u044B\u0439 \u043E\u0442\u0441\u0435\u043A \u0410\u041D\u0420", "\u0421\u0431\u043E\u0440 \u0440\u0443\u043A\u0430\u0432\u043E\u0432", "\u041C\u0435\u0445\u0430\u043D\u0438\u0437\u043C \u043F\u0440\u043E\u0442\u044F\u0433\u0438\u0432\u0430\u0435\u0442 \u0440\u0443\u043A\u0430\u0432 \u0434\u0438\u0430\u043C\u0435\u0442\u0440\u043E\u043C 150 \u043C\u043C \u043C\u0435\u0436\u0434\u0443 \u043F\u0440\u0438\u0432\u043E\u0434\u043D\u044B\u043C\u0438 \u0438 \u043F\u0440\u0438\u0436\u0438\u043C\u043D\u044B\u043C\u0438 \u0440\u043E\u043B\u0438\u043A\u0430\u043C\u0438. \u041F\u0440\u0438\u0432\u043E\u0434 \u0440\u043E\u043B\u0438\u043A\u0430 \u0433\u0438\u0434\u0440\u0430\u0432\u043B\u0438\u0447\u0435\u0441\u043A\u0438\u0439."),
      photo("anr-side.jpg", "\u0411\u043E\u0440\u0442\u043E\u0432\u044B\u0435 \u043E\u0442\u0441\u0435\u043A\u0438 \u0410\u041D\u0420", "\u041F\u043E\u0433\u0440\u0443\u0436\u043D\u044B\u0435 \u043D\u0430\u0441\u043E\u0441\u044B", "\u0423 \u043E\u0431\u043E\u0438\u0445 \u043D\u0430\u0441\u043E\u0441\u043E\u0432 \u0435\u0441\u0442\u044C \u043F\u043E\u0440\u0443\u0447\u043D\u0438 \u0438 \u043F\u043E\u043B\u043E\u0437\u044C\u044F \u0434\u043B\u044F \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u0438\u044F \u043F\u043E \u0437\u0435\u043C\u043B\u0435. \u041E\u0431\u0440\u0430\u0442\u043D\u043E \u043D\u0430 \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044C \u043D\u0430\u0441\u043E\u0441\u044B \u043F\u043E\u0434\u043D\u0438\u043C\u0430\u044E\u0442 \u043B\u0435\u0431\u0451\u0434\u043A\u043E\u0439.")
    ],
    "pns-110-43118": [
      pump("\u041F\u0440\u0438\u0432\u043E\u0434 \u043D\u0430\u0441\u043E\u0441\u0430", "\u041D\u0430\u0441\u043E\u0441 \u0432 \u0437\u0430\u0434\u043D\u0435\u043C \u043E\u0442\u0441\u0435\u043A\u0435 \u043F\u0440\u0438\u0432\u043E\u0434\u0438\u0442 \u0432 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435 \u0434\u0432\u0438\u0433\u0430\u0442\u0435\u043B\u044C 740.705-300 \u043C\u043E\u0449\u043D\u043E\u0441\u0442\u044C\u044E 300 \u043B. \u0441."),
      coupling("\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 \u043B\u0438\u043D\u0438\u0439", "\u0423 \u043D\u0430\u0441\u043E\u0441\u0430 \u0442\u0440\u0438 \u0432\u0441\u0430\u0441\u044B\u0432\u0430\u044E\u0449\u0438\u0445 \u043F\u0430\u0442\u0440\u0443\u0431\u043A\u0430 \u0441 \u0443\u0441\u043B\u043E\u0432\u043D\u044B\u043C \u043F\u0440\u043E\u0445\u043E\u0434\u043E\u043C 125 \u043C\u043C \u0438 \u0434\u0432\u0430 \u043D\u0430\u043F\u043E\u0440\u043D\u044B\u0445 \u0441 \u0443\u0441\u043B\u043E\u0432\u043D\u044B\u043C \u043F\u0440\u043E\u0445\u043E\u0434\u043E\u043C 150 \u043C\u043C.")
    ],
    "app-jac-sunray-2": [
      vehicle("\u0421\u0435\u043C\u0438\u043C\u0435\u0441\u0442\u043D\u044B\u0439 \u0444\u0443\u0440\u0433\u043E\u043D", "\u0412 \u0448\u0442\u0430\u0442\u043D\u043E\u043C \u0441\u0435\u043C\u0438\u043C\u0435\u0441\u0442\u043D\u043E\u043C \u043A\u0443\u0437\u043E\u0432\u0435 SOLLERS \u0410\u0442\u043B\u0430\u043D\u0442 \u0440\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u043E \u0430\u0432\u0430\u0440\u0438\u0439\u043D\u043E-\u0441\u043F\u0430\u0441\u0430\u0442\u0435\u043B\u044C\u043D\u043E\u0435 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u0435."),
      vehicle("\u0423\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u0432\u044B\u0441\u043E\u043A\u043E\u0433\u043E \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F", "\u0424\u0443\u0440\u0433\u043E\u043D \u043E\u0441\u043D\u0430\u0449\u0451\u043D \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u043F\u043E\u0436\u0430\u0440\u043D\u043E\u0439 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u043E\u0439 \u0432\u044B\u0441\u043E\u043A\u043E\u0433\u043E \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F \u0438 \u0446\u0438\u0441\u0442\u0435\u0440\u043D\u043E\u0439 \u0438\u0437 \u043D\u0435\u0440\u0436\u0430\u0432\u0435\u044E\u0449\u0435\u0439 \u0441\u0442\u0430\u043B\u0438.", rear, 1.3)
    ],
    "apt-9-0-100-65222": [
      pump("\u041D\u0430\u0441\u043E\u0441\u043D\u044B\u0439 \u043E\u0442\u0441\u0435\u043A", "\u041D\u0430\u0441\u043E\u0441 \u041D\u0426\u041F\u041A-100/100 \u0432 \u0437\u0430\u0434\u043D\u0435\u043C \u043E\u0442\u0441\u0435\u043A\u0435 \u043F\u043E\u0434\u0430\u0451\u0442 100 \u043B/\u0441 \u043F\u0440\u0438 \u043D\u0430\u043F\u043E\u0440\u0435 100 \u043C. \u0420\u0430\u0441\u0445\u043E\u0434 \u0447\u0435\u0440\u0435\u0437 \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u2014 40 \u043B/\u0441."),
      equipment(
        "apt",
        "\u0414\u0432\u0430 \u0441\u043E\u0441\u0435\u0434\u043D\u0438\u0445 \u043E\u0442\u0441\u0435\u043A\u0430 \u0441 \u0440\u0443\u043A\u0430\u0432\u0430\u043C\u0438 \u0438 \u0441\u043E\u0435\u0434\u0438\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u043C\u0438 \u0433\u043E\u043B\u043E\u0432\u043A\u0430\u043C\u0438",
        "\u0417\u0430 \u043A\u0430\u0431\u0438\u043D\u043E\u0439 \u0434\u0432\u0435 \u0448\u0442\u043E\u0440\u043D\u044B\u0435 \u0434\u0432\u0435\u0440\u0438. \u041F\u0435\u0440\u0435\u0434\u043D\u0438\u0439 \u043E\u0442\u0441\u0435\u043A \u043E\u043F\u0443\u0441\u043A\u0430\u0435\u0442\u0441\u044F \u043D\u0438\u0436\u0435 \u0441\u043E\u0441\u0435\u0434\u043D\u0435\u0433\u043E, \u0440\u0430\u0441\u043F\u043E\u043B\u043E\u0436\u0435\u043D\u043D\u043E\u0433\u043E \u043D\u0430\u0434 \u043A\u043E\u043B\u0435\u0441\u043E\u043C.",
        "56% 37%",
        1.43
      ),
      cabGauge,
      ...crewCab
    ],
    "ap-5000-kamaz-65115": [
      vehicle("\u0417\u0430\u043F\u0430\u0441 \u043F\u043E\u0440\u043E\u0448\u043A\u0430", "\u041D\u0430 \u0448\u0430\u0441\u0441\u0438 \u041A\u0410\u041C\u0410\u0417 65115 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u044B \u0451\u043C\u043A\u043E\u0441\u0442\u044C \u0434\u043B\u044F \u043F\u043E\u0440\u043E\u0448\u043A\u0430 \u043E\u0431\u044A\u0451\u043C\u043E\u043C 5 000 \u043B \u0438 16 \u0431\u0430\u043B\u043B\u043E\u043D\u043E\u0432 \u0441\u043E \u0441\u0436\u0430\u0442\u044B\u043C \u0432\u043E\u0437\u0434\u0443\u0445\u043E\u043C.", "50% 70%"),
      vehicle("\u041F\u043E\u0440\u043E\u0448\u043A\u043E\u0432\u044B\u0439 \u0441\u0442\u0432\u043E\u043B", "\u0420\u0430\u0441\u0445\u043E\u0434 \u043F\u043E\u0440\u043E\u0448\u043A\u0430 \u0447\u0435\u0440\u0435\u0437 \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u0441\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442 40 \u043A\u0433/\u0441. \u0414\u043B\u0438\u043D\u0430 \u0440\u0443\u043A\u0430\u0432\u0430 \u043D\u0430 \u043A\u0430\u0442\u0443\u0448\u043A\u0435 \u2014 60 \u043C.", roof, 1.4)
    ],
    // The film is a demonstration on a related variant, not the technical record.
    aa: [
      ["monitor", "\u041D\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u0435 \u0441\u0442\u0432\u043E\u043B\u0430", "\u041E\u043F\u0435\u0440\u0430\u0442\u043E\u0440 \u043E\u0442\u043A\u043B\u043E\u043D\u044F\u0435\u0442 \u0434\u0436\u043E\u0439\u0441\u0442\u0438\u043A \u043D\u0430 \u0432\u044B\u043D\u043E\u0441\u043D\u043E\u043C \u043F\u0443\u043B\u044C\u0442\u0435. \u041D\u0430 \u043A\u0440\u044B\u0448\u0435 \u043F\u043E\u0432\u043E\u0440\u0430\u0447\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u0438 \u043C\u0435\u043D\u044F\u0435\u0442\u0441\u044F \u0443\u0433\u043E\u043B \u0435\u0433\u043E \u043D\u0430\u043A\u043B\u043E\u043D\u0430.", "\u041F\u0443\u043B\u044C\u0442 \u0438 \u043B\u0430\u0444\u0435\u0442\u043D\u044B\u0439 \u0441\u0442\u0432\u043E\u043B \u043D\u0430 \u043A\u0440\u044B\u0448\u0435"],
      ["runway", "\u041F\u043E\u0434\u0430\u0447\u0430 \u043D\u0430 \u0445\u043E\u0434\u0443", "\u0410\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044C \u0434\u0432\u0438\u0436\u0435\u0442\u0441\u044F \u043F\u043E \u043F\u043E\u043B\u043E\u0441\u0435 \u0430\u044D\u0440\u043E\u0434\u0440\u043E\u043C\u0430. \u0418\u0437 \u0437\u0430\u0434\u043D\u0435\u0439 \u0447\u0430\u0441\u0442\u0438 \u043C\u0430\u0448\u0438\u043D\u044B \u043F\u043E\u0434\u0430\u0451\u0442\u0441\u044F \u043E\u0433\u043D\u0435\u0442\u0443\u0448\u0430\u0449\u0438\u0439 \u0441\u043E\u0441\u0442\u0430\u0432, \u0437\u0430 \u043C\u0430\u0448\u0438\u043D\u043E\u0439 \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u043F\u043E\u043B\u043E\u0441\u0430 \u043F\u0435\u043D\u044B.", "\u041F\u043E\u0434\u0430\u0447\u0430 \u043F\u0435\u043D\u044B \u043D\u0430 \u0430\u044D\u0440\u043E\u0434\u0440\u043E\u043C\u0435"]
    ].map(([key, headline, detail, alt]) => ({
      ...photo("aa-" + key + ".webp", alt + " \u043D\u0430 \u0410\u0410-12,0-70", headline, detail),
      clip: "/wp-content/themes/prioritet-type-07/catalog/media/aa-" + key + ".mp4",
      example: "\u041D\u0430 \u0432\u0438\u0434\u0435\u043E \u0410\u0410-12,0-70"
    })).concat(crewCab)
  };
  function featuresFor(model, story) {
    const media = model.offer.features;
    if (story.captions && media?.length === story.captions.length && media.every(Boolean)) {
      return story.captions.map(([headline, detail, alt, category], i) => ({
        headline,
        detail,
        alt,
        category,
        ...typeof media[i] === "string" ? { poster: media[i] } : media[i]
      }));
    }
    return (features[model.key] || []).map((item) => item.view === "vehicle" ? { ...item, poster: model.hero, alt: model.name + " \u043D\u0430 \u0448\u0430\u0441\u0441\u0438 " + model.base } : item);
  }

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/overview.js
  var paint = {
    "ats-6-0-40-5557": [42, 38, 400],
    "ats-3-0-30-jac-n120": [54, 50, 440],
    "ats-3-0-30-jac-n120-m": [72, 69, 360],
    "ats-2-0-40-4-jac-n120": [54, 50, 440],
    "ats-4-0-50-4-63934-3": [18, 44, 440],
    "ats-3-2-40-4-43265": [36, 46, 240],
    "ats-4-0-50-4-63934": [78, 48, 400],
    "ats-4-0-50-4-amt-4x2": [32, 52, 360],
    "ats-5-0-40-4-jac-n200-2": [66, 62, 400],
    "ats-6-0-70-4320-2": [30, 46, 280],
    "ats-3-0-50-4-43502-2k": [80, 46, 400],
    "ats-3-0-50-4-43502-2k-2": [70, 44, 240],
    "ats-6-0-50-43118-2": [22, 44, 440],
    "ats-7-0-70-43118": [84, 44, 400],
    "ats-10-0-70-6520": [92, 40, 360],
    "ats-3-0-50-4-43502-lk-krona": [42, 40, 440],
    "ats-4-0-40-4320-brodo": [12, 22, 280],
    "apt-9-0-100-65222": [8, 38, 440],
    "ap-5000-kamaz-65115": [6, 50, 440],
    "app-sollers-st9": [27.5, 50, 650],
    "app-jac-sunray-2": [74, 62, 280],
    "aps-3-0-50-43265-2": [22, 42, 440],
    "anr-3-0-130-65222-2": [94, 40, 320],
    "pns-110-43118": [64, 32, 320],
    acl: [16, 48, 360],
    "atsl-3-0-50-24-43118": [50, 56, 280],
    al: [26, 60, 440],
    "ppp-38-3-3-100-63934": [78, 58, 280],
    "ppp-48-amt-nv": [60, 22, 440],
    "ppp-48-65222": [34, 52, 360],
    aa: [82, 42, 360],
    "ats-3-0-30-jac-n120-mchs-2": [70, 68, 440]
  };
  function element(tag, role, text) {
    const part = document.createElement(tag);
    part.className = role === "item" ? "machine-specs__item" : "metric-" + role;
    if (text) part.textContent = text;
    return part;
  }
  function figure([value, unit, label, prefix]) {
    const item = element("div", "item");
    const number = element("dd", "value");
    if (prefix) number.append(element("small", "unit", prefix), " ");
    number.append(value);
    if (unit === "\xB0") number.append(unit);
    else if (unit) number.append(" ", element("small", "unit", unit));
    item.append(element("dt", "label", label), number);
    return item;
  }
  var readingOrder = /* @__PURE__ */ new Map([
    ["\u0412\u043E\u0434\u0430", -3],
    ["\u0411\u0430\u043A \u0434\u043B\u044F \u043F\u0435\u043D\u044B", -2],
    ["\u041F\u043E\u0434\u0430\u0447\u0430 \u043D\u0430\u0441\u043E\u0441\u0430", -1],
    ["\u0411\u043E\u0435\u0432\u043E\u0439 \u0440\u0430\u0441\u0447\u0451\u0442", 1],
    ["\u041A\u043E\u043B\u0451\u0441\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0443\u043B\u0430", 2],
    ["\u0414\u0432\u0435\u0440\u0438 \u043A\u0430\u0431\u0438\u043D\u044B", 3],
    ["\u041C\u043E\u0449\u043D\u043E\u0441\u0442\u044C \u0434\u0432\u0438\u0433\u0430\u0442\u0435\u043B\u044F", 4],
    ["\u041C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u0430\u044F \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u044C", 5],
    ["\u041F\u043E\u043B\u043D\u0430\u044F \u043C\u0430\u0441\u0441\u0430", 6],
    ["\u0414\u043B\u0438\u043D\u0430 \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044F", 7],
    ["\u0412\u044B\u0441\u043E\u0442\u0430 \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044F", 8]
  ]);
  function overviewReadings(model, story) {
    return [...model.metrics, ...story.figures].sort((a, b) => (readingOrder.get(a[2]) ?? 0) - (readingOrder.get(b[2]) ?? 0));
  }
  function mountFilm(root2) {
    const strip = root2.querySelector("#film");
    const button = strip.querySelector("button");
    const teaser = strip.querySelector("video");
    const dialog = root2.querySelector("#film-player");
    const player = dialog.querySelector("video");
    let film;
    button.onclick = () => {
      if (!film || dialog.open) return;
      teaser.pause();
      dialog.showModal();
      window.lenis?.stop();
      player.poster = film.poster;
      player.src = film.full;
      player.play().catch(() => {
      });
    };
    dialog.querySelector("button").onclick = () => dialog.close();
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      player.pause();
      player.removeAttribute("src");
      player.removeAttribute("poster");
      player.load();
      window.lenis?.start();
    });
    return (model, next) => {
      if (dialog.open) dialog.close();
      film = next;
      strip.hidden = !film;
      if (!film) {
        teaser.removeAttribute("poster");
        return;
      }
      const title = model.name + " " + model.base;
      dialog.setAttribute("aria-label", "\u0424\u0438\u043B\u044C\u043C \u2014 " + title);
      button.setAttribute("aria-label", "\u041F\u043E\u0441\u043C\u043E\u0442\u0440\u0435\u0442\u044C \u0432\u0438\u0434\u0435\u043E \u2014 " + title + ", " + film.duration);
      button.querySelector(".machine-film__duration").textContent = film.duration;
      teaser.poster = film.poster;
      return { zone: strip, video: teaser, source: film.preview, threshold: 0.35 };
    };
  }
  function mountOverview(root2) {
    const copy = root2.querySelector("#overview p");
    const metrics = document.createElement("dl");
    metrics.className = "machine-specs machine-intro__figures";
    metrics.setAttribute("aria-label", "\u041E\u0441\u043D\u043E\u0432\u043D\u044B\u0435 \u0445\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A\u0438");
    copy.parentElement.after(metrics);
    const features2 = root2.querySelector("#features");
    const setFilm = mountFilm(root2);
    const slogan = features2.querySelector(".slogan");
    const slider = features2.querySelector(".vslider");
    const stage = slider.querySelector(".vslider__stage");
    const template = stage.querySelector(".vslider__slide").cloneNode(true);
    template.classList.remove("is-current");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const clips = /* @__PURE__ */ new Map();
    const eligible = (item) => item.visible && !document.hidden && !root2.hidden && !reduced.matches && !document.querySelector("dialog[open]") && (!item.zone.classList.contains("vslider__slide") || item.zone.classList.contains("is-current"));
    const syncClip = (item) => {
      const { video } = item;
      if (!eligible(item)) {
        clearTimeout(item.timer);
        item.timer = 0;
        video.pause();
        if (reduced.matches) video.classList.remove("is-playing");
        return;
      }
      if (!video.paused || item.timer) return;
      item.timer = setTimeout(() => {
        item.timer = 0;
        if (!eligible(item)) return;
        if (!video.hasAttribute("src")) video.src = item.source;
        video.play().catch(() => {
        });
      }, video.hasAttribute("src") ? 0 : 240);
    };
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const item = clips.get(entry.target);
        if (!item) continue;
        item.visible = entry.intersectionRatio >= item.threshold;
        syncClip(item);
      }
    }, { threshold: [0.35, 0.7] });
    const syncClips = () => clips.forEach(syncClip);
    const active = new MutationObserver(syncClips);
    const covers = new MutationObserver(syncClips);
    for (const dialog of document.querySelectorAll("dialog"))
      covers.observe(dialog, { attributes: true, attributeFilter: ["open"] });
    covers.observe(root2, { attributes: true, attributeFilter: ["hidden"] });
    function watch(item) {
      clips.set(item.zone, item);
      observer.observe(item.zone);
    }
    reduced.addEventListener("change", syncClips);
    document.addEventListener("visibilitychange", syncClips);
    return (model) => {
      const story = overviewFor(model);
      const figures = overviewReadings(model, story);
      const details = featuresFor(model, story);
      copy.textContent = story.description;
      metrics.replaceChildren(...figures.map(figure));
      metrics.hidden = !figures.length;
      observer.disconnect();
      active.disconnect();
      clips.forEach(({ video, timer }) => {
        clearTimeout(timer);
        video.pause();
        video.removeAttribute("src");
        video.load();
      });
      clips.clear();
      const preview = setFilm(model, story.film);
      if (preview) watch(preview);
      features2.hidden = !details.length;
      if (!features2.hidden) {
        const [x, y, size] = paint[model.key] || [50, 50, 280];
        const photo2 = new URL(model.hero, document.baseURI);
        slogan.style.setProperty("--slogan-photo", 'url("' + photo2.href + '")');
        slogan.style.setProperty("--detail-x", x + "%");
        slogan.style.setProperty("--detail-size", size + "%");
        slogan.style.setProperty("--slogan-bg-y", y + "%");
        document.dispatchEvent(new Event("slogan:change"));
      }
      slider.style.setProperty("--vslider-count", details.length);
      const slides = details.map(({ headline, detail, alt, category, example: example2, poster, clip, view, position, zoom }) => {
        const slide = template.cloneNode(true);
        const image = slide.querySelector("img");
        if (view) slide.dataset.view = view;
        const shot = slide.querySelector(".vslider__shot");
        if (position) shot.style.setProperty("--shot-focus", position);
        if (zoom) shot.style.setProperty("--shot-scale", zoom);
        const label = slide.querySelector(".vslider__category");
        if (category) label.textContent = category;
        else label.remove();
        if (example2) {
          const caption = document.createElement("span");
          caption.className = "caption caption--white vslider__credit";
          caption.textContent = example2;
          slide.querySelector(".vslider__media").append(caption);
        }
        slide.querySelector(".vslider__heading").textContent = headline;
        slide.querySelector(".vslider__text").textContent = detail;
        image.alt = alt;
        image.src = poster;
        if (clip) {
          const video = document.createElement("video");
          video.setAttribute("aria-hidden", "true");
          video.muted = video.playsInline = true;
          video.preload = "none";
          video.onplaying = () => {
            if (!video.paused) video.classList.add("is-playing");
          };
          video.onerror = () => video.classList.remove("is-playing");
          image.after(video);
          watch({ zone: slide, video, source: clip, threshold: 0.7 });
          active.observe(slide, { attributes: true, attributeFilter: ["class"] });
        }
        return slide;
      });
      stage.replaceChildren(...slides);
      slider.dispatchEvent(new Event("vslider:change"));
    };
  }

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/story.js
  function mountManagerArt(block, button) {
    var path = block.querySelector(".next-page__path");
    var fromD = block.getAttribute("data-morph-from");
    var target = block.getAttribute("data-morph-to");
    if (!path || !fromD || !target) {
      return;
    }
    var DUR = 1200;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    var NUM = /-?\d*\.?\d+/g;
    var a = fromD.match(NUM).map(Number), b = target.match(NUM).map(Number);
    var parts = fromD.split(NUM);
    if (a.length !== b.length) {
      return;
    }
    var restD = path.getAttribute("d");
    var progress = 0, raf = null, from = 0, to = 0, t0 = 0;
    function bezier(p1x, p1y, p2x, p2y) {
      function curve(t, a2, b2) {
        return 3 * a2 * t * (1 - t) * (1 - t) + 3 * b2 * t * t * (1 - t) + t * t * t;
      }
      return function(x) {
        var lo = 0, hi = 1, mid, i;
        for (i = 0; i < 20; i++) {
          mid = (lo + hi) / 2;
          if (curve(mid, p1x, p2x) < x) {
            lo = mid;
          } else {
            hi = mid;
          }
        }
        return curve(mid, p1y, p2y);
      };
    }
    var ease = bezier(0.165, 0.84, 0.44, 1);
    function paint2(p) {
      if (p <= 0) {
        path.setAttribute("d", restD);
        return;
      }
      if (p >= 1) {
        path.setAttribute("d", target);
        return;
      }
      var out = parts[0], i;
      for (i = 0; i < a.length; i++) {
        out += (a[i] + (b[i] - a[i]) * p).toFixed(2) + parts[i + 1];
      }
      path.setAttribute("d", out);
    }
    function animate(next) {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = null;
      }
      if (reduced.matches) {
        progress = next;
        paint2(progress);
        return;
      }
      from = progress;
      to = next;
      t0 = 0;
      function step(ts) {
        if (!t0) {
          t0 = ts;
        }
        var k = Math.min(1, (ts - t0) / DUR);
        progress = from + (to - from) * ease(k);
        paint2(progress);
        if (k < 1) {
          raf = requestAnimationFrame(step);
        } else {
          raf = null;
          progress = to;
          paint2(progress);
        }
      }
      raf = requestAnimationFrame(step);
    }
    var hovering = false, focusing = false;
    function sync() {
      animate(hovering || focusing ? 1 : 0);
    }
    var link = button;
    if (link) {
      link.addEventListener("pointerenter", function() {
        hovering = true;
        sync();
      });
      link.addEventListener("pointerleave", function() {
        hovering = false;
        sync();
      });
      link.addEventListener("focus", function() {
        focusing = button.matches(":focus-visible");
        sync();
      });
      link.addEventListener("blur", function() {
        focusing = false;
        sync();
      });
    }
    paint2(0);
  }
  function storyRenderer(root2, results2) {
    const overview = mountOverview(root2);
    const manager = root2.querySelector("#manager");
    mountManagerArt(manager.querySelector(".next-page__art"), manager.querySelector('[data-doc="\u041A\u041F"]'));
    const list = root2.querySelector("#warranty .chassis__list");
    const note = root2.querySelector("[data-warranty-copy]");
    const rows = new Map(Array.from(list.children, (row) => {
      const make = row.querySelector("img").getAttribute("src").split("chassis-").pop().split(".")[0];
      return [row.dataset.warrantyModel || make, row];
    }));
    const ribbon = root2.querySelector(".card-ribbon");
    bindRibbon(ribbon);
    const catalog2 = Array.from(results2.page.querySelectorAll(".catalog-grid__link"), results2.vehicle);
    function render(m) {
      overview(m);
      const brand = rows.get(m.key) || rows.get(m.make);
      list.replaceChildren(...[brand, rows.get("prioritet")].filter(Boolean));
      note.hidden = !!brand;
      note.textContent = brand ? "" : "\u0413\u0430\u0440\u0430\u043D\u0442\u0438\u044F \u0437\u0430\u0432\u043E\u0434\u0430 \xAB\u041F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442\xBB \u0440\u0430\u0441\u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u044F\u0435\u0442\u0441\u044F \u043D\u0430 \u043D\u0430\u0434\u0441\u0442\u0440\u043E\u0439\u043A\u0443 \u0438 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u0435. \u0423\u0441\u043B\u043E\u0432\u0438\u044F \u0433\u0430\u0440\u0430\u043D\u0442\u0438\u0438 \u043D\u0430 \u0448\u0430\u0441\u0441\u0438 " + m.base + " \u0443\u0442\u043E\u0447\u043D\u044F\u0439\u0442\u0435 \u0443 \u043E\u0442\u0434\u0435\u043B\u0430 \u043F\u0440\u043E\u0434\u0430\u0436.";
      const score = (other) => 8 * (m.category === other.category) + 4 * results2.links.includes(other.link) + 2 * (m.make === other.make) + Number(other.stock);
      const candidates = catalog2.filter((other) => other !== m).sort((a, b) => score(b) - score(a));
      ribbon.replaceChildren(...candidates.slice(0, 6).map((other) => {
        const item = document.createElement("li");
        item.className = "machine-related__item";
        const link = document.createElement("a");
        link.className = "machine-related__link";
        link.href = (window.OFFLINE_ROUTE_PATH || window.OFFLINE_ORIGINAL_PATH) + (results2.links.includes(other.link) ? results2.search : "") + "#" + other.key;
        const card = other.link.querySelector("article").cloneNode(true);
        link.setAttribute("aria-label", other.name + " [ " + other.base + " ]");
        link.append(card);
        item.append(link);
        return item;
      }));
      ribbon.scrollLeft = 0;
    }
    return render;
  }
  function bindRibbon(track) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const slideTo = (x) => track.scrollTo({ left: x, behavior: reduced.matches ? "instant" : "smooth" });
    let drag, moved = false;
    track.addEventListener("keydown", (e) => {
      if (e.target !== track || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      const [a, b] = track.children;
      if (!b) return;
      e.preventDefault();
      const step = b.offsetLeft - a.offsetLeft;
      const i = e.key === "ArrowLeft" ? Math.ceil((track.scrollLeft - 1) / step) - 1 : Math.floor((track.scrollLeft + 1) / step) + 1;
      slideTo(e.key === "Home" ? 0 : e.key === "End" ? track.scrollWidth : i * step);
    });
    track.addEventListener("dragstart", (e) => e.preventDefault());
    track.addEventListener("pointerdown", (e) => {
      moved = false;
      if (e.pointerType === "mouse" && e.button === 0)
        drag = { id: e.pointerId, x: e.clientX, left: track.scrollLeft, t: e.timeStamp, v: 0 };
    });
    track.addEventListener("pointermove", (e) => {
      if (drag?.id !== e.pointerId || !(e.buttons & 1)) return;
      const dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) < 5) return;
      if (!moved) {
        track.setPointerCapture(e.pointerId);
        track.classList.add("is-dragging");
        moved = true;
      }
      const last = track.scrollLeft;
      track.scrollLeft = drag.left - dx;
      drag.v = 0.8 * (track.scrollLeft - last) / Math.max(1, e.timeStamp - drag.t) + 0.2 * drag.v;
      drag.t = e.timeStamp;
    });
    const end = (e) => {
      if (drag?.id !== e.pointerId) return;
      const { v, t } = drag;
      drag = null;
      if (!moved) return;
      const x = track.scrollLeft + (reduced.matches || e.timeStamp - t > 100 ? 0 : v * 260);
      const limit = track.scrollWidth - track.clientWidth;
      const start = track.firstElementChild.offsetLeft;
      const targets = Array.from(track.children, (c) => Math.min(limit, c.offsetLeft - start));
      const nearest = targets.reduce((a, b) => Math.abs(x - a) < Math.abs(x - b) ? a : b);
      slideTo(nearest);
      track.classList.remove("is-dragging");
    };
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) track.addEventListener(type, end);
    track.addEventListener("click", (e) => {
      if (moved && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    }, true);
  }

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/sections.js
  function mountSections(root2, landing) {
    const find = (selector2) => root2.querySelector(selector2);
    const model = find("#model");
    const header = document.querySelector(".site-logo + .header");
    const bar = find(".machine-showroom__bar");
    const choice = bar.querySelector(".machine-choice");
    const back = choice.querySelector(".machine-hero__back");
    const offer = bar.querySelector(".machine-offer");
    const head = find(".machine-hero__head");
    const nav = bar.querySelector("nav");
    const spread = document.createElement("div");
    spread.className = "model-spread";
    model.after(spread);
    head.querySelector("h1").prepend(back);
    find(".machine-hero__facts").append(offer);
    offer.querySelector(".machine-offer__amount").prepend(offer.querySelector("[data-price]"));
    const exit = back.cloneNode(false);
    exit.className = "machine-hero__back model-dock__back";
    exit.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      back.click();
    });
    choice.prepend(exit);
    choice.insertAdjacentHTML("beforeend", `
    <div class="model-dock__current button machine-model"><span></span> <span class="machine-model__chassis"></span></div>`);
    bar.className = "model-dock";
    nav.className = "model-dock__links";
    nav.insertAdjacentHTML("afterbegin", '<button type="button" data-section="overview">\u041E\u043F\u0438\u0441\u0430\u043D\u0438\u0435</button>');
    nav.append(nav.querySelector('[data-section="packages"]'));
    const quote2 = offer.querySelector('[data-doc="\u041A\u041F"]').cloneNode(true);
    quote2.classList.add("model-dock__quote");
    quote2.setAttribute("aria-label", "\u041F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u041A\u041F");
    quote2.querySelector(".cta-verb").textContent = "\u041F\u043E\u043B\u0443\u0447\u0438\u0442\u044C ";
    quote2.inert = true;
    nav.after(quote2);
    spread.append(bar, find("#overview"), find("#film"), find("#gallery"), find("#features"), find(".machine-params--split"));
    const profile2 = find(".machine-profile__aside");
    nav.querySelector('[data-section="documents"]').textContent = "\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u044B";
    const links = Array.from(nav.querySelectorAll("button"));
    for (const link of links) {
      link.classList.remove("caption");
      link.classList.add("param");
      link.setAttribute("aria-controls", link.dataset.section);
    }
    let active, frame = 0;
    const menuHeight = () => {
      if (header.classList.contains("header--fixed")) return header.offsetHeight;
      const cap = parseFloat(getComputedStyle(document.documentElement).fontSize);
      return Math.max(header.offsetHeight, cap * 4.5);
    };
    const dockHeight = () => bar.offsetHeight;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    function update() {
      frame = 0;
      if (root2.hidden) return;
      const menu = header.classList.contains("header--fixed") ? menuHeight() : 0;
      const rect = spread.getBoundingClientRect();
      const pinned = rect.top <= menu + 1;
      bar.classList.toggle("is-docked", pinned);
      if (quote2.inert === pinned) quote2.inert = !pinned;
      const threshold = menu + dockHeight() + Math.min(innerHeight * 0.28, 230);
      const visible = links.filter((link) => !link.hidden);
      let current;
      if (rect.top <= threshold && rect.bottom > dockHeight()) {
        for (const button of visible) {
          const section = find("#" + button.dataset.section);
          const limit = button.dataset.section === "documents" ? landing(section, threshold) : threshold;
          if (section.getBoundingClientRect().top <= limit + 1) current = button;
        }
        if (!find("#comparison").hidden && find("#comparison").getBoundingClientRect().top <= threshold)
          current = visible.find((link) => link.dataset.section === "packages");
      }
      if (active === current) return;
      active?.removeAttribute("aria-current");
      active = current;
      current?.setAttribute("aria-current", "location");
      if (nav.scrollWidth > nav.clientWidth) {
        const left = current ? current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2 : 0;
        nav.scrollTo({ left, behavior: reduced.matches ? "instant" : "smooth" });
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const sizes = new ResizeObserver(() => {
      if (root2.hidden) return;
      const card = profile2.getBoundingClientRect();
      profile2.style.setProperty("--profile-height", card.height + "px");
      spread.style.setProperty("--profile-end", card.right - spread.getBoundingClientRect().left + "px");
      spread.style.setProperty("--profile-cut", card.width * 0.08 + "px");
      bar.style.setProperty("--quote-width", quote2.offsetWidth + "px");
      spread.style.setProperty("--dock-height", dockHeight() + "px");
      spread.style.setProperty("--head-height", menuHeight() + "px");
      schedule();
    });
    for (const el of [header, bar, spread, profile2, quote2]) sizes.observe(el);
    addEventListener("scroll", schedule, { passive: true });
    schedule();
    return { schedule, menuHeight, dockHeight };
  }

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/layout-profile.js
  function createLayoutProfile(root2) {
    const find = (selector2) => root2.querySelector(selector2);
    const dock = mountSections(root2, landing);
    const aside = find(".machine-profile__aside");
    const compact = matchMedia("(width <= 56rem), (height < 38rem)");
    const inset = () => dock.dockHeight() + (compact.matches ? 25 : 36);
    function landing(target, space) {
      if (compact.matches || !aside.parentElement.contains(target)) return space;
      const available = aside.parentElement.getBoundingClientRect().bottom - target.getBoundingClientRect().top;
      return Math.max(space, Math.min(125, innerHeight * 0.2) + aside.offsetHeight - available);
    }
    function jump(section) {
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const top = section === find("#model");
      const alignSection = section.id === "features" || section.id === "warranty";
      const target = top ? find("h1") : alignSection ? section : section.querySelector("h2") || section;
      target.focus({ preventScroll: true });
      const rail = dock.dockHeight();
      const menu = target.getBoundingClientRect().top < inset() ? dock.menuHeight() : 0;
      const inside = aside.parentElement.contains(target);
      const space = inside ? landing(target, inset() + menu) : rail + menu + 32;
      const offset2 = alignSection ? -rail - menu : -space - (section === find("#overview") ? 12 : 0);
      const mode = section.id === "comparison" ? "compare" : section.id;
      history.replaceState(history.state, "", location.hash.split("/")[0] + (top ? "" : "/" + mode));
      if (top) {
        if (window.lenis) window.lenis.scrollTo(0, { duration: 0.85, immediate: reduced });
        else window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
        return;
      }
      if (window.lenis) {
        window.lenis.resize();
        window.lenis.scrollTo(target, { offset: offset2, duration: 0.85, immediate: reduced });
      } else window.scrollTo({ top: scrollY + target.getBoundingClientRect().top + offset2, behavior: reduced ? "instant" : "smooth" });
    }
    for (const control of root2.querySelectorAll("[data-section]")) {
      control.onclick = () => jump(document.getElementById(control.dataset.section));
    }
    function capture() {
      const y = inset();
      if (aside.parentElement.getBoundingClientRect().top > y + 12) return null;
      const row = [...root2.querySelectorAll("[data-field]")].find((el) => el.getBoundingClientRect().bottom > y);
      if (row && row.getBoundingClientRect().top < innerHeight * 0.5) {
        return { field: row.dataset.field, top: row.getBoundingClientRect().top };
      }
      const section = [...root2.querySelectorAll(".machine-profile__body section:not([hidden])")].find((el) => el.getBoundingClientRect().bottom > y);
      return section ? { section: section.id } : null;
    }
    function offset(anchor) {
      if (!anchor) return 0;
      const row = anchor.field && [...root2.querySelectorAll("[data-field]")].find((el) => el.dataset.field.toLowerCase() === anchor.field.toLowerCase());
      const section = anchor.section && document.getElementById(anchor.section);
      const dest = row || (section && !section.hidden ? section : find("#specifications")).querySelector("h2");
      const delta = dest.getBoundingClientRect().top - landing(dest, row ? anchor.top : inset());
      if (delta < 0 && !compact.matches) return scrollY + dest.getBoundingClientRect().top - landing(dest, Math.max(inset() + dock.menuHeight(), row ? anchor.top : 0));
      return scrollY + delta;
    }
    return { capture, offset, jump, schedule: dock.schedule, compact };
  }

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/layout-plates.js
  var tie = (text) => String(text).replace(/(^|\s)(с|и|в|к|на|за|по|№) /gi, "$1$2\xA0").replace(/(\d) (?=\S)/g, "$1\xA0");
  function span(className, text) {
    const node = document.createElement("span");
    node.className = className;
    if (text) node.textContent = tie(text);
    return node;
  }
  var same = (cells) => cells.every((value) => value === cells[0]);
  var isFlag = (value) => typeof value === "boolean";
  var tierNames = ["\u0411\u0430\u0437\u043E\u0432\u0430\u044F", "\u0420\u0430\u0441\u0448\u0438\u0440\u0435\u043D\u043D\u0430\u044F", "\u041C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u0430\u044F"];
  var tierLeads = ["\u0412 \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0435", "\u0412\u0441\u0451 \u0438\u0437 \u0431\u0430\u0437\u043E\u0432\u043E\u0439", "\u0412\u0441\u0451 \u0438\u0437 \u0440\u0430\u0441\u0448\u0438\u0440\u0435\u043D\u043D\u043E\u0439"];
  function analyse({ items, sections }) {
    const rows = sections.flatMap(([, entries]) => entries);
    const common = rows.filter(([, ...cells]) => same(cells) && !isFlag(cells[0]));
    const own = rows.filter((row) => !common.includes(row));
    const ladder = items.length === tierNames.length && own.every(([, ...cells]) => cells.every(isFlag) && cells.every((value, i) => !i || value >= cells[i - 1])) && items.every((_, i) => !i || own.some(([, ...cells]) => cells[i] !== cells[i - 1]));
    const plates = items.map(([title, count, price], i) => {
      const stem = title.toLowerCase();
      const lines = own.filter(([, ...cells]) => cells[i] && (!ladder || !i || cells[i] !== cells[i - 1]));
      lines.sort((a, b) => stem.includes(b[0].toLowerCase().slice(0, 8)) - stem.includes(a[0].toLowerCase().slice(0, 8)));
      const name = ladder ? tierNames[i] : title;
      const sameAsPrevious = i > 0 && own.every(([, ...cells]) => cells[i] === cells[i - 1]);
      return {
        name,
        price,
        enquiry: ladder ? name + " (" + title.replace(/^С /, "\u0441 ") + ")" : title,
        lead: ladder ? tierLeads[i] : "\u0412 \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0435",
        note: sameAsPrevious ? "\u0420\u0430\u0437\u043B\u0438\u0447\u0438\u044F \u0441 \u043F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0438\u043C \u0438\u0441\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0435\u043C \u0443\u0442\u043E\u0447\u043D\u0438\u0442\u0435 \u0432 \u041A\u041F" : "",
        lines: lines.map(([label, ...cells]) => [
          label.replace(", \u043F\u043E\u0437\u0438\u0446\u0438\u0439", ""),
          isFlag(cells[i]) ? "" : label.endsWith(", \u043F\u043E\u0437\u0438\u0446\u0438\u0439") ? count : cells[i]
        ])
      };
    });
    return { common, ladder, plates };
  }
  function makePlate({ name, price, lead, lines, note }, index, ladder, plate) {
    const item = document.createElement("li");
    item.className = "package-list__item";
    plate.className = "package-plate";
    plate.setAttribute("aria-label", "\u0417\u0430\u043F\u0440\u043E\u0441\u0438\u0442\u044C \u041A\u041F \u2014 " + name + ", " + price);
    const face = span("package-plate__face");
    const amount = span("package-plate__price");
    const [number, ...units] = price.split(/\s+/);
    amount.append(span("package-plate__number", number), span("package-plate__unit", units.join("\xA0")));
    const details = span("package-plate__details");
    details.id = "package-details-" + index;
    plate.setAttribute("aria-describedby", details.id);
    details.append(span("package-plate__lead name", lead));
    for (const [label, value] of lines) {
      const line = span("package-plate__line text" + (index && ladder ? " is-added" : ""));
      line.append(span("", label));
      if (value) line.append(" ", span("package-plate__value caption", value));
      details.append(line);
    }
    if (note) details.append(span("package-plate__note small", note));
    const action = span("package-plate__action button", "\u0417\u0430\u043F\u0440\u043E\u0441\u0438\u0442\u044C \u041A\u041F");
    face.append(span("package-plate__title eyebrow", name), amount, span("package-plate__rule"), details, action);
    plate.replaceChildren(
      span("package-plate__shadow"),
      span("package-plate__sheet"),
      span("package-plate__sheet package-plate__sheet--upper"),
      face
    );
    plate.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch" || !trackLight.matches) return;
      const x = Math.max(0, Math.min(1, event.offsetX / plate.clientWidth));
      face.style.setProperty("--shift", ((x - 0.5) * 28).toFixed(1) + "%");
    });
    plate.addEventListener("pointerleave", () => face.style.removeProperty("--shift"));
    item.append(plate);
    return item;
  }
  var trackLight = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  function preparePlates(compact, full) {
    full.before(compact);
    compact.classList.add("machine-packages");
    const title = compact.querySelector("h2");
    title.id = "package-heading";
    compact.setAttribute("aria-labelledby", title.id);
    const note = compact.querySelector("[data-offer-note]");
    const common = document.createElement("div");
    common.className = "machine-packages__common";
    const list = document.createElement("ul");
    list.className = "package-list";
    list.setAttribute("aria-label", "\u0412\u0430\u0440\u0438\u0430\u043D\u0442\u044B \u043E\u0441\u043D\u0430\u0449\u0435\u043D\u0438\u044F");
    note.after(common, list);
    const tail = document.createElement("div");
    tail.className = "machine-packages__foot";
    list.after(tail);
    tail.append(compact.querySelector("[data-expand]"));
    const dialog = document.getElementById("request");
    list.addEventListener("click", (event) => {
      const plate = event.target.closest(".package-plate");
      if (!plate) return;
      plate.classList.add("is-pressed");
      dialog.addEventListener("close", () => plate.classList.remove("is-pressed"), { once: true });
    });
    return (model, facts, quote2) => {
      const { options } = model.offer;
      list.replaceChildren();
      common.replaceChildren();
      if (!options) return;
      const { items, reference, discrepancy } = options;
      note.hidden = !reference && !discrepancy;
      common.hidden = !facts.common.length;
      const figures = document.createElement("dl");
      common.append(span("name", "\u0412\u043E \u0432\u0441\u0435\u0445 \u0438\u0441\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F\u0445"), figures);
      figures.append(...facts.common.map(([label, value]) => {
        const pair = document.createElement("div");
        const term = document.createElement("dt");
        const data = document.createElement("dd");
        term.className = "text";
        data.className = "name";
        const counted = label.endsWith(", \u043F\u043E\u0437\u0438\u0446\u0438\u0439");
        term.textContent = label.replace(", \u043F\u043E\u0437\u0438\u0446\u0438\u0439", "");
        data.textContent = tie(counted ? items[0][1] : value);
        pair.append(term, data);
        return pair;
      }));
      list.append(...facts.plates.map((row, index) => makePlate(row, index, facts.ladder, quote2(row.enquiry))));
    };
  }

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/plates.js
  function preparePlates2(compact, full) {
    const render = preparePlates(compact, full);
    const common = compact.querySelector(".machine-packages__common");
    const personal = full.querySelector("[data-personal]");
    const sheet = full.querySelector("[data-sheet]");
    personal.before(sheet);
    personal.classList.remove("btn-slant--red");
    personal.firstElementChild.textContent = "\u0417\u0430\u043F\u0440\u043E\u0441\u0438\u0442\u044C \u041A\u041F \u043D\u0430\xA0\u0441\u0432\u043E\u044E \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u044E";
    sheet.setAttribute("download", "");
    for (const note of [compact.querySelector("[data-offer-note]"), full.querySelector("[data-comparison-note]")]) {
      note.classList.replace("small", "text");
    }
    return (model, facts, quote2) => {
      render(model, facts, quote2);
      for (const note of compact.querySelectorAll(".package-plate__note")) note.classList.replace("small", "param");
      if (!facts?.common.length) return;
      const list = common.querySelector("dl");
      common.firstElementChild.id = "package-common-title";
      list.setAttribute("aria-labelledby", "package-common-title");
      for (const pair of list.children) {
        const [term, value] = pair.children;
        term.className = "metric-label";
        value.className = "metric-value";
        const parts = value.textContent.match(/^(\d+(?:[.,×/\s]\d+)*)\s+(.+)$/u);
        if (!parts) continue;
        const unit = document.createElement("small");
        unit.className = "metric-unit";
        unit.textContent = parts[2];
        value.replaceChildren(parts[1], "\xA0", unit);
      }
    };
  }

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/compare.js
  function element2(tag, value = "", className = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = value;
    return node;
  }
  function quote(name) {
    const button = element2("button", "", "package-plate__action button");
    const label = element2("span");
    label.append(element2("span", "\u0417\u0430\u043F\u0440\u043E\u0441\u0438\u0442\u044C ", "cta-verb"), "\u041A\u041F");
    button.append(label);
    button.type = "button";
    button.dataset.doc = "\u041A\u041F";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", "request");
    button.dataset.variant = name;
    button.setAttribute("aria-label", "\u0417\u0430\u043F\u0440\u043E\u0441\u0438\u0442\u044C \u041A\u041F \u2014 " + name);
    return button;
  }
  function differenceFilter(root2, matrix) {
    const differences = root2.querySelector("[data-differences]");
    differences.onchange = () => {
      for (const group of matrix.querySelectorAll("tbody")) {
        const rows = [...group.querySelectorAll("[data-identical]")];
        for (const row of rows) row.hidden = differences.checked && row.dataset.identical === "true";
        group.hidden = rows.every((row) => row.hidden);
      }
    };
    return differences;
  }
  function createComparison(root2, jump) {
    const compact = root2.querySelector("#packages");
    const full = root2.querySelector("#comparison");
    const matrix = full.querySelector(".machine-compare__matrix");
    const differences = differenceFilter(full, matrix);
    const expand = compact.querySelector("[data-expand]");
    const collapse = full.querySelector("[data-collapse]");
    const renderPlates = preparePlates2(compact, full);
    function setOpen(open) {
      full.hidden = !open;
      expand.setAttribute("aria-expanded", String(open));
      expand.firstElementChild.textContent = open ? "\u041A \u0441\u0440\u0430\u0432\u043D\u0435\u043D\u0438\u044E \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u0439" : "\u0421\u0440\u0430\u0432\u043D\u0438\u0442\u044C \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u0438";
    }
    expand.onclick = () => {
      setOpen(true);
      jump(full);
    };
    collapse.onclick = () => {
      setOpen(false);
      jump(compact);
    };
    return function render(model) {
      const { options, brochure } = model.offer;
      compact.hidden = !options;
      setOpen(false);
      matrix.replaceChildren();
      differences.checked = false;
      const facts = options && analyse(options);
      renderPlates(model, facts && { ...facts, common: [] }, quote);
      if (!options) return;
      const { items, note, sections, reference } = options;
      full.querySelector("[data-comparison-note]").hidden = !note;
      full.querySelector("[data-comparison-note]").textContent = note;
      compact.querySelector("[data-offer-note]").textContent = note;
      const sheet = full.querySelector("[data-sheet]");
      sheet.hidden = !brochure;
      if (brochure) sheet.href = brochure;
      const table = element2("table");
      const head = table.createTHead().insertRow();
      const identity = element2("th", model.name + " [ " + model.base + " ]", "name");
      identity.scope = "col";
      const thumb = new Image();
      thumb.src = model.hero;
      thumb.alt = "";
      identity.append(thumb);
      head.append(identity);
      for (const { name, price, enquiry } of facts.plates) {
        const cell = element2("th");
        const tier = element2("span", name.replace("\u0420\u0430\u0441\u0448\u0438\u0440\u0435\u043D\u043D\u0430\u044F", "\u0420\u0430\u0441\u0448\u0438\xAD\u0440\u0435\u043D\u043D\u0430\u044F").replace("\u041C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u0430\u044F", "\u041C\u0430\u043A\u0441\u0438\xAD\u043C\u0430\u043B\u044C\u043D\u0430\u044F"), "eyebrow");
        cell.scope = "col";
        cell.append(tier, element2("strong", price, "machine-compare__price"), quote(enquiry));
        head.append(cell);
      }
      for (const [title, entries] of sections) {
        const body = table.createTBody();
        const heading = element2("th");
        heading.scope = "rowgroup";
        heading.colSpan = items.length + 1;
        const toggle = element2("button", "", "accordion__summary");
        const mark = element2("span", "", "accordion__plus");
        mark.setAttribute("aria-hidden", "true");
        toggle.append(element2("span", title, "accordion__title"), mark);
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", "true");
        toggle.onclick = () => {
          const folded = body.classList.toggle("is-folded");
          toggle.setAttribute("aria-expanded", String(!folded));
        };
        heading.append(toggle);
        body.insertRow().append(heading);
        for (const [label, ...values] of entries) {
          const row = body.insertRow();
          row.dataset.identical = String(values.every((v) => v === values[0]));
          const term = element2("th", label, "caption");
          term.scope = "row";
          row.append(term);
          for (const value of values) {
            const td = row.insertCell();
            if (typeof value === "boolean") {
              td.textContent = value ? "\u2713" : "\u2014";
              td.setAttribute("aria-label", value ? "\u0412\u043A\u043B\u044E\u0447\u0435\u043D\u043E" : "\u041D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D\u043E");
              td.classList.toggle("is-included", value);
            } else td.textContent = value;
          }
        }
      }
      matrix.append(table);
    };
  }
  function initModelComparison(models, apply, removeCard) {
    const dialog = document.getElementById("compare-models");
    const byKey = new Map(models.map((model) => [model.key, model]));
    const matrix = dialog.querySelector(".machine-compare__matrix");
    const differences = differenceFilter(dialog, matrix);
    const controls = element2("div", "", "machine-deck__controls machine-deck__controls--compare");
    function arrow(direction, label, step) {
      const button = element2("button", "", "machine-deck__" + direction);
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
      const [route, ids = ""] = location.hash.slice(1).split("/");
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
    const parameters = element2("th", "\u041F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B", "name");
    parameters.scope = "col";
    parameters.prepend(controls);
    header.append(parameters);
    for (const model of models) {
      const cell = element2("th");
      cell.scope = "col";
      const link = element2("a", "", "machine-compare__model");
      link.href = "/catalog/#" + model.key;
      link.target = "_blank";
      link.rel = "noopener";
      link.setAttribute("aria-label", model.name + " [ " + model.base + " ] \u2014 \u043E\u0442\u043A\u0440\u044B\u0442\u044C \u0432 \u043D\u043E\u0432\u043E\u0439 \u0432\u043A\u043B\u0430\u0434\u043A\u0435");
      const image = new Image();
      image.alt = "";
      image.src = model.thumbnail;
      const title = element2("span", model.name, "card__name card__name--compact");
      title.append(element2("span", "[\xA0" + model.base + "\xA0]"));
      link.append(image, title);
      const discard = element2("button", "", "machine-deck__close machine-compare__remove");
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
      const name = element2("th", label, "param");
      name.scope = "row";
      if (!identical) name.setAttribute("aria-label", label + " \u2014 \u0435\u0441\u0442\u044C \u0440\u0430\u0437\u043B\u0438\u0447\u0438\u044F");
      row.append(name);
      for (const value of values) row.insertCell().textContent = value || "\u2014";
    }
  }
  function cardActions(request, openComparison) {
    const chosen = /* @__PURE__ */ new Map();
    const bar = element2("div", "", "card-comparison");
    const show = element2("button", "", "button");
    const hide = element2("button", "", "machine-deck__close");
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
      const row = element2("div", "", "card__actions");
      const name = model.name + " [ " + model.base + " ]";
      const compare = element2("button", "", "btn-slant btn-slant--outline btn-slant--compact");
      const quote2 = element2("button", "", "btn-slant btn-slant--red btn-slant--compact");
      compare.type = quote2.type = "button";
      const content = element2("span");
      content.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
      <path d="M5 20V10m7 10V3m7 17V7"/><path d="m4 12 5 5L20 6"/>
    </svg>`;
      const label = element2("span", "\u0412 \u0441\u0440\u0430\u0432\u043D\u0435\u043D\u0438\u0435");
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
      quote2.append(element2("span", "\u041F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u041A\u041F"));
      quote2.setAttribute("aria-haspopup", "dialog");
      quote2.setAttribute("aria-controls", "request");
      quote2.setAttribute("aria-label", "\u041F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u041A\u041F \u2014 " + name);
      quote2.onclick = () => request.open({ doc: "\u041A\u041F", models: [model] });
      row.append(compare, quote2);
      link.after(row);
    }
    return { attach, remove };
  }

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/tools.js
  function makeSheet(phone) {
    const dialog = document.createElement("dialog");
    dialog.className = "machine-sheet";
    dialog.setAttribute("aria-labelledby", "sheet-model");
    dialog.setAttribute("data-lenis-prevent", "");
    dialog.innerHTML = `
    <button class="dismiss home-search__close" type="button" aria-label="\u0417\u0430\u043A\u0440\u044B\u0442\u044C">\xD7</button>
    <p class="param"></p>
    <h2 class="h2" id="sheet-model"></h2>
    <img alt="">
    <table aria-label="\u0422\u0435\u0445\u043D\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u0445\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A\u0438"><tbody></tbody></table>
    <footer class="param"></footer>
    <button type="button" class="btn-slant btn-slant--red"><span>\u0420\u0430\u0441\u043F\u0435\u0447\u0430\u0442\u0430\u0442\u044C</span></button>`;
    document.body.append(dialog);
    const get = (selector2) => dialog.querySelector(selector2);
    get(".dismiss").onclick = () => dialog.close();
    get(".btn-slant").onclick = () => window.print();
    get("footer").textContent = "\u041F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442   \xB7   " + phone.textContent.trim() + "   \xB7   prioritetmiass.ru";
    return (model) => {
      get("p").textContent = model.type;
      get("h2").textContent = model.name + " [ " + model.base + " ]";
      get("img").src = model.hero;
      const table = get("tbody");
      table.replaceChildren();
      for (const [label, value] of model.details) {
        const row = table.insertRow();
        const key = document.createElement("th");
        key.scope = "row";
        key.textContent = label;
        row.append(key);
        row.insertCell().textContent = value;
      }
      dialog.showModal();
      dialog.scrollTop = 0;
    };
  }
  function mountTools(root2, compact) {
    const get = (selector2) => root2.querySelector(selector2);
    const aside = get(".machine-profile__aside");
    const docs = get(".machine-docs");
    const section = get("#documents");
    const tab = get('.model-dock [data-section="documents"]');
    const specs = get("#specifications");
    const phone = document.querySelector('.header__phone a[href^="tel:"]');
    const sheet = makeSheet(phone);
    const tools = document.createElement("div");
    tools.className = "machine-tools";
    tools.setAttribute("role", "group");
    tools.setAttribute("aria-label", "\u0414\u0435\u0439\u0441\u0442\u0432\u0438\u044F \u0441 \u043C\u043E\u0434\u0435\u043B\u044C\u044E");
    tools.innerHTML = `
    <a class="machine-tools__phone"></a>
    <button class="machine-tools__print param" type="button" aria-haspopup="dialog">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M6 2h12v5H6zm-4 6h17l3 3v7h-3v4H5v-4H2zm5 7v5h10v-5zm10-5v2h2v-2z"/></svg>
      \u0412\u0435\u0440\u0441\u0438\u044F \u0434\u043B\u044F \u043F\u0435\u0447\u0430\u0442\u0438
    </button>`;
    const [call, print] = tools.children;
    call.textContent = phone.textContent.trim();
    call.href = phone.getAttribute("href");
    call.setAttribute("aria-label", "\u0413\u043E\u0440\u044F\u0447\u0430\u044F \u043B\u0438\u043D\u0438\u044F \xB7 " + phone.textContent.trim());
    print.setAttribute("aria-label", "\u0412\u0435\u0440\u0441\u0438\u044F \u0434\u043B\u044F \u043F\u0435\u0447\u0430\u0442\u0438");
    const list = docs.querySelector(".documentation-list");
    const request = docs.querySelector('[data-doc="\u0422\u0417"]');
    function documents(model) {
      const { document: file, brochure } = model.offer;
      const download = get("#manager [download]");
      const source = file || brochure;
      const jac = model.key === "ats-3-0-30-jac-n120-m";
      download.hidden = !source;
      if (source) {
        download.href = model.offer.download || source;
        download.querySelector("span").textContent = jac ? "\u0421\u043A\u0430\u0447\u0430\u0442\u044C \u0422\u0417 \u0410\u0426-3,0-40" : "\u0421\u043A\u0430\u0447\u0430\u0442\u044C \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430\u0446\u0438\u044E";
      } else download.removeAttribute("href");
      list.replaceChildren();
      const attach = (url, title) => {
        if (!url) return;
        const cell = document.createElement("li");
        cell.className = "documentation-list__cell";
        const link = document.createElement("a");
        link.className = "documentation-list__item";
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener";
        link.innerHTML = '<span class="file-header-container"><span class="file-type-text"></span></span><span class="file-foot"><span class="file-name"></span></span>';
        link.querySelector(".file-type-text").textContent = url.split(".").pop().toUpperCase();
        link.querySelector(".file-name").textContent = title;
        cell.append(link);
        list.append(cell);
      };
      attach(file, jac ? "\u0422\u0417 \u0410\u0426-3,0-40 (JAC N120)" : "\u0422\u0435\u0445\u043D\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430\u0446\u0438\u044F");
      attach(brochure, jac ? "\u041A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u0438 \u0438 \u0446\u0435\u043D\u044B \u0410\u0426-3,0-40/4" : "\u041A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u0438 \u0438 \u0446\u0435\u043D\u044B");
      list.hidden = !list.childElementCount;
    }
    function arrange() {
      const host = compact.matches ? specs : aside;
      if (tools.parentElement !== host) host.append(tools);
      if (compact.matches && request.parentElement !== docs) docs.append(request);
      if (!compact.matches && request.parentElement !== tools) tools.prepend(request);
      tab.hidden = section.hidden = list.hidden && !compact.matches;
    }
    compact.addEventListener("change", arrange);
    return (model) => {
      documents(model);
      print.onclick = () => sheet(model);
      arrange();
    };
  }

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/profile.js
  function mountProfileCard(root2) {
    const aside = root2.querySelector(".machine-profile__aside");
    const template = document.getElementById("deck-model");
    const card = template.content.querySelector(".machine-deck__face").cloneNode(true);
    const offer = root2.querySelector(".machine-offer").cloneNode(true);
    const brand = document.createElement("a");
    brand.className = "machine-profile__brand";
    const type = card.querySelector(".card__type");
    const amount = offer.querySelector(".machine-offer__amount");
    card.classList.add("card--profile");
    card.querySelector(".machine-deck__inventory").replaceWith(offer.querySelector("[data-availability]"));
    card.querySelector(".machine-deck__designation").dataset.name = "";
    card.querySelector("img").dataset.portrait = "";
    card.querySelector(".machine-deck__chassis").append("[ ", brand, " ]");
    card.querySelector(".card__params").replaceWith(offer);
    card.querySelector(".machine-deck__pick-footer").remove();
    aside.append(card);
    return (model) => {
      card.classList.toggle("card--stock", model.stock);
      type.textContent = model.type;
      amount.hidden = !model.offer.price;
    };
  }
  function createProfile(root2, story) {
    const find = (selector2) => root2.querySelector(selector2);
    const renderCard = mountProfileCard(root2);
    const layout = createLayoutProfile(root2);
    const compare = createComparison(root2, layout.jump);
    const back = root2.querySelector(".machine-hero__title .machine-hero__back");
    const exit = root2.querySelector(".model-dock__back");
    const current = root2.querySelector(".model-dock__current");
    const overview = root2.querySelector("#overview");
    const gallery = root2.querySelector("#gallery");
    const features2 = root2.querySelector("#features");
    const labels = root2.querySelectorAll(".machine-model");
    const tools = mountTools(root2, layout.compact);
    function render(m, index, total, filtered, selectionTitle) {
      const { offer, base } = m;
      const [label] = base.split(" ");
      for (const brand of root2.querySelectorAll(".machine-brand, .machine-profile__brand")) {
        brand.href = m.brandURL;
        brand.title = "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043C\u0430\u0448\u0438\u043D\u044B \u043D\u0430 \u0448\u0430\u0441\u0441\u0438 " + label;
        brand.setAttribute("aria-label", base + " \u2014 " + brand.title);
        brand.textContent = base;
      }
      document.getElementById("machine-cats").dataset.current = m.category;
      back.querySelector("span").textContent = history.state?.fromSelection ? "\u041A \u043F\u043E\u0434\u0431\u043E\u0440\u0443" : filtered ? "\u041A \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0430\u043C \u043F\u043E\u0438\u0441\u043A\u0430" : "\u041A \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0443";
      back.setAttribute("aria-label", back.textContent.trim());
      find("h1").setAttribute("aria-label", m.name + " [ " + m.base + " ]");
      const picker = find(".machine-picker");
      const count = index + 1 + " \u0438\u0437 " + total;
      picker.hidden = total < 2;
      picker.classList.toggle("machine-picker--selection", !!selectionTitle);
      picker.title = selectionTitle || "\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u0434\u0440\u0443\u0433\u0443\u044E \u043C\u043E\u0434\u0435\u043B\u044C";
      picker.setAttribute("aria-label", picker.title + ", " + count);
      picker.querySelector(".name").textContent = picker.title;
      picker.querySelector(".machine-picker__count").textContent = selectionTitle ? total : "";
      for (const badge of root2.querySelectorAll("[data-availability]")) {
        badge.hidden = !offer.status;
        badge.textContent = offer.status || "";
        badge.classList.toggle("is-order", !offer.available);
      }
      for (const price of root2.querySelectorAll("[data-price]")) {
        price.parentElement.hidden = !offer.price && !offer.status;
        price.hidden = !offer.price;
        price.textContent = offer.price ? offer.price + " \u20BD" : "";
      }
      find("[data-name]").textContent = m.name;
      find('[data-section="packages"]').hidden = !offer.options;
      gallery.hidden = !offer.photos || offer.photos.length === offer.features?.length;
      renderCard(m);
      story(m);
      find("[data-portrait]").src = m.hero;
      for (const group of root2.querySelectorAll("[data-photos] [data-production-gallery]")) {
        group.hidden = group.dataset.productionGallery !== m.key;
      }
      find("#equipment").hidden = !offer.equipment?.length;
      find("#equipment h2").textContent = offer.options ? "\u041E\u0441\u043D\u0430\u0449\u0435\u043D\u0438\u0435 \u043F\u043E \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u0438" : "\u041E\u0441\u043D\u0430\u0449\u0435\u043D\u0438\u0435";
      find(".machine-equipment").replaceChildren(...(offer.equipment || []).map((text) => {
        const item = document.createElement("li");
        item.textContent = text;
        return item;
      }));
      compare(m);
      overview.classList.toggle("photo-band--cut-bottom", gallery.hidden && features2.hidden);
      features2.classList.toggle("photo-band--cut-bottom", !features2.hidden);
      gallery.classList.toggle("photo-band--cut-bottom", !gallery.hidden && features2.hidden);
      exit.href = back.href;
      exit.title = back.getAttribute("aria-label");
      exit.setAttribute("aria-label", exit.title);
      const chassisLabel = "[ " + base + " ]";
      for (const label2 of labels) {
        const [name, chassis] = label2.children;
        name.textContent = m.name;
        chassis.textContent = chassisLabel;
      }
      current.title = m.name + " " + chassisLabel;
      tools(m);
      layout.schedule();
    }
    return { ...layout, render };
  }

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/deck.js
  var plural = new Intl.PluralRules("ru");
  var countModels = (n) => n + " " + { one: "\u043C\u043E\u0434\u0435\u043B\u044C", few: "\u043C\u043E\u0434\u0435\u043B\u0438", many: "\u043C\u043E\u0434\u0435\u043B\u0435\u0439" }[plural.select(n)];
  function initDeck(panorama, results2) {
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
    const scene2 = document.querySelector(".machine-hero--showroom");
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
    function paint2() {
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
      paint2();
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
        paint2();
        focusCenter = false;
        return;
      }
      paint2();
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
        paint2();
      }
      if (!dialog.open) {
        dialog.showModal();
        trigger.setAttribute("aria-expanded", "true");
      }
      if (pick || !list) title.focus({ preventScroll: true });
      else {
        scene2.classList.add("is-covered");
        document.dispatchEvent(new Event("hero:cover"));
      }
    }
    function open(opener) {
      if (panorama.models.length < 2 || dialog.open) return;
      const { models: models2, selectionTitle } = panorama;
      const heading = selectionTitle || (results2.filtered ? "\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u044B \u043F\u043E\u0438\u0441\u043A\u0430" : "\u0412\u044B\u0431\u043E\u0440 \u043C\u043E\u0434\u0435\u043B\u0438");
      present(opener, heading, selectionTitle ? countModels(models2.length) : results2.summary(), models2);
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
      } else if (panorama?.model && location.hash.endsWith("/deck")) {
        panorama.pick(panorama.model);
      }
      scene2?.classList.remove("is-covered");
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
      scene2?.classList.remove("is-covered");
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

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/request-form.js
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

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/request.js
  function initRequests(dialog, getModel) {
    const form = dialog.querySelector("form");
    const fields = form.elements;
    const title = dialog.querySelector("h2");
    const equipment2 = dialog.querySelector("[data-configuration]");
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
      const quote2 = doc === "\u041A\u041F";
      const general = doc === "\u041F\u043E\u0434\u0431\u043E\u0440";
      const period = year ? "\u041F\u043B\u0430\u043D\u0438\u0440\u0443\u0435\u043C \u043F\u043E\u0441\u0442\u0430\u0432\u043A\u0443 \u0432 " + year + " \u0433\u043E\u0434\u0443." : "";
      selectDraft(selection ? "\u041F\u043E\u0434\u0431\u043E\u0440|" + selection : [models.map((m) => m.key), doc, configuration, year].join("|"), period);
      title.textContent = general ? "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u043F\u043E\u0434\u0431\u043E\u0440 \u0442\u0435\u0445\u043D\u0438\u043A\u0438" : quote2 ? selection ? "\u0417\u0430\u043F\u0440\u043E\u0441 \u041A\u041F" : "\u0417\u0430\u043F\u0440\u043E\u0441 \u043A\u043E\u043C\u043C\u0435\u0440\u0447\u0435\u0441\u043A\u043E\u0433\u043E \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u044F" : doc === "\u0422\u0417 \u0434\u043B\u044F \u0442\u0435\u043D\u0434\u0435\u0440\u0430" ? "\u0417\u0430\u043F\u0440\u043E\u0441 \u0442\u0435\u0445\u043D\u0438\u0447\u0435\u0441\u043A\u043E\u0433\u043E \u0437\u0430\u0434\u0430\u043D\u0438\u044F \u0434\u043B\u044F \u0442\u0435\u043D\u0434\u0435\u0440\u0430" : "\u0417\u0430\u043F\u0440\u043E\u0441 \u0442\u0435\u0445\u043D\u0438\u0447\u0435\u0441\u043A\u043E\u0433\u043E \u0437\u0430\u0434\u0430\u043D\u0438\u044F";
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
      equipment2.hidden = !configuration && !general;
      equipment2.textContent = selection || (variant ? "\u041A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u044F \xAB" + variant.replaceAll("\xAB", "\u201E").replaceAll("\xBB", "\u201C") + "\xBB" : configuration);
      fields.purpose.value = doc;
      fields.model.value = models.map((m) => m.name).join(" / ");
      fields.chassis.value = models.map((m) => m.base).join(" / ");
      fields.configuration.value = configuration;
      fields.selection.value = selection;
      fields.company.disabled = Boolean(selection);
      fields.company.parentElement.hidden = fields.company.disabled;
      fields.deadline.disabled = !selection || !tender;
      fields.deadline.parentElement.hidden = fields.deadline.disabled;
      fields.message.placeholder = custom ? "\u041A\u0430\u043A\u0430\u044F \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u044F \u0432\u0430\u043C \u043D\u0443\u0436\u043D\u0430?" : general ? "\u0427\u0442\u043E \u0435\u0449\u0451 \u0432\u0430\u0436\u043D\u043E \u0443\u0447\u0435\u0441\u0442\u044C \u043F\u0440\u0438 \u043F\u043E\u0434\u0431\u043E\u0440\u0435?" : quote2 ? selection ? "\u041A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u044F \u0438 \u0436\u0435\u043B\u0430\u0435\u043C\u044B\u0439 \u0441\u0440\u043E\u043A \u043F\u043E\u0441\u0442\u0430\u0432\u043A\u0438" : models.length ? "\u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u043C\u0430\u0448\u0438\u043D, \u0433\u043E\u0440\u043E\u0434 \u0438 \u0436\u0435\u043B\u0430\u0435\u043C\u044B\u0439 \u0441\u0440\u043E\u043A \u043F\u043E\u0441\u0442\u0430\u0432\u043A\u0438" : "\u041A\u0430\u043A\u0430\u044F \u0442\u0435\u0445\u043D\u0438\u043A\u0430 \u043D\u0443\u0436\u043D\u0430, \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E, \u0433\u043E\u0440\u043E\u0434 \u0438 \u0441\u0440\u043E\u043A \u043F\u043E\u0441\u0442\u0430\u0432\u043A\u0438" : "\u0422\u0440\u0435\u0431\u043E\u0432\u0430\u043D\u0438\u044F \u043A \u0448\u0430\u0441\u0441\u0438, \u043D\u0430\u0434\u0441\u0442\u0440\u043E\u0439\u043A\u0435 \u0438 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u044E";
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
    return { open, inline, snapshot, restore };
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

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/selection.js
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
  function span2(role, text) {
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
  function selector(source, deck, opener, request, navigation2, models, openComparison) {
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
        const mark = span2("machine-deck__mark", "");
        mark.style.setProperty("--logo", 'url("' + logo + '")');
        button.append(mark);
      } else if (value) {
        const reading = span2("metric-value", value);
        if (prefix) reading.prepend(span2("metric-unit", prefix + " "));
        reading.append(span2("metric-unit", " " + option.unit));
        button.append(reading);
      } else button.append(span2("name", label));
      const showCount = stage.key !== "when" || ["stock", "soon"].includes(option.key);
      if (showCount) button.append(span2("caption", countModels(matches.length)));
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
        const match = list.find((m) => m.key === key);
        if (match) selected.add(match);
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
        if (navigation2) navigation2.openSelection(model.key, matches);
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
  function initSelection(navigation2, results2) {
    const opener = document.querySelector("[data-select-machine]");
    function mount(source) {
      const models = [...source.querySelectorAll(".catalog-grid__link")].map(catalogVehicle);
      const request = initRequests(document.getElementById("request"), () => navigation2?.model);
      const openComparison = initModelComparison(models, (list, quiz) => apply(list, quiz), (model) => remove(model));
      const { start, apply } = selector(source, initDeck(navigation2, results2), opener, request, navigation2, models, openComparison);
      const { attach, remove } = cardActions(request, openComparison);
      if (navigation2) for (const model of models) attach(model.link, model);
      return { start, models, request, openComparison, attach };
    }
    const ready = navigation2 ? Promise.resolve(mount(document)) : homeCatalog().then(mount);
    async function launch(saved) {
      if (opener.ariaBusy === "true") return;
      opener.ariaBusy = "true";
      try {
        const { start } = await ready;
        start(saved);
      } catch (error) {
        console.error(error);
        if (!navigation2) location.assign(new URL("#selection", catalog));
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
    return ready;
  }

  // prioritetmiass/.prioritet-pro-work/site/wp-content/themes/prioritet-type-07/dist/catalog/machine.js
  var root = document.querySelector(".machine-page");
  var profile = createProfile(root, storyRenderer(root, results));
  var scene = createScene(root, profile);
  var navigation = connectPreview(root, results, scene, profile);
  initSelection(navigation, results);
  navigation.start();
})();
