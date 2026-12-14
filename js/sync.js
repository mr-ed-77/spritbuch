// Spritbuch – Synchronisation über Google Drive
//
// Alle Daten liegen als EINE verschlüsselte Datei im Google Drive des Nutzers. Die App erhält nur Zugriff auf
// Dateien, die sie selbst angelegt hat (Scope drive.file). Abgleich: Datei laden → zusammenführen (neuerer Stand
// je Datensatz gewinnt) → Ergebnis wieder hochladen, falls es sich vom Stand in Drive unterscheidet.
import { store } from './store.js';
import { GOOGLE_CLIENT_ID } from './config.js';

export const FILE_NAME = 'spritbuch-sync.json';
const FORMAT = 'spritbuch-sync';
const VERSION = 1;
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const CONFIG_KEY = 'spritbuch.gdrive';
const CLIENT_KEY = 'spritbuch.gdrive-client-id';

// ---------- Konfiguration (je Gerät, wird nicht synchronisiert) & Status ----------
// { password, account?, fileId?, remoteTime?, stand?, lastSync? }
function config() {
  try { return JSON.parse(localStorage.getItem(CONFIG_KEY) ?? 'null'); } catch { return null; }
}
function saveConfig(c) {
  if (c) localStorage.setItem(CONFIG_KEY, JSON.stringify(c));
  else localStorage.removeItem(CONFIG_KEY);
}

export const clientId = () => GOOGLE_CLIENT_ID || localStorage.getItem(CLIENT_KEY) || '';
export function setClientId(id) { localStorage.setItem(CLIENT_KEY, id.trim()); emit({}); }

const fromConfig = c => ({ configured: !!c, account: c?.account, lastSync: c?.lastSync, stand: c?.stand });
let status = { running: false, error: null, report: null, ...fromConfig(config()) };
const listeners = new Set();
function emit(part) {
  status = { ...status, ...part };
  listeners.forEach(fn => fn());
}

let token = null; // { value, until } – nur im Arbeitsspeicher
const tokenValid = () => !!token && token.until > Date.now() + 60_000;

export const getStatus = () => ({
  ...status,
  signedIn: tokenValid(),
  pending: status.configured && store.changedAt() > (status.stand ?? 0), // lokale Änderungen, die noch nicht in Drive sind
});
export const onStatus = fn => listeners.add(fn);

// ---------- Google-Anmeldung (Google Identity Services, Token-Modell) ----------
const gis = () => window.google?.accounts?.oauth2;
let gisLoading = null;
function loadGis() {
  if (gis()) return Promise.resolve();
  gisLoading ??= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => {
      gisLoading = null;
      s.remove();
      fail(new Error('Die Google-Anmeldung konnte nicht geladen werden. Besteht eine Internetverbindung?'));
    };
    document.head.append(s);
  });
  return gisLoading;
}

/** Skript vorab laden, damit das Anmeldefenster beim Tippen nicht vom Popup-Blocker gestoppt wird */
export function prepare() {
  if (clientId() && navigator.onLine) loadGis().catch(() => {});
}

async function getToken(interactive, hint) {
  if (tokenValid()) return token.value;
  if (!interactive) throw new Error('Die Google-Anmeldung ist abgelaufen. Bitte oben auf die Wolke tippen.');
  if (!clientId()) throw new Error('Es ist keine Google-Client-ID eingerichtet.');
  await loadGis();
  return new Promise((ok, fail) => {
    gis().initTokenClient({
      client_id: clientId(),
      scope: SCOPE,
      hint,
      callback: r => {
        if (r.error) return fail(new Error(`Google-Anmeldung fehlgeschlagen: ${r.error_description ?? r.error}`));
        if (!gis().hasGrantedAllScopes(r, SCOPE)) return fail(new Error('Bitte bei der Anmeldung den Zugriff auf Google Drive erlauben (Häkchen setzen).'));
        token = { value: r.access_token, until: Date.now() + Number(r.expires_in) * 1000 };
        ok(token.value);
      },
      error_callback: e => fail(new Error(
        e.type === 'popup_closed' ? 'Die Anmeldung wurde abgebrochen.'
          : e.type === 'popup_failed_to_open' ? 'Das Google-Anmeldefenster wurde blockiert. Bitte Pop-ups für diese Seite erlauben.'
            : `Google-Anmeldung: ${e.message ?? e.type}`)),
    }).requestAccessToken();
  });
}

