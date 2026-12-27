import {drawFigure,lensGeometry,lensPath} from './quiz-grid-lens.js';
import {arcGeometry, mirrorGeometry, mirrorKinds, roundCell, shapeKinds} from './quiz-grid-geometry.js?v=lenses1';
import { decodePlacement, encodePlacement, isLine, validPoint, validCoords, snapPoint, pointCount } from './quiz-grid-model.js?v=lenses1';

const step = 40;
const coord = (grid,[x,y]) => '(' + roundCell(x-grid.origin[0]) + ', ' + roundCell(y-grid.origin[1]) + ')';
const pair = (lang, both) => (th, en) => both && th !== en ? th + ' / ' + en : lang === 'en' ? en : th;
const describe = (grid,value) => {
  const p = decodePlacement(value);
  return Array.from({length:p.length/2},(_,i)=>coord(grid,p.slice(2*i))).join(' → ');
};

export function gridText(grid, answer, lang) {
  return grid.tools.map(tool => tool.label[lang] + ' ' + (answer?.[tool.id] ? describe(grid,answer[tool.id]) : '—')).join('; ');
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
  function add(tag,attrs,parent=svg) {
    const node=svgNode(tag,attrs);
    parent.append(node);
    return node;
  }
  const line = (x1,y1,x2,y2,stroke,width,extra = {}) =>
    add('line', { x1,y1,x2,y2,stroke,'stroke-width':width,'stroke-linecap':'round',...extra });
  const text = (x,y,value,fill,size) => svg.append(svgNode('text', { x,y,fill,'text-anchor':'middle',
    'font-size':size,'font-weight':600,'paint-order':'stroke',stroke:'white','stroke-width':4 }, value));
  const dot = (cx,cy,r,fill) => add('circle',{cx,cy,r,fill});
  add('rect',{x:-44,y:-40,width:w+88,height:h+84,fill:'#fff',rx:12});
  if (grid.unit || grid.scale!==1) text(w/2,-17,label('1 ช่อง','1 square')+' = '+grid.scale+' '+grid.unit,'#435c70',15);
  const lines = ['both','lines'].includes(grid.style);
  const dots = ['both','dots'].includes(grid.style);
  for (let x=0; x<=grid.width; x++) {
    if (lines) line(x*step,0,x*step,h,'#e5ebef',1);
    text(x*step,h+27,String(x-grid.origin[0]),'#4b5e6e',15);
  }
  for (let y=0; y<=grid.height; y++) {
    const cy = h-y*step;
    if (lines) line(0,cy,w,cy,'#e5ebef',1);
    text(-25,cy+5,String(y-grid.origin[1]),'#4b5e6e',15);
    for (let x=0; x<=grid.width; x++) {
      const active = validPoint(grid,x,y);
      if (dots || (grid.targets && active)) dot(x*step,cy,active ? (grid.targets ? 5 : 2.5) : 1.7,active ? '#718498' : '#c6d1db');
    }
  }
  for (const [x,y] of grid.snaps) if (validPoint(grid,x,y)) dot(x*step,h-y*step,4,'#718498');
  function draw(obj, coords, color) {
    const [a,b,c,d] = coords;
    const x=a*step, y=h-b*step, u=c*step, v=h-d*step;
    const scale = {small:.75,normal:1,large:1.35}[obj.size];
    const size = 17 * scale;
    if (obj.kind === 'point') dot(x,y,7*scale,color);
    if (obj.kind === 'image') {
      const side = 48*scale;
      const [width,height] = obj.box ? obj.box.map(n=>n*step) : [side,side];
      const [ax,ay] = obj.anchor;
      const box={x:x-width*ax,y:y-height*ay,width,height};
      add('image',{...box,href:obj.src,'aria-label':obj.alt});
      if (!obj.fixed) add('rect',{...box,rx:5,fill:'none',stroke:color,'stroke-width':2,'stroke-dasharray':'6 5'});
    }
    if (obj.kind==='lens') {
      const {outline}=lensGeometry(obj);
      add('path',{'data-lens':obj.shape,transform:'translate('+x+' '+y+')',d:lensPath(outline,step),
        fill:'#93d7ec','fill-opacity':.36,stroke:'#226582','stroke-width':2.4});
      line(x,y-outline.half*step,x,y+outline.half*step,'#41768d',1.6,{'stroke-dasharray':'4 4'});
    } else if (obj.kind==='figure') {
      drawFigure(add,obj.icon,x,y,u,v,color);
    } else if (mirrorKinds.has(obj.kind)) {
      const {front,sign,top,bottom} = mirrorGeometry(obj);
      const X=top[0]*step, Y=h-top[1]*step, H=h-bottom[1]*step;
      const r=obj.radius*step;
      const edge=sign ? 'A '+r+' '+r+' 0 0 '+Number(sign<0)+' '+X+' '+H : 'L '+X+' '+H;
      add('path',{'data-mirror':obj.kind,d:'M '+X+' '+Y+' '+edge,fill:'none',stroke:color,'stroke-width':4});
      // Backing strokes follow the local normal, including near the rim.
      const span=sign ? Math.asin(obj.height/(2*obj.radius)) : 0;
      const n=Math.ceil((sign ? 2*span*r : H-Y)/14);
      for (let i=0;i<n;i++) {
        const t=(i+.5)/n, theta=(2*t-1)*span;
        const px=sign ? x+sign*r*(1-Math.cos(theta)) : x;
        const py=sign ? y+r*Math.sin(theta) : Y+t*(H-Y);
        const nx=-front*Math.cos(theta), ny=front*sign*Math.sin(theta);
        line(px,py,px+nx*10+ny*5,py+ny*10-nx*5,color,1.6);
      }
    } else if (shapeKinds.has(obj.kind)) {
      const pts=[];
      for (let i=0;i<coords.length;i+=2) pts.push([coords[i]*step,h-coords[i+1]*step]);
      const style={stroke:color,'stroke-width':3*scale,fill:'none','stroke-linejoin':'round'};
      const [l,k]=pts[2] || [];
      if (obj.kind==='circle') add('circle',{...style,cx:x,cy:y,r:Math.hypot(u-x,v-y)});
      if (obj.kind==='rectangle') add('rect',{...style,x:Math.min(x,u),y:Math.min(y,v),width:Math.abs(x-u),height:Math.abs(y-v)});
      if (obj.kind==='polygon' || obj.kind==='triangle') add('polygon',{...style,points:pts.join(' ')});
      if (obj.kind==='curve') {
        const cx=2*u-(x+l)/2, cy=2*v-(y+k)/2;
        add('path',{...style,d:['M',x,y,'Q',cx,cy,l,k].join(' ')});
      }
      if (obj.kind==='arc') {
        const {radius,large,sweep}=arcGeometry(pts.flat());
        add('path',{...style,d:['M',x,y,'A',radius,radius,0,large,sweep,l,k].join(' ')});
      }
      if (obj.kind==='angle') {
        add('polyline',{...style,points:pts.join(' ')});
        const r=Math.min(22,Math.hypot(x-u,y-v)/2,Math.hypot(l-u,k-v)/2);
        const tip=([px,py])=>[u+r*(px-u)/Math.hypot(px-u,py-v),v+r*(py-v)/Math.hypot(px-u,py-v)];
        const sweep=Number((x-u)*(k-v)>(y-v)*(l-u));
        add('path',{...style,d:['M',...tip(pts[0]),'A',r,r,0,0,sweep,...tip(pts[2])].join(' ')});
      }
    } else if (obj.kind === 'mirror') {
      const top=Math.min(y,v), bottom=Math.max(y,v);
      // Paraxial mirror plane, silvered on the right.
      line(x,top,x,bottom,color,4);
      for (let i=top;i<bottom;i+=13) line(x+2,i,x+11,i+9,color,1.8);
      for (const [end,dir] of [[top,1],[bottom,-1]]) line(x,end+dir*11,x-10,end,color,4);
    } else if (obj.kind === 'axis') line(x,y,u,v,'#485865',1.8,{'stroke-dasharray':'9 5'});
    else if (isLine(obj)) {
      const angle = Math.atan2(v-y,u-x)*180/Math.PI;
      line(x,y,u,v,color,3.5*scale,obj.kind==='dashed' ? {'stroke-dasharray':'8 6'} : {});
      if (obj.kind==='dimension') {
        for (const [px,py,rot] of [[x,y,angle+180],[u,v,angle]]) {
          add('path',{d:'M0 0 L-13 -6 L-13 6 Z',fill:color,transform:'translate('+px+' '+py+') rotate('+rot+')'});
        }
        text((x+u)/2,(y+v)/2-10,roundCell(Math.hypot(a-c,b-d)*grid.scale)+' '+grid.unit,color,size);
      }
      if (obj.kind === 'ray' || obj.kind === 'vector') {
        const t = obj.kind === 'ray' ? .62 : 1;
        add('path', {d:'M0 0 L-16 -7 L-13 0 L-16 7 Z',fill:color,
          transform:'translate('+(x+t*(u-x))+' '+(y+t*(v-y))+') rotate('+angle+') scale('+scale+')'});
      }
    }
    if (obj.mark) {
      const end = isLine(obj);
      const dy = obj.kind === 'label' ? 6 : (obj.fixed && !obj.below ? -13 : 24);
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
  let answer = {...value}, pending = [], drag = null, cursor = null;
  const nextTool = () => grid.tools.find(obj => !answer[obj.id]);
  let tool = nextTool() || grid.tools[0];
  const history = [], future = [];
  const root = document.createElement('section');
  root.className = 'quiz-grid';
  root.innerHTML = '<div class="grid-tools"></div><div class="grid-actions"><span></span><button type="button" data-grid-zoom></button><button type="button" data-grid-undo></button><button type="button" data-grid-redo></button><button type="button" data-grid-remove></button></div><div class="grid-scroll"><div class="grid-pad" tabindex="0" role="application"></div></div><div class="grid-status" aria-live="polite"></div>';
  const pick = selector => root.querySelector(selector);
  const board = pick('.grid-pad'), status = pick('.grid-status');
  const undo = pick('[data-grid-undo]'), remove = pick('[data-grid-remove]');
  const redo=pick('[data-grid-redo]');
  redo.textContent=label('ทำซ้ำ','Redo');
  undo.textContent = label('ย้อนกลับ','Undo');
  remove.textContent = label('ลบชิ้นนี้','Remove');
  const editable = () => !disabled && canEdit();
  board.setAttribute('aria-label',label('ใช้ปุ่มลูกศรเลือกจุด Enter เพื่อวาง Escape เพื่อยกเลิก','Arrow keys move, Enter places, Escape cancels') + (grid.snaps.length ? label(' S เลือกจุดพิเศษ',' S cycles snap points') : ''));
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
    button.onclick = () => { if (editable()) { tool = obj; pending=[]; drag = cursor = null; render(); } };
    pick('.grid-tools').append(button);
    return button;
  });
  // Provide an exact tap alternative on small screens. Include all candidates,
  // never information about whether a point belongs to the solution.
  if (!disabled && grid.snaps.length && grid.fixed.some(obj=>obj.kind==='lens')) {
    const picker=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent=label('เลือกจุดที่อยู่ชิดกัน','Choose closely spaced points');
    picker.append(summary);
    const candidates=new Map();
    for (const point of grid.snaps) {
      for (const p of [point,point.map(Math.round)]) {
        if (validPoint(grid,...p)) candidates.set(p.join(','),p);
      }
    }
    for (const p of [...candidates.values()].sort(([x,y],[u,v])=>x-u || y-v)) {
      const button=document.createElement('button');
      button.type='button';
      button.textContent=coord(grid,p);
      button.onclick=()=>{cursor=null; place(p);};
      picker.append(button);
    }
    root.append(picker);
  }
  function point(event) {
    const matrix = board.querySelector('svg').getScreenCTM();
    if (!matrix) return null;
    const p = new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    return snapPoint(grid,p.x/step,grid.height-p.y/step);
  }
  function render() {
    buttons.forEach((btn,i) => {
      btn.disabled = disabled;
      btn.setAttribute('aria-pressed', String(grid.tools[i] === tool));
      const placed = answer[grid.tools[i].id];
      btn.dataset.placed = String(Boolean(placed));
      btn.title = placed ? describe(grid,placed) : '';
    });
    undo.disabled = disabled || (!pending.length && !history.length);
    redo.disabled = disabled || !future.length || !!pending.length;
    remove.disabled = disabled || !answer[tool.id];
    const count = Object.keys(answer).length + '/' + buttons.length;
    pick('.grid-actions span').textContent = label('วางแล้ว','Placed') + ' ' + count;
    const svg = gridDrawing(grid, answer, language, bilingual);
    for (const pos of [...pending,cursor]) if (pos) svg.append(svgNode('circle', {
      cx:pos[0]*step,cy:(grid.height-pos[1])*step,r:12,fill:'none',stroke:'#b54a09','stroke-width':3,
    }));
    board.replaceChildren(svg);
    const n=pointCount(tool);
    const hint = n===1 ? label('แตะจุดที่จะวาง','Tap a point')
      : n>2 ? label('แตะจุดที่','Tap point')+' '+(pending.length+1)+'/'+n
      : pending.length ? label('เลือกปลายจาก ','Choose the end from ') + coord(grid,pending[0])
        : label('แตะต้นแล้วแตะปลาย หรือลากเชื่อมสองจุด','Tap start and end, or drag between dots');
    status.textContent = disabled ? gridText(grid,answer,language) :
      label(tool.label.th,tool.label.en) + ' · ' + hint + (cursor ? ' · '+coord(grid,cursor) : '');
  }
  function save(next, {remember = true, advance = false} = {}) {
    if (!editable()) return;
    if (remember) {
      future.length=0;
      history.push({answer,tool});
      if (history.length > 100) history.shift();
    }
    answer = next;
    if (advance) tool = nextTool() || tool;
    pending=[]; drag=null;
    onChange(answer);
    render();
  }
  function place(pos) {
    if (!editable() || !pos || !validPoint(grid,...pos)) return;
    if (pending.some(p=>p[0]===pos[0] && p[1]===pos[1])) { pending=[]; render(); return; }
    pending.push(pos);
    if (pending.length < pointCount(tool)) {render();return;}
    const coords=pending.flat();
    if (!validCoords(grid,tool,coords)) {
      pending=[];render();
      status.textContent=label('รูปนี้สร้างไม่ได้ ลองเลือกจุดใหม่','Invalid shape. Choose the points again.');
      return;
    }
    save({...answer,[tool.id]:encodePlacement(tool,coords)}, {advance:true});
  }
  function restore(from,to) {
    if (!editable() || !from.length) return;
    to.push({answer,tool});
    const prev=from.pop();
    tool=prev.tool;
    save(prev.answer,{remember:false});
  }
  undo.onclick = () => {
    if (pending.length) { pending.pop(); render(); return; }
    restore(history,future);
  };
  redo.onclick=()=>restore(future,history);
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
    const [x,y]=pending.at(-1) || drag.pos;
    const preview = svgNode('g',{'data-preview':'',stroke:'#ba530a',fill:'none','stroke-width':3});
    if (pointCount(tool)>1) preview.append(svgNode('line',{x1:x*step,y1:(grid.height-y)*step,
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
    if (pointCount(tool)===2 && !pending.length && (origin[0] !== pos[0] || origin[1] !== pos[1])) pending=[origin];
    place(pos);
  };
  board.onpointercancel = () => { drag=null; render(); };
  board.onkeydown = event => {
    if (!editable()) return;
    const moves = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
    if (event.key === 'Escape') { pending=[]; cursor=null; render(); return; }
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); place(cursor); return; }
    if (event.key.toLowerCase()==='s' && grid.snaps.length) {
      event.preventDefault();
      const choices=grid.snaps.filter(p=>validPoint(grid,...p));
      cursor=choices[(choices.indexOf(cursor)+1)%choices.length] || null;
      render();return;
    }
    if (!Object.hasOwn(moves,event.key)) return;
    event.preventDefault();
    const [dx,dy]=moves[event.key];
    if (!cursor) cursor=grid.targets?.[0] || [0,0];
    else {
      let [x,y]=cursor.map(Math.round);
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
