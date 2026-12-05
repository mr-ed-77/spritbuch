// Spritbuch – Berechnungen
// Verbrauch wird nach der Voll-zu-Voll-Methode berechnet:
//   Verbrauch = Summe aller Liter seit der letzten Volltankung / gefahrene km * 100
// Eine als "Lücke" markierte Tankung (davor wurde eine Tankung vergessen) unterbricht die Kette:
// die km zählen zur Fahrleistung, fließen aber nicht in den Verbrauch ein.
import { byOdo } from './store.js';

export const FUEL_DEFAULT_CONS = { Benzin: 7.5, Diesel: 6.5, Autogas: 10, Elektro: 18, Sonstiges: 7.5 };

/** Liefert für jede Tankung abgeleitete Werte. */
export function analyze(entries) {
  const list = [...entries].sort(byOdo);
  const rows = [];
  let segStart = null;   // km-Stand der letzten Volltankung
  let segLiters = 0;
  let segValid = false;
  let prev = null;
  for (const e of list) {
    const km = prev ? e.odo - prev.odo : null;
    const row = { e, prev, km, cons: null, segKm: null, segLiters: null, ppl: e.cost != null && e.liters > 0 ? e.cost / e.liters : null };
    if (!prev) {
      // erste Tankung: Startpunkt
      segStart = e.full ? e.odo : null; segLiters = 0; segValid = e.full;
    } else if (e.gap) {
      // Kette unterbrochen – neu beginnen
      segStart = e.full ? e.odo : null; segLiters = 0; segValid = e.full;
      row.broken = true;
    } else {
      segLiters += e.liters;
      if (e.full) {
        if (segValid && segStart != null && e.odo > segStart) {
          row.segKm = e.odo - segStart;
          row.segLiters = segLiters;
          row.cons = segLiters / row.segKm * 100;
        }
        segStart = e.odo; segLiters = 0; segValid = true;
      } else {
        row.pending = segValid; // Teilbetankung – Verbrauch kommt mit der nächsten Volltankung
      }
    }
    rows.push(row);
    prev = e;
  }
  return rows;
}

const monthKey = d => String(d).slice(0, 7);

/** Statistik für ein Fahrzeug; `fromDate` (YYYY-MM-DD) filtert den Zeitraum. */
export function stats(entries, fromDate = null) {
  const all = analyze(entries);
  const rows = fromDate ? all.filter(r => r.e.date >= fromDate) : all;
  const seg = rows.filter(r => r.cons != null);
  const segKm = sum(seg, r => r.segKm), segL = sum(seg, r => r.segLiters);
  const priced = rows.filter(r => r.e.cost != null && r.e.liters > 0);
  const costSum = sum(priced, r => r.e.cost), pricedLiters = sum(priced, r => r.e.liters);
  const avgCons = segKm > 0 ? segL / segKm * 100 : null;
  const avgPrice = pricedLiters > 0 ? costSum / pricedLiters : null;
  const last = seg.at(-1) ?? null;
  const before = seg.slice(0, -1);
  const beforeKm = sum(before, r => r.segKm);
  const avgBefore = beforeKm > 0 ? sum(before, r => r.segLiters) / beforeKm * 100 : null;
  const distance = sum(rows.filter(r => r.km != null), r => r.km);

  // Monatswerte
  const months = new Map();
  for (const r of rows) {
    const k = monthKey(r.e.date);
    const m = months.get(k) ?? { key: k, cost: 0, liters: 0, km: 0, fills: 0 };
    m.cost += r.e.cost ?? 0; m.liters += r.e.liters; m.km += r.km ?? 0; if (!r.e.start) m.fills++;
    months.set(k, m);
  }
  return {
    rows, all, fills: rows.filter(r => !r.e.start).length, avgCons, avgPrice, lastCons: last?.cons ?? null, lastRow: last, avgBefore,
    costPer100: avgCons != null && avgPrice != null ? avgCons * avgPrice : null,
    totalCost: costSum, totalLiters: sum(rows, r => r.e.liters), distance,
    minCons: seg.length ? Math.min(...seg.map(r => r.cons)) : null,
    maxCons: seg.length ? Math.max(...seg.map(r => r.cons)) : null,
    consSeries: seg.map(r => ({ date: r.e.date, value: r.cons, row: r })),
    priceSeries: priced.map(r => ({ date: r.e.date, value: r.ppl, row: r })),
    months,
    lastOdo: all.at(-1)?.e.odo ?? null,
    segments: seg.length,
  };
}

