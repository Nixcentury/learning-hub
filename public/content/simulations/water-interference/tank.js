import { resolveSimulation } from '../../../shared/simulation-catalog.js';
import { initialState, measure, loci, locusX } from './model.js';
import { waterRenderer } from './water.js';

const $ = (id) => document.getElementById(id);
const ink = $('ink'),
  ctx = ink.getContext('2d');
const simId = document.documentElement.dataset.activityId;
const sliders = [
  ['wavelength', 'ความยาวคลื่น λ', 'Wavelength λ', 1, 5, 0.1, 'cm'],
  ['separation', 'ระยะห่าง d', 'Spacing d', 2, 15, 0.1, 'cm'],
  ['amplitude', 'แอมพลิจูด A', 'Amplitude A', 0.1, 1.5, 0.1, '×'],
];
const layers = [
  ['nodes', 'แนวบัพ N', 'Nodes N'],
  ['antinodes', 'แนวปฏิบัพ A', 'Antinodes A'],
  ['axis', 'แนวกลาง', 'Centre line'],
  ['labels', 'อันดับแนว', 'Orders'],
  ['probe', 'จุดวัด', 'Probe'],
  ['paths', 'ทางเดิน r₁, r₂', 'Paths r₁, r₂'],
  ['lengths', 'ระยะ x, L, d', 'Lengths x, L, d'],
  ['angle', 'มุม θ', 'Angle θ'],
  ['delta', 'ผลต่าง Δr', 'Path diff. Δr'],
  ['fronts', 'สัน–ท้องคลื่น', 'Wavefronts'],
];
let settings = {},
  s = initialState(),
  lang = 'th',
  both = false;
let lastOverlay = '';
let view,
  last = 0,
  requested = 0,
  inView = true;
const t = (th, en) => (both ? th + ' / ' + en : lang === 'en' ? en : th);
const point = () => s.points[s.probe];
const enabled = (key) => s.layers.has(key);
const num = (n) => n.toFixed(2);
const surface = waterRenderer($('water'), schedule);
const wavePair = () => s.s1 && s.s2;

function controls() {
  $('speed').setAttribute('aria-label', t('ความเร็วการเล่น', 'Playback speed'));
  $('P').title = t('วัดที่ P · ใกล้แหล่งกำเนิด', 'P · Near sources');
  $('Q').title = t('วัดที่ Q · มุมมองไกล', 'Q · Wide view');
  $('title').textContent = t('การแทรกสอดของคลื่นน้ำ', 'Water wave interference');
  $('reset').textContent = t('เริ่มใหม่', 'Reset');
  $('same').textContent = t('ตรงกัน', 'In phase') + ' 0°';
  $('opposite').textContent = t('ตรงข้าม', 'Opposite') + ' 180°';
  $('step').textContent = '▷│';
  $('step').title = t('เดินหน้า 1/24 รอบ', 'Advance 1/24 cycle');
  $('step').setAttribute('aria-label', $('step').title);
  $('layer-title').textContent = t('แสดงบนภาพ', 'Overlays');
  $('clear').textContent = t('ซ่อนทั้งหมด', 'Hide all');
  $('formula-title').textContent = t('สูตรและเงื่อนไขการแทรกสอด', 'Interference formulas');
  ink.setAttribute(
    'aria-label',
    t('แตะหรือลากจุดวัด ใช้ลูกศรเพื่อเลื่อน', 'Tap, drag or use arrow keys to move the probe'),
  );
  $('adjust').replaceChildren();
  for (const [key, th, en, min, max, step, unit] of sliders) {
    const title = t(th, en) + ' (' + unit + ')';
    const row = document.createElement('div');
    row.innerHTML = `<label class="control">${title}<input type="number" id="${key}"></label><input type="range" id="${key}-range">`;
    const [field, range] = row.querySelectorAll('input');
    for (const input of [field, range]) {
      Object.assign(input, { min, max, step, value: s[key] });
      input.setAttribute('aria-label', title);
    }
    range.oninput = () => {
      s[key] = +range.value;
      field.value = s[key];
      update();
    };
    field.onchange = () => {
      if (Number.isFinite(field.valueAsNumber)) {
        range.value = field.value;
        range.oninput();
      } else field.value = s[key];
    };
    $('adjust').append(row);
  }
  $('layers').replaceChildren();
  for (const [key, th, en] of layers) {
    const item = document.createElement('label'),
      input = document.createElement('input');
    input.type = 'checkbox';
    input.id = key;
    input.onchange = () => {
      if (input.checked) s.layers.add(key);
      else s.layers.delete(key);
      if (['lengths', 'angle', 'paths', 'delta'].includes(key) && input.checked) s.layers.add('probe');
      if (key === 'probe' && !input.checked)
        for (const k of ['lengths', 'angle', 'paths', 'delta']) s.layers.delete(k);
      update();
    };
    item.append(input, t(th, en));
    $('layers').append(item);
  }
  update();
}

