"use strict";
const viewer = document.querySelector("dialog");
const slide = viewer.querySelector("img");
const label = viewer.querySelector("[aria-live]");
let group, current;

function show(position) {
  current = (position + group.length) % group.length;
  const frame = group[current];
  slide.src = frame.href;
  viewer.scrollTop = 0;
  slide.alt = frame.querySelector("img").alt;
  label.textContent = slide.alt + " · " + (current + 1) + " / " + group.length;
  if (!viewer.open) viewer.showModal();
}

for (const strip of document.querySelectorAll(".strip")) {
  strip.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    group = Array.from(strip.querySelectorAll("a"));
    show(group.indexOf(link));
  });
}
viewer.querySelector("[data-close]").onclick = () => viewer.close();
for (const step of viewer.querySelectorAll("[data-step]")) {
  step.onclick = () => show(current + Number(step.dataset.step));
}
viewer.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft") show(current - 1);
  if (event.key === "ArrowRight") show(current + 1);
});
viewer.addEventListener("click", event => {
  if (event.target === viewer) viewer.close();
});
const clips = document.querySelectorAll("video");
for (const clip of clips) clip.addEventListener("play", () => {
  for (const other of clips) if (clip !== other) other.pause();
});
