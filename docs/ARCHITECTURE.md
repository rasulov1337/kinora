# Kinora architecture

Kinora runs in the browser. Vite builds a static site with relative asset URLs, so the same build works at the domain root and under a GitHub Pages repository path.

## From records to the screen

1. [useTreeHistory](../src/features/tree/hooks/useTreeHistory.ts) loads the current tree from local storage. Only a missing tree selects the sample family. An intentionally empty tree stays empty.
2. [useTreeView](../src/features/tree/hooks/useTreeView.ts) resolves display names against all records before filtering relatives. It keeps original records for editing. Saving a derived surname into an empty last-name field would break inheritance.
3. [layout](../src/features/tree/layout/layout.mts) computes generations, positions and connector paths. React Flow renders the result. [useTreeViewport](../src/features/tree/hooks/useTreeViewport.ts) handles fitting and centering.
4. [App](../src/app/App.tsx) connects the view to the directory, editor, dialogs and controls. Styles live beside components. Shared tokens and base styles live in [src/styles](../src/styles).

## Saving and recovery

Edits, imports, clears, undo and redo pass through [treeHistory](../src/features/tree/treeHistory.mts). It clears invalid husband references and checks generation constraints before writes. The history hook saves the new tree before updating React state. A failed write keeps the draft open. A separate IndexedDB snapshot preserves the previous tree. A snapshot failure leaves the current save intact.

Undo retains 30 steps in memory. Reloading starts a fresh undo stack. IndexedDB retains up to 20 snapshots across reloads in the same browser profile and origin. Both stores are unencrypted. Encrypted backups are separate downloadable files.

## Sharing and privacy

[Transfer](../src/services/transfer.mts) embeds bundled portraits for version 1 JSON files and validates imported records. The header exports the current view. Backups use the full tree. [Structure-only export](../src/features/export/structure.mts) rebuilds records from an explicit allowlist and replaces original IDs with numbers. Keep new personal fields out of this path.

[PDF and PNG rendering](../src/features/export/printTree.js) uses the layout engine with print dimensions, independent of canvas zoom. Test both layout modes when changing card sizes or connector routing.

## Verification

Node 24 runs the colocated unit tests directly. Keep runtime imports in Node-tested modules relative and use erasable TypeScript syntax. The [Playwright suite](../e2e/tree.spec.mjs) runs against the production build with separate browser contexts and synthetic or sample records. It exercises a repository subpath and blocks requests outside that path.
