// Shared PDF contract: optional common/TH/EN links, no account or Quiz data.
export const pdfContentIdPattern = /^[a-z][a-z0-9-]{0,127}$/;

export const pdfFiles = ['common', 'th', 'en', 'answer-common', 'answer-th', 'answer-en'];
export const pdfFields = [...pdfFiles, 'answer-access', 'page-map', 'editions'];

// Only the URL fields change between authored HTML, the portable route catalog
// and the player. Never interpret a caption as a URL or as executable markup.
const languages = ['common', 'th', 'en'];
export function mapPdfEditionUrls(json, map) {
  const rows = JSON.parse(json);
  if (!Array.isArray(rows)) throw Error('PDF editions must be a JSON array.');
  for (const row of rows) {
    for (const key of languages) if (row[key]?.trim()) row[key] = map(row[key]);
  }
  return JSON.stringify(rows);
}

function readEditions(json, base, hub) {
  if (!json?.trim()) return [];
  const rows = JSON.parse(json);
  if (!Array.isArray(rows)) throw Error('PDF editions must be a JSON array.');
  const ids = new Set(['student', 'answer']);
  const fields = new Set(['id', 'titleTh', 'titleEn', 'default', 'access', 'pageMap', ...languages]);
  let hasDefault = false;
  return rows.map(row => {
    if (!row || typeof row.id !== 'string' || !pdfContentIdPattern.test(row.id) || ids.has(row.id) ||
        Object.keys(row).some(k => !fields.has(k))) throw Error('Invalid or duplicate PDF edition ID or unknown field.');
    ids.add(row.id);
    const { id, access = 'public', pageMap = '' } = row;
    if (!['teacher', 'public'].includes(access) || typeof pageMap !== 'string' ||
        (row.default !== undefined && typeof row.default !== 'boolean') ||
        (row.default && (hasDefault || access !== 'public'))) throw Error('Use at most one public default PDF edition.');
    if (row.default) hasDefault = true;
    const th = row.titleTh?.trim(), en = row.titleEn?.trim();
    if (!(th || en) || th?.length > 120 || en?.length > 120) throw Error('Give each PDF edition a short title.');
    const sources = {};
    for (const key of languages) {
      if (row[key] !== undefined && typeof row[key] !== 'string') throw Error('PDF links must be strings.');
      if (!row[key]?.trim()) continue;
      const source = resolvePdfSource(row[key], base, hub);
      if (access === 'teacher' && source.kind !== 'drive') throw Error('Teacher editions require restricted Drive files.');
      sources[key] = source;
    }
    return { id, titleTh: th || en, titleEn: en || th, access, default: !!row.default,
      sources, defaultLanguage: languages.find(k => sources[k]), pageMap: parsePageMap(pageMap) };
  }).filter(row => row.defaultLanguage);
}


export function resolveAuthoredPdfLinks(root, baseUrl) {
  root?.querySelectorAll('a[data-hub-pdf]').forEach(link => {
    const editions = link.getAttribute('data-pdf-editions');
    if (editions?.trim()) {
      link.setAttribute('data-pdf-editions', mapPdfEditionUrls(editions, value => new URL(value, baseUrl).href));
    }
    const inline = !!editions || pdfFiles.map(key => 'data-pdf-' + key).some(name => link.hasAttribute(name));
    if (inline) {
      for (const name of pdfFiles.map(key => 'data-pdf-' + key)) {
        const value = link.getAttribute(name);
        if (value?.trim()) link.setAttribute(name, new URL(value, baseUrl).href);
      }
      return;
    }
    const attribute = link.hasAttribute('data-pdf-src') ? 'data-pdf-src' : 'href';
    const value = link.getAttribute(attribute);
    if (value) link.setAttribute(attribute, new URL(value, baseUrl).href);
  });
}

// undefined means the older descriptor-link format; {} is a valid draft.
export function inlinePdfSources(attributes) {
  const names = pdfFields;
  if (!names.some(key => Object.hasOwn(attributes, `data-pdf-${key}`))) return undefined;
  if (attributes['data-pdf-src']?.trim()) throw Error('Do not mix inline PDF links with a descriptor path.');
  return Object.fromEntries(names.filter(key => Object.hasOwn(attributes, `data-pdf-${key}`))
    .map(key => [key, attributes[`data-pdf-${key}`]]));
}

export function createInlinePdfManifest(sources, contentId, baseUrl, hubUrl) {
  if (!sources || typeof sources !== 'object' || Array.isArray(sources) ||
      Object.keys(sources).some(key => !pdfFields.includes(key))) throw Error('Unsupported PDF field.');
  return createPdfManifest({ 'data-learning-pdf': '1', 'data-activity-id': contentId,
    ...Object.fromEntries(Object.entries(sources).map(([key, value]) => [`data-pdf-${key}`, value])) }, [], baseUrl, hubUrl);
}

