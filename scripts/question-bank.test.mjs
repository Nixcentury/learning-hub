import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { parseHTML } from 'linkedom';
import { bankContentId, bankQuestionId, bankSnapshotBody, validateBankSnapshot, chooseBankRevision, bankRowsWithReviewTopics } from '../public/shared/question-bank-model.js';
import { createBankClient } from '../public/shared/question-bank-client.js';
import { resolveHubRoute, createHubShareUrl } from '../js/hub-routes.js';
import { activityForRoute, menuForRoute, routeForTool } from '../js/hub-activity-routes.js';
import { routeForSelection } from '../js/hub-navigation.js';
import { BANK_ALL_CHAPTERS, BANK_OTHER_CHAPTER, bankChapterKey, bankChapters, bankChapterLinks, filterBankSets, bankTitlePair } from '../public/shared/question-bank-menu.js';

async function rememberedChapterMenu() {
  const { document, window } = parseHTML('<html lang="th"><head></head><body><main data-subject-home="bank"><section id="chapter-view"><div class="section-intro"></div></section></main></body></html>');
  window.HTMLElement.prototype.focus = function () {};
  const set = { bankKey: 'b-'+'a'.repeat(24), legacyId: 'a-level-69', title: 'A-level 2569', path: ['Chemistry','Hub','A-level','A-level 2569'], questionCount: 35 };
  const requests = [];
  const scope = vm.createContext({ document, window, URL, AbortController, setTimeout, clearTimeout,
    sessionStorage: { getItem: () => JSON.stringify({chapter:bankChapterKey(set),query:''}), setItem() {} },
    bankClient: { catalog: async () => ({ sets:[set] }) }, bankSubjects:{chemistry:{th:'เคมี',en:'Chemistry'}}, questionBankTools:{},
    authoredBankTools: () => [], readMenuCatalog: async () => null,
    BANK_ALL_CHAPTERS, BANK_OTHER_CHAPTER, bankChapterKey, bankChapterLinks, filterBankSets, bankTitlePair });
  const source = (await readFile(new URL('../public/pages/shared/subject-bank-nav.js',import.meta.url),'utf8'))
    .replace(/^import .*?;\n/gm,'').replace('export function','function').replaceAll('import.meta.url',JSON.stringify('https://example.test/learning-hub/pages/shared/subject-bank-nav.js'));
  vm.runInContext(source,scope);
  const menu = scope.createSubjectBankNavigation({ root:document.querySelector('main'), subject:{id:'chemistry',titleTh:'เคมี',titleEn:'Chemistry'},
    setStage() {}, backToChapters() {}, requestNavigation(selection) { requests.push(JSON.parse(JSON.stringify(selection))); return true; } });
  return { menu, requests, set, document };
}

test('restoring an A-Level chapter behind an open activity does not navigate away from the activity',async()=>{
  const f=await rememberedChapterMenu();
  await f.menu.open(null,false,null,{canonicalizeChapter:false});
  assert.ok(f.menu.panel.querySelector(`[data-bank-chapter] option[value="${bankChapterKey(f.set)}"]`));
  assert.ok(f.menu.panel.textContent.includes('A-level 2569'));
  assert.deepEqual(f.requests,[],'Background filter restoration must not minimize the review window');
  f.menu.panel.querySelector('.bank-review-entry').click();
  assert.deepEqual(f.requests,[{review:true,bankKey:null}],'An explicit review click must still navigate');
});

test('opening the bank menu itself still shares the remembered chapter as its canonical route',async()=>{
  const f=await rememberedChapterMenu();
  await f.menu.open();
  assert.deepEqual(f.requests,[{bank:true,bankChapterId:(await bankChapterLinks([f.set]))[0].routeId}]);
});

