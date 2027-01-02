import { pdfFields, pdfChoices, mappedPage, printPages, createPdfManifest, createInlinePdfManifest, safePdfLink, pdfDownloadAction } from '../../shared/pdf-content-model.js';

const byId = id => document.getElementById(id);
const hub = new URL('../../', location.href);
let manifest, disposed = false;
const abort = new AbortController();

function translate() {
  const both = document.documentElement.dataset?.hubLanguageMode === "both";
  const lang = document.documentElement.lang === 'en' ? 'en' : 'th';
  document.querySelectorAll('[data-th][data-en]').forEach(node => {
    const { th, en } = node.dataset;
    const paired = both && (node.dataset.edition !== undefined || node.parentElement?.id === 'pdf-sync-label');
    node.textContent = paired ? th + ' / ' + en : node.dataset[lang];
    if (node.matches?.(".pdf-pane .pdf-toolbar :is(button, a)")) {
      node.title = node.textContent;
      node.setAttribute("aria-label", node.textContent);
    }
  });
}
const languageObserver = new MutationObserver(() => {
  translate();
  if (manifest) void refresh();
});
languageObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'data-hub-language-mode', 'data-pdf-teacher'] });

function createPane(prefix) {
  const byId = id => document.getElementById(prefix + id);
  const controls = byId('pdf-controls'), viewport = byId('pdf-viewport'), stage = byId('pdf-page-stage');
  const status = byId('pdf-status'), pageInput = byId('pdf-page'), zoom = byId('pdf-zoom');
  const previous = byId('pdf-prev'), next = byId('pdf-next');
  const download = byId('pdf-download'), original = byId('pdf-original');
  let pdf, loadingTask, renderTask, currentPage = 1, revision = 0, closed = false;
  let variant, documentRevision = 0, pdfTimer, downloadAction, downloadBusy = false;
  // A one-page formula sheet should not erase the page in a longer workbook.
  // Keep the requested page until the reader actually navigates in this pane.
  let requestedPage = 1;
  const downloadUrls = new Map();
  const bookButton = byId('pdf-notebook'), bookNotice = byId('pdf-book-notice');
  const root = document.documentElement;
  const enabled = () => root.dataset?.pdfNotebook === 'on' &&
    new URLSearchParams(location.search).get('notebook') !== '0';
  let book, bookRun = 0;
  function resetBook() {
    ++bookRun;
    if (!bookButton) return;
    if (book) {
      try { book.contentWindow?.hubBook?.backup(); } catch { /* Frame may already be gone. */ }
      book.remove();
      book = null;
      updateSyncAvailability();
      viewport.hidden = false;
      controls.hidden = !pdf;
      byId('pdf-print').hidden = !pdf;
    }
    controls.inert = false;
    bookNotice.hidden = true;
    bookButton.disabled = false;
    bookButton.setAttribute('aria-pressed', 'false');
    bookButton.dataset.th = 'สมุดโน้ต';
    bookButton.dataset.en = 'Notebook';
    translate();
  }
  function tell(th, en) {
    bookNotice.textContent = label(th, en);
    bookNotice.hidden = false;
  }
  bookButton?.addEventListener('click', async () => {
    const source = pdf, token = ++bookRun;
    if (!source || closed || !enabled()) return;
    const valid = () => token === bookRun && source === pdf && !closed && enabled();
    bookButton.disabled = true;
    try {
      if (book) {
        const page = await book.contentWindow.hubBook.flush();
        if (!valid()) return;
        resetBook();
        if (page !== currentPage) goToPage(page);
        return;
      }
      tell('กำลังเปิดสมุดโน้ต…', 'Opening notebook…');
      const { prepareBook } = await import('./pdf-notebook.js?v=6');
      if (!valid()) return;
      const prepared = await prepareBook(source, [manifest.contentId, active.id, variant.key], valid);
      if (!valid()) return;
      const frame = book = prepared.frame;
      frame.title = label('สมุดโน้ต PDF', 'PDF notebook');
      viewport.after(frame);
      controls.inert = true;
      const lang = variant.key.replace('answer-', '');
      const edition = label(active.titleTh, active.titleEn) +
        (['th','en'].includes(lang) ? ' · '+lang.toUpperCase() : '');
      await prepared.open(currentPage, edition);
      if (!valid()) return;
      viewport.hidden = controls.hidden = byId('pdf-print').hidden = true;
      frame.classList.remove('loading');
      updateSyncAvailability();
      bookNotice.hidden = true;
      bookButton.dataset.th = 'PDF ต้นฉบับ';
      bookButton.dataset.en = 'Original PDF';
      bookButton.setAttribute('aria-pressed','true');
      translate();
    } catch (error) {
      if (!valid()) return;
      if (bookButton.getAttribute('aria-pressed') === 'true') {
        tell('ยังบันทึกไม่สำเร็จ ตรวจพื้นที่ว่างแล้วลองอีกครั้ง', 'Could not save. Check free space and retry.');
      } else {
        resetBook();
        if (error.message === 'busy') tell('สมุดนี้เปิดอยู่ในอีกหน้าต่าง', 'This notebook is open in another window.');
        else tell('เปิดสมุดไม่ได้ ลองอีกครั้งหรืออ่าน PDF ต้นฉบับต่อได้', 'Cannot open the notebook. Retry or keep reading the original PDF.');
      }
    } finally {
      if (valid()) bookButton.disabled = false;
    }
  });
  if (bookButton) root.addEventListener('pdf-owner-change', resetBook);
  function message(th, en, error = false) {
    if (!error) delete status.dataset.errorDetail;
    status.dataset.th = th; status.dataset.en = en;
    status.classList.toggle('is-error', error); status.hidden = !th; translate();
  }
  function syncControls() {
    pageInput.value = currentPage; previous.disabled = currentPage <= 1; next.disabled = currentPage >= pdf.numPages;
  }
  async function goToDestination(destination) {
    const documentPdf = pdf, token = documentRevision;
    if (!documentPdf) return;
    try {
      const dest = typeof destination === 'string' ? await documentPdf.getDestination(destination) : destination;
      if (!Array.isArray(dest) || !dest.length) return;
      const index = Number.isInteger(dest[0]) ? dest[0] : await documentPdf.getPageIndex(dest[0]);
      if (token === documentRevision && !closed) goToPage(index + 1);
    } catch { /* An invalid PDF bookmark must not navigate the Hub. */ }
  }
  function linkOverlay(annotations, pageViewport, paper) {
    for (const annotation of annotations) {
      if (annotation.subtype !== 'Link' || !Array.isArray(annotation.rect)) continue;
      const href = annotation.url && safePdfLink(annotation.url, variant.source.url);
      if (!href && !annotation.dest) continue;
      // PDF.js 6 retains point conversion but no longer exposes rectangle conversion.
      const box = [...pageViewport.convertToViewportPoint(annotation.rect[0], annotation.rect[1]),
        ...pageViewport.convertToViewportPoint(annotation.rect[2], annotation.rect[3])];
      if (!box.every(Number.isFinite)) continue;
      const link = document.createElement(href ? 'a' : 'button');
      link.className = 'pdf-page-link';
      if (href) { link.href = href; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.title = href; }
      else { link.type = 'button'; link.title = 'ไปยังหน้าที่อ้างอิง / Go to referenced page'; link.addEventListener('click', () => void goToDestination(annotation.dest)); }
      link.setAttribute('aria-label', link.title);
      Object.assign(link.style, { left: `${Math.min(box[0], box[2])}px`, top: `${Math.min(box[1], box[3])}px`,
        width: `${Math.abs(box[2] - box[0])}px`, height: `${Math.abs(box[3] - box[1])}px` });
      paper.append(link);
    }
  }
  async function renderPage() {
    if (!pdf || closed || viewport.clientWidth < 40) return;
    const token = ++revision;
    renderTask?.cancel();
    syncControls();
    message('กำลังแสดงหน้า…', 'Rendering page…');
    try {
      const page = await pdf.getPage(currentPage);
      if (token !== revision || closed) return;
      const base = page.getViewport({ scale: 1 });
      const availableWidth = Math.max(100, viewport.clientWidth - 32);
      const availableHeight = Math.max(100, viewport.clientHeight - 32);
      const scale = zoom.value === 'width' ? availableWidth / base.width : zoom.value === 'page'
        ? Math.min(availableWidth / base.width, availableHeight / base.height) : Number(zoom.value);
      const view = page.getViewport({ scale: Math.max(.1, Math.min(4, scale)) });
      // Bound canvas memory for tablet browsers; one page is rendered at a time.
      const density = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(8_000_000 / (view.width * view.height)));
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(view.width * density); canvas.height = Math.ceil(view.height * density);
      canvas.style.width = `${view.width}px`; canvas.style.height = `${view.height}px`;
      canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `PDF · ${currentPage} / ${pdf.numPages}`);
      const paper = document.createElement('div'); paper.className = 'pdf-paper'; paper.append(canvas);
      paper.style.width = `${view.width}px`; paper.style.height = `${view.height}px`;
      renderTask = page.render({ canvasContext: canvas.getContext('2d'), viewport: view,
        transform: [density, 0, 0, density, 0, 0] });
      await renderTask.promise;
      const annotations = await page.getAnnotations({ intent: 'display' });
      if (token !== revision || closed) return;
      linkOverlay(annotations, view, paper);
      stage.replaceChildren(paper); stage.dataset.pageNumber = currentPage;
      if (pendingScroll) { scrollToRatio(pendingScroll); pendingScroll = null; }
      message('', '');
    } catch (error) {
      if (token !== revision || closed || error.name === 'RenderingCancelledException') return;
      console.warn('Learning Hub PDF render failed:', error);
      status.dataset.errorDetail = `${error.name}: ${error.message}`.slice(0, 500);
      message('แสดงหน้านี้ไม่สำเร็จ ลองเปลี่ยนหน้า หรือกดเปิดไฟล์ต้นฉบับ', 'This page could not render. Try another page or open the original.', true);
    }
  }
  function goToPage(value, linked = false) {
    if (!pdf) return;
    const page = Number(value);
    if (!Number.isInteger(page) || page < 1 || page > pdf.numPages) { syncControls(); return; }
    if (!linked) requestedPage = page;
    currentPage = page; if (!linked) notify(); viewport.scrollTop = 0; viewport.scrollLeft = 0; void renderPage();
  }
  previous.addEventListener('click', () => goToPage(currentPage - 1));
  next.addEventListener('click', () => goToPage(currentPage + 1));
  pageInput.addEventListener('change', () => goToPage(pageInput.value));
  zoom.addEventListener('change', () => { notify(); void renderPage(); });
  viewport.addEventListener('keydown', event => {
    if (event.target !== viewport || event.ctrlKey || event.metaKey || event.altKey) return;
    if (['ArrowRight', 'PageDown', 'ArrowLeft', 'PageUp'].includes(event.key)) {
      event.preventDefault(); goToPage(currentPage + (['ArrowRight', 'PageDown'].includes(event.key) ? 1 : -1));
    }
  });
  let resizeTimer, lastWidth = 0, lastHeight = 0;
  const resizeObserver = new ResizeObserver(() => {
    const w = viewport.clientWidth, h = viewport.clientHeight;
    if (w < 40 || (w === lastWidth && h === lastHeight)) return;
    lastWidth = w; lastHeight = h;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (['page', 'width'].includes(zoom.value)) void renderPage(); }, 150);
  });
  resizeObserver.observe(viewport);

  function updateDownload() {
    const filename = `${manifest.contentId}${variant.customId ? '-' + variant.customId : ''}${variant.key === 'common' ? '' : '-' + variant.key}.pdf`;
    downloadAction = pdfDownloadAction(variant.source, hub.href, filename);
    const print = byId('pdf-print');
    if (print) print.hidden = !pdf || variant.source.kind === 'drive';
    original.href = variant.source.originalUrl; original.hidden = false;
    original.dataset.th = variant.source.kind === 'drive' ? 'เปิดใน Google Drive ↗' : 'เปิดไฟล์ต้นฉบับ ↗';
    original.dataset.en = variant.source.kind === 'drive' ? 'Open in Google Drive ↗' : 'Open original ↗';
    download.href = downloadAction.url; download.hidden = false;
    download.removeAttribute('download'); download.removeAttribute('aria-busy');
    if (downloadAction.kind === 'native') download.setAttribute('download', filename);
    const suffix = variant.key.replace('answer-', '');
    const tag = suffix === 'common' ? '' : ' · ' + suffix.toUpperCase();
    const labels = downloadAction.kind === 'provider'
      ? ['ดาวน์โหลดผ่าน Drive ↗', 'Download via Drive ↗']
      : downloadAction.kind === 'blob' && !pdf
        ? ['เปิดไฟล์เพื่อดาวน์โหลด ↗', 'Open file to download ↗']
        : [`ดาวน์โหลด PDF${tag}`,
          `Download PDF${tag}`];
    [download.dataset.th, download.dataset.en] = labels;
    translate();
  }

  download.addEventListener('click', async event => {
    if (downloadAction?.kind !== 'blob' || !pdf) return;
    event.preventDefault();
    if (downloadBusy) return;
    const documentPdf = pdf, token = documentRevision, filename = downloadAction.filename;
    downloadBusy = true; download.setAttribute('aria-busy', 'true');
    message('กำลังเตรียมไฟล์ดาวน์โหลด…', 'Preparing download…');
    try {
      // Reuse the PDF.js document, including any remaining range requests.
      const bytes = await documentPdf.getData();
      if (token !== documentRevision || closed) return;
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url; link.download = filename; link.target = '_blank'; link.rel = 'noopener noreferrer';
      document.body.append(link); link.click(); link.remove();
      downloadUrls.set(url, setTimeout(() => { URL.revokeObjectURL(url); downloadUrls.delete(url); }, 60000));
      message('', '');
    } catch {
      if (token === documentRevision && !closed) message(
        'เตรียมไฟล์ดาวน์โหลดไม่สำเร็จ กรุณาเปิดไฟล์ต้นฉบับเพื่อบันทึก',
        'Could not prepare the download. Open the original to save it.', true);
    } finally {
      if (token === documentRevision) { downloadBusy = false; download.removeAttribute('aria-busy'); }
    }
  });

  async function selectDocument(selected, position) {
    resetBook();
    if (bookButton) bookButton.hidden = true;
    const badge = byId('pdf-badge');
    if (badge) {
      badge.hidden = !secondary;
      badge.textContent = prefix ? 'EN' : 'TH';
    }
    const note = byId('pdf-language-note');
    note.hidden = !selected.fallback || document.documentElement.dataset?.hubLanguageMode === 'both';
    note.dataset.th = selected.key === 'en' ? 'ยังไม่มีฉบับไทย กำลังแสดงฉบับอังกฤษ' : 'ยังไม่มีฉบับอังกฤษ กำลังแสดงฉบับไทย';
    note.dataset.en = selected.key === 'en' ? 'Thai is not available. Showing the English edition.' : 'English is not available. Showing the Thai edition.';
    translate();
    if (!selected.source) {
      original.hidden = true; download.hidden = true; controls.hidden = true;
      message('กำลังเตรียมเอกสาร ยังไม่มีลิงก์ PDF', 'Document in preparation. No PDF link yet.');
      return;
    }
    if (variant?.source.url === selected.source.url) {
      variant = selected; updateDownload();
      if (bookButton) bookButton.hidden = !enabled() || !pdf;
      if (position && (position.page !== currentPage || position.zoom !== zoom.value)) follow(position);
      return;
    }
    const token = ++documentRevision;
    ++revision; renderTask?.cancel(); clearTimeout(pdfTimer);
    const oldTask = loadingTask;
    pdf = undefined; loadingTask = undefined; renderTask = undefined;
    pendingScroll = position?.scroll;
    variant = selected; downloadBusy = false;
    position ??= { page: 1, zoom: 'page' };
    requestedPage = currentPage = position.page; zoom.value = position.zoom;
    controls.hidden = true; stage.replaceChildren(); delete stage.dataset.pageNumber;
    viewport.scrollTop = 0; viewport.scrollLeft = 0;
    const drive = variant.source.kind === 'drive', frame = byId('pdf-drive-frame');
    frame.hidden = true; frame.removeAttribute('src');
    viewport.hidden = drive; byId('pdf-drive-note').hidden = !drive;
    updateDownload(); message('กำลังเปิด PDF…', 'Opening PDF…');
    try {
      await oldTask?.destroy().catch(() => {});
      if (token !== documentRevision || closed) return;
      if (drive) {
        frame.src = selected.source.url; frame.hidden = false;
        // A cross-origin load event cannot prove access or a successful preview.
        message('', ''); return;
      }
      const vendor = new URL('../../vendor/pdfjs-6.4.299/', location.href);
      const pdfjs = await import(new URL('legacy/build/pdf.min.mjs', vendor).href);
      if (token !== documentRevision || closed) return;
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('legacy/build/pdf.worker.min.mjs', vendor).href;
      const task = pdfjs.getDocument({ url: selected.source.url, withCredentials: false, isEvalSupported: false,
        cMapUrl: new URL('cmaps/', vendor).href, cMapPacked: true,
        standardFontDataUrl: new URL('standard_fonts/', vendor).href,
        wasmUrl: new URL('wasm/', vendor).href, iccUrl: new URL('iccs/', vendor).href });
      loadingTask = task;
      task.onPassword = () => {
        if (token !== documentRevision || closed) return;
        message('ไฟล์นี้มีรหัสผ่าน กรุณากดเปิดไฟล์ต้นฉบับ', 'This PDF is password protected. Open the original.', true);
        void task.destroy().catch(() => {});
      };
      const timeout = setTimeout(() => {
        if (token !== documentRevision || closed) return;
        message('โหลด PDF นานเกินไป ลองเปิดไฟล์ต้นฉบับหรือลองใหม่', 'PDF loading timed out. Open the original or retry.', true);
        void task.destroy().catch(() => {});
      }, 30000);
      pdfTimer = timeout;
      let loaded;
      try { loaded = await task.promise; }
      finally { clearTimeout(timeout); }
      if (token !== documentRevision || closed) return;
      pdf = loaded;
      if (bookButton) bookButton.hidden = !enabled();
      currentPage = Math.max(1, Math.min(currentPage, pdf.numPages));
      pageInput.max = pdf.numPages; byId('pdf-total').textContent = pdf.numPages; controls.hidden = false;
      updateDownload(); await renderPage();
    } catch {
      if (token === documentRevision && !closed) showOpenError();
    }
  }

  function showOpenError() {
    if (!status.classList.contains('is-error')) message(
      'เปิด PDF ไม่สำเร็จ ตรวจลิงก์และสิทธิ์ไฟล์ หรือกดเปิดไฟล์ต้นฉบับ (บางเว็บไม่อนุญาตให้แสดงไฟล์ข้ามเว็บไซต์)',
      'Could not open the PDF. Check its link and access, or open the original. Some hosts block cross-site file loading.', true);
  }

  function close() {
    if (bookButton) root.removeEventListener('pdf-owner-change', resetBook);
    resetBook();
    closed = true; ++revision; ++documentRevision;  clearTimeout(resizeTimer); clearTimeout(pdfTimer);
    resizeObserver.disconnect();  renderTask?.cancel(); void loadingTask?.destroy().catch(() => {});
    for (const [url, timer] of downloadUrls) { clearTimeout(timer); URL.revokeObjectURL(url); }
    downloadUrls.clear();
  }

  let pendingScroll;
  function position() {
    const ratio = axis => axis === 'x' ? viewport.scrollLeft / Math.max(1, viewport.scrollWidth - viewport.clientWidth)
      : viewport.scrollTop / Math.max(1, viewport.scrollHeight - viewport.clientHeight);
    const writingPage = book?.contentWindow?.hubBook?.page();
    return { page: writingPage || requestedPage, zoom: zoom.value, scroll: [ratio('x'), ratio('y')] };
  }
  function scrollToRatio([x, y]) {
    if (!pdf || pendingScroll && !stage.dataset.pageNumber) return;
    const left = x * (viewport.scrollWidth - viewport.clientWidth);
    const top = y * (viewport.scrollHeight - viewport.clientHeight);
    if (Math.abs(viewport.scrollLeft - left) > 1) viewport.scrollLeft = left;
    if (Math.abs(viewport.scrollTop - top) > 1) viewport.scrollTop = top;
  }
  function follow(state) {
    requestedPage = state.page;
    zoom.value = state.zoom;
    pendingScroll = state.scroll;
    if (!pdf) { currentPage = state.page; return; }
    goToPage(Math.min(state.page, pdf.numPages), true);
  }
  const peer = () => prefix ? primary : secondary;
  function notify() {
    if (syncEnabled()) peer()?.follow(position());
  }
  viewport.addEventListener('scroll', () => {
    if (!closed && pdf && !pendingScroll && syncEnabled()) peer()?.scroll(position().scroll);
  });
  byId('pdf-print')?.addEventListener('click', () => {
    if (pdf) openPrint(pdf, variant.key, currentPage);
  });
  return { writing: () => Boolean(book), selectDocument, close, position, follow, scroll: scrollToRatio, error: showOpenError };
}

