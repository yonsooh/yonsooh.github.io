/* The public site only. Never load Google's script before a visitor opts in. */
(() => {
  "use strict";
  const id = document.currentScript.dataset.ga4;
  if (location.origin !== "https://yonsooh.github.io" || !/^G-[A-Z0-9]{10}$/.test(id)) return;
  const root = document.querySelector("#yk-studio.published");
  const footer = document.querySelector("footer");
  const pages = {
    "/mouth-mouse/": "Mouth Mouse", "/magam/": "Ma:Gam", "/co2gather/": "CO₂Gather",
    "/sparklink/": "SparkLink", "/silhouette/": "Silhouette"
  };
  const path = location.pathname.replace(/index\.html$/, "");
  if (!footer || !(root ? path === "/" : Object.hasOwn(pages, path))) return;

  // Use the selected controls instead of the URL, which can include arbitrary text.
  function screen() {
    if (!root) return [path, pages[path]];
    const selected = name => root.querySelector('[data-' + name + '][aria-pressed="true"]');
    const tab = selected("page");
    const section = tab.dataset.page;
    const parts = [section];
    const title = [tab.textContent.trim()];
    if (section === "research") {
      const topic = selected("project");
      parts.push(topic.dataset.project.slice("project-".length));
      title.push(topic.querySelector("span").textContent);
      const filter = selected("related")?.dataset.related;
      if (filter && filter !== "papers") parts.push(filter);
    } else if (section === "education") {
      const program = selected("program");
      parts.push(program.dataset.program);
      title.push(program.textContent.trim());
      const filter = selected("work")?.dataset.work;
      if (filter && filter !== "all") parts.push(filter);
    }
    if (parts.length > 2) title.push(parts[2][0].toUpperCase() + parts[2].slice(1));
    return ["/" + parts.join("/"), title.join(" · ")];
  }

  function referringSite() {
    if (!document.referrer) return "";
    const referrer = new URL(document.referrer);
    return /^https?:$/.test(referrer.protocol) ? referrer.origin + "/" : "";
  }

  const key = "yk-analytics-v1";
  let enabled = false;
  let loaded = false;
  let lastPage = "";
  function tag() { window.dataLayer.push(arguments); }

  function view() {
    if (!enabled) return;
    const [route, title] = screen();
    const url = location.origin + route;
    if (url === lastPage) return;
    const page = { page_location: url, page_title: title, page_referrer: lastPage || referringSite() };
    tag("set", page);
    tag("event", "page_view", { ...page, send_to: id });
    lastPage = url;
  }

  function enable() {
    if (enabled) return;
    enabled = true;
    window["ga-disable-" + id] = false;
    if (!loaded) {
      loaded = true;
      window.dataLayer = window.dataLayer || [];
      tag("consent", "default", {
        analytics_storage: "granted", ad_storage: "denied",
        ad_user_data: "denied", ad_personalization: "denied"
      });
      // Suppress the default document view even if the tag initializes before config.
      tag("set", "send_page_view", false);
      tag("js", new Date());
      const [route, title] = screen();
      tag("set", { page_location: location.origin + route, page_title: title, page_referrer: referringSite() });
      tag("config", id, {
        send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
        cookie_domain: location.hostname, cookie_expires: 180 * 86400, cookie_update: false
      });
      const script = document.createElement("script");
      script.async = true;
      script.referrerPolicy = "origin";
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
      document.head.append(script);
    }
    view();
  }

  function disable() {
    enabled = false;
    lastPage = "";
    window["ga-disable-" + id] = true;
    for (const cookie of ["_ga", "_ga_" + id.slice(2)]) {
      document.cookie = cookie + "=; Max-Age=0; Path=/; Domain=" + location.hostname + "; Secure";
    }
  }

  root?.addEventListener("portfolio:navigate", view);
  window.addEventListener("pageshow", event => {
    if (event.persisted) { lastPage = ""; restore(); view(); }
  });
  // Record deliberate selections only. Hover previews and autoplay do not count.
  root?.addEventListener("click", event => {
    if (!enabled) return;
    const row = event.target.closest(".record");
    const link = event.target.closest("a");
    if (row && (link || event.target.closest(".reveal"))) {
      const content = row.querySelector(".fold")?.id.match(/-media-((pub|talk)-[a-z0-9-]+)$/);
      if (content && (link || row.classList.contains("pinned"))) {
        tag("event", "select_content", {
          content_type: content[2] === "pub" ? "paper" : "talk", content_id: content[1], send_to: id
        });
      }
    }
  });

  const settings = document.createElement("button");
  settings.type = "button";
  settings.id = "yk-privacy";
  settings.textContent = "Cookie settings";
  settings.setAttribute("aria-controls", "yk-consent");
  footer.lastElementChild.before(settings);
  const panel = document.createElement("aside");
  panel.id = "yk-consent";
  panel.setAttribute("aria-label", "Analytics cookies");
  panel.innerHTML = '<p>Allow <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">Google Analytics</a> cookies to count visits, page views and clicks on papers and talks? You can change this in Cookie settings.</p>' +
    '<div><button type="button">Decline</button><button type="button">Allow</button></div>';
  document.body.append(panel);
  const [decline, allow] = panel.querySelectorAll("button");
  function toggle(open) {
    panel.hidden = !open;
    settings.setAttribute("aria-expanded", String(open));
  }
  function apply(choice) {
    if (choice === "allow") enable();
    else disable();
    toggle(choice !== "allow" && choice !== "decline");
  }
  function restore() {
    let choice;
    try { choice = localStorage.getItem(key); } catch { /* Storage may be blocked. */ }
    apply(choice);
  }
  function choose(choice) {
    try { localStorage.setItem(key, choice); } catch { /* This page only. */ }
    apply(choice);
    if (settings.getBoundingClientRect().top < innerHeight) settings.focus({ preventScroll: true });
  }
  settings.onclick = () => { toggle(true); (enabled ? allow : decline).focus({ preventScroll: true }); };
  decline.onclick = () => choose("decline");
  allow.onclick = () => choose("allow");
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) restore();
  });
  restore();
})();
