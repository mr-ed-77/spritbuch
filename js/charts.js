// Spritbuch – schlanke SVG-Diagramme (Linie & Säulen) mit Hover-Layer
const NS = 'http://www.w3.org/2000/svg';
const tip = () => document.getElementById('tooltip');

function el(name, attrs = {}, parent) {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
}

export function niceTicks(min, max, count = 4) {
  if (min === max) { min -= 1; max += 1; }
  const span = max - min;
  const step0 = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const norm = step0 / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(10));
  return { lo, hi, ticks, step };
}

export function showTip(html, x, y) {
  const t = tip();
  t.innerHTML = html;
  t.hidden = false;
  const r = t.getBoundingClientRect();
  let left = x + 14, top = y - r.height - 12;
  if (left + r.width > window.innerWidth - 8) left = x - r.width - 14;
  if (left < 8) left = 8;
  if (top < 8) top = y + 18;
  t.style.left = left + 'px';
  t.style.top = top + 'px';
}
export function hideTip() { tip().hidden = true; }

const toTime = d => new Date(d + 'T12:00:00').getTime();
const shortDate = t => new Date(t).toLocaleDateString('de-DE', { month: 'short', year: '2-digit' });

/**
 * Liniendiagramm über die Zeit.
 * opts: { series: [{name, color, wash, points:[{date, value, row}]}], ref: {value, label}, yFmt, endFmt, tipFmt(point, series), height, zero }
 */
