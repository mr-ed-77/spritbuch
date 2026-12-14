// Spritbuch – Oberfläche der Synchronisation: Wolke in der Titelleiste und Abschnitt in den Einstellungen
import * as sync from './sync.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clock = t => {
  if (!t) return '–';
  const d = new Date(t);
  const sameDay = d.toDateString() === new Date().toDateString();
  return d.toLocaleString('de-DE', { ...(sameDay ? {} : { day: '2-digit', month: '2-digit' }), hour: '2-digit', minute: '2-digit' });
};
const note = (cls, text) => `<div class="notice ${cls}" role="${cls === 'bad' ? 'alert' : 'status'}"><span class="ico" aria-hidden="true">${cls === 'bad' ? '!' : 'i'}</span><span>${esc(text)}</span></div>`;
const helpLink = '<a href="#help" data-help="helpSync">Anleitung</a>';

let ui; // { ask, toast } aus app.js

function renderButton() {
  const s = sync.getStatus();
  const btn = $('#syncBtn');
  btn.hidden = !s.configured;
  const [state, mark, title] = s.running ? ['run', '…', 'Synchronisiere mit Google Drive']
    : s.error ? ['bad', '!', `Synchronisation fehlgeschlagen: ${s.error}`]
      : s.pending ? ['pending', '↑', 'Änderungen sind noch nicht in Google Drive. Tippen zum Synchronisieren']
        : !s.signedIn ? ['idle', '', `Zuletzt synchronisiert: ${clock(s.lastSync)}. Tippen zum Synchronisieren`]
          : ['ok', '✓', `Synchronisiert: ${clock(s.lastSync)}. Tippen zum erneuten Abgleich`];
  btn.dataset.state = state;
  btn.disabled = s.running;
  btn.title = title;
  btn.setAttribute('aria-label', title);
  $('#syncMark').textContent = mark;
}

function settingsHtml() {
  const s = sync.getStatus();
  const error = s.error ? note('bad', s.error) : '';
  if (!sync.clientId()) return `
    <p class="muted">Gleiche deine Tankungen zwischen Handy, Tablet und PC ab, über eine verschlüsselte Datei in deinem eigenen Google Drive.</p>
    <p class="muted">Dafür braucht die App einmalig eine Google-Client-ID. Wie du sie anlegst, steht in der ${helpLink}.</p>
    <div class="field"><label for="syncClient">Google-Client-ID</label>
      <input id="syncClient" placeholder="…apps.googleusercontent.com" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
    <button type="button" class="btn primary" data-sync="client">Client-ID speichern</button>`;
  if (!s.configured) return `
    <p class="muted">Gleiche deine Tankungen zwischen Handy, Tablet und PC ab, über eine verschlüsselte Datei in deinem eigenen Google Drive. Nimm auf allen Geräten <strong>dasselbe Passwort</strong>. ${helpLink}</p>
    <form class="stack" id="syncForm">
      <div class="field"><label for="syncPw">Passwort für die Sync-Datei</label>
        <input id="syncPw" type="password" autocomplete="new-password" required></div>
      <label class="switch"><input type="checkbox" id="syncShow"><span class="switch-ui" aria-hidden="true"></span><span>Passwort anzeigen</span></label>
      ${error}
      <button class="btn primary" ${s.running ? 'disabled' : ''}>${s.running ? 'Verbinde …' : 'Mit Google Drive verbinden'}</button>
    </form>`;
  return `
    <p>Verbunden${s.account ? ` mit <strong>${esc(s.account)}</strong>` : ''}<br>
      <span class="muted small">Letzter Abgleich: ${clock(s.lastSync)}${s.report && !s.error ? ` · ${esc(s.report)}` : ''}</span></p>
    ${error}
    ${s.pending && !s.error ? note('info', 'Es gibt Änderungen, die noch nicht in Google Drive sind.') : ''}
    <div class="btn-row">
      <button type="button" class="btn primary" data-sync="now" ${s.running ? 'disabled' : ''}>${s.running ? 'Synchronisiere …' : 'Jetzt synchronisieren'}</button>
      <button type="button" class="btn" data-sync="off">Trennen</button>
    </div>
    <p class="muted small">Die Google-Anmeldung gilt etwa eine Stunde. Solange gleicht die App von selbst ab. Danach einmal oben auf die Wolke tippen. ${helpLink}</p>`;
}

function renderSettings() {
  const box = $('#syncBox');
  // Eingaben nicht wegzeichnen, während jemand tippt
  if (box.contains(document.activeElement) && document.activeElement.matches('input') && !sync.getStatus().running) return;
  const pw = $('#syncPw')?.value, show = $('#syncShow')?.checked;
  box.innerHTML = settingsHtml();
  if (pw && $('#syncPw')) {
    $('#syncPw').value = pw;
    $('#syncShow').checked = show;
    $('#syncPw').type = show ? 'text' : 'password';
  }
}

export function renderSync() {
  renderButton();
  renderSettings();
}

/** Abgleich auf Tippen – Fehler stehen danach am Knopf und in den Einstellungen */
const syncNow = () => sync.sync(true).then(ui.toast, e => ui.toast(e.message));

export function initSync(helpers) {
  ui = helpers;
  const box = $('#syncBox');
  $('#syncBtn').addEventListener('click', syncNow);
  box.addEventListener('focusin', e => { if (e.target.id === 'syncPw') sync.prepare(); });
  box.addEventListener('change', e => { if (e.target.id === 'syncShow') $('#syncPw').type = e.target.checked ? 'text' : 'password'; });
  box.addEventListener('submit', e => {
    e.preventDefault();
    document.activeElement?.blur();
    sync.connect($('#syncPw').value).then(ui.toast, err => { renderSettings(); ui.toast(err.message); });
  });
  box.addEventListener('click', async e => {
    const act = e.target.closest('[data-sync]')?.dataset.sync;
    if (act === 'now') syncNow();
    if (act === 'client') {
      const id = $('#syncClient').value.trim();
      if (!id.endsWith('.apps.googleusercontent.com')) return ui.toast('Die Client-ID endet auf „.apps.googleusercontent.com“.');
      sync.setClientId(id);
      ui.toast('Client-ID gespeichert');
    }
    if (act === 'off' && await ui.ask('Synchronisation trennen?', 'Dieses Gerät wird nicht mehr abgeglichen. Die Daten hier und die Datei in Google Drive bleiben erhalten.', 'Trennen')) {
      sync.disconnect();
      ui.toast('Synchronisation getrennt');
    }
  });
  sync.onStatus(renderSync);
  sync.startAutoSync();
  renderSync();
}