export function safePdfLink(value, baseUrl) {
  if (typeof value !== 'string' || !value.trim() || /[\\\u0000-\u001f\u007f]/.test(value)) return null;
  try {
    const base = new URL(baseUrl), url = new URL(value.trim(), base);
    if (url.username || url.password || (url.protocol !== 'https:' &&
        !(url.protocol === 'http:' && url.origin === base.origin))) return null;
    return url.href;
  } catch { return null; }
}

export function resolvePdfSource(value, descriptorUrl, hubUrl) {
  const href = safePdfLink(value, descriptorUrl);
  if (!href) throw Error('PDF source must be an HTTPS URL or a local PDF path.');
  const url = new URL(href), hub = new URL(hubUrl);
  if (url.hostname === 'drive.google.com') {
    const match = url.pathname.match(/^\/file\/d\/([a-zA-Z0-9_-]{10,200})\/(?:view|preview)\/?$/);
    if (!match || url.protocol !== 'https:' || url.port) throw Error('Use a Google Drive /file/d/FILE_ID/view link.');
    const preview = new URL(`https://drive.google.com/file/d/${match[1]}/preview`);
    const original = new URL(`https://drive.google.com/file/d/${match[1]}/view`);
    const key = url.searchParams.get('resourcekey');
    if (key) {
      if (!/^[a-zA-Z0-9_-]{1,200}$/.test(key)) throw Error('Invalid Drive resource key.');
      preview.searchParams.set('resourcekey', key); original.searchParams.set('resourcekey', key);
    }
    return { kind: 'drive', url: preview.href, originalUrl: original.href };
  }
  if (!/\.pdf$/i.test(url.pathname) || url.hash || /%(?:2e|2f|5c|25|00)/i.test(url.pathname))
    throw Error('Use a direct .pdf URL without a fragment, or a Google Drive file link.');
  if (url.origin === hub.origin && (!url.pathname.startsWith(new URL('content/', hub).pathname) || url.search))
    throw Error('Local PDFs must be under content/ without query parameters.');
  return { kind: 'pdf', url: url.href, originalUrl: url.href };
}

// attributes and links are plain data; this function never executes descriptor HTML.
export function createPdfManifest(attributes, links, descriptorUrl, hubUrl) {
  if (attributes['data-learning-pdf'] !== '1' || !pdfContentIdPattern.test(attributes['data-activity-id'] || ''))
    throw Error('PDF descriptor needs data-learning-pdf="1" and a stable data-activity-id.');
  const sources = {};
  for (const key of pdfFiles) {
    const name = `data-pdf-${key}`, legacyName = key === 'common' ? 'data-pdf-src' : `data-pdf-src-${key}`;
    const value = attributes[name], oldValue = attributes[legacyName];
    if (value?.trim() && oldValue?.trim() && value.trim() !== oldValue.trim()) throw Error(`Conflicting ${key} PDF links.`);
    const candidate = value?.trim() ? value : oldValue;
    if (candidate !== undefined && typeof candidate !== 'string') throw Error('PDF links must be strings.');
    if (candidate?.trim()) sources[key] = resolvePdfSource(candidate, descriptorUrl, hubUrl);
  }
  const defaultLanguage = ['common', 'th', 'en'].find(key => sources[key]) || null;
  const answers = Object.entries(sources).filter(([key]) => key.startsWith('answer-'));
  const access = attributes['data-pdf-answer-access']?.trim() || 'public';
  if (!['public', 'teacher', 'none'].includes(access)) throw Error('Invalid PDF answer access.');
  if (answers.length && (!defaultLanguage || access === 'none')) throw Error('Answers need a student PDF and enabled access.');
  for (const [key, source] of answers) {
    if (access === 'teacher' && source.kind !== 'drive') throw Error('Teacher answers require restricted Drive files.');
    if (['th', 'en', 'common'].some(lang => sources[lang]?.url === source.url)) throw Error('Separate student and answer files.');
    if (key !== 'answer-common' && !sources.common && !sources[key.slice(7)]) throw Error('Missing student language for answer.');
  }
  const mapText = attributes['data-pdf-page-map']?.trim();
  const pageMap = parsePageMap(mapText);
  if (pageMap.length && !answers.length) throw Error('Page mapping requires answer files.');
  const editions = readEditions(attributes['data-pdf-editions'], descriptorUrl, hubUrl);
  const first = editions.find(row => row.default) || editions.find(row => row.access === 'public');
  if (!defaultLanguage && editions.length && !first) throw Error('Include a public PDF edition.');
  const options = {};
  if (editions.length) options.editions = JSON.stringify(editions.map(row => ({
    id: row.id, titleTh: row.titleTh, titleEn: row.titleEn, access: row.access, default: row.default,
    pageMap: row.pageMap.map(r => r.page + ':' + r.first + '-' + r.end).join(','),
    ...Object.fromEntries(Object.entries(row.sources).map(([key, source]) => [key, source.originalUrl])),
  })));
  if (access !== 'public') options['answer-access'] = access;
  if (mapText) options['page-map'] = mapText;
  const resources = links.map(link => {
    const url = safePdfLink(link.href, descriptorUrl);
    if (!url || !link['data-th']?.trim() || !link['data-en']?.trim())
      throw Error('PDF resource links need a safe web URL and data-th/data-en labels.');
    return { url, titleTh: link['data-th'].trim().slice(0, 180), titleEn: link['data-en'].trim().slice(0, 180) };
  });
  if (resources.length > 20) throw Error('PDF descriptor supports at most 20 resource links.');
  return { contentId: attributes['data-activity-id'], sources, defaultLanguage, options, access, pageMap,
    editions, source: sources[defaultLanguage] || first?.sources[first.defaultLanguage] || null, ready: !!(defaultLanguage || first), resources };
}

