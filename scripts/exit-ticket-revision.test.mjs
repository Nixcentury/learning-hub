import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { parseHTML } from 'linkedom';
import { applyContentLanguage } from '../js/content-language.js';
import { buildHtmlPrintSnapshot } from '../js/html-print.js';
import { isExitTicketRevision, exitTicketPages, exitTicketRanges, prepareExitTicketPrint } from '../js/exit-ticket-revision.js';

test('2.7: passage banks, six-page notes and eight recall questions in both languages', async () => {
  const base = new URL('../public/content/chemistry/atomic-properties/', import.meta.url);
  const load = async name => parseHTML(await readFile(new URL(name, base), 'utf8')).document;
  const note = await load('2-7-classroom-note-v1-1.html');
  const exit = await load('2-7-exit-ticket-revision-v1-2.html');
  const menu = parseHTML(await readFile(new URL('../public/content/bank/chemistry/b-a76ce47d04005d3231f6a440.html', import.meta.url), 'utf8')).document;
  assert.equal(menu.querySelector('[data-tool-key="exit-ticket-revision"]').getAttribute('href'),
    '../../chemistry/atomic-properties/2-7-exit-ticket-revision-v1-2.html');
  assert.equal(exit.documentElement.dataset.contentRevision, '1.2');
  Object.defineProperty(exit, 'URL', { value: 'https://example.test/learning-hub/content/chemistry/atomic-properties/2-7-exit-ticket-revision-v1-2.html' });
  Object.defineProperty(exit, 'defaultView', { value: undefined });
  // Compare the underlying note blocks and method steps across the physical page breaks.
  const noteContent = view => [...view.querySelectorAll('.shared-note')].flatMap(section =>
    [...section.children].filter(block => !block.matches('h2')).flatMap(block => {
      if (!block.matches('.worked')) return [block.outerHTML];
      const title = block.hasAttribute('data-worked-continuation') ? [] : [block.querySelector('h3').outerHTML];
      const method = block.querySelector('.note-task');
      return [...title, ...[...method.children].flatMap(step =>
        step.matches('.note-answer') ? [...step.children].map(p => p.outerHTML) : [step.outerHTML])];
    }));
  const mathAssets = new Set();
  for (const lang of ['th', 'en']) {
    const view = (doc, edition) => doc.querySelector(
      '[data-content-lang="' + lang + '"] [data-revision-edition="' + edition + '"] [data-revision-range="all"]',
    );
    const canonical = noteContent(view(note, 'answers'));
    applyContentLanguage(exit, lang);
    for (const edition of ['blank', 'answers']) {
      const handout = view(exit, edition);
      const pages = [...handout.querySelectorAll('.page')];
      const practicePages = edition === 'blank' ? 6 : 7;
      assert.deepEqual(pages.map(page => page.querySelector('.page-body > section').className),
        [...Array(practicePages).fill('practice'), ...Array(6).fill('shared-note'), 'practice']);
      assert.equal(pages[0].querySelector('[data-practice-key]').dataset.practiceKey, 'cloze');
      assert.equal(pages.at(-1).querySelector('[data-practice-key]').dataset.practiceKey, 'recall');
      assert.deepEqual(noteContent(handout), canonical);
      assert.equal(handout.querySelectorAll('[data-worked-continuation]').length, 1);
      const answered = edition === 'answers';
      const cloze = handout.querySelector('[data-practice-key="cloze"]');
      for (const [id, wordChoices, codes] of [
        ['A', 6, ['W5', 'W6', 'S3', 'W4', 'W1']],
        ['B', 3, ['W2', 'S3']],
      ]) {
        const article = cloze.querySelector('[data-passage="' + id + '"]');
        assert.deepEqual([...article.querySelectorAll('.choice-bank h4')].map(heading => heading.textContent),
          ['Word Bank', 'Sentence Bank']);
        assert.deepEqual([...article.querySelectorAll('.choice-bank ul')].map(bank => bank.children.length),
          [wordChoices, 3]);
        const slots = [...article.querySelectorAll('.blank-num')].map(slot => slot.textContent);
        assert.deepEqual(slots, codes.map((code, i) => id + (i + 1) + (answered ? ' · ' + code : '')));
      }
      assert.equal(cloze.querySelectorAll('.cloze-calculation .teacher-key').length, answered ? 1 : 0);
      assert.equal(handout.querySelectorAll('.response-space').length, answered ? 0 : 27);
      assert.equal(handout.querySelectorAll('.teacher-key').length, answered ? 27 : 0);
      const recall = handout.querySelector('[data-practice-key="recall"]');
      assert.deepEqual([...recall.querySelectorAll('[data-recall-key]')].map(item => +item.dataset.recallKey),
        [1, 2, 3, 4, 5, 6, 7, 8]);
      const recallCells = [...recall.querySelectorAll('.recall-table td')].map(cell => cell.textContent);
      assert.deepEqual(recallCells.map(Boolean), Array(16).fill(answered));
      if (answered) {
        assert.deepEqual(recallCells.filter((_, index) => index % 4 !== 0),
          ['+2e', '−4', '−2', '−e', '0', '+1', '+e', '0', '−1', '0', '0', '0']);
      }
      for (const [range, count] of [['all', practicePages + 7], ['quiz', practicePages + 1], ['review', 6]]) {
        const { document: copy } = parseHTML(buildHtmlPrintSnapshot(exit, '2.7 revision'));
        assert.equal(prepareExitTicketPrint(copy, { range, answers: answered }), count);
        assert.equal(copy.querySelectorAll('.page .identity').length, 1);
      }
      assert.equal(handout.querySelectorAll('.math-line:not(:has(img.math-svg)), .equation:not(:has(img.math-svg))').length, 0);
      const tex = [...handout.querySelectorAll('[data-tex]')].map(n => n.dataset.tex).join(' ');
      assert.match(tex, /\\frac\{m_t\}\{m_0\}/);
      assert.match(tex, /\{\}\^\{24\}_\{11\}\\mathrm\{Na\} \\rightarrow \{\}\^\{24\}_\{12\}\\mathrm\{Mg\}/);
      for (const img of handout.querySelectorAll('.math-svg')) mathAssets.add(img.getAttribute('src'));
    }
  }
  await Promise.all([...mathAssets].map(async src => {
    assert.match(src, /^assets\/2-7-radioactive\/math\/[0-9a-f]+\.svg$/);
    assert.match(await readFile(new URL(src, base), 'utf8'), /^<svg [^>]*\bviewBox=/);
  }));
});

