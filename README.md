# OpenDesk

A free, local-first workspace for files in your browser. Phase 1 is complete. The first PDF Studio slice is available. OCR, Writer, Sheets, Slides and converters remain planned.

![Desktop workspace](docs/screenshots/1440.png)

## What works today

- Import files from your device, drag files into the workspace, search, star, download and delete them.
- Create, edit, rename, autosave, recover interrupted edits, download and reopen plain-text documents (including `.md` and `.csv` files as text).
- Keep recent files and preferences in IndexedDB on this device. The editor flushes pending changes on navigation and keeps a recovery draft until the save completes. No accounts, uploads, analytics or paid services.
- Install the PWA, launch it offline after its first visit, and use light, dark, AMOLED or high-contrast themes with six accent colors.
- Use responsive desktop and mobile navigation and keyboard access. Ctrl/Cmd+K focuses file search on the home page.

The app requests persistent browser storage after the first save and shows the estimated quota in Settings. Browser storage can still be cleared by the user or the operating system. Download backups of important files. Browser storage limits vary by device. Other imported formats are retained and downloadable; their editors are planned in later phases.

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

Open local PDFs with pdf.js in a Web Worker. Visible pages and thumbnails render on demand; search PDF text with progress and cancel, zoom, and select pages. Move, rotate, delete, merge, split, download, or save a new PDF copy. Page changes are processed by pdf-lib in a dedicated worker, keeping the interface responsive. Changes remain in memory until you save the original or save a separate copy.

Changes show an unsaved indicator. Leaving the editor offers Save, Discard, and Cancel. Save overwrites the local original with one undo version; Save copy creates a separate file. Select thumbnails with checkboxes or a long press, then extract selected pages. Split after a page, every N pages, or by custom ranges such as `1-3,5,8-10`. Merge several PDFs and arrange them before combining them.

Password-protected PDFs can be viewed after a local password prompt. The current page editor cannot decrypt them, so page operations are unavailable and show a clear explanation. **Merging or rearranging pages currently drops bookmarks and interactive form fields** from the output. Download a backup before editing a PDF that depends on those features.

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

## Current validation

The Phase 2 fixes pass local build, lint and seven unit tests. Browser checks pass on Chromium desktop/mobile (33), Firefox (16), and WebKit mobile (16): 65 passing tests, with three duplicate screenshot runs intentionally skipped. The screenshot sweep covers 360, 390, 768, 1024, 1440 and 1920 pixels. The E2E suite tests a production build through Vite preview, preventing development dependency optimization from reloading a page during an edit. Save-copy coverage reloads the stored copy and verifies its exported page count and rotation. GitHub CI run #4 passed all 65 E2E checks (Chromium 33, Firefox 16, WebKit 16), plus build, lint and seven unit tests. GitHub Pages is enabled; main run #5 successfully deployed commit `4e151ed`. Static entry pages now support HTTP 200 responses for Settings and Starred; document URLs use static entry pages with an ID query parameter.

File storage uses binary buffers for WebKit compatibility and reads older Blob records. Persistent-storage permission requests run after saving without blocking navigation or import while a browser prompt is pending.

## Test fixtures

Run `python3 fixtures/generate.py` to regenerate the original PDF fixtures. The script uses `pypdf` (BSD-3-Clause) and `reportlab` (BSD-style) locally; generated PDF content is original OpenDesk test material under MIT. The included PDFs cover password protection (test password `opendesk-test`), rotated pages, form fields, bookmarks, 300 pages, an image-only scan, and a truncated file.

## Deployment

CI runs build, lint, unit and desktop/mobile browser checks. Pushes to `main` deploy to GitHub Pages after checks pass. Enable Pages with **GitHub Actions** as the source. Deployment builds use `/opendesk/`. A main-only build job validates asset paths and the SPA fallback, then uploads `dist` with `actions/upload-pages-artifact`; deployment depends on successful verification and upload. Pull requests do not build or deploy Pages. The build creates static entry pages for `/settings/` and `/starred/`, so direct loads and refreshes return HTTP 200 on GitHub Pages. Document URLs use static `/file/?id=<existing-id>` and `/pdf/?id=<existing-id>` entry pages, so direct requests and refreshes return HTTP 200. No IndexedDB keys or stored IDs change. Old `/file/<id>` and `/pdf/<id>` bookmarks make a full redirect to the canonical URL; GitHub necessarily returns 404 for the initial legacy path, then the canonical document response is 200. Unknown IDs show a document-not-found state. E2E checks use a production preview to avoid development-server reloads during editing.

## License

MIT. See [LICENSE](LICENSE), [LICENSES.md](LICENSES.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

Browser compatibility fixes: file bytes are stored as buffers, and storage persistence requests no longer block completed saves. Deployment builds use the requested lowercase `/opendesk/` base path.

CI pins Ubuntu 24.04 and runs each browser engine in a separate job. This avoids the changing `ubuntu-latest` image and lets browser dependency installations run independently.

After Pages deployment succeeds, CI tests the public site on desktop and mobile with service workers disabled. It checks assets, immediate-save navigation, and HTTP 200 responses for Settings and Starred, including refresh. Live screenshots and failure traces are uploaded as `live-site-results`.

Document routing regression checks run against production builds in all browser engines and against GitHub Pages after deployment, with service workers disabled and real HTTP status assertions. They cover direct loads, refresh, file-manager reopening, browser back/forward, unknown IDs and legacy bookmark migration. PDF history tests also protect unsaved changes when only the ID query changes.
