import { languageLabel } from './language-mode.js';
import { bankClient } from './question-bank-client.js';
import { bankSubjects } from './question-bank-model.js';
import { reviewTopics, bankChapters, bankTitlePair, preferredReviewTopic, reviewContentUrl, reviewDocument, reviewExamNumber, reviewQuestionKeys } from './topic-review-model.js?v=bilingual-20261230';

const siteUrl = new URL('../', import.meta.url);
let reviewInstance = 0;

export function createTopicReviewBrowser({ root, content, printButton, language = () => document.documentElement.dataset.hubLanguageMode || document.documentElement.lang,
  allowEmptySubject = true,
  client = bankClient, fetcher = (...args) => fetch(...args), Parser = DOMParser, onChange = () => {}, onExamQuestion = null,
  typeset = async node => {
    await window.MathJax?.startup?.promise;
    if (node.isConnected) await window.MathJax?.typesetPromise?.([node]);
  } }) {
  const doc = root.ownerDocument;
  const text = (th, en) => languageLabel(language(), th, en);
  let subjectId = '', catalog = null, authored = null, topics = [], selected = '', chapter = '', version = 0, controller;
  let lastPreferred = [], opened = false, printing = false;
  let answers = [];
  let quizContext = null, pendingExamNumber, examBank = '', examSections = [], examSelection = '';
  const instance = ++reviewInstance;
  root.classList.add('topic-review-browser');
  root.innerHTML = `<p class="review-help" data-review-help></p><div class="review-controls">
    <label><span data-review-subject-label></span><select data-review-subject></select></label>
    <label><span data-review-chapter-label></span><select data-review-chapter></select></label>
    <label class="review-topic-control"><span data-review-topic-label></span><select data-review-topic></select></label>
    </div><p class="review-status" data-review-status role="status" aria-live="polite"></p>
    <button type="button" class="quiz-quiet-button" data-review-retry hidden></button>
    <div class="review-answer-tools" data-review-answer-tools hidden>
      <button type="button" class="review-answer-toggle" data-review-answers-toggle aria-expanded="false"></button>
      <span data-review-print-help></span>
    </div><div class="review-exam-tools" data-review-exam-tools hidden>
      <label><span data-review-exam-label></span><select data-review-exam-select></select></label>
      <p data-review-exam-status role="status"></p>
    </div>`;
  const subject = root.querySelector('[data-review-subject]'), chapters = root.querySelector('[data-review-chapter]');
  const topic = root.querySelector('[data-review-topic]'), status = root.querySelector('[data-review-status]'), retry = root.querySelector('[data-review-retry]');
  const answerTools = root.querySelector('[data-review-answer-tools]'), answerToggle = root.querySelector('[data-review-answers-toggle]');
  const examTools = root.querySelector('[data-review-exam-tools]'), examSelect = root.querySelector('[data-review-exam-select]');

  function preferredTopic() {
    const own = quizContext && topics.find(item => item.bankKey === quizContext.bankKey && item.source);
    return preferredReviewTopic(topics, own ? [own.bankKey, ...lastPreferred] : lastPreferred);
  }
  function selectExam(value) {
    examSelection = value;
    examSections.forEach(section => { section.hidden = Boolean(value) && section.dataset.reviewExamQuestion !== value; });
    examSelect.value = value;
  }
  function setupExam(body) {
    const previousBank = examBank;
    examBank = body.dataset.reviewQuizBank === selected ? selected : '';
    examSections = examBank ? [...content.querySelectorAll('[data-review-exam-question]')] : [];
    examTools.hidden = !examSections.length;
    if (!examSections.length) { examSelection = ''; return; }
    root.querySelector('[data-review-exam-label]').textContent = text('ข้อสอบที่ต้องการทวน', 'Exam question to review');
    const notice = root.querySelector('[data-review-exam-status]'); notice.textContent = '';
    examSelect.replaceChildren(); option(examSelect, '', text('ข้อที่จัดทำแล้วทั้งหมด', 'All available question reviews'));
    for (const section of examSections) {
      const number = reviewExamNumber(section.dataset.reviewExamQuestion);
      option(examSelect, String(number), text(section.querySelector('h2')?.textContent, section.querySelector('.review-translation h2')?.textContent) || text(`ข้อ ${number}`, `Question ${number}`));
      const action = doc.createElement(typeof onExamQuestion === 'function' ? 'button' : 'a');
      action.className = 'review-exam-return'; action.dataset.noPrint = ''; action.dataset.reviewReturnQuestion = String(number);
      if (typeof onExamQuestion === 'function') {
        action.type = 'button'; action.textContent = text(`กลับไปทำข้อ ${number}`, `Return to question ${number}`);
        action.addEventListener('click', () => {
          if (!printing && opened && examBank === selected) onExamQuestion({ subjectId, bankKey: examBank, questionNumber: number });
        });
      } else {
        const url = new URL('../index.html', import.meta.url); url.hash = `${subjectId}/bank/${examBank}/quiz`;
        action.href = url.href; action.target = '_top';
        action.textContent = text(`เปิดชุดข้อสอบ · เลือกข้อ ${number}`, `Open the quiz · Select question ${number}`);
      }
      section.append(action);
    }
    const wanted = pendingExamNumber ?? (previousBank === examBank ? examSelection : '');
    const available = examSections.some(section => section.dataset.reviewExamQuestion === String(wanted));
    if (pendingExamNumber && !available) notice.textContent = text(
      `ส่วนทวนข้อ ${pendingExamNumber} ยังไม่จัดทำ เลือกอ่านข้อที่พร้อมแล้วได้`,
      `The review for question ${pendingExamNumber} is not available yet. Choose an available section.`,
    );
    pendingExamNumber = undefined;
    selectExam(available ? String(wanted) : '');
  }

  function answerControls() {
    answerTools.hidden = !answers.length;
    const allOpen = answers.length > 0 && answers.every(item => !item.answer.hidden);
    answerToggle.textContent = allOpen ? text('ซ่อนเฉลยทั้งหมด', 'Hide all answers') : text('เปิดเฉลยทั้งหมด', 'Show all answers');
    answerToggle.setAttribute('aria-expanded', String(allOpen));
    answerToggle.setAttribute('aria-controls', answers.map(item => item.answer.id).join(' '));
    answerToggle.disabled = printing;
    root.querySelector('[data-review-print-help]').textContent = text('พิมพ์ตามที่เปิดอยู่ · ซ่อนเฉลยเพื่อพิมพ์ฉบับนักเรียน', 'Print what is shown · Hide answers for a student copy');
    for (const { answer, blanks, button } of answers) {
      blanks.forEach(blank => { blank.hidden = !answer.hidden; });
      button.textContent = answer.hidden ? text('เปิดเฉลย', 'Show answer') : text('ซ่อนเฉลย', 'Hide answer');
      button.setAttribute('aria-expanded', String(!answer.hidden));
      button.disabled = printing;
    }
  }
  function setupAnswers(openKeys) {
    answers = [];
    const keys = reviewQuestionKeys(content);
    content.querySelectorAll('[data-review-question]').forEach((question, index) => {
      const answer = question.querySelector('[data-review-answer]');
      if (!answer) return;
      answer.id = `review-answer-${instance}-${index}`;
      const key = keys.get(question);
      answer.hidden = !key || !openKeys.has(key);
      const button = doc.createElement('button');
      button.type = 'button'; button.className = 'review-answer-toggle';
      button.setAttribute('data-review-answer-toggle', '');
      button.setAttribute('aria-controls', answer.id);
      const heading = question.querySelector('h3, h4');
      if (heading) heading.after(button); else question.prepend(button);
      const entry = { key, answer, button, blanks: [...question.querySelectorAll('[data-review-blank]')] };
      answers.push(entry);
      button.addEventListener('click', () => {
        if (printing) return;
        answer.hidden = !answer.hidden; answerControls();
      });
    });
    answerControls();
  }

  function option(select, value, title) { const item = doc.createElement('option'); item.value = value; item.textContent = title; select.append(item); }
  function message(title, detail = '') {
    answers = []; answerControls();
    examTools.hidden = true; examSections = [];
    window.MathJax?.typesetClear?.([content]);
    content.replaceChildren();
    const heading = doc.createElement('h2'); heading.textContent = title; content.append(heading);
    if (detail) { const p = doc.createElement('p'); p.textContent = detail; content.append(p); }
  }
  function selectedTopic() { return topics.find(item => item.bankKey === selected); }
  function localizedTitle(item) { return text(...item.titlePair); }
  function setPrint(enabled) { if (printButton) printButton.disabled = !enabled || printing; }
  function labels() {
    root.querySelector('[data-review-help]').textContent = text('ข้อเดียวอาจใช้หลายเรื่อง เลือกบทและหัวข้ออื่นเพื่อทวนต่อได้', 'A question may use several topics. Choose another chapter or topic to review.');
    for (const [key, th, en] of [['subject', 'วิชา', 'Subject'], ['chapter', 'เลือกบท', 'Chapter'], ['topic', 'หัวข้อที่ต้องการทวน', 'Review topic']])
      root.querySelector(`[data-review-${key}-label]`).textContent = text(th, en);
    retry.textContent = text('ลองโหลดอีกครั้ง', 'Try again');
    subject.replaceChildren();
    if (allowEmptySubject) option(subject, '', text('เลือกวิชา', 'Choose a subject'));
    Object.entries(bankSubjects).forEach(([key, value]) => option(subject, key, text(value.th, value.en)));
    subject.value = subjectId;
  }
  function controls() {
    labels(); chapters.replaceChildren(); topic.replaceChildren();
    option(chapters, '', text('ทุกบท', 'All chapters'));
    bankChapters(catalog?.sets || []).forEach(item => option(chapters, item.key, text(...bankTitlePair(item.title))));
    chapters.value = chapter;
    option(topic, '', text('เลือกหัวข้อเพื่อทวน', 'Choose a review topic'));
    const matches = topics.filter(item => !chapter || item.chapterKey === chapter);
    for (const item of matches) {
      const prefix = !chapter && item.path[2] ? `${text(...bankTitlePair(item.path[2]))} · ` : '';
      option(topic, item.bankKey, `${prefix}${localizedTitle(item)}${item.source ? '' : text(' · กำลังเตรียม', ' · In preparation')}`);
    }
    topic.value = selected;
    chapters.disabled = topic.disabled = !catalog || printing;
    subject.disabled = printing;
  }
  async function read(url, signal, json = false) {
    const response = await fetcher(url.href, { cache: 'no-cache', credentials: 'omit', signal });
    if (!response.ok || response.redirected) throw Error('Review unavailable');
    const body = await response.text();
    if (body.length > 1_000_000) throw Error('Review too large');
    return json ? JSON.parse(body) : body;
  }
  let currentSource;
  async function showTopic(refresh = false) {
    const cached = refresh ? currentSource : null;
    const openKeys = new Set(cached ? answers.filter(entry => !entry.answer.hidden).map(entry => entry.key) : []);
    currentSource = null;
    const token = ++version;
    controller?.abort(); controller = new AbortController();
    const requestController = controller;
    retry.hidden = true;
    const item = selectedTopic(); setPrint(false);
    if (!item) { status.textContent = ''; message(text('เลือกหัวข้อที่ต้องการทวน', 'Choose a topic to review'), text('เลือกได้ทั้งเรื่องในบทนี้และบทอื่น ๆ', 'You can review topics from this chapter or another chapter.')); onChange(null); return; }
    onChange({ subjectId, bankKey: selected, title: localizedTitle(item) });
    status.textContent = item.path.slice(2).map(value => text(...bankTitlePair(value))).join(' › ');
    if (!authored) {
      message(localizedTitle(item), text('ยังตรวจสถานะบททวนไม่ได้ กรุณาลองโหลดอีกครั้ง', 'Review availability could not load. Please retry.'));
      retry.hidden = false; return;
    }
    if (!item.source) {
      message(localizedTitle(item), text('กำลังเตรียมเนื้อหา · เลือกทวนหัวข้ออื่นต่อได้', 'Content is being prepared. You can choose another topic.'));
      setPrint(true); return;
    }
    message(text('กำลังโหลดเนื้อหา…', 'Loading review…'));
    const timer = setTimeout(() => requestController.abort(), 12_000);
    try {
      const url = reviewContentUrl(item.source, siteUrl);
      const html = cached?.url === url.href ? cached.html : await read(url, requestController.signal);
      if (token !== version) return;
      const body = reviewDocument(html, url, { document: doc, Parser, language: language() });
      if (!body.textContent.trim() && !body.querySelector('img')) throw Error('Empty review');
      currentSource = { url: url.href, html };
      message(localizedTitle(item)); content.append(...body.childNodes); setupAnswers(openKeys); setupExam(body);
      await typeset(content);
      if (token === version) setPrint(true);
    } catch (error) {
      if (token !== version) return;
      message(text('ยังโหลดบททวนนี้ไม่ได้', 'This review could not load'), text('ลองโหลดอีกครั้ง หรือเลือกหัวข้ออื่น', 'Retry or choose another topic.'));
      retry.hidden = false;
    } finally { clearTimeout(timer); }
  }
  async function load(force = false) {
    const token = ++version;
    controller?.abort(); controller = new AbortController();
    const requestController = controller, signal = requestController.signal;
    catalog = null; authored = null; topics = []; selected = ''; chapter = '';
    controls(); retry.hidden = true; setPrint(false);
    if (!subjectId) { status.textContent = ''; message(text('เลือกวิชาเพื่อดูหัวข้อทบทวน', 'Choose a subject to browse reviews')); return; }
    status.textContent = text('กำลังโหลดรายชื่อหัวข้อ…', 'Loading topics…');
    message(text('กำลังโหลดคลังเนื้อหาทบทวน…', 'Loading review library…'));
    const timer = setTimeout(() => requestController.abort(), 12_000);
    try {
      const [value, media] = await Promise.all([client.catalog(subjectId, { force }), read(new URL('route-catalog.v1.json', siteUrl), signal, true).catch(() => null)]);
      if (token !== version) return;
      catalog = value;
      authored = media?.schemaVersion === 1 && Array.isArray(media.contents) && Array.isArray(media.routes) ? media : null;
      topics = reviewTopics(catalog, authored, subjectId);
      selected = preferredTopic();
      chapter = selectedTopic()?.chapterKey || '';
      controls();
      await showTopic();
      if (lastPreferred.some(key => key) && !selected) status.textContent = text('ไม่พบหัวข้อจากลิงก์นี้ หรือหัวข้อนี้ยังไม่เปิดใช้งาน', 'This linked topic was not found or is not published yet.');
      if (!topics.length) message(text('ยังไม่มีหัวข้อที่เปิดใช้งานในวิชานี้', 'No published topics for this subject yet'));
      else if (!authored) { status.textContent = text('โหลดรายการบททวนไม่สำเร็จ · ลองโหลดอีกครั้ง', 'Review availability could not load. Try again.'); retry.hidden = false; }
    } catch (error) {
      if (token !== version) return;
      message(text('โหลดรายชื่อหัวข้อไม่สำเร็จ', 'Topics could not load'), text('ลองโหลดอีกครั้งได้ โดยคำตอบใน Quiz ยังอยู่', 'Retry when connected. Your quiz answers are kept.'));
      status.textContent = ''; retry.hidden = false;
    } finally { clearTimeout(timer); }
  }
  subject.addEventListener('change', () => {
    subjectId = subject.value; lastPreferred = []; selected = ''; chapter = ''; quizContext = null; pendingExamNumber = undefined;
    onChange(null); void load();
  });
  chapters.addEventListener('change', () => { chapter = chapters.value; selected = ''; controls(); void showTopic(); });
  topic.addEventListener('change', () => { selected = topic.value; void showTopic(); });
  retry.addEventListener('click', () => { lastPreferred = [selected]; void load(true); });
  answerToggle.addEventListener('click', () => {
    if (printing || !answers.length) return;
    const show = answers.some(item => item.answer.hidden);
    answers.forEach(item => { item.answer.hidden = !show; }); answerControls();
  });
  examSelect.addEventListener('change', () => {
    if (printing) return;
    root.querySelector('[data-review-exam-status]').textContent = '';
    selectExam(examSelect.value);
  });
  labels(); setPrint(false);
  return {
    async open({ subjectId: nextSubject = '', preferred = [], clearSelection = false, quizContext: nextQuizContext } = {}) {
      if (nextQuizContext !== undefined) {
        quizContext = reviewExamNumber(nextQuizContext?.questionNumber) ? nextQuizContext : null;
        pendingExamNumber = quizContext?.questionNumber;
      }
      if (opened && catalog && (!nextSubject || subjectId === nextSubject)) {
        if (preferred.length || clearSelection) {
          lastPreferred = preferred;
          selected = preferredTopic();
          chapter = selectedTopic()?.chapterKey || '';
          controls();
        }
        await showTopic();
        if (lastPreferred.some(key => key) && !selected) status.textContent = text('ไม่พบหัวข้อจากลิงก์นี้ หรือหัวข้อนี้ยังไม่เปิดใช้งาน', 'This linked topic was not found or is not published yet.');
        return;
      }
      opened = true; subjectId = Object.hasOwn(bankSubjects, nextSubject) ? nextSubject : '';
      lastPreferred = preferred; await load();
    },
    refreshLanguage() { if (opened) { controls(); if (catalog) return showTopic(true); } },
    getSelection() { return { subjectId, bankKey: selected || null }; },
    getPrintMetadata() {
      const item = selectedTopic();
      const chapterTitle = item?.path?.length >= 4 ? item.path[2] : '';
      return { subjectId, chapter: text(...bankTitlePair(chapterTitle)), work: item ? localizedTitle(item) : '' };
    },
    setPrinting(value) { printing = value; controls(); answerControls(); examSelect.disabled = value; setPrint(Boolean(selectedTopic())); },
    close() { ++version; controller?.abort(); },
  };
}
