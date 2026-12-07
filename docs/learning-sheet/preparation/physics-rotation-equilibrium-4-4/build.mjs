import { writeFileSync } from 'node:fs';
import { alignedMath } from '../aligned-math.mjs';
import { notes, practice, recall } from './content.mjs';
import { commonExams } from './common-exams.mjs';
import { classroomSolutions, practiceSolutions, examSolutions } from './solutions.mjs';

const folder = new URL('../../../../public/content/physics/ipst/equilibrium/', import.meta.url);
const book = 'https://drive.google.com/file/d/1uuLqtGLGlKg3mS82C_H32HzJZreBFcRb/view?usp=drivesdk';
const bank = '../../../../#physics/bank/b-1bfe06036f10224420f12230/';
const stem = '4-4-rotation-equilibrium-';
const name = ['โมเมนต์ของแรงและโมเมนต์ของแรงคู่ควบ', 'Moments and couples'];

const styles = `
body{background:#e9edf2;color:#172b3c;font:10pt/1.5 "Noto Sans Thai",Tahoma,Arial,sans-serif;margin:0}
main{box-sizing:border-box;width:min(210mm,calc(100% - 16px));margin:8px auto;padding:9mm 12mm;background:white}
[data-content-lang="en"]{display:none}
html[lang="en"] [data-content-lang="th"]{display:none}
html[lang="en"] [data-content-lang="en"]{display:block}
h1,h2,h3{color:#123f59;font-size:11pt;line-height:1.35;margin:0 0 1.4mm}
p{margin:.3em 0 .6em}
.lesson,.opening{margin:0 0 4mm}
.heading,.identity{display:flex;gap:1em;flex-wrap:wrap;font-size:8pt;margin-bottom:2mm}
.heading{justify-content:space-between;border-bottom:.65pt solid #6b8798;padding-bottom:2mm;margin-bottom:3mm}
.document-type{margin-top:1mm;font-weight:700;color:#345a6d}
.identity span{display:inline-block;border-bottom:.4pt solid #8296a5;width:min(42vw,90mm)}
.identity span:last-child{width:20mm}
a{color:#204f75}
.formula{border:1px solid #8296a5;padding:1.5mm 3mm;margin:2mm 0}
figcaption,.source,.check{font-size:9pt}
figure{margin:2mm 0}
figure svg,figure img{display:block;width:min(100%,100mm);height:auto}
figure.exam img{width:min(100%,145mm)}
svg text{font:13px Arial,sans-serif;fill:#172b3c}
table{border-collapse:collapse;width:100%;margin:2mm 0}
td,th{padding:1mm;border:1px solid #b5c2cc;text-align:left}
th{background:#edf2f6}
.observation tbody th{font-weight:400;width:46%;background:white}
.observation [data-sheet-slot]{margin:0}
.observation-line{display:block;min-height:1.3em;border-bottom:.55pt solid #8296a5}
.cloze h3{margin-top:1.3mm;margin-bottom:.8mm}
.cloze p{margin-top:2mm}
.cloze-bank{display:grid;gap:.72mm 1.4mm;margin:0 0 1.4mm;padding:0;list-style:none}
.cloze-words{grid-template-columns:repeat(4,minmax(0,1fr))}
.cloze-sentences{grid-template-columns:repeat(2,minmax(0,1fr))}
.cloze-bank li{border:.45pt solid #b4c4ce;padding:.6mm 1.3mm;overflow-wrap:anywhere}
.cloze-code,.cloze-gap small{font-size:7.5pt;color:#527083;margin-inline-end:1mm}
.cloze-gap{display:inline-block;min-width:23mm;max-width:100%;box-sizing:border-box;padding:0 1mm;border-bottom:.65pt solid #6c8899;margin:0 .4mm;vertical-align:baseline}
.cloze-gap-wide{display:block;min-height:7mm}
.cloze-blank{display:none}
html[data-hub-sheet-ready] .cloze-reveal:has([data-hub-sheet-open="false"]) .cloze-blank,
html[data-sheet-print-edition="blank"] .cloze-blank{display:block}
.cloze-reveal [data-hub-sheet-open="false"] > [data-sheet-answer],
html[data-sheet-print-edition="blank"] .cloze-reveal > [data-sheet-slot]{display:none}
.cloze-reveal [data-sheet-slot]{margin:0}
html[data-hub-sheet-ready] .cloze-reveal [data-sheet-slot]{grid-template-columns:minmax(0,1fr);grid-template-areas:"answer" "toggle"}
.cloze-reveal [data-hub-sheet-control]{justify-self:end}
.cloze-reveal [data-sheet-answer] > p:first-child{margin-top:2mm}
.choices{margin:.25em 0 .6em;padding-inline-start:2em}
.check{color:#364e5e;display:none}
html[data-hub-print-snapshot] .check{display:block}
.solution{margin:2mm 0}
.solution p{margin:.4em 0}
.worked-equations{overflow-x:auto;margin:1mm 0 2mm}
.worked-equations [data-hub-math="display"]{text-align:left;margin:.2em 0;padding:.1em 0}
.proof-step figure{max-width:65mm}
.proof-step{margin:2mm 0 3mm}
.formula span{display:inline-block;margin-inline-start:.4em}
@media(max-width:560px){
  main{padding:4mm}
  html:not([data-hub-print-snapshot]) .cloze-words{grid-template-columns:repeat(2,minmax(0,1fr))}
  html:not([data-hub-print-snapshot]) .cloze-sentences{grid-template-columns:minmax(0,1fr)}
}
html[data-hub-print-snapshot] body{background:white}
html[data-hub-print-snapshot] main{width:auto;margin:0;padding:0}
html[data-hub-print-snapshot] .heading{display:none}
`;

