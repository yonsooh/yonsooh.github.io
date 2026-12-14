// The same reviewed frames are used in Research, the archives and Education.
window.PortraitMedia = (() => {
  "use strict";
  const root = document.getElementById("yk-studio");
  const base = root.classList.contains("published") ? "./" : "https://yonsooh.github.io/";
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  const button = (label, text, action) => {
    const el = node("button", "", text);
    el.type = "button";
    el.setAttribute("aria-label", label);
    el.onclick = action;
    return el;
  };

  // Preserve stacked indices from the paper without treating source text as HTML.
  function printCaption(title, text) {
    const expression = text.match(/\([^()]*_\{[^()]*\)/);
    if (!expression) {
      title.textContent = text;
      return;
    }
    const math = (tag, value) => {
      const el = document.createElementNS("http://www.w3.org/1998/Math/MathML", tag);
      if (value) el.textContent = value;
      return el;
    };
    const formula = math("math");
    let offset = 0;
    for (const match of expression[0].matchAll(/([A-Za-z])_\{([A-Za-z,]+)\}\^\{([A-Za-z]+)\}/g)) {
      const term = math("msubsup");
      term.append(math("mi", match[1]), math("mtext", match[2]), math("mtext", match[3]));
      formula.append(math("mo", expression[0].slice(offset, match.index).trim()), term);
      offset = match.index + match[0].length;
    }
    formula.append(math("mo", expression[0].slice(offset)));
    title.replaceChildren(text.slice(0, expression.index), formula, text.slice(expression.index + expression[0].length));
  }

  function mount(host, frames, options = {}) {
    const { folder = "media", autoplay = false, start = 0, onChange } = options;
    host.replaceChildren();
    if (!frames?.length) return () => {};
    let pos = start >= 0 && start < frames.length ? start : 0;
    let running = autoplay && options.playing !== false && !motion.matches && frames.length > 1;
    let timer, current, swipeX, swiped = false, releaseVideo;
    const display = node("div", "gallery");
    const stage = node("div", "frame-stage");
    const photo = node("img", "frame-image");
    photo.draggable = false;
    const zoom = button("Enlarge image", "", () => {
      if (swiped) return;
      if (dialog.open) {
        const enlarged = stage.classList.toggle("magnified");
        zoom.setAttribute("aria-label", enlarged ? "Fit image" : "Zoom in");
        stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
        return;
      }
      stop();
      dialog.showModal();
      dialog.append(display);
      zoom.setAttribute("aria-label", "Zoom in");
      exit.focus({ preventScroll: true });
    });
    zoom.className = "frame-zoom";
    zoom.append(photo);
    const caption = node("div", "frame-caption");
    const credit = node("small", "frame-credit");
    const title = node("span", "frame-title");
    caption.append(title, credit);
    const controls = node("div", "post-foot");
    const count = node("span", "counter");
    const prev = button("Previous slide", "←", () => step(-1));
    const next = button("Next slide", "→", () => step(1));
    const auto = button("Play slideshow", "Play", () => {
      running = !running;
      if (running) stage.querySelector("video")?.pause();
      schedule();
    });
    auto.className = "auto";
    auto.hidden = !autoplay;
    controls.append(count, prev, auto, next);
    const videos = frames.filter(frame => frame.poster);
    const firstStill = frames.findIndex(frame => !frame.poster);
    const choices = node("div", "media-choices");
    if (videos.length && frames.length > 1) {
      choices.setAttribute("role", "group");
      choices.setAttribute("aria-label", "Preview media");
      for (const frame of videos) {
        const label = videos.length > 1 ? frame.label : "Simulation";
        const pick = button(label, label, () => {
          if (frames[pos] !== frame) step(frames.indexOf(frame) - pos);
          const video = current;
          video.play().catch(() => video.focus());
        });
        pick.dataset.frame = frames.indexOf(frame);
        choices.append(pick);
      }
      if (firstStill >= 0) {
        const label = frames.length - videos.length === 1 ? "Figure" : "Slides";
        choices.append(button(label, label, () => step(firstStill - pos)));
      }
      display.append(choices);
    }
    controls.hidden = videos.length ? frames.length - videos.length < 2 : frames.length < 2;
    const dialog = node("dialog", "frame-dialog");
    dialog.setAttribute("aria-label", "Expanded view");
    const exit = button("Close expanded view", "×", () => dialog.close());
    exit.className = "frame-exit";
    dialog.append(exit);
    dialog.addEventListener("close", () => {
      if (!host.isConnected || dialog.open || !host.contains(dialog)) return;
      stage.classList.remove("magnified");
      zoom.setAttribute("aria-label", "Enlarge image");
      host.prepend(display);
      (current === zoom ? zoom : next).focus({ preventScroll: true });
    });
    dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
    dialog.onkeydown = e => {
      if (e.key === "Escape") e.stopPropagation();
      if (e.target === exit) display.onkeydown(e);
    };
    const jump = node("select", "frame-jump");
    if (frames.length > 8) {
      jump.setAttribute("aria-label", "Go to slide");
      frames.forEach((f, n) => jump.add(new Option("Slide " + (n + 1), n)));
      jump.onchange = () => { stop(); draw(Number(jump.value)); };
      controls.prepend(jump);
    }
    display.append(stage, caption, controls);
    host.append(display, dialog);

    function schedule() {
      clearTimeout(timer);
      auto.textContent = running ? "Pause" : "Play";
      auto.setAttribute("aria-label", auto.textContent + " slideshow");
      count.setAttribute("aria-live", running ? "off" : "polite");
      if (running && current === zoom) timer = setTimeout(() => {
        if (!display.isConnected) return;
        const rect = display.getBoundingClientRect();
        if (document.hidden || !rect.width || rect.bottom <= 0 || rect.top >= innerHeight) schedule();
        else draw(pos + 1);
      }, 6500);
      onChange?.(pos, running);
    }
    function stop() { running = false; schedule(); }
    function step(delta) { running = false; draw(pos + delta); }

    // Start muted only once a preview is on screen. A manual pause persists
    // when the visitor scrolls away and back. Never skip a playing clip.
    function simulation(frame, src) {
      const video = node("video", "frame-image");
      video.controls = true;
      video.muted = true;
      video.playsInline = true;
      video.preload = "none";
      video.poster = base + folder + "/" + frame.poster;
      video.setAttribute("aria-label", frame.caption);
      video.src = src;
      let resume = !motion.matches && !dialog.open;
      let visible = false;
      function sync() {
        if (!visible || document.hidden) {
          if (!video.paused && !video.ended) {
            resume = true;
            video.pause();
          }
        } else if (resume) {
          resume = false;
          video.play().catch(() => {}); // Native controls remain if autoplay is blocked.
        }
      }
      function reduce() {
        if (!motion.matches) return;
        resume = false;
        video.pause();
        stop();
      }
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= 0.25;
        sync();
      }, { threshold: 0.25 });
      observer.observe(video);
      document.addEventListener("visibilitychange", sync);
      motion.addEventListener("change", reduce);
      video.onplay = () => { resume = false; };
      video.onended = () => { if (running && !dialog.open && !document.hidden) draw(pos + 1); };
      releaseVideo = () => {
        resume = false;
        observer.disconnect();
        document.removeEventListener("visibilitychange", sync);
        motion.removeEventListener("change", reduce);
        video.onended = video.onplay = null;
        video.pause();
        video.removeAttribute("src");
        video.load();
      };
      return video;
    }
    function draw(index) {
      pos = (index + frames.length) % frames.length;
      const frame = frames[pos];
      stage.classList.remove("magnified");
      if (dialog.open) zoom.setAttribute("aria-label", "Zoom in");
      releaseVideo?.();
      releaseVideo = null;
      const src = base + folder + "/" + frame.name;
      for (const pick of choices.children) {
        pick.setAttribute("aria-pressed", String(frame.poster ? Number(pick.dataset.frame) === pos : !pick.dataset.frame));
      }
      auto.hidden = !autoplay || Boolean(frame.poster);
      if (frame.poster) {
        current = simulation(frame, src);
      } else {
        photo.alt = frame.caption;
        photo.src = src;
        current = zoom;
      }
      if (stage.firstChild !== current) stage.replaceChildren(current);
      caption.classList.toggle("paper-caption", Boolean(frame.figure_caption));
      printCaption(title, frame.figure_caption || frame.caption);
      credit.textContent = frame.reference || "";
      caption.hidden = folder === "coursework";
      count.textContent = (pos + 1) + " / " + frames.length;
      jump.value = String(pos);
      schedule();
    }
    display.onkeydown = e => {
      if (e.target.matches("select,video") || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1);
    };
    zoom.onpointerdown = e => {
      if (stage.classList.contains("magnified")) return;
      swipeX = e.clientX;
      swiped = false;
      zoom.setPointerCapture(e.pointerId);
    };
    zoom.onpointerup = e => {
      if (!stage.classList.contains("magnified") && Math.abs(e.clientX - swipeX) > 36 && frames.length > 1) {
        swiped = true;
        step(e.clientX < swipeX ? 1 : -1);
        setTimeout(() => { swiped = false; }, 0);
      }
    };
    draw(pos);
    return () => {
      clearTimeout(timer);
      if (dialog.open) dialog.close();
      releaseVideo?.();
      // Keep the frame at its natural height while the timeline folds shut.
      if (host.closest(".fold")) {
        setTimeout(() => {
          if (host.contains(display)) host.replaceChildren();
        }, 350);
      } else host.replaceChildren();
    };
  }
  return { mount, base };
})();
