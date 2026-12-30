import assert from "node:assert/strict";
import test from "node:test";
import { createContentTool } from "../js/content-tool.js";
import { htmlLinkEntry, simulationLinkEntry } from "../js/html-link.js";
import { parseHTML } from "linkedom";

const hub = "https://example.test/Physic-subject/index.html#chemistry";
const entry = { toolKind: "quiz", subjectId: "chemistry", chapterId: "9", topicId: "le-chatelier",
  contentId: "chem-le-chatelier-starter-v1", titleTh: "แบบฝึก", titleEn: "Practice",
  source: "content/chemistry/equilibrium/quiz-template.html" };
test("nested HTML content uses the existing player at the GitHub Pages base", () => {
  const tool = createContentTool(entry, hub);
  const url = new URL(tool.page);
  assert.equal(url.pathname, "/Physic-subject/pages/tools/quiz-player.html");
  assert.equal(url.searchParams.get("content"), "https://example.test/Physic-subject/content/chemistry/equilibrium/quiz-template.html");
  assert.equal(tool.context.topicId, "le-chatelier");
  assert.equal(tool.context.contentId, entry.contentId);
});
test("the same quiz across topics keeps one window identity; new quizzes get separate identities", () => {
  assert.equal(createContentTool(entry, hub).id, createContentTool({ ...entry, topicId: "review" }, hub).id);
  assert.notEqual(createContentTool(entry, hub).id, createContentTool({ ...entry, contentId: "second-set" }, hub).id);
});
test("remote, escaped, executable and out-of-content targets are rejected", () => {
  for (const source of ["https://evil.test/quiz.html", "//evil.test/quiz.html", "javascript:alert(1)",
    "data:text/html,x", "../secret.html", "/Physic-subject/admin.html", "content/x.js",
    "content/x.html?user=other", "content/x.html#admin", "content/%252e%252e/admin.html",
    "content/x%2f..%2fadmin.html", "https://name:password@example.test/Physic-subject/content/x.html"]) {
    assert.equal(createContentTool({ ...entry, source }, hub), null, source);
  }
});
test("only registered tool kinds and stable context IDs are accepted", () => {
  assert.equal(createContentTool({ ...entry, toolKind: "admin" }, hub), null);
  assert.equal(createContentTool({ ...entry, contentId: "../other" }, hub), null);
  assert.equal(createContentTool({ ...entry, chapterId: 9 }, hub), null);
  assert.equal(createContentTool(null, hub), null);
});
test("simulation opens its own HTML without being given the quiz storage bridge", () => {
  const tool = createContentTool({ ...entry, toolKind: "simulation" }, hub);
  assert.equal(tool.page, tool.source);
  assert.equal(tool.context.toolKind, "simulation");
});

test("a lesson's declarative simulation link reuses the lab window and preserves read-only HTML links", () => {
  const { document } = parseHTML('<html><body><a data-hub-simulation data-html-src="10-2-double-slit-lab.html" data-content-id="physics-ipst-wave-optics-10-2-double-slit-lab">Lab</a></body></html>');
  const link = document.querySelector('a');
  const source = 'https://example.test/learning-hub/content/physics/ipst/wave-optics/10-2-double-slit-classroom-note-v1-3.html';
  const context = { subjectId: 'physics', chapterId: 'bank', topicId: 'b-21460452889578f11c3a8bac' };
  const entry = simulationLinkEntry(link, source, context);
  const direct = { ...context, toolKind: 'simulation', contentId: link.dataset.contentId,
    source: 'content/physics/ipst/wave-optics/10-2-double-slit-lab.html' };
  const opened = createContentTool(entry, 'https://example.test/learning-hub/');
  assert.equal(opened.id, createContentTool(direct, 'https://example.test/learning-hub/').id);
  assert.equal(opened.context.toolKind, 'simulation');
  assert.equal(htmlLinkEntry(link, source, context).toolKind, 'html');
  link.setAttribute('data-html-src', 'https://untrusted.test/lab.html');
  assert.equal(createContentTool(simulationLinkEntry(link, source, context), 'https://example.test/learning-hub/'), null);
});

