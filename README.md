# TSP Training

Private Trainings App für The Speed Project Solo 2027. Statische Seite (GitHub Pages), Daten im Google Sheet "TSP Solo 2027 Trainingsplan", Schnittstelle ist eine Apps Script Web App.

Aufbau:
- `index.html`, `css/`, `js/`: die App. Kein Build Schritt. Farben, Schrift, Ecken und Bewegung stehen in `css/kraft.css` und `js/ui.js` (KRAFT UX Standard, Highlight Lime Green).
- `models/`: 3D Modelle (Muskeln, Sehnen und Bänder, Fuß). Quellen: BodyParts3D (DBCLS, CC BY SA 2.1 Japan), Z-Anatomy (CC BY SA 4.0), vereinfacht.
- `apps-script/WebApp.gs`: Spiegel des Web App Codes im Apps Script Projekt "SYNC - Intervals.icu".
- `sw.js`, `manifest.webmanifest`, `icons/`: Zwischenspeicher und Startbildschirm Symbol.

Zugang: Adresse der Web App und Zugangswort stehen nur auf dem Gerät (localStorage) und werden einmalig über einen Einrichtungslink mit `#u=…&t=…` gesetzt. Beides gehört nie in dieses Repo.
