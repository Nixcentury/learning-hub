import { routeCatalogVersion, routeSegmentPattern, parseHubRoute } from '../js/hub-routes.js';
import { toolCatalog } from '../js/legacy-tool-catalog.js';
import { readMetadata, metadataNodes, metadataText } from './route-html-metadata.mjs';
import { bankSubjects, bankKeyPattern } from '../public/shared/question-bank-model.js';
import { questionBankTools } from '../public/shared/question-bank-config.js';
import { mapPdfEditionUrls, inlinePdfSources, createInlinePdfManifest, createPdfManifest } from '../public/shared/pdf-content-model.js';

import { createVideoManifest } from '../public/shared/video-content-model.js';

const site = new URL('https://catalog.invalid/learning-hub/');
const has = (node, attr) => Object.hasOwn(node.attrs, attr);
const nodesWith = (node, attr, templates = false) => metadataNodes(node, item => has(item, attr), templates);
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;

export function localCatalogPath(href, from, folder = 'content/', allowSearch = false) {
  if (!href?.trim() || /[\\\u0000-\u0020]/.test(href) || /^(?:[a-z][\w+.-]*:|\/\/)/i.test(href)) throw Error(`Invalid local link: ${href}`);
  const url = new URL(href, new URL(from, site));
  if (url.origin !== site.origin || !url.pathname.startsWith(site.pathname + folder) ||
      !url.pathname.endsWith('.html') || url.hash || (!allowSearch && url.search) ||
      /%(?:2e|2f|5c|25|00)/i.test(url.pathname)) throw Error(`Link escapes ${folder || 'Hub'}: ${href}`);
  return decodeURIComponent(url.pathname.slice(site.pathname.length));
}

