// Spritbuch – Zusammenführen zweier Datenstände (Synchronisation zwischen Geräten)
//
// Je Datensatz gewinnt der neuere Stand (Feld u = zuletzt geändert, ms). Gelöschtes ist in `deleted` vermerkt
// (Schlüssel v:<id> bzw. e:<id> → Löschzeitpunkt), damit es nicht von einem anderen Gerät zurückkommt.
// merge(x, x) ist die kanonische Form von x – daran erkennt der Abgleich, ob sich etwas geändert hat.

export const PALETTE = 8; // Anzahl der Fahrzeugfarben
const TOMBSTONE_DAYS = 400;

/** Farbe gehört zum Fahrzeug (nicht zur Position) – fehlende/doppelte Farben auffüllen */
export function assignColors(vehicles) {
  const used = new Set();
  return vehicles.map((v, i) => {
    let color = Number.isInteger(v.color) && v.color >= 0 && v.color < PALETTE && !used.has(v.color) ? v.color : null;
    color ??= [...Array(PALETTE).keys()].find(c => !used.has(c)) ?? i % PALETTE;
    used.add(color);
    return { ...v, color };
  });
}

function mergeById(prefix, local, remote, deleted) {
  const map = new Map(remote.map(r => [r.id, r]));
  for (const l of local) {
    const r = map.get(l.id);
    if (!r || l.u > r.u) map.set(l.id, l); // Gleichstand → Stand aus Drive
  }
  const alive = new Map([...map].filter(([id, x]) => !(deleted[prefix + id] >= x.u)));
  return { map, alive };
}

export function merge(local, remote, now = Date.now()) {
  const deleted = {};
  const limit = now - TOMBSTONE_DAYS * 86_400_000;
  for (const src of [remote.deleted, local.deleted]) {
    for (const [k, t] of Object.entries(src ?? {})) if (t >= limit && t > (deleted[k] ?? -1)) deleted[k] = t;
  }

  const ents = [...mergeById('e:', local.entries, remote.entries, deleted).alive.values()];
  const used = new Set(ents.map(e => e.vehicleId));
  const veh = mergeById('v:', local.vehicles, remote.vehicles, deleted);
  // Ein gelöschtes Fahrzeug bleibt, wenn auf einem anderen Gerät danach noch eine Tankung dafür erfasst wurde.
  // Das unberührte Standardfahrzeug (u = 0) eines neuen Geräts verschwindet, sobald es echte Fahrzeuge gibt.
  let vehicles = [...veh.map.values()].filter(v => used.has(v.id) || (veh.alive.has(v.id) && v.u > 0));
  if (!vehicles.length) vehicles = [...veh.alive.values()].slice(0, 1);

  const ids = new Set(vehicles.map(v => v.id));
  return {
    version: 1,
    vehicles: assignColors(vehicles),
    entries: ents.filter(e => ids.has(e.vehicleId)).sort((a, b) => a.created - b.created || (a.id < b.id ? -1 : 1)),
    deleted: Object.fromEntries(Object.entries(deleted).sort(([a], [b]) => (a < b ? -1 : 1))),
  };
}

const norm = s => String(s).trim().toLowerCase();

/**
 * Beim ERSTEN Verbinden eines Geräts: lokale Fahrzeuge den Fahrzeugen in Drive zuordnen.
 * Das erste Fahrzeug heißt auf jedem Gerät intern „v1“, kann aber ein anderes Auto sein. Gleicher Name = gleiches
 * Fahrzeug; gleiche Standard-ID mit anderem Namen = anderes Fahrzeug (bekommt eine neue ID).
 * Doppelt erfasste Tankungen (gleiches Fahrzeug, Datum, km-Stand, Liter) werden nur einmal übernommen.
 * Liefert { data, ids: Map(alte → neue Fahrzeug-ID) }.
 */
export function align(local, remote, newId) {
  const usedIn = s => new Set(s.entries.map(e => e.vehicleId));
  const lUsed = usedIn(local), rUsed = usedIn(remote);
  const real = (v, used) => v.u > 0 || used.has(v.id);
  const rReal = remote.vehicles.filter(v => real(v, rUsed));
  const remoteEntryVehicle = new Map(remote.entries.map(e => [e.id, e.vehicleId]));
  const ids = new Map(), claimed = new Set();
  const claim = (from, to) => { ids.set(from, to); claimed.add(to); };

  // 1. sicher dasselbe Fahrzeug: gleiche ID und (gleicher Name, eindeutige ID oder gemeinsame Tankungen)
  for (const l of local.vehicles) {
    const r = rReal.find(x => x.id === l.id);
    if (!real(l, lUsed)) { ids.set(l.id, l.id); continue; }
    if (r && (norm(r.name) === norm(l.name) || !/^v\d+$/.test(l.id)
      || local.entries.some(e => e.vehicleId === l.id && remoteEntryVehicle.get(e.id) === l.id))) claim(l.id, l.id);
  }
  // 2. gleicher Name, andere ID  3. ID in Drive schon für ein anderes Auto vergeben → neue ID
  for (const l of local.vehicles) {
    if (ids.has(l.id)) continue;
    const same = rReal.find(x => norm(x.name) === norm(l.name) && !claimed.has(x.id));
    if (same) claim(l.id, same.id);
    else claim(l.id, rReal.some(x => x.id === l.id) || claimed.has(l.id) ? newId() : l.id);
  }

  const key = e => [e.vehicleId, e.date, e.odo, e.liters].join('|');
  const known = new Map(remote.entries.map(e => [key(e), e.id]));
  // Unberührtes Standardfahrzeug weglassen, wenn Drive schon echte Fahrzeuge kennt
  const vehicles = local.vehicles.filter(v => real(v, lUsed) || !rReal.length).map(v => ({ ...v, id: ids.get(v.id) }));
  const entries = local.entries.map(e => ({ ...e, vehicleId: ids.get(e.vehicleId) }))
    .filter(e => { const k = known.get(key(e)); return k === undefined || k === e.id; });
  return { data: { ...local, vehicles, entries }, ids };
}
