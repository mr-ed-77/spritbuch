// Spritbuch – Haupt-App
import { store, uid, MAX_VEHICLES } from './store.js';
import {
  analyze, stats, preview, parseNum, today, monthsAgo,
  fmtKm, fmtL, fmtEur, fmtPrice, fmtCons, fmtDate, fmtMonth, fmtMonthLong, fmtNum0, fmtNum1, fmtNum2,
} from './calc.js';
import { lineChart, columnChart, hideTip } from './charts.js';
import { disconnect, getStatus as syncStatus } from './sync.js';
import { initSync, renderSync } from './syncui.js';

export const APP_VERSION = '1.3.0';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FUELS = ['Benzin', 'Diesel', 'Autogas', 'Sonstiges'];

// Farbe folgt dem Fahrzeug (fester Slot), nicht seiner Position in der Liste
const vColor = id => `var(--series-${(store.vehicle(id)?.color ?? 0) + 1})`;
const vWash = id => `color-mix(in srgb, ${vColor(id)} 10%, transparent)`;
const curVehicle = () => store.vehicle(store.get().prefs.vehicleId) ?? store.get().vehicles[0];

let view = 'add';
let compare = false; // Vergleichsansicht im Dashboard

// =====================================================================
// Navigation
// =====================================================================
function go(v) {
  view = v;
  if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
  $$('.view').forEach(s => (s.hidden = s.dataset.view !== v));
  $$('.bottomnav button').forEach(b => b.dataset.nav === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  hideTip();
  render();
  window.scrollTo({ top: 0 });
}
$$('.bottomnav button').forEach(b => b.addEventListener('click', () => go(b.dataset.nav)));
window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v && v !== view && $(`[data-view="${v}"]`)) go(v); });

// Links wie <a href="#help" data-help="helpSync"> öffnen direkt den passenden Hilfe-Abschnitt
document.addEventListener('click', e => {
  const id = e.target.closest('[data-help]')?.dataset.help;
  if (!id) return;
  e.preventDefault();
  go('help');
  $('#' + id).open = true;
  $('#' + id).scrollIntoView({ block: 'start' });
});

function render() {
  renderVehicleSwitch();
  if (view === 'add') renderAdd();
  if (view === 'dash') renderDash();
  if (view === 'list') renderList();
  if (view === 'settings') renderSettings();
}

function renderVehicleSwitch() {
  const s = store.get();
  const box = $('#vehicleSwitch');
  if (s.vehicles.length < 2) compare = false;
  box.hidden = view === 'settings' || view === 'help' || s.vehicles.length < 2;
  const chips = s.vehicles.map(v => `
    <button class="vchip" role="tab" data-vid="${v.id}" aria-selected="${!(view === 'dash' && compare) && v.id === s.prefs.vehicleId}">
      <span class="dot" style="background:${vColor(v.id)}"></span>${esc(v.name)}</button>`);
  if (view === 'dash') chips.push(`<button class="vchip" role="tab" data-vid="cmp" aria-selected="${compare}">
      <span class="dot" style="background:conic-gradient(${s.vehicles.map((v, i, a) => `${vColor(v.id)} ${i / a.length * 100}% ${(i + 1) / a.length * 100}%`).join(',')})"></span>Vergleich</button>`);
  box.innerHTML = chips.join('');
  $$('.vchip', box).forEach(b => b.addEventListener('click', () => {
    if (b.dataset.vid === 'cmp') { compare = true; render(); return; }
    compare = false;
    if (b.dataset.vid !== store.get().prefs.vehicleId) store.setPref('vehicleId', b.dataset.vid);
    else render();
  }));
}

// =====================================================================
// Tanken – Eingabe
// =====================================================================
const form = $('#addForm');
const inKm = $('#inKm'), inLiters = $('#inLiters'), inCost = $('#inCost'), inDate = $('#inDate'), inFull = $('#inFull'), inNote = $('#inNote');
let formVehicle = null;

const inKm2 = $('#inKm2'), inPrevFull = $('#inPrevFull');

function lastEntry(vid) { return store.entriesFor(vid).at(-1) ?? null; }
function getMode(vid) {
  const p = store.get().prefs;
  return p.mode[vid] ?? p.lastMode ?? 'odo';
}

function renderAdd() {
  const v = curVehicle();
  if (formVehicle !== v.id) { formVehicle = v.id; $('#formError').textContent = ''; }
  if (!inDate.value) inDate.value = today();
  const last = lastEntry(v.id);
  const st = stats(store.entriesFor(v.id));
  const s = store.get();
  const welcome = !s.entries.length
    ? `<br><span class="muted">Mehrere Fahrzeuge? Unter <a href="#settings">Einstellungen</a> kannst du weitere anlegen und benennen.</span>` : '';
  $('#lastInfo').innerHTML = last
    ? `Letzte Tankung <strong>${esc(v.name)}</strong>: ${fmtDate(last.date)} · <strong>${fmtKm(last.odo)}</strong>${st.avgCons != null ? ` · Ø ${fmtCons(st.avgCons)}` : ''}`
    : `Erste Tankung für <strong>${esc(v.name)}</strong>. Gib den aktuellen km-Stand <em>und</em> – falls bekannt – die gefahrenen km seit der letzten Tankung (Tageskilometerzähler) ein. Dann berechne ich den Verbrauch sofort.${welcome}`;
  const mode = getMode(v.id);
  $$('#addForm .seg-btn').forEach(b => b.setAttribute('aria-checked', b.dataset.mode === mode));
  // Erste Tankung: beide Werte abfragen
  $('#firstBlock').hidden = !!last;
  if (!last) {
    $('#lblKm').textContent = mode === 'odo' ? 'Aktueller km-Stand' : 'Gefahrene km seit der letzten Tankung';
    $('#lblKm2').innerHTML = mode === 'odo' ? 'Gefahrene km seit der letzten Tankung <small>(Tageskilometer, optional)</small>' : 'Aktueller km-Stand';
    inKm.placeholder = mode === 'odo' ? 'z. B. 45 850' : 'z. B. 650';
    inKm2.placeholder = mode === 'odo' ? 'z. B. 650' : 'z. B. 45 850';
    inKm2.required = mode === 'trip';
  } else {
    $('#lblKm').textContent = mode === 'odo' ? 'Aktueller km-Stand' : 'Gefahrene km seit der letzten Tankung';
    inKm.placeholder = mode === 'odo' ? `größer als ${fmtNum0(last.odo)}` : 'z. B. 650';
    inKm2.required = false;
  }
  updateHints();
}

