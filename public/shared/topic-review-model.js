import { languageLabel } from './language-mode.js';
import { bankChapters, bankChapterKey, bankTitlePair } from './question-bank-menu.js';
import { bankKeyPattern } from './question-bank-model.js';
import { staticBankSvgImage } from './question-bank-svg.js?v=bank-svg-2-20261026';

// Use the live published IDs; never derive a new ID from a heading or row number.
export function reviewTopics(catalog, authored, subjectId) {
  const contents = new Map((authored?.contents || []).map(item => [item.id, item]));
  const routes = authored?.routes || [];
  return (catalog?.sets || []).map(set => {
    const route = routes.find(item => item.subjectId === subjectId && item.bankKey === set.bankKey &&
      item.toolKey === 'review' && item.kind === 'content' && item.status === 'ready');
    const content = contents.get(route?.contentId);
    return { ...set, chapterKey: bankChapterKey(set), titlePair: bankTitlePair(set.title),
      source: content?.toolKind === 'html' ? content.source : null };
  });
}

export { bankChapters, bankTitlePair };

export function preferredReviewTopic(topics, preferred = []) {
  return preferred.find(key => bankKeyPattern.test(key || '') && topics.some(item => item.bankKey === key)) || '';
}

export function reviewExamNumber(value) {
  if (!['number', 'string'].includes(typeof value)) return null;
  return /^(?:[1-9]\d{0,2}|1000)$/.test(String(value ?? '')) ? Number(value) : null;
}

export function reviewContentUrl(source, siteUrl) {
  if (typeof source !== 'string' || !source.startsWith('content/') || source.includes('\\')) throw Error('Invalid review source');
  const base = new URL(siteUrl), url = new URL(source, base);
  if (url.origin !== base.origin || !url.pathname.startsWith(`${base.pathname}content/`) || url.search || url.hash) throw Error('Invalid review source');
  return url;
}

const tags = new Set('article section header footer main div span p h1 h2 h3 h4 h5 h6 b strong i em u sub sup br hr ul ol li dl dt dd table thead tbody tfoot tr th td caption blockquote pre code figure figcaption a img'.split(' '));
const discard = new Set('script style iframe frame object embed form button input select textarea link meta base audio video canvas math template'.split(' '));

// Work only on the sanitized copy. A question number is scoped to its exam
// section. Missing or repeated identifiers must never pair unrelated answers.
function questionKey(node) {
  return node.dataset.reviewQuestion || node.querySelector('h3,h4')?.textContent.trim()
    .match(/^(?:คำถาม|Question)\s+(\d+)\b/i)?.[1] || '';
}

export function reviewQuestionKeys(view) {
  const keys = unique(view.querySelectorAll('[data-review-question]'), node => {
    // Unmarked legacy practice resets on a language change, as before.
    const block = node.closest('[lang="th"],[lang="en"]');
    if (!block || !view.contains(block)) return null;
    const id = questionKey(node);
    const exam = node.closest('[data-review-exam-question]')?.dataset.reviewExamQuestion;
    return id && JSON.stringify([exam || '', id]);
  });
  return new Map([...keys].filter(([, node]) => node).map(([key, node]) => [node, key]));
}

function unique(nodes, identify) {
  const map = new Map();
  for (const node of nodes) {
    const id = identify(node);
    if (id) map.set(id, map.has(id) ? null : node);
  }
  return map;
}

function pairQuestions(th, en) {
  const questions = view => unique(view.querySelectorAll('[data-review-question]'), questionKey);
  const other = questions(en);
  for (const [key, first] of questions(th)) {
    const second = other.get(key);
    if (!first || !second) continue;
    const answer = first.querySelector('[data-review-answer]');
    const translation = second.querySelector('[data-review-answer]');
    if (!answer || !translation) continue;
    // Keep both authored prompts, tables, links and answer fragments under
    // one disclosure. Never put translated answer text in the visible prompt.
    const translatedAnswer = first.ownerDocument.createElement('div');
    translatedAnswer.lang = 'en';
    translatedAnswer.append(...translation.childNodes);
    answer.append(translatedAnswer);
    translation.remove();
    second.removeAttribute('data-review-question');
    second.lang = 'en';
    second.classList.add('review-translation');
    first.insertBefore(second, answer);
  }
}

function sectionKey(node) {
  if (node.dataset.reviewExamQuestion) return 'exam:' + node.dataset.reviewExamQuestion;
  const title = node.querySelector('h2')?.textContent.trim();
  const number = title?.match(/^(\d+)\.\s/)?.[1];
  if (number) return 'section:' + number;
  const questions = [...node.querySelectorAll('[data-review-question]')].map(questionKey);
  return questions.length && questions.every(Boolean) ? 'practice:' + questions.join(',') : '';
}