// read(webPath) is injected: build uses the repository; unit tests use memory.
// Only reachable, declared navigation is indexed. Never include answers/user data.
export async function buildRouteCatalog({ read, legacyCatalog = toolCatalog, bankMenus = [], bankTools = questionBankTools }) {
  const files = new Map(), routeKeys = new Map(), contentById = new Map(), contentFiles = new Map();
  const placeholders = new Map();
  const routes = [], pendingReadings = [], scannedReadings = new Set();
  function fail(file, text, node) { throw Error(`${file}:${node?.line || 1}: ${text}`); }
  function id(value, file, label = 'ID') {
    if (!routeSegmentPattern.test(value || '')) fail(file, `Invalid ${label}: ${value}`);
    return value;
  }
  async function load(file) {
    if (!files.has(file)) files.set(file, Promise.resolve().then(() => read(file)).then(readMetadata)
      .catch(error => { throw Object.assign(Error(`${file}:${error.line || 1}: ${error.message}`), { code: error.code }); }));
    return files.get(file);
  }
  // Only genuinely absent files become drafts. Parse errors, permissions, unsafe
  // URLs and mismatching IDs still fail; a blanket catch would hide real defects.
  async function menuSource(href, file, node = { attrs: {} }) {
    const status = node.attrs['data-status'];
    if (status && !['draft', 'ready'].includes(status)) fail(file, 'data-status must be draft or ready', node);
    let source = null;
    if (href?.trim()) {
      try { source = localCatalogPath(href.trim(), file); }
      catch (error) { fail(file, error.message, node); }
    }
    if (!source || status === 'draft') return null;
    try { await load(source); return source; }
    catch (error) { if (['ENOENT', 'ENOTDIR'].includes(error.code)) return null; throw error; }
  }
  function preparingContent({ contentId, parent, placement, title, file }) {
    if (!/^[a-z][a-z0-9-]{0,127}$/.test(contentId)) fail(file, `Invalid content ID: ${contentId}`);
    const where = { parentHash: parent.hash, ...contextOf(parent) };
    if (placement) addRoute({ ...placement, kind: 'content-placeholder', status: 'preparing', contentId, ...where, ...title }, file);
    if (!placeholders.has(contentId)) placeholders.set(contentId, { contentId, ...where, ...title, file });
  }
  function unique(root, attribute, file, templates = false) {
    const found = nodesWith(root, attribute, templates);
    if (found.length !== 1) fail(file, `Expected exactly one ${attribute}`);
    return found[0];
  }
  function labels(node, prefix = 'data-', fallback = '') {
    return { titleTh: node.attrs[prefix + 'th']?.trim() || fallback,
      titleEn: node.attrs[prefix + 'en']?.trim() || node.attrs[prefix + 'th']?.trim() || fallback };
  }
  function addRoute(route, file) {
    const keys = [route.hash, ...route.aliases];
    if (keys.length > 64) fail(file, `Too many route aliases: ${route.hash}`);
    for (const key of keys) {
      if (!parseHubRoute(key)) fail(file, `Invalid route: ${key}`);
      if (routeKeys.has(key)) fail(file, `Route collision ${key}; already declared in ${routeKeys.get(key)}`);
      routeKeys.set(key, file);
    }
    routes.push(route);
    return route;
  }
  function childPath(parent, node, stableId, file) {
    const preferred = id(node.attrs['data-route-slug'] || stableId, file, 'route slug');
    const extra = (node.attrs['data-route-aliases'] || '').trim().split(/\s+/).filter(Boolean);
    extra.forEach(value => id(value, file, 'route alias'));
    const hash = `${parent.hash}/${preferred}`;
    const all = [parent.hash, ...parent.aliases].flatMap(prefix =>
      [...new Set([preferred, stableId, ...extra])].map(segment => `${prefix}/${segment}`));
    return { hash, aliases: [...new Set(all)].filter(value => value !== hash).sort(compare) };
  }
  function contextOf(route) {
    return { subjectId: route.subjectId || route.sectionId || 'general', chapterId: route.chapterId || '1', topicId: route.topicId || 'html-reference' };
  }
  async function registerContent({ contentId, toolKind, source, pdfSources, videoSource, parent, title, placement, file }) {
    id(contentId, file, 'content ID');
    if (!/^[a-z]/.test(contentId) || !['quiz', 'simulation', 'html', 'pdf', 'video'].includes(toolKind)) fail(file, 'Invalid content kind or ID');
    const isVideo = toolKind === 'video';
    const inline = toolKind === 'pdf' && pdfSources !== undefined;
    let doc;
    if (isVideo) {
      const manifest = createVideoManifest(videoSource, contentId);
      if (!manifest.ready) { preparingContent({ contentId, parent, title, placement, file }); return; }
      videoSource = manifest.source.url;
    } else if (inline) {
      const manifest = createInlinePdfManifest(pdfSources, contentId, new URL(file, site).href, site.href);
      if (!manifest.ready) { preparingContent({ contentId, parent, title, placement, file }); return; }
      pdfSources = Object.fromEntries(Object.entries(manifest.sources).map(([key, value]) => {
        const url = new URL(value.originalUrl);
        return [key, url.origin === site.origin ? url.pathname.slice(site.pathname.length) : url.href];
      }));
      Object.assign(pdfSources, manifest.options);
      if (pdfSources.editions) pdfSources.editions = mapPdfEditionUrls(pdfSources.editions, href =>
        href.startsWith(site.href) ? href.slice(site.href.length) : href);
    } else {
      doc = await load(source);
      const marker = toolKind === 'pdf' ? 'data-learning-pdf' : toolKind === 'html' ? 'data-learning-html' : toolKind === 'quiz' ? 'data-learning-activity-content' : 'data-learning-simulation';
      const target = unique(doc, marker, source);
      if (['html', 'pdf'].includes(toolKind) && target.tag !== 'html') fail(source, 'Reading marker must be on html');
      if (toolKind !== 'html' && target.attrs['data-activity-id'] !== contentId) fail(file, `Content ID ${contentId} does not match destination activity ID`);
      if (toolKind === 'quiz' && target.attrs['data-activity-kind'] !== 'quiz') fail(source, 'Expected a quiz');
      if (toolKind === 'pdf' && !createPdfManifest(target.attrs, [], new URL(source, site).href, site.href).ready) {
        preparingContent({ contentId, parent, title, placement, file }); return;
      }
    }
    const previous = contentById.get(contentId);
    if (previous && (previous.toolKind !== toolKind || (isVideo ? previous.videoSource !== videoSource : inline
        ? JSON.stringify(previous.pdfSources) !== JSON.stringify(pdfSources)
        : previous.pdfSources || previous.source !== source))) fail(file, `Content ID conflict: ${contentId} already points to ${previous.source}`);
    const otherId = !inline && !isVideo && contentFiles.get(source);
    if (otherId && otherId !== contentId) fail(file, `Content file ${source} has two IDs: ${otherId}, ${contentId}`);
    const content = previous || { id: contentId, toolKind, source, ...(isVideo ? { videoSource } : {}), ...(inline ? { pdfSources } : {}), ...title, canonicalHash: `#content/${contentId}`, placements: [] };
    contentById.set(contentId, content);
    if (!inline && !isVideo) contentFiles.set(source, contentId);
    const where = { parentHash: parent.hash, ...contextOf(parent) };
    if (!content.placements.some(item => JSON.stringify(item) === JSON.stringify(where))) content.placements.push(where);
    if (placement) addRoute({ ...placement, kind: 'content', status: 'ready', contentId, ...where, ...title }, file);
    // Shared HTML buttons may also appear inside an authored Quiz or simulation.
    if (!inline && !isVideo) pendingReadings.push({ doc, source, parent: { ...where, hash: content.canonicalHash, aliases: [] } });
  }
  async function htmlLinks(doc, file, parent) {
    for (const node of metadataNodes(doc, node => has(node, 'data-hub-html') || has(node, 'data-hub-pdf') || has(node, 'data-hub-video'))) {
      if (!['a', 'button'].includes(node.tag)) continue;
      const a = node.attrs;
      const isPdf = has(node, 'data-hub-pdf'), isVideo = has(node, 'data-hub-video');
      const videoSource = isVideo ? createVideoManifest(a['data-video-src'] ?? a.href ?? '', a['data-content-id']).source?.url || '' : undefined;
      const pdfSources = isPdf ? inlinePdfSources(a) ?? (!(a['data-pdf-src'] || a.href)?.trim() ? {} : undefined) : undefined;
      const where = { ...parent, subjectId: a['data-subject-id'] || contextOf(parent).subjectId,
        chapterId: a['data-chapter-id'] || contextOf(parent).chapterId, topicId: a['data-topic-id'] || contextOf(parent).topicId };
      for (const field of ['subjectId', 'chapterId', 'topicId']) id(where[field], file, field);
      const values = { contentId: a['data-content-id'], toolKind: isVideo ? 'video' : isPdf ? 'pdf' : 'html', parent: where,
        title: labels(node, 'data-', metadataText(node)), file };
      const source = isVideo || pdfSources !== undefined ? file : await menuSource(a[isPdf ? 'data-pdf-src' : 'data-html-src'] || a.href, file, node);
      if ((isPdf || isVideo) && a['data-status'] === 'draft') preparingContent(values);
      else if (source) await registerContent({ ...values, source, ...(isVideo ? { videoSource } : {}), ...(pdfSources !== undefined ? { pdfSources } : {}) });
      else if (isPdf) preparingContent(values);
      else fail(file, 'HTML link destination is unavailable', node);
    }
  }
  async function menu(file, parent, kind) {
    const doc = await load(file);
    const root = unique(doc, 'data-learning-menu', file);
    const a = root.attrs;
    if (root.tag !== 'nav' || a['data-menu-kind'] !== kind || a['data-subject-id'] !== parent.subjectId ||
        a['data-chapter-id'] !== parent.chapterId || (kind === 'tools' && a['data-topic-id'] !== parent.topicId)) fail(file, 'Menu context mismatch');
    let bankOrder = 0;
    for (const node of metadataNodes(root, item => item.tag === 'a')) {
      const entry = node.attrs;
      const isContent = kind === 'tools' || ['html', 'pdf', 'video'].includes(entry['data-tool-kind']);
      const key = id(entry[isContent ? 'data-content-id' : 'data-topic-id'], file);
      const title = labels(node, 'data-', key);
      const bankScope = parent.bankKey ? { bankKey: parent.bankKey }
        : parent.bankChapterId ? { bankChapterId: parent.bankChapterId } : null;
      const bank = Boolean(bankScope);
      const toolKey = bank ? entry['data-tool-key'] || key : key;
      if (bank && (!/^[a-z][a-z0-9-]{0,63}$/.test(toolKey) || ['quiz', 'notebook'].includes(toolKey)))
        fail(file, 'Bank tools need a unique data-tool-key (not quiz or notebook)', node);
      const placement = { ...childPath(parent, node, toolKey, file),
        ...(bank ? { ...bankScope, toolKey, bankOrder: bankOrder++, toolKind: entry['data-tool-kind'],
          descriptionTh: entry['data-description-th']?.trim() || '',
          descriptionEn: entry['data-description-en']?.trim() || '' } : {}) };
      const href = entry.href?.trim();
      if (!isContent) {
        const source = await menuSource(href, file, node);
        const topic = addRoute({ ...placement, kind: 'topic', status: source ? 'ready' : 'preparing',
          subjectId: parent.subjectId, chapterId: parent.chapterId, topicId: key, parentHash: parent.hash, source, ...title }, file);
        if (source) await menu(source, topic, 'tools');
      } else {
        const toolKind = entry['data-tool-kind'];
        if (!['quiz', 'simulation', 'html', 'pdf', 'video'].includes(toolKind)) fail(file, `Content ${key}: data-tool-kind must be quiz, simulation, html, pdf, or video (received ${toolKind || '(empty)'})`, node);
        const pdfSources = toolKind === 'pdf' ? inlinePdfSources(entry) ?? (!href ? {} : undefined) : undefined;
        const isVideo = toolKind === 'video';
        const videoSource = isVideo ? createVideoManifest(entry['data-video-src'] ?? href ?? '', key).source?.url || '' : undefined;
        const source = isVideo || pdfSources !== undefined ? file : await menuSource(href, file, node);
        const values = { contentId: key, toolKind, source, parent: kind === 'topics' ? { ...parent, topicId: 'chapter-reference' } : parent, placement, title, file };
        if (source && entry['data-status'] !== 'draft') await registerContent({ ...values, ...(isVideo ? { videoSource } : {}), ...(pdfSources !== undefined ? { pdfSources } : {}) });
        else preparingContent(values);
      }
    }
    if (has(root, 'data-chapter-overview-src')) {
      if (kind !== 'topics') fail(file, 'Overview belongs to a chapter, not a topic');
      const key = `${parent.subjectId}-chapter-${parent.chapterId}-overview`;
      const source = await menuSource(a['data-chapter-overview-src'], file);
      const placement = childPath(parent, { attrs: {} }, 'overview', file);
      const title = { titleTh: 'ผลการเรียนรู้และสรุปบท', titleEn: 'Learning outcomes and chapter summary' };
      const values = { contentId: key, toolKind: 'html', source, parent: { ...parent, topicId: 'chapter-overview' }, placement, title, file };
      if (source) await registerContent(values); else preparingContent(values);
    }
  }
  async function legacyTools(chapter, file) {
    // These are the controls currently shown by subject-page.js, not every internal tool.
    const kinds = chapter.subjectId === 'test' ? ['quiz', 'simulation', 'notebook'] : ['simulation', 'notebook'];
    let available = 0;
    for (const kind of kinds) {
      const toolId = `${chapter.subjectId}-c${chapter.chapterId}-${kind}`;
      const tool = legacyCatalog[toolId];
      if (!tool) continue; // A new heading may be published before any tools exist.
      available += 1;
      const page = localCatalogPath(tool.page, 'index.html', 'pages/tools/', true);
      await load(page);
      const pageUrl = new URL(tool.page, site);
      const content = pageUrl.searchParams.get('content');
      if (content) await load(localCatalogPath(content, page));
      const value = { kind: 'legacy-tool', status: 'legacy', toolId, storageContentId: tool.context.contentId,
        subjectId: chapter.subjectId, chapterId: chapter.chapterId, parentHash: chapter.hash,
        titleTh: tool.titleTh, titleEn: tool.titleEn };
      addRoute({ ...childPath(chapter, { attrs: {} }, kind, file), ...value }, file);
      addRoute({ hash: `#tool/${toolId}`, aliases: [], ...value }, file);
    }
    if (!available) chapter.status = 'preparing';
  }

  const index = await load('index.html');
  const sections = nodesWith(index, 'data-section').filter(node => has(node, 'data-page-src'));
  if (!sections.length) fail('index.html', 'No Hub sections found');
  for (const section of sections) {
    const key = id(section.attrs['data-section'], 'index.html', 'section ID');
    if (['content', 'tool'].includes(key)) fail('index.html', `Reserved section ID: ${key}`);
    const page = localCatalogPath(section.attrs['data-page-src'], 'index.html', 'pages/');
    const doc = await load(page);
    const subjectNodes = nodesWith(doc, 'data-subject-page');
    if (subjectNodes.length > 1) fail(page, 'Multiple subject roots');
    const subject = subjectNodes[0];
    const sectionRoute = addRoute({ hash: `#${key}`, aliases: [], kind: 'section', status: 'ready',
      sectionId: key, subjectId: subject ? key : null, source: page,
      ...(subject ? labels(subject, 'data-subject-title-', key) : { titleTh: key, titleEn: key }) }, 'index.html');
    if (subject) {
      if (subject.attrs['data-subject-id'] !== key) fail(page, 'Subject ID does not match Hub section');
      const template = metadataNodes(doc, node => node.tag === 'template' && node.attrs.id === 'subject-chapters', true);
      if (template.length !== 1) fail(page, 'Expected one subject-chapters template');
      const seenIds = new Set();
      for (const node of nodesWith(template[0], 'data-chapter', true)) {
        const chapterId = id(node.attrs['data-chapter'], page, 'chapter ID');
        if (seenIds.has(chapterId)) fail(page, `Duplicate chapter ID ${chapterId}`);
        seenIds.add(chapterId);
        const title = unique(node, 'data-chapter-title', page);
        const declaredMenu = has(node, 'data-chapter-src') || node.attrs['data-status'] === 'draft';
        const source = await menuSource(node.attrs['data-chapter-src'], page, node);
        const chapter = addRoute({ ...childPath(sectionRoute, node, chapterId, page), kind: 'chapter', status: source ? 'ready' : declaredMenu ? 'preparing' : 'legacy',
          subjectId: key, chapterId, source, parentHash: sectionRoute.hash, ...labels(title, 'data-', chapterId) }, page);
        if (source) await menu(source, chapter, 'topics'); else if (!declaredMenu) await legacyTools(chapter, page);
      }
    }
    await htmlLinks(doc, page, sectionRoute);
  }
  // Optional, filesystem-discovered tool menus augment the live Sheet hierarchy.
  // They never enumerate/publish sets or modify their question/snapshot identity.
  for (const file of [...new Set(bankMenus)].sort(compare)) {
    const match = /^content\/bank\/([a-z][a-z0-9-]*)\/([bc]-[a-f0-9]{24})\.html$/.exec(file);
    if (!match) fail(file, 'Bank menu path must be content/bank/<subject>/<set or chapter ID>.html');
    const [, subjectId, bankKey] = match;
    const section = routes.find(route => route.kind === 'section' && route.subjectId === subjectId);
    if (!section || !Object.hasOwn(bankSubjects, subjectId)) fail(file, 'Bank subject is not a declared Hub subject');
    if (bankKey.startsWith('c-')) {
      // The chapter itself still comes from the live bank. Only index its authored tools.
      await menu(file, { hash: `#${subjectId}/bank/chapter/${bankKey}`, aliases: [],
        subjectId, chapterId: 'bank', topicId: bankKey, bankChapterId: bankKey }, 'tools');
      continue;
    }
    const doc = await load(file);
    const root = unique(doc, 'data-learning-menu', file);
    // Reject another hash-shaped ID used as a friendly alias: it could hijack
    // a live Sheet set that has no authored menu yet.
    const slugs = [root.attrs['data-route-slug'], ...(root.attrs['data-route-aliases'] || '').trim().split(/\s+/)];
    if (slugs.some(slug => bankKeyPattern.test(slug || '') && slug !== bankKey))
      fail(file, 'A bank route cannot alias a different bankKey', root);
    const parent = { hash: `#${subjectId}/bank`, aliases: [] };
    const bank = addRoute({ ...childPath(parent, root, bankKey, file), kind: 'bank', status: 'ready',
      subjectId, chapterId: 'bank', topicId: bankKey, bankKey, source: file,
      parentHash: parent.hash, ...labels(root, 'data-title-', bankKey) }, file);
    const systemTools = [
      { key: 'quiz', titleTh: 'แสดงข้อสอบ', titleEn: 'Open quiz' },
      { key: 'notebook', titleTh: 'สมุดบันทึก', titleEn: 'Notebook' },
    ];
    const manualTools = (bankTools[`${subjectId}/${bankKey}`] || []).filter(tool =>
      /^[a-z][a-z0-9-]{0,63}$/.test(tool?.key || '') && !['quiz', 'notebook'].includes(tool.key));
    for (const tool of [...systemTools, ...manualTools]) {
      addRoute({ ...childPath(bank, { attrs: {} }, tool.key, file), kind: 'bank-tool', status: 'ready',
        subjectId, bankKey, toolKey: tool.key, parentHash: bank.hash,
        titleTh: tool.titleTh || tool.key, titleEn: tool.titleEn || tool.titleTh || tool.key }, file);
    }
    // The existing parser registers HTML/Quiz/Simulation/PDF and safe drafts.
    // Route collision checks also prohibit overriding the built-ins/manual tools.
    await menu(file, bank, 'tools');
  }
  await htmlLinks(index, 'index.html', routes.find(route => route.hash === '#overview') || routes[0]);
  for (let i = 0; i < pendingReadings.length; i += 1) {
    const reading = pendingReadings[i];
    const key = JSON.stringify([reading.source, contextOf(reading.parent)]);
    if (scannedReadings.has(key)) continue;
    scannedReadings.add(key);
    await htmlLinks(reading.doc, reading.source, reading.parent);
  }
  for (const content of contentById.values()) {
    content.placements.sort((a, b) => compare(JSON.stringify(a), JSON.stringify(b)));
    const first = content.placements[0];
    addRoute({ hash: content.canonicalHash, aliases: [], kind: 'content', status: 'ready', contentId: content.id,
      ...first, titleTh: content.titleTh, titleEn: content.titleEn }, content.source);
  }
  for (const [id, entry] of placeholders) {
    if (contentById.has(id)) continue; // A ready placement keeps its canonical URL.
    const { file, ...route } = entry;
    addRoute({ hash: `#content/${id}`, aliases: [], kind: 'content-placeholder', status: 'preparing', ...route }, file);
  }
  return { schemaVersion: routeCatalogVersion, routes: routes.sort((a, b) => compare(a.hash, b.hash)),
    contents: [...contentById.values()].sort((a, b) => compare(a.id, b.id)) };
}
