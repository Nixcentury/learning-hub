import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';

const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({executablePath:process.env.QA_BROWSER_EXECUTABLE});
try {
  const page = await browser.newPage({viewport:{width:1024,height:780},hasTouch:true});
  page.setDefaultTimeout(9000);
  const origin = 'https://hub.test', base = '/learning-hub/';
  const root = resolve(process.env.QA_BUILT === '1' ? 'dist' : 'public');
  const requests = [], errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const pdf = async n => {
    await page.setContent(Array.from({length:n}, (_,i) => '<section style="break-after:page">Page '+(i+1)+'</section>').join(''));
    return page.pdf();
  };
  const short = await pdf(1), quiz = await pdf(3), long = await pdf(7);
  let deny = false;
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    requests.push(url.pathname);
    if (url.origin !== origin || !url.pathname.startsWith(base)) return route.abort();
    const file = resolve(root, url.pathname.slice(base.length));
    if (!file.startsWith(root+sep)) return route.abort();
    if (deny && url.pathname.endsWith('notebook/editor.js')) return route.abort();
    if (file.endsWith('.pdf')) return route.fulfill({contentType:'application/pdf',
      body: file.endsWith('key.pdf') ? long : file.endsWith('one.pdf') ? short : quiz});
    const contentType = {'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css'}[extname(file)];
    try { await route.fulfill({contentType,body:await readFile(file)}); } catch { await route.abort(); }
  });
  const url = origin+base+'pages/tools/pdf-player.html?'+new URLSearchParams({id:'demo',inline:'1',
    'pdf-th':'content/q.pdf','pdf-answer-th':'content/key.pdf','pdf-en':'content/one.pdf'});
  const open = async () => {
    await page.click('#pdf-notebook');
    await page.waitForSelector('.pdf-book:not(.loading)');
  };
  const back = async () => {
    await page.click('#pdf-notebook');
    await page.waitForSelector('#pdf-viewport canvas');
    assert.equal(await page.locator('.pdf-book').count(),0);
  };
  const frame = page.frameLocator('.pdf-book');
  const count = async text => {
    await frame.locator('output').filter({hasText:text}).waitFor();
    assert.equal(await frame.locator('output').innerText(), text);
  };
  const draw = async () => {
    const r = await frame.locator('main').boundingBox();
    const cdp = await page.context().newCDPSession(page);
    for(let n=0;n<=25;n++) await cdp.send('Input.dispatchMouseEvent',{
      type:n===0?'mousePressed':n===25?'mouseReleased':'mouseMoved',pointerType:'pen',
      x:r.x+r.width/2-60+5*n, y:r.y+130+Math.sin(n/4)*25,button:'left',buttons:n===25?0:1,force:n===25?0:.65});
    await cdp.detach();
    await frame.locator('button[title="ย้อนกลับ"]:enabled').waitFor();
  };
  const ink = () => page.evaluate(async () => {
    const db = await new Promise((ok,fail) => {
      const req = indexedDB.open('learning-hub-pdf-notes-v1');
      req.onsuccess = () => ok(req.result); req.onerror = fail;
    });
    const read = store => new Promise((ok,fail) => {
      const req = db.transaction(store).objectStore(store).getAll();
      req.onsuccess = () => ok(req.result); req.onerror = fail;
    });
    const result = [];
    for(const p of await read('pages')) {
      result.push([p.id.slice(-2),JSON.parse(await p.items.text()).length]);
    }
    if ((await read('assets')).length) throw Error('Unexpected stored PDF');
    db.close();
    return result.sort();
  });
  await page.goto(url);
  await page.waitForSelector('#pdf-page-stage canvas');
  await page.evaluate(async () => { await caches.open('hub-test'); });
  assert(!requests.some(s=>s.includes('notebook')));
  await page.click('#pdf-next');
  await page.waitForSelector('#pdf-page-stage[data-page-number="2"]');
  const href = await page.getAttribute('#pdf-download','href');
  await open(); await count('2 / 3');
  assert.equal(await page.getAttribute('#pdf-download','href'),href);
  await draw();
  await frame.locator('button[title="ขยาย"]').click();
  await back();
  assert.deepEqual(await ink(),[['-2',1]]);
  assert.equal(requests.filter(s=>s.endsWith('/q.pdf')).length,1);
  assert(await page.evaluate(async () => (await caches.keys()).includes('hub-test') &&
    (await navigator.serviceWorker.getRegistrations()).length===0));
  console.log('PASS lazy mount, actual page, pen, flush, original URL, one PDF request, cache and service workers');
  await open(); await count('2 / 3');
  await draw();
  await page.click('#pdf-answer');
  await page.waitForSelector('#pdf-page-stage canvas');
  await open(); await count('2 / 7');
  await draw(); await back();
  await page.click('#pdf-student');
  await page.waitForSelector('#pdf-page-stage canvas');
  await open();
  await frame.locator('button[title="ถัดไป"]').click();
  await count('3 / 3');
  await back();
  assert.equal(await page.inputValue('#pdf-page'),'3');
  assert.deepEqual(await ink(),[['-2',1],['-2',2]]);
  await page.evaluate(()=>{document.documentElement.lang='en'});
  await page.waitForSelector('#pdf-page-stage[data-page-number="1"]');
  await open(); await count('1 / 1');
  assert.equal(await page.innerText('#pdf-notebook'),'Original PDF');
  await page.setViewportSize({width:390,height:820});
  assert(await frame.locator('main').isVisible());
  await page.evaluate(()=>{
    const root = document.documentElement;
    root.pdfNotebookScope = () => Promise.resolve('second-profile');
    root.dispatchEvent(new Event('pdf-owner-change'));
  });
  assert.equal(await page.locator('.pdf-book').count(),0);
  console.log('PASS rapid edition change, restored strokes, separate editions, page return, language, one-page clamp, owner change');
  await page.evaluate(()=>{document.documentElement.lang='th'});
  await page.waitForSelector('#pdf-page-stage[data-page-number="3"]');
  await page.click('#pdf-prev');
  await page.waitForSelector('#pdf-page-stage[data-page-number="2"]');
  await open();
  await count('2 / 3');
  await draw();
  await back();
  assert.deepEqual(await ink(),[['-2',1],['-2',1],['-2',2]]);
  console.log('PASS same PDF, separate profile');
  deny = true;
  await page.click('#pdf-notebook');
  await page.waitForSelector('#pdf-notebook:enabled');
  assert(await page.isVisible('#pdf-book-notice'));
  assert(await page.isVisible('#pdf-page-stage canvas'));
  assert(await page.isVisible('#pdf-download'));
  await page.goto(url+'&notebook=0');
  await page.waitForSelector('#pdf-page-stage canvas');
  assert(!(await page.isVisible('#pdf-notebook')));
  await page.goto(url.replace('content%2Fq.pdf',encodeURIComponent('https://drive.google.com/file/d/abcdefghijk12345/view')));
  await page.waitForSelector('#pdf-drive-frame');
  assert(!(await page.isVisible('#pdf-notebook')));
  assert.deepEqual(errors,[]);
  console.log('PASS failed editor fallback, V3 kill switch, Drive preview');
} finally { await browser.close(); }