$$('#addForm .seg-btn').forEach(b => b.addEventListener('click', () => {
  const v = curVehicle();
  const old = getMode(v.id);
  if (old === b.dataset.mode) return;
  // Eingegebene Werte mitnehmen, damit nichts verloren geht
  const last = lastEntry(v.id);
  if (!last) {
    [inKm.value, inKm2.value] = [inKm2.value, inKm.value];
  } else {
    const n = parseNum(inKm.value, true);
    if (isFinite(n)) inKm.value = b.dataset.mode === 'trip' ? String(n - last.odo) : String(last.odo + n);
  }
  store.setMode(v.id, b.dataset.mode);
  inKm.focus();
}));

/** Liest die km-Felder und liefert {odo, trip} (trip nur bei erster Tankung optional). */
function readKm(last, mode) {
  const a = parseNum(inKm.value, true);
  if (last) return mode === 'odo' ? { odo: a, trip: a - last.odo } : { odo: last.odo + a, trip: a };
  const b = inKm2.value.trim() ? parseNum(inKm2.value, true) : NaN;
  return mode === 'odo' ? { odo: a, trip: b } : { odo: b, trip: a };
}

function updateHints() {
  const v = curVehicle();
  const last = lastEntry(v.id);
  const mode = getMode(v.id);
  const hint = $('#kmHint'), hint2 = $('#km2Hint');
  hint.className = 'hint'; hint2.className = 'hint';
  hint.innerHTML = ''; hint2.innerHTML = '';
  const { odo, trip } = readKm(last, mode);
  if (last) {
    if (!inKm.value.trim()) hint.innerHTML = mode === 'odo' ? 'Ich berechne daraus die gefahrenen Kilometer.' : 'Ich berechne daraus den neuen km-Stand.';
    else if (mode === 'odo' && isFinite(odo)) {
      if (trip <= 0) { hint.className = 'hint warn'; hint.innerHTML = `Liegt vor der letzten Tankung (${fmtKm(last.odo)}) – wird als Nachtrag einsortiert.`; }
      else hint.innerHTML = `→ <strong>${fmtKm(trip)}</strong> seit der letzten Tankung`;
    } else if (mode === 'trip' && isFinite(trip)) {
      if (trip <= 0) { hint.className = 'hint bad'; hint.textContent = 'Bitte eine positive Strecke angeben.'; }
      else hint.innerHTML = `→ neuer km-Stand <strong>${fmtKm(odo)}</strong>`;
    }
  } else {
    $('#prevFullWrap').hidden = !(trip > 0);
    if (odo > 0 && trip > 0) {
      if (trip >= odo) { hint2.className = 'hint bad'; hint2.textContent = 'Die gefahrenen km sind größer als der km-Stand.'; }
      else hint2.innerHTML = `→ letzte Tankung war bei <strong>${fmtKm(odo - trip)}</strong>`;
    } else if (mode === 'odo' && !(trip > 0)) {
      hint2.textContent = 'Leer lassen, wenn unbekannt – dann gibt es den ersten Verbrauch ab der nächsten Tankung.';
    }
  }
  const l = parseNum(inLiters.value), c = parseNum(inCost.value);
  $('#priceHint').innerHTML = l > 0 && c > 0 ? `→ Literpreis <strong>${fmtPrice(c / l)}</strong>` : '';
}
[inKm, inKm2, inLiters, inCost].forEach(i => i.addEventListener('input', updateHints));
// Enter springt ins nächste Feld
inKm.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ($('#firstBlock').hidden ? inLiters : inKm2).focus(); } });
inKm2.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); inLiters.focus(); } });
inLiters.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); inCost.focus(); } });

form.addEventListener('submit', e => {
  e.preventDefault();
  const v = curVehicle();
  const last = lastEntry(v.id);
  const mode = getMode(v.id);
  const { odo, trip } = readKm(last, mode);
  const liters = parseNum(inLiters.value);
  const costRaw = inCost.value.trim();
  const cost = costRaw ? parseNum(costRaw) : null;
  const err = $('#formError');
  err.textContent = '';
  const fail = (msg, el) => { err.textContent = msg; el.focus(); };
  const odoInput = !last && mode === 'trip' ? inKm2 : inKm;
  const tripInput = !last && mode === 'odo' ? inKm2 : inKm;
  if (mode === 'trip' && !(trip > 0)) return fail('Bitte die gefahrenen Kilometer eingeben.', tripInput);
  if (!(odo > 0)) return fail(!last && mode === 'trip' ? 'Bitte zusätzlich den aktuellen km-Stand eingeben.' : 'Bitte den km-Stand eingeben.', odoInput);
  if (!last && inKm2.value.trim() && !(trip > 0)) return fail('Die gefahrenen km sind keine gültige Zahl.', inKm2);
  if (!last && trip >= odo) return fail('Die gefahrenen km sind größer als der km-Stand.', tripInput);
  if (!isFinite(liters) || liters <= 0) return fail('Bitte die getankten Liter eingeben.', inLiters);
  if (costRaw && !isFinite(cost)) return fail('Der Betrag ist keine gültige Zahl.', inCost);
  const date = inDate.value || today();
  const candidate = { odo, liters, cost, full: inFull.checked, gap: false, date, note: inNote.value.trim() };
  // Erste Tankung mit Tageskilometern: berechneter Startpunkt = km-Stand der letzten (nicht erfassten) Tankung
  const start = !last && trip > 0
    ? { id: '__start__', vehicleId: v.id, date, odo: odo - trip, liters: 0, cost: null, full: inPrevFull.checked, gap: false, start: true, note: 'Startpunkt aus Tageskilometern', created: Date.now() - 1 }
    : null;
  openConfirm(v, candidate, mode, start);
});


