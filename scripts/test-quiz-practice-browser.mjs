import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// Real authored questions and player DOM; local synthetic guest progress only.
// Block every non-local request, including AI. No live student account or data.
const root = fileURLToPath(new URL('../', import.meta.url));
const directory = process.env.QA_BUILT === '1' ? resolve(root, 'dist') : resolve(root, 'public');
const prefix = '/learning-hub/';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (!pathname.startsWith(prefix)) throw Error('Outside player');
    const file = resolve(directory, decodeURIComponent(pathname.slice(prefix.length)));
    if (!file.startsWith(directory + sep)) throw Error('Outside artifact');
    let bytes = await readFile(file);
    if (pathname.endsWith('/templates/quiz-template.html')) {
      bytes = String(bytes).replace('data-question-id="q1"', 'data-question-id="q1" data-time-limit="2"')
        .replace('data-question-id="q2"', 'data-question-id="q2" data-parallel-number="1"')
        .replace('<header', `<aside hidden data-study-card data-for-questions="q1">
          <p data-card-front data-th="หน่วยแรง" data-en="Unit of force">หน่วยแรง</p>
          <p data-card-back>Newton</p></aside>
          <aside hidden data-study-formula>F = ma</aside>
          <aside hidden data-study-note><p data-th="แรงลัพธ์" data-en="Net force">แรงลัพธ์</p></aside>
          <aside hidden data-study-example><h3 data-th="ตัวอย่าง" data-en="Example">ตัวอย่าง</h3>
            <p>\\(F = 2 \\times 3 = 6\\,N\\)</p></aside>
          <aside hidden data-study-card data-study-topic="Acceleration" data-for-questions="q2"><p data-card-front>Acceleration</p><p data-card-back>m/s²</p></aside><header`);
    }
    res.setHeader('Content-Type', ({ '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.png':'image/png', '.svg':'image/svg+xml', '.json':'application/json' })[extname(file)] || 'application/octet-stream');
    res.end(bytes);
  } catch { res.writeHead(404); res.end('Not found'); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE, ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) });
  const context = await browser.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true });
  await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(6000); page.on('pageerror', error => errors.push(error.message));
  const state = () => page.evaluate(() => LearningHubQuiz.getState());

  if (process.env.QA_BUILT === '1') {
    await page.goto(origin + prefix + 'index.html#physics/bank/b-746a471754733ee41d2e7c4d/practice-4-1');
    await page.click('#guest-button');
    await page.click('.hub-actions [data-language="both"]');
    assert.equal(await page.evaluate(() => localStorage.getItem('learning-hub-language')), 'both');
    const player = page.frameLocator('.workspace-window iframe');
    await player.locator('[data-current-prompt] .quiz-translation').waitFor();
    await player.locator('.quiz-drag-body .quiz-translation').first().waitFor();
    await player.locator('[data-language-button="en"]').click();
    await page.waitForSelector('.hub-actions [data-language="en"][aria-pressed=true]');
    await page.click('.hub-actions [data-language="both"]');
    await player.locator('[data-current-prompt] .quiz-translation').waitFor();
    await page.evaluate(() => {
      // Check available space with the signed-in controls, but no live account.
      document.querySelector('#role-button').hidden = false;
      document.querySelector('#presence-button').hidden = false;
    });
    for (const width of [1280, 1024, 820, 390, 360, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const bar = page.locator('.hub-topbar');
      const bounds = await bar.evaluate(el => [el.clientWidth, el.scrollWidth]);
      assert.equal(bounds[0], bounds[1], 'Hub width ' + width);
      if (process.env.QA_OUTPUT_DIR) await bar.screenshot({path: process.env.QA_OUTPUT_DIR+'/top-'+width+'.png'});
    }
    await page.reload();
    await page.waitForSelector('[data-language="both"][aria-pressed="true"]', {state:'attached'});
    assert.equal(await page.locator('html').getAttribute('lang'), 'th');
  }
  await page.setViewportSize({ width: 390, height: 860 });
  await page.goto(origin + prefix + 'pages/tools/quiz-player.html?content=../../content/templates/quiz-template.html');
  await page.waitForSelector('[data-confirm-answer]');
  const mode = async language => {
    await page.evaluate(mode => window.postMessage({ type: 'learning-hub-context',
      language: mode === 'en' ? 'en' : 'th', bilingual: mode === 'both', identity: { status: 'guest' } }, location.origin), language);
    await page.waitForSelector(`[data-language-button="${language}"][aria-pressed=true]`);
  };
  const output = resolve(root, process.env.QA_OUTPUT_DIR || 'qa-output');
  await mkdir(output, {recursive:true});
  const labels = [
    ['giveup-button', 'ยอมแพ้', 'Give up'], ['skip-button', 'ข้ามไว้ก่อน', 'Skip for now'],
    ['previous-button', 'ก่อนหน้า', 'Previous'], ['next-button', 'ถัดไป', 'Next'],
    ['hint-button', 'คำใบ้', 'Hint'], ['submit-all', 'ตรวจคำตอบทั้งหมด', 'Submit all answers'],
    ['confirm-answer', 'ยืนยันคำตอบข้อนี้', 'Confirm answer'], ['summary-open', 'สรุป', 'Review'],
    ['print-current', 'เฉพาะข้อนี้', 'Current question'],
  ];
  for (const language of ['both','th','en','both']) {
    await mode(language);
    for (const [key, th, en] of labels) {
      const caption = await page.textContent('[data-' + key + ']');
      assert.equal(caption.includes(th), language !== 'en', key + ' TH in ' + language);
      assert.equal(caption.includes(en), language !== 'th', key + ' EN in ' + language);
    }
  }
  for (const width of [820, 320, 390]) {
    await page.setViewportSize({width, height:860});
    const controls = page.locator('.quiz-action-dock');
    assert.ok(await controls.evaluate(el => [...el.querySelectorAll('button')].every(b =>
      b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= innerWidth + 1)), 'controls ' + width);
    await controls.screenshot({path:resolve(output, 'quiz-variant-controls-' + width + '.png')});
  }
  const prompt = page.locator('[data-current-prompt]');
  assert.match(await prompt.innerText(), /ส่วนใด.*?Which part/s);
  assert.match(await page.locator('.quiz-option').first().innerText(), /ไฟล์.*?Each content file/s);
  assert.equal(await page.locator('.quiz-option .quiz-translation').count(), 3);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  if (process.env.QA_OUTPUT_DIR) await page.screenshot({path: process.env.QA_OUTPUT_DIR+'/paired.png', fullPage:true});
  await page.click('[data-quiz-study]');
  assert.match(await page.innerText('[data-study-body]'), /Unit of force/);
  await page.click('[data-practice-study] footer button');
  assert.match(await page.innerText('[data-study-body]'), /Newton/);
  await page.click('[data-study-close]');
  await page.click('[data-study-kind="formulas"]');
  assert.match(await page.innerText('[data-study-body]'), /F = ma/);
  await page.click('[data-study-close]');
  for (const [kind, phrase] of [['notes', 'Net force'], ['examples', 'Example']]) {
    await page.click('[data-study-kind="' + kind + '"]');
    assert.ok((await page.innerText('[data-study-body]')).includes(phrase));
    await page.click('[data-study-close]');
  }
  await page.click('[data-open-print]');
  await page.selectOption('[data-export-format]', 'cards');
  await page.selectOption('[data-resource-topic]', 'Acceleration');
  assert.equal(await page.locator('[data-resource-list] input:checked').inputValue(), '1');
  await page.selectOption('[data-export-language]', 'en');
  await page.waitForSelector('[data-language-button="en"][aria-pressed=true]');
  assert.equal(await page.locator('[data-resource-list] input:checked').inputValue(), '1');
  await page.selectOption('[data-export-language]', 'both');
  await page.waitForSelector('[data-language-button="both"][aria-pressed=true]');
  await page.click('[data-resource-current]');
  assert.equal(await page.locator('[data-resource-list] input:checked').count(), 1);
  await page.click('[data-resource-none]');
  assert.ok(await page.isDisabled('[data-print-resource]'));
  await page.click('[data-resource-all]');
  await page.screenshot({path: resolve(output, 'quiz-variant-print-picker.png')});
  async function capture(kind) {
    const base = resolve(output, 'quiz-variant-paper-' + kind);
    const pdf = await page.pdf({path:base+'.pdf', preferCSSPageSize:true, printBackground:true});
    assert.ok(pdf.length > 1000 && pdf.toString('ascii',0,5)==='%PDF-');
    console.log('PDF',kind,pdf.length,'bytes');
    // Render the actual paginated PDF with the same local PDF.js as the Hub.
    const pages = await page.evaluate(async base64 => {
      const vendor = new URL('../../vendor/pdfjs-6.4.299/legacy/build/', location.href);
      const viewer = await import(new URL('pdf.min.mjs', vendor).href);
      viewer.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', vendor).href;
      const task = viewer.getDocument({data: Uint8Array.from(atob(base64), c => c.charCodeAt(0))});
      const doc = await task.promise;
      const images = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const sheet = await doc.getPage(i);
        const viewport = sheet.getViewport({scale: 1});
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await sheet.render({canvas, viewport}).promise;
        images.push({text: (await sheet.getTextContent()).items.map(item => item.str).join(' '), width: viewport.width, height: viewport.height, png: canvas.toDataURL().split(',')[1]});
      }
      await task.destroy();
      return images;
    }, pdf.toString('base64'));
    assert.ok(pages.length);
    for (const [i, sheet] of pages.entries()) {
      await writeFile(base + '-' + (i + 1) + '.png', Buffer.from(sheet.png,'base64'));
      assert.ok(Math.abs(sheet.width - 595) < 3 && Math.abs(sheet.height - 842) < 3,
        'A4 ' + kind + ' page ' + (i+1) + ' measured ' + sheet.width + ' x ' + sheet.height);
    }
    return pages;
  }
  const expected = {cards:'Newton', formulas:'F = ma', notes:'Net force', examples:'Example',
    summary:'Content-only quiz structure', worksheet:'Which part', answer:'Answer B'};
  for (const [kind, phrase] of Object.entries(expected)) {
    await page.selectOption('[data-export-format]',kind);
    await page.evaluate(async kind => {
      if (!LearningHubPrint.prepare(kind)) throw Error('Could not build ' + kind);
      await LearningHubPrint.typesetPrint();
    },kind);
    await page.emulateMedia({media:'print'});
    const host = page.locator('[data-print-host]');
    assert.ok((await host.innerText()).includes(phrase),kind);
    if (kind !== 'answer') assert.equal(await host.locator('[data-question-solution]').count(),0);
    if (kind === 'examples') assert.ok(await host.locator('mjx-container').count());
    if (kind === 'cards') assert.equal(await host.locator('.study-paper-cards article').count(),2);
    await capture(kind);
    await page.evaluate(() => LearningHubPrint.restore());
    await page.emulateMedia({media:'screen'});
  }
  await page.selectOption('[data-export-format]', 'worksheet');
  await page.click('[data-print-dialog-close]');
  await page.click('[data-confirm-answer]');
  assert.equal(await page.locator('.quiz-option').first().isEnabled(), true);
  await page.click('[data-quiz-clock] button');
  await page.waitForFunction(() => document.querySelector('[data-countdown]').textContent === '0:00');
  await page.locator('.quiz-option').nth(1).click();
  await page.click('[data-confirm-answer]');
  await mode('en');
  assert.doesNotMatch(await prompt.innerText(), /ส่วนใด/);
  assert.equal((await state()).answers.q1, 'b');
  await page.evaluate(() => LearningHubQuiz.flushLocal());
  await page.reload();
  await page.waitForSelector('[data-confirm-answer]');
  assert.equal(await page.locator('.quiz-option').first().isDisabled(), true);
  await page.click('[data-confirm-answer]');
  page.once("dialog", dialog => dialog.accept());
  await page.click('[data-clear-answer]');
  assert.equal((await state()).answers.q1, undefined);
  await page.locator('.quiz-option').nth(1).click();
  await page.click('[data-language-button="both"]');
  await page.click('[data-open-print]');
  const ids = () => page.evaluate(() => LearningHubPrint.getSelectedQuestionIds());
  await page.click('[data-print-parallel]');
  assert.deepEqual(await ids(), ['q2']);
  await page.click('[data-print-current]');
  assert.deepEqual(await ids(), ['q1']);
  await page.click('[data-print-dialog-close]');
  await page.evaluate(async () => { LearningHubPrint.prepare('worksheet'); await LearningHubPrint.typesetPrint(); });
  await page.emulateMedia({media:'print'});
  const paper = page.locator('.quiz-print-content.activity-print-document');
  assert.match(await paper.innerText(), /ส่วนใด.*?Which part/s);
  assert.equal(await paper.locator('[data-question-solution], [data-study-card]').count(), 0);
  if (process.env.QA_OUTPUT_DIR) await page.pdf({path: process.env.QA_OUTPUT_DIR+'/paired.pdf', preferCSSPageSize:true});
  await page.evaluate(() => { LearningHubPrint.restore(); LearningHubPrint.prepare('answer'); });
  assert.match(await paper.locator('[data-question-solution]').innerText(), /ตอบ B.*Answer B/s);
  await page.evaluate(() => LearningHubPrint.restore());
  await page.emulateMedia({media:'screen'});
  await page.click('[data-submit-all]');
  await page.locator('.quiz-results, [data-evidence-warning-continue]:visible').first().waitFor();
  if (await page.isVisible('[data-evidence-warning-continue]')) await page.click('[data-evidence-warning-continue]');
  await page.waitForSelector('.quiz-results');
  assert.match(await page.innerText("[data-round-history]"), /1[/]2/);
  await page.click('[data-open-print]');
  await page.selectOption('[data-export-format]', 'reviewed');
  await page.evaluate(() => { LearningHubPrint.selectAll(); LearningHubPrint.prepare('reviewed'); });
  assert.match(await paper.locator('.quiz-paper-score').textContent(), /1 \/ 2$/);
  await page.evaluate(() => LearningHubPrint.restore());
  await page.selectOption('[data-export-format]', 'worksheet');
  await page.click('[data-print-remaining]');
  assert.deepEqual(await ids(), ['q2']);
  await page.click('[data-print-dialog-close]');
  await page.click('[data-retry]');
  assert.equal((await state()).attempt, 2);
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.screenshot({path:resolve(output,'quiz-variant-study-tablet.png')});
  for (const keep of ['formulas', 'none']) {
    await page.evaluate(keep => {
      const root = document.querySelector('[data-quiz-print-source] [data-learning-activity-content]');
      root.dataset.autoCards = 'off';
      root.querySelectorAll('[data-study-note],[data-study-example],[data-study-card],[data-quiz-summary-content]').forEach(node => node.remove());
      if (keep === 'none') root.querySelector('[data-study-formula]').remove();
    }, keep);
    await mode(keep === 'none' ? 'th' : 'en');
    const expected = keep === 'none' ? [] : [keep];
    assert.deepEqual(await page.locator('[data-study-kind]').evaluateAll(nodes => nodes.map(n => n.dataset.studyKind)), expected);
    await page.click('[data-open-print]');
    assert.deepEqual(await page.locator('[data-export-format] option').evaluateAll(nodes => nodes.map(n => n.value)), ['worksheet','answer','continue','work',...expected]);
    await page.click('[data-print-dialog-close]');
  }
  await mode('both');
  await page.click('[data-giveup-button]');
  assert.match(await page.innerText('[data-giveup-button]'), /ยอมแพ้แล้ว.*Gave up/s);
  assert.ok(await page.isDisabled('[data-giveup-button]'));
  await mode('en');
  assert.doesNotMatch(await page.innerText('[data-giveup-button]'), /ยอมแพ้/);
  await mode('both');
  assert.match(await page.innerText('[data-giveup-button]'), /ยอมแพ้แล้ว.*Gave up/s);
  console.log('PASS TH, EN and bilingual controls, widths and give-up state');
  if (process.env.QA_BUILT === '1') {
    // Exercise a published local paper next to an A-Level Sheet chapter with no live requests.
    await page.route('https://script.google.com/**', route => route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: { ok: true, data: {schemaVersion: 1, subjectId: 'physics', sets: [{
        bankKey: 'b-' + 'a'.repeat(24), legacyId: 'sample', title: 'Sample',
        path: ['Physics', 'Learning hub', 'A-Level', 'Sample'], questionCount: 1,
      }] } },
    }));
    await page.goto(origin + prefix + 'index.html#physics/bank');
    if (await page.isVisible('#guest-button')) await page.click('#guest-button');
    const bank = page.frameLocator('#hub-page-frame');
    const picker = bank.locator('[data-bank-chapter]');
    await picker.selectOption('chapter:A-Level');
    await page.waitForURL(url => url.hash.includes('/bank/chapter/c-'));
    await picker.selectOption('chapter:kru-nix-past-papers');
    const chapter = '#physics/bank/chapter/c-7cc99a9155286b0ac57649f4';
    await page.waitForURL(url => url.hash === chapter);
    const paperButton = bank.locator('[data-bank-cards] button').filter({hasText:'Y12'}).filter({hasText: /ชุดคู่ขนาน|Paper B/i});
    const period = bank.locator('[data-paper-period="2026-2"]');
    await period.waitFor();
    assert.equal(await bank.locator('[data-paper-section]').count(), 0);
    assert.equal(await paperButton.count(), 0);
    await period.click();
    assert.deepEqual(await bank.locator('[data-paper-section]').evaluateAll(nodes =>
      nodes.map(node => node.dataset.paperSection)), ['parallel', 'actual', 'assessment']);
    assert.equal(await bank.locator('[data-paper-section="parallel"] + button').count(), 1);
    await bank.locator('[data-paper-section="assessment"] ~ button').filter({hasText:/แบบทดสอบย่อย|Mini Quiz/i}).first().waitFor();
    await paperButton.waitFor();
    await bank.locator('[data-bank-back]').click();
    await period.waitFor();
    assert.equal(await bank.locator('[data-paper-section]').count(), 0);
    assert.equal(await paperButton.count(), 0);
    await period.click();
    await bank.locator('[data-bank-search]').fill('AY26');
    await page.screenshot({path:resolve(output,'quiz-variant-y12-bank.png')});
    await paperButton.click();
    await page.waitForURL(url => url.hash === chapter + '/y12-physics-ay26-t2-01');
    const player = page.frameLocator('.workspace-window iframe');
    await player.locator('[data-current-prompt]').waitFor();
    const source = player.locator('[data-quiz-print-source]');
    assert.equal(await source.locator('[data-question]').count(), 20);
    assert.equal(await source.locator('[data-question-type="number"]').count(), 5);
    assert.equal(await source.locator('[data-parallel-number]').count(), 20);
    assert.equal(await source.locator('[data-study-card]').count(), 73);
    assert.equal(await source.locator('[data-study-formula]').count(), 20);
    const figures = await source.locator('img').evaluateAll(async images => {
      const urls = [...new Set(images.map(img => img.src))];
      await Promise.all(urls.map(url => { const img = new Image(); img.src = url; return img.decode(); }));
      return urls.length;
    });
    assert.equal(figures, 57); // 29 study figures and 28 in Paper B.
    assert.equal(await source.locator('[data-question] img').evaluateAll(images => new Set(images.map(img => img.src)).size), 28);
    await page.screenshot({path:resolve(output,'quiz-variant-y12-quiz.png')});
    await player.locator('[data-open-print]').click();
    await player.locator('[data-export-format]').selectOption('worksheet');
    assert.match(await player.locator('[data-paper-count]').innerText(), /30$/);
    await player.locator('[data-print-parallel]').click();
    assert.match(await player.locator('[data-paper-count]').innerText(), /30$/);
    const paper = await player.locator('body').evaluate(() => {
      try {
        if (!LearningHubPrint.prepare('worksheet')) throw Error('Could not build Paper B');
        const copy = document.querySelector('.activity-print-document');
        return {
          ids: [...copy.querySelectorAll('[data-question]')].map(q => q.dataset.questionId),
          marks: [...copy.querySelectorAll('.quiz-paper-number')].map(n => n.textContent.match(/\[(\d+)\]/)?.[1]),
          banner: copy.querySelector('.activity-print-mode-banner').textContent,
          answers: copy.querySelectorAll('[data-question-solution], [data-answer]').length
        };
      } finally { LearningHubPrint.restore(); }
    });
    assert.deepEqual(paper.ids, Array.from({length:20}, (_,i) => 'q' + (3*i + 2)));
    assert.deepEqual(paper.marks, [...Array(15).fill('1'), ...Array(5).fill('3')]);
    assert.match(paper.banner, /Paper B.*30$/);
    assert.equal(paper.answers, 0);
    assert.ok(await player.locator('[data-print-select-all]').isDisabled());
    await player.locator('[data-print-current]').click();
    assert.match(await player.locator('[data-paper-count]').innerText(), /1$/);
    await player.locator('[data-print-select-all]').click();
    assert.match(await player.locator('[data-paper-count]').innerText(), /30$/);
    await player.locator('[data-print-dialog-close]').click();
    console.log('PASS Kru Nix past paper picker, Y12 quiz, parallel set, cards and figures');
    assert.equal(await player.locator('button[data-sim-id]').count(), 0);
    await player.locator('.quiz-navigator summary').click();
    await player.locator('[data-question-jump="1"]').click();
    const simulationButton = player.locator('[data-practice-actions] button[data-sim-id="water-interference"]');
    assert.equal(await player.locator('button[data-sim-id]').count(), 1);
    assert.equal(await simulationButton.evaluate(el => el.nextElementSibling?.hasAttribute('data-confirm-answer')), true);
    await simulationButton.click();
    const tank = page.locator('[data-tool-id="content-simulation-water-interference--y12-q5"]');
    const ripple = tank.frameLocator('iframe');
    await ripple.locator('#opposite[aria-pressed="true"]').waitFor();
    assert.equal(await ripple.locator('#delta').isChecked(), false);
    await ripple.locator('#delta').check();
    assert.equal(await ripple.locator('#ratio').textContent(), '= 1.50');
    await ripple.locator('#formula-title').click();
    await ripple.locator('#half.constructive .sim-equation svg').waitFor();
    assert.equal(await ripple.locator('mjx-assistive-mml').count(), 0);
    await ripple.locator('#math [data-tex]:not([data-typeset="ready"])').first().waitFor({ state: 'detached' });
    assert.equal(await ripple.locator('#math [data-mml-node="merror"]').count(), 0);
    assert.equal(await ripple.locator('#exact').textContent(), '= 3.75 cm');
    const equation = await ripple.locator('#half .sim-equation svg').elementHandle();
    await ripple.locator('#same').click();
    await ripple.locator('#integer.constructive').waitFor();
    await ripple.locator('#Q').click();
    assert.equal(await ripple.locator('#estimate').textContent(), '= 5.00 cm');
    assert.ok(await equation.evaluate(el => el.isConnected), 'Probe and phase changes reuse the typeset formula');
    await tank.locator('.is-close').click();
    await tank.waitFor({state:'detached'});
    assert.equal(await player.locator('[data-question-position]').innerText(), 'Q2/20');
    await player.locator('[data-question-jump="2"]').click();
    assert.equal(await player.locator('button[data-sim-id]').count(), 0);
  }

  if (process.env.QA_BUILT === '1') {
    await page.route('https://script.google.com/**', route => route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: { ok: true, data: {schemaVersion: 1, subjectId: 'chemistry', sets: [{
        bankKey: 'b-' + 'b'.repeat(24), legacyId: 'sample', title: 'Sample',
        path: ['Chemistry', 'Learning hub', 'A-Level', 'Sample'], questionCount: 1,
      }] } },
    }));
    await page.goto(origin + prefix + 'index.html#chemistry/bank');
    if (await page.isVisible('#guest-button')) await page.click('#guest-button');
    const bank = page.frameLocator('#hub-page-frame');
    await bank.locator('[data-bank-chapter]').selectOption('chapter:kru-nix-past-papers');
    await bank.locator('[data-bank-search]').fill('AY26');
    const period = bank.locator('[data-paper-period="2026-2"]');
    await period.waitFor();
    assert.equal(await bank.locator('[data-bank-cards] button').filter({hasText:'Y12'}).filter({hasText: /ชุดคู่ขนาน|Paper B/i}).count(), 0);
    await period.click();
    assert.deepEqual(await bank.locator('[data-paper-section]').evaluateAll(nodes =>
      nodes.map(node => node.dataset.paperSection)), ['parallel', 'actual', 'assessment']);
    assert.equal(await bank.locator('[data-paper-section="parallel"] + button').count(), 1);
    await bank.locator('[data-paper-section="assessment"] ~ button').filter({hasText:/แบบทดสอบย่อย|Mini Quiz/i}).first().waitFor();
    await bank.locator('[data-bank-cards] button').filter({hasText:'Y12'}).filter({hasText: /ชุดคู่ขนาน|Paper B/i}).click();
    await page.waitForURL(url => url.hash === '#chemistry/bank/chapter/c-7cc99a9155286b0ac57649f4/y12-chemistry-ay26-t2-01');
    const player = page.frameLocator('.workspace-window iframe[src*="chemistry"]');
    await player.locator('[data-current-prompt]').waitFor();
    const source = player.locator('[data-quiz-print-source]');
    assert.equal(await source.locator('[data-question]').count(), 20);
    assert.equal(await source.locator('[data-question-context] table').count(), 5);
    assert.equal(await source.locator('[data-question-context] img').evaluateAll(async images => {
      await Promise.all(images.map(img => { img.loading = 'eager'; return img.decode(); }));
      return images.length;
    }), 5);
    await player.locator('.quiz-navigator summary').click();
    await player.locator('[data-question-jump="15"]').click();
    for (const [slot, value] of [['a','yes'],['b','no'],['c','no']]) {
      await player.locator('button[data-item-id="' + value + '"]').click();
      await player.locator('button[data-slot-id="' + slot + '"]').click();
    }
    await player.locator('[data-confirm-answer]').click();
    assert.ok(await player.locator('button[data-slot-id="a"]').isDisabled());
    await player.locator('[data-next-button]').click();
    assert.equal(await player.locator('[data-question-position]').innerText(), 'Q17/20');
    await player.locator('[data-open-print]').click();
    await player.locator('[data-export-format]').selectOption('worksheet');
    assert.match(await player.locator('[data-paper-count]').innerText(), /30$/);
    const printed = await player.locator('body').evaluate(() => {
      const output = [];
      for (const kind of ['worksheet','answer']) {
        try {
          if (!LearningHubPrint.prepare(kind)) throw Error('No print output');
          const copy = document.querySelector('.activity-print-document');
          output.push([copy.querySelectorAll('[data-question]').length,
            copy.querySelectorAll('[data-question-solution]').length,
            copy.querySelectorAll('[data-question-solution] table').length,
            [...copy.querySelectorAll('[data-drop-slot]')].map(el => el.textContent)]);
        } finally { LearningHubPrint.restore(); }
      }
      return output;
    });
    assert.deepEqual(printed, [[20,0,0,['______','______','______']], [20,20,3,['A','B','B']]]);
    console.log('PASS Chemistry Y12 Paper B chapter, repeatable answers, ICF and ICE print');
  }

  // Local-only test attempt. Write in a real notebook, then reload from storage.
  await page.goto('about:blank');
  const url = name => origin + prefix + 'pages/tools/quiz-player.html?content=../../content/' + name;
  // Paper B uses numbered options to distinguish them from statements A–C.
  // Q16 is numeric and worth all three marks, unlike Chemistry's partial credit.
  for (const [force, expected] of [['17.001',27],['17',30]]) {
    await page.goto(origin + prefix + 'content/templates/quiz-template.html');
    await page.evaluate(force => {
      const answers = Object.fromEntries([...'425135142324135'].map((a,i) => ['q'+(i+1),a]));
      Object.assign(answers, {q16:force,q17:'75.0',q18:'45',q19:'70.00',q20:'5'});
      localStorage.setItem('learning-hub-quiz:v1:guest:phy-y11-t2-paper-b', JSON.stringify({version:2,answers}));
    }, force);
    await page.goto(url('physics/kru-nix/y11-ay26-t2-01/quiz.html'));
    await page.waitForSelector('[data-submit-all]');
    assert.deepEqual(await page.locator('.quiz-option-letter').allTextContents(), ['1','2','3','4','5']);
    const source = page.locator('[data-quiz-print-source]');
    assert.equal(await source.locator('[data-study-card]').count(), 66);
    assert.equal(await source.locator('[data-question-type="number"]').count(), 5);
    assert.equal(await source.locator('[data-question-id="q20"] [data-question-context] img').count(), 1);
    await page.click('[data-submit-all]');
    await page.locator('.quiz-results, [data-evidence-warning-continue]:visible').first().waitFor();
    if (await page.isVisible('[data-evidence-warning-continue]')) await page.click('[data-evidence-warning-continue]');
    await page.waitForSelector('.quiz-results');
    assert.ok((await page.innerText('[data-paper-result]')).endsWith(expected + '/30'));
  }
  console.log('PASS Physics Y11 Paper B numbered choices, study cards and scoring');

  // Y13 scores each decision independently. An empty slot must never count as No.
  for (const [decisions, expected] of [[{b:'yes',c:'yes'},29],[{a:'yes',b:'yes',c:'yes'},29],[{a:'no',b:'yes',c:'yes'},30]]) {
    await page.goto(origin + prefix + 'content/templates/quiz-template.html');
    await page.evaluate(decisions => {
      const answers = Object.fromEntries([...'24153423152534'].map((a,i) => ['q'+(i+1),a]));
      Object.assign(answers, {q15:decisions,q16:'9',q17:'5.0',q18:'0.30',q19:'3',q20:'15'});
      localStorage.setItem('learning-hub-quiz:v1:guest:phy-y13-t2-paper-b', JSON.stringify({version:2,answers}));
    }, decisions);
    await page.goto(url('physics/kru-nix/y13-ay26-t2-01/quiz.html'));
    await page.waitForSelector('[data-submit-all]');
    assert.deepEqual(await page.locator('.quiz-option-letter').allTextContents(), ['1','2','3','4','5']);
    const source = page.locator('[data-quiz-print-source]');
    assert.equal(await source.locator('[data-study-card]').count(), 66);
    assert.equal(await source.locator('[data-question-type="number"]').count(), 5);
    assert.equal(await source.locator('[data-question-id="q8"] [data-question-context] img').count(), 1);
    assert.equal(await source.locator('[data-question-id="q17"] tbody tr').count(), 2);
    assert.equal(await source.locator('[data-question-id="q19"]').getAttribute('data-unit-en'), '');
    await page.click('[data-submit-all]');
    await page.locator('.quiz-results, [data-evidence-warning-continue]:visible').first().waitFor();
    if (await page.isVisible('[data-evidence-warning-continue]')) await page.click('[data-evidence-warning-continue]');
    await page.waitForSelector('.quiz-results');
    assert.ok((await page.innerText('[data-paper-result]')).endsWith(expected + '/30'));
  }
  console.log('PASS Physics Y13 Paper B blank, wrong and correct decisions');

  // Check paper marks independently of the standard per-question mastery record.
  for (const [last, expected] of [['yes',29],['no',30]]) {
    await page.goto(origin + prefix + 'content/templates/quiz-template.html');
    await page.evaluate(last => {
      const answers = Object.fromEntries([...'cbbaadbdbbcdabe'].map((a,i) => ['q'+(i+1),a]));
      Object.assign(answers, {q16:{a:'yes',b:'no',c:last},q17:'11',q18:'11.3',q19:'5.50',q20:'0.12'});
      localStorage.setItem('learning-hub-quiz:v1:guest:chem-y12-t2-paper-b', JSON.stringify({version:2,answers}));
    }, last);
    await page.goto(url('chemistry/kru-nix/y12-ay26-t2-01/quiz.html'));
    await page.waitForSelector('[data-submit-all]');
    await page.click('[data-submit-all]');
    await page.locator('.quiz-results, [data-evidence-warning-continue]:visible').first().waitFor();
    if (await page.isVisible('[data-evidence-warning-continue]')) await page.click('[data-evidence-warning-continue]');
    await page.waitForSelector('.quiz-results');
    assert.ok((await page.innerText('[data-paper-result]')).endsWith(expected + '/30'));
  }
  console.log('PASS Chemistry Paper B marking including partial credit and equivalent decimals');

  // Clear guest progress on an inert same-origin page. The player saves on unload.
  await page.goto(origin + prefix + 'content/templates/quiz-template.html');
  await page.evaluate(() => {
    localStorage.removeItem('learning-hub-quiz:v1:guest:quiz-template-test-v1');
    localStorage.setItem('learning-hub-quiz:v1:guest:physics-ipst-equilibrium-4-1-visual-review',
      JSON.stringify({version:2, answers:{'ruler-cm-distance':'32.5','horizontal-component-value':'\\frac{65}{2}'}}));
  });
  await page.goto(url('templates/quiz-template.html'));
  await page.waitForSelector('[data-working-toggle]');
  assert.equal(await page.isVisible('[data-reasoning-input]'), false);
  await mode('both');
  await page.locator('.quiz-option').first().click();
  await page.click('[data-working-toggle]');
  await page.click('[data-working-mode="text"]');
  await page.fill('[data-reasoning-input]', 'วิธีของฉัน <b>student</b> 12 N');
  await page.click('[data-working-mode="ink"]');
  const canvas = page.locator('[data-notebook-panel] canvas[data-notebook-canvas]');
  await canvas.waitFor();
  await page.waitForFunction(() => !document.querySelector('[data-notebook-panel] canvas').closest('[inert]'));
  await canvas.scrollIntoViewIfNeeded();
  const area = await canvas.boundingBox();
  await page.mouse.move(area.x + area.width * .2, area.y + area.height * .3);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width * .45, area.y + area.height * .55, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(900);
  await page.evaluate(() => LearningHubQuiz.flushLocal());
  await page.reload();
  await page.waitForSelector('[data-open-print]');
  await mode('both');
  await page.click('[data-open-print]');
  const format = page.locator('[data-export-format]');
  assert.equal(await format.locator('[value=reviewed]').count(), 0);
  await format.selectOption('continue');
  await page.selectOption('[data-progress-filter]', 'unfinished');
  assert.deepEqual(await ids(), ['q2']);
  await page.click('[data-print-select-all]');
  await page.evaluate(async () => {
    for (const option of document.querySelectorAll('[data-response-font] option')) {
      if (!option.value) continue;
      const faces = await document.fonts.load('14pt lh-' + option.value);
      if (!faces.length || faces[0].status !== 'loaded') throw Error('Font unavailable ' + option.value);
    }
  });
  assert.equal(await page.locator('[data-response-font] option').count(), 11);
  await page.selectOption('[data-response-font]', 'mali');
  await page.screenshot({path:resolve(output,'quiz-variant-work-picker.png')});
  const buildPaper = async kind => {
    await format.selectOption(kind);
    await page.evaluate(async kind => {
      if (!LearningHubPrint.prepare(kind)) throw Error('Invalid paper ' + kind);
      await LearningHubPrint.typesetPrint();
    }, kind);
    await page.emulateMedia({media:'print'});
  };
  const restorePaper = async () => {
    await page.evaluate(() => LearningHubPrint.restore());
    await page.emulateMedia({media:'screen'});
  };
  const saved = (await state()).answers;
  for (const kind of ['continue','work','notebook','worksheet','answer']) {
    await buildPaper(kind);
    const writing = ['continue','work'].includes(kind);
    assert.equal(await paper.locator('.quiz-paper-ink').count(), Number(writing || kind === 'notebook'), kind);
    assert.equal(await paper.locator('.quiz-paper-reasoning').count(), Number(writing), kind);
    assert.equal(await paper.locator('.quiz-paper-grade').count(), 0);
    if (writing) {
      assert.match(await paper.innerText(), /<b>student<\/b>/);
      assert.equal(await paper.locator('.quiz-paper-answer .quiz-paper-response').first().innerText(), 'A');
      assert.ok(await page.evaluate(() => document.fonts.check('14pt lh-mali')));
      assert.equal(await paper.locator('[data-question-solution], [data-question-hint]').count(), 0);
      assert.match(await paper.locator('.quiz-paper-score').innerText(), /\/ 2$/);
      assert.ok(await paper.locator('.quiz-paper-ink').evaluate(img => img.naturalHeight > 0 && img.naturalHeight < 900));
    }
    if (kind === 'notebook') assert.equal(await paper.locator('[data-question-prompt]').count(), 0);
    if (kind === 'continue') await capture('continue');
    await restorePaper();
  }
  await format.selectOption('work');
  await page.uncheck('[data-include-ink]');
  await page.uncheck('[data-include-reasoning]');
  await buildPaper('work');
  assert.equal(await paper.locator('.quiz-paper-ink, .quiz-paper-reasoning, [data-answer]').count(), 0);
  await restorePaper();
  assert.deepEqual((await state()).answers, saved);
  console.log('PASS saved answers, handwriting, notebook crop, font and worksheet privacy');

  await page.goto(url('physics/ipst/equilibrium/4-1-forces-and-equilibrium-review.html'));
  await page.waitForSelector('button[data-item-id="p1"]');
  await mode('en');
  await page.click('button[data-item-id="p1"]');
  await page.click('button[data-slot-id="s1"]');
  await page.click('[data-open-print]');
  await format.selectOption('continue');
  await page.selectOption('[data-progress-filter]','partial');
  assert.deepEqual(await ids(), ['book-forces']);
  await page.evaluate(() => LearningHubPrint.selectQuestions(id =>
    ['book-forces','single-rope-forces','two-rope-forces','sliding-incline-forces'].includes(id)));
  for (const [kind, values] of [['worksheet',['______','______']],['continue',['C','______']],['answer',['C','A']]]) {
    await buildPaper(kind);
    const first = paper.locator('[data-question]').first();
    assert.deepEqual(await first.locator('[data-drop-slot]').allTextContents(), values);
    assert.equal(await first.locator('[data-item-id]').count(), 4);
    if (kind === 'continue') {
      const pages = await capture('drag');
      assert.ok(pages.length > 1);
      for (const [index, sheet] of pages.entries()) {
        assert.match(sheet.text, /Name.*Class/s);
        assert.equal(sheet.text.includes('Score'), index === 0);
      }
    }
    await restorePaper();
  }
  await page.evaluate(() => LearningHubPrint.selectQuestions(id => id === 'ruler-cm-distance'));
  await buildPaper('work');
  assert.match(await paper.locator('.quiz-paper-answer').innerText(), /32[.]5 cm/);
  await restorePaper();
  await buildPaper('worksheet');
  assert.match(await paper.locator('.quiz-paper-workspace-caption').innerText(), /____ cm/);
  assert.equal(await paper.locator('.quiz-paper-response').count(), 0);
  await restorePaper();
  await page.evaluate(() => LearningHubPrint.selectQuestions(id => id === 'horizontal-component-value'));
  await buildPaper('work');
  assert.equal(await paper.locator('.quiz-paper-answer mjx-container').count(), 1);
  await restorePaper();
  console.log('PASS partial drag, distractors, key, multipage A4 identity and first-page score');
  await page.setViewportSize({width:820,height:1180});
  await page.goto(url('samples/quiz-four-types.html'));
  await page.waitForSelector('[data-open-print]');
  await mode('both');
  await page.click('[data-open-print]');
  await buildPaper('worksheet');
  assert.equal(await paper.locator('[data-question]').count(),4);
  assert.equal(await paper.locator('.quiz-grid-figure path').count(),2);
  assert.equal(await paper.locator('[data-question-solution], [data-answer]').count(),0);
  await capture('mixed-four');
  await restorePaper();
  console.log('PASS four-type authoring sample on bilingual A4');
  await page.goto(url('templates/quiz-grid-template.html'));
  await page.waitForSelector('.grid-pad svg');
  await mode('both');
  const pad = page.locator('.grid-pad');
  const gridPoint = async (x,y) => pad.evaluate((node,[x,y]) => {
    const svg=node.querySelector('svg');
    const point = new DOMPoint(x*40,svg.viewBox.baseVal.height-84-y*40).matrixTransform(svg.getScreenCTM());
    return [point.x,point.y];
  },[x,y]);
  const plot = async (x,y) => {
    await pad.scrollIntoViewIfNeeded();
    await page.touchscreen.tap(...await gridPoint(x,y));
  };
  const draw = async (x,y,u,v) => {
    await pad.scrollIntoViewIfNeeded();
    await page.mouse.move(...await gridPoint(x,y));
    await page.mouse.down();
    await page.mouse.move(...await gridPoint(u,v),{steps:6});
    await page.mouse.up();
  };
  const gridAnswers = async () => (await state()).answers['parallel-ray'];
  assert.equal(await page.locator('[data-reasoning-input]').count(),0);
  await plot(7,4);
  assert.deepEqual(await gridAnswers(),{focus:'p-7-4'});
  await page.click('[data-grid-undo]');
  assert.deepEqual(await gridAnswers(),{});
  await plot(8,4);
  await draw(4,6,14,6);
  await page.evaluate(() => LearningHubQuiz.flushLocal());
  await page.reload();
  await page.waitForSelector('.grid-pad svg');
  assert.deepEqual(await gridAnswers(),{focus:'p-8-4',incident:'p-4-6-14-6'});
  await mode('en');
  await page.click('[data-open-print]');
  await format.selectOption('continue');
  await page.selectOption('[data-progress-filter]','partial');
  assert.deepEqual(await ids(), ['parallel-ray']);
  for (const [kind,arrows] of [['worksheet',1],['continue',2],['answer',3]]) {
    await buildPaper(kind);
    assert.equal(await paper.locator('.quiz-grid-figure path').count(), arrows);
    assert.equal(await paper.locator('[data-grid-board],[data-grid-tool]').count(),0);
    if (kind !== 'answer') assert.equal(await paper.locator('[data-question-solution], [data-answer]').count(),0);
    if (kind === 'worksheet') assert.equal(await paper.locator('.quiz-grid-figure').getByText('F',{exact:true}).count(),0);
    const pages = await capture('grid-'+kind);
    assert.equal(pages.length,1);
    await restorePaper();
  }
  await page.click('[data-print-dialog-close]');
  await mode('both');
  assert.equal(await page.getAttribute('[data-grid-pick="reflected"]','aria-pressed'),'true');
  await plot(8,4);
  await plot(14,6);
  await page.click('[data-next-button]');
  await page.waitForSelector('[data-navigation-dialog][open]');
  assert.ok(await page.isHidden('[data-navigation-confirm]'));
  await page.click('[data-navigation-back]');
  await page.click('[data-grid-pick="reflected"]');
  await page.click('[data-grid-remove]');
  await plot(14,6);
  await plot(8,4);
  assert.equal((await gridAnswers()).reflected, 'p-14-6-8-4');
  for (const width of [390,820]) {
    await page.setViewportSize({width,height:1180});
    await pad.scrollIntoViewIfNeeded();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),true);
    await page.locator('.quiz-grid').screenshot({path:resolve(output,'quiz-variant-grid-'+width+'.png')});
  }
  await page.click('[data-next-button]');
  await page.waitForSelector('[data-navigation-confirm]:visible');
  await page.click('[data-navigation-back]');
  await page.click('[data-submit-all]');
  await page.waitForSelector('.quiz-results');
  assert.equal((await state()).latestScore.score,1);
  console.log('PASS grid TH/EN, touch, drag, undo, resume, paper, directed rays, all-or-nothing grading');
  await page.goto(origin+prefix+'pages/tools/grid-toolbox.html');
  const previewMirror=page.locator('#board [data-mirror]');
  await previewMirror.waitFor();
  const initial=await previewMirror.getAttribute('d');
  await page.locator('[name="radius"]').press('ArrowLeft');
  assert.notEqual(await previewMirror.getAttribute('d'),initial);
  await page.selectOption('[name="kind"]','convex');
  assert.equal(await previewMirror.getAttribute('data-mirror'),'convex');
  await page.selectOption('[name="facing"]','right');
  await page.click('[data-mode="key"]');
  assert.match(await page.locator('#source').inputValue(),/data-kind="dashed"/);
  await page.selectOption('[name="kind"]','plane');
  assert.equal(await previewMirror.getAttribute('data-mirror'),'plane');
  await page.click('button[type="reset"]');
  await page.waitForSelector('#board [data-mirror="concave"]');
  await page.setViewportSize({width:1280,height:1024});
  await page.screenshot({path:resolve(output,'quiz-variant-toolbox.png'),fullPage:true});
  await page.setViewportSize({width:820,height:1180});
  await page.click('[data-mode="try"]');
  await page.selectOption('[name="example"]','arc');
  await plot(4,4);
  await plot(10,10);
  await plot(16,4);
  await page.click('#check');
  assert.match(await page.locator('#score').innerText(),/1\/1/);
  await page.selectOption('[name="example"]','image');
  await plot(8,2);
  await page.click('#check');
  assert.match(await page.locator('#score').innerText(),/0\/1/);
  await plot(8,4);
  await page.click('#check');
  assert.match(await page.locator('#score').innerText(),/1\/1/);
  await page.goto(url('samples/quiz-grid-fish.html'));
  await page.waitForSelector('.grid-pad image');
  await mode('both');
  await page.evaluate(async()=>{
    const img=new Image();
    img.src=document.querySelector('.grid-pad image').getAttribute('href');
    await img.decode();
  });
  await plot(8,4);
  assert.deepEqual((await state()).answers.construct,{draw:'p-8-4'});
  await page.click('[data-open-print]');
  for (const [kind,num] of [['worksheet',1],['answer',2]]) {
    await buildPaper(kind);
    assert.equal(await paper.locator('.quiz-grid-figure image').count(),num);
    assert.equal((await capture('fish-'+kind)).length,1);
    await restorePaper();
  }
  await page.goto(url('samples/quiz-curved-mirror.html'));
  await page.waitForSelector('.grid-pad [data-mirror]');
  await mode('both');
  const curved=async()=>(await state()).answers['mirror-path'];
  await plot(10,6);
  await draw(2,8,15.83216,8);
  await page.click('[data-grid-undo]');
  assert.deepEqual(await curved(),{focus:'p-10-6'});
  await page.click('[data-grid-redo]');
  await page.evaluate(()=>LearningHubQuiz.flushLocal());
  await page.reload();
  await page.waitForSelector('.grid-pad svg');
  await mode('both');
  assert.deepEqual(await curved(),{focus:'p-10-6',incident:'p-2-8-15d83216-8'});
  await page.click('[data-open-print]');
  for (const [kind,count] of [['worksheet',0],['continue',1],['answer',2]]) {
    await buildPaper(kind);
    assert.equal(await paper.locator('path[data-mirror]').count(),1);
    assert.equal(await paper.locator('.quiz-grid-figure path:not([data-mirror])').count(),count);
    if (kind!=='answer') assert.equal(await paper.locator('[data-grid-tool],[data-answer],[data-question-solution]').count(),0);
    assert.equal((await capture('curved-'+kind)).length,1);
    await restorePaper();
  }
  await page.click('[data-print-dialog-close]');
  await page.setViewportSize({width:390,height:844});
  await plot(10,6);
  await plot(15.83216,8);
  await page.click('[data-next-button]');
  await page.waitForSelector('[data-navigation-dialog][open]');
  assert.ok(await page.isHidden('[data-navigation-confirm]'));
  await page.click('[data-navigation-back]');
  await page.click('[data-grid-pick="reflected"]');
  await plot(15.83216,8);
  await plot(10,6);
  assert.equal((await curved()).reflected,'p-15d83216-8-10-6');
  await page.locator('.quiz-grid').screenshot({path:resolve(output,'quiz-variant-curved-mobile.png')});
  await page.click('[data-submit-all]');
  await page.waitForSelector('.quiz-results');
  assert.equal((await state()).latestScore.score,1);
  console.log('PASS toolbox controls, curved snap points, redo, resume, print, reverse and score');
  await page.goto(origin+prefix+'pages/tools/grid-toolbox.html?example=lens');
  await page.waitForSelector('#board [data-lens="biconvex"]');
  await page.click('[data-mode="key"]');
  await page.setViewportSize({width:1280,height:1024});
  await page.screenshot({path:resolve(output,'quiz-variant-lens-toolbox.png'),fullPage:true});
  await page.selectOption('[name="mode"]','material');
  assert.match(await page.locator('#metrics').innerText(),/∞/);
  await page.selectOption('[name="shape"]','plano-concave');
  assert.match(await page.locator('#metrics').innerText(),/-16 cm/);
  assert.equal(await page.locator('[name=r1]').isVisible(),false);
  await page.selectOption('[name=example]','figure');
  await page.selectOption('[name=icon]','eye');
  await page.waitForSelector('#board [data-figure="eye"]');
  await page.setViewportSize({width:820,height:1180});
  for (const type of ['real','virtual']) {
    const real=type==='real';
    await page.goto(url('samples/quiz-lens-'+type+'.html'));
    await page.waitForSelector('.grid-pad [data-lens]');
    await mode('both');
    const x=real?6:10;
    await draw(x,10,14,10);
    await page.evaluate(()=>LearningHubQuiz.flushLocal());
    await page.reload();
    await page.waitForSelector('.grid-pad svg');
    assert.equal((await state()).answers['lens-path'].incident,'p-'+x+'-10-14-10');
    await mode('both');
    await page.click('[data-open-print]');
    for(const kind of ['worksheet','continue','answer']){
      await buildPaper(kind);
      assert.equal(await paper.locator('[data-lens]').count(),1);
      assert.equal(await paper.locator('[data-figure]').count(),kind==='answer'?2:1);
      assert.equal(await paper.locator('.quiz-grid-figure path[transform]:not([data-lens])').count(),kind==='worksheet'?0:kind==='continue'?1:3);
      if(kind!=='answer')assert.equal(await paper.locator('[data-grid-tool],[data-answer],[data-question-solution]').count(),0);
      assert.equal((await capture('lens-'+type+'-'+kind)).length,1);
      await restorePaper();
    }
    await page.click('[data-print-dialog-close]');
    await draw(14,10,real?22:18,real?6:12);
    await draw(x,10,real?22:18,6);
    if(!real) await draw(14,10,12,9);
    const foot=real?22:12,tip=real?6:9;
    await plot(foot,8);
    await plot(foot,16-tip);
    await page.click('[data-next-button]');
    await page.waitForSelector('[data-navigation-dialog][open]');
    assert.ok(await page.isHidden('[data-navigation-confirm]'));
    await page.click('[data-navigation-back]');
    await page.click('[data-grid-pick="picture"]');
    await page.setViewportSize({width:390,height:844});
    await plot(foot,8);
    await plot(foot,tip);
    await page.locator('.quiz-grid').screenshot({path:resolve(output,'quiz-variant-lens-'+type+'-mobile.png')});
    await page.click('[data-submit-all]');
    await page.waitForSelector('.quiz-results');
    assert.equal((await state()).latestScore.score,1);
    await page.setViewportSize({width:820,height:1180});
  }
  console.log('PASS lens geometry, presets, virtual extensions, print, touch, inverted image, resume and grading');
  const sizeSelect = page.locator('[data-grid-print-size]');
  const checkSize = async mm => {
    const sizes = await paper.locator('.grid-paper-tile svg').evaluateAll(nodes => nodes.map(svg => {
      const {a,d} = svg.getScreenCTM();
      return [a,d].map(value=>value*40*25.4/96);
    }));
    assert.ok(sizes.length);
    for (const [x,y] of sizes) {
      assert.ok(Math.abs(x-mm)<.015 && Math.abs(y-mm)<.015, JSON.stringify({x,y,mm}));
    }
  };
  // Both learner fixtures above now resume in results. Use a distinct guest
  // activity so the ruler tests start at the first question without touching saved work.
  const sample = async name => (await page.request.get(origin+prefix+'content/samples/quiz-lens-'+name+'.html')).text();
  const fresh = (await sample('real')).replace(/data-activity-id="[^"]+"/,'data-activity-id="print-ruler"');
  await page.route(origin+prefix+'content/samples/quiz-lens-ruler.html',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:fresh}));
  await page.goto(url('samples/quiz-lens-ruler.html'));
  await page.waitForSelector('.grid-pad svg');
  await mode('both');
  await page.click('[data-open-print]');
  await format.selectOption('worksheet');
  await page.click('[data-print-select-none]');
  assert.ok(await sizeSelect.isHidden());
  await page.click('[data-print-select-all]');
  await sizeSelect.selectOption('5');
  await buildPaper('worksheet');
  await checkSize(5);
  assert.equal(await paper.locator('[data-figure]').count(),1);
  assert.equal(await paper.locator('line[stroke="#aaa"]').count(),46);
  const fivePages=await capture('squares-5');
  await restorePaper();
  await sizeSelect.selectOption('10');
  await page.screenshot({path:resolve(output,'quiz-variant-grid-print-options.png')});
  await buildPaper('worksheet');
  await checkSize(10);
  assert.equal(await paper.locator('.grid-paper-rule').count(),2);
  assert.equal(await paper.locator('[data-answer],[data-question-solution],[data-grid-tool]').count(),0);
  const splitPages=await capture('squares-10');

  await restorePaper();
  await page.uncheck('[data-grid-mono]');
  await buildPaper('answer');
  await checkSize(10);
  assert.equal(await paper.locator('[data-lens][stroke="#226582"]').count(),2);
  await capture('squares-key');
  await restorePaper();
  // Combine the real fixtures in memory to exercise compact pagination.
  const second = (await sample('virtual')).match(/<article data-question [\s\S]*?<\/article>/)[0].replace('lens-path','virtual-path');
  const pair = (await sample('real')).replace('</article>','</article>'+second).replace(/data-activity-id="[^"]+"/,'data-activity-id="print-two-lenses"');
  await page.route(origin+prefix+'content/samples/quiz-lens-compact.html',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:pair}));
  await page.goto(url('samples/quiz-lens-compact.html'));
  await page.waitForSelector('.grid-pad svg');
  await mode('both');
  await page.click('[data-open-print]');
  await sizeSelect.selectOption('compact');
  await buildPaper('worksheet');
  assert.equal(await paper.locator('.grid-paper-tile').count(),2);
  const compactPages=await capture('compact-lenses');
  await restorePaper();
  await page.goto(origin+prefix+'pages/tools/grid-toolbox.html?example=lens');
  await page.waitForSelector('#board .grid-pad svg');
  await page.click('[data-mode="key"]');
  await sizeSelect.selectOption('10');
  // restorePaper explicitly forces screen media. Release it for native print.
  await page.emulateMedia({media:'print'});
  const toolboxPages=await capture('toolbox-ruler');
  await page.emulateMedia({media:'screen'});
  assert.equal(fivePages.length,1,'5 mm A4');
  assert.equal(splitPages.length,2,'10 mm A4');
  for (const sheet of splitPages) assert.match(sheet.text,/5\s*cm/);
  assert.equal(compactPages.length,1,'compact A4');
  assert.equal(toolboxPages.length,2,'toolbox A4');
  assert.equal(await page.locator('#board svg').count(),1);
  console.log('PASS A4 physical squares, tiling, monochrome, two questions per page and toolbox print');
  assert.deepEqual(errors, []);
  console.log('PASS bilingual quiz and print, study, timer, confirmation, reload, scoring and retry');
} finally {
  await browser?.close();
  server.close();
}