function formulas() {
  const opposite = s.phase === 180;
  const m0 = 'Δr = mλ &nbsp; (m = 0, 1, 2, …)';
  const m1 = 'Δr = (m − ½)λ &nbsp; (m = 1, 2, …)';
  const g = measure(s, point());
  const m = t('นับ m จากแนวกลางออกไปทั้งสองด้าน', 'Count m outwards on each side of the centre line');
  $('math').innerHTML = `
    <small>${t('แบบจำลองคลื่นวงกลม ความถี่และแอมพลิจูดเท่ากัน ไม่คิดการลดทอน', 'Equal frequency and amplitude, no attenuation')}</small>
    <b>${opposite ? $('opposite').textContent : $('same').textContent}</b>
    ${
      wavePair()
        ? `<small>${m}</small><div>${t('ปฏิบัพ · เสริมกัน', 'Antinodes · constructive')}<br>${opposite ? m1 : m0}</div>
    <div>${t('บัพ · หักล้างกัน', 'Nodes · destructive')}<br>${opposite ? m0 : m1}</div>`
        : t('เปิดทั้งสองแหล่งเพื่อดูเงื่อนไขการแทรกสอด', 'Enable both sources for interference conditions.')
    }
    <div>${t('ระยะจริง', 'Exact paths')}<br>r₁ = √[L² + (x + d/2)²]<br>r₂ = √[L² + (x − d/2)²]<br>Δr = |r₁ − r₂|</div>
    <div>${t('บริเวณไกล', 'Far field')} (√[L² + x²] ≫ d)<br>Δr ≈ d |sin θ|<br>Δr ≈ d |x| / √[L² + x²]</div>
    <div>${t('บริเวณไกลและมุมเล็ก', 'Far field and small angle')} (|x| ≪ L)<br>Δr ≈ d |x| / L</div>
    <small>${t('x วัดจากแนวกลาง ขวามือเป็นบวก · L วัดตามแนวกลาง · θ วัดจากแนวกลาง', 'x is the signed offset, positive to the right. L is the axial distance. θ is measured from the centre line.')}</small>
    ${enabled('delta') && wavePair() ? `<div>${s.probe} · Δr = ${num(g.delta)} cm<br>d |sin θ| = ${num(g.angular)} cm</div>` : ''}`;
}

function update() {
  lastOverlay = '';
  $('play').textContent = s.running ? t('Ⅱ หยุด', 'Ⅱ Pause') : t('▷ เล่น', '▷ Play');
  $('speed').value = s.speed;
  for (const [key, on] of Object.entries({
    same: s.phase === 0,
    opposite: s.phase === 180,
    s1: s.s1,
    s2: s.s2,
    P: s.probe === 'P' && enabled('probe'),
    Q: s.probe === 'Q' && enabled('probe'),
  }))
    $(key).setAttribute('aria-pressed', String(on));
  for (const [key] of layers) {
    $(key).disabled = !wavePair() && ['nodes', 'antinodes', 'delta', 'labels'].includes(key);
    $(key).checked = enabled(key) && !$(key).disabled;
  }
  $('help').textContent =
    t(
      'แตะผิวน้ำหรือลากจุดวัด · เลือก P หรือ Q เพื่อเปลี่ยนมุมมอง',
      'Tap or drag on water · select P or Q to switch views',
    ) + (enabled('fronts') ? t(' · เส้นทึบคือสัน เส้นประคือท้อง', ' · Solid crests, dashed troughs') : '');
  readings();
  schedule();
}