test("read-only HTML opens directly in the shared workspace under the new Pages base", () => {
  const summary = { ...entry, toolKind: "html", topicId: "chapter-overview",
    contentId: "chemistry-chapter-10-overview", source: "content/chemistry/acid-base/chapter-overview.html" };
  const tool = createContentTool(summary, "https://example.test/learning-hub/#chemistry");
  assert.equal(tool.page, "https://example.test/learning-hub/content/chemistry/acid-base/chapter-overview.html");
  assert.equal(tool.source, tool.page);
  assert.equal(tool.context.toolKind, "html");
  assert.equal(tool.icon, "▤");
  assert.equal(tool.id, "content-html-chemistry-chapter-10-overview");
  for (const source of ["https://evil.test/x.html", "../admin.html", "content/%2e%2e/admin.html", "content/x.html?token=x", "javascript:alert(1)"]) {
    assert.equal(createContentTool({ ...summary, source }, hub), null);
  }
});

test("registered simulation IDs open local pages and isolate named presets", async () => {
  const { simulations, resolveSimulation } = await import("../public/shared/simulation-catalog.js");
  const { readFileSync, readdirSync } = await import("node:fs");
  const base = new URL("../public/", import.meta.url);
  const seen = new Set();
  for (const sim of simulations) {
    const file = new URL(sim.path, base);
    const root = parseHTML(readFileSync(file, "utf8")).document.documentElement;
    assert.ok(root.hasAttribute("data-learning-simulation"), sim.id);
    assert.equal(root.dataset.activityId, sim.id);
    for (const preset of ["", ...Object.keys(sim.presets || {})]) {
      const ref = simulationLinkEntry({ dataset: { simId: sim.id, simPreset: preset } }, hub);
      const tool = createContentTool(ref, hub);
      assert.equal(tool.page, new URL(sim.path, hub).href);
      assert.equal(tool.context.toolKind, "simulation");
      assert.ok(!seen.has(tool.id), tool.id);
      seen.add(tool.id);
    }
  }
  for (const path of readdirSync(new URL("content/", base), {recursive:true})) {
    if (!path.endsWith(".html")) continue;
    const html = readFileSync(new URL("content/"+path,base),"utf8");
    if (/<html\b[^>]*\bdata-learning-simulation\b/i.test(html))
      assert.ok(simulations.some(sim => sim.path === "content/"+path.replaceAll("\\","/")), path);
  }
  assert.equal(resolveSimulation("water-interference","constructor"),null);
  assert.equal(simulationLinkEntry({dataset:{simId:"missing"}},hub),null);
});

test("Y12 Paper B Q2 starts opposite, then swaps the centre line without moving P", async () => {
  const { resolveSimulation } = await import("../public/shared/simulation-catalog.js");
  const { initialState, measure, loci, locusX } = await import("../public/content/simulations/water-interference/model.js");
  const { readFileSync } = await import("node:fs");
  const quiz = new URL("../public/content/physics/kru-nix/y12-ay26-t2-01/quiz.html",import.meta.url);
  const { document } = parseHTML(readFileSync(quiz,"utf8"));
  const questions = [...document.querySelectorAll('[data-question]')];
  assert.equal(questions.length, 20);
  assert.deepEqual(questions.map(q => Number(q.dataset.parallelNumber)), Array.from({length:20}, (_,i) => i + 1));
  assert.deepEqual(questions.map(q => q.dataset.answer), [
    ...'dcbeacedabcdeba', '24', '9', '680', '4', '2.25'
  ]);
  const ids = new Set(questions.map(q => q.dataset.questionId));
  for (const item of document.querySelectorAll('[data-for-questions]')) {
    assert.ok(ids.has(item.dataset.forQuestions));
  }
  const { simId,simPreset } = questions[1].dataset;
  const state = initialState(resolveSimulation(simId,simPreset).settings);
  assert.equal(state.running,false);
  assert.equal(state.phase,180);
  assert.equal(state.separation/state.wavelength,4);
  const p = measure(state,state.points.P), q = measure(state,state.points.Q);
  assert.ok(Math.abs(p.r1/state.wavelength-3)<1e-9);
  assert.ok(Math.abs(p.r2/state.wavelength-4.5)<1e-9);
  assert.ok(Math.abs(q.theta-30)<1e-9 && Math.abs(q.ratio-2)<.002);
  for (const phase of [180,0]) {
    state.phase = phase;
    const curves = loci(state);
    assert.equal(curves[0].node,phase===180);
    assert.equal(curves[0].order,0);
    assert.equal(curves[3].node,phase===0);
    assert.equal(curves[3].order,2);
    for (const {delta} of curves) {
      const L = 8, x = locusX(state.separation,delta,L);
      assert.ok(Math.abs(measure(state,{x,L}).delta-delta)<1e-9);
    }
  }
  state.s1 = false;
  assert.deepEqual(loci(state),[]);
});
