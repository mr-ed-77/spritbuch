// Spritbuch – lokale Datenhaltung (localStorage)
const KEY = 'spritbuch.v1';

export const MAX_VEHICLES = 8; // so viele Farben hat die (farbfehlsichtig geprüfte) Palette

const defaultState = () => ({
  version: 1,
  vehicles: [
    { id: 'v1', name: 'Mein Auto', fuel: 'Benzin', tank: null, plate: '', color: 0 },
  ],
  entries: [],          // {id, vehicleId, date, odo, liters, cost, full, gap, start, note, created}
  prefs: { vehicleId: 'v1', mode: {}, range: 12 },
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
  const raw = Array.isArray(s.vehicles) && s.vehicles.length ? s.vehicles.slice(0, MAX_VEHICLES) : d.vehicles;
  // Farbe gehört zum Fahrzeug (nicht zur Position) – fehlende/doppelte Farben auffüllen
  const used = new Set();
  const vehicles = raw.map((v, i) => {
    let color = Number.isInteger(v.color) && v.color >= 0 && v.color < MAX_VEHICLES && !used.has(v.color) ? v.color : null;
    if (color == null) color = [...Array(MAX_VEHICLES).keys()].find(c => !used.has(c));
    used.add(color);
    return { fuel: 'Benzin', tank: null, plate: '', ...v, id: v.id || uid(), name: v.name || `Auto ${i + 1}`, color };
  });
  const ids = new Set(vehicles.map(v => v.id));
  const entries = Array.isArray(s.entries) ? s.entries.filter(e => e && ids.has(e.vehicleId) && isFinite(e.odo) && isFinite(e.liters)) : [];
  const prefs = { ...d.prefs, ...(s.prefs || {}), mode: { ...(s.prefs?.mode || {}) } };
  if (!ids.has(prefs.vehicleId)) prefs.vehicleId = vehicles[0].id;
  return {
    version: 1,
    vehicles,
    entries: entries.map(e => ({
      id: e.id || uid(), vehicleId: e.vehicleId, date: e.date, odo: +e.odo, liters: +e.liters,
      cost: e.cost == null || e.cost === '' ? null : +e.cost, full: e.full !== false, gap: !!e.gap,
      start: !!e.start, note: e.note || '', created: e.created || Date.now(),
    })),
    prefs,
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
  addEntry(e) { const n = { created: Date.now(), ...e, id: uid() }; state.entries.push(n); save(); return n; },
  addEntries(list) { const out = list.map(e => ({ created: Date.now(), ...e, id: uid() })); state.entries.push(...out); save(); return out; },
  addVehicle(v = {}) {
    if (state.vehicles.length >= MAX_VEHICLES) return null;
    const used = new Set(state.vehicles.map(x => x.color));
    const color = [...Array(MAX_VEHICLES).keys()].find(c => !used.has(c));
    const names = new Set(state.vehicles.map(x => x.name));
    let k = state.vehicles.length + 1;
    while (names.has(`Auto ${k}`)) k++;
    const n = { id: uid(), name: `Auto ${k}`, fuel: 'Benzin', tank: null, plate: '', ...v, color };
    state.vehicles.push(n);
    state.prefs.vehicleId = n.id;
    save();
    return n;
  },
  removeVehicle(id) {
    if (state.vehicles.length <= 1) return;
    state.vehicles = state.vehicles.filter(v => v.id !== id);
    state.entries = state.entries.filter(e => e.vehicleId !== id);
    delete state.prefs.mode[id];
    if (state.prefs.vehicleId === id) state.prefs.vehicleId = state.vehicles[0].id;
    save();
  },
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
  setMode(vehicleId, mode) { state.prefs.mode[vehicleId] = mode; state.prefs.lastMode = mode; save(); },
  replaceAll(s) { state = normalize(s); save(); },
  reset() { state = defaultState(); save(); },
  exportJson: () => JSON.stringify({ app: 'spritbuch', exported: new Date().toISOString(), ...state }, null, 2),
};

export function byOdo(a, b) {
  return a.odo - b.odo || String(a.date).localeCompare(String(b.date)) || a.created - b.created;
}

// Persistenten Speicher anfragen, damit der Browser die Daten nicht wegräumt
if (navigator.storage?.persist) navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => {});
