import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { applyContentLanguage } from '../js/content-language.js';
import { buildHtmlPrintSnapshot } from '../js/html-print.js';
import { exitTicketPages } from '../js/exit-ticket-revision.js';

function reading(body, flags = '') {
  const { document } = parseHTML('<html lang="th" data-learning-html ' + flags + '><head></head><body>' + body + '</body></html>');
  Object.defineProperty(document, 'URL', { value: 'https://example.test/learning-hub/content/example.html' });
  Object.defineProperty(document, 'defaultView', { value: undefined });
  return document;
}

test('TH+EN shows both editions without flattening rich content or changing block-local labels', () => {
  const doc = reading(`<h1 data-th="เสียง" data-en="Sound"></h1>
    <main><div data-content-lang="th"><section aria-labelledby="th-topic"><span data-th="ไทย" data-en="English"></span>
      <details open><summary>สรุป</summary><table><tr><td>1</td></tr></table></details></section></div>
    <div data-content-lang="en" hidden><section aria-labelledby="en-topic"><span data-th="ไทย" data-en="English"></span>
      <a href="https://example.test"><svg></svg></a><mjx-container></mjx-container></section></div></main>
    <aside><p data-content-lang="en">Only English</p></aside>`);
  const math = doc.querySelector('mjx-container');
  const details = doc.querySelector('details');
  for (const mode of ['both', 'en', 'th', 'both']) {
    applyContentLanguage(doc, mode);
    assert.equal(doc.querySelectorAll('main [data-content-lang]:not([hidden])').length, mode === 'both' ? 2 : 1);
    assert.equal(doc.querySelector('aside p').hidden, false);
    assert.equal(doc.querySelector('mjx-container'), math);
    assert.equal(doc.querySelector('details[open]'), details);
  }
  assert.deepEqual([...doc.querySelectorAll('span')].map(n => n.textContent), ['ไทย', 'English']);
  assert.equal(doc.querySelector('h1').textContent, 'เสียง / Sound');
  assert.ok(doc.querySelector('a svg'));
  assert.equal(doc.querySelectorAll('[data-hub-language-style]').length, 1);
});

test('revision follows shared unit boundaries across unequal page counts and prints only the primary copy', () => {
  const view = (lang, keys) => '<section data-content-lang="' + lang + '">' +
    keys.map(key => '<article class="page"><p data-unit-key="' + key + '">' + lang + key + '</p></article>').join('') + '</section>';
  const doc = reading('<main>' + view('th', ['a','b','c']) + view('en', ['a','more','b','c']) + '</main>', 'data-exit-ticket-revision="1"');
  applyContentLanguage(doc, 'both');
  const order = n => Number(n.style.getPropertyValue('--hub-reading-order'));
  const pages = [...doc.querySelectorAll('.page')].sort((a,b) => order(a) - order(b));
  assert.deepEqual(pages.map(n => n.textContent), ['tha','ena','enmore','thb','enb','thc','enc']);
  assert.equal(exitTicketPages(doc).length, 3);
  const { document: copy } = parseHTML(buildHtmlPrintSnapshot(doc, 'Revision'));
  assert.equal(exitTicketPages(copy).length, 3);
  assert.equal(copy.querySelectorAll('[data-content-lang="en"]').length, 0);
  assert.equal(doc.querySelectorAll('[data-content-lang]:not([hidden])').length, 2);
  applyContentLanguage(doc, 'en');
  assert.equal(exitTicketPages(doc).length, 4);
});

test('learning-sheet slots remain under the separate learning-sheet controller', () => {
  const doc = reading('<section data-content-lang="th">ก</section><section data-content-lang="en">A</section>', 'data-learning-sheet="1"');
  applyContentLanguage(doc, 'both');
  assert.equal(doc.querySelectorAll('[data-content-lang]:not([hidden])').length, 1);
  assert.equal(doc.documentElement.dataset.hubLanguageMode, 'both');
});
