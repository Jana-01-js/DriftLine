# Driftline

**Track the current of your attention — flow, drift, or snag.**

Driftline is a local-first, installable web app for logging where your
attention actually goes during the day. Instead of streaks and guilt, it
uses three honest states — **flow** (deep, absorbed work), **drift**
(neutral wandering), and **snag** (forced interruption) — and turns them
into a river-like timeline, a set of live analytics, and a handful of
achievements that reward noticing, not perfection.

No account. No backend. No tracking. Everything lives in your browser's
`localStorage`, and you can export or wipe it at any time.

![Driftline dashboard preview](assets/images/dashboard-preview.svg)

---

## Features

- 🌊 **Three-state logging** — flow, drift, snag, each with its own color and meaning
- 📊 **Live analytics** — stacked daily bars, a flow-ratio trend line, and a distribution donut, all rendered with dependency-free `<canvas>` code
- 🏆 **Achievements** — earned from real usage patterns (streaks, totals, time of day), never from paid unlocks
- ⌘ **Command palette** — `⌘K` / `Ctrl+K` to jump pages, toggle theme, or export instantly
- ⌨️ **Keyboard shortcuts** — `G` then `O/A/S/H` to navigate, `T` to toggle theme
- 🖱️ **Drag-to-reorder** timeline entries, bookmarking, and a custom ambient cursor
- 🌗 **Dark ("Night tide") and light ("Shoreline") themes**, saved per browser
- 📴 **Offline-ready PWA** — installable, with a service worker caching the app shell
- 📤 **Export / import** — JSON (full fidelity) or CSV (spreadsheet-friendly)
- ♿ **Accessible by default** — visible focus states, `prefers-reduced-motion` support, semantic HTML

## Tech stack

Plain **HTML5, CSS3, and vanilla ES6+ JavaScript.** No frameworks, no
bundler, no `npm install`. The only external resource is the Google Fonts
CDN for typography.

- `Intersection Observer` for scroll reveals
- `Canvas` for charts and the ambient particle background
- `localStorage` as the entire data layer
- A hand-written `Service Worker` for offline support

## Getting started

Clone the repo and open it — that's the whole setup.

```bash
git clone https://github.com/your-username/driftline.git
cd driftline
# Open index.html directly, or serve it locally:
python3 -m http.server 8080
```

Then visit `http://localhost:8080` (or just double-click `index.html`).

## Project structure

```
driftline/
├── index.html            Landing page
├── about.html             Product philosophy / manifesto
├── dashboard.html          Main app: quick entry, river timeline, achievements
├── analytics.html          Charts, filters, entry history
├── settings.html            Theme, goals, export/import, data reset
├── 404.html                  Custom not-found page
│
├── css/
│   ├── variables.css          Design tokens (color, type, spacing, motion)
│   ├── style.css                Base styles + all components
│   ├── animations.css           Keyframes, scroll-reveal, page transitions
│   └── responsive.css           Breakpoints
│
├── js/
│   ├── storage.js               localStorage data layer (CRUD, stats, export/import)
│   ├── app.js                    Shell: theme, toasts, command palette, shortcuts, SW registration
│   ├── ui.js                     Page-specific wiring: forms, timeline, drag/drop, modals
│   ├── animations.js             Particle background, custom cursor, reveals, counters
│   └── charts.js                  Dependency-free canvas chart renderers
│
├── assets/
│   ├── icons/                    Favicon + PWA icons (SVG)
│   └── images/                   OG cover + dashboard preview illustrations
│
├── manifest.json                PWA manifest
├── sw.js                          Service worker (offline app shell caching)
├── robots.txt / sitemap.xml       SEO
├── LICENSE                        MIT
└── CONTRIBUTING.md                Contribution guide
```

## Data & privacy

Driftline has no server component. All entries, settings, and bookmarks are
stored in `localStorage` under keys prefixed `driftline.*`. Exporting your
data produces a plain JSON or CSV file you control entirely; importing reads
a JSON file back in. Clearing your browser's site data will erase everything
that hasn't been exported — this is a deliberate trade-off for a project
with zero backend.

## Browser support

Modern evergreen browsers (Chrome, Firefox, Safari, Edge). Offline support
and installability depend on Service Worker support, which is universal in
current versions of all four.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, code style, and how to
open a pull request.

## License

Released under the [MIT License](LICENSE).
