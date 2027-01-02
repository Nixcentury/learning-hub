// Optional common/TH/EN links live on the button; legacy links use a descriptor.
export function pdfLinkEntry(node, documentUrl, context = {}) {
  const d = node.dataset;
  const pdfSources = {};
  for (const key of ['common', 'th', 'en', 'answer-common', 'answer-th', 'answer-en', 'answer-access', 'page-map', 'editions']) {
    const value = d[('pdf-' + key).replace(/-([a-z])/g, (_, c) => c.toUpperCase())];
    if (typeof value === 'string') pdfSources[key] = value;
  }
  const source = (node.getAttribute('data-pdf-src') || node.getAttribute('href') || '').trim();
  const inline = Object.keys(pdfSources).length > 0 || !source;
  if (inline && node.getAttribute('data-pdf-src')?.trim()) return null;
  try {
    return { toolKind: 'pdf', contentId: d.contentId,
      subjectId: d.subjectId || context.subjectId || 'general',
      chapterId: d.chapterId || context.chapterId || '1',
      topicId: d.topicId || context.topicId || 'html-reference',
      source: inline ? documentUrl : new URL(source, documentUrl).href,
      ...(inline ? { pdfSources } : {}),
      titleTh: d.th || d.titleTh || node.textContent.trim(),
      titleEn: d.en || d.titleEn || d.th || node.textContent.trim() };
  } catch { return null; }
}
