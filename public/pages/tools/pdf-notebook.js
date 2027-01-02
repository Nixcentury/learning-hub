// Loaded only on demand. A dedicated same-origin child owns the engine and its
// listeners. The player's PDF.js proxy, links and download URL stay untouched.
async function digest(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function prepareBook(pdf, keys, valid) {
  const root = document.documentElement;
  const [bytes, scope] = await Promise.all([pdf.getData(), root.pdfNotebookScope?.() ?? 'guest']);
  if (!valid()) return;
  const id = await digest(new TextEncoder().encode(JSON.stringify([scope, ...keys, await digest(bytes)])));
  if (!valid()) return;
  const file = new Blob([bytes], { type:'application/pdf' });
  const frame = document.createElement('iframe');
  frame.className = 'pdf-book loading';
  frame.referrerPolicy = 'no-referrer';
  const url = new URL('./notebook/index.html?v=7', import.meta.url);
  const ready = new Promise((resolve, reject) => {
    frame.addEventListener('load', () => {
      try {
        const child = frame.contentWindow;
        if (!valid() || child.location.href !== url.href || !child.hubBook) throw Error('editor');
        resolve(child.hubBook);
      } catch (error) { reject(error); }
    }, {once:true});
    frame.addEventListener('error', () => reject(Error('editor')), {once:true});
  });
  frame.src = url.href;
  return { frame, async open(page, edition) {
    let timer;
    try {
      await Promise.race([
        ready.then(api => valid() && api.open({file, id, page, edition, english:root.lang === 'en'})),
        new Promise((_, reject) => { timer = setTimeout(() => reject(Error('timeout')), 45000); })
      ]);
    } finally { clearTimeout(timer); }
  }};
}
