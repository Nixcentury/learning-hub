import test from "node:test";
import assert from "node:assert/strict";
import { normalizeQuestion, hasAnswer, isCorrectAnswer, isStoredAnswer } from "../public/shared/quiz-question-model.js";
import { dragAnswerSummary, placeDragItem, describeDragAnswer } from "../public/shared/quiz-drag-model.js";
import { readQuizContent } from "../public/shared/quiz-content-adapter.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseHTML } from "linkedom";
import { createContentValidator } from "./validate-activity-content.mjs";

const bilingual = text => ({ th: text, en: text });
const record = extra => ({
  id: "passage", type: "drag-drop", prompt: bilingual("Fill the passage"), solution: bilingual("Solution"), body: bilingual("Passage with two slots"),
  items: [{ id: "same", text: bilingual("Same") }, { id: "sum", text: bilingual("Sum") }, { id: "zero", text: bilingual("Zero") }],
  slots: [{ id: "a", answer: "same", label: bilingual("A") }, { id: "b", answer: "sum", label: bilingual("B") }],
  ...extra,
});
const question = normalizeQuestion(record()).question;

test("a multi-slot question earns one correct result only when all slots match", () => {
  assert.deepEqual(normalizeQuestion(record()).errors, []);
  assert.equal(hasAnswer({}), false);
  assert.equal(hasAnswer({ a: "same" }), true);
  assert.equal(isCorrectAnswer(question, {}), false);
  assert.equal(isCorrectAnswer(question, { a: "same" }), false);
  assert.equal(isCorrectAnswer(question, { a: "same", b: "zero" }), false);
  assert.equal(isCorrectAnswer(question, { b: "sum", a: "same" }), true);
  assert.deepEqual(dragAnswerSummary(question, { a: "same" }), { filled: 1, correct: 1, total: 2, complete: false });
});

test("single-use pieces move, occupied targets replace, and removal returns a piece", () => {
  const before = Object.freeze({ a: "same", b: "sum" });
  assert.deepEqual(placeDragItem(question, before, "b", "same"), { b: "same" });
  assert.deepEqual(before, { a: "same", b: "sum" });
  assert.deepEqual(placeDragItem(question, before, "a", "zero"), { a: "zero", b: "sum" });
  assert.deepEqual(placeDragItem(question, before, "b", null), { a: "same" });
  assert.equal(placeDragItem(question, before, "unknown", "same"), null);
  assert.equal(placeDragItem(question, before, "a", "unknown"), null);
});

test("reuse is opt-in and permits the same item in several slots", () => {
  const repeated = record({ reuse: "repeat", slots: [{ id: "a", answer: "same" }, { id: "b", answer: "same" }] });
  const normalized = normalizeQuestion(repeated);
  assert.deepEqual(normalized.errors, []);
  assert.deepEqual(placeDragItem(normalized.question, { a: "same" }, "b", "same"), { a: "same", b: "same" });
  assert.equal(isCorrectAnswer(normalized.question, { a: "same", b: "same" }), true);
  assert.ok(normalizeQuestion({ ...repeated, reuse: "once" }).errors.length);
});

test("restore accepts partial maps, not duplicate, unknown, nested or malformed answers", () => {
  for (const answer of [{}, { a: "same" }, { a: "zero", b: "sum" }]) assert.equal(isStoredAnswer(question, answer), true);
  for (const answer of [null, "same", [], { a: "same", b: "same" }, { a: "bad" }, { unknown: "same" }, { a: {} }, JSON.parse('{"__proto__":"same"}')]) {
    assert.equal(isStoredAnswer(question, answer), false);
    assert.equal(isCorrectAnswer(question, answer), false);
  }
});

test("IDs and limits are validated before rendering a drag question", () => {
  for (const extra of [
    { slots: [] }, { items: [] }, { reuse: "maybe" }, { body: null },
    { slots: [{ id: "a", answer: "missing" }] },
    { slots: [{ id: "a", answer: "same" }, { id: "a", answer: "sum" }] },
    { items: [{ id: "constructor", text: bilingual("bad") }] },
    { items: Array.from({ length: 81 }, (_, i) => ({ id: `item-${i}`, text: bilingual("item") })) },
  ]) assert.ok(normalizeQuestion(record(extra)).errors.length, JSON.stringify(extra));
});