test('chapter links are stable across order, translation and added topics without changing bank IDs', async () => {
  const make = (bankKey, chapter, title) => ({ bankKey, legacyId: bankKey, title, path: ['ฟิสิกส์','Learning hub',chapter,title] });
  const sets = [make('first','เสียง(Sound)','A'),make('second','กลศาสตร์(Mechanics)','B')];
  const original = structuredClone(sets), first = await bankChapterLinks(sets);
  const changed = await bankChapterLinks([sets[1],make('third','เสียง(Sound)','Translated topic'),sets[0]]);
  for (const chapter of first) {
    assert.equal(chapter.routeId, 'c-' + createHash('sha256').update(chapter.key).digest('hex').slice(0,24));
    assert.equal(changed.find(entry => entry.key === chapter.key).routeId, chapter.routeId);
  }
  assert.notEqual(first[0].routeId,first[1].routeId);
  assert.deepEqual(sets,original);
  assert.match((await bankChapterLinks([{path:['Old'],title:'Legacy'}]))[0].routeId,/^c-[a-f0-9]{24}$/);
});

test('chapter links round-trip through selection, sharing and parent navigation for bank subjects', async () => {
  const catalog = {schemaVersion:1,routes:[],contents:[]};
  const [{routeId}] = await bankChapterLinks([{path:['Physics','Hub','เสียง(Sound)','Nature of Sound']}]);
  for (const subjectId of ['physics','chemistry','lower-science']) for(const bankChapterId of [routeId,'all']) {
    const hash = `#${subjectId}/bank/chapter/${bankChapterId}`;
    const selected = routeForSelection(catalog,{subjectId,bank:true,bankChapterId});
    assert.equal(selected.hash,hash); assert.equal(selected.kind,'bank');
    assert.equal(selected.bankKey,null); assert.equal(selected.bankChapterId,bankChapterId);
    assert.equal(menuForRoute(catalog,selected).hash,hash);
    assert.equal(selected.parentHash,`#${subjectId}/bank`);
    assert.equal(createHubShareUrl(catalog,hash,'https://example.test/learning-hub/?uid=private#physics'),`https://example.test/learning-hub/${hash}`);
  }
});

test('chapter routes reject malformed IDs, extra segments and mixed chapter/tool requests', () => {
  const catalog = {schemaVersion:1,routes:[],contents:[]}, id='c-'+'a'.repeat(24);
  for (const hash of ['#biology/bank/chapter/'+id,'#physics/bank/chapter/nope','#physics/bank/chapter/'+id+'/quiz','#physics/bank/chapter'])
    assert.equal(resolveHubRoute(catalog,hash).route,undefined);
  for (const selection of [{bankChapterId:123},{bankChapterId:'bad'},{bankChapterId:id,bankKey:'b-'+'a'.repeat(24)},
    {bankChapterId:id,toolKey:'quiz'}])
    assert.equal(routeForSelection(catalog,{subjectId:'physics',bank:true,...selection}),null);
});

test('chapter menu preserves Sheet order, scopes search, and keeps empty topics and exact IDs', () => {
  const make = (id, chapter, title) => ({ bankKey: id, legacyId: `ID-${id}`, title,
    path: ['ฟิสิกส์', 'Learning hub', chapter, title], questionCount: 0 });
  const sets = [make('first', 'เสียง(Sound)', 'การได้ยิน(Hearing)'), make('second', 'คลื่น(Waves)', 'การได้ยินซ้ำ'),
    make('third', 'เสียง(Sound)', 'อัตราเร็วเสียง'), { bankKey: 'old', legacyId: 'old-id', title: 'Legacy', path: ['ฟิสิกส์', 'Legacy'], questionCount: 1 }];
  const original = structuredClone(sets);
  assert.deepEqual(bankChapters(sets).map(entry => [entry.title, entry.count]), [['เสียง(Sound)', 2], ['คลื่น(Waves)', 1], ['', 1]]);
  const sound = bankChapterKey(sets[0]);
  assert.deepEqual(filterBankSets(sets, '', 'การได้ยิน'), []);
  assert.deepEqual(filterBankSets(sets, BANK_ALL_CHAPTERS, '  '), []);
  assert.deepEqual(filterBankSets(sets, sound).map(set => set.bankKey), ['first', 'third']);
  assert.deepEqual(filterBankSets(sets, sound, 'การได้ยิน').map(set => set.bankKey), ['first']);
  assert.deepEqual(filterBankSets(sets, BANK_ALL_CHAPTERS, 'การได้ยิน').map(set => set.bankKey), ['first', 'second']);
  assert.deepEqual(filterBankSets(sets, BANK_ALL_CHAPTERS, 'id-THIRD').map(set => set.bankKey), ['third']);
  assert.deepEqual(filterBankSets(sets, BANK_OTHER_CHAPTER).map(set => set.bankKey), ['old']);
  assert.deepEqual(sets, original);
});
test('bilingual menu labels preserve source titles and non-translation parentheses', () => {
  assert.deepEqual(bankTitlePair('เสียง(Sound)'), ['เสียง', 'Sound']);
  assert.deepEqual(bankTitlePair('การเคลื่อนที่ (Straight-Line Motion)'), ['การเคลื่อนที่', 'Straight-Line Motion']);
  for (const title of ['ฟิสิกส์', 'Sound (Part 1)', 'แรง (ข้อ 1)', 'รูปแบบ (A (B))']) assert.deepEqual(bankTitlePair(title), [title, title]);
});

