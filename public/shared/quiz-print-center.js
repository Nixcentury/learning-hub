import { gridPaperOptions, paperBoards } from './quiz-grid-paper.js';
import { gridDrawing } from './quiz-grid-view.js?v=lenses1';
// Quiz-only extensions to the shared print pipeline. Never write back to an attempt.
const fonts = ['Playpen Sans Thai', 'Mali', 'Chotmai', 'Kodchasan', 'Itim',
  'Sriracha', 'Dek Noi', 'Charm', 'Charmonman', 'Srisakdi'];
const formats = {
  continue: ['พิมพ์เพื่อทำต่อ', 'Continue on paper'],
  work: ['ผลงานของฉัน', 'My work'],
  notebook: ['สมุดทดของฉัน', 'My notebook'],
  reviewed: ['ผลงานพร้อมผลตรวจ', 'My graded work'],
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function code(index) {
  let letters = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letters = String.fromCharCode(65 + (n - 1) % 26) + letters;
  }
  return letters;
}

function dragPaper(question, answer, key, label) {
  const codes = new Map();
  const bank = question.querySelector('[data-drag-items]');
  if (!bank) return;
  bank.hidden = false;
  bank.querySelectorAll('[data-item-id]').forEach((item, index) => {
    codes.set(item.dataset.itemId, code(index));
    item.prepend(element('b', 'quiz-paper-letter', code(index) + '. '));
  });
  const repeat = question.dataset.dragReuse === 'repeat';
  bank.before(element('div', 'quiz-paper-instruction', repeat
    ? label('เขียนตัวอักษรลงในช่อง ใช้ซ้ำได้', 'Write a letter in each blank. Letters may repeat.')
    : label('เขียนตัวอักษรลงในช่อง ใช้ตัวละหนึ่งครั้ง', 'Write a letter in each blank. Use each at most once.')));
  question.querySelectorAll('[data-drop-slot]').forEach(slot => {
    const value = key ? slot.dataset.answer : answer?.[slot.dataset.dropSlot];
    slot.classList.add('quiz-drag-paper-slot');
    slot.textContent = codes.get(value) || '______';
    if (!key && codes.has(value)) slot.classList.add('quiz-paper-response');
  });
}

// A repeating table head keeps detachable sheets identifiable, even in browsers
// without CSS page-margin boxes. Only the first page gets the score field.
function identify(clone, label) {
  const table = document.createElement('table');
  table.className = 'quiz-paper-pages';
  table.setAttribute('role', 'presentation');
  const line = element('div', 'quiz-paper-identity', '');
  line.append(element('span', '', label('ชื่อ', 'Name')), element('span', '', label('ชั้น', 'Class')));
  table.createTHead().insertRow().insertCell().append(line);
  table.createTBody().insertRow().insertCell().append(...clone.childNodes);
  clone.append(table);
}