test("rich text, images and formulas are content, never answer identity", () => {
  const rich = normalizeQuestion(record({ items: [
    { id: "same", text: bilingual('<p>Long <strong>paragraph</strong></p>') },
    { id: "sum", text: bilingual('<img src="meter.svg" alt="Meter">') },
  ] })).question;
  assert.equal(isCorrectAnswer(rich, { a: "same", b: "sum" }), true);
  assert.match(describeDragAnswer(question, { a: "same" }, "en"), /A: Same; B: —/);
});

test("normal sets keep mixed choice/number, while drag sets reject mixing", () => {
  const leaf = { dataset: { th: "Text", en: "Text" }, querySelector: () => null };
  const make = type => ({ dataset: { questionId: type, questionType: type, answer: type === "number" ? "1" : "a" },
    querySelector: () => leaf,
    querySelectorAll: selector => selector === "[data-choice-id]" && type === "choice" ? [{ dataset: { choiceId: "a", th: "A", en: "A" }, querySelector: () => null }, { dataset: { choiceId: "b", th: "B", en: "B" }, querySelector: () => null }] : [],
  });
  const root = { dataset: { activityKind: "quiz", activityId: "mixed" }, querySelectorAll: () => [make("choice"), make("number")] };
  assert.deepEqual(readQuizContent(root).errors, []);
  root.dataset.quizMode = "drag-drop";
  assert.match(readQuizContent(root).errors.join(" "), /separate/);
});

test("the mixed template loads, validates and grades all three types in one set", async () => {
  const url = new URL("../public/content/templates/quiz-mixed-template.html", import.meta.url);
  const source = readFileSync(url, "utf8");
  const root = parseHTML(source).document.querySelector("[data-learning-activity-content]");
  const { questions, errors } = readQuizContent(root);
  assert.deepEqual(errors, []);
  assert.deepEqual(questions.map(q => q.type), ["drag-drop", "number", "choice"]);
  assert.equal(isCorrectAnswer(questions[0], { frequency: "frequency", constant: "planck" }), true);
  assert.equal(isCorrectAnswer(questions[1], "3.3*10^{-19}"), true);
  assert.equal(isCorrectAnswer(questions[2], "b"), true);
  const validator = createContentValidator({ read: async () => source });
  await validator.validateFile(fileURLToPath(url));
  assert.deepEqual(validator.errors, []);
  root.dataset.quizMode = "standard";
  assert.match(readQuizContent(root).errors.join(" "), /separate/);
});

test("grid mirrors use directed endpoints, allow partial drafts and award a single mark", async () => {
  const {gradeHomework} = await import('../public/shared/classroom-submission-model.js');
  const url = new URL('../public/content/templates/quiz-grid-template.html', import.meta.url);
  const source = readFileSync(url, 'utf8');
  const root = parseHTML(source).document.querySelector('[data-learning-activity-content]');
  const {questions:[q], errors} = readQuizContent(root);
  assert.deepEqual(errors, []);
  const validator = createContentValidator({read:async () => source});
  await validator.validateFile(fileURLToPath(url));
  assert.deepEqual(validator.errors, []);
  assert.equal(q.type, 'grid');
  const full = { focus:'p-8-4', incident:'p-4-6-14-6', reflected:'p-14-6-8-4' };
  const partial = {focus:full.focus};
  assert.equal(isStoredAnswer(q,partial), true);
  assert.equal(isCorrectAnswer(q,partial), false);
  assert.equal(isCorrectAnswer(q,full), true);
  for (const wrong of [{focus:'p-7-4'},{reflected:'p-8-4-14-6'},{incident:'p-14-6-4-6'}]) {
    assert.equal(gradeHomework([q],{[q.id]:{...full,...wrong}}).score,0);
  }
  for (const invalid of [{bad:'p-3-4'},{focus:'p-17-4'},{focus:'p-08-4'},{focus:[]},{incident:'p-3-4-3-4'}]) {
    assert.equal(isStoredAnswer(q,invalid),false);
    assert.equal(isCorrectAnswer(q,{...full,...invalid}),false);
  }
  assert.equal(gradeHomework([q],{[q.id]:full}).score,1);
  assert.equal(gradeHomework([q],{[q.id]:full},{[q.id]:true}).score,0);
  root.querySelector('[data-grid-board]').dataset.gridTargets = '8 4; 4 6; 14 6; 7 4';
  const restricted = readQuizContent(root);
  assert.deepEqual(restricted.errors, []);
  assert.equal(isStoredAnswer(restricted.questions[0],{focus:'p-7-4'}),true);
  assert.equal(isStoredAnswer(restricted.questions[0],{focus:'p-6-4'}),false);
  root.querySelector('[data-grid-tool="focus"]').dataset.answer = '6 4';
  assert.match(readQuizContent(root).errors.join(' '),/unreachable/);
  root.querySelector('[data-grid-tool="reflected"]').dataset.gridTool = 'focus';
  assert.match(readQuizContent(root).errors.join(' '),/duplicate/);
});

