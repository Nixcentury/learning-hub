// Match boundaries, never page indices. A translated section may need more
// pages, and repeated keys (e.g. a continued problem) are not safe anchors.
function boundaries(nodes, key) {
  const index = new Map();
  nodes.forEach((node, i) => {
    const id = key(node);
    if (id) index.set(id, index.has(id) ? -1 : i);
  });
  return index;
}

function orderGroups(th, en, key) {
  const left = boundaries(th, key), right = boundaries(en, key);
  let startTH = 0, startEN = 0, order = 0;
  function group(endTH, endEN) {
    for (const node of [...th.slice(startTH, endTH), ...en.slice(startEN, endEN)]) {
      node.style.setProperty('--hub-reading-order', String(++order));
    }
    startTH = endTH;
    startEN = endEN;
  }
  for (const [id, i] of left) {
    const j = right.get(id);
    if (i > startTH && j > startEN) group(i, j);
  }
  group(th.length, en.length);
}

const keys = ['data-unit-key', 'data-note-key', 'data-problem', 'data-example-number', 'data-revision-unit'];
const selector = keys.map(name => '[' + name + ']').join(',');
function pageKey(page) {
  const first = page.matches(selector) ? page : page.querySelector(selector);
  const name = keys.find(key => first?.getAttribute(key));
  return name && name + ':' + first.getAttribute(name);
}

function sectionKey(node) {
  if (node.localName === 'header') return 'header';
  return node.dataset.contentKey || node.getAttribute('aria-labelledby')?.replace(/^(th|en)-/, '');
}

// CSS changes only the reading order. Keep original nodes in their language,
// edition and print range so links, details, math and print selectors survive.
export function prepareReadingOrder(owner, nodes, revision) {
  if (owner.hasAttribute('data-hub-reading') || nodes.length !== 2 || owner.children.length !== 2) return;
  const th = nodes.find(node => node.dataset.contentLang === 'th');
  const en = nodes.find(node => node.dataset.contentLang === 'en');
  if (!th || !en) return;
  if (revision) {
    for (const edition of ['blank', 'answers', null]) {
      const scope = edition ? '[data-revision-edition="' + edition + '"] [data-revision-range="all"]' : null;
      const pages = view => [...(scope ? view.querySelector(scope) : view)?.children || []].filter(node => node.classList.contains('page'));
      const a = pages(th), b = pages(en);
      if (a.length && b.length) orderGroups(a, b, pageKey);
    }
  } else {
    if (![th, en].every(view => [...view.children].some(node => sectionKey(node) && node.localName === 'section'))) return;
    orderGroups([...th.children], [...en.children], sectionKey);
  }
  owner.dataset.hubReading = revision ? 'revision' : 'sections';
}

export const readingStyle = `
[data-content-lang][hidden] { display:none !important; }
@media screen {
  html[data-hub-language-mode="both"] [data-hub-reading] {
    display:flex; flex-direction:column; min-width:0;
  }
  html[data-hub-language-mode="both"] [data-hub-reading] > [data-content-lang],
  html[data-hub-language-mode="both"] [data-hub-reading="revision"] [data-revision-range="all"],
  html[data-hub-language-mode="both"] body:not(.answers-on) [data-hub-reading="revision"] [data-revision-edition="blank"],
  html[data-hub-language-mode="both"] body.answers-on [data-hub-reading="revision"] [data-revision-edition="answers"] {
    display:contents !important;
  }
  html[data-hub-language-mode="both"] [data-hub-reading="sections"] > [data-content-lang] > *,
  html[data-hub-language-mode="both"] [data-hub-reading="revision"] .page {
    order:var(--hub-reading-order); flex:none;
  }
  html[data-hub-language-mode="both"] [data-hub-reading="revision"] {
    overflow-x:auto;
  }
  html[data-hub-language-mode="both"] [data-hub-reading="revision"] [data-content-lang="en"] .page {
    outline:2px solid #879ec2; outline-offset:-2px;
  }
  html[data-hub-language-mode="both"] [data-topic-review-document] > [data-content-lang]:not([hidden]) { display:block !important; }
  @supports (zoom:calc(100vw / 810px)) {
    html[data-hub-language-mode="both"] [data-hub-reading="revision"] .page { zoom:min(1,calc(100vw / 810px)); }
  }
}`;
