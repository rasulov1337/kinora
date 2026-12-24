# Kinora

**English** · [Русский](README.ru.md) · [Türkçe](README.tr.md)

Kinora is a local-first family tree app. Start with a name, connect relatives across generations, and add portraits, places and family stories as you discover them. Your tree stays in your browser.

Choose **Tree options → Language** to switch between English, Русский and Türkçe. Kinora remembers your choice in this browser.

[Quick start](#quick-start) · [Explore the sample family](#explore-the-sample-family) · [Backups and sharing](#backups-and-sharing) · [GitHub Pages](#publish-to-github-pages)

![Kinora showing nine members of the Bennett family across three generations, with a searchable directory beside the tree](.github/assets/kinora.png)

## Quick start

With [Node.js 24](https://nodejs.org/) and npm installed, run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The first visit loads a sample family. Kinora needs no account or database server. After installing dependencies, you can run the local server offline.

## Install and use offline

Open Kinora over HTTPS and stay online while it downloads the app files on your first visit. In Chrome or Edge, choose **Install Kinora** from the browser menu. On iPhone or iPad, use Safari’s **Share → Add to Home Screen**.

Once the files are cached, you can reopen Kinora offline, edit profiles, explore the map and export your tree. Export a backup before clearing site data or switching devices. To try this locally, run `npm run build` followed by `npx vite preview` and open the localhost URL.

## Explore the sample family

How are Emma Bennett and Ava Carter related? Open **Emma Bennett** and choose **Show bloodline**. The tree labels Ava as Emma’s first cousin. Follow their branches up to Arthur and Eleanor, the grandparents they share.

- Switch to **Ancestors** to trace Emma’s parents and grandparents, or **Descendants** to follow a family line forward.
- Choose another relative in the directory to change focus. **Exit view** brings back the whole tree.
- Open **Relationships** to trace the path between any two people. Kinora infers relationships from the parent links you record.

## Build your own tree

Choose **Tree options → Clear tree** to remove the sample family, or **Tree options → Import tree** (`.json`, `.kinora`, `.bloodline`) to load an existing Kinora export.

1. **Add a person.** A first name, surname or nickname is enough. If a birth date is uncertain, record a year, an estimate or a range. You can crop a portrait from a group photo, including HEIC and HEIF images.
2. **Connect parents.** Search existing profiles or choose a surname suggestion. Kinora aligns generations and orders siblings by birth date. Click any card to edit it.
3. **Preserve family history.** Open **Life and heritage** to record a tukhum (clan), places lived, memories and sources. Search the directory by name, maiden name or tukhum.
4. **Explore dates and places.** The **Calendar** shows birthdays and memorials. The **Map** shows birthplaces, residences and places of death.

## Backups and sharing

**Save an encrypted backup before clearing browser data or moving devices.** Kinora stores the current tree in local storage and up to 20 previous versions in IndexedDB. Both belong to the current browser profile and site origin. Local history is unencrypted and can be lost with the current tree.

| Goal | Choose under **Tree options** | What you get |
| --- | --- | --- |
| Keep a recoverable copy | **Backups → Download encrypted backup** | The full tree in a password-protected `.kinora` file |
| Move editable records | **Export tree → JSON** | Unencrypted profiles, photos and links from the current view |
| Print a tree | **Export tree → PDF** | A single-page diagram of the current view |
| Share an image | **Export tree → PNG** | A high-resolution diagram of the current view |
| Share only the structure | **Privacy mode**, then **Export tree** | Numbered people and their connections, with personal details removed |

For a complete JSON export, exit any focused view and show personal details first. To restore an encrypted file, open **Backups → Restore an encrypted file** and enter its password. Older `.bloodline` backups are also supported.

## Development

Kinora uses TypeScript, React, [React Flow](https://reactflow.dev/) and Vite. The tree and its visual exports share the [layout engine](src/features/tree/layout/layout.mts).

```sh
npm run check
npx playwright install chromium
npm run test:e2e
```

`npm run check` runs ESLint, Prettier, unit tests, strict TypeScript checks and the production build. Use `npm run format` to apply formatting. Install Chromium once per Playwright version. The browser suite starts its own preview of the latest build under `/kinora/` and checks desktop and phone layouts using isolated sample data. To use an existing Chrome installation on macOS or Linux, run `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`.

See [Architecture](docs/ARCHITECTURE.md) for data flow and project structure. To preview the build manually, run `npm exec -- vite preview`.

Vite writes the production site to `dist/`. Serve it over HTTP at a domain root or repository subpath.

### Publish to GitHub Pages

1. In the GitHub repository, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**.
2. Push the project to `main`, including the [Pages workflow](.github/workflows/pages.yml), `package-lock.json` and `public/`. To deploy manually, choose **Actions → Publish Kinora to GitHub Pages → Run workflow**.
3. Open the site URL shown in the deployment job.

Pull requests and pushes to `main` run the same checks, including browser tests. Only successful runs on `main` can publish `dist/`. Visitors start with the sample family. Keep personal photos and exports out of the repository and `public/`.

### Map data

Map boundaries come from [World Atlas](https://github.com/topojson/world-atlas). City search uses [GeoNames](https://www.geonames.org/) data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) via `all-the-cities`. Run `node scripts/generate-cities.cjs` to regenerate `public/data/cities.json` with filtered cities and rounded coordinates.

## License

Kinora’s source code is available under the [MIT License](LICENSE). Third-party dependencies and assets retain their own licenses.