test("grid segment endpoints commute but vectors are directed, including in mixed sets", async () => {
  const {encodePlacement} = await import('../public/shared/quiz-grid-model.js');
  const mixed = readFileSync(new URL('../public/content/templates/quiz-mixed-template.html', import.meta.url),'utf8');
  const root = parseHTML(mixed).document.querySelector('[data-learning-activity-content]');
  root.querySelector('[data-activity-questions]').insertAdjacentHTML('beforeend', `
    <article data-question data-question-id="draw" data-question-type="grid">
      <header data-question-prompt data-th="วาด" data-en="Draw"></header>
      <ul data-grid-board="8 6" hidden>
        <li data-grid-tool="side" data-kind="segment" data-th="ด้าน" data-en="Side" data-answer="3 4 2 1"></li>
        <li data-grid-tool="force" data-kind="vector" data-th="แรง" data-en="Force" data-answer="3 4 2 1"></li>
      </ul>
      <section data-question-solution data-th="รูป" data-en="Diagram" hidden></section>
    </article>`);
  const {questions,errors} = readQuizContent(root);
  assert.deepEqual(errors,[]);
  assert.deepEqual(questions.map(q=>q.type),['drag-drop','number','choice','grid']);
  const q=questions.at(-1);
  const values=q.grid.tools.map(t=>encodePlacement(t,[2,1,3,4]));
  assert.equal(isCorrectAnswer(q,{side:values[0],force:values[1]}),false);
  assert.equal(isCorrectAnswer(q,{side:values[0],force:'p-3-4-2-1'}),true);
});

test('the displacement authoring sample grades all four published examples', async () => {
  const {gradeHomework} = await import('../public/shared/classroom-submission-model.js');
  const url = new URL('../public/content/samples/quiz-four-types.html', import.meta.url);
  const source = readFileSync(url, 'utf8');
  const root = parseHTML(source).document.querySelector('[data-learning-activity-content]');
  const {questions, errors} = readQuizContent(root);
  assert.deepEqual(errors, []);
  const validator = createContentValidator({read:async () => source});
  await validator.validateFile(fileURLToPath(url));
  assert.deepEqual(validator.errors, []);
  assert.deepEqual(questions.map(q=>q.type), ['choice','number','drag-drop','grid']);
  const answers = {
    'walk-direction':'west',
    'walk-length':'10/2',
    'walk-quantities':{distance:'eight', magnitude:'four'},
    'walk-resultant':{resultant:'p-1-1-6-4'},
  };
  assert.equal(gradeHomework(questions,answers).score,4);
  answers['walk-resultant'] = {resultant:'p-6-4-1-1'};
  assert.equal(gradeHomework(questions,answers).score,3);
});