const code = await readFile(new URL('../services/question-bank/Code.gs', import.meta.url), 'utf8');
function service() {
  const id = 'ฟิสิกส์ - การเคลื่อนที่', second = 'ฟิสิกส์ - A-Level 2568';
  const menu = (name, access = '', status = 'เปิดปกติ', tab = 'PHYSIC') => ['ฟิสิกส์', name, '', '', '', '', '', name, tab, '', '', access, status];
  const q = text => `<div class="question-step" data-ans="A"><h3>${text}</h3><div class="options"><label><input type="radio" name="q1" value="A">1</label><label><input type="radio" name="q1" value="B">2</label></div><div class="feedback-box">Explanation</div></div>`;
  const tables = { Sitemap: [menu(id), menu(second), menu('private', 'STUDENT'), menu('closed', 'ALL', 'ปิด'), menu('duplicate'), menu('duplicate', 'STUDENT')],
    PHYSIC: [[id, second, q('one') + q('two')], [id, id, q('three')], [id + '-extra', '', q('no substring')]], CHEMISTRY: [], SCI_JHC: [] };
  const archive = new Map(), reads = [], properties = new Map([['HUB_BANK_ARCHIVE_FOLDER', 'folder'], ['HUB_BANK_ENABLED_SUBJECTS', 'physics,chemistry']]);
  const folder = { getFilesByName(name) { return { hasNext: () => archive.has(name), next: () => ({ getBlob: () => ({ getDataAsString: () => archive.get(name) }) }) }; },
    createFile(name, value) { archive.set(name, value); } };
  const context = vm.createContext({ console, Map, Set, PropertiesService: { getScriptProperties: () => ({ getProperty: k => properties.get(k), setProperty: (k, v) => properties.set(k, v) }) },
    Sheets: { Spreadsheets: { Values: { get(ss, range, options) {
      assert.equal(ss, '1N3kU1DnP7B5OPkUglCU0KOJcSELWtPJokHxx_j7tDkU');
      assert.equal(options.valueRenderOption, 'FORMATTED_VALUE');
      const match = /^'(Sitemap|PHYSIC|CHEMISTRY|SCI_JHC)'!A2:([CM])$/.exec(range);
      assert.ok(match); const name = match[1]; reads.push(name);
      return { values: tables[name] };
    } } } },
    DriveApp: { getFolderById: () => folder }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, MimeType: { PLAIN_TEXT: 'text/plain' },
    Utilities: { DigestAlgorithm: { SHA_256: '' }, Charset: { UTF_8: '' }, computeDigest: (_, text) => [...createHash('sha256').update(text).digest()], newBlob: text => ({ getBytes: () => Buffer.from(text) }) },
    ContentService: { MimeType: { JSON: 'application/json' }, createTextOutput: text => ({ setMimeType: () => JSON.parse(text) }) } });
  vm.runInContext(code, context);
  return { tables, archive, reads, properties, id, second, q, menu,
    get: params => context.doGet({ parameter: { subject: 'physics', action: 'catalog', ...params } }) };
}
test('lower science reads SCI_JHC only after activation and keeps its IDs, questions and archives separate', async () => {
  const h = service();
  h.tables.Sitemap.push(h.menu(h.id, 'ALL', '', 'SCI_JHC'), h.menu('science-empty', '', '', 'SCI_JHC'),
    h.menu('science-private', 'STUDENT', '', 'SCI_JHC'), h.menu('science-closed', '', 'ปิด', 'SCI_JHC'),
    h.menu('science-duplicate', '', '', 'SCI_JHC'), h.menu('science-duplicate', 'STUDENT', '', 'SCI_JHC'));
  h.tables.SCI_JHC.push([h.id, h.id, h.q('Atoms')], ['science-private', 'science-closed', h.q('Private')]);
  assert.equal(h.get({ subject: 'lower-science' }).code, 'set-unavailable');
  assert.deepEqual(h.reads, []);
  h.properties.set('HUB_BANK_ENABLED_SUBJECTS', 'physics,chemistry,lower-science');
  const science = h.get({ subject: 'lower-science' }).data;
  assert.deepEqual(science.sets.map(set => [set.legacyId, set.questionCount]), [[h.id, 1], ['science-empty', 0]]);
  assert.deepEqual(h.reads, ['Sitemap', 'SCI_JHC']);
  const key = science.sets[0].bankKey, physicsKey = h.get().data.sets[0].bankKey;
  assert.notEqual(key, physicsKey);
  const snapshot = h.get({ subject: 'lower-science', action: 'questions', key }).data;
  await validateBankSnapshot(snapshot, 'lower-science', key);
  assert.match(snapshot.rows[0].html, /Atoms/);
  assert.equal(h.get({ subject: 'lower-science', action: 'questions', key: physicsKey }).code, 'set-unavailable');
  assert.equal(h.get({ action: 'questions', key }).code, 'set-unavailable');
  assert.equal(h.get({ subject: 'lower-science', action: 'questions', key: science.sets[1].bankKey }).code, 'invalid-set-size');
  assert.ok([...h.archive.keys()].every(name => name.startsWith('lower-science-')));
  h.tables.SCI_JHC[0][2] = h.q('Changed science');
  assert.equal(h.get({ subject: 'lower-science', action: 'questions', key, revision: snapshot.revision }).data.rows[0].html, snapshot.rows[0].html);
});

