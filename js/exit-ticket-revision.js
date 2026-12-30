// Printable revision documents remain static HTML. Only the trusted Hub changes
// their display state; they never join the quiz/storage/scoring bridge.
export function isExitTicketRevision(doc) {
  return doc?.documentElement.getAttribute('data-exit-ticket-revision') === '1'
    && doc.documentElement.hasAttribute('data-learning-html');
}

export function exitTicketRanges(doc) {
  if (doc?.documentElement.getAttribute('data-exit-ticket-editions') !== '1') return ['all', 'quiz'];
  const allowed = ['all', 'quiz', 'recall', 'review', 'bank'];
  const declared = doc.documentElement.getAttribute('data-exit-ticket-ranges');
  return declared ? allowed.filter(range => range === 'all' || declared.split(/\s+/).includes(range)) : allowed.filter(range => range !== 'bank');
}

// Paired classroom/revision documents share the existing A4 print engine.
// Labels are plain text; older revisions retain their original defaults.
export function exitTicketPrintLabels(doc, language = 'th') {
  const en = language === 'en', lang = en ? 'en' : 'th';
  const label = (name, fallback) => doc.documentElement.getAttribute(`data-revision-${name}-${lang}`)?.trim() || fallback;
  return {
    document: label('label', 'exit ticket revision'),
    quiz: label('quiz', en ? 'Quiz only' : 'เฉพาะควิซ'),
    review: label('review', en ? 'Review only' : 'เฉพาะสรุป'),
    ...(exitTicketRanges(doc).includes('bank') ? { bank: label('bank', en ? 'Bank only' : 'เฉพาะ Bank') } : {}),
    studentDefault: doc.documentElement.getAttribute('data-revision-student-default') === '1',
  };
}

export function exitTicketPages(doc, range = 'all') {
  if (!isExitTicketRevision(doc)) throw Error('Not an exit ticket revision');
  if (!exitTicketRanges(doc).includes(range)) throw Error('Unknown revision print range');
  const views = [...doc.querySelectorAll('[data-content-lang]')].filter(view => !view.hasAttribute('hidden'));
  // Counts in the print dialog refer to the primary edition, even while
  // the live reader shows both. A detached snapshot must still be unambiguous.
  if (views.length === 2 && doc.documentElement.dataset.hubLanguageMode === 'both'
      && !doc.documentElement.hasAttribute('data-hub-print-snapshot')) {
    const secondary = views.findIndex(view => view.dataset.contentLang === 'en');
    if (secondary !== -1) views.splice(secondary, 1);
  }
  if (views.length !== 1) throw Error('Choose exactly one revision language');
  if (doc.documentElement.getAttribute('data-exit-ticket-editions') === '1') {
    const edition = doc.body.classList.contains('answers-on') ? 'answers' : 'blank';
    const root = views[0].querySelector(`[data-revision-edition="${edition}"]`);
    if (!root) return [];
    const shared = doc.documentElement.getAttribute('data-revision-shared-ranges')?.split(/\s+/) ?? [];
    if (range !== 'all' && shared.includes(range)) {
      return [...root.querySelectorAll(`[data-revision-range="all"] .page[data-revision-zone~="${range}"]`)];
    }
    return [...root.querySelectorAll(`[data-revision-range="${range}"] .page`)];
  }
  return [...views[0].querySelectorAll('.page')].filter(page => range !== 'quiz' || !page.classList.contains('review'));
}

// Receives the sanitized, detached snapshot, never the live teaching document.
export function prepareExitTicketPrint(doc, { range = 'all', answers = false } = {}) {
  if (!doc.documentElement.hasAttribute('data-hub-print-snapshot')) throw Error('A detached print snapshot is required');
  if (!exitTicketRanges(doc).includes(range)) throw Error('Unknown revision print range');
  doc.body.classList.toggle('answers-on', Boolean(answers));
  const selected = new Set(exitTicketPages(doc, range));
  if (!selected.size) throw Error('Revision has no printable pages');
  if (doc.documentElement.getAttribute('data-exit-ticket-editions') === '1') {
    const selectedRange = [...selected][0].closest('[data-revision-range]');
    const selectedEdition = selectedRange.closest('[data-revision-edition]');
    doc.querySelectorAll('[data-revision-edition]').forEach(node => { if (node !== selectedEdition) node.remove(); });
    doc.querySelectorAll('[data-revision-range]').forEach(node => { if (node !== selectedRange) node.remove(); });
    // The selected, independently paginated range becomes the complete snapshot.
    selectedRange.dataset.revisionRange = 'all';
  }
  doc.querySelectorAll('.page').forEach(page => { if (!selected.has(page)) page.remove(); });
  doc.querySelectorAll('[data-hub-print-style]').forEach(node => node.remove());
  doc.body.classList.remove('hub-print-document', 'print-quiz-only');
  doc.body.classList.toggle('answers-on', Boolean(answers));
  if (answers) doc.querySelectorAll('.calc-workarea,.scratch').forEach(node => node.remove());
  else doc.querySelectorAll('.solution-text,.answer-key,.teacher-only,.teacher-work,.teacherkey,.answer-inline,.teacher-key').forEach(node => node.remove());
  for (const details of doc.querySelectorAll('details[data-formula-recall]')) {
    const equation = details.querySelector(':scope > [data-equation]');
    if (answers && equation) {
      details.replaceWith(equation);
    } else {
      const space = doc.createElement('div');
      space.className = 'formula-recall-space';
      space.textContent = details.querySelector('summary')?.textContent ?? '';
      details.replaceWith(space);
    }
  }
  const pages = exitTicketPages(doc);
  pages.forEach((page, index) => {
    const number = page.querySelector('[data-page-number], .footer span:last-child');
    if (number) number.textContent = `${doc.documentElement.lang === 'en' ? 'Page' : 'หน้า'} ${index + 1} / ${pages.length}`;
  });
  const style = doc.createElement('style');
  style.dataset.revisionPrintStyle = '';
  style.textContent = `
    @page { size:A4 portrait; margin:0; }
    html,body { margin:0!important; padding:0!important; background:white!important; }
    .language-view { overflow:visible!important; }
    .page { margin:0 auto!important; box-shadow:none!important; }
    @media screen { body { zoom:var(--revision-print-scale,1); } .page { outline:1px solid #ccd2db; } }
    @media print { body { zoom:1!important; } }
  `;
  doc.head.append(style);
  return pages.length;
}
