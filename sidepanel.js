const $ = (id) => document.getElementById(id);
let currentTab = "outline";

async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  return tab;
}
function showNotice(message) {
  $("notice").textContent = message;
  $("notice").classList.remove("hidden");
}
function hideNotice() { $("notice").classList.add("hidden"); }

async function scan() {
  hideNotice();
  $("page-title").textContent = "Scanning…";
  $("outline-list").innerHTML = '<div class="empty">Scanning document…</div>';
  try {
    const tab = await activeTab();
    if (!tab?.id || !/^https?:/.test(tab.url || "")) {
      throw new Error("Open a regular website to inspect its page structure. Browser-internal pages cannot be scanned.");
    }
    let result;
    try {
      result = await chrome.tabs.sendMessage(tab.id, { type: "SN_GET_OUTLINE" });
    } catch {
      // Recover on tabs where the extension was installed after the page loaded.
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
      result = await chrome.tabs.sendMessage(tab.id, { type: "SN_GET_OUTLINE" });
    }
    if (!result?.ok) throw new Error(result?.error || "Could not read this page.");
    render(result);
  } catch (error) {
    $("page-title").textContent = "Page unavailable";
    $("page-url").textContent = "";
    $("outline-list").innerHTML = '<div class="empty">No outline available.</div>';
    showNotice(error.message || "Could not inspect this page.");
  }
}
function render(data) {
  const { metadata, entries } = data;
  $("page-title").textContent = metadata.title || "Untitled page";
  $("page-url").textContent = new URL(metadata.url).hostname;
  $("stats").innerHTML = [
    ["Headings", metadata.counts.headings],
    ["Landmarks", metadata.counts.landmarks],
    ["ARIA", metadata.counts.aria],
    ["Microdata", metadata.counts.microdata]
  ].map(([label, value]) => `<span class="stat"><b>${value}</b> ${label}</span>`).join("");

  const headings = entries.filter(x => x.kind === "heading");
  $("heading-count").textContent = headings.length;
  $("element-count").textContent = entries.filter(x => x.kind !== "heading").length;
  $("outline-list").innerHTML = headings.length
    ? headings.map(item => nodeHtml(item, true)).join("")
    : '<div class="empty">No headings found on this page.</div>';

  const semantic = entries.filter(x => x.kind !== "heading");
  $("semantic-summary").innerHTML = `<div class="summary-grid">
    <div class="summary-item"><b>${metadata.counts.aria}</b><span>ARIA-related attributes</span></div>
    <div class="summary-item"><b>${metadata.counts.microdata}</b><span>Microdata attributes</span></div>
  </div>`;
  $("semantic-list").innerHTML = semantic.length
    ? semantic.map(item => nodeHtml(item, false)).join("")
    : '<div class="empty">No semantic containers or landmarks found.</div>';
  document.querySelectorAll(".node").forEach(button => button.addEventListener("click", () => navigate(button.dataset.id)));
}
function nodeHtml(item, heading) {
  const level = heading ? `level-${item.level}` : "";
  const tag = item.role ? `${item.tag} · ${item.role}` : item.tag;
  return `<button class="node ${level} ${item.kind === "landmark" ? "landmark" : ""}" data-id="${escapeAttr(item.id)}" title="Scroll to ${escapeAttr(item.label)}">
    <span class="tag">${escapeHtml(tag)}</span><span class="label">${escapeHtml(item.label)}</span>
  </button>`;
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function escapeAttr(value) { return escapeHtml(value); }
async function navigate(id) {
  const tab = await activeTab();
  if (tab?.id) await chrome.tabs.sendMessage(tab.id, { type: "SN_NAVIGATE", id });
}
$("refresh").addEventListener("click", scan);
document.querySelectorAll(".tab").forEach(tab => tab.addEventListener("click", () => {
  currentTab = tab.dataset.tab;
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t === tab));
  $("outline-view").classList.toggle("hidden", currentTab !== "outline");
  $("semantics-view").classList.toggle("hidden", currentTab !== "semantics");
}));
chrome.tabs.onActivated.addListener(scan);
chrome.tabs.onUpdated.addListener((_id, info, tab) => {
  if (info.status === "complete" && tab.active) scan();
});
scan();