/**
 * Prüft eine neue (noch nicht gespeicherte) Tankung und liefert eine Vorschau inkl. Hinweisen.
 * candidate: {odo, liters, cost, full, gap, date}
 */
export function preview(vehicle, entries, candidate) {
  const sorted = [...entries].sort(byOdo);
  const prev = [...sorted].reverse().find(e => e.odo < candidate.odo) ?? null;
  const next = sorted.find(e => e.odo > candidate.odo) ?? null;
  const dup = sorted.find(e => e.odo === candidate.odo) ?? null;
  const tmp = { ...candidate, id: '__new__', vehicleId: vehicle.id, created: Date.now() };
  // Wird eine vergessene Tankung nachgetragen, ist die Lücke der Folgetankung geschlossen
  const withNew = next?.gap ? entries.map(e => e.id === next.id ? { ...e, gap: false } : e) : entries;
  const rows = analyze([...withNew, tmp]);
  const row = rows.find(r => r.e.id === '__new__');
  const base = stats(entries);
  const expected = base.segments >= 2 ? base.avgCons : (FUEL_DEFAULT_CONS[vehicle.fuel] ?? 7.5);
  const expectedIsAvg = base.segments >= 2;

  const errors = [], warnings = [], infos = [];
  let suggestGap = false;
  const km = prev ? candidate.odo - prev.odo : null;

  if (!(candidate.odo > 0)) errors.push('Bitte einen gültigen km-Stand angeben.');
  if (!(candidate.liters > 0)) errors.push('Bitte die getankte Menge in Litern angeben.');
  if (candidate.cost != null && !(candidate.cost >= 0)) errors.push('Der Betrag ist ungültig.');
  if (dup) warnings.push(`Für den km-Stand ${fmtKm(dup.odo)} gibt es bereits eine Tankung (${fmtDate(dup.date)}). Doppelt erfasst?`);

  const closesGap = !!(next && next.gap);
  if (next) {
    infos.push(`Diese Tankung liegt vor deiner letzten erfassten Tankung (${fmtKm(sorted.at(-1).odo)}) und wird zwischen ${prev ? fmtDate(prev.date) : 'dem Anfang'} und ${fmtDate(next.date)} nachgetragen.`);
    if (closesGap) infos.push(`Damit wird die markierte Lücke vor der Tankung vom ${fmtDate(next.date)} geschlossen – der Abschnitt zählt dann wieder zum Verbrauch.`);
  }
  if (prev && candidate.date && prev.date > candidate.date) {
    warnings.push(`Das Datum liegt vor der vorherigen Tankung (${fmtDate(prev.date)}), der km-Stand aber danach. Bitte prüfen.`);
  }
  if (next && candidate.date && next.date < candidate.date) {
    warnings.push(`Das Datum liegt nach der folgenden Tankung (${fmtDate(next.date)}), der km-Stand aber davor. Bitte prüfen.`);
  }
  if (vehicle.tank && candidate.liters > vehicle.tank * 1.05) {
    warnings.push(`${fmtL(candidate.liters)} ist mehr als das Tankvolumen (${fmtL(vehicle.tank)}). Tippfehler?`);
  }
  const ppl = candidate.cost != null && candidate.liters > 0 ? candidate.cost / candidate.liters : null;
  if (ppl != null && (ppl < 0.8 || ppl > 3.5) && vehicle.fuel !== 'Elektro') {
    warnings.push(`Literpreis von ${fmtPrice(ppl)} wirkt ungewöhnlich. Betrag und Liter vertauscht?`);
  }

  if (prev && km != null && !candidate.gap) {
    // Reichweite einer Tankfüllung überschritten?
    const range = vehicle.tank ? vehicle.tank / (expected / 100) : null;
    if (range && km > range * 1.15) {
      warnings.push(`${fmtKm(km)} seit der letzten Tankung – mehr als eine Tankfüllung (ca. ${fmtKm(Math.round(range / 10) * 10)}) reicht. Wurde eine Tankung vergessen?`);
      suggestGap = true;
    } else if (!range && km > 1400) {
      warnings.push(`${fmtKm(km)} seit der letzten Tankung ist ungewöhnlich viel. Wurde eine Tankung vergessen?`);
      suggestGap = true;
    }
    if (row?.cons != null) {
      if (row.cons < expected * 0.6) {
        warnings.push(`Der Verbrauch (${fmtCons(row.cons)}) ist deutlich niedriger als ${expectedIsAvg ? 'dein Durchschnitt' : 'üblich'} (${fmtCons(expected)}). Wahrscheinlich wurde eine Tankung nicht erfasst.`);
        suggestGap = true;
      } else if (row.cons > expected * 1.6) {
        warnings.push(`Der Verbrauch (${fmtCons(row.cons)}) ist deutlich höher als ${expectedIsAvg ? 'dein Durchschnitt' : 'üblich'} (${fmtCons(expected)}). Tippfehler beim km-Stand, oder war die letzte Tankung nicht voll?`);
      }
    }
  }
  if (prev?.start) {
    infos.push(prev.full
      ? `Startpunkt aus deinen Tageskilometern: letzte Tankung bei ${fmtKm(prev.odo)}. Damit kann der Verbrauch schon jetzt berechnet werden.`
      : `Startpunkt aus deinen Tageskilometern: letzte Tankung bei ${fmtKm(prev.odo)}. Weil damals nicht vollgetankt wurde, gibt es den ersten Verbrauch ab der nächsten Volltankung.`);
    if (prev.odo < 0) errors.push('Die gefahrenen km sind größer als der km-Stand.');
  } else if (!prev && !next) infos.push('Das ist die erste Tankung für dieses Fahrzeug. Sie dient als Startpunkt – den ersten Verbrauch gibt es ab der nächsten Volltankung.');
  else if (!candidate.full) infos.push('Teilbetankung: Der Verbrauch wird bei der nächsten Volltankung mit eingerechnet.');
  else if (row && row.cons == null && !candidate.gap && prev) infos.push('Für diesen Abschnitt kann noch kein Verbrauch berechnet werden (es fehlt eine vorherige Volltankung).');

  return { prev, next, km, row, cons: row?.cons ?? null, expected, expectedIsAvg, ppl, errors, warnings, infos, suggestGap, closesGap, avgAfter: stats([...withNew, tmp]).avgCons };
}

