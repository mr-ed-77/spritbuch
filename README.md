<p align="center">
  <img src="icons/icon-192.png" width="96" height="96" alt="Spritbuch-Logo">
</p>

<h1 align="center">Spritbuch</h1>

<p align="center">
  <strong>Das einfache Tankbuch für deine Autos.</strong><br>
  Tankungen in Sekunden erfassen, den Verbrauch automatisch berechnen lassen, Kosten im Blick behalten.<br>
  Läuft offline, lässt sich installieren, ohne Konto und ohne Server.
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
| 🔒 **Privat** | Alle Daten bleiben auf deinem Gerät. Backup und Wiederherstellung per JSON, Export als CSV für Excel. |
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

## Daten & Datenschutz

- Alle Daten liegen **ausschließlich lokal** im Browser (`localStorage`). Es gibt keinen Server, kein Konto, kein Tracking und keine Cookies.
- Die App fordert beim Browser „dauerhaften Speicher“ an, damit die Daten nicht automatisch aufgeräumt werden.
- Löschst du die Browserdaten oder wechselst du das Gerät, sind die Daten weg. Erstelle daher regelmäßig unter **Einstellungen → Backup exportieren** eine JSON-Sicherung. Über **Backup importieren** stellst du sie wieder her, auch auf einem neuen Gerät.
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
  "vehicles": [{ "id": "v1", "name": "Golf", "fuel": "Benzin", "tank": 50, "plate": "", "color": 0 }],
  "entries": [{
    "id": "…", "vehicleId": "v1", "date": "2026-12-05",
    "odo": 67298,        // km-Stand
    "liters": 38.72,
    "cost": 67.40,       // optional
    "full": true,        // vollgetankt?
    "gap": false,        // davor wurde eine Tankung vergessen
    "start": false,      // berechneter Startpunkt (aus Tageskilometern), keine echte Tankung
    "note": ""
  }],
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
Nicht automatisch, weil es bewusst keinen Server gibt. Exportiere ein Backup auf dem einen Gerät und importiere es auf dem anderen.

**Funktioniert die App für Elektroautos?**
Spritbuch ist für Liter ausgelegt. Für Autogas (LPG) funktioniert es genauso. Für kWh ist es derzeit nicht gedacht.

**Ich habe mich vertippt. Wie korrigiere ich das?**
Im **Verlauf** die Tankung antippen, Werte ändern und speichern. Direkt nach dem Speichern oder Löschen geht auch **Rückgängig**.

**Warum ist mein erster Verbrauch nach einer vergessenen Tankung leer?**
Der Abschnitt mit der Lücke wird absichtlich nicht gewertet, sonst wäre der Verbrauch viel zu niedrig. Ab der nächsten Volltankung geht es normal weiter. Trägst du die vergessene Tankung mit km-Stand nach, wird der Abschnitt wieder gezählt.
