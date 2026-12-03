# Semantic Navigator

A Chrome extension (Manifest V3) that shows a page's HTML semantics in the side panel and lets you jump to any part of the page.

## Screenshots

The side panel showing the heading outline of a portfolio site:

![Semantic Navigator outlining a portfolio page](docs/screenshots/portfolio-outline.png)

The side panel on a GitHub repository page, with headings, landmarks, ARIA, and microdata counts:

![Semantic Navigator outlining a GitHub repository page](docs/screenshots/github-outline.png)

## Features

- **Outline**: a table of contents built from the page's headings (`h1`–`h6` and `role="heading"` with `aria-level`).
- **Semantics**: the page's landmarks (`header`, `nav`, `main`, `aside`, `footer`, `form`, and ARIA landmark roles) and named semantic containers (`section`, `article`, `figure`, `details`, and others).
- **Counts**: how many headings, landmarks, semantic elements, ARIA-labelled elements, and microdata attributes the page has.
- **Click to navigate**: selecting an entry scrolls the page to that element and briefly outlines it.

## Install (unpacked)

1. Clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the repository folder.
5. Click the extension's toolbar icon to open the side panel.

## How it works

| File | Role |
| --- | --- |
| `manifest.json` | Extension manifest: side panel, content script, and permissions. |
| `service-worker.js` | Opens the side panel when the toolbar icon is clicked. |
| `content.js` | Runs on every page. Collects headings and landmarks, and scrolls to an element on request. |
| `sidepanel.html` / `sidepanel.js` / `sidepanel.css` | The side panel UI. |

The side panel talks to the content script with two messages:

- `SN_GET_OUTLINE`: returns page metadata and the list of entries.
- `SN_NAVIGATE`: scrolls to and highlights the element with the given `id`.

Elements without an `id` get a generated one (`sn-heading-*` or `sn-region-*`) so they can be targeted.

## Permissions

- `sidePanel`: show the navigator in Chrome's side panel.
- `activeTab`, `scripting`, and `<all_urls>` host access: read the structure of the page you are viewing.

The extension makes no network requests and stores no data.

## Limitations

- Chrome pages such as `chrome://` and the Chrome Web Store do not allow content scripts, so they cannot be scanned.
- Tabs that were open before the extension was installed need a reload before they can be scanned.
