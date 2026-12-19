# Working on Kinora

## Development

- Use Node.js 24 and `npm ci` with the committed lockfile. Run `npm run dev` for local development.
- Run `npm run check` after application changes. It includes lint, formatting checks, `npm test` and `npm run build`. Tests use the built-in Node test runner. For a focused check, run a file such as `node --test src/features/tree/layout/layout.test.mjs`.
- For UI changes, install Chromium with `npx playwright install chromium` and run `npm run test:e2e` after building. Check desktop and phone widths using the sample family or synthetic records in an isolated browser profile. Keep personal data out of fixtures, screenshots and commits.

## Where to make changes

- The build runs strict TypeScript checks before Vite. Use `npm run typecheck` for a standalone check. Use `.mts` for modules imported directly by Node 24 and `.tsx` for typed React components. Existing JavaScript can migrate incrementally.
- `src/main.tsx` mounts the app. Use `@/` for imports from `src/` in Vite modules and relative paths in modules used directly by Node, including tests.
- `src/app/App.tsx` coordinates panels and editing. In `src/features/tree/hooks/`, `useTreeHistory.ts` handles mutations and persistence, `useTreeView.ts` derives focused and private views, and `useTreeViewport.ts` controls pan and zoom. Keep undo and redo transitions in `src/features/tree/treeHistory.mts`. The profile form lives in `src/features/people/components/PersonEditor.jsx`. Tree rendering and viewport controls live in `src/features/tree/`.
- Keep component styles and responsive rules in adjacent `*.module.css` files. Shared theme and layout variables live in `src/styles/tokens.css`. Base styles and shared controls live in `src/styles/global.css`. See `docs/PRODUCT.md` and `docs/DESIGN.md` for design decisions.
- `src/features/tree/layout/layout.mts` computes positions and connectors for React Flow and `src/features/export/printTree.js`. Test screen and export geometry together. Check sibling alignment, chronological order, multiple partners and branches of unequal depth.
- `src/domain/people/` contains dates, surnames and profile validation. `src/domain/family/` handles parent suggestions, tree validation, relationship labels and focused views. Keep domain modules independent of React and browser APIs.
- `src/services/storage.mts` stores the tree and theme, `history.mts` manages IndexedDB snapshots and `encryption.mts` handles encrypted backup files.
- `src/services/transfer.mts` handles JSON and bundled portraits. `src/features/export/structure.mts` builds numbered, privacy-safe exports. Keep its explicit field allowlist when adding profile fields.

## Data and deployment

- Preserve existing local trees and version 1 JSON imports. For new profile fields, check validation, editing, export, restore and privacy mode. Keep full records available for edits when a view filters out relatives.
- Keep family data and photo processing local. Use bundled assets for the map, fonts and demo portraits.
- GitHub Pages publishes only `dist/` through `.github/workflows/pages.yml`. Keep runtime URLs relative to the app so project sites work under a repository subpath. Use `photoUrl` for stored demo portrait paths.
- Edit source files and rebuild generated output. Regenerate the bundled city index with `node scripts/generate-cities.cjs` when its source changes.
