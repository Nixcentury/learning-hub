import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readMetadata } from './route-html-metadata.mjs';
import { validateLearningSheet } from '../js/learning-sheet-model.js';
import { prepareLearningSheetPrint } from '../js/learning-sheet-print.js';

const slot = (id = 'one', extra = '', answer = 'Answer') => `<span data-sheet-slot="${id}" data-sheet-label-th="ช่องหนึ่ง" data-sheet-label-en="First slot" ${extra}><span data-sheet-answer>${answer}</span></span>`;
const sheet = body => `<html data-learning-html data-learning-sheet="1"><body>${body}</body></html>`;
const check = source => validateLearningSheet(readMetadata(source).children.find(node => node.tag === 'html'));

test('authored bilingual table/paragraph/multiline sample satisfies the shared contract', async () => {
  const demo = await readFile(new URL('../public/content/samples/learning-sheet-demo.html', import.meta.url), 'utf8');
  assert.deepEqual(check(demo), []);
  assert.deepEqual(check(sheet(slot('one', '', '<strong>Rich</strong> answer'))), []);
});
test('rejects missing, duplicate and nested slots/answers with the offending ID', () => {
  for (const body of [slot() + slot(), slot('one', '', slot('two')), slot().replace('data-sheet-answer', 'data-other'), slot().replace('</span></span>', '</span><span data-sheet-answer>extra</span></span>')]) {
    assert.match(check(sheet(body)).join(), /one|two/);
  }
  assert.match(check(sheet('')).join(), /at least one slot/);
  assert.match(check(sheet(slot('Uppercase'))).join(), /slot ID/);
  assert.match(check(sheet(slot()).replace('data-learning-sheet="1"', 'data-learning-sheet="2"')).join(), /data-learning-sheet="1"/);
});
test('bilingual slots share semantic IDs but not HTML IDs', () => {
  const bilingual = (a, b) => sheet(`<div data-content-lang="th">${a}</div><div data-content-lang="en">${b}</div>`);
  assert.deepEqual(check(bilingual(slot(), slot())), []);
  assert.match(check(bilingual(slot('one'), slot('two'))).join(), /same slot ID/);
  assert.match(check(bilingual(slot('one', 'id="collision"'), slot('one', 'id="collision"'))).join(), /duplicate HTML/);
});
test('window answer toolbar is an explicit root-level choice', () => {
  const inWindow = sheet(slot()).replace('<html ', '<html data-sheet-answer-toolbar="window" ');
  assert.deepEqual(check(inWindow), []);
  assert.match(check(inWindow.replace('"window"', '"unknown"')).join(), /must be window/);
  assert.match(check(sheet(`<div data-sheet-answer-toolbar="window">${slot()}</div>`)).join(), /belongs only on html/);
});
test('keeps authoring readable and rejects unsupported interaction, groups and SVG slots', () => {
  for (const body of [slot('one', '', '<input>'), slot('one', '', '<a href="#">link</a>'), slot('one', 'data-sheet-group="g"'), `<svg>${slot()}</svg>`, slot().replace('data-sheet-answer', 'data-sheet-answer hidden')]) {
    assert.ok(check(sheet(body)).length, body);
  }
  assert.match(check(sheet(slot('one', 'data-sheet-size="huge"'))).join(), /size/);
  assert.match(check(sheet(slot('one', 'data-th="replacement"'))).join(), /text-replacement/);
  assert.match(check(sheet(slot().replace('data-sheet-answer', 'data-sheet-answer data-sheet-placeholder'))).join(), /separate elements/);
});
test('sheet print requires an explicit edition; regular reading documents are unaffected', () => {
  const source = { documentElement: { hasAttribute: () => true } };
  assert.throws(() => prepareLearningSheetPrint(source, 'screen'), /Choose blank or answers/);
  assert.doesNotThrow(() => prepareLearningSheetPrint({ documentElement: { hasAttribute: () => false } }));
});