test('chemistry uses its own tab and publication rules, including empty sets and explicit subject activation', () => {
  const h = service();
  h.tables.Sitemap.push(h.menu(h.id, 'ALL', '', 'CHEMISTRY'), h.menu('chem-empty', '', '', 'CHEMISTRY'),
    h.menu('chem-private', 'STUDENT', '', 'CHEMISTRY'), h.menu('chem-closed', '', 'ปิด', 'CHEMISTRY'),
    h.menu('chem-duplicate', '', '', 'CHEMISTRY'), h.menu('chem-duplicate', 'STUDENT', '', 'CHEMISTRY'));
  h.tables.CHEMISTRY.push([h.id, h.id, h.q('H<sub>2</sub>O') + h.q('Fe<sup>3+</sup>')],
    ['chem-private', 'chem-closed', h.q('private')], [h.id + '-extra', '', h.q('different full ID')]);
  h.properties.set('HUB_BANK_ENABLED_SUBJECTS', 'physics');
  assert.equal(h.get({ subject: 'chemistry' }).code, 'set-unavailable');
  assert.deepEqual(h.reads, []);
  h.properties.set('HUB_BANK_ENABLED_SUBJECTS', 'physics,chemistry');
  const catalog = h.get({ subject: 'chemistry' }).data;
  assert.equal(catalog.subjectId, 'chemistry');
  assert.deepEqual(catalog.sets.map(set => set.legacyId), [h.id, 'chem-empty']);
  assert.deepEqual(catalog.sets.map(set => set.questionCount), [2, 0]);
  assert.deepEqual(h.reads, ['Sitemap', 'CHEMISTRY']);
  assert.equal(h.get({ subject: 'chemistry', action: 'questions', key: catalog.sets[1].bankKey }).code, 'invalid-set-size');
});
test('identical legacy IDs in physics and chemistry keep distinct questions, revisions and archives', async () => {
  const h = service();
  h.tables.Sitemap.push(h.menu(h.id, '', '', 'CHEMISTRY'));
  const chemicalHtml = h.q('H<sub>2</sub>O and Fe<sup>3+</sup>').replace('</h3>',
    '</h3><table><tr><td>pH</td><td>7</td></tr></table><img src="https://example.org/structure.png" alt="Molecular structure">');
  h.tables.CHEMISTRY.push([h.id, h.id, chemicalHtml]);
  const physicsKey = h.get().data.sets[0].bankKey;
  const chemistryKey = h.get({ subject: 'chemistry' }).data.sets[0].bankKey;
  assert.notEqual(chemistryKey, physicsKey);
  const physics = h.get({ action: 'questions', key: physicsKey }).data;
  const chemistry = h.get({ subject: 'chemistry', action: 'questions', key: chemistryKey }).data;
  await validateBankSnapshot(physics, 'physics', physicsKey);
  await validateBankSnapshot(chemistry, 'chemistry', chemistryKey);
  assert.equal(chemistry.rows.length, 1);
  assert.equal(chemistry.rows[0].html, chemicalHtml);
  assert.notEqual(chemistry.revision, physics.revision);
  assert.equal(h.get({ subject: 'chemistry', action: 'questions', key: physicsKey }).code, 'set-unavailable');
  assert.equal(h.get({ action: 'questions', key: chemistryKey }).code, 'set-unavailable');
  assert.equal(h.get({ subject: 'chemistry', action: 'questions', key: chemistryKey, revision: physics.revision }).code, 'snapshot-not-found');
  h.tables.CHEMISTRY[0][2] = h.q('Changed chemistry');
  const latest = h.get({ subject: 'chemistry', action: 'questions', key: chemistryKey }).data;
  assert.notEqual(latest.revision, chemistry.revision);
  assert.equal(h.get({ subject: 'chemistry', action: 'questions', key: chemistryKey, revision: chemistry.revision }).data.rows[0].html, chemicalHtml);
  assert.equal(h.get({ action: 'questions', key: physicsKey, revision: physics.revision }).data.rows[0].html, physics.rows[0].html);
  assert.deepEqual([...h.archive.keys()].map(name => name.split('-')[0]).sort(), ['chemistry', 'chemistry', 'physics']);
});
test('prepared chemistry IDs with blank HTML do not block ready questions or change archived versions', async () => {
  const h = service();
  h.tables.Sitemap.push(h.menu(h.id, '', '', 'CHEMISTRY'), h.menu('chem-draft', '', '', 'CHEMISTRY'));
  h.tables.CHEMISTRY.push(...Array.from({ length: 35 }, (_, index) =>
    [h.id, h.id, index < 5 ? h.q(`Question ${index + 1}`) : index % 2 ? ' \n ' : '']));
  h.tables.CHEMISTRY.push(['chem-draft', 'chem-draft', '']);
  const catalog = h.get({ subject: 'chemistry' }).data;
  assert.deepEqual(catalog.sets.map(set => set.questionCount), [5, 0]);
  const key = catalog.sets[0].bankKey;
  const published = h.get({ subject: 'chemistry', action: 'questions', key });
  assert.equal(published.ok, true);
  assert.deepEqual(published.data.rows.map(row => row.rowNumber), [2, 3, 4, 5, 6]);
  await validateBankSnapshot(published.data, 'chemistry', key);
  assert.equal(h.get({ subject: 'chemistry', action: 'questions', key: catalog.sets[1].bankKey }).code, 'invalid-set-size');
  // Fill a later prepared row: original row numbers and saved versions survive.
  h.tables.CHEMISTRY[7][2] = h.q('Question 8');
  const latest = h.get({ subject: 'chemistry', action: 'questions', key }).data;
  assert.deepEqual(latest.rows.map(row => row.rowNumber), [2, 3, 4, 5, 6, 9]);
  assert.notEqual(latest.revision, published.data.revision);
  const saved = h.get({ subject: 'chemistry', action: 'questions', key, revision: published.data.revision }).data;
  assert.deepEqual(saved.rows.map(row => row.rowNumber), [2, 3, 4, 5, 6]);
});
test('service publishes only allowed public menus, rejects private/closed/duplicate access and arbitrary tabs', () => {
  const h = service(), catalog = h.get().data;
  assert.deepEqual(catalog.sets.map(set => set.legacyId), [h.id, h.second]);
  assert.equal(catalog.sets[0].questionCount, 3); assert.equal(catalog.sets[1].questionCount, 2);
  for (const subject of ['Users', 'Scores', '__proto__', 'constructor', 'PHYSIC']) assert.equal(h.get({ subject }).ok, false);
  assert.deepEqual(h.reads, ['Sitemap', 'PHYSIC']);
  h.properties.set('HUB_BANK_ENABLED_SUBJECTS', ''); assert.equal(h.get().ok, false);
});
test('A OR B matches full trimmed IDs exactly, returns a row once and archives immutable versions', async () => {
  const h = service(), set = h.get().data.sets[0];
  const result = h.get({ action: 'questions', key: set.bankKey }); assert.equal(result.ok, true);
  assert.equal(result.data.rows.length, 2); assert.equal(result.data.rows[0].rowNumber, 2);
  await validateBankSnapshot(result.data, 'physics', set.bankKey);
  const revision = result.data.revision;
  h.tables.PHYSIC[0][2] = h.q('changed');
  const latest = h.get({ action: 'questions', key: set.bankKey }).data; assert.notEqual(latest.revision, revision);
  assert.equal(h.get({ action: 'questions', key: set.bankKey, revision }).data.rows[0].html, result.data.rows[0].html);
  assert.equal(h.archive.size, 2);
  h.get({ action: 'questions', key: set.bankKey }); assert.equal(h.archive.size, 2);
  h.tables.Sitemap[0][11] = 'PRIVATE';
  assert.equal(h.get({ action: 'questions', key: set.bankKey, revision }).ok, false);
});
test('missing archived revisions and malformed requests never fall back to latest content', () => {
  const h = service(), key = h.get().data.sets[0].bankKey;
  assert.equal(h.get({ action: 'questions', key, revision: 'f'.repeat(64) }).code, 'snapshot-not-found');
  assert.equal(h.get({ action: 'questions', key, revision: '../../file' }).code, 'invalid-request');
  assert.equal(h.get({ action: 'questions', key: 'b-' + '0'.repeat(24) }).code, 'set-unavailable');
});
test('suffix IDs are set-scoped, deterministic and independent of revisions', async () => {
  const h = service(), key = h.get().data.sets[0].bankKey;
  assert.equal(bankQuestionId('physics', key, 1), `${bankContentId('physics', key)}-001`);
  assert.notEqual(bankQuestionId('chemistry', key, 1), bankQuestionId('physics', key, 1));
  assert.throws(() => bankQuestionId('physics', key, 0)); assert.throws(() => bankContentId('Users', key));
  const snap = h.get({ action: 'questions', key }).data;
  assert.equal(Object.keys(bankSnapshotBody(snap)).includes('rowNumber'), false);
  await assert.rejects(validateBankSnapshot({ ...snap, rows: [{ rowNumber: 2, html: 'tampered' }] }, 'physics', key));
});
test('resume selects the saved version, keeps unsynced local work, rejects records without version identity', () => {
  const a = 'a'.repeat(64), b = 'b'.repeat(64);
  assert.equal(chooseBankRevision(null, null), '');
  assert.equal(chooseBankRevision({ bankRevision: a }, { bankRevision: b }), b);
  assert.equal(chooseBankRevision({ bankRevision: a, localSync: { dirty: true } }, { bankRevision: b }), a);
  assert.throws(() => chooseBankRevision({}, null));
});
test('bank routes work dynamically without authored catalog entries and never accept a remote tool URL', () => {
  const key = 'b-' + 'a'.repeat(24), url = 'https://nixcentury.github.io/learning-hub/';
  const catalog = { schemaVersion: 1, routes: [], contents: [] };
  const route = resolveHubRoute(catalog, `#physics/bank/${key}/quiz`).route;
  const activity = activityForRoute(catalog, route, url);
  assert.ok(activity.tool.page.startsWith(url + 'pages/tools/quiz-player.html?bankSubject=physics'));
  assert.equal(menuForRoute(catalog, route).hash, `#physics/bank/${key}`);
  assert.equal(routeForTool(catalog, activity.tool, route, url).hash, route.hash);
  assert.equal(createHubShareUrl(catalog, route.hash, url), url + route.hash);
  assert.equal(routeForSelection(catalog, { subjectId: 'physics', bank: true, bankKey: key }).hash, `#physics/bank/${key}`);
  assert.equal(resolveHubRoute(catalog, `#physics/bank/${key}/evil`).status, 'not-found');
  assert.equal(resolveHubRoute(catalog, `#biology/bank/${key}`).status, 'not-found');
});
test('client coalesces requests, validates response type and never sends credentials', async () => {
  const h = service(); let calls = 0;
  const client = createBankClient({ config: { endpoint: 'https://bank.example/exec', cacheMs: 60000 }, fetcher: async (url, options) => {
    calls++; assert.equal(options.credentials, 'omit');
    return new Response(JSON.stringify(h.get(Object.fromEntries(new URL(url).searchParams))), { headers: { 'content-type': 'application/json' } });
  } });
  const [a, b] = await Promise.all([client.catalog('physics'), client.catalog('physics')]);
  assert.equal(a, b); assert.equal(calls, 1);
  await client.catalog('physics', { force: true }); assert.equal(calls, 1);
  await client.snapshot('physics', a.sets[0].bankKey); assert.equal(calls, 2);
  const wrong = createBankClient({ config: { endpoint: 'https://bank.example/exec' }, fetcher: async () => new Response('<html>login</html>') });
  await assert.rejects(wrong.catalog('physics'));
});