test('4.3 revision: corrected self-study content and all 12 independent exports',async()=>{
  const path='content/physics/ipst/equilibrium/4-3-exit-ticket-revision.html';
  const {document:source}=parseHTML(await readFile(new URL('../public/'+path,import.meta.url),'utf8'));
  Object.defineProperty(source,'URL',{value:'https://example.test/learning-hub/'+path});
  Object.defineProperty(source,'defaultView',{value:undefined});
  assert.equal(source.documentElement.dataset.contentRevision,'1.4');
  assert.deepEqual(exitTicketRanges(source),['all','quiz','review']);
  assert.equal(source.querySelectorAll('script,template,iframe,form,button,input,select,[data-sheet-slot],[data-learning-activity-content]').length,0);
  const {document:menu}=parseHTML(await readFile(new URL('../public/content/bank/physics/b-d52412f9e1c700d9a5223472.html',import.meta.url),'utf8'));
  assert.equal(menu.querySelector('nav').dataset.routeSlug,'translational-equilibrium');
  const links=[...menu.querySelectorAll('a')];
  assert.deepEqual(links.map(a=>a.dataset.toolKey),['learning-sheet','quiz-set-1','quiz-set-2','simulation','basic-calculations','exit-ticket-revision']);
  assert.equal(links.at(-1).dataset.contentId,'physics-ipst-equilibrium-4-3-exit-ticket-revision');
  assert.equal(links.at(-1).dataset.toolKind,'html');
  assert.equal(links.at(-1).dataset.th,'exit ticket revision');
  for(const lang of ['th','en'])for(const answers of [false,true])for(const range of ['all','quiz','review']){
    applyContentLanguage(source,lang);source.body.classList.toggle('answers-on',!answers);
    const before=source.documentElement.outerHTML;
    const {document:copy}=parseHTML(buildHtmlPrintSnapshot(source,'4.3 revision'));
    const counts=lang==='th'?[15,9,6]:answers?[16,9,7]:[18,11,7];
    const count=prepareExitTicketPrint(copy,{range,answers});
    assert.equal(count,counts[['all','quiz','review'].indexOf(range)]);
    assert.equal(copy.querySelectorAll('.unit').length,{all:33,quiz:13,review:20}[range]);
    assert.equal(new Set([...copy.querySelectorAll('.unit')].map(u=>u.dataset.unitKey)).size,copy.querySelectorAll('.unit').length);
    const quiz=range!=='review',review=range!=='quiz';
    assert.equal(copy.querySelectorAll('.question').length,quiz?10:0);
    assert.equal(copy.querySelectorAll('.blank').length,quiz?7:0);
    assert.equal(copy.querySelectorAll('.recall-card').length,quiz?8:0);
    assert.equal(copy.querySelectorAll('.response-space').length,!answers&&quiz?38:0);
    assert.equal(copy.querySelectorAll('.answer-inline,.teacher-key').length,answers&&quiz?25:0);
    assert.equal(copy.querySelectorAll('.qa-fbd').length,answers&&quiz?3:0);
    assert.equal(copy.querySelectorAll('.unit[data-kind="review"] .response-space,.unit[data-kind="review"] .recall-card').length,0);
    assert.equal(copy.querySelectorAll('merror,[data-mjx-error]').length,0);
    if(answers&&quiz){
      const q1=copy.querySelector('.question[data-unit-key="2"]');
      assert.ok([...q1.querySelectorAll('[data-tex]')].some(n=>n.dataset.tex.includes('\\sqrt{(6\\,\\mathrm N)^2+(8\\,\\mathrm N)^2}')));
      const q10=copy.querySelector('.question[data-unit-key="11"]');
      assert.match(q10.textContent,lang==='th'?/เชือกช่วงที่ดึง A ขนานพื้นเอียง/:/rope segment acting on A is parallel to the incline/);
    }
    if(review){
      const reading=copy.querySelector('[data-unit-key="18"]');
      assert.ok([...reading.querySelectorAll('[data-tex]')].some(n=>n.dataset.tex==='F_x=F\\cos\\theta,\\qquad F_y=F\\sin\\theta'));
      assert.match(reading.textContent,/120°/);
      assert.match(copy.querySelector('[data-unit-key="19"]').textContent,/4\.2/);
      assert.doesNotMatch(copy.querySelector('[data-unit-key="19"]').textContent,/4\.1/);
      assert.match(copy.querySelector('[data-unit-key="24"]').textContent,lang==='th'?/เชือกเบาดึง A (ใน)?แนวราบ/:/rope pulls A horizontally/);
      assert.doesNotMatch(copy.querySelector('[data-unit-key="26"]').textContent,/90 N|37°/);
      assert.doesNotMatch(copy.querySelector('[data-unit-key="28"]').textContent,/60 N|37°/);
    }
    for(const img of copy.querySelectorAll('img')){
      assert.match(img.getAttribute('src'),/\/assets\/4-3\/exit-ticket\/[a-f0-9]+\.(jpg|png)$/);
      assert.ok(+img.getAttribute('width')>0&&+img.getAttribute('height')>0);
    }
    assert.equal(source.documentElement.outerHTML,before);
  }
});