async function start() {
  const params = new URLSearchParams(location.search);
  const sharedMode = params.get('mode');
  if (['th', 'en', 'both'].includes(sharedMode) && !document.documentElement.dataset?.hubLanguageMode) {
    document.documentElement.lang = sharedMode === 'en' ? 'en' : 'th';
    document.documentElement.dataset.hubLanguageMode = sharedMode;
  }
  if (params.get('inline') === '1') {
    if (params.has('content')) throw Error('Inline PDF cannot also use a descriptor.');
    const sources = Object.fromEntries(pdfFields.filter(key => params.has(`pdf-${key}`))
      .map(key => [key, params.get(`pdf-${key}`)]));
    manifest = createInlinePdfManifest(sources, params.get('id'), hub.href, hub.href);
    document.title = (params.get(document.documentElement.lang === 'en' ? 'title-en' : 'title-th') || 'PDF · Learning Hub').slice(0, 180);
    if (!disposed) await refresh();
    return;
  }
  const source = new URL(params.get('content') || '', hub);
  if (source.origin !== hub.origin || !source.pathname.startsWith(new URL('content/', hub).pathname) ||
      !source.pathname.endsWith('.html') || source.search || source.hash || source.username || source.password ||
      /%(?:2e|2f|5c|25|00)/i.test(source.pathname)) throw Error('Invalid descriptor');
  const timeout = setTimeout(() => abort.abort(), 20000);
  let response, text;
  try {
    response = await fetch(source, { signal: abort.signal, credentials: 'omit' });
    if (!response.ok || response.redirected) throw Error('Descriptor unavailable');
    text = await response.text();
  } finally { clearTimeout(timeout); }
  const doc = new DOMParser().parseFromString(text, 'text/html');
  const attributes = node => Object.fromEntries([...node.attributes].map(a => [a.name, a.value]));
  if (!doc.documentElement.hasAttribute('data-learning-pdf')) throw Error('Missing PDF marker');
  const parsed = createPdfManifest(attributes(doc.documentElement), [...doc.querySelectorAll('a[data-pdf-link]')].map(attributes), source.href, hub.href);
  if (params.has('id') && params.get('id') !== parsed.contentId) throw Error('PDF ID mismatch');
  manifest = parsed;
  if (disposed) return;
  document.title = doc.title || 'PDF · Learning Hub';
  const resources = byId('pdf-resources');
  for (const resource of manifest.resources) {
    const a = document.createElement('a'); a.href = resource.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.dataset.th = resource.titleTh; a.dataset.en = resource.titleEn; resources.append(a);
  }
  resources.hidden = !manifest.resources.length; translate();
  await refresh();
}

