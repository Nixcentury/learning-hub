import { resolveSimulation } from "../public/shared/simulation-catalog.js";

// Declarative read-only HTML links share one opener at every rendered Hub layer.
export function htmlLinkEntry(node, documentUrl, context = {}) {
  const d = node.dataset;
  const source = (node.getAttribute("data-html-src") || node.getAttribute("href") || "").trim();
  if (!source) return null;
  try {
    return { toolKind: "html", contentId: d.contentId,
      subjectId: d.subjectId || context.subjectId || "general",
      chapterId: d.chapterId || context.chapterId || "1",
      topicId: d.topicId || context.topicId || "html-reference",
      source: new URL(source, documentUrl).href,
      titleTh: d.th || d.titleTh || node.textContent.trim(),
      titleEn: d.en || d.titleEn || d.th || node.textContent.trim() };
  } catch { return null; }
}

// A declarative simulation link uses the same validated content opener, while
// retaining the simulation's existing window identity and execution context.
export function simulationLinkEntry(node, documentUrl, context = {}) {
  if (node.dataset.simId !== undefined) {
    const sim = resolveSimulation(node.dataset.simId, node.dataset.simPreset);
    if (!sim) return null;
    return {
      toolKind: "simulation", contentId: sim.contentId, source: sim.path,
      subjectId: sim.subject, chapterId: context.chapterId || "bank",
      topicId: context.topicId || sim.id, titleTh: sim.th, titleEn: sim.en
    };
  }
  const entry = htmlLinkEntry(node, documentUrl, context);
  return entry ? { ...entry, toolKind: "simulation" } : null;
}