// ---------------------------------------------------------------------
// Prüf-Dialog: "Stimmt das so?"
// ---------------------------------------------------------------------
const confirmDlg = $('#confirmDlg');
function openConfirm(v, cand, mode, start = null) {
  const entries = start ? [...store.entriesFor(v.id), start] : store.entriesFor(v.id);
  const p = preview(v, entries, cand);
  const odoDerived = mode === 'trip' && !start && !!p.prev;
  const kmDerived = mode === 'odo' && !start;
  const rows = [];
  rows.push(row('Fahrzeug', `${esc(v.name)}`));
  rows.push(row('Datum', fmtDate(cand.date)));
  if (p.prev?.start) rows.push(row('Letzte Tankung <small>(aus Tageskilometern berechnet)</small>', `${fmtKm(p.prev.odo)} <small>${p.prev.full ? 'voll' : 'teilweise'}</small>`, true));
  else if (p.prev) rows.push(row('Vorherige Tankung', `${fmtDate(p.prev.date)} · ${fmtKm(p.prev.odo)}`));
  rows.push(row(`km-Stand${odoDerived ? ' <small>(berechnet)</small>' : ''}`, fmtKm(cand.odo), odoDerived));
  if (p.km != null) rows.push(row(`Gefahren${kmDerived ? ' <small>(berechnet)</small>' : ''}`, fmtKm(p.km), kmDerived));
  rows.push(row('Getankt', `${fmtL(cand.liters)} <small>${cand.full ? 'voll' : 'teilweise'}</small>`));
  if (cand.cost != null) rows.push(row('Betrag', `${fmtEur(cand.cost)}<br><small>${fmtPrice(p.ppl)}</small>`, false));
  if (p.cons != null) {
    const diff = p.cons - p.expected;
    rows.push(`<tr class="result"><td>Verbrauch</td><td>${fmtCons(p.cons)}${p.expectedIsAvg ? `<br><small>${diff >= 0 ? '+' : '−'}${fmtNum1(Math.abs(diff))} ggü. Ø ${fmtNum1(p.expected)}</small>` : ''}</td></tr>`);
  }
  const notices = [
    ...p.errors.map(t => notice('bad', '!', t)),
    ...p.warnings.map(t => notice('warn', '!', t)),
    ...p.infos.map(t => notice('info', 'i', t)),
  ];
  $('#confirmTitle').textContent = p.errors.length ? 'Da stimmt etwas nicht' : p.warnings.length ? 'Bitte kurz prüfen' : 'Stimmt das so?';
  $('#confirmBody').innerHTML = `<table class="calc-table">${rows.join('')}</table>${notices.length ? `<div class="stack" style="margin-top:12px">${notices.join('')}</div>` : ''}`;

  const actions = $('#confirmActions');
  actions.className = 'dlg-actions col';
  const btns = [];
  const canGap = !p.errors.length && p.prev && !p.next && !start;
  const gapFirst = canGap && p.suggestGap; // vermutete Lücke → das ist die naheliegende Antwort
  const okBtn = `<button type="button" class="btn ${gapFirst ? '' : 'primary'}" data-act="ok">${gapFirst ? 'Nein, die Werte stimmen – speichern' : p.warnings.length ? 'Trotzdem korrekt – speichern' : 'Ja, stimmt – speichern'}</button>`;
  const gapBtn = `<button type="button" class="btn ${gapFirst ? 'primary' : ''}" data-act="gap">Ich habe eine Tankung vergessen</button>`;
  if (gapFirst) btns.push(gapBtn, okBtn);
  else {
    if (!p.errors.length) btns.push(okBtn);
    if (canGap) btns.push(gapBtn);
  }
  btns.push(`<button type="button" class="btn" data-act="edit">Korrigieren</button>`);
  actions.innerHTML = btns.join('') + (canGap ? `<p class="muted small" style="margin:4px 0 0">„Tankung vergessen“: Die gefahrenen km werden gezählt, aber dieser Abschnitt fließt nicht in den Verbrauch ein. Du kannst die fehlende Tankung auch später mit ihrem km-Stand nachtragen.</p>` : '');
  $$('button', actions).forEach(b => b.addEventListener('click', () => {
    const act = b.dataset.act;
    confirmDlg.close();
    if (act === 'edit') { inKm.focus(); return; }
    const entry = { ...cand, vehicleId: v.id, gap: act === 'gap' };
    if (p.closesGap) store.updateEntry(p.next.id, { gap: false });
    const added = store.addEntries(start ? [{ ...start, id: undefined }, entry] : [entry]);
    const saved = added.at(-1);
    const after = analyze(store.entriesFor(v.id)).find(r => r.e.id === saved.id);
    resetForm();
    toast(after?.cons != null ? `Gespeichert · ${fmtCons(after.cons)}` : 'Tankung gespeichert', () => {
      added.forEach(a => store.removeEntry(a.id));
      if (p.closesGap) store.updateEntry(p.next.id, { gap: true });
    });
    go('dash');
  }));
  confirmDlg.showModal();
  $('button', actions)?.focus();
}
const row = (k, v, derived) => `<tr class="${derived ? 'derived' : ''}"><td>${k}</td><td>${v}</td></tr>`;
const notice = (cls, ico, text) => `<div class="notice ${cls}"><span class="ico" aria-hidden="true">${ico}</span><span>${esc(text)}</span></div>`;

function resetForm() {
  inKm.value = ''; inKm2.value = ''; inLiters.value = ''; inCost.value = ''; inNote.value = '';
  inFull.checked = true; inPrevFull.checked = true; inDate.value = today();
  $('#moreDetails').open = false;
  updateHints();
}