test('mirror templates keep surface, pole, centre and paraxial focus on one physical scale', async () => {
  const {mirrorExample}=await import('../public/shared/quiz-grid-examples.js');
  const {mirrorGeometry}=await import('../public/shared/quiz-grid-geometry.js');
  const {snapPoint}=await import('../public/shared/quiz-grid-model.js');
  const {gradeHomework}=await import('../public/shared/classroom-submission-model.js');
  const url=new URL('../public/content/samples/quiz-curved-mirror.html',import.meta.url);
  assert.equal(readFileSync(url,'utf8'),mirrorExample());
  const validator=createContentValidator({read:async()=>mirrorExample()});
  await validator.validateFile(fileURLToPath(url));
  assert.deepEqual(validator.errors,[]);
  for (const kind of ['concave','convex','plane']) for (const facing of ['left','right']) {
    for (const radius of [6,9,12,16]) for (const showFocus of [false,true]) {
      const html=mirrorExample({kind,facing,radius,showFocus,pole:17,height:10,scale:5});
      const {questions:[q],errors}=readQuizContent(parseHTML(html).document.querySelector('[data-learning-activity-content]'));
      assert.deepEqual(errors,[]);
      const m=q.grid.fixed.find(obj=>obj.name==='m');
      const {points,top,bottom}=mirrorGeometry(m);
      const [bx,by]=points[1];
      assert.equal(q.grid.scale,5);
      assert.deepEqual(snapPoint(q.grid,bx+.02,by-.04),[bx,by]);
      assert.equal(top[1]-bottom[1],10);
      if (kind==='plane') {
        assert.equal(points.F,undefined);
        assert.equal(bx,points.P[0]);
      } else {
        const sign=(kind==='concave')===(facing==='left') ? -1 : 1;
        assert.equal(points.C[0]-points.P[0],sign*radius);
        assert.equal(points.F[0]-points.P[0],sign*radius/2);
        for (const [x,y] of [points[1],top,bottom]) {
          assert.ok(Math.abs(Math.hypot(x-points.C[0],y-points.C[1])-radius)<.00001);
        }
      }
      const answers=Object.fromEntries(q.grid.tools.map(t=>[t.id,t.answer]));
      assert.equal(gradeHomework([q],{[q.id]:answers}).score,1);
      delete answers.incident;
      assert.ok(isStoredAnswer(q,answers));
      assert.equal(gradeHomework([q],{[q.id]:answers}).score,0);
    }
  }
  const root=parseHTML(mirrorExample()).document.querySelector('[data-learning-activity-content]');
  const {questions:[q]}=readQuizContent(root);
  const right={focus:'p-10-6',incident:'p-2-8-15d83216-8',reflected:'p-15d83216-8-10-6'};
  assert.ok(isCorrectAnswer(q,right));
  assert.equal(isCorrectAnswer(q,{...right,reflected:'p-10-6-15d83216-8'}),false);
  assert.equal(isCorrectAnswer(q,{...right,incident:'p-2-8-16-8'}),false);
  assert.equal(isStoredAnswer(q,{...right,incident:'p-2-8-15d83215-8'}),false);
  const mirror=root.querySelector('[data-name="m"]');
  mirror.dataset.radius='3';
  assert.match(readQuizContent(root).errors.join(' '),/aperture/);
  mirror.dataset.radius='10';
  const updated=readQuizContent(root);
  assert.deepEqual(updated.errors,[]);
  assert.equal(updated.questions[0].grid.tools[0].answer,'p-11-6');
  assert.equal(isCorrectAnswer(updated.questions[0],right),false);
});

test('grid geometry, anchors, custom snap points and multiple vertices are validated', async () => {
  const {gridDrawing}=await import('../public/shared/quiz-grid-view.js');
  const {mirrorExample}=await import('../public/shared/quiz-grid-examples.js');
  const {encodePlacement}=await import('../public/shared/quiz-grid-model.js');
  const {document}=parseHTML(mirrorExample());
  const root=document.querySelector('[data-learning-activity-content]');
  const board=root.querySelector('[data-grid-board]');
  board.dataset.gridOrigin='2 1';
  board.dataset.gridSnaps='3.5 4';
  const examples={circle:'4 4 5 5',arc:'1 2 3 4 5 2',curve:'1 1 3 4 4 5',triangle:'1 1 2 3 4 4',
    rectangle:'4 5 2 2',polygon:'1 1 4 1 5 2 1 3',angle:'1 1 2 1 2 3',dashed:'4 4 1 1',dimension:'1 3 5 3'};
  for (const [kind,at] of Object.entries(examples)) {
    board.insertAdjacentHTML('beforeend','<li data-grid-tool="'+kind+'" data-kind="'+kind+'" data-vertices="4" data-answer="'+at+'" data-th="รูป" data-en="Shape"></li>');
  }
  board.insertAdjacentHTML('beforeend','<li data-grid-tool="fish" data-kind="image" data-answer="3.5 4" data-box="3 2" data-anchor="0.25 1" data-th="ปลา" data-en="Fish"><img src="fish.svg" alt="Fish"></li>');
  const {questions:[q],errors}=readQuizContent(root);
  assert.deepEqual(errors,[]);
  const answers=Object.fromEntries(q.grid.tools.map(t=>[t.id,t.answer]));
  assert.equal(isCorrectAnswer(q,answers),true);
  assert.equal(encodePlacement({kind:'rectangle'},[2,5,4,2]),answers.rectangle);
  assert.equal(isStoredAnswer(q,{arc:'p-1-2-2-2-3-2'}),false);
  const old=globalThis.document;
  try {
    globalThis.document=document;
    const svg=gridDrawing(q.grid,answers,'en');
    assert.doesNotMatch(svg.outerHTML,/NaN|Infinity/);
    const fish=svg.querySelector('image');
    assert.equal(fish.getAttribute('x'),'110');
    assert.equal(fish.getAttribute('y'),'240');
    assert.equal(svg.querySelectorAll('polygon').length,2);
  } finally {
    if (old===undefined) delete globalThis.document; else globalThis.document=old;
  }
  board.querySelector('[data-kind="image"]').dataset.anchor='1.1 0';
  assert.match(readQuizContent(root).errors.join(' '),/anchor/);
});