test('column B supplies a signed published review topic per row, without exposing private IDs', async () => {
  const h = service();
  const sets = h.get({}).data.sets;
  const exam = sets.find(set => set.legacyId === h.id);
  const topic = sets.find(set => set.legacyId === h.second);
  let snapshot = h.get({action:'questions',key:exam.bankKey}).data;
  assert.equal(snapshot.rows[0].reviewTopicKey, topic.bankKey);
  assert.equal(snapshot.rows[1].reviewTopicKey, exam.bankKey);
  await validateBankSnapshot(snapshot,'physics',exam.bankKey);
  const changed = structuredClone(snapshot);
  changed.rows[0].reviewTopicKey = exam.bankKey;
  await assert.rejects(validateBankSnapshot(changed,'physics',exam.bankKey),/integrity/);
  h.tables.PHYSIC[0][1] = 'private';
  snapshot = h.get({action:'questions',key:exam.bankKey}).data;
  assert.equal(snapshot.rows[0].reviewTopicKey,'');
  assert.notEqual(snapshot.revision,changed.revision);
});


test('saved legacy rows gain current review topics only when row number and full question HTML match', () => {
  const key = 'b-' + 'a'.repeat(24), topic = 'b-' + 'b'.repeat(24);
  const old = {subjectId:'chemistry', bankKey:key, revision:'1'.repeat(64), rows:[
    {rowNumber:2,html:'original question'}, {rowNumber:3,html:'changed question'},
    {rowNumber:4,html:'moved question'}, {rowNumber:5,html:'explicit blank',reviewTopicKey:''}
  ]};
  const latest = {...old, revision:'2'.repeat(64), rows:[
    {rowNumber:2,html:'original question',reviewTopicKey:topic},
    {rowNumber:3,html:'replacement question',reviewTopicKey:topic},
    {rowNumber:8,html:'moved question',reviewTopicKey:topic},
    {rowNumber:5,html:'explicit blank',reviewTopicKey:topic}
  ]};
  const before=structuredClone(old);
  const rows=bankRowsWithReviewTopics(old,latest);
  assert.deepEqual(rows.map(row=>row.reviewTopicKey),[topic,undefined,undefined,'']);
  assert.deepEqual(rows.map(row=>row.html),old.rows.map(row=>row.html));
  assert.deepEqual(rows.map(row=>row.rowNumber),old.rows.map(row=>row.rowNumber));
  assert.deepEqual(old,before);
  assert.equal(bankRowsWithReviewTopics(old,{...latest,subjectId:'physics'}),old.rows);
  assert.equal(bankRowsWithReviewTopics(old,{...latest,bankKey:topic}),old.rows);
});

