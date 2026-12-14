// No private CV destinations in the reusable demo. Local bundles can supply them.
window.PortraitArchives = function (root, records, media) {
  "use strict";
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const demos = [
    ["2026", "10.08", "Spacecraft control", "Formation flight", 0],
    ["2026", "07.27", "Maneuver detection", "Tracking changes in orbit", 1],
    ["2025", "11.13", "Mars landing guidance", "Atmospheric entry", 2]
  ].map(([year, day, title, detail, model]) => ({
    id: "demo-" + model, year, day, title, detail, model, status: "Demo"
  }));
  const archive = records || {
    papers: demos, talks: demos,
    awards: [{ id: "demo-award", year: "2026", title: "Student presentation award", organization: "Demo", links: [] }]
  };
  const sections = ["papers", "talks", "awards"];
  const pages = {
    "service-silhouette": "silhouette/",
    "project-mouth-mouse": "mouth-mouse/", "project-magam": "magam/",
    "project-co2gather": "co2gather/", "team-sparklink": "sparklink/",
    "project-dameum": "sparklink/#dameum", "project-ghostbusters": "sparklink/#ghostbusters",
    "project-funding-clinic": "sparklink/#clinic"
  };
  function projectURL(id) {
    return pages[id] && (root.classList.contains("published") ? "./" : "https://yonsooh.github.io/") + pages[id];
  }
  const mouseURL = projectURL("project-mouth-mouse");
  const relatedSections = [...sections, "grants"];
  let current, pinned = false, pending, leave, dispose;
  function close() {
    clearTimeout(pending);
    clearTimeout(leave);
    pinned = false;
    if (!current) return;
    current.trigger.setAttribute("aria-expanded", "false");
    current.box.inert = true;
    current.item.classList.remove("open", "pinned");
    dispose();
    current = null;
  }
  function open(row, pin) {
    clearTimeout(leave);
    clearTimeout(pending);
    if (current === row) {
      if (pin) {
        pinned = true;
        row.item.classList.add("pinned");
      }
      return;
    }
    close();
    current = row;
    pinned = pin;
    row.trigger.setAttribute("aria-expanded", "true");
    row.item.classList.add("open");
    row.item.classList.toggle("pinned", pin);
    row.box.inert = false;
    dispose = row.mount();
  }
  function wire(row) {
    const { item, trigger, box } = row;
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", box.id);
    box.inert = true;
    item.addEventListener("pointerenter", e => {
      if (e.pointerType !== "mouse" || pinned || root.querySelector(".frame-dialog[open]")) return;
      clearTimeout(pending);
      if (current === row) {
        clearTimeout(leave);
        return;
      }
      pending = setTimeout(() => {
        if (!pinned && item.matches(":hover")) open(row, false);
      }, 120);
    });
    item.addEventListener("pointerleave", e => {
      if (e.pointerType !== "mouse") return;
      clearTimeout(pending);
      if (current !== row || pinned) return;
      leave = setTimeout(() => {
        if (!pinned && current === row && !item.matches(":hover")) close();
      }, 160);
    });
    trigger.addEventListener("click", () => {
      if (current === row && pinned) close();
      else open(row, true);
    });
    item.addEventListener("focusin", e => {
      if (e.target.matches(":focus-visible") && !box.contains(e.target)) open(row, false);
    });
    item.addEventListener("focusout", e => {
      if (current === row && !pinned && !item.contains(e.relatedTarget)) close();
    });
    box.addEventListener("pointerdown", () => { if (current === row) open(row, true); });
  }
  root.addEventListener("keydown", e => {
    if (e.key !== "Escape" || !current || root.querySelector(".frame-dialog[open]")) return;
    if (current.box.contains(document.activeElement)) current.trigger.focus({ preventScroll: true });
    close();
  });
  root.addEventListener("pointerdown", e => {
    if (current && !current.item.contains(e.target)) close();
  });
  document.addEventListener("pointerleave", e => {
    if (e.pointerType === "mouse" && !pinned && !root.querySelector(".frame-dialog[open]")) close();
  });

  function resourceLink(link, label, context, cls) {
    const a = make("a", cls, root.classList.contains("published") ? label : label + " ↗");
    a.href = link.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.setAttribute("aria-label", label + " · " + context);
    return a;
  }

  function addRecord(list, section, entry, links) {
    const item = make("li", "record");
    const meta = make("div", "award-meta");
    if (entry.label) meta.append(make("mark", "", entry.label));
    if (entry.date) meta.append(make("span", "", entry.date));
    if (entry.organization) meta.append(make("strong", "", entry.organization));
    item.append(meta, make("h4", "", entry.title));
    if (entry.number) item.append(make("p", "patent-number", "Korean Patent No. " + entry.number));
    if (entry.detail) item.append(make("p", "", entry.detail));
    if (entry.parts?.length) {
      const details = make("details");
      const label = section === "scholarships" ? "Semester history" : "Award history";
      details.append(make("summary", "", label + " (" + entry.parts.length + ")"));
      const parts = make("ol", "award-parts");
      for (const part of entry.parts) {
        const row = make("li");
        row.append(make("span", "", part.date), make("strong", "", part.title));
        parts.append(row);
      }
      details.append(parts);
      item.append(details);
    }
    const research = (section === "grants" || entry.credentialKind === "grants") && list.closest("#school-results")
      ? Object.keys(archive.projects).find(id => archive.projects[id].grants?.includes(entry.id))
      : null;
      const mouseAward = section === "awards" && archive.extracurricular?.mouse.awards.includes(entry.id);
    const campusID = section === "awards" && Object.keys(archive.campus || {})
      .find(id => pages[id] && archive.campus[id].awards.includes(entry.id));
    if (links.length || entry.project === "project-mouth-mouse" || mouseAward || research || campusID) {
      const actions = make("div", "paper-actions");
      for (const link of links) actions.append(resourceLink(link, link.label, entry.title));
      if (campusID) {
        const project = make("a", "project-link", archive.campus[campusID].title + " project");
        project.href = projectURL(campusID) + "#awards";
        actions.append(project);
      }
        if (entry.project === "project-mouth-mouse" || mouseAward) {
          const project = make("a", "project-link", "Mouth Mouse project");
          project.href = mouseURL + (mouseAward ? "#awards" : "");
        actions.append(project);
      }
      if (research) {
        const title = root.querySelector('.topics [data-project="' + research + '"] span').textContent;
        const project = make("button", "project-link", title);
        project.dataset.page = "research";
        project.dataset.research = research;
        project.dataset.workType = entry.credentialKind || section;
        actions.append(project);
      }
      item.append(actions);
    }
    list.append(item);
  }

  function addEntry(list, section, entry, id) {
    const links = (entry.links || []).filter(link => /^https:\/\//i.test(link.url));
    if (section !== "papers" && section !== "talks") return addRecord(list, section, entry, links);
    const talk = section === "talks";
    const frames = archive.gallery?.[entry.id];
    const item = make("li", "record");
    const body = make("div", "record-body");
    const trigger = make("button", "reveal");
    const heading = make("h4");
    const note = make("p");
    // Highlight a status already present in a citation just once.
    const statusStart = talk ? -1 : entry.detail.indexOf(entry.status);
    if (statusStart >= 0) {
      note.append(document.createTextNode(entry.detail.slice(0, statusStart)),
        make("mark", "", entry.status), document.createTextNode(entry.detail.slice(statusStart + entry.status.length)));
    } else {
      note.append(make("mark", "", entry.status));
      if (entry.detail) note.append(" · " + entry.detail);
    }
    if (talk) {
      const meta = make("div", "talk-meta");
      const date = make("time", "", entry.day);
      date.setAttribute("aria-label", entry.year + " " + entry.day);
      meta.append(date);
      for (const link of links) {
        const slides = link.label === "Presentation" || link.label === "Slides";
        meta.append(resourceLink(link, slides ? "Slides" : link.label, entry.detail || entry.title,
          slides ? "slides-link" : "conference-link"));
      }
      trigger.append(make("span", "event", entry.title), make("span", "expand-sign"));
      heading.append(trigger);
      item.append(meta);
      body.append(heading, note);
    } else {
      const paper = links.find(link => ["Full Paper", "Preprint", "arXiv", "Proceedings"].includes(link.label));
      if (paper) heading.append(resourceLink(paper, entry.title, paper.label, "paper-link"));
      else heading.textContent = entry.title;
      const hasVideo = frames?.some(frame => frame.poster);
      const label = hasVideo ? "Simulation & figure" : frames?.length > 1 ? "Figures" : "Figure";
      trigger.append(label, make("span", "expand-sign"));
      trigger.setAttribute("aria-label", "Preview " + label.toLowerCase() + " for " + entry.title);
      const actions = make("div", "paper-actions");
      actions.append(trigger);
      for (const link of links) actions.append(resourceLink(link, link.label, entry.title));
      body.append(heading, note, actions);
    }
    const box = make("div", "fold");
    box.id = id;
    const clip = make("div", "clip");
    const host = make("figure", "preview");
    clip.append(host);
    box.append(clip);
    body.append(box);
    item.append(body);
    list.append(item);
    if (frames?.length) {
      wire({ item, trigger, box, mount: () => media.mount(host, frames, { autoplay: talk }) });
    } else {
      if (talk) heading.textContent = entry.title;
      else trigger.remove();
      box.remove();
    }
  }

  function render(list, section, entries) {
    list.replaceChildren();
    list.className = "years " + section;
    const years = new Set(entries.map(entry => entry.year));
    const prefix = (list.id || section) + "-media-";
    for (const year of years) {
      const group = make("li", "year");
      const items = make("ol", "items");
      group.append(make("h3", "", year), items);
      list.append(group);
      for (const entry of entries.filter(record => record.year === year)) {
        addEntry(items, section, entry, prefix + entry.id);
      }
    }
  }
  for (const section of sections) {
    if (!archive[section]?.length) continue;
    root.querySelector('nav [data-page="' + section + '"]').hidden = false;
    render(root.querySelector("#" + section + " ol"), section, archive[section]);
  }
  for (const section of ["patents", "certifications"]) {
    const block = root.querySelector("#" + section);
    block.hidden = !archive[section]?.length;
    if (block.hidden) continue;
    root.querySelector("nav [data-page=credentials]").hidden = false;
    render(block.querySelector("ol"), section, archive[section]);
  }

  if (archive.extracurricular) {
    root.querySelector("nav [data-page=extracurricular]").hidden = false;
    const { mouse, dance } = archive.extracurricular;
    const activities = root.querySelector("#extracurricular");
    const groups = archive.education?.bachelors.groups || {};
    const icons = root.querySelector("#project-icons").content;
    for (const id of ["team-sparklink", "project-co2gather", "project-magam", "council", "service-peer-mentor"]) {
      const entry = archive.campus?.[id];
      const members = groups[id] || [];
      if (!entry && !members.length) continue;
      const article = make("article", "activity campus-activity");
      const print = make("div", "activity-print");
      print.setAttribute("aria-hidden", "true");
      print.append(icons.querySelector('[data-icon="' + id + '"]').cloneNode(true));
      const content = make("div", "");
      content.append(make("p", "activity-meta", entry?.date || "Yonsei University"),
        make("h3", "", entry?.title || "Student Council"));
      if (entry) content.append(make("p", "activity-role", entry.detail));
      const links = make("div", "activity-description");
      for (const key of [id, ...members]) {
        const item = archive.campus[key];
        if (pages[key]) {
          const link = make("a", "patent-link", (key === id ? "Explore " : "") + item.title + " ↗");
          link.href = projectURL(key);
          links.append(link);
        } else if (item && key !== id) {
          const p = make("p", "");
          p.append(make("strong", "", item.title + " · " + item.date), document.createElement("br"), item.detail);
          links.append(p);
        }
      }
      content.append(links);
      article.append(print, content);
      activities.append(article);
    }
    for (const [key, entry] of Object.entries({ mouse, dance })) {
      const article = root.querySelector(".activity." + key);
      article.querySelector(".activity-meta").textContent =
        [entry.date, entry.organization || "Assistive technology"].join(" · ");
      article.querySelector("h3").textContent = entry.title;
      article.querySelector(".activity-role").textContent = entry.role;
    }
    const covers = make("a", "patent-link", "Watch dance covers →");
    covers.href = projectURL("service-silhouette");
    const danceLinks = make("div", "activity-description");
    danceLinks.append(covers);
    activities.querySelector(".dance .activity-role").after(danceLinks);
    const description = root.querySelector(".mouse .activity-description");
    for (const text of mouse.highlights) description.append(make("p", "", text));
    const story = make("a", "patent-link", "Explore Mouth Mouse →");
    story.href = mouseURL;
    description.append(story);
    for (const link of mouse.links || []) description.append(resourceLink(link, link.label, mouse.title, "patent-link"));
    const awards = archive.awards.filter(entry => mouse.awards.includes(entry.id));
    if (awards.length) {
      const details = root.querySelector(".mouse details");
      details.hidden = false;
      details.querySelector("summary").textContent = "Project awards (" + awards.length + ")";
      render(details.querySelector("ol"), "awards", awards);
    }
  }

  const related = root.querySelector("#related");
  const results = related.querySelector("#project-results");
  const filters = related.querySelectorAll("[data-related]");
  const jump = root.querySelector(".work-jump");
  function showRelated(topicButton, requested) {
    close();
    const project = archive.projects?.[topicButton.dataset.project];
    const title = project?.title || topicButton.querySelector("span").textContent;
    related.querySelector("h3").textContent = title;
    const info = related.querySelector(".project-info");
    info.replaceChildren();
    info.hidden = !project?.description;
    if (!info.hidden) {
      info.append(make("strong", "", [project.date, project.role].join(" · ")),
        make("p", "", project.description));
    }
    const matches = {};
    for (const key of relatedSections) {
      matches[key] = (archive[key] || []).filter(entry => project
        ? project[key]?.includes(entry.id)
        : !records && (entry.model ?? 0) === Number(topicButton.dataset.topic));
    }
    const available = relatedSections.filter(key => matches[key].length);
    const selected = available.includes(requested) ? requested : available[0];
    for (const button of filters) {
      const key = button.dataset.related;
      button.hidden = !matches[key].length;
      button.setAttribute("aria-pressed", String(selected === key));
      button.querySelector("b").textContent = matches[key].length;
    }
    related.querySelector(".related-controls").hidden = !selected;
    related.querySelector(".all-records").hidden = !sections.includes(selected);
    related.querySelector(".no-records").hidden = Boolean(selected || project?.description);
    results.hidden = !selected;
    jump.hidden = !selected;
    if (selected) {
      const summary = available.map(key => {
        const n = matches[key].length;
        return n + " " + (n === 1 ? key.slice(0, -1) : key);
      }).join(" · ");
      jump.textContent = root.classList.contains("published") ? summary : summary + " ↓";
      jump.setAttribute("aria-label", "View related work · " + summary);
      related.querySelector(".all-records span").textContent = " " + selected;
      related.querySelector(".all-records").setAttribute("aria-label", "All " + selected);
      results.setAttribute("aria-label", title + " · " + selected);
      render(results, selected, matches[selected]);
    } else {
      results.replaceChildren();
      results.removeAttribute("aria-label");
    }
    return selected;
  }
  return { close, showRelated, render, mouseURL, projectURL };
};