test('toolbox sampler and apparent depth use the central question and scoring model',async()=>{
  const {examples,geometryExample}=await import('../public/shared/quiz-grid-examples.js');
  const {gradeHomework}=await import('../public/shared/classroom-submission-model.js');
  for (const kind of Object.keys(examples)) {
    const html=geometryExample(kind);
    const {questions,errors}=readQuizContent(parseHTML(html).document.querySelector('[data-learning-activity-content]'));
    assert.deepEqual(errors,[]);
    const q=questions[0];
    assert.equal(gradeHomework(questions,{[q.id]:{draw:q.grid.tools[0].answer}}).score,1);
    assert.equal(gradeHomework(questions,{}).score,0);
    if (kind==='image') {
      const url=new URL('../public/content/samples/quiz-grid-fish.html',import.meta.url);
      assert.equal(readFileSync(url,'utf8'),html);
      assert.deepEqual(q.grid.tools[0].anchor,[.25,.5]);
      const accepted=[];
      for(let x=0;x<=20;x++) for(let y=0;y<=12;y++) {
        if(isCorrectAnswer(q,{draw:'p-'+x+'-'+y})) accepted.push([x,y]);
      }
      assert.deepEqual(accepted,[[8,4]]);
    }
  }
});

test('lens power, aperture, magnification, focal boundary and virtual rays use grid units',async()=>{
  const {lensGeometry,lensPath}=await import('../public/shared/quiz-grid-lens.js');
  const lens={shape:'biconvex',coords:[14,8],height:8,thickness:.4,distance:8,objectHeight:2,focal:4};
  const real=lensGeometry(lens);
  assert.deepEqual([real.v,real.m,real.imageHeight],[8,-1,-2]);
  assert.deepEqual(real.points.I,[22,6]);
  assert.deepEqual(real.points.L,[10,8]);
  assert.deepEqual(real.points.R2,[22,8]);
  const negative=lensGeometry({...lens,shape:'biconcave',distance:4});
  assert.deepEqual([negative.f,negative.v,negative.m],[-4,-2,.5]);
  assert.deepEqual(negative.points.I,[12,9]);
  assert.deepEqual(negative.points.H,[18,12]);
  const magnifier=lensGeometry({...lens,distance:2});
  assert.deepEqual([magnifier.v,magnifier.m],[-4,2]);
  const parallel=lensGeometry({...lens,distance:4});
  assert.equal(parallel.infinite,true);
  assert.equal(parallel.points.I,undefined);
  assert.equal(parallel.points.H[1]-parallel.points.B[1],parallel.points.T[1]-parallel.points.O[1]);
  const material={...lens,focal:undefined,radii:[6,12],index:1.5};
  for(const [shape,expected] of [['biconvex',8],['biconcave',-8],['plano-convex',24],['plano-concave',-24]]) {
    const config={...material,shape,radii:shape.startsWith('plano')?[12]:[6,12]};
    const model=lensGeometry(config);
    assert.equal(model.f,expected);
    assert.doesNotMatch(lensPath(model.outline,40),/NaN|Infinity/);
    assert.equal(lensGeometry({...config,thickness:.8}).f,expected);
    assert.notEqual(lensGeometry({...config,index:1.6}).f,expected);
  }
  for(const bad of [{index:1},{radii:[3,8]},{focal:4},{thickness:0},{objectHeight:5}]) {
    assert.throws(()=>lensGeometry({...material,...bad}));
  }
});

