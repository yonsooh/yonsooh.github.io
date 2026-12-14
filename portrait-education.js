// Education uses the same records, links and media interactions as the archives.
window.PortraitEducation = function (root, records, archives, save) {
  "use strict";
  const programs = records?.education;
  if (!programs) return null;
  const page = root.querySelector("#education");
  const find = selector => page.querySelector(selector);
  const programsNav = [...page.querySelectorAll("[data-program]")];
  const controls = [...page.querySelectorAll("[data-work]")];
  const mobile = find(".study-controls select");
  const categories = controls.map(button => button.dataset.work).filter(key => key !== "all");
  const labels = {
    projects: "Projects & Activities",
    grants: "Research grants", patents: "Patents", awards: "Awards", scholarships: "Scholarships",
    certifications: "Certifications & honors",
    papers: "Papers & manuscripts", talks: "Conference talks"
  };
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
  const showcase = find(".study-showcase");
  const projects = find(".study-projects");
  const projectNote = document.createElement("div");
  projectNote.className = "project-note";
  projectNote.id = "study-project-note";
  projectNote.setAttribute("aria-live", "polite");
  projects.after(projectNote);
  const arrows = find(".project-arrows");
  const icons = find("#project-icons").content;

  function updateArrows() {
    const end = projects.scrollWidth - projects.clientWidth;
    arrows.hidden = end <= 1;
    arrows.firstElementChild.disabled = projects.scrollLeft <= 1;
    arrows.lastElementChild.disabled = projects.scrollLeft >= end - 1;
  }
  new ResizeObserver(updateArrows).observe(projects);
  projects.addEventListener("scroll", updateArrows);
  for (const button of arrows.children) button.addEventListener("click", () => {
    const [first, second] = projects.children;
    if (second) projects.scrollBy({ left: Number(button.dataset.step) * (second.offsetLeft - first.offsetLeft) });
  });
  // Touch and trackpads scroll natively. Capture a mouse drag only after it leaves click range.
  let drag;
  projects.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" && event.button === 0 && !arrows.hidden) {
      drag = { x: event.clientX, left: projects.scrollLeft };
    }
  });
  projects.addEventListener("pointermove", event => {
    if (!drag || event.pointerType !== "mouse" || !(event.buttons & 1)) return;
    const distance = drag.x - event.clientX;
    if (!projects.hasPointerCapture(event.pointerId)) {
      if (Math.abs(distance) < 6) return;
      projects.setPointerCapture(event.pointerId);
      projects.classList.add("dragging");
    }
    projects.scrollLeft = drag.left + distance;
  });
  function finishDrag() {
    drag = null;
    projects.classList.remove("dragging");
  }
  projects.addEventListener("pointerup", finishDrag);
  projects.addEventListener("lostpointercapture", finishDrag);
  projects.addEventListener("pointercancel", finishDrag);
  projects.addEventListener("keydown", event => {
    const row = event.target.closest("li");
    if (!row) return;
    const next = { ArrowRight: row.nextElementSibling, ArrowLeft: row.previousElementSibling,
      Home: projects.firstElementChild, End: projects.lastElementChild }[event.key];
    if (next) {
      event.preventDefault();
      next.querySelector("button").focus();
    }
  });

  function toggleNote(button, record) {
    const open = button.getAttribute("aria-expanded") !== "true";
    projects.querySelector('[aria-expanded=true]')?.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-expanded", String(open));
    projectNote.replaceChildren();
    if (!open) return;
    const title = document.createElement("h4");
    const note = document.createElement("p");
    title.textContent = record.title + " · " + record.date;
    note.textContent = record.detail;
    projectNote.append(title, note);
    if (record.awards.length) {
      const list = document.createElement("ol");
      projectNote.append(list);
      archives.render(list, "awards", records.awards.filter(row => record.awards.includes(row.id)));
    }
  }

  function printProjects(ids) {
    projectNote.replaceChildren();
    projects.replaceChildren();
    const activities = { "project-mouth-mouse": "mouse", "service-silhouette": "dance" };
    for (const id of ids) {
      const row = document.createElement("li");
      const link = document.createElement("button");
      const print = document.createElement("span");
      print.className = "activity-print";
      print.setAttribute("aria-hidden", "true");
      const caption = document.createElement("span");
      caption.className = "project-name";
      const activity = activities[id];
      const note = records.campus?.[id];
      const entry = activity ? records.extracurricular[activity] : note || records.projects[id];
      if (activity) {
        row.className = activity;
        if (activity === "mouse") {
          link.addEventListener("click", () => location.assign(archives.mouseURL));
        } else {
          link.dataset.page = "extracurricular";
          link.dataset.activity = activity;
        }
        print.append(root.querySelector(".activity." + activity + " .activity-print span").cloneNode(true));
        caption.textContent = entry.title;
      } else if (note) {
        row.className = "campus-project";
        link.setAttribute("aria-controls", projectNote.id);
        link.setAttribute("aria-expanded", "false");
        link.addEventListener("click", () => toggleNote(link, note));
        print.append(icons.querySelector('[data-icon="' + id + '"]').cloneNode(true));
        caption.textContent = entry.title;
      } else {
        link.dataset.page = "research";
        link.dataset.research = id;
        const name = root.querySelector('.topics [data-project="' + id + '"] span').textContent;
        const icon = icons.querySelector('[data-icon="' + id + '"]');
        if (icon) print.append(icon.cloneNode(true));
        else print.textContent = name.charAt(0);
        caption.textContent = id === "project-tepy" ? entry.title.split(" · ")[0] : name;
        if (caption.textContent !== name) link.setAttribute("aria-label", caption.textContent + " · " + name);
      }
      link.title = [link.getAttribute("aria-label") || caption.textContent, entry.date, entry.role].filter(Boolean).join(" · ");
      link.append(print, caption);
      row.append(link);
      projects.append(row);
    }
    projects.scrollTo({ left: 0, behavior: "instant" });
    updateArrows();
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
      mobile.replaceChildren(new Option("All achievements", "all"));
      for (const button of controls) {
        const kind = button.dataset.work;
        if (kind === "all") continue;
        const count = program[kind].length;
        button.hidden = !count;
        button.querySelector("b").textContent = count;
        if (count) mobile.add(new Option(labels[kind] + " (" + count + ")", kind));
      }
    }
    archives.close();
    const available = categories.filter(k => program[k].length);
    section = available.includes(requested) ? requested : "all";
    mobile.value = section;
    for (const button of controls) {
      button.setAttribute("aria-pressed", String(section === button.dataset.work));
    }
    find(".study-controls").hidden = results.hidden = !available.length;
    find(".return-study").hidden = current !== "ucla";
    results.setAttribute("aria-label", program.school + " · " + (labels[section] || "All achievements"));
    results.replaceChildren(showcase);
    showcase.hidden = !available.includes("projects") || !["all", "projects"].includes(section);
    for (const kind of section === "all" ? available : [section]) {
      if (kind === "projects") {
        printProjects(program.projects);
        continue;
      }
      const group = document.createElement("section");
      const heading = document.createElement("h3");
      heading.textContent = labels[kind];
      heading.hidden = section !== "all";
      group.append(heading);
      results.append(group);
      const list = document.createElement("ol");
      list.id = "study-" + kind;
      group.append(list);
      archives.render(list, kind, records[kind].filter(row => program[kind].includes(row.id)));
    }
  }
  for (const button of programsNav) button.addEventListener("click", () => {
    show(button.dataset.program, "all");
    save();
  });
  for (const button of controls) button.addEventListener("click", () => {
    show(current, button.dataset.work);
    save();
  });
  mobile.addEventListener("change", () => {
    show(current, mobile.value);
    save();
  });
  find(".return-study").addEventListener("click", () => {
    show("bachelors", "all");
    find("[data-program=bachelors]").focus();
    page.scrollIntoView({ block: "start" });
    save();
  });
  function route() {
    return "/" + current + (section === "all" ? "" : "/" + section);
  }
  return { show, route, viewer };
};
