import { bankClient } from '../../shared/question-bank-client.js';
import { bankSubjects } from '../../shared/question-bank-model.js';
import { questionBankTools } from '../../shared/question-bank-config.js';
import { authoredBankTools } from '../../shared/question-bank-authored.js?v=bank-chapter-tools-20261215';
import { readMenuCatalog } from './menu-availability.js';
import { BANK_ALL_CHAPTERS, BANK_OTHER_CHAPTER, bankChapterKey, bankChapterLinks, filterBankSets, bankTitlePair } from '../../shared/question-bank-menu.js?v=math-bank-20261222';

// Authored exams use chapter tool routes. Never send these to the Sheet snapshot API.
const teacherPapers = {
  key: 'chapter:kru-nix-past-papers', routeId: 'c-7cc99a9155286b0ac57649f4',
  title: 'ข้อสอบเก่าครูนิก (Kru Nix’s Past Papers)', count: 1, localPapers: true,
};

const paperSections = [
  { id: 'parallel', labels: ['ข้อสอบคู่ขนาน', 'Parallel Papers'] },
  { id: 'actual', labels: ['ข้อสอบจริง', 'Past Exam Papers'] },
  { id: 'assessment', labels: ['แบบทดสอบในชั้นเรียน', 'Classroom Assessments'] },
];

// New paper keys can include -parallel-, -actual- or -assessment-.
// Keep existing Paper B keys and their saved attempts unchanged.
function paperSection(tool) {
  const key = tool.key.match(/(?:^|-)(parallel|actual|assessment|quiz)(?:-|$)/i)?.[1]?.toLowerCase();
  if (key) return key === 'quiz' ? 'assessment' : key;
  const title = [tool.titleTh, tool.titleEn].join(' ');
  if (/คู่ขนาน|parallel|\bpaper B\b/i.test(title)) return 'parallel';
  if (/แบบทดสอบ|ควิซ|\b(?:quiz|assessment)\b/i.test(title)) return 'assessment';
  return 'actual';
}