// CONTROLLER
const primary = createPane('');
const paneTemplate = byId('pdf-primary')?.cloneNode(true);
const sync = byId('pdf-sync');
let secondary, active, priorMode, canSync = false;
const syncEnabled = () => canSync && sync?.checked && !primary.writing() && !secondary?.writing();
function updateSyncAvailability() {
  if (sync) sync.disabled = Boolean(primary.writing() || secondary?.writing());
}
const label = (th, en) => document.documentElement.lang === 'en' ? en : th;

// Keep stable buttons so switching editions preserves focus and touch scrolling.
function renderEditions(choices, mode, notice) {
  const toolbar = byId('pdf-editions');
  if (!toolbar) return;
  const strip = byId('pdf-tabs');
  const multi = choices.length > 1;
  const visible = new Set(choices.map(row => row.id));
  for (const button of strip.children) button.hidden = !multi || !visible.has(button.dataset.edition);
  strip.hidden = !multi;
  for (const row of choices) {
    let button = strip.querySelector('[data-edition="' + row.id + '"]');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.dataset.edition = row.id;
      strip.append(button);
    }
    button.hidden = !multi;
    button.textContent = mode === 'both' && row.titleTh !== row.titleEn
      ? row.titleTh + ' / ' + row.titleEn : label(row.titleTh, row.titleEn);
    button.setAttribute('aria-pressed', String(row === active));
  }
  byId('pdf-sync-label').hidden = !canSync;
  byId('pdf-edition-note').textContent = notice;
  toolbar.hidden = !multi && !canSync && !notice;
  if (multi) {
    const current = strip.querySelector('[aria-pressed="true"]:not([hidden])');
    if (current && (current.offsetLeft < strip.scrollLeft ||
        current.offsetLeft + current.offsetWidth > strip.scrollLeft + strip.clientWidth))
      strip.scrollLeft = current.offsetLeft;
  }
}

