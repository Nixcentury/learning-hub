import {mirrorExample,examples,geometryExample} from './quiz-grid-examples.js';
import {mirrorGeometry} from './quiz-grid-geometry.js';
import {gridDrawing,mountGrid} from './quiz-grid-view.js';
import {readQuizContent} from './quiz-content-adapter.js';
import {isCorrectAnswer} from './quiz-question-model.js';

const el=id=>document.getElementById(id);
const settings=el('settings'), fields=settings.elements;
for (const [kind,[th,en]] of Object.entries(examples)) fields.example.add(new Option(th+' · '+en,kind));
let mode='try', answer={}, q;
const key=()=>Object.fromEntries(q.grid.tools.map(t=>[t.id,t.answer]));
function render() {
  const lang=el('lang').value, both=lang==='both', language=both ? 'th' : lang;
  const text=node=>both ? node.dataset.th+' / '+node.dataset.en : node.dataset[language];
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',String(mode===b.dataset.mode));
  el('check').hidden=mode!=='try';
  el('score').textContent='';
  el('prompt').textContent=text(q.prompt);
  el('solution').textContent=mode==='key' ? text(q.solution) : '';
  if (mode==='try') {
    mountGrid(el('board'),{question:q,value:answer,language,bilingual:both,canEdit:()=>true,
      onChange(next){answer=next; el('score').textContent='';}});
  } else el('board').replaceChildren(gridDrawing(q.grid,mode==='key' ? key() : {},language,both));
}
function rebuild() {
  const optics=fields.example.value==='mirror';
  const flat=fields.kind.value==='plane';
  for (const field of ['kind','facing','height','pole','offset','axis']) fields[field].disabled=!optics;
  for (const input of [fields.radius,fields.showCenter,fields.showFocus]) input.disabled=!optics || flat;
  fields.pole.min=flat ? 10 : Math.max(10,+fields.radius.value+1);
  const config={};
  for (const input of settings.querySelectorAll('[name]')) {
    config[input.name]=input.type==='checkbox' ? input.checked :
      (input.type==='range' || input.name==='scale') ? +input.value : input.value;
  }
  for (const field of ['radius','height','offset']) el('value-'+field).textContent=config[field]*config.scale+' cm';
  const html=optics ? mirrorExample(config) : geometryExample(config.example,config.scale,config.style);
  const root=new DOMParser().parseFromString(html,'text/html').querySelector('[data-learning-activity-content]');
  const {questions,errors}=readQuizContent(root);
  if (errors.length) throw Error(errors.join(' '));
  q=questions[0];
  if (optics) {
    const mirror=q.grid.fixed.find(obj=>obj.name==='m');
    const {points}=mirrorGeometry(mirror);
    el('position').textContent='('+points.P.join(', ')+')';
    el('info').textContent='จุด B บนผิวกระจก ('+points[1].join(', ')+')'+(flat ? '' :
      ' · R = '+config.radius+' ช่อง · ระยะโฟกัสโดยประมาณ '+config.radius*config.scale/2+' cm');
  } else el('info').textContent=config.example==='image'
    ? 'จุดยึดอยู่ที่ตาปลา ภาพกว้าง 4 ช่อง สูง 2 ช่อง หากย้ายไฟล์ให้แก้เส้นทาง grid-fish.svg ด้วย'
    : 'เลือกจุดตามลำดับในโจทย์ ใช้ปุ่มย้อนกลับเพื่อลบจุดล่าสุด';
  el('source').value=html;
  el('copy').textContent='คัดลอก HTML';
  answer={};
  render();
}
settings.oninput=rebuild;
settings.onreset=()=>requestAnimationFrame(rebuild);
el('lang').onchange=render;
for (const button of document.querySelectorAll('[data-mode]')) button.onclick=()=>{mode=button.dataset.mode;render();};
el('check').onclick=()=>{el('score').textContent=isCorrectAnswer(q,answer) ? 'ถูกครบ · 1/1' : 'ยังไม่ถูกครบ · 0/1';};
el('print').onclick=()=>window.print();
el('copy').onclick=async()=>{
  try { await navigator.clipboard.writeText(el('source').value); el('copy').textContent='คัดลอกแล้ว'; }
  catch { el('source').select(); el('copy').textContent='เลือกโค้ดไว้แล้ว กดคัดลอกได้เลย'; }
};
rebuild();
