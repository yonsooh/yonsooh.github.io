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
    grants: "Research grants", patents: "Patents", awards: "Awards", scholarships: "Scholarships",
    certifications: "Certifications & honors", projects: "Projects & activities",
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
  function projectList(ids) {
    const list = document.createElement("ul");
    list.className = "study-projects";
    const activities = { "project-mouth-mouse": "mouse", "service-silhouette": "dance" };
    for (const id of ids) {
      const row = document.createElement("li");
      const link = document.createElement("button");
      const activity = activities[id];
      const entry = activity ? records.extracurricular[activity] : records.projects[id];
      if (activity) {
        link.dataset.page = "extracurricular";
        link.dataset.activity = activity;
        link.textContent = entry.title;
      } else {
        link.dataset.page = "research";
        link.dataset.research = id;
        link.textContent = root.querySelector('.topics [data-project="' + id + '"] span').textContent;
      }
      row.append(link);
      if (entry.role) {
        const note = document.createElement("span");
        note.textContent = [entry.date, entry.role].filter(Boolean).join(" · ");
        row.append(note);
      }
      list.append(row);
    }
    return list;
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
    results.replaceChildren();
    for (const kind of section === "all" ? available : [section]) {
      const group = document.createElement("section");
      const heading = document.createElement("h3");
      heading.textContent = labels[kind];
      heading.hidden = section !== "all";
      group.append(heading);
      results.append(group);
      if (kind === "projects") {
        group.append(projectList(program.projects));
      } else {
        const list = document.createElement("ol");
        list.id = "study-" + kind;
        group.append(list);
        archives.render(list, kind, records[kind].filter(row => program[kind].includes(row.id)));
      }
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
