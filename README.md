# BMLT Print

A headless, client-side PDF generator for Narcotics Anonymous meeting lists pulled from any [BMLT](https://bmlt.app) root server. Everything runs in the browser — pick a root server from the [Tomato list](https://github.com/bmlt-enabled/tomato), choose one or more service bodies, apply filters, and download a formatted PDF with QR codes for virtual meetings.

## Features

- Root server picker sourced from the Tomato server list
- Region + multi-select service body selection
- Filter meetings by venue type (in-person / virtual / hybrid), format codes, and recursive child-body inclusion
- Optional rich-text custom content section (tiptap) that renders inline in the PDF
- QR codes generated for every meeting with a `virtual_meeting_link`
- PDF grouped by day of week, sorted by start time; meeting blocks stay unbroken across pages
- Settings auto-save to `localStorage`; export/import as a JSON file for sharing or backup

## Quick start

```bash
npm install
npm run dev
```

Open the printed URL and follow the five numbered steps in the UI.

## Scripts

- `npm run dev` — start the Vite dev server with HMR
- `npm run build` — production build (outputs to `dist/`)
- `npm run preview` — preview the production build
- `npm run lint` — Prettier + ESLint + `svelte-check`
- `npm run format` — auto-format with Prettier
- `npm run test` / `test:watch` / `test:ui` — Vitest
- `npm run coverage` — test coverage report

## Tech stack

- Svelte 5 (runes) + Vite + TypeScript (strict)
- Tailwind CSS 4
- [`bmlt-query-client`](https://www.npmjs.com/package/bmlt-query-client) for BMLT API queries
- [`@bmlt-enabled/qrcode-svg`](https://www.npmjs.com/package/@bmlt-enabled/qrcode-svg) for inline SVG QR codes
- [`pdfmake`](https://pdfmake.github.io) for PDF generation
- [`html-to-pdfmake`](https://www.npmjs.com/package/html-to-pdfmake) to convert editor HTML into pdfmake content
- [`@tiptap/starter-kit`](https://tiptap.dev) for the custom-content rich-text editor
- Vitest + `@testing-library/svelte`

## Project layout

```
src/
  components/
    ServerSelector.svelte   # Root server → region → multi-select service bodies
    MeetingFilters.svelte   # Venue type, format codes, recursive toggle
    RichTextEditor.svelte   # Tiptap-based custom content editor
    SettingsBar.svelte      # Export / Import / Reset settings
  utils/
    tomato.ts               # Fetches Tomato rootServerList.json
    pdfGenerator.ts         # pdfmake doc definition + QR embedding + HTML conversion
    settings.ts             # localStorage + JSON import/export
  types/
    index.ts                # Shared AppSettings, MeetingFilterState, Weekday names
    html-to-pdfmake.d.ts    # Local type declarations for html-to-pdfmake
  App.svelte                # Wires the five-step flow
  main.ts                   # Vite entry
  app.css                   # Tailwind + global styles
```

Path aliases: `@/`, `@components/`, `@utils/`, `@types/`, `@tests/`, `@assets/` (see `tsconfig.json`).

## Settings persistence

Settings auto-save to `localStorage` under `bmlt-print:settings:v1` on every change. Use the Settings bar at the top of the app to export the current configuration as JSON, import a saved configuration, or reset to defaults.

The exported JSON captures: root server URL, region ID, selected service body IDs, filter state, custom HTML content, and PDF title/subtitle.

## CI / CD

Three GitHub Actions workflows are configured:

- **`test.yml`** — lint + tests on every non-main push
- **`static.yml`** — builds and deploys to GitHub Pages on push to `main`
- **`release.yml`** — on tag push, builds the project and attaches `.zip`/`.tar.gz` artifacts to a GitHub release (uses `CHANGELOG.md` for release notes)

## License

MIT — see [LICENSE](./LICENSE).