export function lineChart(container, opts) {
  container.innerHTML = '';
  const W = Math.max(280, container.clientWidth || 320);
  const H = opts.height ?? 200;
  const m = { l: 40, r: 56, t: 14, b: 26 };
  const series = opts.series.filter(s => s.points.length);
  if (!series.length) return;
  const allPts = series.flatMap(s => s.points);
  const ts = allPts.map(p => toTime(p.date));
  let x0 = Math.min(...ts), x1 = Math.max(...ts);
  if (x0 === x1) { x0 -= 86400000 * 15; x1 += 86400000 * 15; }
  const vals = allPts.map(p => p.value).concat(opts.ref ? [opts.ref.value] : []);
  let vmin = Math.min(...vals), vmax = Math.max(...vals);
  if (opts.zero) vmin = 0;
  const pad = (vmax - vmin) * 0.12 || vmax * 0.1 || 1;
  const yt = niceTicks(opts.zero ? 0 : Math.max(0, vmin - pad), vmax + pad, 4);
  const X = t => m.l + (t - x0) / (x1 - x0) * (W - m.l - m.r);
  const Y = v => m.t + (1 - (v - yt.lo) / (yt.hi - yt.lo)) * (H - m.t - m.b);

  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opts.label ?? 'Diagramm' }, container);
  const grid = el('g', { class: 'grid' }, svg);
  const axis = el('g', { class: 'axis' }, svg);
  for (const v of yt.ticks) {
    el('line', { x1: m.l, x2: W - m.r + 8, y1: Y(v), y2: Y(v) }, grid);
    el('text', { x: m.l - 8, y: Y(v) + 4, 'text-anchor': 'end' }, axis).textContent = opts.yFmt(v);
  }
  // x-Achse: Monatslabels
  const nTicks = Math.max(2, Math.min(6, Math.floor((W - m.l - m.r) / 70)));
  const lastLbl = new Set();
  for (let i = 0; i < nTicks; i++) {
    const t = x0 + (x1 - x0) * (i / (nTicks - 1));
    const lbl = shortDate(t);
    if (lastLbl.has(lbl)) continue; lastLbl.add(lbl);
    el('text', { x: X(t), y: H - 6, 'text-anchor': i === 0 ? 'start' : i === nTicks - 1 ? 'end' : 'middle' }, axis).textContent = lbl;
  }

  // Referenzlinie (Durchschnitt)
  if (opts.ref && opts.ref.value != null) {
    const y = Y(opts.ref.value);
    el('line', { x1: m.l, x2: W - m.r + 8, y1: y, y2: y, stroke: 'var(--ref)', 'stroke-width': 1 }, svg);
    el('text', { x: W - m.r + 12, y: y + 4, class: 'lbl-muted' }, svg).textContent = opts.ref.label;
  }

  const showDots = allPts.length <= 40;
  const dotLayers = [];
  for (const s of series) {
    const pts = s.points.map(p => [X(toTime(p.date)), Y(p.value)]);
    if (s.wash && pts.length > 1) {
      const d = `M${pts[0][0]},${Y(yt.lo)} ` + pts.map(p => `L${p[0]},${p[1]}`).join(' ') + ` L${pts.at(-1)[0]},${Y(yt.lo)} Z`;
      el('path', { d, fill: s.wash, stroke: 'none' }, svg);
    }
    if (pts.length > 1) {
      el('path', { d: 'M' + pts.map(p => p.join(',')).join(' L'), fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
    }
    const g = el('g', {}, svg);
    pts.forEach((p, i) => {
      if (showDots || i === pts.length - 1) el('circle', { cx: p[0], cy: p[1], r: 4, fill: s.color, stroke: 'var(--surface-1)', 'stroke-width': 2 }, g);
    });
    dotLayers.push({ s, pts });
  }
  // Direkte Endlabels (nur wenn sie sich nicht überlappen)
  const ends = dotLayers.map(d => ({ y: d.pts.at(-1)[1], x: d.pts.at(-1)[0], v: d.s.points.at(-1).value }));
  // Bei mehr als 4 Linien oder zu engen Enden: keine Endlabels (Legende + Tooltip tragen die Werte)
  const ys = ends.map(e => e.y).sort((a, b) => a - b);
  const collide = ends.length > 4 || ys.some((y, i) => i > 0 && y - ys[i - 1] < 16);
  if (!collide && opts.endFmt) {
    for (const e of ends) el('text', { x: e.x + 8, y: e.y + 4, class: 'lbl' }, svg).textContent = opts.endFmt(e.v);
  }

  // Hover-Layer: Fadenkreuz + Tooltip
  const cross = el('line', { class: 'crosshair', y1: m.t, y2: H - m.b, visibility: 'hidden' }, svg);
  const hi = el('g', {}, svg);
  const hit = el('rect', { x: m.l - 10, y: 0, width: W - m.l - m.r + 20, height: H, fill: 'transparent' }, svg);
  const onMove = ev => {
    const rect = svg.getBoundingClientRect();
    const px = (ev.clientX - rect.left) * (W / rect.width);
    // nächster Punkt über alle Serien
    let best = null;
    for (const d of dotLayers) d.pts.forEach((p, i) => {
      const dist = Math.abs(p[0] - px);
      if (!best || dist < best.dist) best = { dist, x: p[0], date: d.s.points[i].date };
    });
    if (!best) return;
    cross.setAttribute('x1', best.x); cross.setAttribute('x2', best.x); cross.setAttribute('visibility', 'visible');
    hi.innerHTML = '';
    const rowsHtml = [];
    for (const d of dotLayers) {
      // Punkt dieser Serie, der dem gewählten x am nächsten ist (gleiches Datum bevorzugt)
      let bi = -1, bd = Infinity;
      d.pts.forEach((p, i) => { const dd = Math.abs(p[0] - best.x); if (dd < bd) { bd = dd; bi = i; } });
      if (bi < 0 || bd > 24) continue;
      const p = d.pts[bi];
      el('circle', { cx: p[0], cy: p[1], r: 6, fill: d.s.color, stroke: 'var(--surface-1)', 'stroke-width': 2 }, hi);
      rowsHtml.push(opts.tipFmt(d.s.points[bi], d.s, dotLayers.length > 1));
    }
    showTip(rowsHtml.join('<hr style="border:0;border-top:1px solid var(--border);margin:6px 0">'), ev.clientX, ev.clientY);
  };
  const onLeave = () => { cross.setAttribute('visibility', 'hidden'); hi.innerHTML = ''; hideTip(); };
  hit.addEventListener('pointermove', onMove);
  hit.addEventListener('pointerdown', onMove);
  hit.addEventListener('pointerleave', onLeave);
  hit.addEventListener('pointercancel', onLeave);
}

/**
 * Säulendiagramm (einzeln oder gruppiert).
 * opts: { categories: [{key,label}], series: [{name,color,values:[]}], yFmt, capFmt, tipFmt(catIndex), height }
 */
export function columnChart(container, opts) {
  container.innerHTML = '';
  const W = Math.max(280, container.clientWidth || 320);
  const H = opts.height ?? 200;
  const m = { l: 44, r: 8, t: 20, b: 26 };
  const cats = opts.categories;
  const series = opts.series;
  if (!cats.length) return;
  const max = Math.max(0, ...series.flatMap(s => s.values));
  const yt = niceTicks(0, max || 1, 4);
  const Y = v => m.t + (1 - v / yt.hi) * (H - m.t - m.b);
  const band = (W - m.l - m.r) / cats.length;
  const gap = 2;
  const barW = Math.min(24, (band * 0.72 - gap * (series.length - 1)) / series.length);
  const groupW = barW * series.length + gap * (series.length - 1);

  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opts.label ?? 'Diagramm' }, container);
  const grid = el('g', { class: 'grid' }, svg);
  const axis = el('g', { class: 'axis' }, svg);
  for (const v of yt.ticks) {
    el('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v) }, grid);
    el('text', { x: m.l - 8, y: Y(v) + 4, 'text-anchor': 'end' }, axis).textContent = opts.yFmt(v);
  }
  const every = Math.ceil(cats.length / Math.max(1, Math.floor((W - m.l - m.r) / 44)));
  cats.forEach((c, i) => {
    if ((cats.length - 1 - i) % every !== 0) return;
    el('text', { x: m.l + band * i + band / 2, y: H - 6, 'text-anchor': 'middle' }, axis).textContent = c.label;
  });

  const hlBand = el('rect', { y: m.t - 6, height: H - m.t - m.b + 6, width: band, fill: 'var(--surface-2)', visibility: 'hidden', rx: 6 }, svg);
  svg.appendChild(hlBand);
  const bars = el('g', {}, svg);
  const r = Math.min(4, barW / 2);
  // Selektive Labels: bei einer Serie Maximum + letzter Wert
  let labelIdx = new Set();
  if (series.length === 1 && opts.capFmt) {
    const v = series[0].values;
    const mi = v.indexOf(Math.max(...v));
    labelIdx = new Set([mi, v.length - 1].filter(i => v[i] > 0));
  }
  cats.forEach((c, i) => {
    const gx = m.l + band * i + (band - groupW) / 2;
    series.forEach((s, si) => {
      const v = s.values[i];
      if (!(v > 0)) return;
      const x = gx + si * (barW + gap), y = Y(v), y0 = Y(0);
      const h = y0 - y;
      const rr = Math.min(r, h);
      const d = `M${x},${y0} L${x},${y + rr} Q${x},${y} ${x + rr},${y} L${x + barW - rr},${y} Q${x + barW},${y} ${x + barW},${y + rr} L${x + barW},${y0} Z`;
      el('path', { d, fill: s.color }, bars);
      if (labelIdx.has(i)) el('text', { x: x + barW / 2, y: y - 5, 'text-anchor': 'middle', class: 'lbl' }, svg).textContent = opts.capFmt(v);
    });
  });
  el('line', { class: 'baseline', x1: m.l, x2: W - m.r, y1: Y(0), y2: Y(0) }, svg);

  const hit = el('rect', { x: m.l, y: 0, width: W - m.l - m.r, height: H, fill: 'transparent' }, svg);
  const onMove = ev => {
    const rect = svg.getBoundingClientRect();
    const px = (ev.clientX - rect.left) * (W / rect.width);
    const i = Math.max(0, Math.min(cats.length - 1, Math.floor((px - m.l) / band)));
    hlBand.setAttribute('x', m.l + band * i);
    hlBand.setAttribute('visibility', 'visible');
    showTip(opts.tipFmt(i), ev.clientX, ev.clientY);
  };
  const onLeave = () => { hlBand.setAttribute('visibility', 'hidden'); hideTip(); };
  hit.addEventListener('pointermove', onMove);
  hit.addEventListener('pointerdown', onMove);
  hit.addEventListener('pointerleave', onLeave);
  hit.addEventListener('pointercancel', onLeave);
}