test('preset writing areas do not inherit long solutions; other sheets and answer editions retain their geometry', async () => {
  const { parseHTML } = await import('linkedom');
  for (const preset of [false, true]) for (const edition of ['blank', 'answers']) {
    const { document } = parseHTML(sheet(`<div data-print-keep-blank>${slot('one', 'style="--sheet-print-height:55mm"', '<p>Long worked solution</p>')}</div>`));
    if (preset) document.documentElement.dataset.printBlankSizing = 'preset';
    const area = document.querySelector('[data-sheet-slot]');
    const answer = document.querySelector('[data-sheet-answer]');
    area.getBoundingClientRect = () => ({ width: 600, height: 750 });
    answer.getBoundingClientRect = () => ({ width: 600, height: 750 });
    prepareLearningSheetPrint(document, edition);
    assert.equal(area.style.getPropertyValue('--sheet-print-height'), '55mm');
    assert.equal(area.style.getPropertyValue('min-block-size'), preset && edition === 'blank'
      ? 'var(--sheet-print-height,var(--sheet-height,1.8em))' : '750px');
    assert.equal(document.querySelector('[data-sheet-answer]') !== null, edition === 'answers');
    assert.equal(area.textContent.includes('Long worked solution'), edition === 'answers');
    assert.equal(area.parentElement.hasAttribute('data-print-keep'), edition === 'blank');
  }
});

test('interference calculations: all 12 printed self-check answers survive either edition without exposing blank-edition workings',async()=>{
  const {parseHTML}=await import('linkedom');
  const {buildHtmlPrintSnapshot}=await import('../js/html-print.js');
  const {applyContentLanguage}=await import('../js/content-language.js');
  const file='content/physics/interference-9-4-3-basic-calculations-learning-sheet.html';
  const html=await readFile(new URL('../public/'+file,import.meta.url),'utf8');
  for(const lang of ['th','en'])for(const edition of ['blank','answers']){
    const {document:source}=parseHTML(html);
    Object.defineProperty(source,'URL',{value:'https://example.test/learning-hub/'+file});
    Object.defineProperty(source,'defaultView',{value:undefined});
    applyContentLanguage(source,lang);
    const {document:copy}=parseHTML(buildHtmlPrintSnapshot(source,'Interference self-check'));
    for(const el of copy.querySelectorAll('[data-sheet-slot],[data-sheet-answer]'))el.getBoundingClientRect=()=>({width:600,height:150});
    prepareLearningSheetPrint(copy,edition);
    assert.equal(copy.querySelectorAll('.calc-problem').length,12);
    assert.equal(copy.querySelectorAll('[data-print-check-answer]').length,12);
    assert.equal(copy.querySelectorAll('[data-sheet-answer]').length,edition==='blank'?0:12);
    assert.equal(copy.querySelectorAll('[data-sheet-blank-area]').length,edition==='blank'?12:0);
    for(const p of copy.querySelectorAll('.calc-problem')){
      assert.ok(p.querySelector(':scope>[data-print-check-answer]'));
      assert.equal(p.querySelectorAll('[data-print-check-answer] [data-sheet-answer]').length,0);
    }
    assert.match(copy.querySelector('[data-print-check-answer="1"]').textContent,/8\.0/);
    assert.match(copy.querySelector('[data-print-check-answer="4"]').textContent,lang==='th'?/บัพ/:/node/);
    assert.match(copy.querySelector('[data-print-check-answer="6"]').textContent,/90/);
    assert.equal(source.querySelectorAll('[data-sheet-answer]').length,24,'printing must preserve live answers');
  }
});

test('interference calculations: replace only Q7 with line counting and retain 12 questions',async()=>{
  const {parseHTML}=await import('linkedom');
  const path='../public/content/physics/interference-9-4-3-basic-calculations-learning-sheet.html';
  const {document:current}=parseHTML(await readFile(new URL(path,import.meta.url),'utf8'));
  const {document:before}=parseHTML(await readFile(new URL('../docs/learning-sheet/preparation/physics-interference-9-4-3/basic-calculations-before-count-lines.html',import.meta.url),'utf8'));
  for(const lang of ['th','en']){
    const a=before.querySelector(`[data-content-lang="${lang}"]`).querySelectorAll('.calc-problem');
    const b=current.querySelector(`[data-content-lang="${lang}"]`).querySelectorAll('.calc-problem');
    assert.equal(b.length,12);
    for(let i=0;i<12;i++)if(i!==6)assert.equal(b[i].outerHTML,a[i].outerHTML,`${lang} Question ${i+1} remains unchanged`);
    assert.ok(b[6].querySelector('[data-sheet-slot="count-node-antinode-lines"]'));
    assert.match(b[6].querySelector('[data-print-check-answer]').textContent,/5.*4/);
    assert.match(b[6].querySelector('[data-sheet-answer]').textContent,/2\.4/);
    assert.match(b[6].querySelector('[data-sheet-answer]').textContent,/2\.9/);
    assert.ok(b[11].querySelector('[data-sheet-slot="geometry-sound"]'));
  }
  // Enumerate allowed orders from the physical path-difference bound.
  const orders=Array.from({length:10},(_,m)=>m);
  const antinodes=orders.filter(m=>m*10<=24),nodes=orders.filter(m=>m>=1&&(m-.5)*10<=24);
  assert.deepEqual(antinodes,[0,1,2]);assert.deepEqual(nodes,[1,2]);
  assert.equal(1+2*(antinodes.length-1),5);assert.equal(2*nodes.length,4);
});

