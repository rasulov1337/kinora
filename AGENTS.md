# Working on Kinora

## Development

- Use Node.js 24 and `npm ci` with the committed lockfile. Run `npm run dev` for local development.
- Run `npm test` and `npm run build` after application changes. Tests use the built-in Node test runner. For a focused check, run a file such as `node --test layout.test.mjs`.
- For UI changes, check desktop and phone widths using the sample family or synthetic records in an isolated browser profile. Keep personal data out of fixtures, screenshots and commits.

## Where to make changes

- `src.jsx` owns the tree, editor, view state and persistence. `style.css` contains the layout, themes and breakpoints. Consult `PRODUCT.md` and `DESIGN.md` for design decisions.
- `layout.mjs` computes positions and connectors for React Flow and `printTree.js`. Test screen and export geometry together. Check sibling alignment, chronological order, multiple partners and branches of unequal depth.
- `heritage.mjs` handles profile validation, relationship labels, focused views, history and encrypted backups. `dates.mjs` and `parents.mjs` contain shared date and parent-selection rules.
- `transfer.mjs` handles JSON and bundled portraits. `structure.mjs` builds numbered, privacy-safe exports. Keep its explicit field allowlist when adding profile fields.

## Data and deployment

- Preserve existing local trees and version 1 JSON imports. For new profile fields, check validation, editing, export, restore and privacy mode. Keep full records available for edits when a view filters out relatives.
- Keep family data and photo processing local. Use bundled assets for the map, fonts and demo portraits.
- GitHub Pages publishes only `dist/` through `.github/workflows/pages.yml`. Keep runtime URLs relative to the app so project sites work under a repository subpath. Use `photoUrl` for stored demo portrait paths.
- Edit source files and rebuild generated output. Regenerate the bundled city index with `node cities.cjs` when its source changes.
