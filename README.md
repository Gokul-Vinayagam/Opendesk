# OpenDesk

A free, local-first workspace for files in your browser. Phase 1 is implemented. The future PDF, OCR, Writer, Sheets, Slides and converter features are not shown as active tools until they work.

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

## Supported formats now

| Format         | Import and retain | Edit        | Download      |
| -------------- | ----------------- | ----------- | ------------- |
| TXT / MD / CSV | Yes               | Plain text  | Yes           |
| Other files    | Yes               | Later phase | Original file |

No conversion is offered in Phase 1. A conversion matrix will be added when converters have verified outputs.

## Architecture

```mermaid
flowchart TD
  UI[React routes and responsive UI] --> State[Zustand preferences]
  UI --> Files[File manager and text editor]
  State --> DB[(IndexedDB)]
  Files --> DB
  PWA[Service worker] --> UI
```

All file content stays in IndexedDB. The service worker caches app assets for offline use. `src/lib/storage.ts` owns local file operations; `src/lib/store.ts` owns theme preferences. The React shell lives in `src/app`, and browser and unit checks live in `tests`.

## Roadmap

1. **Phase 1 — complete:** project foundation, themes, responsive shell, local file manager, installable PWA, CI.
2. PDF Studio: rendering, annotation, page operations, signatures, forms, security and compression. Direct content edits and true redaction require careful feasibility and security validation.
3. OCR and camera scanning, searchable exports.
4. Writer, DOCX import and export, original templates.
5. Verified universal conversions with explicit supported-format matrix.
6. Sheets.
7. Slides.
8. Performance, accessibility, full browser audit and docs.

The roadmap lists intended work, not currently available features. Opening a 100-page PDF in under three seconds is a future PDF-phase performance target, not a Phase 1 result.

## Deployment

CI runs build, lint, unit and desktop/mobile browser checks. Pushes to `main` deploy to GitHub Pages after checks pass. Enable Pages with **GitHub Actions** as the source. Deployment builds use `/opendesk/`. A main-only build job validates asset paths and the SPA fallback, then uploads `dist` with `actions/upload-pages-artifact`; deployment depends on successful verification and upload. Pull requests do not build or deploy Pages. The build creates static entry pages for `/settings/` and `/starred/`, so direct loads and refreshes return HTTP 200 on GitHub Pages. Documents use a static `/file/?id=<existing-id>` entry, which returns HTTP 200 for direct loads and refreshes. Stored IDs and IndexedDB data are unchanged. Old `/file/<id>` bookmarks make a full navigation to the canonical URL; the initial legacy request remains 404 on GitHub, then the canonical response is 200. Unknown IDs show a document-not-found state. E2E checks use a production preview to avoid development-server reloads during editing.

## License

MIT. See [LICENSE](LICENSE), [LICENSES.md](LICENSES.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

Browser compatibility fixes: file bytes are stored as buffers, and storage persistence requests no longer block completed saves. Deployment builds use the requested lowercase `/opendesk/` base path.

CI pins Ubuntu 24.04 and runs each browser engine in a separate job. This avoids the changing `ubuntu-latest` image and lets browser dependency installations run independently.

After Pages deployment succeeds, CI tests the public site on desktop and mobile with service workers disabled. It checks assets, immediate-save navigation, and HTTP 200 responses for Settings and Starred, including refresh. Live screenshots and failure traces are uploaded as `live-site-results`.

Document routing checks run against production builds in Chromium, Firefox and WebKit and against GitHub Pages after deployment. With service workers disabled, they assert real HTTP 200 responses and cover direct opening, refresh, reopening, browser back/forward, unknown IDs and legacy bookmark migration.