// ---------- Google Drive ----------
async function drive(url, init = {}, allow404 = false) {
  const t = await getToken(false);
  let r;
  try {
    r = await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${t}` } });
  } catch {
    throw new Error('Google Drive ist nicht erreichbar. Besteht eine Internetverbindung?');
  }
  if (r.status === 401) {
    token = null;
    throw new Error('Die Google-Anmeldung ist abgelaufen. Bitte oben auf die Wolke tippen.');
  }
  if (!r.ok && !(allow404 && r.status === 404)) {
    const text = await r.json().then(j => j.error?.message, () => '');
    throw new Error(`Google Drive meldet Fehler ${r.status}${text ? `: ${text}` : ''}`);
  }
  return r;
}

const loadAccount = async () => (await (await drive(`${API}/about?fields=user(emailAddress)`)).json()).user?.emailAddress;

async function fileInfo(id) {
  const r = await drive(`${API}/files/${id}?fields=id,modifiedTime,trashed`, {}, true);
  if (r.status === 404) return undefined;
  const j = await r.json();
  return j.trashed ? undefined : j;
}

async function findFile() {
  const q = encodeURIComponent(`name='${FILE_NAME}' and trashed=false`);
  // älteste zuerst: Sollte es je zwei Dateien geben, nehmen alle Geräte dieselbe
  const r = await drive(`${API}/files?q=${q}&spaces=drive&orderBy=createdTime&fields=files(id,modifiedTime)`);
  return (await r.json()).files?.[0];
}

const downloadFile = async id => (await drive(`${API}/files/${id}?alt=media`)).text();

async function upload(id, text) {
  const meta = id ? {} : { name: FILE_NAME, mimeType: 'application/json', description: 'Synchronisation der App Spritbuch (verschlüsselt)' };
  const boundary = `sb${crypto.randomUUID()}`;
  const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n`
    + `--${boundary}\r\nContent-Type: application/json\r\n\r\n${text}\r\n--${boundary}--`;
  const r = await drive(`${UPLOAD}/files${id ? `/${id}` : ''}?uploadType=multipart&fields=id,modifiedTime`, {
    method: id ? 'PATCH' : 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
  return r.json();
}

// ---------- Verschlüsselung (AES-GCM, Schlüssel per PBKDF2 aus dem Passwort) ----------
const b64 = bytes => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

// Die Schlüsselableitung ist absichtlich langsam – den zuletzt benutzten Schlüssel merken
let keyCache = null; // { password, salt, key }
async function deriveKey(password, salt) {
  if (keyCache?.password === password && keyCache.salt === salt) return keyCache.key;
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: unb64(salt), iterations: 600_000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  keyCache = { password, salt, key };
  return key;
}

async function encrypt(data, password) {
  const salt = keyCache?.password === password ? keyCache.salt : b64(crypto.getRandomValues(new Uint8Array(16)));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(data)));
  return JSON.stringify({ format: FORMAT, version: VERSION, created: new Date().toISOString(), salt, iv: b64(iv), data: b64(new Uint8Array(cipher)) });
}

async function decrypt(text, password) {
  let f = null;
  try { f = JSON.parse(text); } catch { /* unten gemeldet */ }
  if (f?.format !== FORMAT) throw new Error(`Die Datei ${FILE_NAME} in Google Drive ist keine Sync-Datei dieser App.`);
  if (f.version > VERSION) throw new Error('Die Sync-Datei stammt von einer neueren App-Version. Bitte Spritbuch auf diesem Gerät aktualisieren.');
  try {
    const key = await deriveKey(password, f.salt);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(f.iv) }, key, unb64(f.data))));
  } catch {
    throw new Error('Das Passwort ist falsch oder die Sync-Datei ist beschädigt.');
  }
}

// ---------- Abgleich ----------
let epoch = 0; // steigt beim Trennen: ein noch laufender Abgleich darf danach nichts mehr ändern
let running = null;

