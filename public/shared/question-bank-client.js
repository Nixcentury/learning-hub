import { questionBankConfig } from './question-bank-config.js';
import { bankSubjects, sha256, bankContentId, bankRevisionPattern, normalizeBankCatalog, validateBankSnapshot, BANK_MAX_BYTES } from './question-bank-model.js';

// Local outlines use the same catalog as sheet-backed subjects. Keep navigation
// metadata local and out of the remote response and saved quiz schema.
async function curriculumCatalog(subjectId) {
  const subject = bankSubjects[subjectId];
  const { default: groups } = await subject.curriculum();
  const entries = [], chapters = new Set();
  for (const { id, th, en, chapters: rows } of groups) {
    const level = { id, th, en };
    for (const [code, number, chapterTh, chapterEn, topics, unit] of rows) {
      if (chapters.has(code) || !topics.length) throw Error('Invalid curriculum chapter');
      chapters.add(code);
      const chapter = { code, number, level, unit };
      for (const [topic, titleTh, titleEn, page] of topics) {
        const legacyId = code + '-' + topic;
        const title = titleTh + ' (' + titleEn + ')';
        const path = [subject.th + ' (' + subject.en + ')', 'Learning hub', chapterTh + ' (' + chapterEn + ')', title];
        entries.push({ legacyId, title, path, chapter, page, questionCount: 0 });
      }
    }
  }
  const sets = await Promise.all(entries.map(async entry => ({ ...entry,
    bankKey: 'b-' + (await sha256(subjectId + '\n' + entry.legacyId)).slice(0, 24),
  })));
  const catalog = normalizeBankCatalog({ schemaVersion: 1, subjectId, sets }, subjectId);
  catalog.sets.forEach((set, i) => {
    set.chapter = entries[i].chapter;
    if (entries[i].page) set.page = entries[i].page;
  });
  return catalog;
}

export function createBankClient({ config = questionBankConfig, fetcher = (...args) => fetch(...args) } = {}) {
  const cache = new Map(), pending = new Map();
  const outlines = new Map();
  function outline(subjectId) {
    if (!outlines.has(subjectId)) outlines.set(subjectId, curriculumCatalog(subjectId).catch(error => {
      outlines.delete(subjectId);
      throw error;
    }));
    return outlines.get(subjectId);
  }
  async function loadCatalog(subjectId) {
    const { curriculum, tab } = bankSubjects[subjectId];
    const local = curriculum && await outline(subjectId);
    if (!tab) return { ...local, fetchedAt: Date.now() };
    let sheet;
    try {
      sheet = normalizeBankCatalog(await read({ action: 'catalog', subject: subjectId }), subjectId);
    } catch (error) {
      if (!local) throw error;
      return { ...local, fetchedAt: Date.now(), sheetUnavailable: true };
    }
    if (!local) return sheet;
    // Keep published Sheet keys authoritative, including pre-existing notebook links.
    const keys = new Set(sheet.sets.map(set => set.bankKey));
    return { ...sheet, sets: [...local.sets.filter(set => !keys.has(set.bankKey)), ...sheet.sets] };
  }
  async function read(params) {
    if (!config.endpoint) throw Error('ยังไม่ได้เชื่อมบริการคลังข้อสอบ / Question bank is not connected yet');
    const url = new URL(config.endpoint);
    if (url.protocol !== 'https:' || url.username || url.password || url.hash || url.search) throw Error('Invalid configured bank endpoint');
    Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
    const controller = new AbortController();
    // Apps Script can start slowly; allow its first request time to warm up.
    const timer = setTimeout(() => controller.abort(), 45_000);
    try {
      const response = await fetcher(url.href, { signal: controller.signal, credentials: 'omit', cache: 'no-store', redirect: 'follow' });
      if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw Error('บริการคลังยังไม่พร้อม / Bank service unavailable');
      // Bound streamed responses too; Content-Length is not always present after redirects.
      const reader = response.body?.getReader();
      let text;
      if (reader) {
        const decoder = new TextDecoder(); let size = 0; text = '';
        try { while (true) { const { done, value } = await reader.read(); if (done) break;
          size += value.byteLength; if (size > BANK_MAX_BYTES * 2) { await reader.cancel(); throw Error('Bank response too large'); }
          text += decoder.decode(value, { stream: true });
        } text += decoder.decode(); } finally { reader.releaseLock(); }
      } else { text = await response.text(); if (text.length > BANK_MAX_BYTES * 2) throw Error('Bank response too large'); }
      const value = JSON.parse(text);
      if (value?.ok !== true) throw Error(value?.code === 'snapshot-not-found'
        ? 'ไม่พบโจทย์รุ่นที่บันทึกไว้ จึงยังไม่โหลดคำตอบลงโจทย์รุ่นใหม่ / Saved question version is unavailable'
        : 'เปิดข้อมูลคลังไม่ได้ กรุณาตรวจการเผยแพร่ชุดนี้ / This set is unavailable');
      return value.data;
    } catch (error) {
      if (controller.signal.aborted) throw Error('บริการตอบช้า กรุณาลองโหลดอีกครั้ง / The service is taking longer than expected. Please retry.');
      throw error;
    } finally { clearTimeout(timer); }
  }
  return {
    outline,
    async catalog(subjectId, { force = false } = {}) {
      bankContentId(subjectId, 'b-' + '0'.repeat(24));
      if (pending.has(subjectId)) return pending.get(subjectId);
      const previous = cache.get(subjectId);
      // A manual refresh is allowed every 3s. It never mutates an open quiz.
      if (previous && Date.now() - previous.fetchedAt < (force ? 3000 : config.cacheMs)) return previous;
      const request = loadCatalog(subjectId).then(catalog => {
        cache.set(subjectId, catalog); return catalog;
      }).finally(() => pending.delete(subjectId));
      pending.set(subjectId, request); return request;
    },
    async snapshot(subjectId, bankKey, revision = '') {
      bankContentId(subjectId, bankKey);
      const subject = bankSubjects[subjectId];
      if (subject.curriculum) {
        const catalog = cache.get(subjectId) || await outline(subjectId);
        if (!subject.tab || catalog.sets.some(set => set.chapter && set.bankKey === bankKey)) {
          throw Error('ยังไม่มีข้อสอบในหัวข้อนี้ / No questions yet');
        }
      }
      if (revision && !bankRevisionPattern.test(revision)) throw Error('Invalid bank revision');
      const value = await read({ action: 'questions', subject: subjectId, key: bankKey, ...(revision ? { revision } : {}) });
      return validateBankSnapshot(value, subjectId, bankKey, revision);
    },
  };
}
export const bankClient = createBankClient();
