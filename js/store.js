// Spritbuch – lokale Datenhaltung (localStorage)
import { PALETTE, align, assignColors, merge } from './merge.js';

const KEY = 'spritbuch.v1';

export const MAX_VEHICLES = PALETTE; // so viele Farben hat die (farbfehlsichtig geprüfte) Palette

const defaultState = () => ({
  version: 1,
  vehicles: [
    { id: 'v1', name: 'Mein Auto', fuel: 'Benzin', tank: null, plate: '', color: 0, u: 0 },
  ],
  entries: [],          // {id, vehicleId, date, odo, liters, cost, full, gap, start, note, created, u}
  prefs: { vehicleId: 'v1', mode: {}, range: 12 }, // je Gerät, wird nicht synchronisiert
  // Für die Synchronisation: u je Datensatz = zuletzt geändert (0 = unberührter Standard), Löschvermerke, letzte Änderung
  deleted: {},
  changedAt: 0,
});

let state = load();
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    return normalize(JSON.parse(raw));
  } catch (e) {
    console.error('Spritbuch: Daten konnten nicht geladen werden', e);
    return defaultState();
  }
}

// Feste Feldreihenfolge: Der Abgleich vergleicht Datenstände als JSON-Text
function normalize(s) {
  const d = defaultState();
  if (!s || typeof s !== 'object') return d;
  // Bewusst ohne Obergrenze: Nach einem Abgleich können es mehr als MAX_VEHICLES sein – nichts davon wegwerfen
  const raw = Array.isArray(s.vehicles) && s.vehicles.length ? s.vehicles : d.vehicles;
  const vehicles = assignColors(raw.map((v, i) => {
    const n = { id: v.id || uid(), name: v.name || `Auto ${i + 1}`, fuel: v.fuel || 'Benzin', tank: v.tank ?? null, plate: v.plate || '', color: v.color ?? null };
    // Daten aus Versionen ohne Synchronisation: älter als jede neue Änderung, aber echter als das Standardfahrzeug
    const untouched = n.name === 'Mein Auto' && !n.plate && !n.tank && n.fuel === 'Benzin';
    return { ...n, u: Number.isFinite(v.u) ? v.u : untouched ? 0 : 1 };
  }));
  const ids = new Set(vehicles.map(v => v.id));
  const entries = Array.isArray(s.entries) ? s.entries.filter(e => e && ids.has(e.vehicleId) && isFinite(e.odo) && isFinite(e.liters)) : [];
  const prefs = { ...d.prefs, ...(s.prefs || {}), mode: { ...(s.prefs?.mode || {}) } };
  if (!ids.has(prefs.vehicleId)) prefs.vehicleId = vehicles[0].id;
  return {
    version: 1,
    vehicles,
    entries: entries.map(e => {
      const created = e.created || Date.now();
      return {
        id: e.id || uid(), vehicleId: e.vehicleId, date: e.date, odo: +e.odo, liters: +e.liters,
        cost: e.cost == null || e.cost === '' ? null : +e.cost, full: e.full !== false, gap: !!e.gap,
        start: !!e.start, note: e.note || '', created, u: Number.isFinite(e.u) ? e.u : created,
      };
    }),
    prefs,
    deleted: s.deleted && typeof s.deleted === 'object' ? { ...s.deleted } : {},
    changedAt: Number.isFinite(s.changedAt) ? s.changedAt : 0,
  };
}

/** Speichern ohne Änderungsvermerk: Ansichtseinstellungen und Daten, die aus dem Abgleich kommen */
function write(info = {}) {
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach(fn => fn(info));
}

/** Speichern nach Änderungen an Fahrzeugen oder Tankungen */
function save() {
  state.changedAt = Math.max(Date.now(), state.changedAt + 1);
  write();
}

// Immer neuer als der bisherige Stand – auch wenn die Uhr eines anderen Geräts vorgeht
const touch = x => { x.u = Math.max(Date.now(), (x.u || 0) + 1); return x; };
const tomb = (prefix, x) => { state.deleted[prefix + x.id] = Math.max(Date.now(), x.u || 0); };

// Änderungen aus anderen Tabs übernehmen
window.addEventListener('storage', e => {
  if (e.key !== KEY) return;
  state = load();
  listeners.forEach(fn => fn({ external: true }));
});

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Synchronisiert werden nur Fahrzeuge, Tankungen und Löschvermerke
const syncPart = ({ vehicles, entries, deleted }) => ({ vehicles, entries, deleted });

