import {gridPaperOptions,paperBoards} from './quiz-grid-paper.js';
import {lensExample,figureExample} from './quiz-grid-lens-examples.js';
import {mirrorExample,examples,geometryExample} from './quiz-grid-examples.js?v=lenses1';
import {mirrorGeometry} from './quiz-grid-geometry.js?v=lenses1';
import {gridDrawing,mountGrid} from './quiz-grid-view.js?v=lenses1';
import {readQuizContent} from './quiz-content-adapter.js?v=lenses1';
import {isCorrectAnswer} from './quiz-question-model.js?v=lenses1';

const el=id=>document.getElementById(id);
const settings=el('settings'), fields=settings.elements;
for (const [kind,[th,en]] of Object.entries(examples)) fields.example.add(new Option(th+' · '+en,kind));
let mode='try', answer={}, q;
const key=()=>Object.fromEntries(q.grid.tools.map(t=>[t.id,t.answer]));
const paperLabel=(th,en)=>el('lang').value==='both' ? th+' / '+en : el('lang').value==='en' ? en : th;
const printOptions=gridPaperOptions(document.querySelector('[data-grid-options]'),paperLabel);
window.addEventListener('beforeprint',()=>{
  if (!q) return;
  const lang=el('lang').value;
  const drawing=mode==='key' ? key() : mode==='try' ? answer : {};
  const svg=gridDrawing(q.grid,drawing,lang==='en'?'en':'th',lang==='both');
  el('board-paper').replaceChildren(...paperBoards(svg,q.grid,printOptions.options(),paperLabel));
  el('board-paper').classList.add('ready');
});
window.addEventListener('afterprint',()=>{
  el('board-paper').replaceChildren();
  el('board-paper').classList.remove('ready');
});
function render() {
  printOptions.update([q.grid]);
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
  const lens=fields.example.value==='lens', figure=fields.example.value==='figure';
  const material=fields.mode.value==='material';
  for (const field of ['shape','mode','thickness','aperture','centre','distance','objectHeight','marks','twice']) fields[field].disabled=!lens;
  fields.focus.disabled=!lens || material;
  fields.index.disabled=fields.r2.disabled=!lens || !material;
  fields.r1.disabled=fields.r2.disabled || fields.shape.value.startsWith('plano-');
  fields.icon.disabled=!lens && !figure;
  for (const option of fields.icon.options) {
    option.hidden=lens ? ['eye','screen'].includes(option.value) : option.value==='arrow';
  }
  if (fields.icon.selectedOptions[0].hidden) fields.icon.value='candle';
  fields.axis.disabled=!lens && !optics;
  const flat=fields.kind.value==='plane';
  for (const field of ['kind','facing','height','pole','offset']) fields[field].disabled=!optics;
  for (const input of [fields.radius,fields.showCenter,fields.showFocus]) input.disabled=!optics || flat;
  fields.pole.min=flat ? 10 : Math.max(10,+fields.radius.value+1);
  const config={};
  for (const input of settings.querySelectorAll('[name]')) {
    config[input.name]=input.type==='checkbox' ? input.checked :
      (input.type==='range' || input.name==='scale') ? +input.value : input.value;
  }
  for (const field of ['radius','height','offset']) el('value-'+field).textContent=config[field]*config.scale+' cm';
  for (const name of ['r1','r2','thickness','aperture','distance','objectHeight','focus']) {
    el('value-'+name).textContent=+(config[name]*config.scale).toFixed(3)+' cm';
  }
  el('value-centre').textContent='('+config.centre+', 8)';
  el('value-index').textContent=config.index.toFixed(2);
  const task=lens ? lensExample(config) : null;
  const html=optics ? mirrorExample(config) : lens ? task.html :
    figure ? figureExample(config.icon,config.scale,config.style) : geometryExample(config.example,config.scale,config.style);
  const root=new DOMParser().parseFromString(html,'text/html').querySelector('[data-learning-activity-content]');
  const {questions,errors}=readQuizContent(root);
  if (errors.length) throw Error(errors.join(' '));
  q=questions[0];
  el('metrics').hidden=!lens;
  if (lens) {
    const {f,v,m,infinite,centreThickness}=task.model;
    const cm=n=>+(n*config.scale).toFixed(3)+' cm';
    el('metrics').textContent='f ≈ '+cm(f)+'　·　v ≈ '+(infinite?'∞':cm(v))+
      (infinite?'　·　รังสีขนาน':'　·　m ≈ '+(+m.toFixed(3))+'　·　'+(v>0?'ภาพจริงหัวกลับ':'ภาพเสมือนหัวตั้ง'));
    el('info').textContent=(material ? 'คำนวณ f จากรัศมีและดัชนีหักเห' : 'กำหนด f เอง ผิวเลนส์เป็นภาพสัญลักษณ์')+
      ' · ความหนากลาง '+cm(centreThickness)+' · แบบจำลองเลนส์บางในอากาศใช้ระนาบ O ความหนามีผลเฉพาะรูป'+
      (!task.image ? (infinite?' · ภาพที่อนันต์':' · ภาพอยู่นอกช่วงที่วาดได้')+' จึงตรวจเฉพาะรังสี':'')+
      (q.grid.snaps.length ? ' · มีจุดเสริมสำหรับพิกัดเศษส่วนและจุดลวง':'');
  } else if (optics) {
    const mirror=q.grid.fixed.find(obj=>obj.name==='m');
    const {points}=mirrorGeometry(mirror);
    el('position').textContent='('+points.P.join(', ')+')';
    el('info').textContent='จุด B บนผิวกระจก ('+points[1].join(', ')+')'+(flat ? '' :
      ' · R = '+config.radius+' ช่อง · ระยะโฟกัสโดยประมาณ '+config.radius*config.scale/2+' cm');
  } else if (figure) el('info').textContent='ลากจากจุดล่างไปจุดบนเพื่อกำหนดตำแหน่ง ความสูง และทิศของรูป';
  else el('info').textContent=config.example==='image'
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
if (new URLSearchParams(location.search).get('example')==='lens') fields.example.value='lens';
rebuild();
