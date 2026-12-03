(() => {
  const LANDMARK_ROLES = new Set([
    "banner", "complementary", "contentinfo", "form", "main",
    "navigation", "region", "search"
  ]);
  const SEMANTIC_TAGS = new Set([
    "header", "nav", "main", "aside", "footer", "section", "article",
    "form", "figure", "figcaption", "details", "summary", "address"
  ]);

  function labelFor(el) {
    return el.getAttribute("aria-label")
      || el.getAttribute("title")
      || el.getAttribute("name")
      || (el.innerText || "").trim().replace(/\s+/g, " ").slice(0, 100)
      || el.tagName.toLowerCase();
  }

  function collect() {
    const entries = [];
    const usedIds = new Set();

    // Headings form the primary, ordered table of contents.
    document.querySelectorAll("h1,h2,h3,h4,h5,h6,[role=heading][aria-level]").forEach((el, index) => {
      const level = /^H[1-6]$/.test(el.tagName)
        ? Number(el.tagName.slice(1))
        : Math.min(6, Math.max(1, Number(el.getAttribute("aria-level")) || 2));
      entries.push({
        kind: "heading", level, label: labelFor(el), tag: el.tagName.toLowerCase(),
        id: ensureId(el, `sn-heading-${index}`)
      });
    });

    // Add named landmarks and semantic containers as a second navigation layer.
    document.querySelectorAll("header,nav,main,aside,footer,section,article,form,[role]").forEach((el, index) => {
      const tag = el.tagName.toLowerCase();
      const role = el.getAttribute("role");
      const isLandmark = role ? LANDMARK_ROLES.has(role) : ["header","nav","main","aside","footer","form"].includes(tag);
      const isSemanticContainer = SEMANTIC_TAGS.has(tag);
      if (!isLandmark && !isSemanticContainer) return;

      const label = labelFor(el);
      // Avoid noisy unnamed generic sections; keep named sections/articles and landmarks.
      if (!label || label === tag || label === role) {
        if (!isLandmark || ["header","main","footer","nav"].includes(tag)) return;
      }
      const id = ensureId(el, `sn-region-${index}`);
      if (usedIds.has(id)) return;
      usedIds.add(id);
      entries.push({
        kind: isLandmark ? "landmark" : "element",
        level: 0, label, tag, role: role || "", id
      });
    });

    const metadata = {
      title: document.title,
      url: location.href,
      counts: {
        headings: entries.filter(x => x.kind === "heading").length,
        landmarks: entries.filter(x => x.kind === "landmark").length,
        semanticElements: entries.filter(x => x.kind === "element").length,
        aria: document.querySelectorAll("[aria-label],[aria-labelledby],[aria-describedby],[role]").length,
        microdata: document.querySelectorAll("[itemscope],[itemprop],[itemtype]").length
      }
    };
    return { metadata, entries };
  }

  function ensureId(el, seed) {
    if (!el.id) {
      let id = seed;
      let n = 1;
      while (document.getElementById(id)) id = `${seed}-${n++}`;
      el.id = id;
    }
    return el.id;
  }

  function navigate(id) {
    const el = document.getElementById(id);
    if (!el) return false;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    const previous = el.style.outline;
    el.style.outline = "3px solid #7c5cff";
    el.style.outlineOffset = "3px";
    window.setTimeout(() => { el.style.outline = previous; el.style.outlineOffset = ""; }, 1400);
    return true;
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "SN_GET_OUTLINE") {
      try { sendResponse({ ok: true, ...collect() }); }
      catch (error) { sendResponse({ ok: false, error: String(error) }); }
      return true;
    }
    if (message?.type === "SN_NAVIGATE") {
      sendResponse({ ok: navigate(message.id) });
    }
  });
})();