// ---------- Formatierung ----------
const nf = (d) => new Intl.NumberFormat('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const nf0 = nf(0), nf1 = nf(1), nf2 = nf(2), nf3 = nf(3);
export const fmtKm = v => v == null ? '–' : `${nf0.format(v)} km`;
export const fmtNum0 = v => v == null ? '–' : nf0.format(v);
export const fmtNum1 = v => v == null ? '–' : nf1.format(v);
export const fmtNum2 = v => v == null ? '–' : nf2.format(v);
export const fmtL = v => v == null ? '–' : `${nf2.format(v)} l`;
export const fmtEur = v => v == null ? '–' : `${nf2.format(v)} €`;
export const fmtPrice = v => v == null ? '–' : `${nf3.format(v)} €/l`;
export const fmtCons = v => v == null ? '–' : `${nf1.format(v)} l/100 km`;
export const fmtDate = d => {
  if (!d) return '–';
  const [y, m, day] = d.split('-');
  return `${day}.${m}.${y}`;
};
export const fmtMonth = k => {
  const [y, m] = k.split('-');
  return new Date(+y, +m - 1, 1).toLocaleDateString('de-DE', { month: 'short', year: '2-digit' });
};
export const fmtMonthLong = k => {
  const [y, m] = k.split('-');
  return new Date(+y, +m - 1, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
};

/** "45.850" / "45 850" / "6,5" / "1.234,56" → Zahl */
export function parseNum(str, allowThousands = false) {
  if (str == null) return NaN;
  let s = String(str).trim().replace(/\s/g, '').replace(/[€lkm]/gi, '');
  if (!s) return NaN;
  const hasComma = s.includes(','), hasDot = s.includes('.');
  if (hasComma && hasDot) {
    // Das letzte Trennzeichen ist das Dezimalzeichen
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
  } else if (hasComma) {
    s = s.replace(',', '.');
  } else if (hasDot) {
    // "45.850" → Tausendertrenner, "45.85" → Dezimal
    if (allowThousands && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  }
  const n = Number(s);
  return isFinite(n) ? n : NaN;
}

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const monthsAgo = n => {
  const d = new Date(); d.setMonth(d.getMonth() - n); d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

function sum(arr, f) { let s = 0; for (const x of arr) s += f(x) ?? 0; return s; }
