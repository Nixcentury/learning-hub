// Chromium generates the fixture in memory. No uploaded papers or live services.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.QA_BROWSER_EXECUTABLE });
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 800 } });
  page.setDefaultTimeout(12000);
  await page.setContent([1,2,3,4].map(n => '<section style="break-after:page">Page ' + n + '</section>').join(''));
  const sample = await page.pdf();
  const errors = [], requests = [];
  page.on('pageerror', err => errors.push(err.message));
  const root = resolve(process.env.QA_BUILT === '1' ? 'dist' : 'public');
  const origin = 'https://pdf.test';
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname.endsWith('.pdf')) {
      requests.push(url.pathname);
      return route.fulfill({ contentType: 'application/pdf', body: sample });
    }
    const path = resolve(root, '.' + url.pathname);
    if (!path.startsWith(root + sep)) return route.abort();
    const contentType = ({ '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css' })[extname(path)];
    try { await route.fulfill({ contentType, body: await readFile(path) }); }
    catch { await route.abort(); }
  });
  const open = async data => {
    const query = new URLSearchParams({ id:'demo', inline:'1', ...data });
    await page.goto(origin + '/pages/tools/pdf-player.html?' + query);
    await page.waitForSelector('#pdf-page-stage canvas');
  };
  const mode = lang => page.evaluate(value => {
    document.documentElement.lang = value === 'en' ? 'en' : 'th';
    document.documentElement.dataset.hubLanguageMode = value;
  }, lang);
  const at = (n, prefix = '') => page.waitForSelector('#' + prefix + 'pdf-page-stage[data-page-number="' + n + '"] canvas');
  const files = { 'pdf-th':'content/th.pdf', 'pdf-en':'content/en.pdf',
    'pdf-answer-th':'content/key-th.pdf', 'pdf-answer-en':'content/key-en.pdf', 'pdf-page-map':'1:1,2:2-3,3:4' };
  await open(files);
  assert.equal(requests.some(url => url.includes('key-')), false);
  await page.click('#pdf-next'); await at(2);
  await page.selectOption('#pdf-zoom','1.5');
  await page.click('#pdf-answer'); await at(2);
  assert.equal(await page.inputValue('#pdf-zoom'), '1.5');
  await page.click('#pdf-next'); await at(3);
  await page.click('#pdf-student'); await at(2);
  await mode('both'); await at(2,'en-');
  await page.click('#en-pdf-next'); await at(3);
  await page.selectOption('#pdf-zoom','2');
  await page.waitForFunction(() => document.querySelector('#en-pdf-zoom').value === '2');
  await page.waitForFunction(() => ['pdf-viewport','en-pdf-viewport'].every(id => {
    const el = document.getElementById(id);
    return el.scrollHeight > el.clientHeight + 200;
  }));
  await page.evaluate(() => { document.getElementById('pdf-viewport').scrollTop = 180; });
  await page.waitForFunction(() => document.getElementById('en-pdf-viewport').scrollTop > 100);
  await page.click('#pdf-answer'); await at(4); await at(4,'en-');
  assert.match(await page.getAttribute('#en-pdf-download','download'), /answer-en.pdf/);
  await page.uncheck('#pdf-sync');
  await page.click('#en-pdf-prev'); await at(3,'en-'); await at(4);
  await page.setViewportSize({width:390,height:840});
  assert.ok((await page.locator('#pdf-secondary').boundingBox()).y > (await page.locator('#pdf-primary').boundingBox()).y);
  await mode('en'); await at(3);
  assert.equal(await page.locator('#pdf-secondary').count(), 0);
  await page.click('#pdf-print');
  await page.fill('#pdf-range','9');
  await page.click('#pdf-confirm');
  assert.match(await page.innerText('#pdf-print-status'), /range/);
  await page.fill('#pdf-range','1,3-4');
  await page.evaluate(() => {
    const append = document.body.append.bind(document.body);
    document.body.append = el => {
      append(el);
      if (el.tagName === 'IFRAME') el.contentWindow.print = () => {
        document.body.dataset.printed = el.contentDocument.querySelectorAll('canvas').length;
      };
    };
  });
  await page.click('#pdf-confirm');
  await page.waitForSelector('body[data-printed="3"]');
  await at(3);
  await open({ 'pdf-common': 'content/common.pdf' });
  await mode('both');
  assert.equal(await page.isVisible('#pdf-answer'), false);
  await open({ 'pdf-th':'content/th.pdf', 'pdf-answer-th':'https://drive.google.com/file/d/abcdefghijk12345/view', 'pdf-answer-access':'teacher' });
  assert.equal(await page.isVisible('#pdf-answer'), false);
  await page.evaluate(() => { document.documentElement.dataset.pdfTeacher = 'true'; });
  await page.click('#pdf-answer');
  await page.waitForSelector('#pdf-drive-frame');
  await page.evaluate(() => { document.documentElement.dataset.pdfTeacher = 'false'; });
  await at(1);
  assert.equal(await page.getAttribute('#pdf-drive-frame','src'), null);
  assert.equal(await page.isVisible('#pdf-answer'), false);
  assert.deepEqual(errors, []);
  console.log('PASS PDF editions, page map, bilingual sync, portrait, print ranges and role changes');
} finally { await browser.close(); }
