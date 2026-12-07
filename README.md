# Unto the Depths

A dungeon editor for point crawl dungeons in the tabletop RPG _Trespasser: Dark Fantasy Tactics_. It runs entirely in the browser: dungeons are kept in IndexedDB and can be exported or backed up as files. There is no server.

Build a dungeon on a map, write rooms with lettered features, traps, encounters and signs, check your work in a reader view, then export it as a bundle (.zip), Markdown or a print view (save as PDF).

## Requirements

- Node 26 (see `.nvmrc`; 22.12+ and 24+ also work)
- pnpm (the exact version is pinned in `package.json`)

## Getting started

```
pnpm install --frozen-lockfile
pnpm --filter @utd/e2e exec playwright install chromium
pnpm --filter @utd/web dev
```

The second line downloads the browser used by the end-to-end tests. On Linux add `--with-deps`.

## Commands

Run from the repository root.

| Command                        | What it does                                                             |
| ------------------------------ | ------------------------------------------------------------------------ |
| `pnpm --filter @utd/web dev`   | Start the dev server                                                     |
| `pnpm --filter @utd/web build` | Production build into `apps/web/dist`                                    |
| `pnpm format` / `format:check` | Format with Prettier / check formatting                                  |
| `pnpm lint`                    | ESLint                                                                   |
| `pnpm typecheck`               | `tsc` for the packages, `svelte-check` for the app                       |
| `pnpm test`                    | Unit and property tests in every package (Vitest, fast-check)            |
| `pnpm test:browser`            | The IndexedDB tests in a real Chromium                                   |
| `pnpm e2e`                     | Build, then end-to-end, accessibility and size-budget tests (Playwright) |

Before every commit: `pnpm format`, `pnpm test`, `pnpm e2e`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check`. CI runs the same checks and deploys to GitHub Pages.

## Layout

| Path                 | What it holds                                                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `packages/core`      | `@utd/core`: framework-free domain code. Schemas (Zod), commands, rules, undo history, the library store, autosave, bundles. |
| `packages/store-idb` | `@utd/store-idb`: the IndexedDB storage backend, tested against the same contract as the in-memory one.                      |
| `apps/web`           | `@utd/web`: the Svelte 5 app (hash routing, client only). Themes, settings, the editor, library, export.                     |
| `e2e`                | `@utd/e2e`: Playwright tests, including axe accessibility scans and the first-load size budget.                              |

## How it works

- A dungeon is one immutable JSON document with stable IDs. Every edit is a pure command that returns a new document, and it returns the very same object when nothing changed.
- Zod schemas are the single source of truth for the document format. Documents carry a version and are migrated on load.
- Storage sits behind a `LibraryBackend` port. The library store adds validation, revisions and the trash on top of it.
- The editor session holds undo history, the selected room and autosave (800 ms debounce, 5 s maximum wait). Saves check the stored revision, so two tabs cannot silently overwrite each other.
- Rooms never overlap, passageways run in straight lines and cannot skip a room, and room 1 is always the entrance.

## Accessibility and performance

These are enforced by tests, so they cannot quietly regress.

- Two themes: gothic (default) and high contrast. Colour contrast is checked in unit tests.
- axe runs on every page, in both themes and in forced-colours mode. A keyboard test tabs through every page and back, checking for a visible focus ring and no keyboard trap.
- Every button's accessible name begins with the text it shows. Focus moves to the page heading on navigation, and changes are announced through a live region.
- The first page load has a size budget (gzip), set in `e2e/tests/budget.spec.ts`. Export and example code is loaded on demand. If the budget trips, find out why before raising it, and raise it in the same commit as the change that needs it, with the reason in the message.

## Conventions

- TypeScript is strict. Relative imports in files that `vite.config.ts` loads use `.ts` extensions.
- JSDoc on everything: multi-line `/** */` blocks, `@param` for each parameter and `@returns`, and `@argument` for the fields of an interface.
- Reuse before adding. Share generic structures instead of copying them.
- New UI needs a keyboard path, a name for screen readers and an e2e test. The accessibility scans run on it automatically.

## Content note

The Echoing Cistern example is a structural summary of a published Trespasser adventure, written in other words. Confirm the adventure's licence allows redistribution of a derivative like this before publishing the app publicly.

## Roadmap

Built: library, map editor, room panel (features, parts, checks, creatures, signs), dungeon overview, undo, autosave, examples, bundle/Markdown/print export, backup and restore.

Next: DOCX export, dungeon rounds and resource tracking, combat tracking and peril, and a server build with a GM view and player view.
