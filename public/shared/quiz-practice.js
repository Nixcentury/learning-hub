export { createQuizPaper } from './quiz-print-center.js?v=parallel-paper1';
// Optional practice aids. No answer keys, scores or deadlines are sent to the grader.
export function emptyPractice() {
  return { clocks: {}, confirmed: [], history: [] };
}

// Paper statements are answered separately and marked only on submission.
export function markPerSlot(question) {
  return question?.type === 'drag-drop' && question.element?.dataset?.markPerSlot !== undefined;
}

export function restorePractice(saved, state) {
  const value = emptyPractice();
  if (!saved || typeof saved !== 'object') return value;
  const ids = new Set(state.questions.map(q => q.id));
  const editable = id => ids.has(id) && !state.giveUps[id] && !state.masteredIds.includes(id);
  if (Array.isArray(saved.confirmed)) {
    value.confirmed = [...new Set(saved.confirmed.filter(id => editable(id) &&
      state.questions.some(q => q.id === id && (markPerSlot(q) || !['drag-drop','grid'].includes(q.type))) && Object.hasOwn(state.answers, id)))];
  }
  for (const [id, clock] of Object.entries(saved.clocks || {})) {
    if (!editable(id) || !Number.isSafeInteger(clock?.seconds) || clock.seconds < 1 || clock.seconds > 3600 ||
      !Number.isSafeInteger(clock.end) || clock.end <= 0) continue;
    value.clocks[id] = { seconds: clock.seconds, end: clock.end };
    if (Number.isSafeInteger(clock.left) && clock.left >= 0 && clock.left <= clock.seconds) {
      value.clocks[id].left = clock.left;
    }
  }
  if (Array.isArray(saved.history)) {
    value.history = saved.history.slice(-100).filter(row => row && Number.isSafeInteger(row.attempt) &&
      row.attempt > 0 && row.attempt <= state.attempt && Number.isSafeInteger(row.score) &&
      row.score >= 0 && row.score <= row.total && row.total === ids.size)
      .map(({ attempt, score, total }) => ({ attempt, score, total }));
  }
  return value;
}

export function secondsLeft(clock, now = Date.now()) {
  return clock.left ?? Math.max(0, Math.min(clock.seconds, Math.ceil((clock.end - now) / 1000)));
}

export function recordRound(practice, attempt, score, total) {
  // Editing and checking the same round again replaces its row.
  practice.history = practice.history.filter(row => row.attempt < attempt).slice(-99);
  practice.history.push({ attempt, score, total });
}

export function mountClock(host, question, practice, label, save, canEdit) {
  const id = question.id;
  const configured = Number(question.element.dataset.timeLimit);
  const duration = Number.isInteger(configured) && configured > 0 && configured <= 3600 ? configured : 120;
  const menu = host.querySelector('select');
  const dial = host.querySelector('[data-countdown]');
  const action = host.querySelector('button');
  const message = host.querySelector('[role=status]');
  const options = [...new Set([60, 120, 360, duration])].sort((a, b) => a - b);
  menu.replaceChildren(...options.map(s => new Option(s % 60 ? s + label(' วินาที', ' sec') : s / 60 + label(' นาที', ' min'), s)));
  menu.value = String(duration);
  function update() {
    const clock = practice.clocks[id];
    const seconds = clock ? secondsLeft(clock) : Number(menu.value);
    const time = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    if (dial.textContent !== time) dial.textContent = time;
    dial.style.setProperty('--remaining', (100 * seconds / (clock?.seconds || seconds)) + '%');
    dial.dataset.low = String(seconds <= 10);
    menu.hidden = Boolean(clock);
    const actionLabel = clock ? label('รีเซ็ตเวลา', 'Reset timer') : label('เริ่มจับเวลา', 'Start timer');
    if (action.textContent !== actionLabel) action.textContent = actionLabel;
    const note = seconds === 0 ? label('ครบเวลาแล้ว ยังตอบได้', 'Time is up. You can still answer.') : '';
    if (message.textContent !== note) message.textContent = note;
  }
  menu.onchange = update;
  action.onclick = () => {
    if (!canEdit()) return;
    if (practice.clocks[id]) delete practice.clocks[id];
    else {
      const seconds = Number(menu.value);
      practice.clocks[id] = { seconds, end: Date.now() + seconds * 1000 };
    }
    update();
    save();
  };
  update();
  return update;
}