test('lens templates grade two directed rays and an anchored image with the shared quiz player',async()=>{
  const {lensExample,figureExample}=await import('../public/shared/quiz-grid-lens-examples.js');
  const {figureNames,lensNames}=await import('../public/shared/quiz-grid-lens.js');
  const {gradeHomework}=await import('../public/shared/classroom-submission-model.js');
  const parse=html=>{
    const root=parseHTML(html).document.querySelector('[data-learning-activity-content]');
    const {questions,errors}=readQuizContent(root);
    assert.deepEqual(errors,[]);
    return questions[0];
  };
  for(const icon of Object.keys(figureNames)) {
    const q=parse(figureExample(icon,1,'both'));
    assert.equal(isCorrectAnswer(q,{draw:'p-10-3-10-9'}),true);
    assert.equal(isCorrectAnswer(q,{draw:'p-10-9-10-3'}),false);
  }
  for(const [name,params] of [['real',{}],['virtual',{shape:'biconcave',distance:4,icon:'tree'}]]) {
    const url=new URL('../public/content/samples/quiz-lens-'+name+'.html',import.meta.url);
    const html=readFileSync(url,'utf8');
    assert.equal(html,lensExample(params).html);
    const validator=createContentValidator({read:async()=>html});
    await validator.validateFile(fileURLToPath(url));
    assert.deepEqual(validator.errors,[]);
    const q=parse(html);
    const right=name==='real'
      ? {incident:'p-6-10-14-10',outgoing:'p-14-10-22-6',central:'p-6-10-22-6',picture:'p-22-8-22-6'}
      : {incident:'p-10-10-14-10',outgoing:'p-14-10-18-12',central:'p-10-10-18-6',extension:'p-12-9-14-10',picture:'p-12-8-12-9'};
    const score=a=>gradeHomework([q],{[q.id]:a}).score;
    assert.equal(score(right),1);
    for(const key of Object.keys(right)){
      const partial={...right};delete partial[key];
      assert.ok(isStoredAnswer(q,partial));
      assert.equal(score(partial),0);
    }
    for(const picture of ['p-22-8-22-10','p-22-8-22-5','p-12-9-12-8','p-11-8-11-9']) assert.equal(score({...right,picture}),0);
    assert.equal(score({...right,incident:'p-14-10-6-10'}),0);
  }
  for(const shape of Object.keys(lensNames)) for(const mode of ['direct','material']) {
    for(const distance of [4,8,11]) {
      const {html,image}=lensExample({shape,mode,distance});
      const q=parse(html);
      assert.equal(q.grid.tools.some(t=>t.id==='picture'),image);
      assert.ok(isCorrectAnswer(q,Object.fromEntries(q.grid.tools.map(t=>[t.id,t.answer]))));
    }
  }
  assert.equal(lensExample({distance:4}).image,false);
  assert.equal(lensExample({distance:6,focus:5}).image,false);
  const root=parseHTML(lensExample().html).document.querySelector('[data-learning-activity-content]');
  root.querySelector('[data-grid-fixed="lens"]').dataset.distance='4';
  assert.match(readQuizContent(root).errors.join(' '),/unreachable/);
});

test('an exact integer tap remains reachable beside a fractional lens ray',async()=>{
  const {lensExample}=await import('../public/shared/quiz-grid-lens-examples.js');
  const {snapPoint,decodePlacement}=await import('../public/shared/quiz-grid-model.js');
  for (const params of [{focus:2,distance:7,objectHeight:1},{mode:'material',r1:6,r2:9,index:1.4},
      {shape:'plano-concave',mode:'material',r2:15,index:1.3},{shape:'biconcave',objectHeight:1}]) {
    const root=parseHTML(lensExample(params).html).document.querySelector('[data-learning-activity-content]');
    const {questions:[{grid}],errors}=readQuizContent(root);
    assert.deepEqual(errors,[]);
    for(const tool of grid.tools) {
      const coords=decodePlacement(tool.answer);
      for(let i=0;i<coords.length;i+=2) {
        const p=coords.slice(i,i+2);
        assert.deepEqual(snapPoint(grid,...p),p);
      }
    }
  }
});

test('A4 grid tiles preserve scale and cover every cell with one square of overlap',async()=>{
  const {gridSheets}=await import('../public/shared/quiz-grid-paper.js');
  for (let width=2;width<=30;width++) for (let height=2;height<=30;height++) {
    for(const size of ['fit','compact','5','10']) {
      const tiles=gridSheets({width,height},size);
      assert.equal(tiles.length,size==='10'?(width>15?2:1)*(height>16?2:1):1);
      for(const t of tiles) {
        if(t.exact) assert.equal(t.mm,Number(size));
        assert.ok(t.width*t.mm<=178.01 && t.height*t.mm<=181.01);
        if(t.left) assert.ok(tiles.some(a=>a.top===t.top && a.right===t.left+1));
        if(t.top) assert.ok(tiles.some(a=>a.left===t.left && a.bottom===t.top+1));
      }
      assert.equal(tiles[0].left,0);
      assert.equal(tiles[0].top,0);
      assert.equal(tiles.at(-1).right,width);
      assert.equal(tiles.at(-1).bottom,height);
    }
  }
});
