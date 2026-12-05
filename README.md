# ⛽ Spritbuch

**Spritbuch** ist eine Progressive Web App (PWA), mit der du deine Tankungen für mehrere Autos erfasst. Den Verbrauch berechnet sie automatisch.

👉 **App öffnen:** https://mr-ed-77.github.io/spritbuch/

## Funktionen

- **Schnelle Eingabe:** Gib entweder den **aktuellen km-Stand** oder die **gefahrenen km seit der letzten Tankung** ein, dazu die getankten Liter und optional den Betrag. Den jeweils anderen Wert rechnet die App aus.
- **„Stimmt das so?“:** Vor dem Speichern zeigt die App, was sie angenommen und berechnet hat, und prüft die Werte auf Plausibilität:
  - auffällig niedriger Verbrauch oder mehr km, als eine Tankfüllung reicht → Hinweis auf eine **vergessene Tankung**
  - auffällig hoher Verbrauch, ungewöhnlicher Literpreis, mehr Liter als ins Tankvolumen passen, doppelter km-Stand, Datum passt nicht zum km-Stand
- **Vergessene Tankungen:** Diese Tankungen lassen sich als Lücke markieren. Die gefahrenen km zählen dann weiter, verfälschen aber nicht den Durchschnitt. Trägst du die fehlende Tankung später mit ihrem km-Stand nach, schließt die App die Lücke automatisch.
- **Sofort loslegen:** Bei der ersten Tankung eines Fahrzeugs fragt die App den km-Stand **und** die gefahrenen km seit der letzten Tankung (Tageskilometerzähler) ab. Daraus berechnet sie einen Startpunkt, damit der Verbrauch schon bei der ersten Tankung feststeht.
- **Beliebig viele Fahrzeuge** (bis 8): Fahrzeuge legst du in den Einstellungen an, benennst sie und löschst sie dort auch wieder. Jedes Fahrzeug hat eine feste Farbe.
- **Teilbetankungen:** Der Verbrauch wird nach der **Voll-zu-Voll-Methode** berechnet.
- **Dashboards** pro Fahrzeug (Ø-Verbrauch, letzter Verbrauch, Kosten je 100 km, Spritpreis, km und Kosten pro Monat) und ein **Vergleich** beider Autos. Zeiträume: 6, 12 oder 24 Monate oder alles.
- **Verlauf** mit Bearbeiten und Löschen (mit Rückgängig).
- **Offline-fähig und installierbar** (Startbildschirm unter Android und iOS, Desktop).
- **Datenschutz:** Alle Daten bleiben lokal im Browser. Es gibt keinen Server und kein Konto. Backups sind als JSON möglich, der Export auch als CSV für Excel.

## Technik

Reines HTML, CSS und JavaScript (ES-Module) ohne Build-Schritt und ohne Abhängigkeiten. Die Diagramme sind selbst gezeichnete SVGs.

```
index.html              App-Gerüst
css/app.css             Styles (hell/dunkel)
js/app.js               Oberfläche, Ablauf, Dashboards
js/calc.js              Verbrauchsberechnung, Plausibilitätsprüfung, Formatierung
js/charts.js            SVG-Diagramme mit Tooltips
js/store.js             Datenhaltung (localStorage)
sw.js                   Service Worker (Offline-Cache)
manifest.webmanifest    PWA-Manifest
```

### Lokal starten

```bash
php -S localhost:8791
```

Danach http://localhost:8791 öffnen.

**Neue Version veröffentlichen:** Erhöhe `VERSION` in `sw.js` und `APP_VERSION` in `js/app.js`. Dann zeigen installierte Apps den Hinweis „Neue Version verfügbar“.
