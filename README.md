# OpenDesk

A free, local-first workspace for files in your browser. Phase 1 is complete. The first PDF Studio slice is available. OCR, Writer, Sheets, Slides and converters remain planned.

![Desktop workspace](docs/screenshots/1440.png)

## What works today

- Import files from your device, drag files into the workspace, search, star, download and delete them.
- Create, edit, rename, autosave, recover interrupted edits, download and reopen plain-text documents (including `.md` and `.csv` files as text).
- Keep recent files and preferences in IndexedDB on this device. The editor flushes pending changes on navigation and keeps a recovery draft until the save completes. No accounts, uploads, analytics or paid services.
- Install the PWA, launch it offline after its first visit, and use light, dark, AMOLED or high-contrast themes with six accent colors.
- Use responsive desktop and mobile navigation and keyboard access. Ctrl/Cmd+K focuses file search on the home page.

The app requests persistent browser storage after the first save and shows the estimated quota in Settings. Browser storage can still be cleared by the user or the operating system. Download backups of important files. Browser storage limits vary by device. Imported non-text files are retained and downloadable; editing and preview for them are planned in later phases.

## Get started

Requires Node.js 22+.

```bash
npm ci
npm run dev
```

Run checks:

```bash
npm run build
npm run lint
npm test
npx playwright install chromium firefox webkit
npx playwright test
```

## PDF Studio foundation

![PDF Studio on desktop](docs/screenshots/pdf-chromium.png)

Open local PDFs with pdf.js in a Web Worker. Visible pages and thumbnails render on demand; search PDF text with progress and cancel, zoom, and select pages. Move, rotate, delete, merge, split, download, or save a new PDF copy. Page changes are processed by pdf-lib in a dedicated worker, keeping the interface responsive. Source PDFs remain intact until a new copy is saved.

Annotations, signatures, forms, security, compression, outline navigation and direct text/image edits are still on the Phase 2 roadmap. Search works on PDFs with a text layer; OCR for scans is Phase 3.

## Supported formats now

| Format         | Import and retain | Edit        | Download      |
| -------------- | ----------------- | ----------- | ------------- |
| TXT / MD / CSV | Yes               | Plain text  | Yes           |
| PDF            | Yes               | Page tools  | Yes           |
| Other files    | Yes               | Later phase | Original file |

No conversion is offered in Phase 1. A conversion matrix will be added when converters have verified outputs.

## Architecture

```mermaid
flowchart TD
  UI[React routes and responsive UI] --> State[Zustand preferences]
  UI --> Files[File manager and text editor]
  UI --> PDF[PDF Studio]
  PDF --> Render[pdf.js worker]
  PDF --> Edit[pdf-lib worker]
  State --> DB[(IndexedDB)]
  Files --> DB
  PWA[Service worker] --> UI
```

All file content stays in IndexedDB. The service worker caches app assets, including the PDF worker, for offline use. `src/lib/storage.ts` owns local file operations; `src/lib/store.ts` owns theme preferences. Routes live in `src/app`, the shell in `src/components`, and editors in `src/features`. Browser and unit checks live in `tests`.

## Roadmap

1. **Phase 1 — complete:** project foundation, themes, responsive shell, local file manager, installable PWA, CI.
2. **Phase 2 — in progress:** viewer and page operations are built; annotations, signatures, forms, security, compression and advanced editing remain. Direct content edits and true redaction require careful feasibility and security validation.
3. OCR and camera scanning, searchable exports.
4. Writer, DOCX import and export, original templates.
5. Verified universal conversions with explicit supported-format matrix.
6. Sheets.
7. Slides.
8. Performance, accessibility, full browser audit and docs.

The roadmap distinguishes delivered work from intended features. Opening a 100-page PDF in under three seconds is a future PDF-phase performance target, not a Phase 1 result.

## Deployment

CI runs build, lint, unit and desktop/mobile browser checks. Pushes to `main` deploy to GitHub Pages after checks pass. Enable Pages with **GitHub Actions** as the source. The default Pages base path is `/opendesk/`; change `base` in `vite.config.ts` if the repository has another name. The build copies index.html to 404.html for GitHub Pages deep links.

## License

MIT. See [LICENSE](LICENSE), [LICENSES.md](LICENSES.md) and [CONTRIBUTING.md](CONTRIBUTING.md).