async function run(c, interactive) {
  const started = epoch;
  const alive = x => { if (started !== epoch) throw new Error('Die Synchronisation wurde getrennt.'); return x; };
  const first = !c.fileId;

  alive(await getToken(interactive, c.account));
  if (!c.account) c.account = alive(await loadAccount().catch(() => undefined));
  let file = alive((c.fileId && await fileInfo(c.fileId)) || await findFile());
  let received = false, sent = false;

  if (!file || file.modifiedTime !== c.remoteTime || store.changedAt() > (c.stand ?? 0)) {
    for (let attempt = 0; ; attempt++) {
      let data, mustUpload = true;
      // Stand im selben Zug wie die Daten merken: Was während des Hochladens dazukommt, bleibt „noch nicht übertragen“
      let stand;
      if (file) {
        const remote = alive(await decrypt(await downloadFile(file.id), c.password));
        const res = store.mergeRemote(remote, first && attempt === 0);
        stand = store.changedAt();
        data = res.data;
        mustUpload = res.changedRemote;
        received ||= res.changedLocal;
        c.fileId = file.id;
        c.remoteTime = file.modifiedTime;
      } else {
        stand = store.changedAt();
        data = store.syncData();
      }
      if (mustUpload) {
        const text = await encrypt(data, c.password);
        // Hat ein anderes Gerät inzwischen hochgeladen? Dann zuerst erneut zusammenführen.
        const now = file && attempt < 3 ? alive(await fileInfo(file.id)) : null;
        if (now && now.modifiedTime !== file.modifiedTime) { file = now; continue; }
        alive();
        const saved = await upload(file?.id, text);
        c.fileId = saved.id;
        c.remoteTime = saved.modifiedTime;
        sent = true;
      }
      c.stand = stand;
      break;
    }
  }

  alive();
  c.lastSync = Date.now();
  saveConfig(c);
  if (received) return sent ? 'Daten abgeglichen (empfangen und hochgeladen).' : 'Daten aus Google Drive übernommen.';
  return sent ? 'Änderungen in Google Drive gespeichert.' : 'Alles auf dem neuesten Stand.';
}

function execute(c, interactive) {
  const started = epoch;
  const job = (async () => {
    emit({ running: true, error: null });
    try {
      const report = await run(c, interactive);
      emit({ running: false, report, ...fromConfig(config()) });
      return report;
    } catch (e) {
      emit({ running: false, error: started === epoch ? e.message : null });
      throw e;
    }
  })();
  running = job;
  const done = () => { if (running === job) running = null; };
  job.then(done, done);
  return job;
}

/** Abgleich mit Google Drive. interactive = durch Tippen ausgelöst (darf das Anmeldefenster öffnen). */
export function sync(interactive = true) {
  if (running) return running;
  const c = config();
  if (!c) return Promise.reject(new Error('Die Synchronisation ist nicht eingerichtet.'));
  return execute(c, interactive);
}

/** Erstes Verbinden dieses Geräts. Gespeichert wird nur, wenn der Abgleich klappt (z. B. Passwort richtig). */
export async function connect(password) {
  if (!password) throw new Error('Bitte ein Passwort für die Sync-Datei eingeben.');
  if (store.hasDemo()) throw new Error('Auf diesem Gerät sind Beispieldaten geladen. Bitte zuerst unten „Alle Daten löschen“ wählen, damit sie nicht in dein Google Drive gelangen.');
  if (running) await running.catch(() => {});
  return execute({ password }, true);
}

/** Nur dieses Gerät trennen – die Google-Freigabe bleibt, damit andere Geräte weiterarbeiten können */
export function disconnect() {
  epoch++;
  token = null;
  keyCache = null;
  saveConfig(null);
  emit({ error: null, report: null, ...fromConfig(null) });
}

/** Automatischer Abgleich, solange angemeldet: kurz nach Änderungen, beim Zurückkehren zur App und alle 5 Minuten */
export function startAutoSync() {
  if (status.configured) prepare();
  const quiet = () => sync(false).catch(() => {});
  let timer = null;
  const schedule = () => {
    clearTimeout(timer);
    const s = getStatus();
    if (s.pending && s.signedIn && !s.running && !s.error && navigator.onLine) timer = setTimeout(quiet, 4000);
  };
  store.subscribe(schedule);
  onStatus(schedule);
  const check = () => {
    if (document.visibilityState === 'visible' && config() && tokenValid() && navigator.onLine) quiet();
  };
  document.addEventListener('visibilitychange', check);
  window.addEventListener('online', check);
  setInterval(check, 5 * 60_000);
  // In einem anderen Tab verbunden, getrennt oder abgeglichen
  window.addEventListener('storage', e => { if (e.key === CONFIG_KEY && !status.running) emit(fromConfig(config())); });
}
