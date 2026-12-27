import { decodePlacement, encodePlacement, isLine, validPoint } from './quiz-grid-model.js';

const step = 40;
const coord = ([x,y]) => '(' + x + ', ' + y + ')';
const pair = (lang, both) => (th, en) => both && th !== en ? th + ' / ' + en : lang === 'en' ? en : th;
const describe = value => {
  const p = decodePlacement(value);
  return coord(p) + (p.length === 4 ? ' → ' + coord(p.slice(2)) : '');
};

export function gridText(grid, answer, lang) {
  return grid.tools.map(tool => tool.label[lang] + ' ' + (answer?.[tool.id] ? describe(answer[tool.id]) : '—')).join('; ');
}

function svgNode(tag, attrs, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (text) node.textContent = text;
  return node;
}

// One drawing routine for the editor, review, evidence and all Quiz papers.
// The answer key is passed explicitly only when a solution is requested.
export function gridDrawing(grid, answer, lang, both = false) {
  const label = pair(lang, both);
  const w = grid.width * step, h = grid.height * step;
  const svg = svgNode('svg', {
    viewBox: '-44 -40 ' + (w + 88) + ' ' + (h + 84), width: w + 88, height: h + 84,
    class: 'quiz-grid-figure', role: 'img', 'font-family': 'system-ui, sans-serif',
    'aria-label': label('กระดานจุด', 'Dot grid') + ' ' + grid.width + ' × ' + grid.height,
  });
  const add = (...args) => svg.append(svgNode(...args));
  const line = (x1,y1,x2,y2,stroke,width,extra = {}) =>
    add('line', { x1,y1,x2,y2,stroke,'stroke-width':width,'stroke-linecap':'round',...extra });
  const text = (x,y,value,fill,size) => add('text', { x,y,fill,'text-anchor':'middle',
    'font-size':size,'font-weight':600,'paint-order':'stroke',stroke:'white','stroke-width':4 }, value);
  const dot = (cx,cy,r,fill) => add('circle',{cx,cy,r,fill});
  add('rect',{x:-44,y:-40,width:w+88,height:h+84,fill:'#fff',rx:12});
  for (let x=0; x<=grid.width; x++) {
    line(x*step,0,x*step,h,'#e5ebef',1);
    text(x*step,h+27,x.toString(),'#4b5e6e',15);
  }
  for (let y=0; y<=grid.height; y++) {
    const cy = h-y*step;
    line(0,cy,w,cy,'#e5ebef',1);
    text(-25,cy+5,y.toString(),'#4b5e6e',15);
    for (let x=0; x<=grid.width; x++) {
      const active = validPoint(grid,x,y);
      dot(x*step,cy,active ? (grid.targets ? 5 : 2.5) : 1.7,active ? '#718498' : '#c6d1db');
    }
  }
  function draw(obj, [a,b,c,d], color) {
    const x=a*step, y=h-b*step, u=c*step, v=h-d*step;
    const scale = {small:.75,normal:1,large:1.35}[obj.size];
    const size = 17 * scale;
    if (obj.kind === 'point') dot(x,y,7*scale,color);
    if (obj.kind === 'image') {
      const side = 48*scale;
      add('image',{href:obj.src,x:x-side/2,y:y-side/2,width:side,height:side,'aria-label':obj.alt});
    }
    if (obj.kind === 'mirror') {
      const top=Math.min(y,v), bottom=Math.max(y,v);
      // Paraxial mirror plane, silvered on the right.
      line(x,top,x,bottom,color,4);
      for (let i=top;i<bottom;i+=13) line(x+2,i,x+11,i+9,color,1.8);
      for (const [end,dir] of [[top,1],[bottom,-1]]) line(x,end+dir*11,x-10,end,color,4);
    } else if (obj.kind === 'axis') line(x,y,u,v,'#485865',1.8,{'stroke-dasharray':'9 5'});
    else if (isLine(obj)) {
      const angle = Math.atan2(v-y,u-x)*180/Math.PI;
      line(x,y,u,v,color,3.5*scale);
      if (obj.kind !== 'segment') {
        const t = obj.kind === 'ray' ? .62 : 1;
        add('path', {d:'M0 0 L-16 -7 L-13 0 L-16 7 Z',fill:color,
          transform:'translate('+(x+t*(u-x))+' '+(y+t*(v-y))+') rotate('+angle+') scale('+scale+')'});
      }
    }
    if (obj.mark) {
      const end = isLine(obj);
      const dy = obj.kind === 'label' ? 6 : (obj.fixed ? -13 : 24);
      text(end ? u : x,(end ? v : y)+dy,obj.mark,color,size);
    }
  }
  for (const obj of grid.fixed) draw(obj,obj.coords,'#243447');
  for (const tool of grid.tools) {
    if (answer?.[tool.id]) draw(tool,decodePlacement(answer[tool.id]),isLine(tool) ? '#096397' : '#a53d18');
  }
  return svg;
}