// Generischer Bestätigungsdialog (statt window.confirm)
function ask(title, text, okLabel, danger = false) {
  return new Promise(resolve => {
    $('#confirmTitle').textContent = title;
    $('#confirmBody').innerHTML = `<p style="margin:0">${esc(text)}</p>`;
    const a = $('#confirmActions');
    a.className = 'dlg-actions';
    a.innerHTML = `<button type="button" class="btn" data-r="0">Abbrechen</button><button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-r="1">${esc(okLabel)}</button>`;
    let done = false;
    const finish = r => { if (done) return; done = true; confirmDlg.close(); resolve(r); };
    $$('button', a).forEach(b => b.addEventListener('click', () => finish(b.dataset.r === '1')));
    confirmDlg.addEventListener('close', () => finish(false), { once: true });
    confirmDlg.showModal();
  });
}

// =====================================================================
// Übersicht / Dashboard
// =====================================================================
$$('#rangeSeg .seg-btn').forEach(b => b.addEventListener('click', () => store.setPref('range', +b.dataset.range)));

function rangeStart() {
  const r = store.get().prefs.range;
  return r ? monthsAgo(r) : null;
}

function monthKeys(from, entriesList) {
  // lückenlose Monatsliste vom Start bis heute
  const firstDate = from ?? entriesList.map(e => e.date).sort()[0];
  if (!firstDate) return [];
  const keys = [];
  let [y, m] = firstDate.slice(0, 7).split('-').map(Number);
  const [ty, tm] = today().slice(0, 7).split('-').map(Number);
  while (y < ty || (y === ty && m <= tm)) {
    keys.push(`${y}-${String(m).padStart(2, '0')}`);
    m++; if (m > 12) { m = 1; y++; }
  }
  return keys;
}

function renderDash() {
  const s = store.get();
  $$('#rangeSeg .seg-btn').forEach(b => b.setAttribute('aria-checked', +b.dataset.range === s.prefs.range));
  const box = $('#dashContent');
  if (!s.entries.length) {
    box.innerHTML = `<div class="card empty"><p><strong>Noch keine Tankungen erfasst.</strong></p><p>Erfasse deine erste Tankung – oder schau dir die App mit Beispieldaten an.</p>
      <div class="btn-row" style="justify-content:center"><button class="btn primary" data-go="add">Erste Tankung erfassen</button><button class="btn" data-demo>Beispieldaten laden</button></div></div>`;
    $('[data-go]', box).addEventListener('click', () => go('add'));
    $('[data-demo]', box).addEventListener('click', loadDemo);
    return;
  }
  if (compare) return renderCompare(box);
  const v = curVehicle();
  const entries = store.entriesFor(v.id);
  const from = rangeStart();
  const st = stats(entries, from);
  if (!entries.length) {
    box.innerHTML = `<div class="card empty"><p>Für <strong>${esc(v.name)}</strong> gibt es noch keine Tankungen.</p><button class="btn primary" data-go="add">Tankung erfassen</button></div>`;
    $('[data-go]', box).addEventListener('click', () => go('add'));
    return;
  }
  const delta = st.lastCons != null && st.avgBefore != null ? st.lastCons - st.avgBefore : null;
  const rangeTxt = from ? `seit ${fmtDate(from)}` : 'gesamt';
  box.innerHTML = `
    <div class="card">
      <div class="hero-title"><span class="dot" style="background:${vColor(v.id)}"></span>${esc(v.name)} <span class="muted small">· ${esc(v.fuel)}</span></div>
      <div class="hero">
        <div>
          <div class="hero-label">Durchschnittsverbrauch (${rangeTxt})</div>
          <div class="hero-value">${st.avgCons != null ? fmtNum1(st.avgCons) : '–'}<small>l/100 km</small></div>
        </div>
      </div>
      <div class="muted small" style="margin-top:6px">${st.segments ? `aus ${st.segments} Abschnitt${st.segments === 1 ? '' : 'en'} (Voll-zu-Voll)` : 'Noch nicht genug Volltankungen für einen Durchschnitt.'}</div>
    </div>
    <div class="tiles">
      ${tile('Letzter Verbrauch', st.lastCons != null ? fmtNum1(st.lastCons) : '–', 'l/100 km', delta != null ? `<div class="tile-delta ${delta > 0 ? 'up-bad' : 'down-good'}">${delta > 0 ? '▲ +' : '▼ −'}${fmtNum1(Math.abs(delta))} ggü. Ø</div>` : '')}
      ${tile('Kosten je 100 km', st.costPer100 != null ? fmtNum2(st.costPer100) : '–', '€')}
      ${tile('Ø Spritpreis', st.avgPrice != null ? fmtNum2(st.avgPrice) : '–', '€/l')}
      ${tile('Gefahren', fmtNum0(st.distance), 'km')}
      ${tile('Tankkosten', fmtNum2(st.totalCost), '€')}
      ${tile('Getankt', fmtNum0(st.totalLiters), `l · ${st.fills}×`)}
    </div>
    <div class="dash-grid">
      <div class="card chart-card wide">
        <h3>Verbrauch je Tankung</h3>
        <p class="sub">l/100 km pro Voll-zu-Voll-Abschnitt · graue Linie = Durchschnitt</p>
        <div class="chart" id="chCons"></div>
      </div>
      <div class="card chart-card">
        <h3>Tankkosten pro Monat</h3>
        <p class="sub">in €</p>
        <div class="chart" id="chCost"></div>
      </div>
      <div class="card chart-card">
        <h3>Gefahrene km pro Monat</h3>
        <p class="sub">km seit der jeweils vorherigen Tankung</p>
        <div class="chart" id="chKm"></div>
      </div>
      <div class="card chart-card wide">
        <h3>Spritpreis</h3>
        <p class="sub">€ pro Liter je Tankung</p>
        <div class="chart" id="chPrice"></div>
      </div>
    </div>`;

  const color = vColor(v.id), wash = vWash(v.id);
  const consEl = $('#chCons');
  if (st.consSeries.length) {
    lineChart(consEl, {
      label: 'Verbrauch je Tankung', series: [{ name: v.name, color, wash, points: st.consSeries }],
      ref: st.avgCons != null ? { value: st.avgCons, label: `Ø ${fmtNum1(st.avgCons)}` } : null,
      yFmt: fmtNum1, endFmt: null,
      tipFmt: p => `<div class="tt-title">${fmtDate(p.date)}</div>
        <div class="tt-row"><span class="k">Verbrauch</span><b>${fmtCons(p.value)}</b></div>
        <div class="tt-row"><span class="k">Strecke</span><b>${fmtKm(p.row.segKm)}</b></div>
        <div class="tt-row"><span class="k">Liter</span><b>${fmtL(p.row.segLiters)}</b></div>`,
    });
  } else consEl.innerHTML = `<p class="empty">Ab zwei Volltankungen siehst du hier deinen Verbrauchsverlauf.</p>`;

  const keys = monthKeys(from, entries);
  const cats = keys.map(k => ({ key: k, label: fmtMonth(k) }));
  const mv = k => st.months.get(k);
  columnChart($('#chCost'), {
    label: 'Tankkosten pro Monat', categories: cats,
    series: [{ name: v.name, color, values: keys.map(k => mv(k)?.cost ?? 0) }],
    yFmt: fmtNum0, capFmt: x => fmtNum0(x),
    tipFmt: i => { const m = mv(keys[i]); return `<div class="tt-title">${fmtMonthLong(keys[i])}</div>
      <div class="tt-row"><span class="k">Kosten</span><b>${fmtEur(m?.cost ?? 0)}</b></div>
      <div class="tt-row"><span class="k">Getankt</span><b>${fmtL(m?.liters ?? 0)}</b></div>
      <div class="tt-row"><span class="k">Tankungen</span><b>${m?.fills ?? 0}</b></div>`; },
  });
  columnChart($('#chKm'), {
    label: 'Gefahrene km pro Monat', categories: cats,
    series: [{ name: v.name, color, values: keys.map(k => mv(k)?.km ?? 0) }],
    yFmt: x => x >= 10000 ? fmtNum0(x / 1000) + 'K' : fmtNum0(x), capFmt: x => fmtNum0(x),
    tipFmt: i => `<div class="tt-title">${fmtMonthLong(keys[i])}</div><div class="tt-row"><span class="k">Gefahren</span><b>${fmtKm(mv(keys[i])?.km ?? 0)}</b></div>`,
  });
  const priceEl = $('#chPrice');
  if (st.priceSeries.length) {
    lineChart(priceEl, {
      label: 'Spritpreis', height: 170, series: [{ name: v.name, color, points: st.priceSeries }],
      yFmt: fmtNum2, endFmt: x => fmtNum2(x),
      tipFmt: p => `<div class="tt-title">${fmtDate(p.date)}</div>
        <div class="tt-row"><span class="k">Preis</span><b>${fmtPrice(p.value)}</b></div>
        <div class="tt-row"><span class="k">Betrag</span><b>${fmtEur(p.row.e.cost)}</b></div>`,
    });
  } else priceEl.innerHTML = `<p class="empty">Gib beim Tanken den Betrag mit ein, dann siehst du hier die Preisentwicklung.</p>`;
}
const tile = (label, value, unit, extra = '') => `<div class="tile"><div class="tile-label">${label}</div><div class="tile-value">${value} <small>${unit}</small></div>${extra}</div>`;

