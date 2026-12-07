import { readFileSync, writeFileSync } from 'node:fs';
import { alignedMath } from '../aligned-math.mjs';
import { classroom } from './classroom.mjs';
import { reading, practice, exams, recall } from './exit.mjs';

const topic = ['สมมติฐานของเดอบรอยล์', 'de Broglie’s hypothesis'];
const out = new URL('../../../../public/content/physics/ipst/atomic-physics/', import.meta.url);
const styles = readFileSync(new URL('./sheet.css', import.meta.url), 'utf8');
const stem = '19-3-1-debroglie';
const bank = '../../../../#physics/bank/b-3bafc843a8c371d12f91dbd4';
const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const p = s => '<p>' + s + '</p>';
const math = s => '\\(' + escape(s) + '\\)';
const display = s => '\\[' + escape(s) + '\\]';
const link = (href, label) => `<a href="${escape(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const figure = (file, caption, source, alt = caption) => `<figure><img src="assets/19-3-1/${file}" alt="${escape(alt)}"><figcaption>${caption}${source ? ' · ' + source : ''}</figcaption></figure>`;
const group = (id, title, body) => `<section class="lesson" data-guide-anchor="${id}"><h2>${title}</h2>${body}</section>`;
const table = (heads, rows) => `<table><thead><tr>${heads.map(head => `<th scope="col">${head}</th>`).join('')}</tr></thead><tbody>${rows.map(([head, ...cells]) => `<tr><th scope="row">${head}</th>${cells.map(cell => '<td>' + cell + '</td>').join('')}</tr>`).join('')}</tbody></table>`;
const worked = (intro, rows, conclusion) => `<div class="solution">${p(intro)}${alignedMath(rows)}${p(conclusion)}</div>`;

function toolkit(lang, notes) {
  const t = (th, en) => lang === 'th' ? th : en;
  const slot = (id, answer, height, placeholder = '', check = false) => `<div data-sheet-slot="${id}" data-sheet-layout="block" data-sheet-size="small"
    data-sheet-label-th="${check ? 'ตรวจคำตอบ' : 'เปิดเฉลย'}" data-sheet-label-en="${check ? 'Check answer' : 'Reveal answer'}"
    style="--sheet-print-height:${height}mm">${placeholder ? '<div data-sheet-placeholder>' + placeholder + '</div>' : ''}<div data-sheet-answer>${answer}</div></div>`;
  const task = (id, title, prompt, answer, { height = 16, check = '', extra = '' } = {}) => {
    const result = check ? `<div class="check-web" data-no-print>${slot(id + '-check', p(check), 4, t('ตรวจคำตอบ', 'Check Answer'), true)}</div>
    <p class="self-check">${t('ตรวจคำตอบ', 'Check Answer')} · ${check}</p>` : '';
    return `<section class="task" data-guide-anchor="${id}" data-print-keep><h3>${title}</h3>${p(prompt)}${extra}${result}${notes ? answer : slot(id, answer, height)}</section>`;
  };
  const takeaway = (id, prompt, answer, height = 10) => `<div class="takeaway">${p(prompt)}${notes ? p(answer) : slot(id, p(answer), height)}</div>`;
  return {t, notes, p, math, display, link, figure, group, table, worked, task, takeaway, slot};
}

function document(kind) {
  const isExit = kind === 'exit-ticket-revision';
  const title = isExit ? 'Exit Ticket Revision' : 'Classroom Note';
  const content = ['th', 'en'].map(lang => {
    const kit = toolkit(lang, false);
    const {t} = kit;
    const nav = `<nav data-no-print>${link(bank, t('กลับคลังเดอบรอยล์','Back to the de Broglie bank'))} ·
      ${link(bank + '/' + (isExit ? 'classroom-note' : 'exit-ticket-revision'), isExit ? 'Classroom Note' : 'Exit Ticket Revision')}
      ${isExit ? ` · <a href="#${lang}-notes">Revision Notes</a> · <a href="#${lang}-recall">Knowledge Recall</a>` : ''}</nav>`;
    const header = `<header class="opening"><div class="running-head"><span>${t('ฟิสิกส์อะตอม · 19.3.1','Atomic physics · 19.3.1')}</span><span>${title}</span></div>
      <h1>${title} · ${t(...topic)}</h1><p class="identity">${t('ชื่อ','Name')} <span></span> ${t('ห้อง','Class')} <span></span></p>${nav}</header>`;
    const sections = isExit
      ? `<div id="${lang}-problems" data-print-zone="problem">${reading(kit)}${practice(kit)}${exams(kit)}</div>
         <div id="${lang}-notes" data-print-zone="learning"><h2>${t('Revision Notes · Classroom Note ฉบับเฉลย','Revision Notes · Worked Classroom Note')}</h2>${classroom(toolkit(lang, true))}</div>
         <div id="${lang}-recall" data-print-zone="recall">${recall(kit)}</div>`
      : classroom(kit);
    return `<div lang="${lang}" data-content-lang="${lang}"${lang === 'en' ? ' hidden' : ''}>${header}${sections}</div>`;
  }).join('\n');
  return `<!doctype html>
<html lang="th" data-learning-html data-learning-sheet="1" data-sheet-answer-toolbar="window" data-print-blank-sizing="preset"
  data-print-page-style="paired-worksheet" data-print-section="19.3.1"
  data-print-subject-th="ฟิสิกส์ ม.6" data-print-subject-en="Grade 12 Physics"
  data-print-chapter-th="ฟิสิกส์อะตอม" data-print-chapter-en="Atomic physics"
  data-print-topic-th="${topic[0]}" data-print-topic-en="${topic[1]}"
  data-print-work-th="${title}" data-print-work-en="${title}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} 19.3.1 · ${topic[0]} | ${topic[1]}</title>
<link rel="stylesheet" href="../../../../shared/learning-sheet.css">
<style>${styles}</style>
</head>
<body><main>${content}</main></body>
</html>
`;
}

for (const kind of ['classroom-note', 'exit-ticket-revision']) {
  writeFileSync(new URL(stem + '-' + kind + '.html', out), document(kind));
}