test('4.3: worked diagrams agree with the force balances; Recall asks for facts',async()=>{
  const {document:doc}=parseHTML(await readFile(new URL('../public/content/physics/ipst/equilibrium/4-3-exit-ticket-revision.html',import.meta.url),'utf8'));
  const sum=nodes=>nodes.reduce((v,n)=>[v[0]+Number(n.dataset.dx),v[1]+Number(n.dataset.dy)],[0,0]);
  const zero=v=>v.forEach(x=>assert.ok(Math.abs(x)<1e-4,'illustrated equilibrium must have zero vector sum'));
  for(const lang of ['th','en']){
    const view=doc.querySelector(`[data-content-lang="${lang}"] [data-revision-edition="blank"] [data-revision-range="all"]`);
    const diagrams=[...view.querySelectorAll('.worked-diagram')];
    assert.deepEqual(diagrams.map(x=>x.dataset.workedDiagram),['equilibrant','symmetric','two-bodies','incline','push']);
    const byId=id=>diagrams.find(x=>x.dataset.workedDiagram===id);
    const forces=id=>[...byId(id).querySelectorAll('[data-vector-kind="force"]')];
    zero(sum(forces('symmetric')));
    const pulley=forces('two-bodies');zero(sum(pulley.slice(0,4)));zero(sum(pulley.slice(4)));
    zero(sum(forces('incline')));
    const push=forces('push');zero(sum(push.slice(0,4)));
    const components=[...byId('push').querySelectorAll('[data-vector-kind="component"]')];
    assert.deepEqual(sum(components),[Number(push[4].dataset.dx),Number(push[4].dataset.dy)]);
    assert.match(byId('push').textContent,/Fy = -15 N/);
    zero(sum([...byId('equilibrant').querySelectorAll('[data-vector-kind="resultant"],[data-vector-kind="equilibrant"]')]));
    for(const unit of view.querySelectorAll('.unit[data-worked-visual]:not([data-worked-visual="incline"])')){
      assert.equal(unit.querySelectorAll('.worked-step').length,4);
      const tex=[...unit.querySelectorAll('[data-tex]')].map(n=>n.dataset.tex).join(' ');
      assert.match(tex,/\\sum F_(x|\{x)/);assert.match(tex,/\\sum F_(y|\{y)/);
      assert.match(tex,/0/);
    }
    const cards=[...view.querySelectorAll('.recall-card')];
    assert.equal(cards.length,8);assert.ok(cards.every(c=>c.dataset.recallType==='fact'));
    assert.doesNotMatch(cards.map(c=>c.querySelector('h3').textContent).join(' '),/เหตุใด|เพราะอะไร|\bwhy\b/i);
    assert.equal(cards.reduce((n,c)=>n+c.querySelectorAll('.response-space').length,0),8);
    assert.equal(view.querySelectorAll('.unit[data-kind="review"] .recall-card').length,0);
  }
});

const topics = [
  ['2-1','b-6622c75196960aae9364b231','atomic-models',4,2],
  ['2-2','b-c70956de38c1560a16651221','subatomic-particles-and-isotopes',4,2],
  ['2-3','b-1746fd491b0ecff31033ada1','electron-configurations',4,2],
  ['2-4','b-5e9670f48386783fee660857','periodic-table-main-group',10,3],
  ['10-1','b-415092278077d3c2c4fb13b9','acid-base-theories',6,3,'ipst/acid-base','learning-sheet'],
  ['10-2','b-5e60aad52e28d90a4d818b29','conjugate-acid-base-pairs',7,3,'ipst/acid-base','learning-sheet'],
];
const directory = new URL('../public/content/chemistry/', import.meta.url);
async function documentFor(topic) {
  const folder=topics.find(row=>row[0]===topic)?.[5] || 'atomic-properties';
  const name = `${folder}/${topic}-exit-ticket-revision.html`;
  const { document } = parseHTML(await readFile(new URL(name,directory),'utf8'));
  Object.defineProperty(document,'URL',{value:`https://example.test/learning-hub/content/chemistry/${name}`});
  Object.defineProperty(document,'defaultView',{value:undefined});
  return document;
}

for (const [topic, bankKey, slug, allCount, quizCount, folder='atomic-properties', existing='review'] of topics) {
  test(`${topic}: correct topic menu appends one ungraded revision after the existing review`, async () => {
    const { document } = parseHTML(await readFile(new URL(`../public/content/bank/chemistry/${bankKey}.html`,import.meta.url),'utf8'));
    const nav = document.querySelector('[data-learning-menu]');
    assert.equal(nav.dataset.topicId,bankKey); assert.equal(nav.dataset.routeSlug,slug);
    const links = [...nav.querySelectorAll('a')], revision=links.at(-1);
    assert.equal(links.filter(a=>a.dataset.toolKey==='exit-ticket-revision').length,1);
    assert.equal(links[0].dataset.toolKey,existing);
    assert.equal(revision.dataset.contentId,`chemistry-${slug}-exit-ticket-revision`);
    assert.equal(revision.dataset.toolKind,'html');
    assert.equal(revision.dataset.th,'exit ticket revision');
    assert.equal(revision.dataset.en,'exit ticket revision');
    assert.equal(revision.getAttribute('href'),`../../chemistry/${folder}/${topic}-exit-ticket-revision.html`);
  });
  test(`${topic}: both languages, both print ranges and editions preserve the approved pages`, async () => {
    const source=await documentFor(topic);
    assert.ok(isExitTicketRevision(source));
    assert.equal(source.querySelectorAll('script,iframe,form,button,select,input').length,0);
    assert.equal(source.querySelectorAll('[data-learning-activity-content],[data-sheet-slot]').length,0);
    for (const language of ['th','en']) {
      applyContentLanguage(source,language);
      assert.equal(exitTicketPages(source).length,allCount);
      assert.equal(exitTicketPages(source,'quiz').length,quizCount);
      const view=source.querySelector(`[data-content-lang="${language}"]`);
      assert.equal(view.querySelectorAll('.blank').length,10);
      assert.equal(view.querySelectorAll('.calc-item,.qbox').length,3);
      for (const range of ['all','quiz']) for (const answers of [false,true]) {
        source.body.classList.add('answers-on'); // printing a student copy must not change teaching state
        const before=source.documentElement.outerHTML;
        const { document:copy } = parseHTML(buildHtmlPrintSnapshot(source,'Revision'));
        const count=prepareExitTicketPrint(copy,{range,answers});
        assert.equal(count,range==='all'?allCount:quizCount);
        assert.equal(copy.querySelectorAll('[data-content-lang]').length,1);
        assert.equal(copy.documentElement.lang,language);
        assert.equal(copy.body.classList.contains('answers-on'),answers);
        assert.equal(copy.querySelectorAll('[data-hub-print-style]').length,0,'generic reflow styles would change authored A4 geometry');
        assert.equal(copy.querySelectorAll('.hub-print-page').length,0);
        const answerSelector='.solution-text,.answer-key,.teacher-only,.teacher-work,.teacherkey';
        if(answers) assert.ok(copy.querySelectorAll(answerSelector).length>0);
        else assert.equal(copy.querySelectorAll(answerSelector).length,0,'student export must remove answer DOM');
        if(range==='quiz') assert.equal(copy.querySelectorAll('.page.review').length,0);
        assert.match(copy.querySelector('.footer span:last-child').textContent,new RegExp(`1 / ${count}$`));
        for(const img of copy.querySelectorAll('img')) assert.ok(img.getAttribute('src').startsWith(new URL('assets/',source.URL).href));
        assert.equal(source.documentElement.outerHTML,before,'printing must not mutate the live revision');
      }
    }
  });
}

test('ordinary documents do not opt in; snapshots require an explicit language and valid range', async () => {
  const {document:ordinary}=parseHTML('<html data-learning-html><body></body></html>');
  assert.equal(isExitTicketRevision(ordinary),false);
  assert.throws(()=>exitTicketPages(ordinary));
  const source=await documentFor('2-1');
  assert.throws(()=>prepareExitTicketPrint(source),/detached/);
  const {document:copy}=parseHTML(buildHtmlPrintSnapshot(source,'Revision'));
  assert.throws(()=>prepareExitTicketPrint(copy,{range:'unknown'}),/range/);
  source.querySelector('[data-content-lang="en"]').removeAttribute('hidden');
  assert.throws(()=>exitTicketPages(source),/exactly one/);
});

test('acid-base revisions retain correct word-bank keys and content QA corrections', async () => {
  for(const topic of ['10-1','10-2']) {
    const source=await documentFor(topic);
    for(const language of ['th','en']) {
      const view=source.querySelector(`[data-content-lang="${language}"]`);
      const banks=[...view.querySelectorAll('.bank-box')];
      assert.equal(banks.length,2);
      for(const [index,bank] of banks.entries()) {
        const options=[...bank.querySelectorAll('.bank-item')].map(item=>item.textContent.replace(/^\s*\d+\.?\s*/,'').trim());
        assert.equal(options.length,25);
        const letter=index===0?'A':'B';
        const blanks=[...view.querySelectorAll('.blank')].filter(blank=>blank.dataset.answer.startsWith(letter));
        assert.equal(blanks.length,5);
        assert.equal(new Set(blanks.map(blank=>blank.dataset.answer)).size,5);
        for(const blank of blanks) {
          const answer=blank.querySelector('.solution-text').textContent.replace(/\s*\[[AB]\d{2}\]$/,'').trim();
          assert.equal(answer,options[Number(blank.dataset.answer.slice(1))-1]);
        }
      }
      if(language==='en') assert.doesNotMatch(view.textContent,/[\u0E00-\u0E7F]/u);
    }
  }
  const theories=await documentFor('10-1'),pairs=await documentFor('10-2');
  assert.match(theories.body.textContent,/Ca\(OH\)₂\(s\) ⇌ Ca²⁺\(aq\) \+ 2OH⁻\(aq\)/);
  assert.match(theories.body.textContent,/dissolved portion is a strong base/);
  assert.match(pairs.body.textContent,/H₃O⁺ is the acid and F⁻ the base/);
  assert.doesNotMatch(pairs.body.textContent,/ทั้งสองไอออน|reverses the acid\/base roles/);
  assert.equal(pairs.querySelector('[data-content-lang="en"]').querySelectorAll('img').length,2);
});

test('content QA corrections are present in the imported versions', async () => {
  const a=await documentFor('2-1'),b=await documentFor('2-2'),c=await documentFor('2-3'),d=await documentFor('2-4');
  assert.match(a.body.textContent,/656\.52.*657/s);
  assert.match(b.body.textContent,/5\.49 × 10⁻⁴ u/);
  assert.match(c.body.textContent,/theoretical capacity is 50/);
  assert.match(d.body.textContent,/Pauling electronegativity in bonds/);
  assert.match(d.body.textContent,/Mg 1\.20 < Al 1\.22/);
});

async function physicsRevision() {
  const path='content/physics/ipst/atomic-physics/19-1-1-exit-ticket-revision.html';
  const {document}=parseHTML(await readFile(new URL('../public/'+path,import.meta.url),'utf8'));
  Object.defineProperty(document,'URL',{value:'https://example.test/learning-hub/'+path});
  Object.defineProperty(document,'defaultView',{value:undefined});
  return document;
}

test('blackbody revision appends the approved v1.7 after the existing worksheet and quiz', async () => {
  const {document}=parseHTML(await readFile(new URL('../public/content/bank/physics/b-0f490c3358e9212cee2e2a43.html',import.meta.url),'utf8'));
  const links=[...document.querySelectorAll('a')];
  assert.deepEqual(links.map(a=>a.dataset.toolKey),['learning-sheet','quiz-set-1','exit-ticket-revision']);
  assert.equal(links.at(-1).dataset.toolKind,'html');
  assert.equal(links.at(-1).dataset.contentId,'physics-ipst-atomic-19-1-1-exit-ticket-revision');
  assert.equal(links.at(-1).dataset.th,'exit ticket revision');
  assert.equal(links.at(-1).dataset.en,'exit ticket revision');
  const source=await physicsRevision();
  assert.equal(source.documentElement.dataset.contentRevision,'1.7');
  assert.equal(source.documentElement.dataset.sourceSha256,'c549e418f85c656f983d9a635747ffa20dddc99dcc67b552bb5b67163b5a8c9f');
  assert.equal(source.querySelectorAll('script,template,iframe,form,button,select,input,[data-learning-activity-content],[data-sheet-slot]').length,0);
});

test('blackbody: 16 exports retain every question, calculation space and independent page count', async () => {
  const source=await physicsRevision();
  const ranges=['all','quiz','recall','review'];
  assert.deepEqual(exitTicketRanges(source),ranges);
  const expectedUnits={all:24,quiz:11,recall:5,review:8};
  for(const language of ['th','en'])for(const answers of [false,true])for(const range of ranges){
    applyContentLanguage(source,language);
    // Request the opposite edition to the reader; exporting must select the requested layout.
    source.body.classList.toggle('answers-on',!answers);
    const before=source.documentElement.outerHTML;
    const {document:copy}=parseHTML(buildHtmlPrintSnapshot(source,'Blackbody revision'));
    const count=prepareExitTicketPrint(copy,{range,answers});
    const counts=language==='th'?[answers?6:7,3,1,3]:[7,4,1,3];
    assert.equal(count,counts[ranges.indexOf(range)]);
    assert.equal(copy.querySelectorAll('.page').length,count);
    assert.equal(copy.querySelectorAll('[data-revision-edition]').length,1);
    assert.equal(copy.querySelectorAll('[data-revision-range]').length,1);
    assert.equal(copy.querySelectorAll('.unit').length,expectedUnits[range]);
    assert.equal(new Set([...copy.querySelectorAll('.unit')].map(u=>u.dataset.revisionUnit)).size,expectedUnits[range]);
    assert.equal(copy.documentElement.lang,language);
    assert.equal(copy.querySelectorAll('[data-hub-print-style],.hub-print-page').length,0);
    const hasQuiz=range==='all'||range==='quiz',hasRecall=range==='all'||range==='recall';
    assert.equal(copy.querySelectorAll('.blank').length,hasQuiz?10:0);
    assert.equal(copy.querySelectorAll('.recall-card').length,hasRecall?10:0);
    assert.equal(copy.querySelectorAll('.answer-inline,.teacher-key').length,answers?(hasQuiz?15:0)+(hasRecall?10:0):0);
    assert.equal(copy.querySelectorAll('.response-space').length,answers?0:(hasQuiz?10:0)+(hasRecall?10:0));
    for(const unit of copy.querySelectorAll('.unit'))if(range!=='all')assert.equal(unit.dataset.kind,range);
    for(const img of copy.querySelectorAll('img'))assert.match(img.getAttribute('src'),/^https:\/\/example.test\/learning-hub\/content\/physics\/ipst\/atomic-physics\/assets\/19-1-1\/exit-ticket\//);
    assert.match(copy.querySelector('.footer span:last-child').textContent,new RegExp(`1 / ${count}$`));
    assert.equal(source.documentElement.outerHTML,before);
  }
});

test('blackbody: science QA and approved continuous writing lines survive import',async()=>{
  const source=await physicsRevision();
  for(const language of ['th','en']){
    const view=source.querySelector(`[data-content-lang="${language}"]`);
    const student=view.querySelector('[data-revision-edition="blank"] [data-revision-range="all"]');
    const teacher=view.querySelector('[data-revision-edition="answers"] [data-revision-range="all"]');
    assert.equal(student.querySelectorAll('.answer-rule').length,10);
    for(const blank of student.querySelectorAll('.blank'))assert.ok(blank.getAttribute('style').includes('--rule-width'));
    assert.match(teacher.textContent,/650 nm/);
    assert.match(teacher.textContent,/3\.3 × 10⁻¹⁹/);
    assert.match(teacher.textContent,/6\.5 × 10¹⁵/);
    assert.equal(student.querySelectorAll('img').length,3);
    if(language==='en')assert.match(teacher.textContent,/nonzero levels/);
  }
});

async function equilibriumRevision() {
  const path='content/physics/ipst/equilibrium/4-2-exit-ticket-revision.html';
  const {document}=parseHTML(await readFile(new URL('../public/'+path,import.meta.url),'utf8'));
  Object.defineProperty(document,'URL',{value:'https://example.test/learning-hub/'+path});
  Object.defineProperty(document,'defaultView',{value:undefined});
  return document;
}

test('4.2 revision preserves the topic tools and keeps Recall inside Quiz in all 12 exports',async()=>{
  const {document:menu}=parseHTML(await readFile(new URL('../public/content/bank/physics/b-c54c2d76bc074671ec10618f.html',import.meta.url),'utf8'));
  assert.equal(menu.querySelector('nav').dataset.routeSlug,'centre-of-mass-and-gravity');
  const links=[...menu.querySelectorAll('a')];
  assert.deepEqual(links.map(a=>a.dataset.toolKey),['learning-sheet','quiz-set-1','cg-lab','exit-ticket-revision']);
  assert.equal(links.at(-1).dataset.contentId,'physics-ipst-equilibrium-4-2-exit-ticket-revision');
  assert.equal(links.at(-1).dataset.toolKind,'html');
  const source=await equilibriumRevision();
  assert.deepEqual(exitTicketRanges(source),['all','quiz','review']);
  assert.equal(source.documentElement.dataset.sourceSha256,'9485216bee0d8e1de8d45903f08b7ae2b5e9f3059f82272511424b56c9f687bf');
  assert.equal(source.querySelectorAll('script,template,iframe,form,button,input,select,[data-sheet-slot],[data-learning-activity-content]').length,0);
  assert.throws(()=>exitTicketPages(source,'recall'),/range/,'Recall is not a separate print range for this document');
  for(const language of ['th','en'])for(const answers of [false,true])for(const range of ['all','quiz','review']){
    applyContentLanguage(source,language);source.body.classList.toggle('answers-on',!answers);
    const before=source.documentElement.outerHTML;
    const {document:copy}=parseHTML(buildHtmlPrintSnapshot(source,'4.1–4.2 revision'));
    assert.equal(prepareExitTicketPrint(copy,{range,answers}),range==='all'?8:4);
    assert.equal(copy.querySelectorAll('.page').length,range==='all'?8:4);
    assert.equal(copy.querySelectorAll('.unit').length,{all:39,quiz:7,review:32}[range]);
    assert.equal(new Set([...copy.querySelectorAll('.unit')].map(u=>u.dataset.unitKey)).size,copy.querySelectorAll('.unit').length);
    const quiz=range!=='review',review=range!=='quiz';
    assert.equal(copy.querySelectorAll('.question').length,quiz?4:0);
    assert.equal(copy.querySelectorAll('.blank').length,quiz?7:0);
    assert.equal(copy.querySelectorAll('.recall-card').length,quiz?4:0);
    assert.equal(copy.querySelectorAll('.response-space').length,!answers&&quiz?16:0);
    assert.equal(copy.querySelectorAll('.answer-inline,.teacher-key').length,answers&&quiz?15:0);
    assert.equal(copy.querySelectorAll('.worked-fbd').length,review?1:0,'retain one representative numerical example');
    assert.equal(copy.querySelectorAll('[data-hub-print-style],.hub-print-page').length,0);
    if(quiz){
      const units=[...copy.querySelectorAll('.unit')];
      assert.equal(units.findIndex(u=>u.querySelector('.recall-card')),units.findIndex(u=>u.dataset.group==='q4')+1);
    }
    assert.equal(source.documentElement.outerHTML,before,'print choices cannot change the teaching document');
    for(const img of copy.querySelectorAll('img')){
      assert.match(img.getAttribute('src'),/\/assets\/4-2\/exit-ticket\/[a-f0-9]+\.jpg$/);
      assert.ok(Number(img.getAttribute('width'))>0&&Number(img.getAttribute('height'))>0,'reserve original figure geometry before decoding');
    }
  }
});

test('4.2 reading covers cloze and Recall concepts without a numbered cloze key or parallel problem set',async()=>{
  const source=await equilibriumRevision();
  for(const language of ['th','en']){
    const view=source.querySelector(`[data-content-lang="${language}"] [data-revision-edition="blank"] [data-revision-range="all"]`);
    const reading=[...view.querySelectorAll('.unit[data-kind="review"]')];
    const text=reading.map(u=>u.textContent).join(' ');
    assert.doesNotMatch(text,/A[1-7]\s*[=:]/);
    assert.equal(reading.reduce((n,u)=>n+u.querySelectorAll('.recall-card,.response-space').length,0),0);
    assert.equal(reading.reduce((n,u)=>n+u.querySelectorAll('.worked-fbd').length,0),1);
    assert.ok(reading.reduce((n,u)=>n+u.querySelectorAll('.math-asset svg').length,0)>8);
    if(language==='en'){
      assert.match(text,/Static equilibrium/);assert.match(text,/Dynamic equilibrium/);
      assert.match(text,/uniform gravitational field/);assert.match(text,/fixed relative to the material/);
      assert.match(text,/net torque/);assert.match(text,/different objects/);
      assert.match(text,/two.*nonparallel|second, nonparallel/);
    }else{
      assert.match(text,/สมดุลสถิต/);assert.match(text,/สมดุลจลน์/);
      assert.match(text,/สนามโน้มถ่วงสม่ำเสมอ/);assert.match(text,/สองแนวที่ไม่ขนาน/);
    }
  }
});

test('10.3 paired handouts: stable Classroom route and a separate ungraded Revision', async () => {
  const {document} = parseHTML(await readFile(new URL('../public/content/bank/chemistry/b-c667274676708616e5923b20.html', import.meta.url),'utf8'));
  const classroom=document.querySelector('[data-tool-key="basic-calculations"]');
  assert.equal(classroom.dataset.contentId,'chemistry-ipst-acid-base-10-3-basic-calculations');
  assert.equal(classroom.dataset.routeSlug,'basic-calculations');
  assert.equal(classroom.dataset.routeAliases,'classroom-note');
  assert.equal(classroom.dataset.th,'Classroom Note · 10.3');
  assert.equal(classroom.getAttribute('href'),'../../chemistry/ipst/acid-base/10-3-basic-calculations-learning-sheet.html');
  const revision=document.querySelectorAll('[data-tool-key="exit-ticket-revision"]');
  assert.equal(revision.length,1);
  assert.equal(revision[0].dataset.contentId,'chemistry-ipst-acid-base-10-3-exit-ticket-revision');
  assert.equal(revision[0].dataset.toolKind,'html');
  assert.equal(revision[0].getAttribute('href'),'../../chemistry/ipst/acid-base/10-3-exit-ticket-revision-v2.html');
  assert.ok(document.querySelector('[data-tool-key="learning-sheet"]'));
  assert.ok(document.querySelector('[data-tool-key="quiz-set-1"]'));
});

for (const [name, classroom] of [['10-3-basic-calculations-learning-sheet',true],['10-3-exit-ticket-revision',false]]) {
  test(`${name}: both languages and all print selections retain content and isolate answers`, async () => {
    const {exitTicketPrintLabels}=await import('../js/exit-ticket-revision.js');
    const path=`content/chemistry/ipst/acid-base/${name}.html`;
    const html=await readFile(new URL('../public/'+path,import.meta.url),'utf8');
    if(!classroom)assert.equal(/\bviewbox=/.test(html),false,'Newly authored SVG viewBox attributes retain their case');
    const {document:source}=parseHTML(html);
    Object.defineProperty(source,'URL',{value:'https://example.test/learning-hub/'+path});
    Object.defineProperty(source,'defaultView',{value:undefined});
    assert.ok(isExitTicketRevision(source));
    assert.equal(source.documentElement.dataset.contentRevision,classroom?'1.8.1':'1.9');
    assert.equal(source.documentElement.outerHTML.includes('\ufffd'),false,'Thai text must survive UTF-8 export without replacement characters');
    const equations=[...source.querySelectorAll('[data-tex]')];
    assert.ok(equations.every(n=>!/[\u0000-\u0009\u000b-\u001f]|\bimes\b/.test(n.dataset.tex)),
      'TeX commands must not become JavaScript/Python control-character escapes');
    const hydroxide=equations.filter(n=>n.dataset.tex===String.raw`2.0\times10^{-5}\,\mathrm{mol\,L^{-1}}`);
    assert.equal(hydroxide.length,8,'both languages, editions and relevant ranges must be repaired');
    assert.ok(hydroxide.every(n=>n.querySelector('svg [data-c="D7"]')),
      'regenerated MathJax SVG must contain the multiplication glyph');
    assert.equal(source.querySelectorAll('script,template,iframe,form,button,input,select,[data-learning-activity-content],[data-sheet-slot]').length,0);
    assert.deepEqual(exitTicketRanges(source),classroom?['all','quiz','review']:['all','quiz','review','bank']);
    for(const lang of ['th','en']){
      applyContentLanguage(source,lang);
      const labels=exitTicketPrintLabels(source,lang);
      assert.equal(labels.studentDefault,true);
      assert.equal(labels.document,classroom?'Classroom Note':'Exit Ticket Revision');
      assert.equal(labels.quiz,lang==='en'?(classroom?'Guided examples':'Cloze and problems + Bank'):(classroom?'เฉพาะตัวอย่างพาทำ':'บทความและโจทย์ + Bank'));
      source.body.classList.add('answers-on');
      const snapshot=buildHtmlPrintSnapshot(source,labels.document);
      for(const answers of [false,true])for(const range of exitTicketRanges(source)){
        const {document:copy}=parseHTML(snapshot);
        const selected=source.querySelector(`[data-content-lang="${lang}"] [data-revision-edition="${answers?'answers':'blank'}"] [data-revision-range="${range}"]`);
        const expectedKeys=[...selected.querySelectorAll('.unit')].map(n=>n.dataset.unitKey);
        const count=prepareExitTicketPrint(copy,{range,answers});
        assert.ok(count>0&&count<=(classroom?20:24));
        assert.equal(copy.querySelectorAll('.page').length,count);
        assert.deepEqual([...copy.querySelectorAll('.unit')].map(n=>n.dataset.unitKey),expectedKeys);
        assert.equal(new Set(expectedKeys).size,expectedKeys.length);
        assert.equal(copy.querySelectorAll('[data-content-lang]').length,1);
        assert.equal(copy.querySelectorAll('[data-revision-edition]').length,1);
        assert.equal(copy.querySelectorAll('[data-revision-range]').length,1);
        assert.equal(copy.documentElement.lang,lang);
        assert.equal(copy.body.classList.contains('answers-on'),answers);
        assert.equal(source.body.classList.contains('answers-on'),true);
        assert.equal(copy.querySelectorAll('details.classroom-reveal').length,0);
        if(!answers)assert.equal(copy.querySelectorAll('.teacher-key,.answer-inline').length,0);
        else assert.equal(copy.querySelectorAll('.response-space').length,0);
        assert.equal(copy.querySelectorAll('merror,[data-mjx-error]').length,0);
        assert.ok([...copy.querySelectorAll('[data-tex]')].every(n=>n.querySelector('svg')));
        for(const svg of copy.querySelectorAll('svg')){
          const ids=new Set([...svg.querySelectorAll('[id]')].map(node=>node.id));
          for(const use of svg.querySelectorAll('use')){
            const ref=use.getAttribute('href')||use.getAttribute('xlink:href');
            assert.ok(ref?.startsWith('#')&&ids.has(ref.slice(1)),'Every printed equation retains its own glyph definitions');
          }
        }
        const last=copy.querySelectorAll('[data-page-number]')[count-1];
        assert.equal(last.textContent,`${lang==='en'?'Page':'หน้า'} ${count} / ${count}`);
        if(classroom){
          assert.equal(copy.querySelectorAll('.notation-unit').length,1);
          assert.equal(copy.querySelectorAll('.worked').length,range==='review'?0:10);
        }else{
          assert.equal(copy.querySelectorAll('.notation-unit').length,0);
          const hasQuiz=range==='all'||range==='quiz',hasReview=range==='all'||range==='review';
          assert.equal(copy.querySelectorAll('.question').length,hasQuiz?9:0);
          assert.equal(copy.querySelectorAll('[data-part-key]').length,hasQuiz?28:0);
          assert.equal(copy.querySelectorAll('.reading-example').length,hasReview?4:0);
          assert.equal(copy.querySelectorAll('[data-recall-key]').length,hasReview?18:0);
          assert.equal(copy.querySelectorAll('.bank-item').length,range==='review'?0:64);
          assert.equal(copy.querySelectorAll('.task .final-answer').length,hasQuiz?22:0);
          if(range==='all')assert.equal(([...copy.querySelectorAll('.page')].findIndex(p=>p.querySelector('[data-unit-key="review-title"]'))+1)%2,1);
        }
      }
    }
  });
}

test('10.3: the final Bank covers every cloze and reasoning target without codes or worked calculations', async () => {
  const data=JSON.parse(await readFile(new URL('../docs/learning-sheet/preparation/chemistry-ionization-10-3/revision-v1-9-content.json',import.meta.url),'utf8'));
  const {document:doc}=parseHTML(await readFile(new URL('../public/content/chemistry/ipst/acid-base/10-3-exit-ticket-revision.html',import.meta.url),'utf8'));
  const entries=new Map(data.entries.map(entry=>[entry.id,entry]));
  const clozeTargets=data.articles.flatMap(article=>[...article.paragraphs.th.join(' ').matchAll(/\{\{([^}]+)\}\}/g)].map(match=>match[1]));
  const reasoningTargets=Object.values(data.reasoning).flat();
  assert.equal(clozeTargets.length,23);
  assert.equal(Object.keys(data.finalAnswers).length,22);
  assert.equal(Object.keys(data.reasoning).length,17);
  for(const key of [...clozeTargets,...reasoningTargets]){
    const entry=entries.get(key);
    assert.ok(entry,`Missing Bank entry for ${key}`);
    for(const lang of ['th','en'])assert.ok(entry.distractor[lang]&&entry.distractor[lang]!==entry.answer[lang]);
  }
  for(const lang of ['th','en'])for(const edition of ['blank','answers'])for(const range of ['all','quiz','review','bank']){
    const view=doc.querySelector(`[data-content-lang="${lang}"] [data-revision-edition="${edition}"] [data-revision-range="${range}"]`);
    const hasBank=range!=='review',hasQuiz=range==='all'||range==='quiz';
    const bank=[...view.querySelectorAll('.bank-item')];
    assert.equal(bank.length,hasBank?64:0);
    if(hasBank){
      const text=bank.map(item=>item.textContent);
      assert.equal(new Set(text).size,text.length);
      for(const entry of data.entries)for(const type of ['answer','distractor'])assert.ok(text.includes(entry[type][lang]));
      const units=[...view.querySelectorAll('.unit')],firstBank=units.findIndex(unit=>unit.dataset.kind==='bank');
      assert.ok(firstBank>=0&&units.slice(firstBank).every(unit=>unit.dataset.kind==='bank'));
      const lastPage=view.querySelector('.page:last-child');
      assert.ok(lastPage.querySelector('[data-kind="bank"]'));
      assert.equal(view.querySelectorAll('[data-kind="bank"] [data-tex],[data-kind="bank"] .teacher-key,[data-kind="bank"] .opt-code,[data-kind="bank"] .blank-num,[data-kind="bank"] ol,[data-kind="bank"] li').length,0);
      assert.ok(bank.every(item=>item.attributes.length===1&&item.getAttribute('class')==='bank-item'));
      assert.ok(bank.every(item=>!/^\s*(?:[A-Z]\d+|\d+[.)]|[A-Z][.)])\s/.test(item.textContent)));
    }
    if(hasQuiz){
      assert.equal(view.querySelectorAll('.blank').length,23);
      assert.equal(view.querySelectorAll('.cloze-article .bank,.cloze-article .opt-code').length,0);
      for(const key of Object.keys(data.finalAnswers)){
        const task=view.querySelector(`[data-part-key="${key}"]`);
        const answer=task.querySelector('.final-answer');
        assert.ok(answer&&!answer.closest('.teacher-key,.answer-inline'));
        assert.equal(answer.previousElementSibling.tagName,'P');
        if(edition==='blank')assert.ok(answer.nextElementSibling.classList.contains('response-space'));
        assert.ok(answer.querySelector('[data-tex]'));
      }
      if(edition==='blank')assert.equal(view.querySelectorAll('.teacher-key,.answer-inline').length,0);
    }
  }
});