test('Bohr calculations: 14 paired questions retain printed final answers without leaking blank-edition workings', async () => {
  const { parseHTML } = await import('linkedom');
  const { buildHtmlPrintSnapshot } = await import('../js/html-print.js');
  const { applyContentLanguage } = await import('../js/content-language.js');
  const file = 'content/physics/ipst/atomic-physics/19-1-2-basic-calculations-learning-sheet.html';
  const html = await readFile(new URL('../public/' + file, import.meta.url), 'utf8');
  assert.deepEqual(check(html), []);
  const { document } = parseHTML(html);
  const keys = lang => [...document.querySelectorAll(`[data-content-lang="${lang}"] [data-sheet-slot]`)].map(node => node.dataset.sheetSlot);
  assert.equal(keys('th').length, 14);
  assert.deepEqual(keys('th'), keys('en'));
  for (const lang of ['th', 'en']) for (const edition of ['blank', 'answers']) {
    const { document: source } = parseHTML(html);
    Object.defineProperty(source, 'URL', { value: 'https://example.test/learning-hub/' + file });
    Object.defineProperty(source, 'defaultView', { value: undefined });
    applyContentLanguage(source, lang);
    const { document: copy } = parseHTML(buildHtmlPrintSnapshot(source, 'Bohr self-check'));
    for (const node of copy.querySelectorAll('[data-sheet-slot],[data-sheet-answer]')) node.getBoundingClientRect = () => ({ width: 600, height: 150 });
    prepareLearningSheetPrint(copy, edition);
    assert.equal(copy.querySelectorAll('.calc-problem').length, 14);
    assert.equal(copy.querySelectorAll('[data-print-check-answer]').length, 14);
    assert.equal(copy.querySelectorAll('[data-sheet-answer]').length, edition === 'blank' ? 0 : 14);
    assert.equal(copy.querySelectorAll('[data-sheet-blank-area]').length, edition === 'blank' ? 14 : 0);
    assert.equal(copy.querySelectorAll(`[data-content-lang="${lang === 'th' ? 'en' : 'th'}"]`).length, 0);
    assert.equal(copy.querySelectorAll('.calc-student-info').length, 1);
    for (const [i, problem] of [...copy.querySelectorAll('.calc-problem')].entries()) {
      const finalAnswer = problem.querySelector('[data-print-check-answer]');
      assert.equal(finalAnswer.dataset.printCheckAnswer, String(i + 1));
      assert.equal(finalAnswer.nextElementSibling.hasAttribute('data-sheet-slot'), true);
    }
    assert.equal(source.querySelectorAll('[data-sheet-answer]').length, 28, 'Print must not mutate the reading document');
  }
});

