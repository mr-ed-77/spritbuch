// Spritbuch – lokale Datenhaltung (localStorage)
const KEY = 'spritbuch.v1';

const defaultState = () => ({
  version: 1,
  vehicles: [
    { id: 'v1', name: 'Auto 1', fuel: 'Benzin', tank: null, plate: '' },
    { id: 'v2', name: 'Auto 2', fuel: 'Diesel', tank: null, plate: '' },
  ],
  entries: [],          // {id, vehicleId, date, odo, liters, cost, full, gap, note, created}
  prefs: { vehicleId: 'v1', mode: { v1: 'odo', v2: 'odo' }, range: 12 },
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

function normalize(s) {
  const d = defaultState();
  if (!s || typeof s !== 'object') return d;
  const vehicles = Array.isArray(s.vehicles) && s.vehicles.length ? s.vehicles : d.vehicles;
  const entries = Array.isArray(s.entries) ? s.entries.filter(e => e && e.vehicleId && isFinite(e.odo) && isFinite(e.liters)) : [];
  return {
    version: 1,
    vehicles: vehicles.map((v, i) => ({ ...d.vehicles[i] ?? {}, ...v })),
    entries: entries.map(e => ({
      id: e.id || uid(), vehicleId: e.vehicleId, date: e.date, odo: +e.odo, liters: +e.liters,
      cost: e.cost == null || e.cost === '' ? null : +e.cost, full: e.full !== false, gap: !!e.gap,
      note: e.note || '', created: e.created || Date.now(),
    })),
    prefs: { ...d.prefs, ...(s.prefs || {}), mode: { ...d.prefs.mode, ...(s.prefs?.mode || {}) } },
  };
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach(fn => fn(state));
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const store = {
  get: () => state,
  subscribe: fn => (listeners.add(fn), () => listeners.delete(fn)),
  vehicle: id => state.vehicles.find(v => v.id === id),
  entriesFor: id => state.entries.filter(e => e.vehicleId === id).sort(byOdo),
  addEntry(e) { state.entries.push({ id: uid(), created: Date.now(), ...e }); save(); },
  updateEntry(id, patch) { const e = state.entries.find(x => x.id === id); if (e) Object.assign(e, patch); save(); },
  removeEntry(id) {
    const i = state.entries.findIndex(x => x.id === id);
    const [removed] = i >= 0 ? state.entries.splice(i, 1) : [];
    save();
    return removed;
  },
  restoreEntry(e) { state.entries.push(e); save(); },
  updateVehicle(id, patch) { Object.assign(store.vehicle(id), patch); save(); },
  setPref(k, v) { state.prefs[k] = v; save(); },
  setMode(vehicleId, mode) { state.prefs.mode[vehicleId] = mode; save(); },
  replaceAll(s) { state = normalize(s); save(); },
  reset() { state = defaultState(); save(); },
  exportJson: () => JSON.stringify({ app: 'spritbuch', exported: new Date().toISOString(), ...state }, null, 2),
};

export function byOdo(a, b) {
  return a.odo - b.odo || String(a.date).localeCompare(String(b.date)) || a.created - b.created;
}

// Persistenten Speicher anfragen, damit der Browser die Daten nicht wegräumt
if (navigator.storage?.persist) navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => {});