function pairReview(body) {
  const views = unique([...body.children].filter(node => node.localName === 'section'), node => node.lang);
  const th = views.get('th'), en = views.get('en');
  if (!th || !en) return;
  const sections = view => unique([...view.children].filter(node => node.localName === 'section'), sectionKey);
  const other = sections(en);
  // Keep opening material together, even when a review has an unnumbered
  // overview before the first recognized pair.
  const firstPair = [...sections(th)].find(([id, node]) => node && other.get(id));
  if (firstPair) {
    const intro = body.ownerDocument.createElement('div');
    intro.lang = 'en';
    intro.classList.add('review-translation');
    const boundary = other.get(firstPair[0]);
    while (en.firstChild && en.firstChild !== boundary) intro.append(en.firstChild);
    if (intro.childElementCount || intro.textContent.trim()) firstPair[1].before(intro);
  }
  for (const [id, first] of sections(th)) {
    const second = other.get(id);
    if (!first || !second) continue;
    pairQuestions(first, second);
    second.removeAttribute('data-review-exam-question');
    second.lang = 'en';
    second.classList.add('review-translation');
    // Place the explanation before the exercises, including in exam mode.
    const practice = [...first.children].find(node => node.hasAttribute('data-review-question'));
    first.insertBefore(second, practice || null);
  }
  // Some simple reviews have standalone numbered questions and no sections.
  if (!body.dataset.reviewQuizBank && !firstPair) pairQuestions(th, en);
}

// Review files are repository-authored HTML. Copy only reading content, so a
// future file cannot execute scripts or borrow IDs/styles from the Quiz.
export function reviewDocument(html, sourceUrl, { document: doc, Parser = DOMParser, language = 'th' }) {
  const parsed = new Parser().parseFromString(html, 'text/html');
  const source = parsed.querySelector('[data-topic-review-document]') || parsed.querySelector('main') || parsed.body;
  const target = doc.createElement('div');
  const examBank = bankKeyPattern.test(source.dataset?.reviewQuizBank || '') ? source.dataset.reviewQuizBank : '';
  if (examBank) target.dataset.reviewQuizBank = examBank;
  function copy(parent, into, locale = language) {
    const langs = new Set([...parent.children].map(node => node.dataset.contentLang || node.dataset.quizLanguage));
    for (const child of parent.childNodes) {
      if (child.nodeType === 3) { into.append(doc.createTextNode(child.textContent)); continue; }
      if (child.nodeType !== 1 || child.hasAttribute('data-no-review')) continue;
      const lang = child.dataset.contentLang || child.dataset.quizLanguage;
      if (lang && lang !== 'th' && lang !== 'en') continue;
      if (child.hasAttribute('hidden') && !child.hasAttribute('data-review-answer') && !lang) continue;
      if (lang && locale !== 'both' && lang !== locale && langs.has(locale)) continue;
      if (child.localName === 'svg') { into.append(staticBankSvgImage(child, doc)); continue; }
      if (discard.has(child.localName)) continue;
      if (!tags.has(child.localName)) { copy(child, into, lang || locale); continue; }
      const node = doc.createElement(child.localName);
      if (lang) node.lang = lang;
      if (examBank && child.localName === 'section' && reviewExamNumber(child.dataset.reviewExamQuestion)) {
        node.dataset.reviewExamQuestion = child.dataset.reviewExamQuestion;
      }
      if (child.localName === 'img' || child.localName === 'a') {
        const attribute = child.localName === 'img' ? 'src' : 'href';
        const raw = child.getAttribute(attribute);
        if (!raw) continue;
        let url;
        try { url = new URL(raw, sourceUrl); } catch { continue; }
        const base = new URL(sourceUrl);
        if (url.username || url.password || (url.protocol !== 'https:' && !(url.protocol === 'http:' && url.origin === base.origin))) continue;
        node.setAttribute(attribute, url.href);
        if (attribute === 'src') { node.alt = child.getAttribute('alt') || ''; node.loading = 'eager'; }
        else { node.target = '_blank'; node.rel = 'noopener noreferrer'; }
      }
      if (['th', 'td'].includes(child.localName)) for (const attr of ['colspan', 'rowspan']) {
        if (/^[1-9]\d?$/.test(child.getAttribute(attr) || '')) node.setAttribute(attr, child.getAttribute(attr));
      }
      if (child.hasAttribute('data-review-writing-space')) node.className = 'review-writing-space';
      for (const marker of ['data-review-question', 'data-review-blank', 'data-review-answer']) {
        if (child.hasAttribute(marker)) node.setAttribute(marker, '');
      }
      // Answers always start closed, including files whose author omitted hidden.
      if (child.hasAttribute('data-review-answer')) { node.hidden = true; node.classList.add('review-answer'); }
      if (child.dataset.reviewQuestion) node.dataset.reviewQuestion = child.dataset.reviewQuestion;
      if (child.dataset.th && child.dataset.en && !child.children.length) node.textContent = languageLabel(lang || locale, child.dataset.th, child.dataset.en);
      else copy(child, node, lang || locale);
      into.append(node);
    }
  }
  copy(source, target);
  if (language === 'both') pairReview(target);
  return target;
}