test('Bank-only printing is opt-in for authored documents', () => {
  const {document}=parseHTML('<html data-learning-html data-exit-ticket-revision="1" data-exit-ticket-editions="1"><body></body></html>');
  assert.deepEqual(exitTicketRanges(document),['all','quiz','recall','review']);
  document.documentElement.setAttribute('data-exit-ticket-ranges','all quiz review bank unknown');
  assert.deepEqual(exitTicketRanges(document),['all','quiz','review','bank']);
});

test('print labels: existing revision defaults remain available', async () => {
  const {exitTicketPrintLabels}=await import('../js/exit-ticket-revision.js');
  const {document}=parseHTML('<html><body></body></html>');
  assert.deepEqual(exitTicketPrintLabels(document,'en'),{document:'exit ticket revision',quiz:'Quiz only',review:'Review only',studentDefault:false});
});

// Chemistry 2.5 uses the same trusted reader as 10.3. Compare every print
// selection with the approved standalone source before publication.
test('2.5 paired handouts: both entries use the existing transition-elements topic', async () => {
  const {document} = parseHTML(await readFile(new URL('../public/content/bank/chemistry/b-cc6ef79219c6a07eb30a99f5.html', import.meta.url),'utf8'));
  const nav=document.querySelector('nav');
  assert.equal(nav.dataset.routeSlug,'transition-elements');
  assert.deepEqual([...nav.querySelectorAll('a')].map(a=>a.dataset.toolKey),['classroom-note','exit-ticket-revision','review']);
  for(const [key,path] of [['classroom-note','2-5-classroom-note.html'],['exit-ticket-revision','2-5-exit-ticket-revision.html']]){
    const a=nav.querySelector(`[data-tool-key="${key}"]`);
    assert.equal(a.dataset.contentId,`chemistry-transition-elements-${key}`);
    assert.equal(a.dataset.toolKind,'html');
    assert.equal(a.getAttribute('href'),`../../chemistry/atomic-properties/${path}`);
  }
  assert.equal(nav.querySelector('[data-tool-key="review"]').dataset.contentId,'chemistry-transition-elements-review');
});