function readings() {
  const g = measure(s, point()),
    values = [];
  if (s.probe === 'Q') values.push(t('Q · มุมมองไกล', 'Q · Wide view'));
  if (enabled('lengths'))
    values.push(
      'x = ' + num(point().x) + ' cm',
      'L = ' + num(point().L) + ' cm',
      'd = ' + num(s.separation) + ' cm',
    );
  if (enabled('paths')) values.push('r₁ = ' + num(g.r1) + ' cm', 'r₂ = ' + num(g.r2) + ' cm');
  if (enabled('angle')) values.push('θ = ' + num(g.theta) + '°');
  if (enabled('delta') && wavePair()) {
    const sign = (value) => (Math.abs(Number(num(value)) - value) < 1e-9 ? ' = ' : ' ≈ ');
    values.push('Δr' + sign(g.delta) + num(g.delta) + ' cm', 'Δr/λ' + sign(g.ratio) + num(g.ratio));
  }
  $('readings').replaceChildren(
    ...values.map((value) => {
      const tag = document.createElement('span');
      tag.textContent = value;
      return tag;
    }),
  );
  if ($('formulas').open) formulas();
}

function overlay() {
  const { w, h, width, baseline } = view,
    scale = w / width;
  const { x, L } = point(),
    d = s.separation;
  const unit = w / ink.clientWidth;
  const offset = (unit / scale) * 16;
  const X = (x) => w / 2 + x * scale,
    Y = (L) => h * (1 - baseline) - L * scale;
  const white = '#ffffff',
    amber = '#ffe19b',
    mint = '#91fff1';
  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = 1.55 * unit;
  ctx.font = '600 ' + 13 * unit + 'px system-ui';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.shadowColor = '#00151f';
  ctx.shadowBlur = 3 * unit;
  function text(str, a, b, color = white) {
    const size = ctx.measureText(str).width + 10 * unit;
    const px = Math.min(w - size / 2, Math.max(size / 2, X(a)));
    const py = Math.min(h - 11 * unit, Math.max(11 * unit, Y(b)));
    ctx.fillStyle = '#112738d9';
    ctx.fillRect(px - size / 2, py - 10 * unit, size, 20 * unit);
    ctx.fillStyle = color;
    ctx.fillText(str, px, py);
  }
  function line(x1, y1, x2, y2, color = white, dash = false) {
    ctx.setLineDash(dash ? [5 * unit, 5 * unit] : []);
    ctx.beginPath();
    ctx.moveTo(X(x1), Y(y1));
    ctx.lineTo(X(x2), Y(y2));
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  if (enabled('axis')) line(0, 0, 0, view.height, white, true);
  if (enabled('fronts')) {
    ctx.save();
    ctx.lineWidth = unit;
    ctx.strokeStyle = '#ffffffb5';
    for (const sign of [-1, 1]) {
      if (!(sign < 0 ? s.s1 : s.s2)) continue;
      for (const trough of [0, 0.5]) {
        const shift = s.time / (Math.PI * 2) + trough + (sign > 0 ? s.phase / 360 : 0);
        ctx.setLineDash(trough ? [4 * unit, 5 * unit] : []);
        for (let r = (shift % 1) * s.wavelength; r < Math.hypot(width, view.height); r += s.wavelength) {
          ctx.beginPath();
          ctx.arc(X((sign * d) / 2), Y(0), scale * r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  if (enabled('nodes') || enabled('antinodes')) {
    for (const { node, delta, order } of loci(s)) {
      if (!enabled(node ? 'nodes' : 'antinodes')) continue;
      const color = node ? amber : mint;
      for (const sign of delta ? [-1, 1] : [1]) {
        const a = (l) => sign * locusX(d, delta, l);
        ctx.setLineDash(node ? [6 * unit, 4 * unit] : []);
        ctx.strokeStyle = color;
        ctx.beginPath();
        for (let i = 0; i <= 180; i++) {
          const l = (i / 180) * view.height;
          ctx.lineTo(X(a(l)), Y(l));
        }
        ctx.stroke();
        if (enabled('labels')) {
          let l = view.height * (node ? 0.73 : 0.82);
          while (Math.abs(a(l)) > width * 0.465 && l > 0.01) l *= 0.96;
          text((node ? 'N' : 'A') + order, a(l), l, color);
        }
      }
    }
  }
  if (enabled('paths')) {
    line(-d / 2, 0, x, L, amber);
    line(d / 2, 0, x, L, mint);
    const gap = Math.max(d / 4, offset);
    text('r₁', x / 2 - gap, L / 2, amber);
    text('r₂', x / 2 + gap, L / 2, mint);
  }
  if (enabled('lengths')) {
    line(-d / 2, -offset, d / 2, -offset);
    text('d', 0, -offset);
    line(0, L, x, L);
    text('x', x / 2, L + offset);
    line(0, 0, 0, L);
    text('L', -offset, L / 2);
  }
  if (enabled('angle')) {
    line(0, 0, x, L, white, true);
    line(0, 0, 0, view.height, white, true);
    const theta = Math.atan2(x, L),
      radius = Math.min(46 * unit, Math.hypot(x, L) * scale * 0.8);
    ctx.setLineDash([]);
    ctx.strokeStyle = white;
    ctx.beginPath();
    ctx.arc(X(0), Y(0), radius, -Math.PI / 2, -Math.PI / 2 + theta, theta < 0);
    ctx.stroke();
    text('θ', (Math.sin(theta / 2) * radius) / scale, (Math.cos(theta / 2) * radius) / scale);
  }
  for (const sign of [-1, 1]) {
    const active = sign < 0 ? s.s1 : s.s2;
    const px = X((sign * d) / 2),
      py = Y(0);
    const pin = ctx.createRadialGradient(px - unit * 1.6, py - unit * 2, 0.2 * unit, px, py, 5 * unit);
    pin.addColorStop(0, active ? 'white' : '#a5afb7');
    pin.addColorStop(0.5, '#6e808c');
    pin.addColorStop(1, '#0e2230');
    ctx.fillStyle = pin;
    ctx.beginPath();
    ctx.arc(px, py, 5 * unit, 0, 2 * Math.PI);
    ctx.fill();
    if (enabled('paths') || enabled('lengths')) text(sign < 0 ? 'S₁' : 'S₂', sign * (d / 2 + offset), 0);
  }
  if (enabled('probe')) {
    ctx.setLineDash([]);
    ctx.strokeStyle = white;
    ctx.fillStyle = '#173748';
    ctx.beginPath();
    ctx.arc(X(x), Y(L), 5 * unit, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    text(s.probe, x + (x < 0 ? -offset : offset), L + offset);
  }
}

function schedule() {
  if (!requested && inView && !document.hidden) requested = requestAnimationFrame(draw);
}
function draw(now) {
  requested = 0;
  if (s.running && last)
    s.time =
      (s.time + (Math.min(0.06, (now - last) / 1000) * s.speed * 2 * Math.PI * 2) / s.wavelength) %
      (2 * Math.PI);
  last = now;
  const w = ink.clientWidth,
    h = ink.clientHeight;
  if (w < 32 || h < 32) return;
  const dpi = Math.min(devicePixelRatio, 2, 1500 / w, 1200 / h);
  const baseline = 0.14;
  const span =
    s.probe === 'Q'
      ? Math.max(1.48 * s.farDistance, (1.38 * s.farDistance * w) / h, 20)
      : Math.max(21, (15 * w) / h);
  // Preserve the measured coordinates if a floating window changes aspect ratio.
  const width = Math.max(
    span,
    (2 * Math.abs(point().x)) / (1 - 12 / w),
    (point().L * w) / (h * (1 - baseline) - 6),
  );

  view = { w: Math.round(w * dpi), h: Math.round(h * dpi), width, height: (width * h) / w, baseline };
  if (ink.width !== view.w || ink.height !== view.h) {
    ink.width = view.w;
    ink.height = view.h;
  }
  surface(s, view);
  if (!lastOverlay || enabled('fronts') || lastOverlay !== view.w + '-' + view.h) {
    overlay();
    lastOverlay = view.w + '-' + view.h;
  }
  if (s.running && (s.s1 || s.s2)) schedule();
}

function move(x, L) {
  const padding = (8 * view.width) / ink.clientWidth;
  point().x = Math.max(-view.width / 2 + padding, Math.min(view.width / 2 - padding, x));
  point().L = Math.max(0, Math.min(view.height * (1 - view.baseline) - padding, L));
  s.layers.add('probe');
  update();
}
function pointer(event) {
  if (!view) return;
  const box = ink.getBoundingClientRect();
  move(
    ((event.clientX - box.left) / box.width - 0.5) * view.width,
    (1 - view.baseline - (event.clientY - box.top) / box.height) * view.height,
  );
}
ink.onpointerdown = (event) => {
  if (event.button !== 0) return;
  ink.setPointerCapture(event.pointerId);
  pointer(event);
};
ink.onpointermove = (e) => {
  if (ink.hasPointerCapture(e.pointerId)) pointer(e);
};
ink.onkeydown = (e) => {
  if (!e.key.startsWith('Arrow') || !view) return;
  e.preventDefault();
  const step = e.shiftKey ? 1 : 0.1;
  move(
    point().x + step * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')),
    point().L + step * ((e.key === 'ArrowUp') - (e.key === 'ArrowDown')),
  );
};
for (const [id, phase] of [
  ['same', 0],
  ['opposite', 180],
])
  $(id).onclick = () => {
    s.phase = phase;
    update();
  };
for (const id of ['s1', 's2'])
  $(id).onclick = () => {
    s[id] = !s[id];
    update();
  };
for (const id of ['P', 'Q'])
  $(id).onclick = () => {
    s.probe = id;
    s.layers.add('probe');
    update();
  };
$('play').onclick = () => {
  s.running = !s.running;
  last = 0;
  update();
};
$('step').onclick = () => {
  s.running = false;
  s.time = (s.time + Math.PI / 12) % (2 * Math.PI);
  update();
};
$('speed').onchange = () => {
  s.speed = +$('speed').value;
};
$('clear').onclick = () => {
  s.layers.clear();
  update();
};
$('formulas').ontoggle = () => {
  if ($('formulas').open) formulas();
};
function reset() {
  s = initialState(settings);
  s.running &&= !matchMedia('(prefers-reduced-motion: reduce)').matches;
  last = 0;
  $('formulas').open = false;
  controls();
}
$('reset').onclick = reset;
let applied = '';
window.addEventListener('message', (event) => {
  const m = event.data;
  if (event.origin !== location.origin || event.source !== parent || m?.type !== 'learning-hub-context')
    return;
  const changed = lang !== m.language || both !== Boolean(m.bilingual);
  lang = m.language;
  both = Boolean(m.bilingual);
  const id = m.content?.contentId;
  if (typeof id === 'string' && id.startsWith(simId + '--') && id !== applied) {
    const sim = resolveSimulation(simId, id.slice(simId.length + 2));
    if (sim) {
      settings = sim.settings;
      applied = id;
      reset();
      return;
    }
  }
  if (changed) controls();
});
new ResizeObserver(schedule).observe(ink);
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  last = 0;
  schedule();
}).observe(ink);
document.addEventListener('visibilitychange', schedule);
reset();
if (parent !== window) parent.postMessage({ type: 'learning-hub-tool-ready' }, location.origin);
