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
  // A black rectangle with no explicit fill colour, on a cropped PDF page.
  // Inheriting the white backing of the editor would make it invisible.
  const defaultFill = () => {
    const ops='120 220 96 72 re f';
    const objects=[
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /CropBox [12 12 600 780] /Resources <<>> /Contents 4 0 R >>',
      '<< /Length '+ops.length+' >>\nstream\n'+ops+'\nendstream'
    ];
    let body='%PDF-1.4\n', entries='0000000000 65535 f \n';
    objects.forEach((value,i)=>{
      entries+=String(body.length).padStart(10,'0')+' 00000 n \n';
      body+=(i+1)+' 0 obj\n'+value+'\nendobj\n';
    });
    return Buffer.from(body+'xref\n0 5\n'+entries+'trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n'+body.length+'\n%%EOF');
  };
  let deny = false;
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    requests.push(url.pathname);
    if (url.origin !== origin || !url.pathname.startsWith(base)) return route.abort();
    const file = resolve(root, url.pathname.slice(base.length));
    if (!file.startsWith(root+sep)) return route.abort();
    if (deny && url.pathname.endsWith('notebook/editor.js')) return route.abort();
    if (file.endsWith('.pdf')) return route.fulfill({contentType:'application/pdf',
      body: file.endsWith('default-fill.pdf') ? defaultFill() : file.endsWith('key.pdf') ? long : file.endsWith('one.pdf') ? short : quiz});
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
      x:r.x+r.width/2-60+5*n, y:r.y+r.height/2+Math.sin(n/4)*25,button:'left',buttons:n===25?0:1,force:n===25?0:.65});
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
  assert.equal(await frame.locator('[data-books]').getAttribute('aria-label'),'Notebooks');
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
  const press = selector=>frame.locator(selector).click();
  const shownBook = async name=>{
    await frame.locator('dialog').waitFor({state:'hidden'});
    assert.equal(await frame.locator('[data-books]').getAttribute('title'),name);
  };
  const nameBook = async (action,name)=>{
    await press('[data-books]');
    await press('[data-'+action+']');
    await frame.locator('#book-name').fill(name);
    await press('form .primary');
  };
  await open(); await count('2 / 3');
  await press('[data-pages]');
  await press('[data-marked]');
  await nameBook('rename','ม.5 ห้อง 1');
  await shownBook('ม.5 ห้อง 1');
  // A rejected catalog write must leave the current book and its ink accessible.
  await frame.locator('body').evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(...args) {
      if (this.name==='shelves') {
        IDBObjectStore.prototype.put = put;
        throw new DOMException('Storage full','QuotaExceededError');
      }
      return put.apply(this,args);
    };
  });
  await nameBook('new','ทดสอบพื้นที่เต็ม');
  await frame.locator('[role=alert]').filter({hasText:'ยังอยู่ในเล่มเดิม'}).waitFor();
  await press('[data-close]');
  await shownBook('ม.5 ห้อง 1');
  await nameBook('new','ห้องติว');
  await shownBook('ห้องติว');
  await count('2 / 3');
  assert(await frame.locator('button[title="ย้อนกลับ"]').isDisabled());
  await press('[data-pages]');
  await frame.locator('.marks p').filter({hasText:'ยังไม่มีลายมือ'}).waitFor();
  await frame.locator('input[type=number]').fill('3');
  await press('form .primary');
  await count('3 / 3');
  await press('[data-options]');
  await press('[data-size="4"]');
  await press('[data-close]');
  await draw();
  await press('[data-options]');
  await press('[data-clear]');
  await press('[data-confirm-clear]');
  await press('[data-pages]');
  await frame.locator('.marks p').filter({hasText:'ยังไม่มีลายมือ'}).waitFor();
  await press('[data-close]');
  await press('button[title="ย้อนกลับ"]');
  await press('[data-pages]');
  await frame.locator('[data-marked]').filter({hasText:'3'}).waitFor();
  await press('[data-close]');
  await press('[aria-label="ยางลบ"]');
  await press('[data-options]');
  await press('[data-eraser="area"]');
  assert.equal(await frame.locator('[data-eraser="area"]').getAttribute('aria-pressed'),'true');
  await press('[data-close]');
  await back();
  await open(); await shownBook('ห้องติว');
  await nameBook('new','ม.5 ห้อง 1');
  await frame.locator('[role=alert]').waitFor();
  await press('[data-close]');
  await press('[data-books]');
  await frame.locator('[data-book]').filter({hasText:'ม.5 ห้อง 1'}).click();
  await shownBook('ม.5 ห้อง 1');
  await press('[data-pages]');
  await frame.locator('[data-marked]').first().waitFor();
  assert.deepEqual(await frame.locator('[data-marked]').allTextContents(), ['2']);
  await press('[data-marked]');
  await count('2 / 3');
  assert.deepEqual(await ink(),[['-2',1],['-2',1],['-2',2],['-3',1]]);
  const exportCopy = async (range, expected, name) => {
    const original = await page.getAttribute('#pdf-download','href');
    await press('[data-export]');
    await press('[data-range="'+range+'"]');
    await press('[data-prepare]');
    const [download] = await Promise.all([page.waitForEvent('download',{timeout:24000}),press('[data-download]')]);
    assert(download.suggestedFilename().includes(name));
    assert(download.suggestedFilename().endsWith('.pdf'));
    const bytes = await readFile(await download.path());
    const report = await page.evaluate(async encoded=>{
      const pdfjs = await import('../../vendor/pdfjs-6.4.299/legacy/build/pdf.min.mjs');
      const task = pdfjs.getDocument({data:Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))});
      const doc = await task.promise;
      const pages = [];
      for(let n=1;n<=doc.numPages;n++) {
        const p = await doc.getPage(n);
        const text = (await p.getTextContent()).items.map(i=>i.str).join('');
        const canvas = document.createElement('canvas');
        const viewport = p.getViewport({scale:1});
        canvas.width=viewport.width; canvas.height=viewport.height;
        const ctx=canvas.getContext('2d');
        await p.render({canvasContext:ctx,viewport}).promise;
        // The generated fixture has text only at the top. Count visible pixels below it, including the default-fill fixture.
        const data = ctx.getImageData(0,100,canvas.width,canvas.height-100).data;
        let ink=0;
        for(let i=0;i<data.length;i+=4) if(data[i]<160) ink++;
        pages.push([text.trim(),ink>40]);
      }
      await task.destroy();
      return pages;
    },bytes.toString('base64'));
    assert.deepEqual(report,expected);
    assert.equal(await page.getAttribute('#pdf-download','href'),original);
  };
  assert(!requests.some(s=>s.endsWith('/export-pdf.js')));
  await exportCopy('all',[['Page 1',false],['Page 2',true],['Page 3',false]],'ม.5 ห้อง 1');
  assert.equal(await frame.locator('[data-share]').count(),0);
  await press('[data-close]');
  await press('button[title="ถัดไป"]');
  await count('3 / 3');
  await exportCopy('page',[['Page 3',false]],'ม.5 ห้อง 1');
  await press('[data-close]');
  await frame.locator('body').evaluate(()=>{
    Object.defineProperties(navigator,{
      canShare:{value:({files})=>files.length===1 && files[0].type==='application/pdf'},
      share:{value:async ({files})=>{window.sharedName=files[0].name;throw new DOMException('Cancelled','AbortError')}}
    });
  });
  await exportCopy('marked',[['Page 2',true]],'ม.5 ห้อง 1');
  await press('[data-share]');
  assert((await frame.locator('body').evaluate(()=>window.sharedName)).endsWith('-ink.pdf'));
  assert.equal(await frame.locator('[role=alert]').count(),0);
  await press('[data-close]');
  await nameBook('new','empty');
  await shownBook('empty');
  await press('[data-export]');
  await press('[data-range=marked]');
  await press('[data-prepare]');
  await frame.locator('[role=alert]').filter({hasText:'ยังไม่มีลายมือ'}).waitFor();
  await press('[data-close]');
  console.log('PASS scoped PDF export, original text, rendered ink, filenames, empty book, mock share cancellation');
  // Simulate a tablet without relying on a real stylus, share target or account.
  await page.setViewportSize({width:1024,height:780});
  await press('[aria-label="ปากกา"]');
  if (await frame.locator('dialog').isVisible()) await press('[data-close]');
  await press('[data-pages]');
  await frame.locator('input[type=number]').fill('2');
  await press('form .primary');
  await count('2 / 3');
  const zone = await frame.locator('main').boundingBox();
  const x = Math.round(zone.x+zone.width/2), y = Math.round(zone.y+zone.height/2);
  const driver = await page.context().newCDPSession(page);
  const touch = (type,points) => driver.send('Input.dispatchTouchEvent',{
    type,touchPoints:points.map(([x,y],id)=>({x,y,id:id+1}))
  });
  const zoom = async()=>parseInt(await frame.locator('button[title="พอดีความกว้าง"]').innerText());
  async function pinch() {
    await touch('touchStart',[[x-80,y],[x+80,y]]);
    for(let s=90;s<=140;s+=10) await touch('touchMove',[[x-s,y],[x+s,y]]);
    await touch('touchEnd',[]);
    await frame.locator('main').evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
  }
  const pen = (type,dx=0)=>driver.send('Input.dispatchMouseEvent',{type,pointerType:'pen',
    x:x+dx,y,button:'left',buttons:type==='mouseReleased'?0:1,force:type==='mouseReleased'?0:.65});
  async function write(palm=false) {
    await pen('mousePressed');
    for(let i=1;i<=12;i++){
      await pen('mouseMoved',i*5);
      if (i===5 && palm) await pinch();
    }
    await pen('mouseReleased',65);
    await frame.locator('[data-save=saved]').waitFor();
  }
  const initial = await zoom();
  await write(true);
  assert.equal(await zoom(),initial);
  await press('[data-lock]');
  await pinch();
  assert.equal(await zoom(),initial);
  await write();
  await press('[data-lock]');
  await pinch();
  assert(await zoom()>initial*1.5);
  await write();
  const positions=await frame.locator('main').evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open('learning-hub-pdf-notes-v1');
      req.onsuccess=()=>resolve(req.result);req.onerror=reject;
    });
    const rows=await new Promise((resolve,reject)=>{
      const req=db.transaction('pages').objectStore('pages').getAll();
      req.onsuccess=()=>resolve(req.result);req.onerror=reject;
    });
    db.close();
    for(const row of rows){
      const items=JSON.parse(await row.items.text());
      if(items.length!==3) continue;
      let i=0;
      const pts=new Float32Array(await row.pts.arrayBuffer());
      return items.map(item=>{const point=[pts[i],pts[i+1]];i+=item.n*3;return point});
    }
  });
  assert.equal(positions?.length,3);
  for (const [px,py] of positions) assert(Math.hypot(px-positions[0][0],py-positions[0][1])<2,JSON.stringify(positions));
  // Interrupt a pen stroke and fail the final IndexedDB write. Opening the
  // iframe again must recover the pending ink from the synchronous rescue.
  await frame.locator('main').evaluate(()=>{
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(...args) {
      if(this.name==='pages') throw new DOMException('Full','QuotaExceededError');
      return put.apply(this,args);
    };
  });
  await pen('mousePressed');
  for(let i=1;i<=10;i++) await pen('mouseMoved',-i*4);
  await frame.locator('main').evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  await pen('mouseReleased',-40);
  await driver.detach();
  await frame.locator('[data-save=failed]').waitFor();
  await page.reload();
  await page.waitForSelector('#pdf-page-stage canvas');
  await page.evaluate(()=>{document.documentElement.pdfNotebookScope=()=>Promise.resolve('second-profile')});
  await open();
  await shownBook('empty');
  assert((await ink()).some(([id,n])=>id==='-2'&&n===4));
  assert(await page.evaluate(()=>!Object.keys(localStorage).some(k=>k.startsWith('hub-pdf-notes-rescue-'))));
  console.log('PASS pen, palm, lock, pinch anchor, interrupted pen, failed write and recovery');
  await back();
  console.log('PASS legacy IDs, failed catalog write, named books, duplicate prevention, page jumps, ink-only clear and undo, restore, eraser');
  await page.goto(url.replace('q.pdf','default-fill.pdf'));
  await page.waitForSelector('#pdf-page-stage canvas');
  await open();
  await exportCopy('all',[['',true]],'สมุดของฉัน');
  await press('[data-close]');
  await back();
  console.log('PASS visible default black fill on cropped source page');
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
