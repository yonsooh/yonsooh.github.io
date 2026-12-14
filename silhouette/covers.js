(() => {
  "use strict";
  const find = selector => document.querySelector(selector);
  const all = [...document.querySelectorAll(".track")];
  const filters = [...document.querySelectorAll(".years button")];
  const deck = find(".deck");
  const player = find("#player");
  const list = find("ol");
  const prev = find("#prev");
  const next = find("#next");
  let sequence = all;
  let current;

  function play(track, focus) {
    const frame = document.createElement("iframe");
    frame.title = find("#title").textContent + " · " + find("#details").textContent;
    frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = "https://www.youtube-nocookie.com/embed/" + track.dataset.video + "?autoplay=1&playsinline=1&rel=0";
    player.replaceChildren(frame);
    if (focus) frame.focus({ preventScroll: true });
  }

  function poster(track) {
    const button = document.createElement("button");
    button.className = "poster";
    button.setAttribute("aria-label", "Play " + find("#title").textContent);
    const image = document.createElement("img");
    image.alt = "";
    image.onerror = () => { image.onerror = null; image.src = track.querySelector("img").src; };
    image.src = "https://i.ytimg.com/vi/" + track.dataset.video + "/maxresdefault.jpg";
    button.append(image);
    button.onclick = () => play(track, true);
    player.replaceChildren(button);
  }

  function select(track, start = false, update = true) {
    if (current) current.removeAttribute("aria-current");
    current = track;
    current.setAttribute("aria-current", "true");
    const index = sequence.indexOf(track);
    const text = selector => track.querySelector(selector).textContent;
    const day = track.querySelector("time").dateTime;
    const label = text(".kind");
    const date = new Date(day + "T00:00:00Z").toLocaleDateString("en-US",
      { timeZone: "UTC", year: "numeric", month: "short", day: "numeric" });
    find("#title").textContent = text("strong");
    find("#by").textContent = text(".artist");
    find("#details").textContent = text(".place") + " · " + (label === "Posted" ? "Posted " : "") + date;
    find("#external").href = track.href;
    const pad = n => String(n).padStart(2, "0");
    find("#position").textContent = pad(index + 1) + " / " + pad(sequence.length) + "   ·   " + text("small");
    prev.disabled = index === 0;
    next.disabled = index === sequence.length - 1;
    if (update) history.replaceState(null, "", "#" + track.dataset.anchor);
    if (start) play(track, false);
    else poster(track);

    if (list.scrollHeight > list.clientHeight) {
      const bounds = list.getBoundingClientRect();
      const item = track.getBoundingClientRect();
      if (item.top < bounds.top) list.scrollTop += item.top - bounds.top;
      else if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom;
    }
    const bounds = player.getBoundingClientRect();
    if (update && (bounds.top < -1 || (start && bounds.bottom > window.innerHeight))) {
      deck.scrollIntoView({ block: "start" });
    }
  }

  function filter(year) {
    filters.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.year === year)));
    sequence = all.filter(track => {
      const match = year === "all" || year === track.dataset.year;
      track.parentElement.hidden = !match;
      return match;
    });
    list.scrollTop = 0;
  }

  function fromHash() {
    const match = all.find(track => "#" + track.dataset.anchor === location.hash);
    filter("all");
    select(match || all[0], false, false);
  }

  for (const track of all) {
    track.onclick = event => {
      if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
      event.preventDefault();
      select(track, true);
    };
  }
  for (const button of filters) {
    button.onclick = () => {
      if (button.getAttribute("aria-pressed") === "true") return;
      filter(button.dataset.year);
      select(sequence[0]);
    };
  }
  prev.onclick = () => select(sequence[sequence.indexOf(current) - 1], true);
  next.onclick = () => select(sequence[sequence.indexOf(current) + 1], true);
  deck.hidden = false;
  find(".years").hidden = false;
  window.addEventListener("hashchange", fromHash);
  fromHash();
})();
