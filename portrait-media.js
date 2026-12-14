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

  function mount(host, frames, options = {}) {
    const { folder = "media", autoplay = false, start = 0, onChange } = options;
    host.replaceChildren();
    if (!frames?.length) return () => {};
    let pos = start >= 0 && start < frames.length ? start : 0;
    let running = autoplay && options.playing !== false && !motion.matches && frames.length > 1;
    let timer, current, swipeX, swiped = false;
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
    const videoIndex = frames.findIndex(f => f.name.endsWith(".mp4"));
    if (videoIndex >= 0) {
      const watch = button("Watch simulation", "▶ Video", () => {
        stop();
        if (pos !== videoIndex) draw(videoIndex);
        current.play().catch(() => current.focus());
      });
      watch.className = "auto";
      controls.insertBefore(watch, prev);
    }
    controls.hidden = frames.length < 2;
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
      if (running) timer = setTimeout(() => {
        if (!display.isConnected) return;
        const rect = display.getBoundingClientRect();
        if (document.hidden || !rect.width || rect.bottom <= 0 || rect.top >= innerHeight) schedule();
        else draw(pos + 1);
      }, 6500);
      onChange?.(pos, running);
    }
    function stop() { running = false; schedule(); }
    function step(delta) { running = false; draw(pos + delta); }
    function draw(index) {
      pos = (index + frames.length) % frames.length;
      const frame = frames[pos];
      stage.classList.remove("magnified");
      if (dialog.open) zoom.setAttribute("aria-label", "Zoom in");
      stage.querySelector("video")?.pause();
      const src = base + folder + "/" + frame.name;
      if (frame.name.endsWith(".mp4")) {
        const video = node("video", "frame-image");
        video.controls = true;
        video.playsInline = true;
        video.preload = "metadata";
        video.setAttribute("aria-label", frame.caption);
        video.onplay = stop;
        video.src = src;
        current = video;
      } else {
        photo.alt = frame.caption;
        photo.src = src;
        current = zoom;
      }
      if (stage.firstChild !== current) stage.replaceChildren(current);
      title.textContent = frame.caption;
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
      stage.querySelector("video")?.pause();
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
