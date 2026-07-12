# Contributing to Driftline

Thanks for considering a contribution. Driftline is a small, dependency-free
project on purpose — the bar for adding anything is "does this make the
current clearer," not "is this technically possible."

## Ground rules

- **No build step.** Plain HTML, CSS, and ES6+ JavaScript only. If a change
  requires a bundler or framework, open an issue to discuss it first.
- **No external runtime dependencies.** Google Fonts is the one exception,
  loaded via `<link>` tags. Everything else — charts, particles, drag/drop —
  is hand-rolled so the project stays auditable in a single read-through.
- **Local-first stays local-first.** Nothing in this app should call a
  server. All persistence goes through `js/storage.js`.

## Getting set up

1. Clone the repo.
2. Open `index.html` directly in a browser, or serve the folder with any
   static server, e.g. `python3 -m http.server 8080`.
3. There's no install step and no `package.json` — that's intentional.

## Project structure

```
project/
├── index.html, about.html, dashboard.html, analytics.html, settings.html, 404.html
├── css/         variables.css (tokens), style.css (components), animations.css, responsive.css
├── js/          storage.js (data layer), app.js (shell), ui.js (page wiring),
│                animations.js (motion), charts.js (canvas charts)
├── assets/      icons/, images/, fonts/
├── manifest.json, sw.js   PWA manifest + service worker
```

## Making a change

1. Fork and branch from `main`: `git checkout -b fix/short-description`.
2. Keep CSS tokens in `variables.css` — don't hardcode new colors elsewhere.
3. Test in both themes (the sun/moon icon in the header) and at a mobile
   width (≤ 560px).
4. Check that `prefers-reduced-motion` is still respected — most animation
   timings read from CSS variables that collapse to `0ms` automatically.
5. Open a pull request describing what changed and why, with before/after
   screenshots for anything visual.

## Reporting bugs

Open an issue with your browser/OS, the page you were on, and steps to
reproduce. Since all data is local to the browser, screenshots of the
Console tab (DevTools) are more useful than exported JSON for debugging.

## Code style

- 2-space indentation, semicolons in JS, single responsibility per function.
- Prefer small, named functions in `ui.js`/`app.js` over inline anonymous
  logic in HTML.
- SVGs use `currentColor` or CSS variables for anything that should react to
  theme changes.

By contributing, you agree your changes are released under the project's
MIT License.