function renderCompare(box) {
  const s = store.get();
  const from = rangeStart();
  // Fahrzeuge ohne jede Tankung tragen nichts zum Vergleich bei
  const withData = s.vehicles.filter(v => store.entriesFor(v.id).some(e => !e.start));
  const data = (withData.length ? withData : s.vehicles).map(v => ({ v, st: stats(store.entriesFor(v.id), from), color: vColor(v.id) }));
  const hiddenCount = s.vehicles.length - data.length;
  const legend = `<div class="legend">${data.filter(d => d.st.consSeries.length).map(d => `<span><i style="background:${d.color}"></i>${esc(d.v.name)}</span>`).join('')}</div>`;
  const legendBox = `<div class="legend">${data.map(d => `<span><i class="box" style="background:${d.color}"></i>${esc(d.v.name)}</span>`).join('')}</div>`;
  const tr = (label, f) => `<tr><td>${label}</td>${data.map(d => `<td>${f(d.st)}</td>`).join('')}</tr>`;
  box.innerHTML = `
    <div class="card" style="overflow-x:auto">
      <table class="cmp-table">
        <thead><tr><th></th>${data.map(d => `<th><span class="dot" style="background:${d.color}"></span>${esc(d.v.name)}</th>`).join('')}</tr></thead>
        <tbody>
          ${tr('Ø Verbrauch', st => st.avgCons != null ? `${fmtNum1(st.avgCons)} l` : '–')}
          ${tr('Letzter Verbrauch', st => st.lastCons != null ? `${fmtNum1(st.lastCons)} l` : '–')}
          ${tr('Bester / schlechtester', st => st.minCons != null ? `${fmtNum1(st.minCons)} / ${fmtNum1(st.maxCons)}` : '–')}
          ${tr('Kosten je 100 km', st => st.costPer100 != null ? fmtEur(st.costPer100) : '–')}
          ${tr('Ø Spritpreis', st => st.avgPrice != null ? fmtPrice(st.avgPrice) : '–')}
          ${tr('Gefahren', st => fmtKm(st.distance))}
          ${tr('Tankkosten', st => fmtEur(st.totalCost))}
          ${tr('Tankungen', st => st.fills)}
        </tbody>
      </table>
      <p class="muted small" style="margin:8px 0 0">Verbrauch in l/100 km · Zeitraum: ${from ? `seit ${fmtDate(from)}` : 'gesamt'}${hiddenCount ? ` · ${hiddenCount} Fahrzeug${hiddenCount === 1 ? '' : 'e'} ohne Tankungen ausgeblendet` : ''}</p>
    </div>
    <div class="card chart-card">
      <h3>Verbrauch im Vergleich</h3>
      <p class="sub">l/100 km je Tankung</p>
      ${legend}
      <div class="chart" id="chCmpCons"></div>
    </div>
    <div class="card chart-card">
      <h3>Tankkosten pro Monat</h3>
      <p class="sub">in €</p>
      ${legendBox}
      <div class="chart" id="chCmpCost"></div>
    </div>`;
  const withCons = data.filter(d => d.st.consSeries.length);
  if (withCons.length) {
    lineChart($('#chCmpCons'), {
      label: 'Verbrauch im Vergleich',
      series: withCons.map(d => ({ name: d.v.name, color: d.color, points: d.st.consSeries })),
      yFmt: fmtNum1, endFmt: x => fmtNum1(x),
      tipFmt: (p, sr) => `<div class="tt-title"><i style="background:${sr.color}"></i> ${esc(sr.name)} · ${fmtDate(p.date)}</div>
        <div class="tt-row"><span class="k">Verbrauch</span><b>${fmtCons(p.value)}</b></div>`,
    });
  } else $('#chCmpCons').innerHTML = `<p class="empty">Noch nicht genug Volltankungen.</p>`;
  const all = s.entries;
  const keys = monthKeys(from, all);
  columnChart($('#chCmpCost'), {
    label: 'Tankkosten pro Monat im Vergleich', categories: keys.map(k => ({ key: k, label: fmtMonth(k) })),
    series: data.map(d => ({ name: d.v.name, color: d.color, values: keys.map(k => d.st.months.get(k)?.cost ?? 0) })),
    yFmt: fmtNum0,
    tipFmt: i => `<div class="tt-title">${fmtMonthLong(keys[i])}</div>` + data.map(d => `<div class="tt-row"><span class="k"><i style="background:${d.color}"></i>${esc(d.v.name)}</span><b>${fmtEur(d.st.months.get(keys[i])?.cost ?? 0)}</b></div>`).join('')
      + `<div class="tt-row"><span class="k">Summe</span><b>${fmtEur(data.reduce((a, d) => a + (d.st.months.get(keys[i])?.cost ?? 0), 0))}</b></div>`,
  });
}

