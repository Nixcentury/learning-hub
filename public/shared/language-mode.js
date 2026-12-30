// The Hub's display choice is distinct from the locale used by older
// readers, clocks, MathJax and <html lang>. No identity belongs here.
const modes = Object.freeze({
  th: Object.freeze({ languageMode: 'th', language: 'th', bilingual: false }),
  en: Object.freeze({ languageMode: 'en', language: 'en', bilingual: false }),
  both: Object.freeze({ languageMode: 'both', language: 'th', bilingual: true }),
});

export function hubLanguage(requested) {
  return requested === 'both' ? modes.both : requested === 'en' ? modes.en : modes.th;
}

export function languageLabel(mode, th, en) {
  if (!th || !en || th === en) return th || en || '';
  return mode === 'both' ? th + ' / ' + en : mode === 'en' ? en : th;
}

export function setDocumentLanguage(doc, requested) {
  const state = hubLanguage(requested);
  const root = doc.documentElement;
  // Avoid unnecessary reloads in players observing the locale.
  if (root.lang !== state.language) root.lang = state.language;
  if (root.dataset.hubLanguageMode !== state.languageMode) root.dataset.hubLanguageMode = state.languageMode;
  return state;
}