const figures = {
  arm: `<path d="M32 106H192" fill="none" stroke="#516778" stroke-width="2"/>
<path d="M192 106H246" fill="none" stroke="#516778" stroke-dasharray="3 3"/>
<path d="M192 106L249 73M192 106L57 184" fill="none" stroke="#235c83" stroke-width="2" stroke-dasharray="4 3"/>
<path d="M32 106L72 175M67 166L76 161L81 170" fill="none" stroke="#9a5a24" stroke-width="1.5"/>
<path d="M218 106A26 26 0 0 0 214.5 93" fill="none" stroke="#9a5a24" stroke-width="1.5"/>
<path d="M192 106L240 78M240 78L228 80M240 78L232 87" fill="none" stroke="#235c83" stroke-width="2"/>
<circle cx="32" cy="106" r="4" fill="#172b3c"/><text x="22" y="98">O</text><text x="185" y="124">P</text>
<text x="107" y="99">r</text><text x="41" y="148">ℓ</text>
<text x="246" y="76">F</text><text x="222" y="98">θ = 30°</text>`,
  couple: `<path d="M54 100H276M54 36V156M276 36V156" fill="none" stroke="#667d90" stroke-width="1.5"/>
<path d="M54 100V42L48 51M54 42L60 51M276 100V150L270 141M276 150L282 141" fill="none" stroke="#235c83" stroke-width="2"/>
<path d="M54 76H276M54 72V80M135 72V80M276 72V80M54 166H276M54 162V170M276 162V170" fill="none" stroke="#667d90"/>
<circle cx="135" cy="100" r="3" fill="#172b3c"/><text x="47" y="116">A</text><text x="128" y="116">O</text><text x="269" y="116">B</text>
<text x="40" y="31">F</text><text x="285" y="147">F</text><text x="88" y="71">ℓ₁</text><text x="191" y="71">ℓ₂</text><text x="163" y="184">d</text>`,
  'couple-outside': `<path d="M35 104H268M106 37V142M268 37V142" fill="none" stroke="#667d90" stroke-width="1.5"/>
<path d="M106 104V46L100 54M106 46L112 54M268 104V151L262 143M268 151L274 143" fill="none" stroke="#235c83" stroke-width="2"/>
<path d="M35 24H106M106 24H268M35 20V28M106 20V28M268 20V28" fill="none" stroke="#667d90"/>
<circle cx="35" cy="104" r="3" fill="#172b3c"/><text x="30" y="122">P</text><text x="101" y="122">A</text><text x="257" y="122">B</text>
<text x="67" y="19">s</text><text x="180" y="19">d</text><text x="116" y="55">F</text><text x="278" y="148">F</text>`,
  beam: `<path d="M35 96H291M99 98L87 120H111Z" stroke="#667d90" fill="none" stroke-width="2"/>
<path d="M35 43V91L30 82M35 91L40 82M99 43V91L94 82M99 91L104 82M291 43V91L286 82M291 91L296 82" stroke="#235c83" fill="none" stroke-width="2"/>
<text x="23" y="33">14 N</text><text x="87" y="33">25 N</text><text x="280" y="33">8 N</text>
<text x="31" y="115">P</text><text x="94" y="136">O</text><text x="286" y="115">Q</text>
<text x="46" y="152">0.20 m</text><text x="172" y="152">0.60 m</text>`,
};