// =====================================================================
// Verlauf
// =====================================================================
function renderList() {
  const v = curVehicle();
  const rows = analyze(store.entriesFor(v.id)).reverse();
  const box = $('#listContent');
  if (!rows.length) {
    box.innerHTML = `<div class="card empty"><p>Für <strong>${esc(v.name)}</strong> gibt es noch keine Tankungen.</p><button class="btn primary" data-go="add">Tankung erfassen</button></div>`;
    $('[data-go]', box).addEventListener('click', () => go('add'));
    return;
  }
  let html = '', month = '';
  for (const r of rows) {
    const mk = r.e.date.slice(0, 7);
    if (mk !== month) { month = mk; html += `<div class="month-head">${fmtMonthLong(mk)}</div>`; }
    if (r.e.start) {
      html += `<button class="entry" data-id="${r.e.id}">
          <span class="e-date">Startpunkt<span class="badge info">berechnet</span></span>
          <span class="e-cons"><small>Start</small></span>
          <span class="e-meta">${fmtKm(r.e.odo)} · letzte Tankung vor Nutzung der App (aus Tageskilometern)${r.e.full ? '' : ' · nicht vollgetankt'}</span>
        </button>`;
      continue;
    }
    const right = r.cons != null ? `${fmtNum1(r.cons)}<small>l/100 km</small>`
      : !r.prev ? `<small>Start</small>` : r.broken ? `<small>–</small>` : !r.e.full ? `<small>Teil-<br>tankung</small>` : `<small>–</small>`;
    const badges = [!r.e.full ? '<span class="badge info">teil</span>' : '', r.e.gap ? '<span class="badge warn">Lücke davor</span>' : ''].join('');
    html += `<button class="entry" data-id="${r.e.id}">
        <span class="e-date">${fmtDate(r.e.date)}${badges}</span>
        <span class="e-cons">${right}</span>
        <span class="e-meta">${fmtKm(r.e.odo)}${r.km != null ? ` · +${fmtNum0(r.km)} km` : ''} · ${fmtL(r.e.liters)}${r.e.cost != null ? ` · ${fmtEur(r.e.cost)}` : ''}${r.e.note ? ` · ${esc(r.e.note)}` : ''}</span>
      </button>`;
    if (r.e.gap) html += `<div class="gap-row">⚠ Hier fehlt eine Tankung – dieser Abschnitt (${fmtKm(r.km)}) zählt nicht zum Verbrauch. Tippe auf „Tanken“, um sie mit km-Stand nachzutragen.</div>`;
  }
  box.innerHTML = `<p class="muted small" style="margin:0 4px 10px">Tippe auf eine Tankung, um sie zu bearbeiten oder zu löschen.</p><div class="card list-card">${html}</div>`;
  $$('.entry', box).forEach(b => b.addEventListener('click', () => openEdit(b.dataset.id)));
}

// ---------- Bearbeiten ----------
const editDlg = $('#editDlg');
let editId = null;
function openEdit(id) {
  const e = store.get().entries.find(x => x.id === id);
  if (!e) return;
  editId = id;
  $('#edDate').value = e.date;
  $('#edOdo').value = String(e.odo);
  $('#edLiters').value = fmtNum2(e.liters);
  $('#edCost').value = e.cost != null ? fmtNum2(e.cost) : '';
  $('#edNote').value = e.note ?? '';
  $('#edFull').checked = e.full;
  $('#edGap').checked = e.gap;
  $('#editError').textContent = '';
  $('#editTitle').textContent = e.start ? 'Startpunkt bearbeiten' : 'Tankung bearbeiten';
  $('#edFull').nextElementSibling.nextElementSibling.textContent = e.start ? 'Damals wurde vollgetankt' : 'Vollgetankt';
  $('#edGap').closest('label').hidden = !!e.start;
  editDlg.showModal();
}
$('#edCancel').addEventListener('click', () => editDlg.close());
$('#editForm').addEventListener('submit', ev => {
  ev.preventDefault();
  const odo = parseNum($('#edOdo').value, true), liters = parseNum($('#edLiters').value);
  const costRaw = $('#edCost').value.trim(), cost = costRaw ? parseNum(costRaw) : null;
  const err = $('#editError');
  if (!(odo > 0)) return (err.textContent = 'Ungültiger km-Stand.');
  const isStart = store.get().entries.find(x => x.id === editId)?.start;
  if (!(liters > 0) && !(isStart && liters === 0)) return (err.textContent = 'Ungültige Literangabe.');
  if (costRaw && !isFinite(cost)) return (err.textContent = 'Ungültiger Betrag.');
  if (!$('#edDate').value) return (err.textContent = 'Bitte ein Datum angeben.');
  store.updateEntry(editId, { date: $('#edDate').value, odo, liters, cost, note: $('#edNote').value.trim(), full: $('#edFull').checked, gap: $('#edGap').checked });
  editDlg.close();
  toast('Änderung gespeichert');
});
$('#edDelete').addEventListener('click', () => {
  const removed = store.removeEntry(editId);
  editDlg.close();
  if (removed) toast(removed.start ? 'Startpunkt gelöscht' : 'Tankung gelöscht', () => store.restoreEntry(removed));
});

