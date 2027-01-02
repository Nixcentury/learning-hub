import { parseHubRoute, resolveHubRoute, createHubShareUrl, routeCatalogFile, routeCatalogVersion } from './hub-routes.js';
import { isMenuRoute as navigable, isActivityRoute, activityForRoute, menuForRoute, routeForTool } from './hub-activity-routes.js';
import { classroomAssignmentRoute } from './classroom-assignment-routes.js';
import { bankSubjects } from '../public/shared/question-bank-model.js';

export function resolveNavigation(catalog, hash) {
  const result = resolveHubRoute(catalog, hash);
  // Subject tabs have one public syllabus. Keep old chapter/content routes
  // available for existing links without exposing the former outer syllabus.
  if (result.route?.kind === 'section' && Object.hasOwn(bankSubjects, result.route.sectionId)) {
    return { route: resolveHubRoute(catalog, `#${result.route.sectionId}/bank`).route, notice: '' };
  }
  if (navigable(result.route) || isActivityRoute(result.route)) return { route: result.route, notice: '' };
  let ancestor = result.route;
  const visited = new Set();
  while (ancestor?.parentHash && !visited.has(ancestor.hash)) {
    visited.add(ancestor.hash);
    ancestor = resolveHubRoute(catalog, ancestor.parentHash).route;
    if (navigable(ancestor)) return { route: ancestor, notice: 'preparing' };
  }
  const parts = parseHubRoute(hash)?.segments || [];
  while (parts.length) {
    const route = resolveHubRoute(catalog, '#' + parts.join('/')).route;
    if (navigable(route)) return { route, notice: 'not-found' };
    parts.pop();
  }
  return { route: resolveHubRoute(catalog, '#overview').route, notice: 'not-found' };
}

export function routeForSelection(catalog, selection) {
  if (!selection || typeof selection.subjectId !== 'string') return null;
  if (selection.review === true) {
    const route = resolveHubRoute(catalog, `#${selection.subjectId}/review${selection.bankKey ? '/' + selection.bankKey : ''}`).route;
    return route?.kind === 'topic-review' ? route : null;
  }
  if (selection.bank === true) {
    const parts = [selection.subjectId, 'bank'];
    if (selection.bankChapterId != null) {
      if (typeof selection.bankChapterId !== 'string' || selection.bankKey) return null;
      parts.push('chapter', selection.bankChapterId);
    }
    if (selection.bankKey) parts.push(selection.bankKey);
    if (selection.toolKey) {
      if (!selection.bankKey && !selection.bankChapterId) return null;
      parts.push(selection.toolKey);
    }
    const route = resolveHubRoute(catalog, '#' + parts.join('/')).route;
    if (['bank', 'bank-tool'].includes(route?.kind)) return route;
    if (!route || !['content', 'content-placeholder'].includes(route.kind)) return null;
    const matchesScope = selection.bankChapterId
      ? route.bankChapterId === selection.bankChapterId : route.bankKey === selection.bankKey;
    return matchesScope ? route : null;
  }
  const { subjectId, chapterId = null, topicId = null } = selection;
  if (topicId && !chapterId) return null;
  const route = catalog.routes.find(route => navigable(route) &&
    (chapterId ? route.subjectId === subjectId : route.sectionId === subjectId) &&
    (route.chapterId || null) === chapterId && (route.topicId || null) === topicId) || null;
  return route && !chapterId ? resolveNavigation(catalog, route.hash).route : route;
}