const figure = (key, caption) => `<figure><svg viewBox="0 0 330 192" role="img" aria-label="${caption}">${figures[key]}</svg><figcaption>${caption}</figcaption></figure>`;
const paragraph = value => `<p>${value}</p>`;
function workedSolution(t, steps) {
  return steps.map(([intro, rows, conclusion]) => `<div class="solution" data-print-keep>${paragraph(t(...intro))}${alignedMath(rows)}${conclusion ? paragraph(t(...conclusion)) : ''}</div>`).join('');
}
const heading = (title, body, split = false) => `<section class="lesson"${split ? '' : ' data-print-keep-blank'}><h2>${title}</h2>${body}</section>`;
const slot = (id, answer, height = 22, placeholder = '') => `<div data-sheet-slot="${id}" data-sheet-size="small" data-sheet-layout="block" data-sheet-label-th="เปิดเฉลย" data-sheet-label-en="Reveal answer" style="--sheet-print-height:${height}mm"><div data-sheet-answer>${answer}</div>${placeholder ? `<div data-sheet-placeholder>${placeholder}</div>` : ''}</div>`;
const formula = (tex, number) => `<p class="formula">\\(${tex}\\) <span>(${number})</span></p>`;
const source = (url, label) => `<p class="source"><a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a></p>`;
const choices = entries => `<ol class="choices">${entries.map(x => `<li>${x}</li>`).join('')}</ol>`;

function observations(t, worked) {
  const rows = [
    ['door-position',
      ['ผลักใกล้หรือไกลบานพับแล้วประตูเริ่มหมุนง่ายกว่า? ให้แรงตั้งฉากกับบานทั้งสองครั้ง',
        'Which makes the door start turning more easily, a push near or far from the hinge? Push perpendicular to the door in both cases.'],
      ['ผลักไกลบานพับแล้วประตูเริ่มหมุนง่ายกว่า', 'A push farther from the hinge makes the door start turning more easily.']],
    ['door-direction',
      ['ที่จุดเดิม ผลักตั้งฉากกับบานหรือผลักเอียงแล้วประตูเริ่มหมุนง่ายกว่า? ใช้แรงขนาดใกล้เคียงกัน',
        'At the same point and with similar force, does a perpendicular or angled push start the door turning more easily?'],
      ['ผลักตั้งฉากกับบานแล้วประตูเริ่มหมุนง่ายกว่า', 'The perpendicular push makes the door start turning more easily.']],
    ['beam-weight',
      ['เมื่อเพิ่มน้ำหนักตุ้มขวา ต้องเลื่อนตุ้มขวาเข้าหาหรือออกจากจุดรองรับเพื่อให้คานกลับมาอยู่ระดับ?',
        'After increasing the right-hand weight, must it move toward or away from the support to level the beam again?'],
      ['เลื่อนตุ้มขวาเข้าหาจุดรองรับ', 'Move the right-hand weight toward the support.']],
  ];
  const body = rows.map(([id, question, answer]) => {
    const expected = `<strong>${t(...answer)}</strong>`;
    const response = worked ? expected : slot(`observation-${id}`, expected, 10, '<span class="observation-line"></span>');
    return `<tr><th scope="row">${t(...question)}</th><td>${response}</td></tr>`;
  }).join('');
  return paragraph(t('ทดลองทีละแถว แล้วเขียนสิ่งที่สังเกตได้หนึ่งประโยคในช่องด้านขวา',
    'Try each row in turn and write one sentence about what you observe in the right-hand cell.'))
    + `<table class="observation"><thead><tr><th scope="col">${t('สิ่งที่ทดลองเปรียบเทียบ', 'What to compare')}</th><th scope="col">${t('ผลที่สังเกตได้', 'What you observe')}</th></tr></thead><tbody>${body}</tbody></table>`;
}