export function mountHistory(host, history, title, label) {
  const rows = history.map(row => [String(row.attempt), row.score + '/' + row.total, String(row.total - row.score)]);
  const headers = [label('รอบ', 'Round'), label('ผ่านสะสม', 'Mastered'), label('เหลือ', 'Remaining')];
  const table = document.createElement('table');
  const caption = table.createCaption();
  caption.textContent = label('ผลแต่ละรอบบนเครื่องนี้', 'Round history on this device');
  for (const [index, values] of [headers, ...rows].entries()) {
    const tr = table.insertRow();
    for (const text of values) {
      const cell = document.createElement(index ? 'td' : 'th');
      cell.textContent = text;
      tr.append(cell);
    }
  }
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'quiz-quiet-button';
  copy.textContent = label('คัดลอกผลคะแนน', 'Copy results');
  const feedback = document.createElement('span');
  feedback.role = 'status';
  copy.onclick = async () => {
    const summary = [title, ...[headers, ...rows].map(row => row.join(' · '))].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      feedback.textContent = label('คัดลอกแล้ว', 'Copied');
    } catch {
      const field = document.createElement('textarea');
      field.readOnly = true;
      field.value = summary;
      field.setAttribute('aria-label', copy.textContent);
      feedback.replaceChildren(field);
      field.select();
    }
  };
  host.append(table, copy, feedback);
}

// Authored resources are safe to review before grading. Legacy quizzes get
// review cards only for solutions that the player already allows the learner to see.
export const resources = {
  cards: ['แฟลชการ์ด', 'Flashcards'],
  formulas: ['ใบสูตร', 'Formula sheet'],
  notes: ['สรุปเข้มข้น', 'Revision notes'],
  examples: ['ตัวอย่างวิธีทำ', 'Worked examples'],
};

export function hasContent(node) {
  return Boolean(node && (node.textContent.trim() || node.dataset.th || node.dataset.en ||
    node.querySelector('img, svg, math, [data-en]:not([data-en=""]), [data-th]:not([data-th=""])')));
}

// Only explicit, standalone study material may be handed out before grading.
export function studyItems(root) {
  const result = [];
  for (const node of root.querySelectorAll('[data-study-card],[data-study-formula],[data-study-note],[data-study-example]')) {
    if (node.closest('[data-question]') || !hasContent(node)) continue;
    const ids = (node.dataset.forQuestions || '').split(/\s+/).filter(Boolean);
    if (node.hasAttribute('data-study-card')) {
      const front = node.querySelector('[data-card-front]');
      const back = node.querySelector('[data-card-back]');
      if (hasContent(front) && hasContent(back)) result.push({ kind: 'cards', ids, front, back, node });
    } else {
      const kind = node.hasAttribute('data-study-formula') ? 'formulas'
        : node.hasAttribute('data-study-example') ? 'examples' : 'notes';
      result.push({ kind, ids, sheet: node, node });
    }
  }
  return result;
}

