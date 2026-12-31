import { languageLabel, setDocumentLanguage } from "../public/shared/language-mode.js";

// Change presentation only: never reload a frame or replace controls/stateful DOM.
const textSources = new WeakMap();

export function applyContentLanguage(doc, requested) {
  if (!doc?.body) return { changedText: false };
  const sheet = doc.documentElement.hasAttribute('data-learning-sheet');
  const language = requested === 'en' ? 'en' : 'th';
  if (sheet) setDocumentLanguage(doc, requested);
  else doc.documentElement.lang = language;
  // The sheet controller pairs authored blocks. Inline labels inside a
  // translated fragment keep their source language even after being moved.
  const blockMode = node => !sheet || requested !== 'both' ? language
    : node.closest('[data-hub-sheet-translation]') ? 'en'
    : node.closest('[data-content-lang]')?.dataset.contentLang || 'both';
  const label = (node, th, en) => sheet ? languageLabel(blockMode(node), th, en) : language === 'en' ? en : th;
  let changedText = false;
  const groups = new Map();
  for (const node of doc.querySelectorAll('[data-content-lang]')) {
    if (!['th', 'en'].includes(node.dataset.contentLang)) continue;
    const owner = node.parentElement;
    if (!groups.has(owner)) groups.set(owner, []);
    groups.get(owner).push(node);
  }
  for (const nodes of groups.values()) {
    // A single-language paragraph stays readable instead of disappearing.
    const selected = nodes.some(node => node.dataset.contentLang === language)
      ? language : nodes.some(node => node.dataset.contentLang === 'th') ? 'th' : 'en';
    for (const node of nodes) node.hidden = node.dataset.contentLang !== selected;
  }
  if (groups.size && !doc.querySelector('[data-hub-language-style]')) {
    const style = doc.createElement('style');
    style.dataset.hubLanguageStyle = '';
    style.textContent = '[data-content-lang][hidden] { display:none !important; }';
    doc.head.append(style);
  }
  for (const node of doc.querySelectorAll('[data-th][data-en]')) {
    if (node.closest('script, style, textarea, input, select, [contenteditable="true"]')) continue;
    const value = label(node, node.dataset.th, node.dataset.en);
    // Rich fragments use language blocks. Do not destroy buttons/canvas/diagrams.
    const prior = textSources.get(node);
    if (!prior && node.children.length) continue;
    if (prior === value) continue; // Also preserves MathJax output for unchanged text.
    if (node.textContent !== value) {
      node.textContent = value;
      changedText = true;
    }
    textSources.set(node, value);
  }
  for (const [prefix, attribute] of [['aria', 'aria-label'], ['placeholder', 'placeholder'], ['title', 'title']]) {
    for (const node of doc.querySelectorAll(`[data-${prefix}-th][data-${prefix}-en]`)) {
      node.setAttribute(attribute, label(node,
        node.getAttribute(`data-${prefix}-th`), node.getAttribute(`data-${prefix}-en`)));
    }
  }
  return { changedText };
}