function classroom(t, worked) {
  const examples = ['arm', 'balance', 'two-couples', 'supports'];
  return notes.map(([id, th, en, contextTh, contextEn, promptTh, promptEn, answerTh, answerEn], i) => {
    const example = examples.indexOf(id) + 1;
    const definition = {
      arm: t('O คือจุดหมุน P คือจุดออกแรง และ F คือขนาดของแรง ระยะ r วัดจาก O ถึง P ส่วนแขนโมเมนต์ ℓ วัดตั้งฉากจาก O ถึงแนวแรง มุม θ วัดจากทิศ O ไป P ถึงทิศของแรง',
        'O is the pivot, P is the point of application and F is the force magnitude. The distance r is measured from O to P. The moment arm ℓ is the perpendicular distance from O to the line of action. The angle θ is measured between the direction from O to P and the force direction.'),
      couple: t('ในรูป F คือขนาดของแรงแต่ละแรง ℓ₁ และ ℓ₂ คือระยะตั้งฉากจาก O ถึงแนวแรงที่ A และ B ตามลำดับ ส่วน d คือระยะตั้งฉากระหว่างแนวแรงทั้งสอง',
        'In the diagram, F is the magnitude of each force. The distances ℓ₁ and ℓ₂ are the perpendicular distances from O to the force lines at A and B, respectively. The distance d is the perpendicular separation between the force lines.'),
    }[id];

    const result = classroomSolutions[id] && id !== 'couple'
      ? workedSolution(t, classroomSolutions[id])
      : paragraph(t(answerTh, answerEn));
    const table = id === 'door' ? observations(t, worked) : '';
    const diagram = id === 'arm' ? figure('arm', t('แรงเอียงที่จุด P', 'An oblique force at P'))
      : id === 'couple' ? figure('couple', t('แรงคู่ควบรอบจุด O', 'A couple about O')) : '';
    const equations = {
      arm: formula('M=F\\ell', 1) + formula('M=Fr\\sin\\theta', 2),
      balance: formula('\\sum M=0', 3),
      couple: formula('M_c=Fd', 4),
      supports: formula('\\sum F_y=0', 5),
    }[id] ?? '';
    const answer = id === 'couple'
      ? coupleProof(t, worked, equations)
      : worked ? result + equations : slot(id, result + equations, 25);
    const content = (definition ? paragraph(definition) : '') + paragraph(t(contextTh, contextEn))
      + diagram + table + paragraph(t(promptTh, promptEn)) + answer;
    return heading(example ? `${i + 1}. ${t('ตัวอย่างพาทำ', 'Worked example')} ${example} · ${t(th, en)}` : `${i + 1}. ${t(th, en)}`, content, id === 'couple');
  }).join('') + source(book, t('อ่านต่อ · สสวท. ฟิสิกส์ ม.4 เล่ม 2 หัวข้อ 4.4 หน้า 25–40', 'IPST Physics Book 2, section 4.4, printed pp. 25–40'));
}

