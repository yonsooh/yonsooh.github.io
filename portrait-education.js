// Education uses the same records, links and media interactions as the archives.
window.PortraitEducation = function (root, records, archives, save) {
  "use strict";
  const programs = records?.education;
  if (!programs) return null;
  const page = root.querySelector("#education");
  const find = selector => page.querySelector(selector);
  const programsNav = [...page.querySelectorAll("[data-program]")];
  const controls = [...page.querySelectorAll("[data-work]")];
  const album = find(".scrapbook");
  const viewer = find(".photo-view");
  const results = find("#school-results");
  const portrait = root.querySelector("[data-portrait]");
  const formatter = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", timeZone: "UTC" });
  const month = value => formatter.format(new Date(value + "-01T00:00:00Z"));
  let current, section, position;
  root.querySelector("nav [data-page=education]").hidden = false;

  function imageURL(photo) {
    if (photo.image === "portrait.webp") return portrait.getAttribute("src");
    return photo.src || "./education/" + photo.image;
  }
  function enlarge(index) {
    const photos = programs[current].photos;
    position = (index + photos.length) % photos.length;
    const photo = photos[position];
    const img = viewer.querySelector("img");
    img.src = imageURL(photo);
    img.alt = photo.alt;
    viewer.querySelector("span").textContent = photo.caption;
    find(".next-photo").hidden = find(".previous-photo").hidden = photos.length === 1;
    if (!viewer.open) viewer.showModal();
  }
  viewer.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") enlarge(position - 1);
    if (event.key === "ArrowRight") enlarge(position + 1);
  });
  viewer.addEventListener("click", event => {
    if (event.target === viewer) viewer.close();
  });
  find(".previous-photo").addEventListener("click", () => enlarge(position - 1));
  find(".next-photo").addEventListener("click", () => enlarge(position + 1));

  function printPhotos(photos) {
    album.replaceChildren();
    album.dataset.album = current;
    photos.forEach((photo, index) => {
      const print = document.createElement("button");
      print.className = "snapshot";
      print.setAttribute("aria-label", "Enlarge photo · " + photo.alt);
      print.setAttribute("aria-haspopup", "dialog");
      const img = document.createElement("img");
      img.src = imageURL(photo);
      img.alt = photo.alt;
      const caption = document.createElement("span");
      caption.textContent = photo.caption;
      print.append(img, caption);
      print.addEventListener("click", () => enlarge(index));
      album.append(print);
    });
  }
  function show(slug = current, requested = section) {
    const key = programsNav.some(b => b.dataset.program === slug) ? slug : "masters";
    const program = programs[key];
    if (current !== key) {
      current = key;
      for (const button of programsNav) button.setAttribute("aria-pressed", String(button.dataset.program === key));
      find(".period").textContent = month(program.start) + " – " + (program.end ? month(program.end) : "Present");
      find(".program-info h3").textContent = program.school;
      const degree = program.degree === "Bachelor" ? "Bachelor’s degree" : program.degree;
      find(".degree").textContent = degree + " in " + program.field;
      const cumulative = program.basis === "cumulative";
      find(".grade span").textContent = cumulative ? "Cumulative GPA" : "MAE GPA";
      find(".grade mark").textContent = program.gpa + " / " + program.scale;
      find(".grade-basis").hidden = cumulative;
      find(".grade-basis").textContent = cumulative ? "" : "Self-calculated from MAE coursework.";
      printPhotos(program.photos);
    }
    archives.close();
    const available = controls.map(b => b.dataset.work).filter(k => program[k].length);
    section = available.includes(requested) ? requested : available[0];
    for (const button of controls) {
      const k = button.dataset.work;
      button.hidden = !program[k].length;
      button.setAttribute("aria-pressed", String(section === k));
      button.querySelector("b").textContent = program[k].length;
    }
    find(".study-controls").hidden = results.hidden = !section;
    find(".return-study").hidden = current !== "ucla";
    if (section) {
      results.setAttribute("aria-label", program.school + " · " + section);
      archives.render(results, section, records[section].filter(row => program[section].includes(row.id)));
    } else {
      results.replaceChildren();
      results.removeAttribute("aria-label");
    }
  }
  for (const button of programsNav) button.addEventListener("click", () => {
    show(button.dataset.program, "scholarships");
    save();
  });
  for (const button of controls) button.addEventListener("click", () => {
    show(current, button.dataset.work);
    save();
  });
  find(".return-study").addEventListener("click", () => {
    show("bachelors", "scholarships");
    find("[data-program=bachelors]").focus();
    page.scrollIntoView({ block: "start" });
    save();
  });
  function route() {
    return "/" + current + (section && section !== "scholarships" ? "/" + section : "");
  }
  return { show, route, viewer };
};