test('equilibrium calculations: preserve six questions, figures and workings while printing short answers in both editions',async()=>{
  const {parseHTML}=await import('linkedom');
  const {buildHtmlPrintSnapshot}=await import('../js/html-print.js');
  const {applyContentLanguage}=await import('../js/content-language.js');
  const file='content/physics/ipst/equilibrium/4-3-basic-calculations-learning-sheet.html';
  const html=await readFile(new URL('../public/'+file,import.meta.url),'utf8');
  const {document:before}=parseHTML(await readFile(new URL('../docs/learning-sheet/preparation/physics-translational-equilibrium-4-3/basic-calculations-before-print-self-check.html',import.meta.url),'utf8'));
  for(const lang of ['th','en'])for(const edition of ['blank','answers']){
    const {document:source}=parseHTML(html);
    const oldProblems=before.querySelector(`[data-content-lang="${lang}"]`).querySelectorAll('.calc-problem');
    const problems=source.querySelector(`[data-content-lang="${lang}"]`).querySelectorAll('.calc-problem');
    assert.equal(problems.length,6);
    for(let i=0;i<6;i++){
      const copy=problems[i].cloneNode(true);
      copy.removeAttribute('data-print-keep-blank');
      copy.querySelector('[data-print-check-answer]').remove();
      const caption=copy.querySelector('.given-figure-caption');
      caption.replaceWith(caption.textContent);
      // Print-only answers share the existing diagram caption; original content is retained.
      assert.equal(copy.outerHTML.replace(/>\s+</g,'><'),oldProblems[i].outerHTML.replace(/>\s+</g,'><'));
    }
    Object.defineProperty(source,'URL',{value:'https://example.test/learning-hub/'+file});
    Object.defineProperty(source,'defaultView',{value:undefined});
    applyContentLanguage(source,lang);
    const {document:copy}=parseHTML(buildHtmlPrintSnapshot(source,'Equilibrium self-check'));
    for(const el of copy.querySelectorAll('[data-sheet-slot],[data-sheet-answer]'))el.getBoundingClientRect=()=>({width:600,height:150});
    prepareLearningSheetPrint(copy,edition);
    assert.equal(copy.querySelectorAll('[data-print-check-answer]').length,6);
    assert.equal(copy.querySelectorAll('[data-sheet-answer]').length,edition==='blank'?0:6);
    assert.equal(copy.querySelectorAll('[data-sheet-blank-area]').length,edition==='blank'?6:0);
    for(const p of copy.querySelectorAll('.calc-problem')){
      const key=p.querySelector('[data-print-check-answer]');
      assert.ok(key);
      assert.equal(key.closest('[data-sheet-slot]'),null);
      assert.match(key.textContent,lang==='th'?/คำตอบตรวจตนเอง:/:/Self-check answer:/);
    }
    const key=n=>copy.querySelector(`[data-print-check-answer="${n}"]`).textContent;
    assert.match(key(1),/240/); assert.match(key(2),/36\.9.*50\.0/);
    assert.match(key(3),/10.*17\.3/); assert.match(key(4),/8\.66.*15.*0\.577/);
    assert.match(key(5),/17\.3.*10.*13\.9/); assert.match(key(6),/15.*25/);
    assert.equal(source.querySelectorAll('[data-sheet-answer]').length,12,'printing preserves live full workings');
  }
});

test('6.1 uses one problem and answer area per pair and restores the original English nodes', async () => {
  const { parseHTML } = await import('linkedom');
  const { pairLearningSheet } = await import('../js/bilingual-sheet.js');
  const { applyContentLanguage } = await import('../js/content-language.js');
  const { buildHtmlPrintSnapshot } = await import('../js/html-print.js');
  const { findGuideTarget } = await import('../js/learning-guide-model.js');
  const file = 'content/physics/ipst/momentum/6-1-understanding.html';
  const { document: doc } = parseHTML(await readFile(new URL('../public/' + file, import.meta.url), 'utf8'));
  Object.defineProperty(doc, 'URL', { value: 'https://example.test/' + file });
  Object.defineProperty(doc, 'defaultView', { value: undefined });
  applyContentLanguage(doc, 'both');
  const th = doc.querySelector('[data-content-lang="th"]');
  const en = doc.querySelector('[data-content-lang="en"]');
  const original = en.innerHTML;
  const english = en.querySelector('[data-sheet-answer] p');
  for (let round = 0; round < 2; round++) {
    const restore = pairLearningSheet(doc);
    const first = th.querySelector('[data-problem="1"]');
    assert.equal(th.querySelectorAll('[data-sheet-slot]').length, 4);
    assert.match(first.querySelector('.practice-prompt').textContent, /อนุภาค.*Two particles/s);
    assert.equal(first.querySelectorAll('.prompt strong').length, 1);
    assert.equal(first.querySelector('[data-sheet-answer] [lang="en"] p'), english);
    assert.equal(findGuideTarget(doc, { kind: 'slot', key: 'momentum-1' }, 'both'), first.querySelector('[data-sheet-slot]'));
    const print = parseHTML(buildHtmlPrintSnapshot(doc, 'Momentum')).document;
    assert.equal(print.querySelectorAll('[data-sheet-slot]').length, 4);
    assert.equal(print.querySelector('[data-hub-sheet-translation]'), null);
    assert.doesNotMatch(print.body.textContent, /Two particles/);
    restore();
    assert.equal(en.innerHTML, original);
    assert.equal(en.querySelector('[data-sheet-answer] p'), english);
  }
});

test('sheet pairing checks problem and slot identities before moving any content', async () => {
  const { parseHTML } = await import('linkedom');
  const { pairLearningSheet } = await import('../js/bilingual-sheet.js');
  const view = (language, id, key) => `<main data-content-lang="${language}"><article data-problem="${id}"><p>${language}</p>${slot(key)}</article></main>`;
  for (const en of [view('en', 2, 'one'), view('en', 1, 'two')]) {
    const { document: doc } = parseHTML(sheet(view('th', 1, 'one') + en));
    const original = doc.body.innerHTML;
    assert.equal(pairLearningSheet(doc), null);
    assert.equal(doc.body.innerHTML, original);
  }
});