function coupleProof(t, worked, summary) {
  const labels = [
    t('รอบ O · จุดอยู่ระหว่างแนวแรง', 'About O · between the lines of action'),
    t('รอบ A · จุดอยู่บนแนวแรง', 'About A · on one line of action'),
    t('รอบ P · จุดอยู่นอกแนวแรงทั้งสอง', 'About P · outside both lines of action'),
  ];
  return classroomSolutions.couple.map((step, index) => {
    const last = index === 2;
    const diagram = last ? figure('couple-outside', t('จุดอ้างอิง P อยู่ทางซ้ายของแนวแรงทั้งสอง', 'Reference point P lies to the left of both force lines')) : '';
    const result = workedSolution(t, [step]) + (last ? summary : '');
    return `<div class="proof-step" data-print-keep><h3>${labels[index]}</h3>${diagram}${worked ? result : slot(`couple-${index + 1}`, result, index === 1 ? 16 : 26)}</div>`;
  }).join('');
}

function reading(t) {
  const words = [
    t('แรงลัพธ์', 'resultant force'), t('แนวแรง', 'line of action'),
    t('มวลรวม', 'total mass'), t('ระยะตั้งฉาก', 'perpendicular distance'),
    t('แรงคู่ควบ', 'couple'), t('ระยะตามแนวแรง', 'distance along the line of action'),
    t('จุดหมุน', 'pivot'), t('โมเมนต์ของแรง', 'moment of a force'),
  ];
  const sentences = [
    t('แรงลัพธ์เป็นศูนย์ แต่โมเมนต์รวมมีค่า', 'The resultant force is zero, while the net moment is nonzero.'),
    t('แรงทั้งสองข้างของคานต้องมีขนาดเท่ากัน', 'The forces on both sides of the beam must have equal magnitudes.'),
    t('โมเมนต์ตามเข็มและทวนเข็มมีขนาดเท่ากัน', 'Clockwise and anticlockwise moments have equal magnitudes.'),
    t('โมเมนต์ของแรงแต่ละแรงเป็นศูนย์', 'The moment of each force is zero.'),
  ];
  const answers = ['W07', 'W04', 'W02', 'W08', 'S03', 'W05', 'S01'];
  const story = [
    t('เมื่อผลักประตู บานพับทำหน้าที่เป็น {1} ถ้าเปลี่ยนตำแหน่งหรือทิศที่ผลัก ให้เปรียบเทียบ {2} จากจุดนั้นไปถึง {3} ผลของแรงที่บอกแนวโน้มการหมุนเรียกว่า {4}',
      'When you push a door, the hinge acts as the {1}. If you change where or in which direction you push, compare the {2} from the hinge to the {3}. The turning effect of the force is called the {4}.'),
    t('ในกิจกรรมคาน เมื่อแขวนตุ้มสองข้างแล้วเลื่อนตุ้มขวาจนคานกลับมาอยู่ระดับ โมเมนต์รอบจุดรองรับสัมพันธ์กันอย่างไร? {5}',
      'In the beam activity, weights hang on both sides and the beam returns to level after the right-hand weight is moved. How do the moments about the support compare? {5}'),
    t('เมื่อใช้สองมือออกแรงขนาดเท่ากันในทิศตรงข้ามบนพวงมาลัย โดยแนวแรงขนานและแยกจากกัน แรงสองแรงนี้เรียกว่า {6} เมื่อพิจารณาแรงสองแรงนี้ แรงลัพธ์และโมเมนต์รวมเป็นอย่างไร? {7}',
      'If both hands exert equal and opposite forces on a steering wheel along distinct parallel lines, the two forces form a {6}. Considering these two forces, what are their resultant force and net moment? {7}'),
  ];
  const code = (prefix, i) => prefix + String(i + 1).padStart(2, '0');
  const bank = (label, prefix, className, items) => `<h3>${label}</h3><ul class="cloze-bank ${className}">${items.map((item, i) => `<li><span class="cloze-code">${code(prefix, i)}</span>${item}</li>`).join('')}</ul>`;
  const passage = revealed => story.map(line => paragraph(line.replace(/\{(\d+)\}/g, (_, number) => {
    const key = answers[Number(number) - 1];
    const sentence = key.startsWith('S');
    const answer = (sentence ? sentences : words)[Number(key.slice(1)) - 1];
    const label = t(`ช่องเติมคำ A${number}`, `Blank A${number}`);
    return `<span class="cloze-gap${sentence ? ' cloze-gap-wide' : ''}" aria-label="${label}"><small>A${number}</small>${revealed ? `<strong>${answer}</strong>` : ''}</span>`;
  }))).join('');
  return `<section class="lesson cloze" data-print-keep-blank><h2>${t('บทความเติมคำ A · ประตู คาน และพวงมาลัย', 'Cloze passage A · Door, beam and steering wheel')}</h2>`
    + paragraph(t('เลือกคำหรือประโยคจากคลังด้านบน เติมให้บทความสมบูรณ์ มีตัวลวง',
      'Choose a word or sentence from the banks above to complete each blank. Some choices are distractors.'))
    + bank('Word Bank', 'W', 'cloze-words', words)
    + bank('Sentence Bank', 'S', 'cloze-sentences', sentences)
    + `<div class="cloze-reveal"><div class="cloze-blank">${passage(false)}</div>${slot('cloze', passage(true), 7)}</div></section>`;
}