// =====================================================================
// Einstellungen
// =====================================================================
function renderSettings() {
  const s = store.get();
  $('#vehicleSettings').innerHTML = s.vehicles.map(v => `
    <div class="card vset" data-vid="${v.id}">
      <div class="vset-head"><span class="dot" style="background:${vColor(v.id)}"></span>${esc(v.name)}</div>
      <div class="row2">
        <div class="field"><label for="n-${v.id}">Name</label><input id="n-${v.id}" data-k="name" value="${esc(v.name)}" maxlength="30"></div>
        <div class="field"><label for="p-${v.id}">Kennzeichen <small>(optional)</small></label><input id="p-${v.id}" data-k="plate" value="${esc(v.plate)}" maxlength="15"></div>
      </div>
      <div class="row2">
        <div class="field"><label for="f-${v.id}">Kraftstoff</label>
          <select id="f-${v.id}" data-k="fuel">${FUELS.map(f => `<option ${f === v.fuel ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
        <div class="field"><label for="t-${v.id}">Tankvolumen <small>(l, optional)</small></label><input id="t-${v.id}" data-k="tank" inputmode="decimal" value="${v.tank ?? ''}" placeholder="z. B. 50"></div>
      </div>
      <div class="btn-row" style="align-items:center">
        <p class="muted small" style="margin:0;flex:1;min-width:180px">Mit dem Tankvolumen erkennt die App besser, wenn eine Tankung vergessen wurde.</p>
        ${s.vehicles.length > 1 ? `<button type="button" class="btn danger" data-del="${v.id}">Fahrzeug löschen</button>` : ''}
      </div>
    </div>`).join('') + (s.vehicles.length < MAX_VEHICLES
    ? `<button type="button" class="btn big" id="btnAddVehicle" style="margin-bottom:14px">+ Fahrzeug hinzufügen</button>`
    : `<p class="muted small">Maximal ${MAX_VEHICLES} Fahrzeuge möglich.</p>`);
  $('#btnAddVehicle')?.addEventListener('click', () => {
    const n = store.addVehicle();
    if (!n) return;
    toast(`${n.name} angelegt`);
    const inp = $(`#n-${n.id}`);
    inp?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    inp?.select();
  });
  $$('#vehicleSettings [data-del]').forEach(b => b.addEventListener('click', async () => {
    const v = store.vehicle(b.dataset.del);
    const count = store.entriesFor(v.id).filter(e => !e.start).length;
    const where = syncStatus().configured ? ' auf allen verbundenen Geräten' : '';
    const msg = count
      ? `„${v.name}“ und seine ${count} Tankung${count === 1 ? '' : 'en'} werden${where} gelöscht. Das kann nicht rückgängig gemacht werden – exportiere vorher ggf. ein Backup.`
      : `„${v.name}“ wird gelöscht.`;
    if (await ask('Fahrzeug löschen?', msg, 'Löschen', true)) {
      store.removeVehicle(v.id);
      toast(`${v.name} gelöscht`);
    }
  }));
  $$('#vehicleSettings [data-k]').forEach(inp => inp.addEventListener('change', () => {
    const vid = inp.closest('[data-vid]').dataset.vid;
    const k = inp.dataset.k;
    let val = inp.value.trim();
    if (k === 'tank') { const n = parseNum(val); val = n > 0 ? n : null; }
    if (k === 'name' && !val) { inp.value = store.vehicle(vid)?.name ?? ''; return; }
    store.updateVehicle(vid, { [k]: val });
    toast('Gespeichert');
  }));
  $('#versionInfo').textContent = `Spritbuch ${APP_VERSION} · ${s.vehicles.length} Fahrzeug${s.vehicles.length === 1 ? '' : 'e'} · ${s.entries.filter(e => !e.start).length} Tankungen gespeichert`;
}

