# AGENTS.md

Guidelines for AI agents working in this repository.

## Project Overview

**BMLT Print** is a client-side Svelte 5 + Vite single-page application that generates Narcotics Anonymous meeting list PDFs from any BMLT root server. All work happens in the browser — no backend. The user picks a root server from the BMLT aggregator list, drills into a region and one or more service bodies, applies filters, optionally adds rich-text custom content, and downloads a PDF.

## Tech Stack

- **Framework**: Svelte 5 (runes)
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS 4
- **Language**: TypeScript 5 (strict)
- **Testing**: Vitest + @testing-library/svelte (jsdom)
- **Linting**: ESLint 10 (flat config) + Prettier 3 + svelte-check
- **BMLT**: [`bmlt-query-client`](https://www.npmjs.com/package/bmlt-query-client)
- **QR codes**: [`@bmlt-enabled/qrcode-svg`](https://www.npmjs.com/package/@bmlt-enabled/qrcode-svg)
- **PDF**: [`pdfmake`](https://pdfmake.github.io) + [`html-to-pdfmake`](https://www.npmjs.com/package/html-to-pdfmake)
- **Rich text**: [`@tiptap/core`](https://tiptap.dev) + `@tiptap/starter-kit` (StarterKit 3.x already includes Link — do not add `@tiptap/extension-link` separately, it will duplicate)

## Commands

```bash
npm install        # Install dependencies
npm run dev        # Start dev server with HMR
npm run build      # Production build (outputs to dist/)
npm run preview    # Preview production build
npm run lint       # prettier + eslint + svelte-check
npm run format     # Auto-format with Prettier
npm run test       # Run tests once
npm run test:watch # Tests in watch mode
npm run coverage   # Coverage report
```

Always run `npm run lint` before finishing a task. Fix all lint errors and warnings before considering work complete.

## Project Structure

```
src/
  assets/                   # Static assets
  components/
    ServerSelector.svelte   # Aggregator root server → region → multi-select service bodies
    MeetingFilters.svelte   # Venue type, format codes, recursive toggle
    RichTextEditor.svelte   # Tiptap-based custom content editor (uncontrolled)
    SettingsBar.svelte      # Export / Import / Reset settings
  utils/
    aggregator.ts           # Fetches aggregator rootServerList.json
    pdfGenerator.ts         # pdfmake doc definition, QR SVG embedding, html→pdfmake
    settings.ts             # localStorage + JSON import/export helpers
  types/
    index.ts                # AppSettings, MeetingFilterState, WEEKDAY_NAMES
    html-to-pdfmake.d.ts    # Local type declarations
  tests/                    # Vitest setup + tests
  App.svelte                # Wires the five-step flow
  main.ts                   # Vite entry
  app.css                   # Tailwind imports + global styles
```

## Path Aliases

Use these aliases — do not use relative `../../` paths when an alias applies:

| Alias          | Resolves to       |
|----------------|-------------------|
| `@/`           | `src/`            |
| `@components/` | `src/components/` |
| `@utils/`      | `src/utils/`      |
| `@tests/`      | `src/tests/`      |
| `@types/`      | `src/types/`      |
| `@assets/`     | `src/assets/`     |

**Important:** `svelte-check` rejects imports using the `@types/*` alias because TypeScript treats `@types/*` as the DefinitelyTyped namespace. Always use `@/types/index` (or another path) instead of `@types/index`.

## Code Conventions

- **Svelte 5 runes**: Use `$state`, `$derived`, `$effect`, `$props`, `$bindable`. Never legacy stores or reactive `$:`.
- **Parent → child state mutation**: Prefer direct field mutation (`settings.customContentHtml = html`) over whole-object spreads (`settings = {...settings, ...}`). Whole-object reassignment on every keystroke breaks identity for rapid callbacks.
- **Uncontrolled editor pattern**: `RichTextEditor` snapshots its initial `value` via `untrack(() => value)` and emits changes via `onChange`. App re-mounts it with `{#key selectorKey}` when settings are imported/reset, rather than reactively syncing content.
- **Effect re-entry guard**: When a `$effect` both reads and writes a piece of `$state` (e.g., creating then assigning an editor instance), the effect will loop. Depend only on the minimal signal (e.g., `element`) and treat the written state as a side-effect target.
- **Styling**: Tailwind utility classes. Component-scoped styles use `<style>` blocks with `:global(...)` for third-party DOM (e.g., tiptap's `.ProseMirror`).
- **TypeScript**: Strict mode. Avoid `any` unless necessary.
- **Formatting**: Prettier is the source of truth. Line width 200, single quotes, no trailing commas.
- **Component files**: `.svelte` only.

## Svelte 5 gotchas that have bitten us

- `state_referenced_locally` warnings fire when you read a prop into a `const` at script top. Use `untrack(() => propName)` to explicitly snapshot a one-time initial value.
- `effect_update_depth_exceeded` means an effect reads and writes the same reactive state. Scope effect dependencies to only what should trigger re-runs.
- BMLT API returns `weekday_tinyint` (and other `number` fields) as **strings**. Coerce with `Number()` before using as a Map key or comparison.

## Testing

- Tests live in `src/tests/` with a `setup.ts` that imports jest-dom and stubs `window.matchMedia`.
- Use `@testing-library/svelte` for component tests.
- Stub `fetch` when a component mounts and fetches (e.g., the aggregator server list) to keep tests hermetic.
- Run `npm run test` to verify changes don't break existing tests.

## CI/CD

Three GitHub Actions workflows run automatically:

- **`test.yml`**: Runs lint + tests on all pushes except to `main`.
- **`static.yml`**: Builds and deploys to GitHub Pages on push to `main`.
- **`release.yml`**: Creates a GitHub release with build artifacts when a tag is pushed; uses `CHANGELOG.md` for release notes.

Do not modify workflow files unless the task explicitly requires it.

## Dependency Updates

Renovate is configured for automated dependency updates (see `renovate.json`):
- **Major** updates: Mondays after 9am
- **Minor/patch** updates: Mondays after 8am (grouped)

Do not manually bump dependencies unless the task requires it.

## Reference Documentation

- **Svelte 5**: https://svelte.dev/llms.txt
- **Tiptap**: https://tiptap.dev/docs
- **pdfmake**: https://pdfmake.github.io/docs/
- **BMLT query client**: https://github.com/bmlt-enabled/bmlt-query-client
- **Aggregator root server list**: see `src/utils/aggregator.ts` for the upstream URL
