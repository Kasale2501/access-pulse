# ACCESS PULSE – technische Basis

Mobile-first PWA für den Pilotstart in der Bodenseeregion.

## Lokal testen
`index.html` direkt öffnen. Suche, Navigation, Musterprofil und Meldeformular funktionieren ohne Build-Schritt. Für PWA-/Offline-Funktionen muss die App über HTTPS oder einen lokalen Webserver laufen.

## Kostenlos veröffentlichen
1. GitHub-Konto anlegen bzw. anmelden.
2. Neues öffentliches Repository `access-pulse` erstellen.
3. Alle Dateien und den Ordner `assets` aus diesem Paket hochladen (nicht nur die ZIP-Datei).
4. Im Repository **Settings → Pages** öffnen.
5. Bei **Build and deployment** `Deploy from a branch` wählen, Branch `main`, Ordner `/ (root)`, dann **Save**.
6. Nach der Veröffentlichung die angezeigte GitHub-Pages-Adresse auf Android in Chrome öffnen und über **⋮ → Zum Startbildschirm hinzufügen** installieren.

## Stand / bewusst noch nicht live
- Die Ortssuche arbeitet mit einem eingebauten Beispieldatensatz.
- Das Zeppelin-Museum-Profil ist ein Musterprofil. Alle sechs Zugänglichkeitsmerkmale sind ausdrücklich „Noch offen“ und keine Aussage über tatsächliche Eigenschaften des Museums.
- Das Meldeformular validiert Eingaben und lädt einen JSON-Hinweis herunter. Es übermittelt noch nichts an einen Server.
- Es gibt noch keine externe Datenbank, Moderation, Nutzerkonten oder Karten-API.
- Google Fonts ist optional; bei fehlender Verbindung werden System-Fallbacks verwendet.

## Struktur
- `index.html` – Seitenstruktur und Navigation
- `styles.css` – responsives Design
- `app.js` – Suche, Filter, Profile und Meldeformular
- `manifest.webmanifest` – PWA-Metadaten
- `service-worker.js` – Offline-Cache
- `assets/icon.svg` – App-Symbol

## Lizenz
Noch keine Lizenz festgelegt.