function download(name, content, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$('#btnExport').addEventListener('click', () => download(`spritbuch-backup-${today()}.json`, store.exportJson(), 'application/json'));
$('#btnCsv').addEventListener('click', () => {
  const s = store.get();
  const n = (x, d) => x == null ? '' : x.toFixed(d).replace('.', ',');
  const lines = ['Fahrzeug;Datum;km-Stand;Gefahren km;Liter;Betrag EUR;EUR/l;Vollgetankt;Lücke davor;Verbrauch l/100km;Notiz'];
  for (const v of s.vehicles) for (const r of analyze(store.entriesFor(v.id))) {
    lines.push([v.name, fmtDate(r.e.date), r.e.odo, r.km ?? '', n(r.e.liters, 2), n(r.e.cost, 2), n(r.ppl, 3), r.e.full ? 'ja' : 'nein', r.e.gap ? 'ja' : 'nein', n(r.cons, 2), (r.e.note || '').replace(/[;\n]/g, ' ')].join(';'));
  }
  download(`spritbuch-${today()}.csv`, '﻿' + lines.join('\r\n'), 'text/csv;charset=utf-8');
});
$('#fileImport').addEventListener('change', async ev => {
  const file = ev.target.files[0];
  ev.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data.entries) || !Array.isArray(data.vehicles)) throw new Error('Kein Spritbuch-Backup');
    const connected = syncStatus().configured;
    if (await ask('Backup importieren?', `Das Backup enthält ${data.entries.length} Tankungen. Deine aktuellen Daten werden dabei ersetzt${connected ? ', auch auf allen verbundenen Geräten' : ''}.`, 'Importieren')) {
      store.replaceAll(data, connected);
      toast('Backup importiert');
    }
  } catch (e) {
    toast('Import fehlgeschlagen: ' + e.message);
  }
});
$('#btnReset').addEventListener('click', async () => {
  const text = syncStatus().configured
    ? 'Alle Tankungen und Fahrzeugeinstellungen werden von diesem Gerät gelöscht. Die Synchronisation wird dabei getrennt. Die Datei in Google Drive und deine anderen Geräte bleiben unverändert.'
    : 'Alle Tankungen und Fahrzeugeinstellungen werden von diesem Gerät gelöscht. Das kann nicht rückgängig gemacht werden – exportiere vorher ein Backup.';
  if (await ask('Alle Daten löschen?', text, 'Endgültig löschen', true)) {
    disconnect();
    store.reset();
    toast('Alle Daten gelöscht');
  }
});
$('#btnDemo').addEventListener('click', loadDemo);

async function loadDemo() {
  const connected = syncStatus().configured;
  if ((connected || store.get().entries.length) && !(await ask('Beispieldaten laden?', `Deine vorhandenen Tankungen werden dabei auf diesem Gerät ersetzt.${connected ? ' Die Synchronisation wird getrennt. Die Datei in Google Drive und deine anderen Geräte bleiben unverändert.' : ''}`, 'Ersetzen', true))) return;
  disconnect(); // Beispieldaten gehören nicht in die Sync-Datei
  store.replaceAll(demoData());
  toast('Beispieldaten geladen');
  go('dash');
}

function demoData() {
  // deterministischer Zufall für reproduzierbare Beispieldaten
  let seed = 42;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const entries = [];
  const mk = (vid, odo0, cons, tank, kmPer, priceBase, gapAt, partialAt) => {
    let odo = odo0;
    const d = new Date(); d.setMonth(d.getMonth() - 18);
    let i = 0, deficit = 0;
    entries.push({ id: 'demo-' + uid(), vehicleId: vid, date: d.toISOString().slice(0, 10), odo, liters: tank * 0.8, cost: +(tank * 0.8 * priceBase).toFixed(2), full: true, gap: false, note: '', created: Date.now() });
    while (true) {
      const km = Math.round(kmPer * (0.7 + rnd() * 0.5));
      d.setDate(d.getDate() + Math.round(km / (kmPer / 16) * (0.8 + rnd() * 0.4)));
      if (d > new Date()) break;
      i++;
      const season = 1 + 0.08 * Math.cos((d.getMonth()) / 12 * 2 * Math.PI); // Winter etwas mehr
      const c = cons * season * (0.92 + rnd() * 0.16);
      const skip = i === gapAt; // hier wurde eine Tankung "vergessen"
      const driven = skip ? km * 2 : km;
      odo += driven;
      const partial = i === partialAt;
      // Bei Teilbetankung bleibt ein Defizit im Tank, das die nächste Volltankung ausgleicht
      const used = km * c / 100;
      const liters = +(partial ? used * 0.5 : used + deficit).toFixed(2);
      deficit = partial ? used * 0.5 : 0;
      const ppl = priceBase + Math.sin(i / 3) * 0.08 + (rnd() - 0.5) * 0.1;
      entries.push({ id: 'demo-' + uid(), vehicleId: vid, date: d.toISOString().slice(0, 10), odo, liters, cost: +(liters * ppl).toFixed(2), full: !partial, gap: skip, note: skip ? 'Tankung vergessen' : '', created: Date.now() + i });
    }
  };
  mk('v1', 48210, 7.1, 50, 520, 1.78, 9, 15);
  mk('v2', 112840, 5.6, 60, 860, 1.66, null, 6);
  return {
    vehicles: [
      { id: 'v1', name: 'Golf', fuel: 'Benzin', tank: 50, plate: '' },
      { id: 'v2', name: 'Passat', fuel: 'Diesel', tank: 60, plate: '' },
    ],
    entries,
    prefs: { vehicleId: 'v1', mode: { v1: 'odo', v2: 'trip' }, range: 12 },
  };
}

// =====================================================================
// Toast
// =====================================================================
let toastTimer;
function toast(msg, undo, actionLabel = 'Rückgängig') {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button type="button">${esc(actionLabel)}</button>` : ''}`;
  if (undo) $('button', t).addEventListener('click', () => { undo(); t.classList.remove('show'); });
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), undo ? 6000 : Math.max(2500, msg.length * 60));
}

// =====================================================================
// Start
// =====================================================================
store.subscribe(({ external } = {}) => {
  // Kommen Daten aus dem Abgleich, während jemand Fahrzeugdaten eintippt, erst danach neu zeichnen
  const typing = document.activeElement?.closest?.('#vehicleSettings [data-k]');
  if (external && view === 'settings' && typing) typing.addEventListener('blur', () => setTimeout(render), { once: true });
  else render();
  renderSync();
});
initSync({ ask, toast });
let resizeTimer;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => view === 'dash' && renderDash(), 150); });
document.addEventListener('scroll', hideTip, { passive: true });

const startView = location.hash.slice(1);
go(startView && $(`[data-view="${startView}"]`) ? startView : 'add');

// Service Worker (Offline-Fähigkeit + Updates)
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(reg => {
    const offer = w => toast('Neue Version verfügbar', () => w.postMessage('SKIP_WAITING'), 'Aktualisieren');
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
    });
  }).catch(e => console.warn('SW-Registrierung fehlgeschlagen', e));
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
}
