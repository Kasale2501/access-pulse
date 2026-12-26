# ACCESS PULSE – technische Basis

Mobile-first PWA für den Pilotstart in der Bodenseeregion.

## Live-Daten und Meldeformular
- Die Ortssuche und Ortsprofile laden ihre Daten aus Supabase (Tabelle `places` mit verknüpften `accessibility_items`).
- Wenn Supabase nicht erreichbar ist, zeigt die App das eingebaute Zeppelin-Museum-Musterprofil als Offline-Fallback.
- Das Meldeformular übermittelt Hinweise an die Supabase-Tabelle `reports`. Neue Hinweise werden zunächst mit dem Status `pending` gespeichert und sind nicht öffentlich lesbar.
- Im Frontend wird ausschließlich der öffentliche Supabase Publishable Key verwendet. Der Secret-/Service-Role-Key gehört niemals in die Web-App.
- Der öffentliche Lesezugriff auf Ortsdaten und das öffentliche Einreichen von Hinweisen sind durch Row Level Security begrenzt. Besucher erhalten keine Schreibrechte auf Ortsprofile.

## Lokal testen
`index.html` direkt öffnen. Die lokale Demo-Fallback-Ansicht funktioniert ohne Build-Schritt. Für Datenbankzugriff und PWA-/Offline-Funktionen muss die App über HTTPS oder einen lokalen Webserver laufen.

## Kostenlos veröffentlichen
1. GitHub-Konto anmelden.
2. Im Repository **Settings → Pages** öffnen.
3. Bei **Build and deployment** `Deploy from a branch` wählen, Branch `main`, Ordner `/ (root)`, dann **Save**.
4. Nach der Veröffentlichung die angezeigte GitHub-Pages-Adresse auf Android in Chrome öffnen und über **⋮ → Zum Startbildschirm hinzufügen** installieren.

## Stand / bewusst noch offen
- Die Pilotregion ist die Bodenseeregion; das erste Musterprofil ist das Zeppelin Museum Friedrichshafen.
- Die neun Zugänglichkeitsmerkmale im Musterprofil sind Angaben des Museums und nicht durch einen eigenen Vor-Ort-Test von ACCESS PULSE bestätigt.
- Es gibt noch keine Moderationsoberfläche und keine Nutzerkonten für Besucher.
- Vor einem öffentlichen Start müssen unter anderem Passwortschutz in Supabase Auth, Moderationsablauf, Datenschutzinformationen und eine barrierefreie Prüfung der Oberfläche abgeschlossen werden.
- Google Fonts ist optional; bei fehlender Verbindung werden System-Fallbacks verwendet.

## Struktur
- `index.html` – Seitenstruktur und Navigation
- `styles.css` – responsives Design
- `app.js` – Supabase-Anbindung, Suche, Profile und Meldeformular
- `manifest.webmanifest` – PWA-Metadaten
- `service-worker.js` – Offline-Cache
- `assets/icon.svg` – App-Symbol

## Lizenz
Noch keine Lizenz festgelegt.