function split(active) {
  if (active && !secondary) {
    const node = paneTemplate.cloneNode(true);
    node.id = 'pdf-secondary';
    node.querySelectorAll('[id]').forEach(el => { el.id = 'en-' + el.id; });
    byId('pdf-panes').append(node);
    secondary = createPane('en-');
  } else if (!active && secondary) {
    secondary.close();
    secondary = null;
    byId('pdf-secondary').remove();
  }
}

async function refresh(request = active?.id ?? new URLSearchParams(location.search).get('edition')) {
  if (disposed || !manifest) return;
  cancelPrint();
  const root = document.documentElement;
  const mode = root.dataset?.hubLanguageMode === 'both' ? 'both' : root.lang;
  const choices = pdfChoices(manifest, mode, root.dataset?.pdfTeacher === 'true');
  const requested = choices.find(row => row.id === request);
  const next = requested || choices.find(row => row.default) || choices[0];
  const selected = next.files.map(file => next.sources ? { ...file, customId: next.id } : file);
  const dual = selected.length === 2 && selected[0].source?.url !== selected[1].source?.url;
  const changed = active && active.id !== next.id;
  function target(pane) {
    if (!changed && (!priorMode || priorMode === mode)) return undefined;
    const state = pane.position();
    if (changed) {
      const reference = mappedPage(active.pageMap, state.page, false);
      state.page = mappedPage(next.pageMap, reference, true);
    }
    return state;
  }
  const useRight = secondary && (mode === 'en' || (!dual && selected[0].key.endsWith('en')));
  const left = target(useRight ? secondary : primary);
  const right = secondary && !sync?.checked ? target(secondary) : left;
  priorMode = mode;
  active = next;
  if (root.dataset) root.dataset.pdfEdition = next.access === 'teacher' ? '' : next.id;
  split(dual);
  canSync = dual && selected.every(item => item.source.kind === 'pdf');
  const only = selected[0].key?.replace('answer-', '');
  const notice = request && !requested ? label('ฉบับนี้ไม่พร้อมใช้งาน แสดงฉบับเริ่มต้น', 'Edition unavailable. Showing default.')
    : mode === 'both' && !dual && only && only !== 'common' ? label('มีเฉพาะ ', 'Only available in ') + only.toUpperCase()
    : dual && !canSync ? 'Drive · เลื่อนแยกกัน / Independent scrolling' : '';
  renderEditions(choices, mode, notice);
  await Promise.all([primary.selectDocument(selected[0], left), secondary?.selectDocument(selected[1], right)]);
}
byId('pdf-tabs')?.addEventListener('click', event => {
  const button = event.target.closest('button[data-edition]');
  if (button && !button.hidden && button.dataset.edition !== active?.id) void refresh(button.dataset.edition);
});
sync?.addEventListener('change', () => {
  if (syncEnabled()) secondary.follow(primary.position());
});