export function selectPdfVariant(manifest, language) {
  const requested = language === 'en' ? 'en' : 'th';
  const key = manifest.sources[requested] ? requested : manifest.sources.common ? 'common' : manifest.defaultLanguage;
  return { key, source: manifest.sources[key] || null, fallback: !!key && key !== 'common' && key !== requested };
}

// Native downloads work for same-origin files. Cross-origin PDF.js documents
// can supply bytes for a Blob download after loading; Drive keeps its own UI.
export function pdfDownloadAction(source, hubUrl, filename) {
  const kind = source.kind === 'drive' ? 'provider'
    : new URL(source.url).origin === new URL(hubUrl).origin ? 'native' : 'blob';
  return { kind, url: source.originalUrl, filename };
}

// Ordered answer ranges. Unlisted pages use the same number in both editions.
export function parsePageMap(text) {
  if (!text) return [];
  if (text.length > 4096) throw Error('PDF page map is too long.');
  let student = 0, last = 0;
  return text.split(',').map(item => {
    const match = /^([1-9]\d{0,4}):([1-9]\d{0,4})(?:-([1-9]\d{0,4}))?$/.exec(item.trim());
    if (!match) throw Error('Expected PDF page mapping like 1:1,2:2-3,3:4.');
    const page = Number(match[1]), first = Number(match[2]), end = Number(match[3] || match[2]);
    if (page <= student || first <= last || end < first) throw Error('PDF page ranges must increase without overlap.');
    student = page; last = end;
    return { page, first, end };
  });
}

export function mappedPage(rows, page, toAnswers) {
  const row = rows.find(r => toAnswers ? r.page === page : page >= r.first && page <= r.end);
  return row ? (toAnswers ? row.first : row.page) : page;
}

export function pdfEditions(manifest, mode, teacher) {
  const langs = mode === 'both' ? ['th', 'en'] : [mode];
  const choices = langs.map(lang => {
    const student = selectPdfVariant(manifest, lang);
    const language = student.key === 'common' ? lang : student.key;
    const key = manifest.sources['answer-' + language] ? 'answer-' + language : 'answer-common';
    const source = manifest.sources[key];
    const allowed = manifest.access === 'public' || (manifest.access === 'teacher' && teacher);
    const answer = source && allowed ? { key, source, fallback: student.fallback } : null;
    return { student, answer };
  });
  return choices;
}

// V1/V2 keep their existing language and answer visibility rules.
export function pdfChoices(manifest, mode, teacher) {
  const choices = [];
  if (manifest.defaultLanguage || !manifest.ready) {
    const legacy = pdfEditions(manifest, mode, teacher);
    choices.push({ id: 'student', titleTh: 'โจทย์', titleEn: 'Questions', pageMap: [],
      files: legacy.map(c => c.student) });
    const files = legacy.map(c => c.answer).filter(Boolean);
    if (files.length) choices.push({ id: 'answer', titleTh: 'เฉลย', titleEn: 'Answers',
      pageMap: manifest.pageMap, files, access: manifest.access });
  }
  for (const row of manifest.editions) {
    if (row.access === 'teacher' && !teacher) continue;
    const files = (mode === 'both' ? ['th', 'en'] : [mode]).map(lang => selectPdfVariant(row, lang));
    choices.push({ ...row, files });
  }
  return choices;
}

export function printPages(input, total) {
  const pages = new Set();
  for (const item of input.split(',')) {
    const match = /^(\d+)(?:-(\d+))?$/.exec(item.trim());
    if (!match) throw Error('Invalid page range');
    const first = Number(match[1]), last = Number(match[2] || match[1]);
    if (!first || last < first || last > total) throw Error('Page out of bounds');
    for (let i = first; i <= last; i++) {
      pages.add(i);
      if (pages.size > 20) throw Error('Print at most 20 pages at once.');
    }
  }
  return [...pages];
}
