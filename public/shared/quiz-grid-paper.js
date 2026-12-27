// All dimensions are for the printed sheet. The exercise's units stay in the SVG.
const sizes = {
  fit: ['เต็มพื้นที่', 'Fit to page'],
  compact: ['ประหยัดกระดาษ', 'Compact'],
  5: ['ช่องละ 5 มม.', '5 mm squares'],
  10: ['ช่องละ 10 มม.', '10 mm squares'],
};

function node(tag, cls, text) {
  const el = document.createElement(tag);
  el.className = cls;
  if (text) el.textContent = text;
  return el;
}

// Maximum board size is 30 × 30. Split through a shared cell, never stretch
// the drawing or discard the part outside the portrait page.
function spans(n, limit) {
  if (n <= limit) return [[0,n]];
  const middle = Math.ceil(n/2);
  return [[0,middle+1],[middle,n]];
}

export function gridSheets(grid, size) {
  const {width:w, height:h} = grid;
  const exact = size === '5' || size === '10';
  const compact = size === 'compact';
  const mm = exact ? Number(size) :
    Math.min((compact ? 130 : 178)/(w+2.2), (compact ? 74 : 145)/(h+2.1));
  const cols = spans(w, size === '10' ? 15 : 30);
  const rows = spans(h, size === '10' ? 16 : 30);
  return rows.flatMap(([top,bottom]) => cols.map(([left,right]) => {
    const x = left ? left-.25 : -1.1;
    const y = top ? top-.25 : -1;
    return {mm, exact, x, y, left, right, top, bottom,
      width:right+(right===w ? 1.1 : .25)-x,
      height:bottom+(bottom===h ? 1.1 : .25)-y};
  }));
}

export function gridPaperOptions(host, label) {
  const box = node('div','grid-paper-settings');
  const field = node('label','');
  const title = node('span','');
  const select = node('select','');
  select.dataset.gridPrintSize = '';
  const color = node('label','');
  const mono = node('input','');
  mono.type = 'checkbox';
  mono.checked = true;
  mono.dataset.gridMono = '';
  const ink = node('span','');
  const hint = node('div','grid-paper-hint');
  hint.setAttribute('role','status');
  field.append(title,select);
  color.append(mono,ink);
  box.append(field,color,hint);
  host.append(box);
  const options = () => ({size:select.value || 'fit', mono:mono.checked});
  function update(grids) {
    box.hidden = !grids.length;
    if (box.hidden) return;
    const {size} = options();
    title.textContent = label('ขนาดกริดบน A4','Grid size on A4');
    ink.textContent = label('ขาวดำคมชัด','High contrast B&W');
    select.replaceChildren(...['fit','compact','5','10'].map(key => new Option(label(...sizes[key]),key)));
    select.value = size;
    select.onchange = () => update(grids);
    const split = grids.filter(g => gridSheets(g,size).length > 1).length;
    const note = size === 'compact' ? label('จัดหลายข้อต่อหน้าเมื่อพื้นที่พอ','Fits multiple questions per page when possible.') :
      size === 'fit' ? label('ปรับขนาดตามพื้นที่โดยคงช่องจัตุรัส','Fits the page with square cells.') :
      label('พิมพ์ A4 ที่ 100% ปิดการย่อให้พอดี แล้ววัดแถบ 5 ซม.','Use A4 at 100%, turn off Fit and check the 5 cm bar.');
    hint.textContent = note + (split ? ' ' + label('แบ่งกระดาน '+split+' ข้อ ให้ซ้อนกัน 1 ช่อง',
      split+(split===1?' board':' boards')+' split across sheets. Overlap one square.') : '');
  }
  box.hidden = true;
  return {options,update};
}

function contrast(svg) {
  for (const el of svg.querySelectorAll('[stroke],[fill]')) {
    const stroke = el.getAttribute('stroke');
    const fill = el.getAttribute('fill');
    if (stroke === '#e5ebef') {
      el.setAttribute('stroke','#aaa');
      el.setAttribute('stroke-width','1.25');
    } else if (stroke && !['white','#fff','none'].includes(stroke)) {
      el.setAttribute('stroke',stroke === '#485865' ? '#444' : '#111');
    }
    if (fill && !['white','#fff','none'].includes(fill)) {
      const grey = fill === '#718498' ? '#555' : fill === '#c6d1db' ? '#aaa' :
        el.closest('[data-figure]') && !['#243447','#a53d18'].includes(fill) ? '#ddd' :
        el.hasAttribute('data-lens') ? '#bbb' : '#111';
      el.setAttribute('fill',grey);
    }
  }
  for (const img of svg.querySelectorAll('image')) img.style.filter = 'grayscale(1)';
}

export function paperBoards(source, grid, {size,mono}, label, index) {
  const sheets = gridSheets(grid,size);
  const step = source.viewBox.baseVal.width / (grid.width+2.2);
  if (mono) contrast(source);
  // Keep tick labels legible on small prints, without changing the geometry.
  if (sheets[0].mm < 6) {
    for (const text of source.querySelectorAll('text[font-size="15"]')) {
      text.setAttribute('font-size','18');
      if (text.getAttribute('x')==='-25') text.setAttribute('x','-23');
    }
  }
  if (sheets.length>1) {
    // A title centred across the seam would be cut in two. Repeat it in the caption.
    source.querySelector('text[y="-17"]')?.remove();
  }
  return sheets.map((s,i) => {
    const tile = node('div','grid-paper-tile');
    const svg = sheets.length>1 ? source.cloneNode(true) : source;
    svg.setAttribute('viewBox',[s.x,s.y,s.width,s.height].map(n=>n*step).join(' '));
    svg.style.setProperty('--board-width',s.width*s.mm+'mm');
    svg.style.setProperty('--board-height',s.height*s.mm+'mm');
    tile.append(svg);
    if (s.exact) {
      const caption = node('div','grid-paper-scale');
      if (sheets.length>1) {
        const [ox,oy] = grid.origin;
        const area = 'x '+(s.left-ox)+'–'+(s.right-ox)+' · y '+(grid.height-s.bottom-oy)+'–'+(grid.height-s.top-oy);
        const unit = grid.unit || grid.scale!==1 ? ' · '+label('1 ช่อง','1 square')+' = '+grid.scale+' '+grid.unit : '';
        caption.append(node('b','', (index ? '#'+index+' · ' : '')+(i+1)+'/'+sheets.length+' · '+area+unit));
      }
      caption.append(node('span','',label('ช่องละ '+size+' มม.',size+' mm squares')),
        node('span','grid-paper-rule','5 cm'));
      tile.append(caption);
    }
    return tile;
  });
}