for(const [kind,name] of [['classroom','classroom-note'],['exit','exit-ticket-revision']]){
  test(`2.5 ${name}: preserve approved equations and units in all 12 sanitized print selections`, async () => {
    const {createHash}=await import('node:crypto');
    const {exitTicketPrintLabels}=await import('../js/exit-ticket-revision.js');
    const manifest=JSON.parse(await readFile(new URL('../docs/learning-sheet/preparation/chemistry-transition-elements-2-5/source-manifest.json',import.meta.url),'utf8'));
    const path=`content/chemistry/atomic-properties/2-5-${name}.html`;
    const {document:source}=parseHTML(await readFile(new URL('../public/'+path,import.meta.url),'utf8'));
    Object.defineProperty(source,'URL',{value:'https://example.test/learning-hub/'+path});
    Object.defineProperty(source,'defaultView',{value:undefined});
    assert.ok(isExitTicketRevision(source));
    assert.equal(source.documentElement.dataset.revisionTopic,'2.5');
    assert.equal(source.documentElement.dataset.contentRevision,'1.0');
    assert.equal(source.documentElement.dataset.sourceSha256,manifest[kind].approvedSha256);
    assert.equal(source.querySelectorAll('script,template,iframe,form,button,input,select,[data-learning-activity-content],[data-sheet-slot]').length,0);
    assert.deepEqual(exitTicketRanges(source),['all','quiz','review']);
    for(const lang of ['th','en']){
      applyContentLanguage(source,lang);
      assert.equal(exitTicketPrintLabels(source,lang).studentDefault,true);
      source.body.classList.add('answers-on'); // Reading answers must not dictate the print edition.
      const snapshot=buildHtmlPrintSnapshot(source,'Chemistry 2.5');
      for(const answers of [false,true])for(const range of ['all','quiz','review']){
        const {document:copy}=parseHTML(snapshot);
        const pages=prepareExitTicketPrint(copy,{range,answers});
        const expected=manifest[kind].selections[`${lang}-${answers?'answers':'blank'}-${range}`];
        const keys=[...copy.querySelectorAll('.unit')].map(n=>n.dataset.unitKey);
        assert.deepEqual(keys,expected.unitKeys);
        assert.equal(new Set(keys).size,keys.length);
        assert.ok(pages>0&&pages<=16);
        const math=[...copy.querySelectorAll('[data-tex]')];
        assert.equal(math.length,expected.texCount);
        assert.equal(createHash('sha256').update(math.map(n=>n.dataset.tex).join('\n')).digest('hex'),expected.texSha256);
        assert.ok(math.every(n=>n.querySelector('svg')&&!/[\u0000-\u0009\u000b-\u001f]|\bimes\b/.test(n.dataset.tex)));
        assert.equal(copy.querySelectorAll('merror,[data-mjx-error]').length,0);
        assert.equal(copy.querySelectorAll('details.classroom-reveal').length,0);
        if(answers)assert.equal(copy.querySelectorAll('.response-space,.recall-space').length,0);
        else assert.equal(copy.querySelectorAll('.teacher-key,.answer-inline').length,0);
        assert.ok(source.body.classList.contains('answers-on'));
        if(kind==='classroom'){
          assert.equal(copy.querySelectorAll('.notation-unit').length,1);
          assert.equal(copy.querySelectorAll('.worked').length,range==='review'?0:3);
        }else{
          assert.equal(copy.querySelectorAll('.notation-unit').length,0);
          assert.equal(copy.querySelectorAll('.question').length,range==='review'?0:8);
          assert.equal(copy.querySelectorAll('[data-part-key]').length,range==='review'?0:24);
          assert.equal(copy.querySelectorAll('[data-recall-key]').length,range==='quiz'?0:13);
          assert.equal(copy.querySelectorAll('.blank').length,range==='review'?0:12);
          if(range!=='quiz'){
            assert.ok(copy.querySelector('[data-unit-key="guide-configuration"]'));
            assert.ok(copy.querySelector('[data-unit-key="guide-ratio"]'));
            assert.ok(copy.querySelector('[data-unit-key="recall-6"]'));
          }
          if(range==='all')assert.equal(([...copy.querySelectorAll('.page')].findIndex(p=>p.querySelector('[data-unit-key="review-title"]'))+1)%2,1);
        }
      }
    }
  });
}

