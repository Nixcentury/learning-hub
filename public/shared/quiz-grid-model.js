import {figureNames,lensFits,lensGeometry} from './quiz-grid-lens.js';
import { inside, mirrorGeometry, mirrorKinds, pointCount, shapeKinds, validShape } from './quiz-grid-geometry.js?v=lenses1';
export {pointCount};
const lineKinds = new Set(['figure','ray','vector','segment','dashed','dimension','axis','mirror']);
export const isLine = tool => lineKinds.has(tool.kind);
const kinds = new Set(['figure','point','ray','vector','segment','dashed','dimension','image','label',...shapeKinds]);
const idPattern = /^[a-z][a-z0-9-]{0,63}$/;
const list = raw => raw?.trim() ? raw.trim().split(/\s+/) : [];
const numbers = raw => list(raw).map(Number);
const pairs = raw => raw?.split(';').map(numbers);
const named = raw => list(raw).map(s=>s.startsWith('@') ? s.slice(1) : Number(s));

export function readGrid(element) {
  const boards = element.querySelectorAll('[data-grid-board]');
  if (boards.length !== 1) return null;
  const board = boards[0], config=board.dataset;
  const objects = [...board.querySelectorAll('[data-grid-tool],[data-grid-fixed]')].map(node => {
    const d = node.dataset;
    const fixed = d.gridFixed !== undefined;
    const image = node.querySelector('img');
    const kind = fixed ? d.gridFixed : d.kind;
    return {
      fixed,kind,id:d.gridTool,coords:named(fixed ? d.at : d.answer),size:d.size || 'normal',mark:d.mark || '',
      label:{th:d.th?.trim(),en:d.en?.trim()},
      ...(mirrorKinds.has(kind) ? {name:d.name, height:Number(d.height),radius:Number(d.radius),
        facing:d.facing || 'left',hits:numbers(d.hits)} : {}),
      ...(d.markSide==='below' ? {below:true} : {}),
      ...(kind === 'lens' ? {name:d.name,shape:d.shape,height:Number(d.height),thickness:Number(d.thickness ?? 0.4),
        focal:d.focal===undefined ? undefined : Number(d.focal),
        radii:d.radii===undefined ? undefined : numbers(d.radii),
        index:d.index===undefined ? undefined : Number(d.index),
        distance:d.distance===undefined ? undefined : Number(d.distance),
        objectHeight:d.objectHeight===undefined ? undefined : Number(d.objectHeight)} : {}),
      ...(kind === 'figure' ? {icon:d.icon} : {}),
      ...(kind === 'polygon' ? {vertices:Number(d.vertices)} : {}),
      ...(kind === 'image' ? {src:image?.getAttribute('src'),alt:image?.getAttribute('alt'),
        box:d.box === undefined ? null : numbers(d.box),anchor:numbers(d.anchor ?? '0.5 0.5')} : {}),
    };
  });
  return {
    dimensions:numbers(config.gridBoard),targets:pairs(config.gridTargets) || null,objects,
    snaps:pairs(config.gridSnaps) || [],scale:Number(config.gridScale ?? 1),unit:config.gridUnit || '',
    origin:numbers(config.gridOrigin ?? '0 0'),style:config.gridStyle || 'both',
  };
}

export function validPoint(grid,x,y) {
  return inside(grid,x,y) &&
    ((Number.isInteger(x) && Number.isInteger(y)) || grid.snaps?.some(([a,b])=>a===x && b===y)) &&
    (!grid.targets || grid.targets.some(([a,b])=>x===a && y===b));
}

export function snapPoint(grid,x,y) {
  // Preserve the existing surface priority on mirrors. A lens construction
  // may require both an integer target and a fractional one right next to it.
  let best=null, distance=.44;
  for (const p of grid.snaps) {
    const d=Math.hypot(x-p[0],y-p[1]);
    if (d<distance && validPoint(grid,...p)) { best=p; distance=d; }
  }
  const cell=[Math.round(x),Math.round(y)];
  if (!validPoint(grid,...cell)) return best;
  if (best && grid.fixed?.some(obj=>obj.kind==='lens') &&
      Math.hypot(x-cell[0],y-cell[1])<distance) return cell;
  return best || cell;
}
export function validCoords(grid,tool,coords) {
  if (coords.length !== pointCount(tool)*2 || !validShape(tool,coords)) return false;
  const [x,y,u,v]=coords;
  // Either diagonal may be the authored one when the allowed targets are restricted.
  if (tool.kind==='rectangle' && validPoint(grid,x,v) && validPoint(grid,u,y)) return true;
  for (let i=0;i<coords.length;i+=2) if (!validPoint(grid,coords[i],coords[i+1])) return false;
  return true;
}

export function encodePlacement(tool,coords) {
  const [x,y,u,v]=coords;
  const reverse = ['segment','dashed','dimension'].includes(tool.kind) && (x>u || (x===u && y>v));
  const normalized = tool.kind==='rectangle' ? [Math.min(x,u),Math.min(y,v),Math.max(x,u),Math.max(y,v)]
    : reverse ? [u,v,x,y] : coords;
  // Integer placements retain the original key. Decimal points use an ID-safe letter.
  return 'p-'+normalized.join('-').replaceAll('.','d');
}
export const decodePlacement = value => value.slice(2).split('-').map(v=>Number(v.replace('d','.')));

