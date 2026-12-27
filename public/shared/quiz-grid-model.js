// Cartesian coordinates are stored as stable strings, never pixels. One map
// entry per authored tool uses the same save format as a drag-fill question.
const lineKinds = new Set(['ray', 'vector', 'segment', 'axis', 'mirror']);
export const isLine = tool => lineKinds.has(tool.kind);
const kinds = new Set(['point', 'ray', 'vector', 'segment', 'image', 'label']);
const idPattern = /^[a-z][a-z0-9-]{0,63}$/;
const numbers = raw => typeof raw === 'string' && /^\d+(?:\s+\d+)*$/.test(raw.trim())
  ? raw.trim().split(/\s+/).map(Number) : [];

export function readGrid(element) {
  const boards = element.querySelectorAll('[data-grid-board]');
  if (boards.length !== 1) return null;
  const board = boards[0];
  const objects = [...board.querySelectorAll('[data-grid-tool],[data-grid-fixed]')].map(node => {
    const d = node.dataset;
    const fixed = d.gridFixed !== undefined;
    const image = node.querySelector('img');
    return {
      fixed, kind: fixed ? d.gridFixed : d.kind, id: d.gridTool,
      coords: numbers(fixed ? d.at : d.answer), size: d.size || 'normal', mark: d.mark || '',
      label: { th: d.th?.trim(), en: d.en?.trim() },
      src: image?.getAttribute('src'), alt: image?.getAttribute('alt'),
    };
  });
  return {
    dimensions: numbers(board.dataset.gridBoard),
    targets: board.dataset.gridTargets?.split(';').map(numbers) || null, objects,
  };
}

export function validPoint(grid, x, y) {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x <= grid.width && y >= 0 && y <= grid.height &&
    (!grid.targets || grid.targets.some(([a, b]) => x === a && y === b));
}

function validCoords(grid, tool, coords) {
  if (coords.length !== (isLine(tool) ? 4 : 2)) return false;
  const [x, y, u, v] = coords;
  return validPoint(grid, x, y) && (!isLine(tool) || (validPoint(grid, u, v) && (x !== u || y !== v)));
}

export function encodePlacement(tool, coords) {
  const [x, y, u, v] = coords;
  // A segment has no direction. Ray and vector endpoints are ordered.
  const reverse = tool.kind === 'segment' && (x > u || (x === u && y > v));
  return 'p-' + (reverse ? [u, v, x, y] : coords).join('-');
}

export const decodePlacement = value => value.slice(2).split('-').map(Number);

export function validateGrid(input) {
  const errors = [];
  const dims = input?.dimensions || [];
  const [width, height] = dims;
  if (dims.length !== 2 || !dims.every(n => Number.isInteger(n) && n >= 2 && n <= 30)) {
    errors.push('Use one data-grid-board with width and height of 2–30 cells.');
  }
  const grid = { width, height, targets: input?.targets || null, fixed: [], tools: [] };
  const bounds = { width, height };
  if (grid.targets && (grid.targets.length > 961 || grid.targets.some(p => p.length !== 2 || !validPoint(bounds, ...p)))) {
    errors.push('Invalid grid targets.');
  }
  const ids = new Set();
  for (const obj of input?.objects || []) {
    if (!kinds.has(obj.kind) && !(obj.fixed && ['axis','mirror'].includes(obj.kind))) errors.push('Invalid grid object kind.');
    if (!validCoords(obj.fixed ? bounds : grid, obj, obj.coords)) errors.push('Invalid or unreachable coordinates for ' + (obj.id || obj.kind));
    if (obj.kind === 'mirror' && obj.coords[0] !== obj.coords[2]) errors.push('Mirror must be vertical.');
    if (!['small','normal','large'].includes(obj.size)) errors.push('Invalid grid size.');
    if (obj.kind === 'label' && !obj.mark.trim()) errors.push('Grid label needs data-mark.');
    if (obj.kind === 'image' && (!obj.src || !obj.alt?.trim() || /^(?:[a-z]+:|\/\/)/i.test(obj.src) && !/^https?:\/\//i.test(obj.src))) {
      errors.push('Grid image needs a safe image source and alt text.');
    }
    if (obj.fixed) {
      if (obj.id !== undefined) errors.push('A grid object cannot be both fixed and movable.');
      grid.fixed.push(obj);
      continue;
    }
    if (!idPattern.test(obj.id || '') || ['constructor','prototype'].includes(obj.id) || ids.has(obj.id)) errors.push('Invalid or duplicate grid tool ID.');
    if (!obj.label.th || !obj.label.en) errors.push('Each grid tool needs Thai and English labels.');
    ids.add(obj.id);
    const { coords, ...tool } = obj;
    grid.tools.push({ ...tool, answer: encodePlacement(obj, coords) });
  }
  if (!grid.tools.length || grid.tools.length > 40 || grid.fixed.length > 80) errors.push('Use 1–40 grid tools and at most 80 fixed objects.');
  return { grid, errors };
}

export function isStoredGridAnswer(grid, answer) {
  if (!grid || !answer || typeof answer !== 'object' || Array.isArray(answer)) return false;
  return Object.entries(answer).every(([id, value]) => {
    const tool = grid.tools.find(tool => tool.id === id);
    if (!tool || typeof value !== 'string' || !/^p-\d{1,2}(-\d{1,2}){1,3}$/.test(value)) return false;
    const coords = decodePlacement(value);
    return validCoords(grid, tool, coords) && value === encodePlacement(tool, coords);
  });
}