export function createSubjectBankNavigation({ root, subject, setStage, requestNavigation, backToChapters }) {
  if (!Object.hasOwn(bankSubjects, subject.id)) return null;
  const hasTeacherPapers = ['physics', 'chemistry'].includes(subject.id);
  const bankHome = root.dataset.subjectHome === 'bank';
  const libraryTitle = bankHome
    ? [`คลังบทเรียน${subject.titleTh}`, `${subject.titleEn} learning library`]
    : [`คลังข้อสอบ${subject.titleTh}`, `${subject.titleEn} question bank`];
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('subject-bank.css?v=paper-sections-20270101', import.meta.url); document.head.append(css);
  const launch = document.createElement('button'); launch.type = 'button'; launch.className = 'bank-entry surface';
  launch.innerHTML = '<span class="bank-entry-icon" aria-hidden="true">▤</span><span><strong></strong><small></small></span><b aria-hidden="true">→</b>';
  const localize = (node, th, en) => { node.dataset.th = th; node.dataset.en = en || th;
    if (document.documentElement.hasAttribute('data-bilingual')) window.LearningHubTools.renderBilingualLabel(node);
    else node.textContent = document.documentElement.lang === 'en' ? node.dataset.en : th;
  };
  localize(launch.querySelector('strong'), `คลังข้อสอบ${subject.titleTh}`, `${subject.titleEn} question bank`);
  localize(launch.querySelector('small'), 'เลือกบท ค้นหาหัวข้อ และเปิดเครื่องมือ', 'Choose a chapter, find a topic and open tools');
  if (!bankHome) root.querySelector('#chapter-view .section-intro').after(launch);
  launch.onclick = () => requestNavigation({ bank: true });
  const panel = document.createElement('section'); panel.className = 'bank-view activity-view'; panel.hidden = true;
  panel.innerHTML = `<nav class="content-breadcrumb" aria-label="เส้นทางคลังข้อสอบ / Bank path"></nav>
    <header class="activity-heading surface"><button type="button" class="back-button" data-bank-back></button>
    <div><small class="eyebrow" data-bank-layer></small><h2 tabindex="-1" data-bank-title></h2><p data-bank-description></p></div></header>
    <div class="bank-controls"><label class="bank-chapter-control"><span data-bank-chapter-label></span><select data-bank-chapter></select></label>
    <label><span data-bank-search-label></span><input type="search" data-bank-search maxlength="200" autocomplete="off"></label>
    <button type="button" class="back-button" data-bank-refresh></button></div>
    <p class="content-menu-notice" data-bank-notice role="status" aria-live="polite"></p>
    <div class="activity-grid" data-bank-cards></div><details data-bank-id hidden><summary></summary><p data-allow-selection></p></details>`;
  root.append(panel);
  const cards = panel.querySelector('[data-bank-cards]'), notice = panel.querySelector('[data-bank-notice]');
  const back = panel.querySelector('[data-bank-back]');
  const crumbs = panel.querySelector('.content-breadcrumb');
  function updateHeading(set = null) {
    const hasTopic = Boolean(currentKey);
    back.hidden = bankHome && !hasTopic;
    crumbs.hidden = bankHome && !hasTopic;
    localize(back, hasTopic ? (bankHome ? '← กลับคลังบทเรียน' : '← กลับคลังข้อสอบ') : '← กลับหน้าวิชา', hasTopic ? '← Back to library' : '← Back to subject');
    localize(panel.querySelector('[data-bank-title]'), ...(set ? bankTitlePair(set.title) : libraryTitle));
    localize(panel.querySelector('[data-bank-layer]'), bankHome
      ? (hasTopic ? 'ขั้นที่ 2 · เลือกเครื่องมือ' : 'ขั้นที่ 1 · เลือกบทและหัวข้อ')
      : (hasTopic ? 'ชั้นที่ 3 · เครื่องมือ' : 'ชั้นที่ 2 · เลือกชุดข้อสอบ'), bankHome
      ? (hasTopic ? 'Step 2 · Choose a tool' : 'Step 1 · Choose chapter and topic')
      : (hasTopic ? 'Layer 3 · Tools' : 'Layer 2 · Question sets'));
    setStage(bankHome ? (hasTopic ? 2 : 1) : (hasTopic ? 3 : 2));
  }
  const search = panel.querySelector('[data-bank-search]'), refresh = panel.querySelector('[data-bank-refresh]');
  const review = document.createElement('a'); review.className = 'back-button bank-review-entry';
  panel.querySelector('.activity-heading').append(review);
  function updateReviewLink() {
    const url = new URL('../../index.html', import.meta.url);
    url.hash = `${subject.id}/review${currentKey ? '/' + currentKey : ''}`;
    review.href = url.href;
    localize(review, '📖 คลังเนื้อหาทบทวน', '📖 Topic review library');
  }
  review.addEventListener('click', event => {
    if (event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (requestNavigation({ review: true, bankKey: currentKey })) event.preventDefault();
  });
  const chapter = panel.querySelector('[data-bank-chapter]');
  const storageKey = `learning-hub:bank-menu:${subject.id}`;
  let selectedChapter = '';
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (typeof saved?.chapter === 'string' && saved.chapter.length <= 2100) selectedChapter = saved.chapter;
    if (typeof saved?.query === 'string') search.value = saved.query.slice(0, 200);
  } catch { /* Filters still work when session storage is unavailable. */ }
  function rememberFilters() {
    try { sessionStorage.setItem(storageKey, JSON.stringify({ chapter: selectedChapter, query: search.value })); } catch { /* Optional session preference. */ }
  }
  let catalog = null, chapters = [], toolsCatalog = null, toolsState = 'idle', currentKey = null, request = 0;
  let currentChapterId = null, missingChapter = false;
  // Keep the picker local to the chapter so existing quiz links stay canonical.
  let paperPeriod = null;
  const chapterSelection = () => ({ bank: true, ...(selectedChapter === BANK_ALL_CHAPTERS
    ? { bankChapterId: BANK_ALL_CHAPTERS }
    : chapters.some(entry => entry.key === selectedChapter)
      ? { bankChapterId: chapters.find(entry => entry.key === selectedChapter).routeId } : {}) });
  updateHeading();
  updateReviewLink();
  localize(panel.querySelector('[data-bank-chapter-label]'), 'เลือกบท', 'Choose chapter');
  localize(refresh, 'รีเฟรชคลัง', 'Refresh bank');
  panel.querySelector('[data-bank-id] summary').textContent = 'ID';
  // Use the subject syllabus only to label navigation. Always keep the exact
  // Sheet keys for links, search, saved work and tools, even if rows move.
  const gradeEnds = bankHome && ({ physics: [7, 14], chemistry: [6, 11] })[subject.id];
  const levelNumbers = new Map();
  const normalizeTitle = title => title.replaceAll('เเ', 'แ').replace(/[–—‑]/g, '-').replace(/\s+/g, '');
  if (gradeEnds) {
    const template = document.getElementById('subject-chapters');
    for (const row of template?.content.querySelectorAll('[data-chapter]') || []) {
      const title = row.querySelector('[data-chapter-title]')?.dataset.th;
      if (title) levelNumbers.set(normalizeTitle(title.replace(/^บทที่\s*\d+\s*/, '')), Number(row.dataset.chapter));
    }
  }
  const curriculum = bankHome && bankSubjects[subject.id].curriculum;
  const science = subject.id === 'lower-science';
  if (science) localize(panel.querySelector('[data-bank-chapter-label]'), 'เลือกหน่วยและบท', 'Choose a unit and chapter');
  const mathEP = subject.id === 'math-ep';
  const competition = subject.id === 'lower-math-competition';
  const levelNav = (gradeEnds || curriculum) && document.createElement('nav');
  let levelSummary = null;
  if (levelNav) {
    levelNav.className = 'bank-levels';
    levelNav.setAttribute('aria-label', competition ? 'หมวดคณิตแข่งขัน / Competition categories' : `ระดับชั้น${subject.titleTh} / ${subject.titleEn} year groups`);
    panel.querySelector('.bank-controls').before(levelNav);
  }
  function levelGroups() {
    const groups = new Map();
    for (const entry of chapters) {
      if (entry.level) {
        const group = entry.level.id;
        if (!groups.has(group)) groups.set(group, []);
        groups.get(group).push({ entry, number: entry.number });
        continue;
      }
      const title = bankTitlePair(entry.title)[0];
      const number = levelNumbers.get(normalizeTitle(title));
      const paper = entry.localPapers || /^(a-level|คัดเลือกสอวน ค่าย 1)$/i.test(title);
      const group = science ? 'legacy' : number ? (number <= gradeEnds[0] ? 4 : number <= gradeEnds[1] ? 5 : 6) : paper ? 'papers' : 'other';
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push({ entry, number });
    }
    return groups;
  }
  function scienceCounts(items) {
    const units = new Set(items.map(item => item.entry.unit)).size;
    const parts = items.filter(item => item.number);
    // Every numbered chapter ends with one activity. Introductory units have no numbered topics.
    const topics = parts.reduce((sum, item) => sum + item.entry.count - 1, 0);
    return [`${units} หน่วย · ${parts.length} บท · ${topics} เรื่อง`,
      `${units} units · ${parts.length} chapters · ${topics} topics`];
  }
  function levelOptions(option) {
    levelNav.replaceChildren();
    const groups = levelGroups();
    const totals = { chapters: 0, topics: 0, papers: 0 };
    // Keep first appearance in the Sheet, including older nonstandard chapters.
    for (const [id, items] of groups) {
      const count = items.reduce((sum, item) => sum + item.entry.count, 0);
      const local = items[0].entry.level;
      const papers = id === 'papers', year = Boolean(local) || typeof id === 'number';
      if (year) { totals.chapters += items.length; totals.topics += count; }
      if (papers) totals.papers = count;
      const names = local ? [local.th, local.en] : id === 'legacy' ? ['คลังเดิม', 'Original bank'] : year ? [`ม.${id}`, `Year ${id + 7}`] : papers ? ['ข้อสอบเก่า', 'Past papers'] : ['อื่น ๆ', 'Other'];
      let group = document.createElement('optgroup');
      group.label = document.documentElement.hasAttribute('data-bilingual')
        ? [...new Set(names)].join(' / ') : names[document.documentElement.lang === 'en' ? 1 : 0];
      if (!(science && local)) chapter.append(group);
      let lastUnit;
      for (const { entry, number } of items) {
        const [th, en] = entry.key === BANK_OTHER_CHAPTER ? ['หัวข้ออื่น ๆ', 'Other topics'] : bankTitlePair(entry.title);
        if (entry.unit) {
          const unit = entry.unit;
          if (lastUnit !== unit) {
            group = document.createElement('optgroup');
            const labels = [`${local.th} เล่ม ${unit.book} · หน่วย ${unit.number} ${unit.th}`,
              `${local.en} Book ${unit.book} · Unit ${unit.number} ${unit.en}`];
            group.label = document.documentElement.hasAttribute('data-bilingual')
              ? labels.join(' / ') : labels[document.documentElement.lang === 'en' ? 1 : 0];
            chapter.append(group);
            lastUnit = unit;
          }
          option(entry.key, th.split(' › ').at(-1), en.split(' › ').at(-1), group);
          continue;
        }
        const prefix = mathEP ? local.th + ' · ' + number + '. ' : number ? number + '. ' : '';
        const [book, part] = subject.id === 'lower-math' ? number.split('.') : [];
        const thPrefix = book ? `เล่ม ${book} บท ${part} · ` : prefix;
        const enPrefix = book ? `Book ${book} Ch. ${part} · ` : prefix;
        const exam = papers && /^a-level$/i.test(th);
        option(entry.key, `${thPrefix}${exam ? 'A-Level และวิชาสามัญ' : th} · ${entry.count} ${papers ? 'ชุด' : 'หัวข้อ'}`,
          `${enPrefix}${exam ? 'A-Level & Common Exams' : papers && !entry.localPapers ? 'POSN Camp 1' : en} · ${entry.count} ${papers ? (entry.count === 1 ? 'paper' : 'papers') : 'topics'}`, group);
      }
      // Each level is a shortcut into the same chapter picker, not a new tool.
      const active = items.find(({ entry }) => entry.key === selectedChapter);
      const target = (active || items[0]).entry;
      const link = document.createElement('a');
      const url = new URL('../../index.html', import.meta.url);
      url.hash = subject.id + '/bank/chapter/' + target.routeId;
      link.href = url.href; link.target = '_top';
      if (active) link.setAttribute('aria-current', 'page');
      const label = document.createElement('strong'), detail = document.createElement('span');
      localize(label, ...names);
      if (science && local) localize(detail, ...scienceCounts(items));
      else localize(detail, year ? `${items.length} บท · ${count} หัวข้อ` : papers ? `${count} ชุด` : `${count} หัวข้อ`,
        year ? `${items.length} chapters · ${count} topics` : papers ? `${count} papers` : `${count} topics`);
      link.append(label, detail);
      link.onclick = event => {
        if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (!chapter.disabled && !active) {
          chapter.value = target.key;
          chapter.dispatchEvent(new Event('change'));
        }
      };
      levelNav.append(link);
    }
    if (science) {
      const [th, en] = scienceCounts([...groups.values()].flat().filter(item => item.entry.unit));
      levelSummary = ['สสวท. ม.1–3 · 6 เล่ม · ' + th, 'IPST · 6 books · ' + en];
      return;
    }
    if (curriculum) {
      const [summaryTh, summaryEn] = mathEP ? ['FS+ Mathematics · M1–M3', 'FS+ Mathematics · M1–M3']
        : competition ? [`แนวโจทย์แข่งขัน · ${groups.size} หมวด`, `Competition · ${groups.size} categories`]
        : ['สสวท. ม.1–3 · 6 เล่ม', 'IPST · 6 books'];
      levelSummary = [
        `${summaryTh} · ${totals.chapters} บท · ${totals.topics} หัวข้อ`,
        `${summaryEn} · ${totals.chapters} chapters · ${totals.topics} topics`,
      ];
      return;
    }
    levelSummary = totals.chapters ? [
      `หลักสูตรไทย · ${totals.chapters} บท · ${totals.topics} หัวข้อ · ข้อสอบเก่า ${totals.papers} ชุด`,
      `Thai curriculum · ${totals.chapters} chapters · ${totals.topics} topics · ${totals.papers} past papers`,
    ] : null;
  }
  function updatePaperCount() {
    const entry = chapters.find(item => item.localPapers);
    if (!entry || !toolsCatalog) return;
    const count = authoredBankTools(toolsCatalog, subject.id, entry.routeId).length;
    if (entry.count !== count) {
      entry.count = count;
      updateChapters();
    }
  }
  function updateChapters() {
    if (selectedChapter !== BANK_ALL_CHAPTERS && !chapters.some(entry => entry.key === selectedChapter)) selectedChapter = '';
    chapter.replaceChildren();
    const option = (value, th, en, parent = chapter) => {
      const node = document.createElement('option'); node.value = value; localize(node, th, en); parent.append(node);
    };
    if (science) option('', 'เลือกหน่วยและบท', 'Choose a unit and chapter');
    else if (gradeEnds) option('', 'เลือกบทหรือหมวดข้อสอบ', 'Choose a chapter or exam');
    else option('', `เลือกบท (${chapters.length} บท)`, `Choose a chapter (${chapters.length})`);
    option(BANK_ALL_CHAPTERS, 'ทุกบท · ค้นหาทั้งคลัง', 'All chapters · Search the bank');
    if (levelNav) levelOptions(option);
    else chapters.forEach((entry, index) => {
      const [th, en] = entry.key === BANK_OTHER_CHAPTER ? ['หัวข้ออื่น ๆ', 'Other topics'] : bankTitlePair(entry.title);
      option(entry.key, `${index + 1}. ${th} · ${entry.count} หัวข้อ`, `${index + 1}. ${en} · ${entry.count} topics`);
    });
    chapter.value = selectedChapter;
    rememberFilters();
  }
  function status(th, en, error = false) { localize(notice, th, en); notice.classList.toggle('is-error', error); }
  function card({ title, caption, detail, icon = '▤', action, disabled = false }) {
    const node = document.createElement('button'); node.type = 'button'; node.className = 'activity-card bank-card'; node.disabled = disabled;
    node.innerHTML = '<span class="activity-icon" aria-hidden="true"></span><span class="activity-copy"><strong></strong><span></span></span><b aria-hidden="true">→</b>';
    node.querySelector('.activity-icon').textContent = icon;
    localize(node.querySelector('strong'), ...title); localize(node.querySelector('.activity-copy > span'), ...detail);
    if (caption) {
      const label = document.createElement('span');
      localize(label, ...caption);
      node.querySelector('.activity-copy').prepend(label);
    }
    node.onclick = action; cards.append(node); return node;
  }
  function choosePeriod(key) {
    paperPeriod = key;
    if (!key) search.value = '';
    rememberFilters();
    render();
    (cards.querySelector('button:not(:disabled)') || search).focus();
  }

  function renderPeriods(tools, query, open) {
    const groups = new Map();
    for (const tool of tools) {
      // Authored keys follow y11-physics-ay26-t2-01. Keep legacy keys accessible.
      const match = tool.key.match(/-ay(\d{2}|\d{4})-t(\d+)(?:-|$)/i);
      const year = match && Number(match[1].length === 2 ? '20' + match[1] : match[1]);
      const term = match && Number(match[2]);
      const key = match ? year + '-' + term : 'other';
      if (!groups.has(key)) groups.set(key, {
        key, year, term, papers: [],
        labels: match ? [`ปีการศึกษา ${year}–${year + 1} · ภาคเรียนที่ ${term}`,
          `AY ${year}–${year + 1} · Term ${term}`] : ['ไม่ระบุปีหรือภาคเรียน', 'Unclassified papers'],
      });
      groups.get(key).papers.push(tool);
    }
    const current = groups.get(paperPeriod);
    const label = (selector, th, en) => localize(panel.querySelector(selector), th, en);
    label('[data-bank-title]', 'ข้อสอบเก่าครูนิก', 'Kru Nix’s Past Papers');
    label('[data-bank-search-label]', 'ค้นหาข้อสอบ', 'Search papers');
    search.placeholder = 'AY26, 2026, Y12';
    if (current) {
      back.hidden = false;
      localize(back, '← เลือกปีและภาคเรียน', '← Choose year and term');
      label('[data-bank-layer]', 'เลือกชุดข้อสอบ', 'Choose a paper');
      label('[data-bank-description]', ...current.labels);
      const papers = current.papers.filter(tool => matchesTool(tool, query, current.labels));
      for (const { id, labels } of paperSections) {
        const items = papers.filter(tool => paperSection(tool) === id);
        const heading = document.createElement('h3');
        heading.dataset.paperSection = id;
        const name = document.createElement('span');
        const count = document.createElement('small');
        localize(name, ...labels);
        if (items.length) {
          localize(count, `${items.length} ชุด`, `${items.length} ${items.length === 1 ? 'paper' : 'papers'}`);
        } else if (current.papers.some(tool => paperSection(tool) === id)) {
          localize(count, 'ไม่พบผลการค้นหา', 'No matches');
        } else {
          localize(count, 'ยังไม่มีชุดข้อสอบ', 'No papers yet');
        }
        heading.append(name, count);
        cards.append(heading);
        showTools(items, open);
      }
      notice.hidden = true;
      return status(papers.length ? `พบ ${papers.length} ชุด` : 'ไม่พบข้อสอบที่ค้นหา',
        papers.length ? `${papers.length} ${papers.length === 1 ? 'paper' : 'papers'}` : 'No matching papers.');
    }
    paperPeriod = null;
    label('[data-bank-layer]', 'เลือกปีและภาคเรียน', 'Choose year and term');
    label('[data-bank-description]', 'เลือกปีการศึกษาและภาคเรียนเพื่อดูชุดข้อสอบ', 'Select an academic year and term to see the papers.');
    const periods = [...groups.values()].sort((a, b) => b.year - a.year || b.term - a.term);
    for (const group of periods) {
      const n = group.papers.filter(tool => matchesTool(tool, query, group.labels)).length;
      if (!n) continue;
      const button = card({ title: group.labels, icon: '▤',
        detail: [`ดูข้อสอบ ${n} ชุด`, `View ${n} ${n === 1 ? 'paper' : 'papers'}`],
        action: () => choosePeriod(group.key) });
      button.dataset.paperPeriod = group.key;
    }
    const count = cards.childElementCount;
    status(count ? `พบ ${count} ภาคเรียน` : 'ไม่พบข้อสอบที่ค้นหา',
      count ? `${count} ${count === 1 ? 'term' : 'terms'}` : 'No matching papers.');
  }

  function matchesTool(tool, query, extra = []) {
    return !query || [tool.titleTh, tool.titleEn, tool.descriptionTh, tool.descriptionEn, tool.key, tool.contentId, ...extra]
      .join(' ').replaceAll('\n', ' ').toLocaleLowerCase().includes(query);
  }
  function renderAuthoredTools(scopeId, open, query = '') {
    const tools = authoredBankTools(toolsCatalog, subject.id, scopeId).filter(tool => matchesTool(tool, query));
    return showTools(tools, open);
  }
  function showTools(tools, open) {
    for (const tool of tools) {
      const preparing = tool.status !== 'ready';
      const pendingLabel = tool.toolKind === 'pdf'
        ? ['กำลังเตรียมเอกสาร', 'Document in preparation'] : ['กำลังเตรียมเนื้อหา', 'Content in preparation'];
      // A line break in both authored labels puts the exercise number above the topic.
      const labels = [tool.titleTh || tool.key, tool.titleEn || tool.titleTh || tool.key];
      const lines = labels.map(label => label.split('\n'));
      const stacked = lines.every(parts => parts.length === 2 && parts.every(Boolean));
      card({ title: stacked ? lines.map(parts => parts[1]) : labels,
        caption: stacked ? lines.map(parts => parts[0]) : null,
        detail: preparing ? pendingLabel :
          [tool.descriptionTh || 'เปิดเครื่องมือ', tool.descriptionEn || tool.descriptionTh || 'Open tool'],
        icon: tool.toolKind === 'video' ? '▶' : tool.toolKind === 'quiz' ? '✓' : tool.toolKind === 'simulation' ? '◉' : '▤',
        disabled: preparing, action: () => open(tool.key) });
    }
    return tools.length;
  }
  function render() {
    updateReviewLink();
    cards.replaceChildren();
    notice.hidden = false;
    if (!catalog) return;
    const set = currentKey && catalog.sets.find(entry => entry.bankKey === currentKey);
    crumbs.replaceChildren();
    const subjectButton = document.createElement('button'); subjectButton.type = 'button'; localize(subjectButton, subject.titleTh, subject.titleEn);
    subjectButton.onclick = bankHome ? () => requestNavigation({ bank: true }) : backToChapters; crumbs.append(subjectButton);
    const bankButton = document.createElement('button'); bankButton.type = 'button'; localize(bankButton, 'คลังข้อสอบ', 'Question bank');
    bankButton.onclick = () => requestNavigation({ bank: true });
    if (!bankHome) crumbs.append(bankButton);
    updateHeading(set);
    if (levelNav) levelNav.hidden = Boolean(currentKey);
    panel.querySelectorAll('.bank-controls label').forEach(node => { node.hidden = Boolean(currentKey); });
    const allChapters = selectedChapter === BANK_ALL_CHAPTERS;
    localize(panel.querySelector('[data-bank-search-label]'), allChapters ? 'ค้นหาทุกบท' : 'ค้นหาในบทนี้', allChapters ? 'Search all chapters' : 'Search this chapter');
    search.placeholder = document.documentElement.hasAttribute('data-bilingual')
      ? 'ชื่อหัวข้อ / Topic / ID' : document.documentElement.lang === 'en' ? 'Topic name or ID' : 'ชื่อหัวข้อหรือ ID';
    search.disabled = !selectedChapter;
    panel.querySelector('[data-bank-id]').hidden = !set;
    if (set) panel.querySelector('[data-bank-id] p').replaceChildren(
      set.legacyId, document.createElement('br'), `bankKey: ${set.bankKey}`);
    if (currentKey && !set) {
      if (catalog.sheetUnavailable) return status('โหลดคลังเดิมไม่ได้ ลองรีเฟรชคลัง', 'Could not load the original bank. Try refreshing.', true);
      status('ไม่พบชุดนี้ หรือครูยังไม่ได้เปิดให้ใช้งาน', 'This set was not found or has not been published.', true); return;
    }
    if (set) {
      localize(panel.querySelector('[data-bank-description]'), ...[0, 1].map(language => set.path.map(part => bankTitlePair(part)[language]).join(' › ')));
      const open = key => requestNavigation({ bank: true, bankKey: currentKey, toolKey: key });
      card({ title: ['แสดงข้อสอบ', 'Open quiz'], detail: set.questionCount ? [`${set.questionCount} ข้อ · ทำต่อและพิมพ์ได้`, `${set.questionCount} questions · Resume and print`]
        : ['ยังไม่มีข้อสอบที่รองรับ', 'No supported questions yet'], icon: '✓', disabled: !set.questionCount, action: () => open('quiz') });
      card({ title: ['สมุดบันทึก', 'Notebook'], detail: ['จดสรุปและเขียนประกอบชุดนี้', 'Write notes for this set'], icon: '▱', action: () => open('notebook') });
      for (const tool of questionBankTools[`${subject.id}/${set.bankKey}`] || []) {
        if (!/^[a-z][a-z0-9-]{0,63}$/.test(tool.key || '') || ['quiz', 'notebook'].includes(tool.key)) continue;
        card({ title: [tool.titleTh || tool.key, tool.titleEn || tool.titleTh || tool.key], detail: ['เปิดเครื่องมือ', 'Open tool'], action: () => open(tool.key) });
      }
      renderAuthoredTools(set.bankKey, open);
      status(toolsState === 'unavailable'
        ? 'งานที่เซฟไว้จะเปิดพร้อมโจทย์รุ่นเดิม · โหลดรายการสื่อเสริมไม่ได้ ลองรีเฟรชคลัง'
        : toolsState === 'loading' ? 'งานที่เซฟไว้จะเปิดพร้อมโจทย์รุ่นเดิม · กำลังโหลดสื่อเสริม…'
          : 'งานที่เซฟไว้จะเปิดพร้อมโจทย์รุ่นเดิม',
        toolsState === 'unavailable'
          ? 'Saved work resumes with its original question version. Extra tools could not load; refresh the bank.'
          : toolsState === 'loading' ? 'Saved work resumes with its original question version. Loading extra tools…'
            : 'Saved work resumes with its original question version.');
    } else {
      if (missingChapter) {
        if (catalog.sheetUnavailable) return status('โหลดคลังเดิมไม่ได้ ลองรีเฟรชคลัง', 'Could not load the original bank. Try refreshing.', true);
        status('ไม่พบบทในลิงก์นี้ กรุณาเลือกบทจากรายการ', 'The linked chapter was not found. Choose a chapter from the list.', true);
        return;
      }
      const selected = chapters.find(entry => entry.key === selectedChapter);
      const [chapterTh, chapterEn] = selected?.title ? bankTitlePair(selected.title) : ['หัวข้ออื่น ๆ', 'Other topics'];
      localize(panel.querySelector('[data-bank-description]'), selected ? chapterTh : 'เลือกบท แล้วเลือกหัวข้อเพื่อเปิดข้อสอบและเครื่องมือ', selected ? chapterEn : 'Choose a chapter, then a topic to open its quiz and tools');
      if (levelSummary && !selected) localize(panel.querySelector('[data-bank-description]'), ...levelSummary);
      const term = search.value.trim().toLocaleLowerCase();
      if (hasTeacherPapers && selected?.localPapers && toolsState === 'ready') {
        return renderPeriods(authoredBankTools(toolsCatalog, subject.id, teacherPapers.routeId), term,
          toolKey => requestNavigation({ bank: true, bankChapterId: teacherPapers.routeId, toolKey }));
      }
      const matches = filterBankSets(catalog.sets, selectedChapter, term);
      for (const entry of matches) {
        const chapterTitle = entry.path.length >= 4 ? bankTitlePair(entry.path[2]) : ['หัวข้ออื่น ๆ', 'Other topics'];
        const detail = entry.questionCount ? [`${entry.questionCount} ข้อ · เปิดเครื่องมือ`, `${entry.questionCount} questions · Open tools`]
          : ['ยังไม่มีข้อสอบ · เปิดเครื่องมือ', 'No questions yet · Open tools'];
        if (entry.page) {
          detail[0] = 'หนังสือเรียน หน้า ' + entry.page + ' · เปิดเครื่องมือ';
          detail[1] = 'Textbook p. ' + entry.page + ' · Open tools';
        }
        card({ title: bankTitlePair(entry.title), detail: detail.map((text, index) => allChapters ? `${chapterTitle[index]} · ${text}` : text),
          action: () => requestNavigation({ bank: true, bankKey: entry.bankKey }) });
      }
      if (hasTeacherPapers && (selected?.localPapers || (allChapters && term))) {
        const count = renderAuthoredTools(teacherPapers.routeId, toolKey =>
          requestNavigation({ bank: true, bankChapterId: teacherPapers.routeId, toolKey }), term);
        if (toolsState === 'loading') return status('กำลังโหลดข้อสอบ…', 'Loading papers…');
        if (toolsState === 'unavailable') return status('โหลดข้อสอบครูนิกไม่ได้ ลองรีเฟรชคลัง', 'Could not load Kru Nix’s papers. Refresh the bank.', true);
        const total = matches.length + count;
        return status(total ? `พบ ${total} ชุด` : 'ไม่พบข้อสอบที่ค้นหา',
          total ? `${total} ${total === 1 ? 'result' : 'results'}` : 'No matching papers.');
      }
      if (selected) {
        renderAuthoredTools(selected.routeId, toolKey =>
          requestNavigation({ bank: true, bankChapterId: selected.routeId, toolKey }));
      }
      if (!catalog.sets.length) status('ยังไม่มีชุดข้อสอบที่เปิดให้ใช้งาน', 'No published sets yet.');
      else if (science && selected?.unit && !term && selected.number) {
        const topics = selected.count - 1;
        status(`${topics} เรื่อง · 1 กิจกรรมท้ายบท`, `${topics} ${topics === 1 ? 'topic' : 'topics'} · 1 chapter activity`);
      }
      else if (competition && !selectedChapter) status('เลือกหมวดเพื่อเริ่มที่บทแรก หรือเลือกบทจากรายการ', 'Choose a category to start at its first chapter, or choose a chapter from the list.');
      else if (levelSummary && !selectedChapter) status('เลือกชั้นเพื่อเริ่มที่บทแรก หรือเลือกบทจากรายการ', 'Choose a year to start at its first chapter, or choose a chapter from the list.');
      else if (!selectedChapter) status(`เลือกบทเพื่อดูหัวข้อ · ${chapters.length} บท · ${catalog.sets.length} หัวข้อ`, `Choose a chapter · ${chapters.length} chapters · ${catalog.sets.length} topics`);
      else if (allChapters && !term) status('พิมพ์ชื่อหัวข้อหรือ ID เพื่อค้นหาทุกบท', 'Enter a topic name or ID to search all chapters.');
      else status(matches.length ? `พบ ${matches.length} หัวข้อ` : 'ไม่พบหัวข้อที่ค้นหา', matches.length ? `${matches.length} topics` : 'No matching topics.');
    }
  }
  async function open(bankKey = null, force = false, bankChapterId = null, { canonicalizeChapter = true } = {}) {
    const version = ++request; currentKey = bankKey; panel.hidden = false; cards.replaceChildren();
    notice.hidden = false;
    if (levelNav) levelNav.hidden = true;
    if (bankChapterId !== teacherPapers.routeId) paperPeriod = null;
    currentChapterId = bankChapterId; missingChapter = false;
    updateHeading();
    updateReviewLink();
    localize(panel.querySelector('[data-bank-description]'), '', '');
    panel.querySelectorAll('.bank-controls label').forEach(node => { node.hidden = Boolean(currentKey); });
    panel.querySelector('[data-bank-id]').hidden = true;
    refresh.disabled = true; search.disabled = true; chapter.disabled = true;
    status(bankHome ? 'กำลังโหลดคลังบทเรียน…' : 'กำลังโหลดคลังข้อสอบ…', bankHome ? 'Loading learning library…' : 'Loading question bank…');
    try {
      // Failure of the optional media catalog must not disable the Sheet bank.
      // Bound this request independently so extra tools cannot hang Open quiz.
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      let sheetReady = false;
      toolsCatalog = null; toolsState = 'loading';
      void readMenuCatalog(new URL('../../route-catalog.v1.json', import.meta.url),
        { signal: controller.signal }).catch(() => null).finally(() => clearTimeout(timer)).then(authored => {
          if (version !== request) return;
          toolsCatalog = authored; toolsState = authored ? 'ready' : 'unavailable';
          if (sheetReady) {
            updatePaperCount();
            render();
          }
        });
      // Do not await the optional catalog: the original Quiz/Notebook can open
      // as soon as the live Sheet returns, even when media loading is offline.
      let value = science ? await bankClient.outline(subject.id) : await bankClient.catalog(subject.id, { force });
      if (version !== request) return false;
      let chapterLinks = await bankChapterLinks(value.sets);
      if (version !== request) return false;
      if (science) {
        const fullCatalog = bankClient.catalog(subject.id, { force });
        // Only explicit legacy links wait for the Sheet. A remembered legacy filter
        // must not lock the IPST menu while Apps Script starts up.
        const needsSheet = currentKey ? !value.sets.some(set => set.bankKey === currentKey)
          : bankChapterId && bankChapterId !== BANK_ALL_CHAPTERS && !chapterLinks.some(c => c.routeId === bankChapterId);
        if (needsSheet) {
          value = await fullCatalog;
          chapterLinks = await bankChapterLinks(value.sets);
          if (version !== request) return false;
        } else {
          const remembered = !currentKey && !bankChapterId && selectedChapter !== BANK_ALL_CHAPTERS
            && !chapterLinks.some(c => c.key === selectedChapter) ? selectedChapter : '';
          void fullCatalog.then(async merged => {
            if (version !== request || !merged.sets.some(set => !set.chapter)) return;
            const links = await bankChapterLinks(merged.sets);
            if (version !== request) return;
            const restore = remembered && !selectedChapter && links.some(c => c.key === remembered);
            if (restore) selectedChapter = remembered;
            catalog = merged;
            chapters = links;
            updateChapters();
            // Keep focus on local cards and tools when only the legacy list has changed.
            if (restore || selectedChapter === BANK_ALL_CHAPTERS) render();
            if (restore && canonicalizeChapter) requestNavigation(chapterSelection());
          });
        }
      }
      if (hasTeacherPapers) chapterLinks.push({ ...teacherPapers });
      catalog = value; chapters = chapterLinks; sheetReady = true;
      if (currentKey) {
        const set = catalog.sets.find(entry => entry.bankKey === currentKey);
        if (set && selectedChapter !== BANK_ALL_CHAPTERS && selectedChapter !== bankChapterKey(set)) { selectedChapter = bankChapterKey(set); search.value = ''; }
      } else if (bankChapterId) {
        const selected = chapters.find(entry => entry.routeId === bankChapterId);
        const key = bankChapterId === BANK_ALL_CHAPTERS ? BANK_ALL_CHAPTERS : selected?.key || '';
        missingChapter = !key;
        if (selectedChapter !== key || missingChapter) search.value = '';
        selectedChapter = key;
      }
      updatePaperCount(); updateChapters(); render();
      // A restored filter is visible navigation too. Canonicalize it so the
      // existing Hub Share button and the address bar describe the same chapter.
      // The parent also restores this menu behind an open Quiz/review window.
      // Restoring its filter must not send the Hub back out of that activity.
      if (canonicalizeChapter && !currentKey && !bankChapterId && selectedChapter) requestNavigation(chapterSelection());
      panel.querySelector('[data-bank-title]').focus({ preventScroll: true }); return true;
    } catch (error) {
      if (version !== request) return false;
      catalog = null;
      updateHeading();
      status(error.message, error.message, true); return true; // A useful retry page, not an unrelated chapter fallback.
    } finally { if (version === request) { refresh.disabled = false; chapter.disabled = !catalog; search.disabled = !catalog || !selectedChapter; } }
  }
  back.onclick = () => {
    if (currentKey) return requestNavigation(chapterSelection());
    if (paperPeriod) return choosePeriod(null);
    backToChapters();
  };
  chapter.addEventListener('change', () => {
    paperPeriod = null;
    selectedChapter = chapter.value; missingChapter = false; search.value = ''; rememberFilters();
    if (levelNav) updateChapters();
    render();
    requestNavigation(chapterSelection());
  });
  search.addEventListener('input', () => { rememberFilters(); render(); });
  document.addEventListener('hub-page-context', () => {
    if (!catalog || panel.hidden) return;
    if (levelNav) updateChapters();
    render();
  });
  refresh.onclick = () => void open(currentKey, true, currentChapterId);
  return { open, hide() { ++request; panel.hidden = true; }, panel };
}
