// Menu HTML is data only: copy text/links into shared cards, never execute its markup.
import { createVideoManifest } from '../../shared/video-content-model.js';
import { readMenuCatalog, availableMenuSource } from './menu-availability.js';
import { inlinePdfSources, createInlinePdfManifest } from '../../shared/pdf-content-model.js';
export function createSubjectContentNavigation({ root, subject, setStage, backToChapters, requestNavigation = () => false }) {
  const panel = document.createElement("section");
  panel.className = "activity-view content-menu-view";
  panel.hidden = true;
  panel.innerHTML = `<nav class="content-breadcrumb" aria-label="เส้นทางเนื้อหา / Content path"></nav>
    <header class="activity-heading surface">
      <button type="button" class="back-button" data-menu-back></button>
      <div><small class="eyebrow" data-menu-layer></small><h2 data-menu-title tabindex="-1"></h2>
      <p data-menu-description></p></div>
    </header>
    <p class="content-menu-notice" role="status" aria-live="polite" hidden></p>
    <div class="activity-grid" data-menu-cards></div>
    <footer class="chapter-overview-footer" data-chapter-overview-footer hidden>
      <button type="button" class="activity-card chapter-overview-button" data-chapter-overview-button>
        <span class="activity-icon" aria-hidden="true">▤</span>
        <span class="activity-copy"><small></small><strong></strong><span></span></span>
        <b aria-hidden="true">↗</b>
      </button>
    </footer>`;
  root.append(panel);
  const cards = panel.querySelector("[data-menu-cards]");
  const notice = panel.querySelector(".content-menu-notice");
  const overviewFooter = panel.querySelector("[data-chapter-overview-footer]");
  const overviewButton = panel.querySelector("[data-chapter-overview-button]");
  const base = new URL("../content/", location.href);
  const idPattern = /^[a-z0-9][a-z0-9-]{0,127}$/;
  let chapter = null, chapterMenu = null, topicMenu = null, mode = "topics";
  let loadVersion = 0, controller = null, pending = null, lastLaunch = null;

  function localized(node, th, en) {
    node.dataset.th = th || ""; node.dataset.en = en || th || "";
    if (document.documentElement.hasAttribute("data-bilingual")) window.LearningHubTools.renderBilingualLabel(node);
    else node.textContent = document.documentElement.lang === "en" ? node.dataset.en : node.dataset.th;
  }
  function message(th, en, error = false) {
    notice.hidden = false;
    notice.classList.toggle("is-error", error);
    localized(notice, th, en);
  }
  function urlFor(source, parentUrl) {
    const url = new URL(source, parentUrl);
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname) ||
        !url.pathname.endsWith(".html") || url.search || url.hash || url.username || url.password ||
        /%(?:2e|2f|5c|25)/i.test(url.pathname)) throw new Error("Invalid content path");
    return url.href;
  }
  async function readMenu(source, parentUrl, kind, topicId) {
    const version = ++loadVersion;
    controller?.abort(); controller = new AbortController();
    message("กำลังโหลดรายการ…", "Loading activities…");
    const url = urlFor(source, parentUrl);
    const requestController = controller;
    const timeout = setTimeout(() => requestController.abort(), 12000);
    let parsed;
    try {
      const response = await fetch(url, { signal: requestController.signal, cache: "no-cache" });
      if ([404, 410].includes(response.status) && !response.redirected) return version === loadVersion
        ? { url, entries: [], kind, topicId, th: chapter.th, en: chapter.en } : null;
      if (!response.ok || response.redirected) throw new Error("Menu unavailable");
      parsed = new DOMParser().parseFromString(await response.text(), "text/html");
    } finally { clearTimeout(timeout); }
    if (version !== loadVersion) return null;
    const menus = parsed.querySelectorAll("[data-learning-menu]");
    const menu = menus[0];
    if (menus.length !== 1 || menu.dataset.menuKind !== kind ||
        menu.dataset.subjectId !== subject.id || menu.dataset.chapterId !== chapter.id ||
        (kind === "tools" && menu.dataset.topicId !== topicId)) throw new Error("Menu context mismatch");
    const seen = new Set();
    const entries = [...menu.querySelectorAll("a")].map(link => {
      const d = link.dataset;
      const isHtml = ["html", "pdf", "video"].includes(d.toolKind);
      const key = kind === "topics" && !isHtml ? d.topicId : d.contentId;
      const href = (link.getAttribute("href") || "").trim();
      if (!idPattern.test(key || "") || seen.has(key) || !d.th || !d.en ||
          ((kind === "tools" || isHtml) && !["quiz", "simulation", "html", "pdf", "video"].includes(d.toolKind)) ||
          (d.status && !['draft', 'ready'].includes(d.status)) ||
          (isHtml && !/^[a-z]/.test(key))) {
        throw new Error("Invalid menu entry");
      }
      seen.add(key);
      const pdfSources = d.toolKind === 'pdf' ? inlinePdfSources(Object.fromEntries([...link.attributes].map(a => [a.name, a.value])))
        ?? (!href ? {} : undefined) : undefined;
      const video = d.toolKind === 'video' ? createVideoManifest(link.getAttribute('data-video-src') ?? href, key) : null;
      const pdfManifest = pdfSources !== undefined ? createInlinePdfManifest(pdfSources, key, url, new URL('../', location.href).href) : null;
      return { id: key, th: d.th, en: d.en, descriptionTh: d.descriptionTh || "",
        descriptionEn: d.descriptionEn || "", toolKind: d.toolKind,
        status: d.status, topicId: isHtml ? (topicId || "chapter-reference") : undefined,
        source: video ? (video.ready ? url : null) : pdfManifest ? (pdfManifest.ready ? url : null) : href ? urlFor(href, url) : null,
        ...(video ? { videoSource: video.source?.url || "" } : {}),
        ...(pdfManifest ? { pdfSources: { ...pdfManifest.options, ...Object.fromEntries(Object.entries(pdfManifest.sources).map(([key, item]) => [key, item.originalUrl])) } } : {}) };
    });
    let overview = null;
    if (kind === "topics" && menu.hasAttribute("data-chapter-overview-src")) {
      const source = menu.dataset.chapterOverviewSrc.trim();
      const id = `${subject.id}-chapter-${chapter.id}-overview`;
      if (!idPattern.test(id)) throw new Error("Invalid chapter overview ID");
      overview = { id, toolKind: "html", topicId: "chapter-overview",
        source: source ? urlFor(source, url) : null,
        th: `ผลการเรียนรู้และสรุป · ${menu.dataset.titleTh || chapter.th}`,
        en: `Learning outcomes and summary · ${menu.dataset.titleEn || chapter.en}` };
    }
    const availabilityTimeout = setTimeout(() => requestController.abort(), 12000);
    try {
      const catalog = await readMenuCatalog(new URL('../route-catalog.v1.json', location.href), { signal: requestController.signal });
      await Promise.all([...entries, ...(overview ? [overview] : [])].map(async entry => {
        const isTopic = kind === 'topics' && !['html', 'pdf', 'video'].includes(entry.toolKind);
        entry.source = await availableMenuSource({ ...entry, kind: isTopic ? 'topic' : 'content', subjectId: subject.id, chapterId: chapter.id,
          topicId: isTopic ? entry.id : entry.topicId || topicId, contentId: entry.id }, { catalog, signal: requestController.signal });
      }));
    } finally { clearTimeout(availabilityTimeout); }
    if (version !== loadVersion) return null;
    return { url, entries, kind, topicId, overview, th: menu.dataset.titleTh || chapter.th,
      en: menu.dataset.titleEn || chapter.en, descriptionTh: menu.dataset.descriptionTh || "",
      descriptionEn: menu.dataset.descriptionEn || "" };
  }
  function cancelPending() {
    if (pending) { clearTimeout(pending.timer); pending.button.disabled = false; pending = null; }
  }
  function hide() {
    ++loadVersion; controller?.abort(); cancelPending(); panel.hidden = true;
  }
  function breadcrumbs() {
    const host = panel.querySelector(".content-breadcrumb");
    host.replaceChildren();
    const add = (th, en, callback) => {
      const button = document.createElement("button"); button.type = "button";
      localized(button, th, en); button.addEventListener("click", callback); host.append(button);
    };
    add(subject.titleTh, subject.titleEn, backToChapters);
    add(chapter.th, chapter.en, () => showTopics());
    if (mode === "tools" && topicMenu) {
      const current = document.createElement("span");
      localized(current, topicMenu.th, topicMenu.en); current.setAttribute("aria-current", "page"); host.append(current);
    }
  }
  function render(menu) {
    mode = menu.kind; notice.hidden = true; cards.replaceChildren(); cancelPending();
    overviewFooter.hidden = mode !== "topics" || !menu.overview;
    overviewButton.onclick = null;
    if (!overviewFooter.hidden) {
      overviewButton.disabled = !menu.overview.source;
      localized(overviewButton.querySelector("small"), menu.overview.source ? "ภาพรวมบทเรียน" : "กำลังเตรียมเนื้อหา", menu.overview.source ? "Chapter overview" : "Content in preparation");
      localized(overviewButton.querySelector("strong"), "ผลการเรียนรู้ที่คาดหวังและสรุปทั้งบท", "Learning outcomes and chapter summary");
      localized(overviewButton.querySelector(".activity-copy > span"), "เปิดอ่านผลการเรียนรู้และสาระสำคัญในหน้าต่างกลาง", "Read the learning outcomes and key concepts in the workspace");
      overviewButton.querySelector("b").textContent = menu.overview.source ? "↗" : "…";
      if (menu.overview.source) overviewButton.onclick = () => openTool(menu.overview, overviewButton);
    }
    setStage(mode === "topics" ? 2 : 3);
    localized(panel.querySelector("[data-menu-layer]"), mode === "topics" ? "ชั้นที่ 2 · เรื่องย่อย" : "ชั้นที่ 3 · เลือกงาน", mode === "topics" ? "Layer 2 · Topics" : "Layer 3 · Activities");
    localized(panel.querySelector("[data-menu-title]"), menu.th, menu.en);
    localized(panel.querySelector("[data-menu-description]"), menu.descriptionTh, menu.descriptionEn);
    localized(panel.querySelector("[data-menu-back]"), mode === "topics" ? "← กลับไปเลือกบท" : "← กลับไปเลือกเรื่องย่อย", mode === "topics" ? "← Back to chapters" : "← Back to topics");
    breadcrumbs();
    if (!menu.entries.length) message("กำลังเตรียมเนื้อหา", "Content in preparation");
    menu.entries.forEach(entry => {
      const button = document.createElement("button"); button.type = "button"; button.className = "activity-card";
      button.dataset.menuEntry = entry.id;
      button.innerHTML = `<span class="activity-icon" aria-hidden="true"></span><span class="activity-copy"><small></small><strong></strong><span></span></span><b aria-hidden="true">↗</b>`;
      button.querySelector(".activity-icon").textContent = entry.toolKind === "video" ? "▶" : mode === "topics" || ["html", "pdf"].includes(entry.toolKind) ? "▤" : entry.toolKind === "quiz" ? "✓" : "◉";
      localized(button.querySelector("small"), entry.toolKind === "video" ? "วิดีโอ · YouTube" : entry.toolKind === "pdf" ? "สไลด์ · PDF" : entry.toolKind === "html" ? "เนื้อหา · HTML" : mode === "topics" ? "เรื่องย่อย" : entry.toolKind === "quiz" ? "แบบฝึกหัด · Quiz" : "Simulation", entry.toolKind === "video" ? "Video · YouTube" : entry.toolKind === "pdf" ? "Slides · PDF" : entry.toolKind === "html" ? "Reading · HTML" : mode === "topics" ? "Topic" : entry.toolKind === "quiz" ? "Quiz" : "Simulation");
      localized(button.querySelector("strong"), entry.th, entry.en);
      localized(button.querySelector(".activity-copy > span"), entry.descriptionTh, entry.descriptionEn);
      if (!entry.source) {
        button.disabled = true;
        button.dataset.contentStatus = "preparing";
        localized(button.querySelector("small"), "กำลังเตรียมเนื้อหา", "Content in preparation");
        button.querySelector("b").textContent = "…";
      } else button.addEventListener("click", () => menu.kind === "topics" && !["html", "pdf", "video"].includes(entry.toolKind) ? showTools(entry) : openTool(entry, button));
      cards.append(button);
    });
    panel.querySelector("[data-menu-title]").focus({ preventScroll: true });
  }
  function failure(error) {
    if (error.name === "AbortError") return;
    message("เปิดรายการไม่ได้ กรุณาตรวจชื่อไฟล์และลิงก์ใน HTML แล้วลองเข้าบทอีกครั้ง", "Cannot load this menu. Check the HTML file path, then reopen the chapter.", true);
  }
  function showTopics() {
    if (requestNavigation({ chapterId: chapter.id })) return;
    ++loadVersion; controller?.abort();
    topicMenu = null;
    if (chapterMenu) render(chapterMenu); else backToChapters();
  }
  async function showTools(entry, fromRoute = false) {
    if (!fromRoute && requestNavigation({ chapterId: chapter.id, topicId: entry.id })) return true;
    if (!entry.source) {
      topicMenu = { kind: 'tools', topicId: entry.id, th: entry.th, en: entry.en,
        descriptionTh: entry.descriptionTh, descriptionEn: entry.descriptionEn, entries: [] };
      render(topicMenu);
      return true;
    }
    try {
      const menu = await readMenu(entry.source, chapterMenu.url, "tools", entry.id);
      if (menu) { topicMenu = menu; render(menu); return true; }
    } catch (error) { failure(error); }
    return false;
  }
  function openTool(entry, button) {
    if (parent === window) {
      message("กรุณาเปิดบทนี้จากหน้า Learning Hub เพื่อเชื่อมหน้าต่างงานและบัญชี", "Open this chapter from Learning Hub to connect the workspace and account.", true); return;
    }
    cancelPending(); button.disabled = true;
    const requestId = crypto.randomUUID();
    pending = { requestId, button, timer: setTimeout(() => {
      cancelPending(); message("ยังเปิดงานไม่ได้ กรุณาลองอีกครั้ง", "The workspace did not respond. Please try again.", true);
    }, 8000) };
    lastLaunch = { toolId: `content-${entry.toolKind}-${entry.id}`, chapterUrl: chapterMenu.url,
      topicId: topicMenu?.topicId, mode, button };
    parent.postMessage({ type: "learning-hub-open-content", requestId, content: {
      subjectId: subject.id, chapterId: chapter.id, topicId: entry.topicId || topicMenu?.topicId,
      contentId: entry.id, toolKind: entry.toolKind, source: entry.source,
      ...(entry.pdfSources ? { pdfSources: entry.pdfSources } : {}),
      ...(entry.toolKind === "video" ? { videoSource: entry.videoSource } : {}),
      titleTh: entry.th, titleEn: entry.en,
    } }, location.origin);
  }
  window.addEventListener("message", event => {
    if (event.source !== parent || event.origin !== location.origin) return;
    if (event.data?.type === "learning-hub-tool-closed" && event.data.toolId === lastLaunch?.toolId &&
        !panel.hidden && chapterMenu?.url === lastLaunch.chapterUrl && mode === lastLaunch.mode &&
        (mode === "topics" || topicMenu?.topicId === lastLaunch.topicId)) {
      setStage(mode === "topics" ? 2 : 3); notice.hidden = true;
      lastLaunch.button.focus({ preventScroll: true });
    }
    if (event.data?.type !== "learning-hub-content-opened" || !pending || event.data.requestId !== pending.requestId) return;
    cancelPending();
    if (event.data.ok) { setStage(4); message("เปิดงานในหน้าต่างกลางแล้ว · ปิดหน้าต่างเพื่อกลับมาเลือกรายการนี้", "Opened in the workspace. Close the window to return to this list."); }
    else message("เปิดงานไม่ได้ ตรวจประเภทเครื่องมือ รหัสชุด และไฟล์ปลายทาง", "Cannot open the activity. Check its type, content ID and target file.", true);
  });
  panel.querySelector("[data-menu-back]").addEventListener("click", () => mode === "topics" ? backToChapters() : showTopics());
  return {
    hide,
    async open(definition, topicId = null, preparing = false) {
      hide(); panel.hidden = false; cards.replaceChildren(); mode = "topics"; chapterMenu = null; topicMenu = null; lastLaunch = null;
      const title = definition.querySelector("[data-chapter-title]");
      chapter = { id: definition.dataset.chapter, th: title.dataset.th, en: title.dataset.en };
      render({ kind: "topics", th: chapter.th, en: chapter.en, entries: [] });
      if (preparing || definition.dataset.status === 'draft' || !definition.dataset.chapterSrc) return true;
      try {
        const menu = await readMenu(definition.dataset.chapterSrc, location.href, "topics");
        if (menu) {
          chapterMenu = menu; render(menu);
          if (!topicId) return true;
          const entry = menu.entries.find(item => item.id === topicId && !['html', 'pdf'].includes(item.toolKind));
          if (!entry) throw Error('Topic unavailable');
          return await showTools(entry, true);
        }
      } catch (error) { failure(error); }
      return false;
    },
  };
}