export function createHubNavigation({ pageFrame, navButtons, showSection, noticeElement,
  canOpenWorkspace = () => false, openActivity = () => false, showMenu = () => {}, onLocationChanged = () => {}, onClassroomRoute = () => {} }) {
  const sections = new Set([...navButtons].map(button => button.dataset.section));
  let catalogPromise = null, catalog = null, revision = 0, current = null;
  let readyPage = null, lastCommand = '', requestedHash = null, notice = '';
  let currentMenu = null, applyingWorkspace = false, activeTool = null;
  const messages = {
    'not-found': ['ไม่พบตำแหน่งในลิงก์นี้ จึงเปิดหน้าที่ใกล้ที่สุดให้แล้ว', 'This location was not found. The nearest available page is open.'],
    'preparing': ['เนื้อหานี้กำลังเตรียม เปิดเมนูบทเรียนให้ก่อน', 'This content is being prepared. The lesson menu is open.'],
    'activity-unavailable': ['เปิดงานจากลิงก์ไม่ได้ ลองใหม่หรือเลือกงานผ่านเมนู', 'This activity could not open. Retry or choose an activity from its menu.'],
    'catalog-unavailable': ['โหลดสารบัญลิงก์ไม่ได้ ยังเลือกบทผ่านเมนูได้ ลองโหลดลิงก์อีกครั้ง', 'The link catalog is unavailable. You can still browse the menus. Retry this link.'],
    'menu-unavailable': ['โหลดเมนูปลายทางไม่สำเร็จ ตรวจการเชื่อมต่อแล้วลองอีกครั้ง', 'The destination menu could not load. Check your connection and retry.'],
  };
  function showNotice(code) {
    notice = code;
    noticeElement.hidden = !code;
    const pair = messages[code] || ['', ''];
    const text = noticeElement.querySelector('[data-route-notice-text]');
    [text.dataset.th, text.dataset.en] = pair;
    text.textContent = pair[document.documentElement.lang === 'en' ? 1 : 0];
    noticeElement.querySelector('[data-route-retry]').hidden = !['catalog-unavailable', 'menu-unavailable', 'activity-unavailable'].includes(code);
  }
  async function loadCatalog() {
    if (!catalogPromise) catalogPromise = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch(new URL(routeCatalogFile, document.baseURI), { cache: 'no-cache', signal: controller.signal });
        if (!response.ok || response.redirected) throw Error('Catalog unavailable');
        const value = await response.json();
        if (value.schemaVersion !== routeCatalogVersion || !Array.isArray(value.routes) || !Array.isArray(value.contents) ||
            !value.routes.every(route => parseHubRoute(route.hash) && Array.isArray(route.aliases)) ||
            !sections.has(resolveNavigation(value, '#overview').route?.sectionId)) throw Error('Invalid catalog');
        catalog = value;
        return value;
      } finally { clearTimeout(timeout); }
    })().catch(error => { catalogPromise = null; throw error; });
    return catalogPromise;
  }
  function writeHistory(hash, mode) {
    if (location.hash === hash) return;
    const method = mode === 'push' ? 'pushState' : 'replaceState';
    history[method](null, '', hash); // URL holds navigation only, never a UID or work state.
  }
  function applyToPage() {
    if (!readyPage || readyPage.subjectId !== currentMenu?.subjectId) return;
    const commandId = `${readyPage.pageId}:${revision}`;
    if (lastCommand === commandId) return;
    lastCommand = commandId;
    pageFrame.contentWindow?.postMessage({ type: 'learning-hub-navigate', pageId: readyPage.pageId,
      commandId, route: { subjectId: currentMenu.subjectId, chapterId: currentMenu.chapterId || null,
        topicId: currentMenu.topicId || null, status: currentMenu.status,
        bank: currentMenu.kind === 'bank', bankKey: currentMenu.bankKey || null,
        bankChapterId: currentMenu.bankChapterId || null,
        canonicalizeBankFilter: !isActivityRoute(current),
        localNavigation: !catalog } }, location.origin);
  }
  async function navigate(hash, mode = 'push', force = false, alreadyOpen = null) {
    const request = ++revision;
    requestedHash = hash;
    let route, code = '';
    try {
      const classroom = classroomAssignmentRoute(hash);
      ({ route, notice: code } = classroom ? { route: classroom, notice: '' } : resolveNavigation(await loadCatalog(), hash));
    }
    catch {
      if (request !== revision) return;
      const sectionId = parseHubRoute(hash)?.segments[0];
      route = { kind: 'section', sectionId: sections.has(sectionId) ? sectionId : 'overview', subjectId: null };
      if (Object.hasOwn(bankSubjects, route.sectionId)) route.subjectId = route.sectionId;
      route.hash = '#' + route.sectionId;
      code = 'catalog-unavailable';
    }
    if (request !== revision || !route) return;
    const menu = catalog ? menuForRoute(catalog, route) : route;
    const sectionId = menu.sectionId || menu.subjectId;
    if (!sections.has(sectionId)) return;
    if ((currentMenu?.sectionId || currentMenu?.subjectId) !== sectionId || force) readyPage = null;
    current = route;
    currentMenu = menu;
    // Keep a requested deep link intact during a network outage so retry can restore it.
    if (code !== 'catalog-unavailable') writeHistory(route.hash, mode);
    else if (mode === 'push') writeHistory(hash, mode);
    requestedHash = location.hash;
    showNotice(code);
    showSection(sectionId, force);
    onClassroomRoute(route.kind === 'classroom-assignment' ? route : null);
    applyToPage();
    applyingWorkspace = true;
    try {
      activeTool = null;
      if (isActivityRoute(route)) {
        if (canOpenWorkspace()) {
          const activity = activityForRoute(catalog, route, location.href);
          if (!activity || (!alreadyOpen && !openActivity(activity))) showNotice('activity-unavailable');
          else activeTool = alreadyOpen || activity.tool;
        }
      } else showMenu(); // Keep frames/answers alive when Back returns to a menu.
    } finally { applyingWorkspace = false; }
    onLocationChanged({ hash: route.hash || location.hash, subjectId: route.subjectId || sectionId,
      titleTh: activeTool?.titleTh || route.titleTh || sectionId, titleEn: activeTool?.titleEn || route.titleEn || sectionId });
  }
  function handleMessage(event) {
    if (event.origin !== location.origin || event.source !== pageFrame.contentWindow) return false;
    const data = event.data;
    if (data?.type === 'learning-hub-navigation-ready') {
      if (typeof data.pageId !== 'string' || data.pageId.length > 100 || data.subjectId !== currentMenu?.subjectId) return true;
      readyPage = { pageId: data.pageId, subjectId: data.subjectId };
      applyToPage(); return true;
    }
    if (!['learning-hub-navigation-request', 'learning-hub-navigation-result'].includes(data?.type)) return false;
    if (!readyPage || data.pageId !== readyPage.pageId || data.commandId !== lastCommand) return true;
    if (data.type === 'learning-hub-navigation-result') {
      if (!data.ok) showNotice('menu-unavailable');
      return true;
    }
    const route = catalog && data.selection?.subjectId === readyPage.subjectId && routeForSelection(catalog, data.selection);
    if (route) void navigate(route.hash);
    else showNotice('not-found');
    return true;
  }
  function fromAddressBar() {
    if (location.hash === requestedHash) return; // popstate and hashchange can describe the same traversal.
    void navigate(location.hash, 'replace');
  }
  return {
    handleMessage,
    openHash(hash) { return navigate(hash); },
    loadCatalog,
    async select(selection) {
      try {
        const route = routeForSelection(await loadCatalog(), selection);
        if (route) await navigate(route.hash);
      } catch { showNotice('catalog-unavailable'); }
    },
    sessionChanged() { void navigate(location.hash, 'replace'); },
    toolActivated(tool) {
      if (applyingWorkspace || !canOpenWorkspace()) return;
      activeTool = tool;
      const route = catalog && routeForTool(catalog, tool, current, location.href);
      if (route && route.hash !== location.hash) void navigate(route.hash, 'push', false, tool);
    },
    workspaceIdle() {
      if (applyingWorkspace) return;
      activeTool = null;
      if (catalog && current) void navigate(menuForRoute(catalog, current).hash, 'replace');
    },
    async shareTarget(tool = activeTool) {
      try {
        const value = await loadCatalog();
        const route = tool ? routeForTool(value, tool, current, location.href) : resolveHubRoute(value, location.hash).route;
        let url = route && createHubShareUrl(value, route.hash, location.href);
        if (url && tool?.context?.toolKind === 'pdf' && ['th', 'en', 'both'].includes(tool.pdfMode)) {
          const target = new URL(url);
          target.searchParams.set('pdfDoc', tool.context.contentId);
          target.searchParams.set('pdfMode', tool.pdfMode);
          if (tool.pdfEdition && /^[a-z][a-z0-9-]{0,127}$/.test(tool.pdfEdition))
            target.searchParams.set('pdfEdition', tool.pdfEdition);
          url = target.href;
        }
        return url ? { url, titleTh: route.titleTh || 'Learning Hub', titleEn: route.titleEn || 'Learning Hub' } : null;
      } catch { return null; }
    },
    start() {
      navButtons.forEach(button => button.addEventListener('click', () => void navigate('#' + button.dataset.section)));
      window.addEventListener('popstate', fromAddressBar);
      window.addEventListener('hashchange', fromAddressBar);
      noticeElement.querySelector('[data-route-retry]').addEventListener('click', () => {
        if (notice === 'catalog-unavailable') catalogPromise = null;
        void navigate(location.hash, 'replace', true);
      });
      void navigate(location.hash, 'replace');
    },
  };
}