function exercises(t) {
  return practice.map(([th, en, checkTh, checkEn], i) => {
    const diagram = i === 2 ? figure('beam', t('แท่ง P–O–Q', 'Bar P–O–Q'))
      : i === 5 ? figure('couple', t('แรงคู่ควบ A–O–B', 'Couple A–O–B')) : '';
    const id = `practice-${i + 1}`;
    const check = t('ตรวจคำตอบ', 'Check Answer');
    const shortAnswer = t(checkTh, checkEn);
    const checkOnScreen = `<div data-no-print>${slot(`check-${id}`, paragraph(shortAnswer), 5, check)}</div>`;
    return heading(t(`ข้อฝึก ${i + 1}`, `Practice ${i + 1}`),
      paragraph(t(th, en)) + diagram + checkOnScreen + `<p class="check">${check} · ${shortAnswer}</p>`
      + slot(id, workedSolution(t, practiceSolutions[i]), 24));
  }).join('');
}

function exams(t) {
  const item67 = heading(t('A-Level 2567 · ข้อ 9 · ฉบับรวบรวม', 'A-Level 2567 · Question 9 · Reconstructed copy'),
    paragraph(t('9. แท่งไม้ยาว 20 cm วางตามแนวระดับ เชือกผูกกึ่งกลางไม้ที่ระยะ x = 10 cm แล้วแขวนกับเพดาน เมื่อออกแรงลง 5 N ที่ x = 0 cm ออกแรงลง 3 N ที่ x = 4 cm ต้องออกแรง 8 N ที่ตำแหน่ง x เท่ากับเท่าใดแท่งไม้จึงไม่หมุน (A-Level#67)',
      '9. A 20 cm wooden bar is horizontal and is suspended from the ceiling by a string tied to its midpoint at x = 10 cm. Downward forces of 5 N and 3 N act at x = 0 cm and x = 4 cm. At what position x must an 8 N force act so that the bar does not rotate? (A-Level#67)'))
    + choices(['8.5 cm', '12.5 cm', '15.0 cm', '18.5 cm', '20.0 cm'])
    + slot('exam-67-9', workedSolution(t, examSolutions['67-9']), 24)
    + source('https://drive.google.com/file/d/15--h0epmi6Xpz-OndCPlf6sTXAIBjH5e/view', t('ฉบับรวบรวมที่ครูส่ง · PDF หน้า 10', 'Teacher-supplied reconstruction, PDF p. 10'))
    + source('https://www.physicsfarm.org/wp-content/uploads/2025/09/A-level-67-part-1-2.pdf#page=5', t('ภาพทิศแรงจากฟิสิกส์ฟาร์ม · ลำดับตัวเลือกต่างกัน', 'Physics Farm diagram for force direction, with different choice order')));
  const item68 = heading(t('A-Level 2568 · ชุด 1 ข้อ 5', 'A-Level 2568 · Set 1, Question 5'),
    paragraph(t('ไม้เมตรสม่ำเสมอมวล 0.20 กิโลกรัม ถูกตรึงที่ตำแหน่ง 40 เซนติเมตร และแขวนวัตถุมวล 0.30 กิโลกรัม ที่ตำแหน่ง 80 เซนติเมตร ของไม้เมตร',
      'A uniform metre rule of mass 0.20 kg is fixed at the 40 cm mark. An object of mass 0.30 kg is hung at its 80 cm mark.'))
    + paragraph(t('<strong>คำถาม</strong> ถ้าไม่ต้องการให้ไม้เมตรนี้หมุน จะต้องแขวนวัตถุมวลกี่กิโลกรัม ที่ตำแหน่ง 20 เซนติเมตร ของไม้เมตร',
      '<strong>Question</strong> What mass in kilograms must be hung at the 20 cm mark so that the rule does not rotate?'))
    + choices(['0.30', '0.40', '0.50', '0.60', '0.70'])
    + slot('exam-68-5', workedSolution(t, examSolutions['68-5']), 24)
    + source('https://assets.mytcas.com/68/answer/tcas68-phy-a-level.pdf#page=6', t('ข้อสอบ ทปอ. หน้า 6', 'Official question, p. 6'))
    + source('https://assets.mytcas.com/68/alevel/alevel-answers.pdf#page=4', t('เฉลย ทปอ. หน้า 4', 'Official key, p. 4')));
  const item66 = `<section class="lesson" data-print-keep><h2>${t('A-Level 2566 · ข้อ 4 · เสถียรภาพ (ต่อยอด)', 'A-Level 2566 · Question 4 · Stability (extension)')}</h2>`
    + paragraph(t('4. นำภาชนะทรงกระบอกมวลน้อยมาก A B และ C ที่ทำมาจากวัสดุชนิดเดียวกัน ใส่น้ำในปริมาณต่าง ๆ โดยน้ำในภาชนะ A และ C มีระดับความสูงเท่ากัน จากนั้นปิดฝาและวางภาชนะทั้ง 3 ใบบนแผ่นไม้ที่มีความฝืดเพื่อไม่ให้ภาชนะไถล และมีก้านสำหรับปรับมุมเอียง',
      '4. Three cylinders of negligible mass, A, B and C, made of the same material are filled with different amounts of water. The water levels in A and C are equal. The sealed containers are placed on a rough board that prevents sliding and can be tilted using a handle.'))
    + paragraph(t('เมื่อหมุนก้านหมุนจนแผ่นไม้เอียงมากขึ้น พบว่า ภาชนะที่ล้มลงจากก่อนไปหลังเรียงลำดับได้ดังนี้ ภาชนะ B ภาชนะ A ภาชนะ C',
      'As the board is tilted increasingly, the containers topple in the order B, A, C.'))
    + paragraph(t('จากข้อมูล ระดับน้ำและขนาดของภาชนะทั้ง 3 ใบ ที่เป็นไปได้เป็นดังข้อใด',
      'Which arrangement of water levels and container sizes fits these observations?'))
    + `<figure class="exam"><img src="assets/4-4/alevel-2566-q04-figures.jpg" alt="${t('ตัวเลือกภาพ 1–5 จากข้อสอบต้นฉบับ', 'Five original answer diagrams, labelled 1 to 5')}" width="1200" height="973">${t('<figcaption>ภาพตัวเลือกจากข้อสอบต้นฉบับ</figcaption>', '<figcaption>Original answer diagrams. The Thai labels indicate direction of rotation.</figcaption>')}</figure></section>`
    + `<div class="lesson" data-print-keep>${slot('exam-66-4', paragraph(t('ตัวเลือก 1 · B น้ำสูงและฐานแคบจึงล้มก่อน A กับ C มีระดับน้ำเท่ากัน แต่ C ฐานกว้างกว่า จึงล้มหลัง A',
      'Option 1 · B has a higher water level and a narrow base, so it topples first. A and C have equal water levels, but C has the wider base and topples after A.')), 14)}${source('https://drive.google.com/file/d/1klOoO0dTF6VVRrIFvI5816PB-SR99GwE/view', t('ต้นฉบับในแฟ้ม · หน้าพิมพ์ 10', 'Teacher-supplied original scan, printed p. 10'))}</div>`;
  const common = commonExams.map(item =>
    heading(t(...item.title), paragraph(t(...item.beforeFigure))
      + `<figure class="exam"><img src="assets/4-4/${item.file}" alt="${t(...item.caption)}"><figcaption>${t(...item.caption)}</figcaption></figure>`
      + (item.afterFigure ? paragraph(t(...item.afterFigure)) : '')
      + choices(item.choices.map(choice => t(...choice)))
      + slot('exam-common-' + item.key, workedSolution(t, examSolutions[item.key]), 28)
      + source(item.url, t('ข้อสอบต้นฉบับ · หน้าพิมพ์ ' + item.page, 'Original scan, printed p. ' + item.page))));
  return item67 + item68 + common.join('') + item66;
}

