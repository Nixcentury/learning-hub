# PDF notebook · V4 P2–P5

Open a PDF in the Hub player. Choose **สมุดโน้ต / Notebook** to write on the active page, then **PDF ต้นฉบับ / Original PDF** to return. In a narrow pane the pen icon opens the notebook. The original download stays available. Each language pane can host one editor. V3 scrolling sync pauses while either editor is active. Changing language or edition returns to the reader. Google Drive preview and unavailable files stay in the reader.

## Using notebooks

- Tap the notebook name (book icon on phones) to create, rename or switch books for this edition. Names are unique within the edition. The last active book reopens automatically. Switching keeps the physical page and starts a fresh undo history. The editor saves first and stays in the current book if the write fails.
- Tap the page counter to enter a page number or jump to a page with ink in the current book. In continuous view, the counter follows the centre of the viewport. Ink always belongs to the page touched.
- Tap the active pen, highlighter or eraser again, or use the options button. Choose a size, colour or eraser mode. Turn off finger drawing for stylus writing with finger scrolling. Laser marks are temporary.
- Clear ink requests confirmation for the numbered page and keeps the underlying PDF. Undo before switching books or closing the editor. There is no delete-book action.

## Rollback and data

Set `data-pdf-notebook="off"` in public/pages/tools/pdf-player.html to disable the feature, or add `notebook=0` to the player query for one session. The V3 reader, printing and download do not load the editor. Do not clear browser storage to roll back.

A same-origin iframe receives a Blob from the active PDF.js proxy. No second PDF fetch. The original stays in memory. A SHA-256 key scopes local ink by account or guest, content ID, active edition, actual language variant and PDF bytes. The physical page number is appended to the key. Changing file bytes starts a different notebook. Guest notes are shared by guests using that browser profile. This is local separation, not access control. The PDF provider still controls access.

Ink uses IndexedDB learning-hub-pdf-notes-v1. The original book keeps the Round 2 key. Additional books append a UUID before the page suffix. A separate IndexedDB learning-hub-pdf-catalog-v1 stores book IDs, names and the active ID by edition key. It contains no PDF bytes. Rolling back to Round 2 shows the original book only. Keep both databases to restore extra books when re-enabling this version. The editor keeps a pending-save rescue copy in local storage on a quick close. No Quiz DB migration, cloud sync, annotated PDF export, or native sharing in this revision. Clearing site storage can remove ink.

## Rebuilding

The checked-in editor.js, editor.css and LICENSES.txt come from the source in this directory plus [braiNOTES](https://github.com/swimmingbrain/brainotes/tree/6682d3279ca95a802400148470a97bd0cdb54eb3). The Hub build serves these static files directly. Rebuild with Node 24, pnpm 11, curl and unzip:

```sh
bash tools/pdf-notebook/rebuild.sh
node --test scripts/pdf-player.test.mjs scripts/pdf-viewer.test.mjs
node scripts/test-pdf-editions-browser.mjs
node scripts/test-pdf-notebook-browser.mjs
```

The two browser scripts use Playwright Chromium. Set QA_BUILT=1 to test the dist artifact after building and QA_BROWSER_EXECUTABLE to override the Chromium path.

The wrapper mounts the drawing engine directly. It excludes upstream navigation, library, service worker, WebSocket bridge, remote font loading and the upstream PDF exporter. It reuses the existing Hub PDF.js 6.4.299 worker and data directories. Recheck storage keys, CMaps, worker paths and notices if updating upstream.