export function openStudy(dialog, root, state, current, label, typeset, cloneInto, kind = 'cards') {
  const entries = studyItems(root).filter(item => item.kind === kind);
  if (kind === 'cards' && root.dataset.autoCards !== 'off') {
    for (const q of state.questions) {
      if (state.masteredIds.includes(q.id) || state.giveUps[q.id]) {
        entries.push({ ids: [q.id], front: q.prompt, back: q.solution, question: q });
      }
    }
  }
  const nearby = entries.filter(entry => !entry.ids.length || entry.ids.includes(current?.id));
  const body = dialog.querySelector('[data-study-body]');
  const scope = dialog.querySelector('select');
  const close = dialog.querySelector('[data-study-close]');
  const controls = dialog.querySelector('footer');
  const counter = dialog.querySelector('[data-study-count]');
  const groups = [
    [label('เฉพาะข้อนี้', 'This question'), current && nearby],
    [label('ทั้งชุด', 'Entire set'), entries],
  ].filter(([, items]) => items?.length);
  dialog.querySelector('#practice-title').textContent = label(...resources[kind]);
  scope.hidden = groups.length < 2 || nearby.length === entries.length;
  if (!groups.length) return;
  scope.replaceChildren(...groups.map(([title], i) => new Option(title, i)));
  let deck, index, showing;
  function button(text, action) {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = 'quiz-quiet-button';
    node.textContent = text;
    node.onclick = () => { action(); draw(); };
    controls.append(node);
  }
  function add(node) {
    const box = document.createElement('div');
    cloneInto(box, node, !node.matches('[data-study-example],[data-study-formula],[data-study-note]'));
    body.append(box);
  }
  function draw() {
    window.MathJax?.typesetClear?.([body]);
    body.replaceChildren();
    controls.replaceChildren();
    body.scrollTop = 0;
    counter.textContent = deck.length ? (index + 1) + ' / ' + deck.length : '';
    if (!deck.length) {
      body.textContent = label('ทวนครบแล้ว', 'All cards reviewed.');
      button(label('ทวนใหม่', 'Review again'), reset);
      return;
    }
    const card = deck[index];
    if (card.sheet) {
      deck.forEach(entry => add(entry.sheet));
      counter.textContent = '';
    } else {
      if (card.question) {
        const q = card.question;
        const heading = document.createElement('strong');
        heading.textContent = label('ข้อ ', 'Question ') + (q.index + 1);
        body.append(heading);
        add(q.prompt);
        if (q.context) add(q.context);
        if (!showing) {
          if (q.bodyElement) add(q.bodyElement);
          q.options.forEach((option, i) => {
            add(option);
            const row = body.lastElementChild;
            row.replaceChildren((q.element.hasAttribute('data-numbered-choices') ? i + 1 : String.fromCharCode(65 + i)) + '. ', ...row.firstElementChild.childNodes);
          });
        }
      } else add(card.front);
      if (showing) {
        add(card.back);
        button(label('ทวนอีกครั้ง', 'Review again'), () => {
          deck.push(...deck.splice(index, 1)); index %= deck.length; showing = false;
        });
        button(label('นึกออก', 'Remembered'), () => {
          deck.splice(index, 1); index %= deck.length || 1; showing = false;
        });
      } else {
        if (deck.length > 1) button(label('ก่อนหน้า', 'Previous'), () => { index = (index + deck.length - 1) % deck.length; });
        button(label('พลิกดูคำตอบ', 'Reveal answer'), () => { showing = true; });
        if (deck.length > 1) button(label('ถัดไป', 'Next'), () => { index = (index + 1) % deck.length; });
      }
    }
    typeset(body);
  }
  function reset() { deck = [...groups[Number(scope.value)][1]]; index = 0; showing = false; }
  scope.onchange = () => { reset(); draw(); };
  close.onclick = () => dialog.close();
  dialog.onclose = () => {
    window.MathJax?.typesetClear?.([body]);
    controls.replaceChildren();
    body.replaceChildren();
    scope.onchange = null;
  };
  dialog.showModal();
  reset();
  draw();
}

// Operate on disposable quiz/print clones only. Rich language blocks already
// contain the figures and math. Their data-th/en attributes may just be previews.
export function pairTranslations(root) {
  const blocks = [...root.querySelectorAll('[data-quiz-language]')];
  for (const block of blocks) block.lang = block.dataset.quizLanguage;
  for (const block of blocks) {
    const code = block.dataset.quizLanguage;
    block.removeAttribute('data-quiz-language');
    if (code === 'en') {
      const thai = blocks.find(other => other.parentNode === block.parentNode && other.lang === 'th');
      if (thai && thai.innerHTML.trim() === block.innerHTML.trim()) block.remove();
      else if (thai) {
        thai.after(block);
        block.classList.add('quiz-translation');
      }
    }
  }
  for (const node of [root, ...root.querySelectorAll('[data-th], [data-en]')]) {
    if (node.children.length || node.closest('[lang="en"], [lang="th"]') || node.closest('svg')) continue;
    const { th, en } = node.dataset;
    if (!th && !en) continue;
    node.textContent = th || en;
    if (th && en && th.trim() !== en.trim()) {
      const translation = document.createElement('span');
      translation.className = 'quiz-translation';
      const englishFirst = node.hasAttribute('data-en-first');
      if (englishFirst) node.textContent = en;
      translation.lang = englishFirst ? 'th' : 'en';
      translation.textContent = englishFirst ? th : en;
      node.append(translation);
    }
  }
}

