// Only the view moves. The quiz keeps the single evidence manager, canvas,
// pending writes and AI requests, including when the workspace swaps sides.
export function createWorkingPane(app, manager, label, hideKeyboard) {
  const pane = document.createElement('aside');
  pane.className = 'quiz-working-pane';
  pane.hidden = true;
  pane.innerHTML = `
    <header class="quiz-working-head">
      <strong data-working-title></strong>
      <button type="button" data-working-close></button>
    </header>
    <div class="quiz-evidence-panel" data-evidence-panel></div>
    <p data-working-unavailable hidden></p>`;
  const panel = pane.querySelector('[data-evidence-panel]');
  const closeButton = pane.querySelector('[data-working-close]');
  const unavailable = pane.querySelector('[data-working-unavailable]');
  let companion, question, toggle, supported, open = false, locked = false;
  // A sibling document does not inherit the quiz's inert state.
  const guard = new MutationObserver(() => {
    pane.inert = locked || app.inert;
  });

  function refresh() {
    if (!toggle) return;
    toggle.hidden = !supported && !open;
    toggle.disabled = locked && !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('[data-working-label]').textContent = open
      ? label('ปิดหน้าคู่', 'Close split view') : label('สมุดทดและวิธีทำ', 'Working notebook');
    const badge = toggle.querySelector('[data-working-status]');
    const ready = supported && manager.hasEvidence(question.id);
    badge.hidden = !supported;
    badge.dataset.ready = String(ready);
    badge.textContent = ready ? label('มีวิธีทำแล้ว', 'Working added') : label('ยังไม่ได้เขียน', 'Empty');
  }

  function resetView() {
    guard.disconnect();
    manager.flushCurrent();
    open = false;
    companion = null;
    pane.hidden = true;
    app.classList.remove('quiz-local-split');
    if (toggle?.isConnected) toggle.after(pane);
    else pane.remove();
    refresh();
  }

  function close(restoreFocus = false) {
    if (!open) return;
    if (companion) companion.close();
    else resetView();
    if (restoreFocus) toggle?.focus({ preventScroll: true });
  }

  function show() {
    if (!supported || locked || app.inert) return;
    hideKeyboard();
    // The Hub supplies this capability only on its own same-origin Quiz frames.
    companion = window.frameElement?.openQuizWorking?.(resetView);
    if (companion) {
      guard.observe(app, { attributes: true, attributeFilter: ['inert'] });
      const doc = companion.document;
      doc.documentElement.className = 'hub-engine';
      doc.documentElement.lang = document.documentElement.lang;
      doc.body.dataset.quizShell = '';
      for (const sheet of document.querySelectorAll('link[rel="stylesheet"]')) {
        const link = doc.createElement('link');
        link.rel = 'stylesheet';
        link.href = sheet.href;
        doc.head.append(link);
      }
      doc.body.append(pane);
    } else {
      // Direct links and older Hub shells also keep the prompt in view.
      app.classList.add('quiz-local-split');
      app.append(pane);
    }
    open = true;
    pane.hidden = false;
    refresh();
    pane.scrollTop = 0;
    manager.showWorking('ink');
    requestAnimationFrame(() => {
      if (!open) return;
      app.querySelector('.quiz-question-heading')?.scrollIntoView({ block: 'start' });
      closeButton.focus({ preventScroll: true });
    });
  }

  closeButton.onclick = () => close(true);
  pane.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented) close(true);
  });

  function mount(next, available) {
    if (question?.id !== next.id) pane.scrollTop = 0;
    question = next;
    supported = available;
    toggle = app.querySelector('[data-working-toggle]');
    toggle.onclick = () => open ? close() : show();
    if (!open) toggle.after(pane);
    else if (!companion && !pane.isConnected) app.append(pane);
    if (companion) companion.document.documentElement.lang = document.documentElement.lang;
    pane.querySelector('[data-working-title]').textContent = label(
      'วิธีทำ · ข้อ ' + (next.index + 1), 'Working · Q' + (next.index + 1));
    closeButton.textContent = label('ปิด', 'Close') + ' ×';
    unavailable.hidden = available;
    unavailable.textContent = available ? '' : label(
      'ข้อนี้ตอบบนโจทย์ได้เลย สมุดทดจะกลับมาในข้อที่รองรับ',
      'Answer on the question. The notebook will return on the next supported question.');
    manager.mount(panel, next);
    if (open && available) manager.showWorking(manager.current.mode || 'ink');
    refresh();
  }

  function setLocked(value) {
    locked = value;
    pane.inert = locked || app.inert;
    if (toggle) toggle.disabled = locked && !open;
  }
  return { mount, close, refresh, setLocked };
}