test('2.5 import: every original figure/font asset retains its approved bytes', async () => {
  const {createHash}=await import('node:crypto');
  const manifest=JSON.parse(await readFile(new URL('../docs/learning-sheet/preparation/chemistry-transition-elements-2-5/source-manifest.json',import.meta.url),'utf8'));
  assert.equal(Object.keys(manifest.assets).length,7);
  for(const [name,hash] of Object.entries(manifest.assets)){
    assert.equal(createHash('sha256').update(await readFile(new URL('../public/content/chemistry/atomic-properties/assets/2-5-paired/'+name,import.meta.url))).digest('hex'),hash);
  }
});

test('10.3 v2.2: print editions preserve the practice, match Classroom Note and keep problem keys separate', async () => {
  const base=new URL('../docs/learning-sheet/preparation/chemistry-ionization-10-3/',import.meta.url);
  const fixture=JSON.parse(await readFile(new URL('exit-v2-1-import.json',base),'utf8'));
  const modelText=await readFile(new URL('exit-v2-1-solutions.json',base),'utf8');
  const model=JSON.parse(modelText);
  const path='content/chemistry/ipst/acid-base/10-3-exit-ticket-revision-v2.html';
  const classroomPath='content/chemistry/ipst/acid-base/10-3-basic-calculations-learning-sheet.html';
  const {document:classroom}=parseHTML(await readFile(new URL('../public/'+classroomPath,import.meta.url),'utf8'));
  const {document:source}=parseHTML(await readFile(new URL('../public/'+path,import.meta.url),'utf8'));
  Object.defineProperty(source,'URL',{value:'https://example.test/learning-hub/'+path});
  Object.defineProperty(source,'defaultView',{value:undefined});
  const hash=x=>createHash('sha256').update(x).digest('hex');
  const signature=el=>{
    const n=el.cloneNode(true);
    for(const x of n.querySelectorAll('.teacher-key,.answer-inline,.response-space,.recall-space,.unit-definition'))x.remove();
    for(const x of n.querySelectorAll('[data-tex]'))x.replaceWith(n.ownerDocument.createTextNode(`⟦${x.dataset.tex}⟧`));
    return hash(n.textContent.replace(/\s+/g,' ').trim());
  };
  assert.equal(source.documentElement.dataset.contentRevision,'2.2');
  assert.equal(source.documentElement.dataset.classroomNoteRevision,classroom.documentElement.dataset.contentRevision);
  assert.equal(source.documentElement.dataset.sourceSha256,fixture.sourceSha256);
  assert.equal(source.documentElement.dataset.solutionModelSha256,hash(modelText));
  assert.equal(source.querySelectorAll('script,template,iframe,form,button,input,select,[data-sheet-slot]').length,0);
  assert.equal(Object.keys(model.solutions).length,27);
  assert.ok(Object.values(model.solutions).flat().every(s=>s.title.th&&s.title.en));
  for(const lang of ['th','en']){
    applyContentLanguage(source,lang);
    source.body.classList.add('answers-on');
    const snapshot=buildHtmlPrintSnapshot(source,'Exit Ticket Revision');
    const classroomNotes=[...classroom.querySelectorAll(`[data-content-lang="${lang}"] [data-revision-edition="answers"] [data-revision-range="all"] [data-unit-key]`)]
      .filter(node=>!['intro','notation','sources'].includes(node.dataset.unitKey));
    const teacherBank=source.querySelector(`[data-content-lang="${lang}"] [data-revision-edition="answers"] [data-revision-range="bank"]`);
    const bankChoices=[...teacherBank.querySelectorAll('.bank-choice')];
    const answerTargets=[...new Set(bankChoices.filter(choice=>choice.dataset.choiceType==='answer').flatMap(choice=>choice.dataset.target.split(' ')))];
    assert.equal(answerTargets.length,22);
    for(const key of answerTargets){
      const question=source.querySelector(`[data-content-lang="${lang}"] [data-revision-edition="answers"] [data-revision-range="all"] [data-unit-key="${key}"]`);
      const answer=bankChoices.find(choice=>choice.dataset.choiceType==='answer'&&choice.dataset.target.split(' ').includes(key));
      assert.ok(bankChoices.some(choice=>choice.dataset.choiceType==='distractor'&&choice.dataset.target.split(' ').includes(key)),key);
      assert.equal(signature(question.querySelector('.short-answer')),signature(answer),key);
    }
    assert.ok(bankChoices.every(choice=>!choice.querySelector('.calculation-step,.teacher-key')));
    for(const [edition,range] of ['blank','answers'].flatMap(edition=>['all','quiz','review','bank'].map(range=>[edition,range]))){
      const answers=edition==='answers';
      const {document:copy}=parseHTML(snapshot);
      const selected=source.querySelector(`[data-content-lang="${lang}"] [data-revision-edition="${edition}"] [data-revision-range="${range}"]`);
      assert.equal(prepareExitTicketPrint(copy,{range,answers}),selected.querySelectorAll('.page').length);
      assert.deepEqual([...copy.querySelectorAll('.unit')].map(n=>n.dataset.unitKey),[...selected.querySelectorAll('.unit')].map(n=>n.dataset.unitKey));
      const keys=[...copy.querySelectorAll('.unit')].map(n=>n.dataset.unitKey);
      assert.equal(copy.querySelectorAll('.page[data-blank="true"],.page-body:empty').length,0);
      assert.equal(copy.querySelectorAll('.student-id').length,1);
      assert.ok(copy.querySelector('.page').querySelector('.student-id'));
      assert.equal(new Set(keys).size,keys.length);
      assert.equal(copy.querySelectorAll('[data-content-lang]').length,1);
      assert.equal(copy.querySelectorAll('[data-revision-edition]').length,1);
      assert.equal(copy.querySelectorAll('[data-revision-range]').length,1);
      assert.equal(copy.documentElement.lang,lang);
      assert.equal(copy.body.classList.contains('answers-on'),answers);
      assert.equal(source.body.classList.contains('answers-on'),true,'Printing never changes reading state');
      if(!answers)assert.equal(copy.querySelectorAll('.teacher-key,.answer-inline,[data-teacher-only]').length,0);
      else assert.equal(copy.querySelectorAll('.response-space,.recall-space').length,0);
      const hasQuiz=range==='all'||range==='quiz',hasReview=range==='all'||range==='review';
      assert.equal(new Set([...copy.querySelectorAll('[data-question]')].map(n=>n.dataset.question)).size,hasQuiz?9:0);
      assert.equal(copy.querySelectorAll('[data-part-key]').length,hasQuiz?28:0);
      assert.equal(copy.querySelectorAll('.task .final-answer').length,hasQuiz?22:0);
      assert.equal(copy.querySelectorAll('[data-recall-key]').length,hasReview?18:0);
      assert.equal(copy.querySelectorAll('.answer-bank-grid .bank-choice').length,range==='review'?0:43);
      assert.equal(copy.querySelectorAll('[data-article-bank]').length,hasQuiz?6:0);
      assert.equal(copy.querySelectorAll('.unit-definition').length,hasQuiz?1:0);
      if(hasQuiz)assert.match(copy.querySelector('[data-unit-key="problem-9-1"] .unit-definition').textContent,/100 mL/);
      assert.equal(copy.querySelectorAll('.classroom-note[data-unit-key^="example-"]').length,hasReview?10:0);
      if(hasReview){
        const imported=[...copy.querySelectorAll('.classroom-note:not(.notation-unit)')];
        assert.deepEqual(imported.map(node=>node.dataset.unitKey),classroomNotes.map(node=>node.dataset.unitKey));
        for(const [i,node] of imported.entries()){
          const sourceNote=classroomNotes[i].cloneNode(true);
          for(const block of sourceNote.querySelectorAll('.teacher-key'))block.className='classroom-note-answer';
          assert.equal(signature(node),signature(sourceNote),node.dataset.unitKey);
        }
      }
      assert.ok([...copy.querySelectorAll('[data-tex]')].every(n=>n.querySelector('img.math-svg')));
      if(range==='all'){
        for(const [key,expectedHash] of Object.entries(fixture.preservedUnits[lang])){
          if(!/^(cloze-|problem-|recall-)/.test(key))continue;
          const u=copy.querySelector(`[data-unit-key="${key}"]`);
          assert.ok(u,`Missing imported unit: ${lang}/${edition}/${key}`);
          assert.equal(signature(u),expectedHash,`Imported question, supplied answer or Bank changed: ${lang}/${edition}/${key}`);
        }
        if(answers)for(const [key,steps] of Object.entries(model.solutions)){
          if(!key.startsWith('problem-'))continue;
          const selector=`[data-unit-key="${key}"] .calculation-step,[data-solution-for="${key}"] .calculation-step`;
          const actual=[...copy.querySelectorAll(selector)];
          assert.deepEqual(actual.map(n=>n.querySelector('.step-title').textContent),steps.map((s,i)=>`${i+1}. ${s.title[lang]}`));
          assert.deepEqual(actual.flatMap(n=>[...n.querySelectorAll('[data-tex]')].map(m=>m.dataset.tex)),steps.flatMap(s=>s.tex));
        }
      }
    }
  }
});