export function validateGrid(input) {
  const errors=[];
  const dims=input?.dimensions || [];
  const [width,height]=dims;
  if (dims.length!==2 || !dims.every(n=>Number.isInteger(n) && n>=2 && n<=30)) {
    errors.push('Use one data-grid-board with width and height of 2–30 cells.');
  }
  const grid={width,height,targets:input?.targets || null,fixed:[],tools:[],snaps:[],
    origin:input?.origin ?? [0,0],scale:input?.scale ?? 1,unit:input?.unit || '',style:input?.style || 'both'};
  if (!(grid.scale>0 && grid.scale<=10000) || grid.unit.length>12 ||
      !['both','dots','lines','blank'].includes(grid.style) || grid.origin.length!==2 ||
      !grid.origin.every(Number.isInteger) || !inside(grid,...grid.origin)) errors.push('Invalid grid scale, style, unit or origin.');
  const objects=input?.objects || [];
  const refs=new Map();
  const addSnap=p=>{
    if (p.length!==2 || !inside(grid,...p) || !p.every(n=>Number(n.toFixed(5))===n)) {
      errors.push('Invalid grid snap point.'); return;
    }
    if (!grid.snaps.some(([x,y])=>x===p[0] && y===p[1])) grid.snaps.push(p);
  };
  if (input?.snaps?.length>100) errors.push('Too many custom snap points.');
  else input?.snaps?.forEach(addSnap);
  const devices=new Set();
  // Only add fractional construction points that a question actually uses.
  const usedRefs=new Set(objects.flatMap(o=>o.coords).filter(c=>typeof c==='string'));
  for (const obj of objects) {
    const isLens=obj.kind==='lens';
    if (!isLens && !mirrorKinds.has(obj.kind)) continue;
    if (!obj.fixed || !idPattern.test(obj.name || '') || devices.has(obj.name) ||
        obj.coords.length!==2 || !obj.coords.every(Number.isInteger)) {
      errors.push('Lens or mirror needs a unique data-name and integer position.'); continue;
    }
    devices.add(obj.name);
    try {
      const device=isLens ? lensGeometry(obj) : mirrorGeometry(obj);
      if (isLens && !lensFits(grid,device)) errors.push('Lens extends outside the grid.');
      if (!isLens && ![device.top,device.bottom].every(p=>inside(grid,...p))) errors.push('Mirror extends outside the grid.');
      for (const [key,p] of Object.entries(device.points)) {
        const ref=obj.name+'.'+key;
        refs.set(ref,p);
        if (isLens && !usedRefs.has(ref)) continue;
        if (inside(grid,...p) && !p.every(Number.isInteger)) addSnap(p);
      }
    } catch (error) { errors.push(error.message); }
  }
  if (grid.targets && (grid.targets.length>961 || grid.targets.some(p=>p.length!==2 || !validPoint({...grid,targets:null},...p)))) {
    errors.push('Invalid grid targets.');
  }
  const ids=new Set();
  for (const source of objects) {
    const obj={...source,coords:source.coords.flatMap(c=>typeof c==='string' ? refs.get(c) || [NaN] : [c])};
    if (!kinds.has(obj.kind) && !(obj.fixed && (mirrorKinds.has(obj.kind) || ['axis','mirror','lens'].includes(obj.kind)))) errors.push('Invalid grid object kind.');
    if (obj.kind==='figure' && !Object.hasOwn(figureNames,obj.icon)) errors.push('Unknown figure icon.');
    if (obj.kind==='polygon' && !(Number.isInteger(obj.vertices) && obj.vertices>=3 && obj.vertices<=8)) errors.push('Use 3–8 polygon vertices.');
    if (!validCoords(obj.fixed ? {...grid,targets:null} : grid,obj,obj.coords)) errors.push('Invalid or unreachable coordinates for '+(obj.id || obj.kind));
    if (obj.kind==='mirror' && obj.coords[0]!==obj.coords[2]) errors.push('Mirror must be vertical.');
    if (!['small','normal','large'].includes(obj.size)) errors.push('Invalid grid size.');
    if (obj.kind==='label' && !obj.mark.trim()) errors.push('Grid label needs data-mark.');
    if (obj.kind==='image') {
      if (!obj.src || !obj.alt?.trim() || /^(?:[a-z]+:|\/\/)/i.test(obj.src) && !/^https?:\/\//i.test(obj.src)) errors.push('Grid image needs a safe image source and alt text.');
      if ((obj.box && (obj.box.length!==2 || !obj.box.every(n=>n>0 && n<=30))) ||
          obj.anchor.length!==2 || !obj.anchor.every(n=>n>=0 && n<=1)) errors.push('Invalid image box or anchor.');
    }
    if (obj.fixed) {
      if (obj.id!==undefined) errors.push('A grid object cannot be both fixed and movable.');
      grid.fixed.push(obj);
      continue;
    }
    if (!idPattern.test(obj.id || '') || ['constructor','prototype'].includes(obj.id) || ids.has(obj.id)) errors.push('Invalid or duplicate grid tool ID.');
    if (!obj.label.th || !obj.label.en) errors.push('Each grid tool needs Thai and English labels.');
    ids.add(obj.id);
    const {coords,...tool}=obj;
    grid.tools.push({...tool,answer:encodePlacement(obj,coords)});
  }
  if (!grid.tools.length || grid.tools.length>40 || grid.fixed.length>80) errors.push('Use 1–40 grid tools and at most 80 fixed objects.');
  return {grid,errors};
}

export function isStoredGridAnswer(grid,answer) {
  if (!grid || !answer || typeof answer!=='object' || Array.isArray(answer)) return false;
  return Object.entries(answer).every(([id,value])=>{
    const tool=grid.tools.find(tool=>tool.id===id);
    if (!tool || typeof value!=='string' || value.length>150 || !/^p-\d{1,2}(?:d\d{1,5})?(?:-\d{1,2}(?:d\d{1,5})?){1,15}$/.test(value)) return false;
    const coords=decodePlacement(value);
    return validCoords(grid,tool,coords) && value===encodePlacement(tool,coords);
  });
}