export function createQuizPaper({ panel, label, read }) {
  const pick = selector => panel.querySelector(selector);
  const gridHost = panel?.querySelector('[data-grid-options]');
  const gridSettings = gridHost && gridPaperOptions(gridHost, label);
  const ink = id => read().manager?.state.entries[id]?.notebook?.strokeCount > 0;
  const allowed = kind => Object.hasOwn(formats, kind) &&
    (kind !== 'reviewed' || read().graded) && (kind !== 'notebook' || read().questions.some(q => ink(q.id)));
  const titles = () => Object.fromEntries(Object.entries(formats).filter(([key]) => allowed(key)));

  // Exam marks belong only to the complete authored paper. Online progress
  // and personal copies continue to count mastered questions.
  function parallelPaper(kind, ids) {
    if (kind !== 'worksheet' && kind !== 'answer') return null;
    const items = read().questions.filter(q => Number(q.element?.dataset.parallelNumber) > 0);
    const title = items[0]?.element.closest('[data-parallel-title]')?.dataset.parallelTitle;
    if (!title || (ids && (items.length !== ids.size || !items.every(q => ids.has(q.id))))) return null;
    const marks = items.map(q => Number(q.element.dataset.parallelMarks));
    if (!marks.every(n => Number.isSafeInteger(n) && n > 0)) return null;
    return { title, count: items.length, total: marks.reduce((sum, n) => sum + n, 0) };
  }

  function controls(kind) {
    const parallelButton = pick('[data-print-parallel]');
    if (parallelButton) {
      const paper = parallelPaper(kind);
      parallelButton.textContent = paper
        ? paper.title + ' · ' + label('คู่ขนาน ' + paper.count + ' ข้อ', paper.count + ' midterm questions')
        : label('ชุดคู่ขนาน', 'Parallel set');
    }
    const personal = allowed(kind);
    const writing = personal && kind !== 'notebook';
    const { questions, graded, manager, matches } = read();
    const font = pick('[data-response-font]');
    if (!font.options.length) {
      font.add(new Option('', ''));
      for (const family of fonts) font.add(new Option(family, family.replaceAll(' ', '').toLowerCase()));
    }
    font.options[0].textContent = label('มาตรฐาน', 'Standard');
    font.onchange = () => {
      pick('[data-response-preview]').style.fontFamily = font.value ? 'lh-' + font.value : '';
    };
    font.onchange();
    pick('[data-response-settings]').hidden = !writing;
    pick('[data-include-reasoning]').parentElement.hidden = !manager;
    pick('[data-include-ink]').parentElement.hidden = !manager;
    pick('[data-print-local-note]').hidden = !manager || !personal;
    const evidence = document.querySelector('[data-export-evidence]');
    const download = pick('[data-print-evidence]');
    download.hidden = !graded || !evidence || kind !== 'reviewed';
    download.onclick = () => {
      if (read().graded && evidence?.isConnected) {
        pick('[data-print-dialog-close]').click();
        evidence.click();
      }
    };
    for (const button of panel.querySelectorAll('[data-personal-mode]')) button.hidden = button.dataset.printMode !== kind;
    const select = pick('[data-progress-filter]');
    const filters = {
      answered: ['ตอบครบแล้ว', 'Answered'], unfinished: ['ยังไม่ครบ', 'Unfinished'],
      partial: ['ตอบบางส่วน', 'Partial'], empty: ['ยังไม่เริ่ม', 'Not started'],
      skipped: ['ข้ามไว้', 'Skipped'], giveup: ['ยอมแพ้', 'Gave up'],
      ...(graded ? { incorrect: ['ตอบผิด', 'Incorrect'] } : {}),
      ...(manager ? { ink: ['มีรอยทด', 'With handwriting'] } : {}),
    };
    select.replaceChildren(new Option(label('เลือกตามสถานะ', 'Select by progress'), ''));
    for (const [key, names] of Object.entries(filters)) {
      if (kind === 'notebook' && key !== 'ink') continue;
      const count = questions.filter(q => matches(q, key)).length;
      const option = new Option(label(...names) + ' (' + count + ')', key);
      option.disabled = !count;
      select.add(option);
    }
    select.onchange = () => {
      if (!select.value) return;
      const ids = new Set(questions.filter(q => matches(q, select.value)).map(q => q.id));
      window.LearningHubPrint.selectQuestions(id => ids.has(id));
      select.value = '';
    };
  }

  function selection(ids) {
    const count = ids.filter(ink).length;
    const kind = pick('[data-export-format]').value;
    const onlyInk = kind === 'notebook';
    const selected = new Set(ids);
    const paper = parallelPaper(kind, selected);
    const items = read().questions.filter(q => selected.has(q.id));
    const grids = items.filter(q => q.grid).map(q => q.grid);
    gridSettings?.update(onlyInk ? [] : grids);
    pick('[data-print-workspace]').parentElement.hidden =
      !['worksheet','continue'].includes(kind) || (grids.length>0 && grids.length===items.length);
    pick('[data-print-mode="notebook"]').disabled = !count;
    pick('[data-paper-count]').textContent = onlyInk
      ? label('ข้อที่มีรอยทด', 'Questions with handwriting') + ' ' + count
      : label('เลือก', 'Selected') + ' ' + ids.length + ' / ' + read().questions.length +
        ' · ' + label('คะแนนเต็ม', 'Total marks') + ' ' + (paper?.total ?? ids.length);
  }

  const jobs = new WeakMap();
  function decorate(clone, kind, banner, selected) {
    const { manager, answers, result, graded, token } = read();
    const personal = allowed(kind);
    const notebook = kind === 'notebook';
    const reviewed = kind === 'reviewed' && graded;
    const student = personal || kind === 'worksheet';
    const paper = parallelPaper(kind, new Set(selected.map(q => q.dataset.questionId)));
    if (paper) {
      const detail = banner.querySelector('span');
      detail?.replaceWith(element('span', '', paper.title + ' · ' + label(paper.count + ' ข้อ', paper.count + ' questions')));
      if (kind === 'answer') banner.append(element('b', 'quiz-paper-score', label('คะแนนเต็ม', 'Total marks') + ' ' + paper.total));
    }
    const font = pick('[data-response-font]').value;
    const pages = [];
    const questions = new Map(read().questions.map(q => [q.id,q]));
    let score = 0;
    // Make the paper labels follow TH / EN / both, including the workspace caption.
    for (const node of clone.querySelectorAll('.activity-print-mode-banner [data-th][data-en], .quiz-paper-workspace-caption [data-th][data-en], [data-activity-title][data-th][data-en]')) {
      if (!node.children.length) node.textContent = label(node.dataset.th, node.dataset.en);
    }
    clone.querySelectorAll('[data-activity-print-meta], [data-question-hint], [data-question-hints]').forEach(node => node.remove());
    for (const question of selected) {
      const { questionId: id, questionType: type, printIndex } = question.dataset;
      if (paper) {
        const marks = question.dataset.parallelMarks;
        question.querySelector('.quiz-paper-number')?.append(' [' + marks + ']');
        if (kind === 'worksheet' && type === 'number' && question.dataset.parallelDecimals === '2') {
          question.querySelector('.quiz-paper-workspace-caption span')?.append(
            ' · ' + label('ตอบทศนิยม 2 ตำแหน่ง', 'Use 2 decimal places'));
        }
      }
      const answer = personal ? answers[id] : undefined;
      if (notebook) {
        if (!ink(id)) { question.remove(); continue; }
        question.replaceChildren(element('strong', '', label('ข้อ', 'Question') + ' ' + printIndex));
      } else if (type === 'grid') {
        const { grid } = questions.get(id);
        const drawing = kind === 'answer' ? Object.fromEntries(grid.tools.map(t => [t.id,t.answer])) : answer;
        const legend = grid.tools.map((t,i) => (i+1) + '. ' + label(t.label.th,t.label.en)).join(' · ');
        const figure = gridDrawing(grid, drawing, document.documentElement.lang, read().bilingual);
        const options = gridSettings?.options() ?? {size:'fit', mono:false};
        const tiles = paperBoards(figure,grid,options,label,printIndex);
        question.classList.toggle('grid-paper-split',tiles.length>1);
        question.classList.toggle('grid-paper-compact',options.size==='compact');
        question.querySelector('[data-grid-board]').replaceWith(element('div','quiz-paper-instruction',legend),...tiles);
      } else if (type === 'drag-drop') {
        dragPaper(question, answer, kind === 'answer', label);
        question.querySelector('.quiz-paper-workspace-caption span:last-child')?.remove();
      }
      if (kind === 'worksheet' && type !== 'drag-drop' && type !== 'grid') {
        const blank = question.querySelector('.quiz-paper-workspace-caption span:last-child');
        const unit = type === 'number' ? label(question.dataset.unitTh || '', question.dataset.unitEn || '') : '';
        if (blank) blank.textContent = label('ตอบ', 'Answer') + ' __________' + (unit ? ' ' + unit : '');
      }
      if (!personal) continue;
      const workspace = question.querySelector('.quiz-paper-workspace');
      const working = element('div', 'quiz-paper-working', '');
      if (!notebook) {
        const entry = manager?.state.entries[id];
        if (type !== 'drag-drop' && type !== 'grid') {
          const options = [...question.querySelectorAll('[data-choice-id]')];
          const index = options.findIndex(item => item.dataset.choiceId === answer);
          const value = type === 'choice' ? (index < 0 ? '' : question.hasAttribute('data-numbered-choices') ? String(index + 1) : code(index)) : String(answer ?? '').trim();
          const unit = type === 'number' ? label(question.dataset.unitTh || '', question.dataset.unitEn || '') : '';
          const line = element('div', 'quiz-paper-answer', label('ตอบ', 'Answer') + '  ');
          // MathLive stores fractions and roots in TeX. Leave unfinished input literal.
          const math = type === 'number' && /[\\^]/.test(value) && read().validNumber(value);
          const text = math ? '\\(' + value + '\\)' : value;
          line.append(element('span', 'quiz-paper-response', text || '__________'), ' ' + unit);
          working.append(line);
          workspace?.querySelector('.quiz-paper-workspace-caption span:last-child')?.remove();
        }
        if (pick('[data-include-reasoning]').checked && entry?.reasoning?.trim()) {
          working.append(element('strong', '', label('วิธีทำ', 'Working')),
            element('div', 'quiz-paper-response quiz-paper-reasoning', entry.reasoning));
        }
      }
      if (ink(id) && (notebook || pick('[data-include-ink]').checked)) {
        const image = element('img', 'quiz-paper-ink', '');
        image.alt = label('รอยทด', 'Notebook') + ' ' + printIndex;
        working.append(image);
        pages.push({ id, image });
      }
      if (reviewed) {
        const row = result(id);
        if (row.correct) score++;
        const status = { correct: ['ถูก', 'Correct'], incorrect: ['ผิด', 'Incorrect'],
          giveup: ['ยอมแพ้', 'Gave up'], unanswered: ['ไม่ได้ตอบ', 'Unanswered'] };
        working.append(element('strong', 'quiz-paper-grade', label(...status[row.status]) + (row.correct ? '  1/1' : '  0/1')));
      }
      if (workspace) workspace.before(working);
      else question.append(working);
    }
    if (student) clone.querySelectorAll('[data-answer]').forEach(node => node.removeAttribute('data-answer'));
    if (personal) {
      banner.replaceChildren(element('strong', '', label(...formats[kind])),
        element('span', '', label('จาก Quiz ออนไลน์', 'Digital quiz copy')));
      if (!notebook && font) clone.style.setProperty('--response-font', 'lh-' + font);
      jobs.set(clone, { pages, manager, token, font: !notebook && font, reviewed });
    }
    if (student) {
      if (!notebook) banner.append(element('b', 'quiz-paper-score',
        label('คะแนน', 'Score') + '  ' + (reviewed ? score : '_______') + ' / ' + (paper?.total ?? selected.length)));
      identify(clone, label);
    }
  }

  async function hydrate(host) {
    const clone = host.querySelector('.quiz-print-content');
    const job = jobs.get(clone);
    if (!job) return;
    const check = () => {
      const current = read();
      if (!host.contains(clone) || current.manager !== job.manager || current.token !== job.token ||
          (job.reviewed && !current.graded)) throw Error('Quiz attempt changed');
    };
    check();
    if (job.font) await document.fonts.load('14pt lh-' + job.font);
    for (const { id, image } of job.pages) {
      check();
      const url = await job.manager.paperInk(id);
      if (!url) throw Error('Notebook unavailable');
      image.src = url;
      await image.decode();
      // A 1400 px notebook spans the printable width. Cropping a tiny mark
      // should never magnify it into a full-page drawing.
      image.style.setProperty('--ink-width', Math.max(12, image.naturalWidth * 174 / 1400) + 'mm');
    }
    check();
    return check;
  }
  return { allowed, titles, controls, selection, decorate, hydrate };
}