// Print from a separate snapshot so the teaching document never changes.
const dialog = byId('pdf-print-dialog');
let printJob;
function cancelPrint() {
  if (!printJob) return;
  printJob.task?.cancel();
  printJob.frame?.remove();
  printJob = null;
  if (dialog.open) dialog.close();
}
function openPrint(pdf, key, page) {
  cancelPrint();
  printJob = { pdf, key };
  byId('pdf-print-title').textContent = label(active.titleTh, active.titleEn)
    + ' · ' + key.replace('answer-', '').toUpperCase() + ' · ' + pdf.numPages + label(' หน้า', ' pages');
  byId('pdf-range').value = pdf.numPages > 20 ? page : '1-' + pdf.numPages;
  byId('pdf-print-status').textContent = '';
  byId('pdf-confirm').disabled = false;
  dialog.showModal();
}
byId('pdf-cancel')?.addEventListener('click', cancelPrint);
dialog?.addEventListener('cancel', cancelPrint);
byId('pdf-print-form')?.addEventListener('submit', async event => {
  event.preventDefault();
  const job = printJob;
  if (!job || byId('pdf-confirm').disabled) return;
  const status = byId('pdf-print-status');
  let pages;
  try { pages = printPages(byId('pdf-range').value, job.pdf.numPages); }
  catch { status.textContent = label('ตรวจเลขหน้าอีกครั้ง สูงสุด 20 หน้า', 'Check the range. Maximum 20 pages.'); return; }
  byId('pdf-confirm').disabled = true;
  try {
    const frame = job.frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;left:-200vw;width:800px;height:1000px;border:none';
    document.body.append(frame);
    const doc = frame.contentDocument;
    const style = doc.createElement('style');
    style.textContent = '@page{size:A4;margin:6mm} body{margin:0}canvas{display:block;width:100%;height:284mm;object-fit:contain;break-after:page} canvas:last-child{break-after:auto}';
    doc.head.append(style);
    for (const n of pages) {
      status.textContent = label('กำลังเตรียมหน้า ', 'Preparing page ') + n;
      const page = await job.pdf.getPage(n);
      if (job !== printJob) return;
      const base = page.getViewport({ scale: 1 });
      const pixels = Math.min(3200000, 24000000 / pages.length);
      const view = page.getViewport({ scale: Math.min(3000 / Math.max(base.width, base.height), Math.sqrt(pixels / (base.width * base.height))) });
      const canvas = doc.createElement('canvas');
      canvas.width = Math.ceil(view.width); canvas.height = Math.ceil(view.height);
      doc.body.append(canvas);
      job.task = page.render({ canvasContext: canvas.getContext('2d'), viewport: view, intent: 'print' });
      await job.task.promise;
      if (job !== printJob) return;
    }
    frame.contentWindow.addEventListener('afterprint', () => { if (job === printJob) cancelPrint(); }, { once: true });
    frame.contentWindow.print();
    if (job === printJob) {
      dialog.close();
      // Some mobile browsers omit afterprint. Release the snapshot on the next action.
    }
  } catch {
    if (job !== printJob) return;
    cancelPrint();
    openPrint(job.pdf, job.key, 1);
    status.textContent = label('พิมพ์ไม่สำเร็จ ลองเปิดไฟล์ต้นฉบับ', 'Print failed. Try opening the original.');
  }
});
window.addEventListener('pagehide', () => {
  disposed = true;
  cancelPrint(); abort.abort(); languageObserver.disconnect(); primary.close(); secondary?.close();
});
void start().catch(() => {
  if (!disposed) primary.error();
});