export function mountGrid(target, {question, value, disabled, language, bilingual, onChange, canEdit}) {
  const grid = question.grid;
  const label = pair(language,bilingual);
  let answer = {...value}, start = null, drag = null, cursor = null;
  const nextTool = () => grid.tools.find(obj => !answer[obj.id]);
  let tool = nextTool() || grid.tools[0];
  const history = [];
  const root = document.createElement('section');
  root.className = 'quiz-grid';
  root.innerHTML = '<div class="grid-tools"></div><div class="grid-actions"><span></span><button type="button" data-grid-zoom></button><button type="button" data-grid-undo></button><button type="button" data-grid-remove></button></div><div class="grid-scroll"><div class="grid-pad" tabindex="0" role="application"></div></div><div class="grid-status" aria-live="polite"></div>';
  const pick = selector => root.querySelector(selector);
  const board = pick('.grid-pad'), status = pick('.grid-status');
  const undo = pick('[data-grid-undo]'), remove = pick('[data-grid-remove]');
  undo.textContent = label('ย้อนกลับ','Undo');
  remove.textContent = label('ลบชิ้นนี้','Remove');
  const editable = () => !disabled && canEdit();
  board.setAttribute('aria-label',label('ใช้ปุ่มลูกศรเลือกจุด Enter เพื่อวาง Escape เพื่อยกเลิก','Arrow keys move, Enter places, Escape cancels'));
  const zoom = pick('[data-grid-zoom]');
  zoom.textContent = label('ขยาย','Zoom');
  zoom.onclick = () => {
    const large = !board.style.minWidth;
    board.style.minWidth = large ? (grid.width+2)*44 + 'px' : '';
    board.style.touchAction = large ? 'pan-x' : 'none';
    zoom.textContent = large ? label('พอดี','Fit') : label('ขยาย','Zoom');
  };
  const buttons = grid.tools.map((obj,i) => {
    const button = document.createElement('button');
    button.type='button';
    button.dataset.gridPick = obj.id;
    button.textContent = (i+1) + '. ' + label(obj.label.th,obj.label.en);
    button.onclick = () => { if (editable()) { tool = obj; start = drag = null; render(); } };
    pick('.grid-tools').append(button);
    return button;
  });
  function point(event) {
    const matrix = board.querySelector('svg').getScreenCTM();
    if (!matrix) return null;
    const p = new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    const x = Math.round(p.x/step), y = grid.height-Math.round(p.y/step);
    return validPoint(grid,x,y) ? [x,y] : null;
  }
  function render() {
    buttons.forEach((btn,i) => {
      btn.disabled = disabled;
      btn.setAttribute('aria-pressed', String(grid.tools[i] === tool));
      const placed = answer[grid.tools[i].id];
      btn.dataset.placed = String(Boolean(placed));
      btn.title = placed ? describe(placed) : '';
    });
    undo.disabled = disabled || (!start && !history.length);
    remove.disabled = disabled || !answer[tool.id];
    const count = Object.keys(answer).length + '/' + buttons.length;
    pick('.grid-actions span').textContent = label('วางแล้ว','Placed') + ' ' + count;
    const svg = gridDrawing(grid, answer, language, bilingual);
    for (const pos of [start,cursor]) if (pos) svg.append(svgNode('circle', {
      cx:pos[0]*step,cy:(grid.height-pos[1])*step,r:12,fill:'none',stroke:'#b54a09','stroke-width':3,
    }));
    board.replaceChildren(svg);
    const hint = !isLine(tool) ? label('แตะจุดที่จะวาง','Tap a point')
      : start ? label('เลือกปลายจาก ','Choose the end from ') + coord(start)
        : label('แตะต้นแล้วแตะปลาย หรือลากเชื่อมสองจุด','Tap start and end, or drag between dots');
    status.textContent = disabled ? gridText(grid,answer,language) :
      label(tool.label.th,tool.label.en) + ' · ' + hint + (cursor ? ' · '+coord(cursor) : '');
  }
  function save(next, {remember = true, advance = false} = {}) {
    if (!editable()) return;
    if (remember) {
      history.push({answer,tool});
      if (history.length > 100) history.shift();
    }
    answer = next;
    if (advance) tool = nextTool() || tool;
    start = drag = null;
    onChange(answer);
    render();
  }
  function place(pos) {
    if (!editable() || !pos || !validPoint(grid,...pos)) return;
    if (isLine(tool) && !start) { start = pos; render(); return; }
    if (start && start[0] === pos[0] && start[1] === pos[1]) { start=null; render(); return; }
    const next = {...answer,[tool.id]:encodePlacement(tool,start ? [...start,...pos] : pos)};
    save(next, {advance:true});
  }
  undo.onclick = () => {
    if (!editable()) return;
    if (start) { start=null; render(); return; }
    const prev=history.pop();
    if (prev) { tool=prev.tool; save(prev.answer, {remember:false}); }
  };
  remove.onclick = () => {
    const next={...answer};
    delete next[tool.id];
    save(next);
  };
  board.onpointerdown = event => {
    if (!editable() || !event.isPrimary || event.button !== 0) return;
    const pos=point(event);
    if (!pos) return;
    cursor = null;
    drag={id:event.pointerId,pos};
    board.setPointerCapture(event.pointerId);
  };
  board.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    const svg=board.querySelector('svg');
    svg.querySelector('[data-preview]')?.remove();
    const pos=point(event);
    if (!pos) return;
    const [x,y]=start || drag.pos;
    const preview = svgNode('g',{'data-preview':'',stroke:'#ba530a',fill:'none','stroke-width':3});
    if (isLine(tool)) preview.append(svgNode('line',{x1:x*step,y1:(grid.height-y)*step,
      x2:pos[0]*step,y2:(grid.height-pos[1])*step,'stroke-dasharray':'7 4'}));
    preview.append(svgNode('circle',{cx:pos[0]*step,cy:(grid.height-pos[1])*step,r:10}));
    svg.append(preview);
  };
  board.onpointerup = event => {
    if (drag?.id !== event.pointerId) return;
    const pos=point(event), origin=drag.pos;
    drag=null;
    board.querySelector('[data-preview]')?.remove();
    if (!pos) return;
    if (isLine(tool) && !start && (origin[0] !== pos[0] || origin[1] !== pos[1])) start=origin;
    place(pos);
  };
  board.onpointercancel = () => { drag=null; render(); };
  board.onkeydown = event => {
    if (!editable()) return;
    const moves = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
    if (event.key === 'Escape') { start = cursor = null; render(); return; }
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); place(cursor); return; }
    if (!Object.hasOwn(moves,event.key)) return;
    event.preventDefault();
    const [dx,dy]=moves[event.key];
    if (!cursor) cursor=grid.targets?.[0] || [0,0];
    else {
      let [x,y]=cursor;
      x=Math.max(0,Math.min(grid.width,x+dx));
      y=Math.max(0,Math.min(grid.height,y+dy));
      cursor=[x,y];
    }
    render();
  };
  target.replaceChildren(root);
  render();
  return { destroy() { root.remove(); } };
}