function document(kind) {
  const isExit = kind === 'exit-ticket-revision';
  const label = isExit ? 'Exit Ticket Revision' : 'Classroom Note';
  const other = isExit ? 'classroom-note' : 'exit-ticket-revision';
  const otherLabel = isExit ? 'Classroom Note' : 'Exit Ticket Revision';
  const body = ['th', 'en'].map((lang, index) => {
    const t = (th, en) => index === 0 ? th : en;
    const zone = (id, role, body) => `<div id="${lang}-${id}" data-print-zone="${role}">${body}</div>`;
    const header = `<header class="opening"><div class="heading" data-no-print><span>${t('ฟิสิกส์ ม.4','Grade 10 Physics')} · 4.4</span><span>${label}</span></div><h1>4.4 ${name[index]}</h1><p class="identity">${t('ชื่อ','Name')} <span></span> ${t('ห้อง','Class')} <span></span></p><p class="document-type">${label}</p><nav data-no-print><a href="${bank + other}">${otherLabel}</a>${isExit ? ` · <a href="#${lang}-revision">Revision Notes</a> · <a href="#${lang}-recall">Knowledge Recall</a>` : ''}</nav></header>`;
    const sections = isExit ? zone('practice', 'problem', reading(t) + exercises(t) + exams(t))
      + zone('revision', 'learning', '<h2>Revision Notes</h2>' + classroom(t, true))
      + zone('recall', 'recall', '<h2>Knowledge Recall</h2>' + recall.map(([th, en, answerTh, answerEn], i) =>
        heading(`${i + 1}. ${t(th, en)}`, slot(`recall-${i + 1}`, paragraph(t(answerTh, answerEn)), 13))).join(''))
      : classroom(t, false);
    return `<div data-content-lang="${lang}" lang="${lang}">${header}${sections}</div>`;
  }).join('\n');
  return `<!doctype html>
<html lang="th" data-learning-html data-learning-sheet="1" data-sheet-answer-toolbar="window" data-print-blank-sizing="preset" data-print-page-style="paired-worksheet"
  data-print-section="4.4" data-print-subject-th="ฟิสิกส์ ม.4" data-print-subject-en="Grade 10 Physics"
  data-print-chapter-th="สมดุลกล" data-print-chapter-en="Mechanical equilibrium"
  data-print-topic-th="${name[0]}" data-print-topic-en="${name[1]}" data-print-work-th="${label}" data-print-work-en="${label}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${label} · 4.4 ${name[0]} | ${name[1]}</title><link rel="stylesheet" href="../../../../shared/learning-sheet.css"><style>${styles}</style></head>
<body><main>${body}</main></body>
</html>
`;
}

for (const kind of ['classroom-note', 'exit-ticket-revision']) {
  writeFileSync(new URL(stem + kind + '.html', folder), document(kind));
}
