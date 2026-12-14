<p align="center">
  <img src="icons/icon-192.png" width="96" height="96" alt="Spritbuch-Logo">
</p>

<h1 align="center">Spritbuch</h1>

<p align="center">
  <strong>Das einfache Tankbuch für deine Autos.</strong><br>
  Tankungen in Sekunden erfassen, den Verbrauch automatisch berechnen lassen, Kosten im Blick behalten.<br>
  Läuft offline, lässt sich installieren, ohne eigenen Server. Auf Wunsch mit Abgleich über dein Google Drive.
</p>

<p align="center">
  👉 <a href="https://mr-ed-77.github.io/spritbuch/"><strong>Spritbuch öffnen</strong></a>
</p>

<p align="center">
  <img src="docs/screenshots/tanken.png" width="230" alt="Tankung erfassen">
  <img src="docs/screenshots/pruefung.png" width="230" alt="Prüf-Dialog: Stimmt das so?">
  <img src="docs/screenshots/uebersicht.png" width="230" alt="Übersicht mit Durchschnittsverbrauch">
</p>

---

## Inhalt

- [Funktionen](#funktionen)
- [So funktioniert's](#so-funktionierts)
- [Installation als App](#installation-als-app)
- [Wie wird gerechnet?](#wie-wird-gerechnet)
- [Synchronisation über Google Drive](#synchronisation-über-google-drive)
- [Daten & Datenschutz](#daten--datenschutz)
- [Screenshots](#screenshots)
- [Für Entwickler](#für-entwickler)
- [FAQ](#faq)

---

## Funktionen

| | |
|---|---|
| ⛽ **Schnelle Eingabe** | Gib den **km-Stand** oder die **gefahrenen km** (Tageskilometerzähler) ein, dazu die Liter und optional den Betrag. Den jeweils anderen Wert und den Literpreis siehst du schon beim Tippen. |
| ✅ **„Stimmt das so?“** | Vor dem Speichern zeigt die App, was sie angenommen und berechnet hat. Berechnete Werte sind markiert. |
| 🔎 **Plausibilitätsprüfung** | Die App warnt bei auffällig niedrigem oder hohem Verbrauch, wenn mehr km gefahren wurden, als eine Tankfüllung reicht, bei mehr Litern als Tankvolumen, bei ungewöhnlichem Literpreis, doppeltem km-Stand oder unpassendem Datum. |
| 🕳️ **Vergessene Tankungen** | Eine vergessene Tankung markierst du als Lücke: Die km zählen weiter, dein Durchschnitt bleibt aber korrekt. Trägst du die Tankung später nach, schließt die App die Lücke automatisch. |
| 🚀 **Sofort-Start** | Bei der ersten Tankung eines Fahrzeugs gibst du km-Stand **und** Tageskilometer ein, dann steht der Verbrauch sofort fest. Du musst nicht auf die zweite Tankung warten. |
| ½ **Teilbetankungen** | Nicht vollgetankt? Die Liter werden bei der nächsten Volltankung mit eingerechnet (Voll-zu-Voll-Methode). |
| 🚗 **Mehrere Fahrzeuge** | Bis zu 8 Fahrzeuge, jedes mit eigener, fester Farbe. |
| 📊 **Dashboards** | Ø-Verbrauch, letzter Verbrauch, Kosten je 100 km, Ø-Spritpreis, Fahrleistung und Tankkosten, dazu Diagramme mit Tooltips und ein **Vergleich** aller Fahrzeuge. Zeitraum: 6, 12 oder 24 Monate oder alles. |
| 📝 **Verlauf** | Alle Tankungen nach Monaten gruppiert. Tankungen bearbeiten oder löschen, mit „Rückgängig“. |
| 📴 **Offline & installierbar** | Als PWA auf Android, iOS und Desktop installierbar. Funktioniert auch im Funkloch an der Tankstelle. |
| ☁️ **Synchronisation** | Optionaler Abgleich zwischen Handy, Tablet und PC über eine **verschlüsselte Datei im eigenen Google Drive**. |
| 🔒 **Privat** | Alle Daten bleiben auf deinem Gerät, solange du die Synchronisation nicht einschaltest. Backup und Wiederherstellung per JSON, Export als CSV für Excel. |
| 🌗 **Hell & dunkel** | Folgt automatisch der Einstellung deines Geräts. |
| ❓ **Hilfe eingebaut** | Eine ausführliche Anleitung direkt in der App (das „?“ oben rechts). |

---

## So funktioniert's

### 1. Fahrzeuge einrichten
Unter **Einstellungen** legst du deine Fahrzeuge an und gibst ihnen einen Namen. Optional trägst du die Kraftstoffart und das **Tankvolumen** ein. Mit dem Tankvolumen erkennt die App noch zuverlässiger, wenn eine Tankung vergessen wurde.

### 2. Erste Tankung
Gib den **aktuellen km-Stand** ein und, falls du ihn kennst, den **Tageskilometerzähler** (gefahrene km seit der letzten Tankung). Die App berechnet daraus den km-Stand der letzten Tankung und liefert sofort den ersten Verbrauch.

> Kennst du die Tageskilometer nicht, lass das Feld leer. Dann ist die erste Tankung dein Startpunkt, und ab der nächsten Tankung gibt es Werte.

<img src="docs/screenshots/erste-tankung.png" width="260" alt="Erste Tankung mit Tageskilometern">

### 3. Bei jeder weiteren Tankung
Fahrzeug wählen, km-Stand **oder** gefahrene km eintragen, dazu Liter und Betrag. Dann auf **Weiter zur Prüfung** tippen. Die App merkt sich pro Fahrzeug, welche Eingabeart du bevorzugst.

### 4. Prüfen und speichern
Der Prüf-Dialog zeigt alle Werte, die berechneten Angaben und das Ergebnis im Vergleich zu deinem Durchschnitt. Ist etwas auffällig, sagt die App dir, was sie vermutet:

<img src="docs/screenshots/pruefung-warnung.png" width="260" alt="Warnung: Tankung vergessen?">

- **„Ich habe eine Tankung vergessen“**: Der Abschnitt wird als Lücke markiert und fließt nicht in den Verbrauch ein.
- **„Die Werte stimmen – speichern“**: Die Tankung wird trotz Hinweis so gespeichert.
- **„Korrigieren“**: zurück zur Eingabe.

---

## Installation als App

| Gerät | So geht's |
|---|---|
| **Android** (Chrome) | Seite öffnen → Menü **⋮** → **App installieren** |
| **iPhone / iPad** (Safari) | Seite öffnen → **Teilen** → **Zum Home-Bildschirm** |
| **Windows / macOS** (Chrome, Edge) | Installations-Symbol rechts in der Adressleiste |

Nach der Installation startet Spritbuch wie eine normale App und funktioniert auch ohne Internet. Gibt es eine neue Version, erscheint unten der Hinweis **„Neue Version verfügbar“**.

---

## Wie wird gerechnet?

Spritbuch verwendet die **Voll-zu-Voll-Methode**:

```
Verbrauch [l/100 km] = Liter seit der letzten Volltankung ÷ gefahrene km × 100
```

- Ein **Abschnitt** reicht von einer Volltankung zur nächsten. Die Liter von Teilbetankungen dazwischen werden addiert.
- Der **Durchschnitt** ist *Summe aller Liter ÷ Summe aller km* über alle gültigen Abschnitte, also kein Mittelwert der Einzelwerte. Lange Strecken zählen entsprechend mehr.
- **Lücken** (vergessene Tankungen) unterbrechen die Kette. Die km zählen zur Fahrleistung, aber nicht zum Verbrauch.
- **Kosten je 100 km** = Ø-Verbrauch × Ø-Literpreis
- Als Vergleichswert für die Plausibilitätsprüfung dient dein bisheriger Durchschnitt (ab zwei Abschnitten), sonst ein typischer Wert für die Kraftstoffart.

---

## Synchronisation über Google Drive

**Einstellungen → Synchronisation (Google Drive)**: Passwort für die Sync-Datei festlegen → **Mit Google Drive verbinden**. Auf jedem weiteren Gerät mit demselben Google-Konto und demselben Passwort wiederholen.

- Alle Daten liegen als **eine verschlüsselte Datei** `spritbuch-sync.json` in deinem Google Drive (AES-GCM, Schlüssel per PBKDF2 aus dem Passwort). Ohne Passwort ist sie nicht lesbar.
- Die App nutzt nur den Zugriff `drive.file`: Sie sieht ausschließlich Dateien, die sie selbst angelegt hat.
- Die Google-Anmeldung gilt etwa eine Stunde. Nach dem Öffnen der App einmal oben auf die **Wolke** tippen, danach läuft der Abgleich automatisch: kurz nach Änderungen, beim Zurückkehren zur App und alle 5 Minuten.
- Je Fahrzeug und Tankung gewinnt der **neuere Stand**. Gelöschtes wird als Löschvermerk 400 Tage mitgeführt, damit es nicht von einem anderen Gerät zurückkommt.
- Beim ersten Verbinden gelten Fahrzeuge mit **gleichem Namen** als dasselbe Auto.
- **Backup importieren** gilt als neueste Änderung und wird an alle verbundenen Geräte verteilt. **Alle Daten löschen** und **Beispieldaten laden** trennen die Synchronisation, die Datei in Drive bleibt unverändert.

### Google Drive einrichten (einmalig, nur für den Betreiber der App)

Die App braucht eine eigene Google-OAuth-Client-ID. Sie ist öffentlich und kein Geheimnis.

1. In der [Google Cloud Console](https://console.cloud.google.com/) ein Projekt anlegen und die **Google Drive API** aktivieren.
2. **Google Auth Platform → Branding:** App-Name, Startseite (`https://<name>.github.io/spritbuch/`), Datenschutzerklärung (`…/spritbuch/datenschutz.html`) und autorisierte Domain (`<name>.github.io`) eintragen.
3. **Zielgruppe:** „Extern“ wählen und **App veröffentlichen**.
4. **Clients → Client erstellen → Webanwendung.** Unter „Autorisierte JavaScript-Quellen“ `https://<name>.github.io` und für die Entwicklung `http://localhost:8791` eintragen.
5. Die Client-ID (`….apps.googleusercontent.com`) in `js/config.js` bei `GOOGLE_CLIENT_ID` eintragen und pushen. Alternativ in der App unter Einstellungen eintragen (gilt dann nur für dieses Gerät).

---

## Daten & Datenschutz

- Alle Daten liegen **lokal** im Browser (`localStorage`). Es gibt keinen eigenen Server, kein Konto und kein Tracking. Einzige Ausnahme ist die optionale, verschlüsselte [Synchronisation](#synchronisation-über-google-drive) ins **eigene** Google Drive. Details: [`datenschutz.html`](datenschutz.html)
- Die App fordert beim Browser „dauerhaften Speicher“ an, damit die Daten nicht automatisch aufgeräumt werden.
- Ohne Synchronisation gilt: Löschst du die Browserdaten oder wechselst du das Gerät, sind die Daten weg. Erstelle daher regelmäßig unter **Einstellungen → Backup exportieren** eine JSON-Sicherung. Über **Backup importieren** stellst du sie wieder her, auch auf einem neuen Gerät.
- **CSV-Export** (Semikolon-getrennt, deutsches Zahlenformat) für Excel und LibreOffice.

---

## Screenshots

<p>
  <img src="docs/screenshots/tanken.png" width="200" alt="Tanken">
  <img src="docs/screenshots/pruefung.png" width="200" alt="Prüfung">
  <img src="docs/screenshots/uebersicht.png" width="200" alt="Übersicht">
  <img src="docs/screenshots/diagramme.png" width="200" alt="Diagramme">
  <img src="docs/screenshots/vergleich.png" width="200" alt="Vergleich">
  <img src="docs/screenshots/hilfe.png" width="200" alt="Hilfe">
</p>

> Die Screenshots zeigen die eingebauten Beispieldaten (Einstellungen → „Beispieldaten laden“).

---

## Für Entwickler

Reines **HTML, CSS und JavaScript (ES-Module)** ohne Build-Schritt, ohne Framework und ohne Abhängigkeiten. Die Diagramme sind handgeschriebene SVGs, die Farbpalette ist auf Farbfehlsichtigkeit geprüft.

### Projektstruktur

```
index.html              App-Gerüst inkl. Hilfe-Seite
manifest.webmanifest    PWA-Manifest (Icons, Shortcuts)
sw.js                   Service Worker: Netz zuerst, Cache als Offline-Fallback
css/app.css             Styles (hell/dunkel, mobil/Desktop)
js/app.js               Oberfläche: Eingabe, Prüf-Dialog, Dashboards, Verlauf, Einstellungen
js/calc.js              Verbrauchsberechnung, Plausibilitätsprüfung, Zahlen-Parsing & Formatierung
js/charts.js            SVG-Linien- und Säulendiagramme mit Hover-Tooltips
js/store.js             Datenhaltung (localStorage), Fahrzeuge, Migration
js/merge.js             Zusammenführen zweier Datenstände (Synchronisation)
js/sync.js              Google Drive: Anmeldung, Verschlüsselung, Abgleich
js/syncui.js            Wolke in der Titelleiste, Abschnitt in den Einstellungen
js/config.js            Google-OAuth-Client-ID
datenschutz.html        Datenschutzerklärung (für die Google-Anmeldung)
icons/                  App-Icons (SVG + PNG, inkl. maskable)
docs/screenshots/       Bilder für diese README
```

### Lokal starten

Ein beliebiger statischer Webserver genügt, z. B.:

```bash
php -S localhost:8791
# oder
python -m http.server 8791
```

Danach http://localhost:8791 öffnen.

> ⚠️ Der Service Worker gilt pro Ursprung (Host und Port). Läuft auf demselben Port schon eine andere PWA, nimm einen anderen Port.

### Datenmodell

```jsonc
{
  "vehicles": [{ "id": "v1", "name": "Golf", "fuel": "Benzin", "tank": 50, "plate": "", "color": 0, "u": 0 }],
  "entries": [{
    "id": "…", "vehicleId": "v1", "date": "2026-12-05",
    "odo": 67298,        // km-Stand
    "liters": 38.72,
    "cost": 67.40,       // optional
    "full": true,        // vollgetankt?
    "gap": false,        // davor wurde eine Tankung vergessen
    "start": false,      // berechneter Startpunkt (aus Tageskilometern), keine echte Tankung
    "note": "",
    "created": 1796428800000,
    "u": 1796428800000   // zuletzt geändert (für die Synchronisation)
  }],
  "deleted": { "e:<id>": 1796428800000 },  // Löschvermerke (v: Fahrzeug, e: Tankung)
  "changedAt": 1796428800000,
  "prefs": { "vehicleId": "v1", "mode": { "v1": "odo" }, "range": 12 }
}
```

### Neue Version veröffentlichen

1. Änderungen machen und lokal testen.
2. `VERSION` in `sw.js` **und** `APP_VERSION` in `js/app.js` erhöhen.
3. Committen und auf `main` pushen. GitHub Pages veröffentlicht automatisch.

Installierte Apps zeigen dann „Neue Version verfügbar“ an.

### Beitragen

Fehler gefunden oder eine Idee? Gerne als [Issue](https://github.com/mr-ed-77/spritbuch/issues) oder Pull Request.

---

## FAQ

**Kann ich meine Daten auf mehreren Geräten nutzen?**
Ja, mit der [Synchronisation über Google Drive](#synchronisation-über-google-drive). Ohne Synchronisation exportierst du ein Backup auf dem einen Gerät und importierst es auf dem anderen.

**Funktioniert die App für Elektroautos?**
Spritbuch ist für Liter ausgelegt. Für Autogas (LPG) funktioniert es genauso. Für kWh ist es derzeit nicht gedacht.

**Ich habe mich vertippt. Wie korrigiere ich das?**
Im **Verlauf** die Tankung antippen, Werte ändern und speichern. Direkt nach dem Speichern oder Löschen geht auch **Rückgängig**.

**Warum ist mein erster Verbrauch nach einer vergessenen Tankung leer?**
Der Abschnitt mit der Lücke wird absichtlich nicht gewertet, sonst wäre der Verbrauch viel zu niedrig. Ab der nächsten Volltankung geht es normal weiter. Trägst du die vergessene Tankung mit km-Stand nach, wird der Abschnitt wieder gezählt.
