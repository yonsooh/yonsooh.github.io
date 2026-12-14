(() => {
  "use strict";
  const root = document.getElementById("yk-studio");
  const find = selector => root.querySelector(selector);
  const every = selector => [...root.querySelectorAll(selector)];
  const el = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const data = JSON.parse(find("#preview-entries")?.textContent || "null");
  const media = window.PortraitMedia;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const topics = [
    ["Formation flight", "How often should satellites adjust their motion to stay in formation?"],
    ["Orbit changes", "Can orbital data tell us when a satellite has maneuvered?"],
    ["Mars entry", "How can a spacecraft steer through the Martian atmosphere as it descends?"],
    ["TEP-Y", "Could an electrodynamic tether help a satellite avoid debris without using propellant?"]
  ];
  const slides = find(".post");
  const range = find("#prism");
  const portrait = find("img[data-portrait]");
  const original = portrait.getAttribute("src");
  const file = find("#file");
  const error = find("[role=alert]");
  const roles = { paper: "배경", ink: "제목", body: "본문", link: "링크", accent: "강조 글자", tint: "강조색" };
  let page = "about", topic = 0, mode = "theme", palette, samples, related;
  let slide = 0, playing = !motion.matches, timer;
  function save() {
    if (!range) {
      let suffix = "";
      if (page === "education") suffix = education.route();
      if (page === "research") {
        suffix = "/" + find(".topics [aria-pressed=true]").dataset.project.slice(8);
        if (related && related !== find("[data-related]:not([hidden])")?.dataset.related) suffix += "/" + related;
      }
      const hash = "#/" + page + suffix;
      if (location.hash !== hash) history.pushState(null, "", hash);
      return;
    }
    const modelContent = { page, topic: topics[topic][0], related, reflection: range.valueAsNumber, slide, playing };
    window.openai?.setWidgetState?.({ modelContent, privateContent: { mode } })?.catch(() => {});
  }

  const archives = window.PortraitArchives(root, data, media, motion);
  const education = window.PortraitEducation(root, data, archives, save);
  const menu = find(".menu-toggle");
  function toggleMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", (open ? "Close" : "Open") + " menu · " + menu.textContent.trim());
  }
  menu.addEventListener("click", () => toggleMenu(menu.getAttribute("aria-expanded") !== "true"));
  find("header").addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      toggleMenu(false);
      menu.focus();
    }
  });
  function focusNavigation() {
    const active = menu.offsetWidth ? menu : find("nav [aria-pressed=true]");
    active.focus({ preventScroll: true });
    find("header").scrollIntoView({ block: "start" });
  }
  function showPage(name, program, work) {
    if (page !== name) archives.close();
    if (education?.viewer.open) education.viewer.close();
    const buttons = every("nav [data-page]");
    page = buttons.some(b => b.dataset.page === name && !b.hidden) ? name : "about";
    for (const panel of every(".yk-film > section")) panel.hidden = panel.id !== page;
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.page === page));
    menu.querySelector("span").textContent = find("nav [aria-pressed=true]").textContent;
    toggleMenu(false);
    if (page === "education") education.show(program, work);
    if (page === "research") paintNotes();
    schedule();
  }
  function paintNotes() {
    if (page !== "research") return;
    media.scene(find(".note-space"), topic, true);
    media.graph(find(".note-chart"), topic, true);
  }
  function schedule() {
    clearTimeout(timer);
    if (page === "research" && playing && !document.hidden) {
      // A resize of the parent frame shouldn't restart the five-second clock.
      timer = setTimeout(() => {
        const rect = viewport.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) showSlide(slide + 1);
        else schedule();
      }, 5000);
    }
  }
  function showSlide(number) {
    slide = (number + 3) % 3;
    find(".note-track").style.transform = "translateX(" + -100 * slide + "%)";
    find(".counter").textContent = (slide + 1) + " / 3";
    find(".post figcaption").textContent = [
      topics[topic][1],
      ["Two satellites follow neighboring orbits.", "Two projected paths show a change in orbit.", "A sample approach to Mars.", "Illustrative relative motion in low Earth orbit."][topic],
      ["An example of separation error over time.", "Two peaks illustrate possible maneuvers.", "A sample altitude profile during descent.", "An illustrative separation curve for a close approach."][topic]
    ][slide];
    every(".note-track > *").forEach((node, i) => node.setAttribute("aria-hidden", String(i !== slide)));
    const toggle = find(".auto");
    toggle.textContent = playing ? "Pause" : "Play";
    toggle.setAttribute("aria-label", toggle.textContent + " slideshow");
    schedule();
  }
  function showRelated(section) {
    related = archives.showRelated(find(".topics [aria-pressed=true]"), section);
  }
  function showTopic(i, frame = 0, section = related) {
    topic = (i + topics.length) % topics.length;
    for (const b of every("[data-topic]")) b.setAttribute("aria-pressed", String(Number(b.dataset.topic) === topic));
    slides.dataset.slide = topic;
    find(".art-title").textContent = topics[topic][0];
    showRelated(section);
    paintNotes();
    showSlide(frame);
  }
  new ResizeObserver(paintNotes).observe(find(".note-window"));
  document.addEventListener("visibilitychange", schedule);
  motion.addEventListener("change", () => {
    if (motion.matches) { playing = false; showSlide(slide); }
  });
  // Links within Education are rebuilt when the program or category changes.
  root.addEventListener("click", event => {
    const b = event.target.closest("[data-page]");
    if (!b) return;
    showPage(b.dataset.page);
    if (b.dataset.research) {
      const target = find('.topics [data-project="' + b.dataset.research + '"]');
      showTopic(Number(target.dataset.topic), 0, b.dataset.workType || "papers");
      if (b.dataset.workType) {
        find("#related [aria-pressed=true]").focus({ preventScroll: true });
        find("#related").scrollIntoView({ block: "start" });
      } else {
        target.focus({ preventScroll: true });
        find("header").scrollIntoView({ block: "start" });
      }
    } else if (b.dataset.activity) {
      const item = find(".activity." + b.dataset.activity);
      item.tabIndex = -1;
      item.focus({ preventScroll: true });
      item.scrollIntoView({ block: "start" });
    } else if (b.classList.contains("study-link")) find(".topics [aria-pressed=true]").focus({ preventScroll: true });
    else if (b.closest("nav") && menu.offsetWidth) focusNavigation();
    save();
  });
  for (const b of every("[data-topic]")) b.addEventListener("click", () => {
    showTopic(Number(b.dataset.topic));
    save();
  });
  for (const b of every("[data-related]")) b.addEventListener("click", () => {
    showRelated(b.dataset.related);
    save();
  });
  find(".work-jump").addEventListener("click", () => {
    find("#related [aria-pressed=true]").focus({ preventScroll: true });
    find("#related").scrollIntoView({ block: "start" });
  });
  find(".all-records").addEventListener("click", () => {
    showPage(related);
    focusNavigation();
    save();
  });
  function step(delta) {
    playing = false;
    showSlide(slide + delta);
    save();
  }
  for (const b of every("[data-shift]")) b.addEventListener("click", () => step(Number(b.dataset.shift)));
  find(".auto").addEventListener("click", () => {
    playing = !playing;
    showSlide(slide);
    save();
  });
  slides.addEventListener("keydown", e => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1);
    }
  });
  const viewport = find(".note-window");
  let dragStart;
  viewport.addEventListener("pointerdown", e => {
    dragStart = e.clientX;
    viewport.setPointerCapture(e.pointerId);
  });
  viewport.addEventListener("pointercancel", () => { dragStart = null; });
  viewport.addEventListener("pointerup", e => {
    if (dragStart != null && Math.abs(e.clientX - dragStart) > 36) step(e.clientX < dragStart ? 1 : -1);
    dragStart = null;
  });

  if (!range) {
    PortraitTheme.watch(root);
    function openRoute() {
      const legacy = {
        grants: "research/ime/grants", scholarships: "education/masters/scholarships",
        patents: "credentials/patents", certifications: "credentials/certifications"
      };
      const old = location.hash.slice(2);
      if (Object.hasOwn(legacy, old)) history.replaceState(null, "", "#/" + legacy[old]);
      const [, name, slug, work] = location.hash.split("/");
      const selected = every("[data-project]").find(b => b.dataset.project === "project-" + slug);
      showPage(name || "about", slug || "masters", work || "all");
      showTopic(Number(selected?.dataset.topic || 0), 0, work || "papers");
      window.scrollTo(0, 0);
      if (name === "credentials" && ["patents", "certifications"].includes(slug)) {
        find("#" + slug).scrollIntoView({ block: "nearest" });
      }
      if (name === "research" && work === "grants" && related === "grants") {
        find("#related").scrollIntoView({ block: "nearest" });
      }
      if (name === "education" && work === "projects" && !find(".study-showcase").hidden) {
        find(".study-showcase").scrollIntoView({ block: "nearest" });
      } else if (name === "education" && work && !find(".study-controls").hidden) {
        const filters = find(".study-controls");
        if (filters.getBoundingClientRect().bottom + 250 > window.innerHeight) {
          filters.scrollIntoView({ block: "start" });
        }
      }
    }
    window.addEventListener("popstate", openRoute);
    openRoute();
    return;
  }

  function light(value) {
    range.value = value;
    root.style.setProperty("--prism", range.valueAsNumber / 100);
    find("output").textContent = range.value + "%";
  }
  range.addEventListener("input", () => light(range.valueAsNumber));
  range.addEventListener("change", save);

  function renderPalette() {
    for (const b of every("[data-mode]")) b.setAttribute("aria-pressed", String(mode === b.dataset.mode));
    if (!palette) return;
    const chips = mode === "photo" ? samples.map(color => ["", color])
      : Object.entries(roles).map(([key, label]) => [label, palette[key]]);
    const colors = find("#palette");
    colors.replaceChildren();
    for (const [label, color] of chips) {
      const chip = el("div", ""), sample = el("span", "");
      sample.style.backgroundColor = color;
      chip.append(sample, label, el("code", color));
      colors.append(chip);
    }
  }
  for (const b of every("[data-mode]")) b.addEventListener("click", () => {
    mode = b.dataset.mode;
    renderPalette();
    save();
  });
  function fail() {
    error.textContent = "사진을 읽을 수 없습니다. JPG, PNG 또는 WebP 파일을 선택해 주세요.";
    error.hidden = false;
  }
  PortraitTheme.watch(root, (theme, swatches) => {
    palette = theme;
    samples = swatches;
    renderPalette();
    const css = Object.entries(theme).map(([key, color]) => "  --portrait-" + key + ": " + color + ";");
    find("pre").textContent = [":root {", ...css, "}"].join(String.fromCharCode(10));
    error.hidden = true;
    find("details").hidden = false;
    find(".actions .choose").textContent = "사진 바꾸기";
    find(".restore").hidden = !original || portrait.getAttribute("src") === original;
  }, fail);
  let revision = 0;
  for (const b of every(".choose")) b.addEventListener("click", () => file.click());
  find(".restore").addEventListener("click", () => {
    revision++;
    portrait.src = original;
    error.hidden = true;
  });
  file.addEventListener("change", async () => {
    const image = file.files[0];
    if (!image) return;
    file.value = "";
    const id = ++revision;
    if (!["image/jpeg","image/png","image/webp"].includes(image.type)) return fail();
    try {
      const src = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(image);
      });
      const candidate = new Image();
      candidate.src = src;
      await candidate.decode();
      if (id !== revision) return;
      PortraitTheme.fromImage(candidate);
      error.hidden = true;
      portrait.src = src;
      showPage("about");
      save();
    } catch {
      if (id === revision) fail();
    }
  });
  function restore(state) {
    const prefs = state?.modelContent;
    light(Number.isFinite(prefs?.reflection) ? prefs.reflection : 30);
    playing = typeof prefs?.playing === "boolean" ? prefs.playing : !motion.matches;
    showPage(prefs?.page || root.dataset.start);
    showTopic(Math.max(0, topics.findIndex(([name]) => name === prefs?.topic)),
      [0,1,2].includes(prefs?.slide) ? prefs.slide : 0, prefs?.related || "papers");
    mode = state?.privateContent?.mode === "photo" ? "photo" : "theme";
    renderPalette();
  }
  restore(window.openai?.widgetState);
  window.addEventListener("openai:set_globals", event => {
    const globals = event.detail?.globals;
    if (globals && Object.hasOwn(globals, "widgetState")) restore(globals.widgetState);
  });
  if (globalThis.Tweak) {
    const style = { crop: 39, focus: 50 };
    function renderCrop() {
      root.style.setProperty("--crop", style.crop + "%");
      root.style.setProperty("--focus", style.focus + "%");
    }
    renderCrop();
    const controls = new Tweak({ container: find(".yk-film"), onChange: renderCrop });
    controls.addSlider(style, "crop", { min: 0, max: 100, unit: "%", label: "사진 세로 위치" });
    controls.addSlider(style, "focus", { min: 0, max: 100, unit: "%", label: "사진 가로 위치" });
  }
})();