test('10.3 v2.2: exported vector equations and reused fonts render times and cancellation glyphs', async () => {
  const fixture=JSON.parse(await readFile(new URL('../docs/learning-sheet/preparation/chemistry-ionization-10-3/exit-v2-1-import.json',import.meta.url),'utf8'));
  const root=new URL('../public/content/chemistry/ipst/acid-base/',import.meta.url);
  const {document:doc}=parseHTML(await readFile(new URL('10-3-exit-ticket-revision-v2.html',root),'utf8'));
  const hash=x=>createHash('sha256').update(x).digest('hex');
  const assets=new Map(await Promise.all(fixture.mathAssets.map(async asset=>{
    const content=await readFile(new URL('assets/10-3-exit-v2/'+asset.file,root),'utf8');
    assert.equal(hash(content),asset.sha256);
    assert.equal(Buffer.byteLength(content),asset.bytes);
    assert.match(content,/<svg[^>]*\bviewBox=/);
    assert.doesNotMatch(content,/<script|<merror|data-mjx-error|Unknown command|Undefined control|\bviewbox=/);
    return [asset.file,content];
  })));
  const used=new Set();
  for(const equation of doc.querySelectorAll('[data-tex]')){
    const tex=equation.dataset.tex,img=equation.querySelector('img.math-svg');
    assert.doesNotMatch(tex,/[\u0000-\u001f]|\bimes\b/,'TeX commands must not become control characters');
    assert.ok(img);
    const file=img.getAttribute('src').split('/').at(-1);
    assert.match(file,/^[0-9a-f]{24}\.svg$/);
    if(!assets.has(file)){
      const svg=await readFile(new URL('assets/10-3-exit-v2/'+file,root),'utf8');
      assert.equal(file,hash(svg).slice(0,24)+'.svg');
      assert.match(svg,/<svg[^>]*\bviewBox=/);
      assert.doesNotMatch(svg,/<script|<merror|data-mjx-error|\bviewbox=/);
      assets.set(file,svg);
    }
    const svg=assets.get(file);used.add(file);
    assert.match(img.getAttribute('style'),/width:[\d.]+ex;/);
    if(tex.includes('\\times'))assert.match(svg,/data-c="D7"/,'The multiplication sign must actually render');
    if(tex.includes('\\cancel'))assert.match(svg,/data-mml-node="menclose"/,'Cancellation strokes must actually render');
  }
  assert.ok(used.size>fixture.mathAssets.length,'New Classroom Note equations are present');
  for(const font of fixture.fonts)assert.equal(hash(await readFile(new URL('../'+font.path,import.meta.url))),font.sha256);
});