export const store = {
  get: () => state,
  subscribe: fn => (listeners.add(fn), () => listeners.delete(fn)),
  vehicle: id => state.vehicles.find(v => v.id === id),
  entriesFor: id => state.entries.filter(e => e.vehicleId === id).sort(byOdo),
  addEntry: e => store.addEntries([e])[0],
  addEntries(list) { const out = list.map(e => touch({ created: Date.now(), ...e, id: uid() })); state.entries.push(...out); save(); return out; },
  addVehicle(v = {}) {
    if (state.vehicles.length >= MAX_VEHICLES) return null;
    const used = new Set(state.vehicles.map(x => x.color));
    const color = [...Array(MAX_VEHICLES).keys()].find(c => !used.has(c));
    const names = new Set(state.vehicles.map(x => x.name));
    let k = state.vehicles.length + 1;
    while (names.has(`Auto ${k}`)) k++;
    const n = touch({ id: uid(), name: `Auto ${k}`, fuel: 'Benzin', tank: null, plate: '', ...v, color });
    state.vehicles.push(n);
    state.prefs.vehicleId = n.id;
    save();
    return n;
  },
  removeVehicle(id) {
    if (state.vehicles.length <= 1 || !store.vehicle(id)) return;
    tomb('v:', store.vehicle(id));
    store.entriesFor(id).forEach(e => tomb('e:', e));
    state.vehicles = state.vehicles.filter(v => v.id !== id);
    state.entries = state.entries.filter(e => e.vehicleId !== id);
    delete state.prefs.mode[id];
    if (state.prefs.vehicleId === id) state.prefs.vehicleId = state.vehicles[0].id;
    save();
  },
  updateEntry(id, patch) { const e = state.entries.find(x => x.id === id); if (e) { touch(Object.assign(e, patch)); save(); } },
  removeEntry(id) {
    const i = state.entries.findIndex(x => x.id === id);
    if (i < 0) return undefined;
    const [removed] = state.entries.splice(i, 1);
    tomb('e:', removed);
    save();
    return removed;
  },
  restoreEntry(e) {
    e.u = Math.max(e.u || 0, state.deleted['e:' + e.id] || 0);
    delete state.deleted['e:' + e.id];
    state.entries.push(touch(e));
    save();
  },
  updateVehicle(id, patch) { const v = store.vehicle(id); if (v) { touch(Object.assign(v, patch)); save(); } },
  setPref(k, v) { state.prefs[k] = v; write(); },
  setMode(vehicleId, mode) { state.prefs.mode[vehicleId] = mode; state.prefs.lastMode = mode; write(); },
  /**
   * Alle Daten ersetzen (Backup, Beispieldaten). asNewest = Gerät ist mit Drive verbunden: Der neue Stand gilt als
   * jüngste Änderung, und was darin fehlt, gilt als gelöscht – sonst käme beim nächsten Abgleich alles Alte zurück.
   */
  replaceAll(s, asNewest = false) {
    const old = state;
    state = normalize(s);
    state.changedAt = old.changedAt;
    if (asNewest) {
      state.deleted = { ...old.deleted };
      for (const [prefix, kind] of [['v:', 'vehicles'], ['e:', 'entries']]) {
        const before = new Map(old[kind].map(x => [x.id, x]));
        for (const x of state[kind]) {
          const key = prefix + x.id;
          x.u = Math.max(x.u, before.get(x.id)?.u || 0, state.deleted[key] || 0);
          touch(x);
          delete state.deleted[key];
          before.delete(x.id);
        }
        before.forEach(x => tomb(prefix, x));
      }
    }
    save();
  },
  reset() { state = defaultState(); save(); },
  exportJson: () => JSON.stringify({ app: 'spritbuch', exported: new Date().toISOString(), ...state }, null, 2),

  // ---------- Synchronisation ----------
  /** Zeitpunkt der letzten lokalen Änderung an Fahrzeugen oder Tankungen (ms) */
  changedAt: () => state.changedAt,
  hasDemo: () => state.entries.some(e => String(e.id).startsWith('demo-')),
  /** Inhalt der Sync-Datei: kanonische Form ohne gerätebezogene Einstellungen */
  syncData() { const s = syncPart(normalize(state)); return merge(s, s); },
  /**
   * Stand aus der Sync-Datei mit den lokalen Daten zusammenführen.
   * first = dieses Gerät wird gerade erst verbunden (Fahrzeuge einander zuordnen).
   */
  mergeRemote(raw, first = false) {
    const remote = syncPart(normalize(raw));
    let local = syncPart(normalize(state));
    const before = JSON.stringify(merge(local, local));
    let ids = new Map();
    if (first) ({ data: local, ids } = align(local, remote, uid));
    const data = merge(local, remote);
    const json = JSON.stringify(data);
    const changedLocal = json !== before;
    if (changedLocal) {
      const map = id => ids.get(id) ?? id;
      const prefs = {
        ...state.prefs, vehicleId: map(state.prefs.vehicleId),
        mode: Object.fromEntries(Object.entries(state.prefs.mode).map(([id, m]) => [map(id), m])),
      };
      state = normalize({ ...JSON.parse(json), prefs, changedAt: state.changedAt });
      write({ external: true });
    }
    return { data, changedLocal, changedRemote: json !== JSON.stringify(merge(remote, remote)) };
  },
};

export function byOdo(a, b) {
  return a.odo - b.odo || String(a.date).localeCompare(String(b.date)) || a.created - b.created;
}

// Persistenten Speicher anfragen, damit der Browser die Daten nicht wegräumt
if (navigator.storage?.persist) navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => {});
