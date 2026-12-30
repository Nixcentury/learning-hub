// A sheet may contain several blanks in one sentence, or many in a table.
// A slot identifies an answer, not necessarily an entire question. Verify the
// paths to every slot before combining the intervening reading material.
const slot = '[data-sheet-slot]';
const isBranch = node => node.nodeType === 1 && (node.matches(slot) || node.querySelector(slot));
const branches = node => [...node.children].filter(isBranch);

function compatible(th, en) {
  if (th.localName !== en.localName || th.dataset.problem !== en.dataset.problem) return false;
  if (th.matches(slot) || en.matches(slot)) return th.dataset.sheetSlot === en.dataset.sheetSlot;
  const a = branches(th), b = branches(en);
  return a.length === b.length && a.every((child, i) => compatible(child, b[i]));
}

const meaningful = node => node.nodeType === 1 || (node.nodeType === 3 && node.data.trim());
const sameShape = (a, b) => a.length === b.length && a.every((node, i) =>
  node.localName === b[i].localName && node.colSpan === b[i].colSpan && node.rowSpan === b[i].rowSpan);

// Move, never clone. In particular MathJax can replace text nodes while the
// sheet is open. Restore the *current* children at their original marker.
export function pairLearningSheet(doc) {
  const views = [...doc.querySelectorAll('[data-content-lang]')];
  const th = views.find(node => node.dataset.contentLang === 'th');
  const en = views.find(node => node.dataset.contentLang === 'en');
  if (views.length !== 2 || !th || !en || th.parentElement !== en.parentElement || !compatible(th, en)) return null;

  const undo = [];
  function translation(parent, nodes, before = null, kind = 'block') {
    if (!nodes.some(meaningful)) return;
    const mark = doc.createComment('EN');
    nodes[0].before(mark);
    const wrap = doc.createElement(kind === 'block' ? 'div' : 'span');
    wrap.lang = 'en';
    wrap.dataset.hubSheetTranslation = kind;
    wrap.dataset.noPrint = '';
    wrap.append(...nodes);
    parent.insertBefore(wrap, before);
    undo.push(() => {
      mark.replaceWith(...wrap.childNodes);
      wrap.remove();
    });
  }

  function reading(left, right) {
    if (left.isEqualNode(right)) return;
    // One set of name/class fields and one action per destination.
    if (left.matches('.student-fields, .student-info, .identity')) {
      const labels = node => [...node.childNodes].flatMap(child => child.nodeType === 3
        ? (child.data.trim() ? [child] : []) : [...child.childNodes].filter(n => n.nodeType === 3 && n.data.trim()));
      const a = labels(left), b = labels(right);
      if (a.length === b.length) a.forEach((label, i) => translation(label.parentNode, [b[i]], label.nextSibling, 'inline'));
      return;
    }
    if (left.matches('nav')) {
      const links = node => [...node.querySelectorAll('a')];
      const a = links(left), b = links(right);
      if (a.length && a.length === b.length && a.every((link, i) => link.getAttribute('href') === b[i].getAttribute('href'))) {
        a.forEach((link, i) => translation(link, [...b[i].childNodes], null, 'inline'));
        return;
      }
    }
    if (left.matches('header, thead, tbody, tfoot, tr, table, ol, ul, .practice-prompt, .part, figure')
        && ![...right.childNodes].some(node => node.nodeType === 3 && node.data.trim())
        && sameShape([...left.children], [...right.children])) {
      const children = [...right.children];
      [...left.children].forEach((child, i) => reading(child, children[i]));
      return;
    }
    if (left.matches('td, th, caption, figcaption, h1, h2, h3, h4, h5, h6, p, li, a, span')) {
      const nodes = [...right.childNodes];
      // Reuse only an identical numeric question label, never omit bold words.
      if (left.matches('.prompt') && left.firstChild?.localName === 'strong'
          && /^\d+[.)]$/.test(left.firstChild.textContent.trim()) && left.firstChild.isEqualNode(nodes[0])) nodes.shift();
      translation(left, nodes, null, 'line');
      return;
    }
    if (left.matches('img') && left.getAttribute('src') === right.getAttribute('src')
        && left.getAttribute('srcset') === right.getAttribute('srcset') && left.alt === right.alt) return;
    translation(left.parentNode, [right], left.nextSibling);
  }

  // Only align prose within boundaries already verified by semantic slot IDs.
  // If prose splits differently, retain the entire English passage in order.
  function gap(parent, before, a, b) {
    if (!b.some(meaningful)) return;
    const left = a.filter(meaningful), right = b.filter(meaningful);
    if (right.every(n => n.nodeType === 1) && sameShape(left, right)) {
      left.forEach((node, i) => reading(node, right[i]));
    } else {
      translation(parent, b, before, parent.matches('p, li, span') ? 'inline' : 'block');
    }
  }

  function join(a, b) {
    if (a.matches(slot)) {
      const answer = node => node.querySelector('[data-sheet-answer]');
      const left = answer(a), right = answer(b);
      translation(left, [...right.childNodes], null, left.localName === 'span' ? 'line' : 'block');
      return;
    }
    const left = [...a.childNodes], right = [...b.childNodes];
    let i = 0, j = 0;
    while (i < left.length || j < right.length) {
      const start = i, other = j;
      while (i < left.length && !isBranch(left[i])) i++;
      while (j < right.length && !isBranch(right[j])) j++;
      gap(a, left[i] || null, left.slice(start, i), right.slice(other, j));
      if (i < left.length) join(left[i++], right[j++]);
    }
  }

  function restore() {
    for (const action of undo.reverse()) action();
    undo.length = 0;
    delete doc.documentElement.dataset.hubSheetPaired;
  }
  try {
    join(th, en);
    doc.documentElement.dataset.hubSheetPaired = '';
    return restore;
  } catch (error) {
    restore();
    throw error;
  }
}
