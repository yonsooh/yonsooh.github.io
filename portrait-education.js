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
    awards: "Awards", scholarships: "Scholarships",
    credentials: "Credentials",
    papers: "Papers & manuscripts", talks: "Conference talks"
  };
  const credentialKinds = ["grants", "patents", "certifications"];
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

  const element = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  const groupNames = { coursework: "Coursework Projects", council: "Student Council" };
  const activities = { "project-mouth-mouse": "mouse", "service-silhouette": "dance" };
  const covers = {
    "project-mouth-mouse": "mouth-mouse/hero.webp", "project-magam": "stories/magam-demo.webp",
    "project-co2gather": "stories/interface.webp", "team-sparklink": "stories/shampoo.webp"
  };
  const icon = id => icons.querySelector('[data-icon="' + id + '"]').cloneNode(true);
  const published = root.classList.contains("published");

  const assignments = [
    "Pseudo-random numbers", "Gaussian random numbers", "Interpolation", "2D interpolation and sampling",
    "Anti-aliasing and Fourier series", "Upscaling and Fourier transforms", "Fast Fourier transforms",
    "Chi-square fitting", "Optimization I", "Optimization II", "Runge–Kutta methods and root finding",
    "Student’s t-test"
  ];
  function coursework(panel, key) {
    const slides = programs[current].slides?.[key] || [];
    if (!slides.length) return;
    const frame = element("figure", "deck");
    const title = records.campus[key].title;
    const render = (names, label) => {
      const frames = names.map((name, i) => ({ name, caption: label + " · Slide " + (i + 1) }));
      window.PortraitMedia.mount(frame, frames, { folder: "coursework" });
    };
    if (key === "project-computational-astronomy") {
      const chapters = element("select", "assignment");
      chapters.setAttribute("aria-label", "Computational astronomy assignment");
      assignments.forEach((label, i) => {
        const number = String(i + 1).padStart(2, "0");
        const prefix = "hw" + number + "-";
        if (slides.some(name => name.startsWith(prefix))) chapters.add(new Option(number + " · " + label, prefix));
      });
      if (chapters.length) {
        chapters.onchange = () => render(slides.filter(name => name.startsWith(chapters.value)),
          chapters.selectedOptions[0].text);
        panel.querySelector(".sub-copy").append(chapters);
        chapters.onchange();
      } else render(slides, title);
    } else render(slides, title);
    panel.append(frame);
  }

  function subprojects(id, keys) {
    const options = element("div", "sub-options");
    const panel = element("div", "sub-preview");
    function select(key) {
      for (const btn of options.children) btn.setAttribute("aria-pressed", String(btn.dataset.key === key));
      const item = records.campus[key];
      panel.replaceChildren();
      const body = element("div", "sub-copy");
      body.append(element("h5", "", item.title), element("small", "", item.date), element("p", "", item.detail));
      if (item.awards.length) {
        const list = element("ol", "");
        archives.render(list, "awards", records.awards.filter(row => item.awards.includes(row.id)));
        body.append(list);
      }
      panel.append(body);
      if (id === "coursework") coursework(panel, key);
      else if (id === "team-sparklink") {
        const link = element("a", "preview-link", "Explore " + item.title + " ↗");
        link.href = archives.projectURL(key);
        body.append(link);
        if (published) {
          const img = element("img", "sub-photo");
          img.src = "./stories/" + { "project-dameum": "shampoo", "project-ghostbusters": "ghost",
            "project-funding-clinic": "clinic" }[key] + ".webp";
          img.alt = item.title;
          panel.append(img);
        }
      } else panel.append(icon(key));
    }
    for (const key of keys) {
      const button = element("button", "", records.campus[key].title);
      button.dataset.key = key;
      button.onclick = () => select(key);
      options.append(button);
    }
    if (keys.length > 1) projectNote.append(options);
    projectNote.append(panel);
    select(keys[0]);
  }

  let active, previewTimer, disposePreview;
  function closePreview() {
    clearTimeout(previewTimer);
    disposePreview?.();
    disposePreview = null;
    active?.setAttribute("aria-expanded", "false");
    active = null;
    projectNote.replaceChildren();
  }
  showcase.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !active) return;
    active.focus({ preventScroll: true });
    closePreview();
  });
  showcase.addEventListener("pointerleave", event => {
    if (event.pointerType === "mouse" && !showcase.matches(":focus-within") && !showcase.querySelector("dialog[open]")) closePreview();
  });
  function preview(button, id, name, entry) {
    if (section !== "projects" || active === button || !button.isConnected) return;
    closePreview();
    active = button;
    button.setAttribute("aria-expanded", "true");
    const bar = element("div", "preview-bar");
    const close = element("button", "preview-close", "×");
    close.setAttribute("aria-label", "Close project preview");
    close.onclick = () => { button.focus({ preventScroll: true }); closePreview(); };
    bar.append(element("h4", "", name), close);
    projectNote.append(bar);
    const keys = programs[current].groups?.[id];
    const url = archives.projectURL(id);
    if (groupNames[id]) {
      subprojects(id, keys);
      return;
    }
    const row = element("div", "preview-row");
    const body = element("div", "");
    const research = records.projects[id];
    const example = research && records.papers.find(p => research.papers.includes(p.id));
    if (entry.date) body.append(element("small", "", entry.date));
    const detail = entry.detail || entry.description || entry.highlights?.[0] ||
      (id === "service-silhouette" ? [entry.organization, entry.role].join(" · ") :
      example?.title || entry.title);
    body.append(element("p", "", detail));
    if (keys && id === "project-vtdc") {
      const lab = records.campus[keys[0]];
      body.append(element("p", "lab", lab.title + " · " + lab.detail));
    }
    if (url) {
      const link = element("a", "preview-link", id === "service-silhouette"
        ? "Watch dance covers ↗" : "Explore " + name + " ↗");
      link.href = url;
      body.append(link);
    } else if (research || activities[id]) {
      const jump = element("button", "preview-link", research ? "View research →" : "View activity →");
      jump.dataset.page = research ? "research" : "extracurricular";
      if (research) jump.dataset.research = id;
      else jump.dataset.activity = activities[id];
      body.append(jump);
    }
    row.append(body);
    const examples = records.gallery?.[id] || [];
    const clips = examples.filter(frame => frame.poster);
    const exampleImage = examples.find(frame => frame.name.endsWith(".webp"));
    if (clips.length || exampleImage?.figure_caption) {
      const preview = element("figure", "deck");
      row.append(preview);
      disposePreview = window.PortraitMedia.mount(preview, clips.length ? clips : [exampleImage]);
    } else if (exampleImage) {
      const photo = element("img", "sub-photo");
      photo.src = window.PortraitMedia.base + "media/" + exampleImage.name;
      photo.alt = exampleImage.caption;
      row.append(photo);
    } else if (published && covers[id] && !keys) {
      const photo = element("img", "sub-photo");
      photo.src = "./" + covers[id];
      photo.alt = name;
      row.append(photo);
    }
    projectNote.append(row);
    if (id === "team-sparklink") subprojects(id, keys);
  }

  function printProjects(ids) {
    closePreview();
    projects.replaceChildren();
    const interactive = section === "projects";
    showcase.classList.toggle("has-preview", interactive);
    for (const id of ids) {
      const activity = activities[id];
      const research = records.projects[id];
      const entry = activity ? records.extracurricular[activity] : research || records.campus[id];
      const name = groupNames[id] || (research && id !== "project-tepy"
        ? root.querySelector('.topics [data-project="' + id + '"] span').textContent
        : entry.title.split(" · ")[0]);
      const row = element("li", activity || (research ? "" : "campus-project"));
      const button = element("button", "");
      button.dataset.item = id;
      const print = element("span", "activity-print");
      print.setAttribute("aria-hidden", "true");
      print.append(activity ? root.querySelector(".activity." + activity + " .activity-print span").cloneNode(true) : icon(id));
      button.append(print, element("span", "project-name", name));
      const url = archives.projectURL(id);
      if (research) {
        button.dataset.page = "research";
        button.dataset.research = id;
      }
      const open = () => preview(button, id, name, entry);
      if (interactive) {
        button.setAttribute("aria-controls", projectNote.id);
        button.setAttribute("aria-expanded", "false");
        button.addEventListener("pointerenter", event => {
          if (event.pointerType !== "mouse" || drag) return;
          clearTimeout(previewTimer);
          previewTimer = setTimeout(() => { if (!drag) open(); }, 90);
        });
        button.addEventListener("pointerleave", () => clearTimeout(previewTimer));
        button.addEventListener("focus", () => { if (button.matches(":focus-visible")) open(); });
        button.addEventListener("keydown", event => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            open();
            (projectNote.querySelector(".sub-options button, .preview-link") || projectNote.querySelector("button")).focus();
          }
        });
      }
      button.addEventListener("click", event => {
        if (interactive && (event.pointerType === "touch" || event.pointerType === "pen" || (!url && !button.dataset.page))) {
          event.stopPropagation();
          open();
        } else if (url) location.assign(url);
        else if (!button.dataset.page) {
          const offset = projects.scrollLeft;
          show(current, "projects");
          save();
          projects.scrollTo({ left: offset, behavior: "instant" });
          const selected = projects.querySelector('[data-item="' + id + '"]');
          selected.focus({ preventScroll: true });
          selected.click();
        }
      });
      row.append(button);
      projects.append(row);
    }
    projects.scrollTo({ left: 0, behavior: "instant" });
    updateArrows();
  }
  function show(slug = current, requested = section) {
    const key = programsNav.some(b => b.dataset.program === slug) ? slug : "masters";
    const program = programs[key];
    // Combine only the records assigned to this degree. Keep older Education links working.
    const rows = kind => records[kind].filter(row => program[kind].includes(row.id));
    const credentials = credentialKinds.flatMap(kind => rows(kind).map(row => ({ ...row, credentialKind: kind })))
      .sort((a, b) => b.year.localeCompare(a.year));
    const countFor = kind => kind === "credentials" ? credentials.length : program[kind].length;
    if (credentialKinds.includes(requested)) requested = "credentials";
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
        const count = countFor(kind);
        button.hidden = !count;
        button.querySelector("b").textContent = count;
        if (count) mobile.add(new Option(labels[kind] + " (" + count + ")", kind));
      }
    }
    archives.close();
    closePreview();
    const available = categories.filter(countFor);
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
      archives.render(list, kind, kind === "credentials" ? credentials : rows(kind));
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
  return { show, route, viewer, closePreview };
};