// Keep the handout selection independent of both the question picker and the
// live card deck. Unlocked solutions are never used to build printable cards.
export function mountExport(panel, { root, label, mode, current, practice, summary, changeMode, quizPaper }) {
  const pick = selector => panel.querySelector(selector);
  const format = pick('[data-export-format]');
  const locale = pick('[data-export-language]');
  const list = pick('[data-resource-list]');
  const print = pick('[data-print-resource]');
  const entries = practice ? studyItems(root) : [];
  const personal = quizPaper.titles();
  const titles = {
    worksheet: ['โจทย์นักเรียน', 'Worksheet'],
    answer: ['โจทย์พร้อมเฉลย', 'Questions with solutions'],
    ...personal, ...resources, summary: ['สรุปประจำชุด', 'Quiz summary'],
  };
  const available = Object.keys(titles).filter(key =>
    key === 'worksheet' || key === 'answer' || Object.hasOwn(personal, key) || (key === 'summary' ? summary : entries.some(e => e.kind === key)));
  const previous = format.value;
  const checked = [...list.querySelectorAll('input')].map(input => input.checked);
  format.replaceChildren(...available.map(key => new Option(label(...titles[key]), key)));
  if (available.includes(previous)) format.value = previous;
  locale.value = mode();
  locale.onchange = () => changeMode(locale.value);
  const topic = pick('[data-resource-topic]');

  function update() {
    const selected = list.querySelectorAll('input:checked').length;
    print.disabled = format.value !== 'summary' && !selected;
    pick('[data-resource-count]').textContent = selected + ' / ' + list.childElementCount;
  }
  function draw() {
    const key = format.value;
    const isQuestion = ['worksheet', 'answer'].includes(key) || Object.hasOwn(personal, key);
    quizPaper.controls(key);
    quizPaper.selection(window.LearningHubPrint.getSelectedQuestionIds());
    const items = entries.filter(e => e.kind === key);
    pick('[data-question-settings]').hidden = !isQuestion;
    pick('[data-resource-settings]').hidden = !items.length;
    pick('[data-print-mode="worksheet"]').hidden = key !== 'worksheet';
    pick('[data-print-mode="answer"]').hidden = key !== 'answer';
    print.hidden = isQuestion;
    const matches = item => !item.ids.length || item.ids.includes(current);
    pick('[data-resource-current]').hidden = !current || !items.some(matches);
    const topics = [...new Set(items.map(item => item.node.dataset.studyTopic).filter(Boolean))];
    topic.hidden = topics.length === 0;
    topic.replaceChildren(new Option(label('ทุกหัวข้อ', 'All topics'), ''),
      ...topics.map(t => new Option(t, t)));
    list.replaceChildren();
    items.forEach((item, i) => {
      const row = document.createElement('label');
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = true;
      check.value = i;
      const source = item.front || item.node;
      const lang = mode() === 'en' ? 'en' : 'th';
      const text = item.node.dataset.studyTitle || source.dataset[lang] ||
        source.querySelector('[data-quiz-language="' + lang + '"]')?.textContent || source.textContent;
      row.append(check, (i + 1) + '. ' + (text.trim().replace(/\s+/g, ' ').slice(0, 110) || label(...titles[key])));
      list.append(row);
    });
    list.onchange = () => { topic.value = ''; update(); };
    const select = (fn, byTopic = false) => {
      if (!byTopic) topic.value = '';
      for (const input of list.querySelectorAll('input')) input.checked = fn(items[input.value]);
      update();
    };
    topic.onchange = () => select(item => !topic.value || item.node.dataset.studyTopic === topic.value, true);
    pick('[data-resource-all]').onclick = () => select(() => true);
    pick('[data-resource-none]').onclick = () => select(() => false);
    pick('[data-resource-current]').onclick = () => select(matches);
    print.onclick = () => window.LearningHubPrint.print(key);
    update();
  }
  format.onchange = draw;
  draw();
  if (previous === format.value && checked.length === list.childElementCount) {
    list.querySelectorAll('input').forEach((input, i) => { input.checked = checked[i]; });
    update();
  }
}

export function resourcePaper(root, kind, panel, label) {
  const all = studyItems(root).filter(e => e.kind === kind);
  const format = panel.querySelector('[data-export-format]');
  const selected = format.value === kind
    ? [...panel.querySelectorAll('[data-resource-list] input:checked')].map(n => all[n.value]).filter(Boolean)
    : all;
  if (!selected.length) return null;
  const section = document.createElement('section');
  section.className = 'study-paper study-paper-' + kind;
  const heading = document.createElement('h2');
  heading.textContent = label(...resources[kind]);
  section.append(heading);
  for (const item of selected) {
    const block = document.createElement('article');
    const parts = item.front ? [item.front, item.back] : [item.node];
    for (const part of parts) {
      const cell = document.createElement('div');
      const copy = part.cloneNode(true);
      copy.hidden = false;
      copy.querySelectorAll('button, input, select, textarea, [data-no-print], .no-print').forEach(n => n.remove());
      cell.append(copy);
      block.append(cell);
    }
    section.append(block);
  }
  return section;
}