test('wave optics 10.2–10.4 keeps equation recall in the compact student handout', async () => {
  const load = async suffix => parseHTML(await readFile(new URL(
    '../public/content/physics/ipst/wave-optics/10-2-10-4-wave-optics-' + suffix + '.html',
    import.meta.url), 'utf8')).document;
  const note = await load('classroom-note');
  const revision = await load('exit-ticket-revision');
  assert.equal(revision.documentElement.dataset.revisionPrintDefault, 'quiz');
  const view = (doc, lang, edition, range) =>
    doc.querySelector(`[data-content-lang="${lang}"] [data-revision-edition="${edition}"] [data-revision-range="${range}"]`);
  for (const lang of ['th','en']) {
    const workedNote = view(note, lang, 'answers', 'all');
    const equationNumbers = new Set([...workedNote.querySelectorAll('[data-equation],[data-combined-equation]')]
      .map(box => box.dataset.equation ?? box.dataset.combinedEquation));
    assert.equal(equationNumbers.size, 20);
    const sine = workedNote.querySelector('[data-note-key="geometry-proof"] [data-equation="5"] .equation-box').textContent;
    assert.ok(sine.includes(String.raw`\sin\theta=\frac{x}{\sqrt{x^2+L^2}}`));
    assert.ok(sine.includes(String.raw`\underset{L\gg |x|}{\approx}\frac{x}{L}`));
    const fringes = workedNote.querySelector('[data-note-key="single-higher"]');
    assert.ok(fringes.querySelector('.single-fringe-summary').textContent.includes(String.raw`(m+\tfrac12)\lambda`));
    assert.ok(fringes.querySelector('[data-combined-equation="16"]'));
    const width = workedNote.querySelector('[data-note-key="single-width"]');
    assert.deepEqual([...width.querySelectorAll('img')].map(img => img.getAttribute('src')),
      ['assets/10-2-10-4/single-central-width.svg']);
    assert.ok(width.querySelector('[data-combined-equation="17"]').textContent.includes('W_0=2x_1'));
    assert.ok(!workedNote.querySelector('img[src*="ipst-10-10"]'));

    assert.equal(workedNote.querySelectorAll('[data-example-number]').length, 12);
    const order = [...workedNote.querySelectorAll('.shared-note')].map(section => section.dataset.noteKind);
    assert.ok(order.slice(order.indexOf('examples')).every(kind => kind === 'examples'));

    applyContentLanguage(revision, lang);
    const printRange = (range, answers) => {
      revision.body.classList.toggle('answers-on', answers);
      const pages = exitTicketPages(revision, range);
      return parseHTML('<main>' + pages.map(page => page.outerHTML).join('') + '</main>').document;
    };
    const student = printRange('quiz', false);
    const worked = printRange('quiz', true);
    const reviews = printRange('review', true);
    const extra = printRange('bank', false);
    const extraWorked = printRange('bank', true);
    assert.equal(student.querySelectorAll('.page').length, 12);
    const keys = (root, selector) => [...root.querySelectorAll(selector)].map(section => section.dataset.unitKey);
    assert.deepEqual(keys(student, '[data-unit-key^="problem-"],[data-unit-key="single-width"],[data-unit-key="spectrum"]'),
      ['problem-2','problem-3','problem-4','problem-9','problem-7','single-width','spectrum']);
    assert.deepEqual(keys(student, '[data-unit-key^="a-level-"],[data-unit-key^="alevel-"],[data-unit-key^="common-"]'),
      ['a-level-2566-11','a-level-2568-9','common-2564-11','alevel-2567-11','alevel-2568-8','alevel-2569-27']);
    assert.ok(student.querySelector('[data-unit-key="alevel-2569-27"] img[src$="tcas69-q27.jpg"]'));
    for (const [key, main, supplement] of [['problem-2',[2,3],[1]],['problem-7',[2,3],[1]],['problem-9',[1],[2,3]]]) {
      const answers = (root, section) => [...root.querySelectorAll(`[data-unit-key="${section}"] [data-solution-key]`)]
        .map(solution => solution.dataset.solutionKey);
      assert.deepEqual(answers(worked, key), main.map(n => key+'-'+n));
      assert.deepEqual(answers(extraWorked, key+'-extra'), supplement.map(n => key+'-'+n));
    }
    assert.ok(extra.querySelector('[data-unit-key="problem-5"]'));
    assert.ok(extra.querySelector('[data-unit-key="common-2565-13-archive"]'));
    assert.ok(!student.querySelector('[data-unit-key="problem-5"]'));
    for (const [root, selector, count, prefix] of [
      [student, '[data-unit-key^="problem-"],[data-unit-key="single-width"],[data-unit-key="spectrum"]', 7, lang === 'th' ? 'ข้อ' : 'Problem'],
      [student, '[data-unit-key^="a-level-"],[data-unit-key^="alevel-"],[data-unit-key^="common-"]', 6, lang === 'th' ? 'ข้อสอบจริง' : 'Past question'],
      [extra, '[data-unit-key]', 15, lang === 'th' ? 'ข้อเสริม' : 'Supplementary question'],
    ]) {
      const headings = [...root.querySelectorAll(selector)].map(section => section.querySelector('h2').textContent);
      assert.deepEqual(headings.map(text => text.split(' · ')[0]),
        Array.from({length:count}, (_, i) => prefix + ' ' + (i+1)));
    }
    assert.ok(!reviews.querySelector('[data-note-key^="formula-summary-"]'));
    assert.equal(student.querySelectorAll('.worked-solution').length, 0);
    assert.equal(extra.querySelectorAll('.worked-solution').length, 0);
    assert.equal(reviews.querySelectorAll('.example').length, 19);
    assert.equal(reviews.querySelectorAll('.example:has(.worked-math)').length, 19);
    for (const root of [worked, extraWorked, reviews]) {
      const solutions = [...root.querySelectorAll('.worked-solution')];
      assert.ok(solutions.length >= 12);
      for (const solution of solutions) {
        assert.deepEqual([...solution.querySelectorAll('p > strong')].map(el => el.textContent),
          lang === 'th' ? ['หลักที่ใช้', 'สรุป'] : ['Principle', 'Conclusion']);
        for (const equation of solution.querySelectorAll('.worked-math')) {
          const working = equation.textContent;
          assert.ok(working.includes(String.raw`\begin{aligned}`));
          const lines = working.split(String.raw`\\`);
          assert.ok(lines.length > 1);
          assert.ok(lines.every(line => (line.match(/=|\\approx/g) ?? []).length <= 1));
        }
        assert.ok([...solution.querySelectorAll('[data-equation-ref]')]
          .every(ref => equationNumbers.has(ref.dataset.equationRef)));
      }
    }
    for (const [root, selectors] of [
      [worked, ['[data-solution-key="problem-7-2"]', '[data-unit-key="a-level-2566-11"]', '[data-unit-key="a-level-2568-9"]', '[data-unit-key="spectrum"]']],
      [extraWorked, ['[data-solution-key="problem-6-1"]', '[data-solution-key="problem-6-2"]', '[data-solution-key="problem-6-3"]', '[data-unit-key="single-data"]']],
      [reviews, ['[data-example-number="8"]', '[data-example-number="9"]', '[data-example-number="10"]']],
    ]) {
      for (const selector of selectors) {
        const solution = root.querySelector(selector)?.querySelector('.worked-solution');
        assert.ok(solution, selector);
        const working = [...solution.querySelectorAll('.worked-math')];
        const start = working.findIndex(block => block.textContent.includes(String.raw`\quad(1)`));
        assert.ok(start >= 0 && working[start].textContent.includes(String.raw`\quad(2)`), selector);
        assert.ok(working[start].nextElementSibling.matches('.worked-transition'), selector);
        assert.ok(working[start + 1].textContent.includes(String.raw`\frac`), selector);
      }
    }
    for (const root of [worked, extraWorked]) {
      for (const unit of root.querySelectorAll('[data-unit-key]:has(.worked-part-prompt)')) {
        const prompts = [...unit.querySelectorAll('.task-grid > .task p:first-child')].map(p => p.textContent);
        const keyPrompts = [...unit.querySelectorAll('.worked-part-prompt')].map(p => p.textContent);
        assert.deepEqual(keyPrompts, prompts, unit.dataset.unitKey);
      }
    }
    assert.ok([...worked.querySelectorAll('[data-equation-ref]')]
      .every(ref => equationNumbers.has(ref.dataset.equationRef)));
    const recall = student.querySelectorAll('[data-unit-key^="write-equations-"] .chapter-equation');
    assert.equal(recall.length, 20);
    assert.ok([...recall].every(box => box.firstElementChild.textContent.trim() === ''));
    assert.equal(worked.querySelectorAll('[data-unit-key^="write-equations-"] .chapter-equation.filled').length, 20);
    assert.equal(worked.querySelector('[data-unit-key^="write-equations-"] [data-combined-equation="5"] div').textContent, sine);
    for (const sheet of [workedNote, worked, extraWorked]) {
      assert.ok([...sheet.querySelectorAll('[data-tex], p, figcaption')].every(el =>
        !/\\tan\\theta|\btan\s*θ/.test(el.dataset.tex ?? el.textContent)));
    }
  }
});