test('IPST lower science follows six volumes, including unnumbered introductions and separate activities', async () => {
  const client = createBankClient({ config: { endpoint: '' } });
  const { sets, sheetUnavailable } = await client.catalog('lower-science');
  assert.equal(sheetUnavailable, true);
  assert.equal(new Set(sets.map(set => set.bankKey)).size, 118);
  const links = await bankChapterLinks(sets);
  assert.equal(new Set(links.map(link => link.routeId)).size, 36);
  assert.equal(links.filter(link => !link.number).length, 3);
  const expected = [[4,7,14], [2,4,14], [4,5,16], [4,7,14], [4,4,12], [3,6,10]];
  for (const [i, counts] of expected.entries()) {
    const volume = sets.filter(set => set.chapter.level.id === 'm' + (1 + Math.floor(i / 2)) && set.chapter.unit.book === 1 + i % 2);
    const units = new Set(volume.map(set => set.chapter.unit.number));
    const chapters = new Set(volume.filter(set => set.chapter.number).map(set => set.chapter.code));
    const topics = volume.filter(set => /-t\d+$/.test(set.legacyId));
    assert.deepEqual([units.size, chapters.size, topics.length], counts);
    for (const code of chapters) assert.equal(volume.filter(set => set.legacyId === code + '-activity').length, 1);
    for (const [j, set] of volume.entries()) {
      assert.ok(set.page > (volume[j-1]?.page || 0));
      for (const title of [set.title, set.path[2]]) {
        const [th, en] = bankTitlePair(title);
        assert.match(th, /[ก-๙]/);
        assert.doesNotMatch(en, /[ก-๙]/);
      }
    }
  }
  assert.deepEqual(filterBankSets(sets, 'chapter:m3-b1-u03-c02').map(s => s.page), [105,133,160,164]);
  assert.equal(filterBankSets(sets, 'all', 'Osmosis')[0].page, 115);
  await assert.rejects(client.snapshot('lower-science', sets[0].bankKey), /No questions yet/);
});

test('the lower science outline and existing SCI_JHC sets coexist without changing snapshot keys', async () => {
  const h = service();
  h.properties.set('HUB_BANK_ENABLED_SUBJECTS', 'lower-science');
  h.tables.Sitemap.push(h.menu('legacy', 'ALL', '', 'SCI_JHC'));
  h.tables.SCI_JHC.push(['legacy', '', h.q('Atoms')]);
  const config = { endpoint: 'https://example.org/bank', cacheMs: 60000 };
  const client = createBankClient({ config, fetcher: async url =>
    Response.json(h.get(Object.fromEntries(new URL(url).searchParams))) });
  const local = await client.outline('lower-science');
  assert.deepEqual(h.reads, []);
  const { sets } = await client.catalog('lower-science');
  assert.deepEqual(sets.slice(0, -1), local.sets);
  const old = sets.at(-1);
  assert.equal(old.legacyId, 'legacy');
  const original = await client.snapshot('lower-science', old.bankKey);
  const restored = await client.snapshot('lower-science', old.bankKey, original.revision);
  assert.match(restored.rows[0].html, /Atoms/);
});
