# ACCESS PULSE – globale Plattform für Alltag, Zugänglichkeit und Inklusion

ACCESS PULSE wird als internationale, inklusive persönliche Assistenzplattform entwickelt. Die Bodenseeregion ist ausschließlich die erste Pilotregion; das Zeppelin Museum Friedrichshafen dient als technisches Musterprofil und ist nicht der langfristige Schwerpunkt.

**Öffentliche Testversion:** https://kasale2501.github.io/access-pulse/

## Aktueller Entwicklungsstand

- Mobile-first Progressive Web App (PWA), die per Link auf Smartphones, Tablets und Computern geöffnet werden kann.
- Auf unterstützten Geräten kann sie zum Startbildschirm hinzugefügt werden.
- Die Oberfläche bietet derzeit 11 auswählbare Sprachen: Deutsch, Englisch, Spanisch, Französisch, Portugiesisch, Chinesisch, Arabisch, Hindi, Türkisch, Japanisch und Russisch.
- Die Übersetzungen sind noch nicht vollständig: dynamische Ortsdaten und die Sprachsteuerung sind nicht in allen Sprachen verfügbar. Die aktuelle Spracheinschränkung wird in der App angezeigt.
- Sprachfunktionen benötigen eine bewusste Aktivierung. Das Mikrofon wird nicht automatisch eingeschaltet. Je nach Browser kann die Spracherkennung einen externen Sprachdienst verwenden.
- Persönliche Bedienpräferenzen und freiwillige Anforderungen an Orte werden lokal auf dem jeweiligen Gerät gespeichert.
- Ein erstes regelbasiertes Matching unterscheidet ausdrücklich zwischen belegten Treffern, nicht erfüllten Angaben und unbekannten Informationen. Unbekannt wird niemals als erfüllt gewertet. Der aktuelle Pilot nutzt nur ausdrücklich belegte Angaben des Zeppelin-Museum-Musterprofils; die globale strukturierte Datenversorgung ist noch nicht angebunden.
- Informationsquellen und Prüfstand sollen transparent dargestellt werden.

## Live-Daten und Meldeformular

- Ortssuche und Ortsprofile laden Daten aus Supabase (Tabelle `places` mit verknüpften `accessibility_items`).
- Wenn Supabase nicht erreichbar ist, zeigt die App das eingebaute Zeppelin-Museum-Musterprofil als Offline-Fallback.
- Das Meldeformular übermittelt Hinweise an die Supabase-Tabelle `reports`. Neue Hinweise werden zunächst mit dem Status `pending` gespeichert und sind nicht öffentlich lesbar.
- Im Frontend wird ausschließlich der öffentliche Supabase Publishable Key verwendet. Ein Secret-/Service-Role-Key gehört niemals in die Web-App.
- Der öffentliche Lesezugriff auf Ortsdaten und das öffentliche Einreichen von Hinweisen sind durch Row Level Security begrenzt. Besucher erhalten keine Schreibrechte auf Ortsprofile.

## Kostenlos veröffentlichen und testen

Die Testversion ist über den oben genannten Link öffentlich erreichbar. Sie kann an Testpersonen weitergegeben werden. Für Rückmeldungen bitte keine Passwörter, Gesundheitsdaten oder andere vertrauliche persönliche Informationen in das Meldeformular eintragen.

Zum Installieren auf Android: Link in Chrome öffnen und über **⋮ → Zum Startbildschirm hinzufügen** auswählen. Die genaue Bezeichnung kann je nach Gerät und Browser variieren.

## Automatische Prüfungen

Bei Änderungen an `main` und bei Pull Requests startet GitHub Actions die Prüfungen in `tests/validate.mjs`. Geprüft werden JavaScript-Syntax, die Übereinstimmung der 11 Sprachoptionen mit den Übersetzungsdateien, verwendete Übersetzungsschlüssel, eindeutige HTML-IDs und die PWA-Cache-Dateien.

## Lokal testen

`index.html` direkt öffnen. Die lokale Demo-Fallback-Ansicht funktioniert ohne Build-Schritt. Für Datenbankzugriff und PWA-/Offline-Funktionen muss die App über HTTPS oder einen lokalen Webserver laufen.

## Vor einer breiten Veröffentlichung noch erforderlich

- Vollständige Übersetzung aller Oberflächen, dynamischen Inhalte und Hilfetexte sowie Prüfung durch Muttersprachler.
- Sprachsteuerung und Sprachausgabe in weiteren Sprachen und Tests auf realen Geräten.
- Datenschutzinformationen, Impressum und rechtliche Prüfung.
- Barrierefreiheitsprüfung mit unterschiedlichen assistiven Technologien und mit Menschen mit unterschiedlichen Bedürfnissen.
- Moderationsablauf und belastbare Prüfung der eingereichten Ortsinformationen.
- Internationale Datenquellen, Länder-/Regionseinstellungen und ein skalierbares Datenmodell.
- Prüfung der Marken- und Namensrechte vor einer offiziellen Veröffentlichung.

## Projektstruktur

- `index.html` – Seitenstruktur und Navigation
- `styles.css` – responsives Design
- `app.js` – Supabase-Anbindung, Suche, Profile und Sprachfunktionen
- `i18n.js` – Übersetzungen der Benutzeroberfläche
- `manifest.webmanifest` – PWA-Metadaten
- `service-worker.js` – Offline-Cache
- `tests/validate.mjs` – automatische Projektprüfungen

## Lizenz

Noch keine Lizenz festgelegt.

## Native App (Capacitor – in Vorbereitung)

Die native App-Umstellung erfolgt zunächst getrennt vom öffentlichen `main`-Stand im Branch `feature/capacitor-foundation`. Der bestehende Web-/PWA-Betrieb bleibt davon unberührt.

- Capacitor 8.7.2 (stabile Version) ist als plattformübergreifende Laufzeit für Android und iOS vorgesehen.
- Die vorhandene statische Web-App wird mit `npm run prepare:web` nach `www/` kopiert; die Originaldateien im Projektstamm bleiben die Quelle für GitHub Pages.
- `npm run cap:add:android` bzw. `npm run cap:add:ios` erzeugen die jeweiligen nativen Plattformprojekte lokal.
- `npm run cap:sync` synchronisiert die Webdateien mit bereits angelegten nativen Projekten.
- Der Workflow `ACCESS PULSE Android debug build` erstellt ausschließlich ein Debug-APK als kurzlebiges GitHub-Actions-Artefakt. Er veröffentlicht nichts im Play Store und signiert keine Release-Version.
- Native Spracheingabe über `@capacitor-community/speech-recognition` (8.0.0) und native Sprachausgabe über `@capacitor-community/text-to-speech` (8.0.2) sind in den Entwicklungszweig integriert. Beide Plugin-Versionen sind auf Capacitor 8 ausgerichtet. Die native Web-Einstiegsdatei wird mit esbuild erstellt; die öffentliche PWA bleibt beim bisherigen Browser-Code. Die echte Funktion muss noch im Android-Debug-Build und auf einem Smartphone geprüft werden. Die verfügbare Stimme und Sprache hängen vom installierten System-Sprachdienst ab.
- iOS benötigt zusätzlich die in der Plugin-Dokumentation genannten Mikrofon- und Spracherkennungs-Hinweise in `Info.plist`; das wird vor einem iOS-Test ergänzt.

Voraussetzungen gemäß Capacitor-Dokumentation: Node.js 22 oder höher; für Android Android Studio und Android SDK (API 36 für den aktuellen Build); für iOS macOS mit Xcode. Ein iOS-Build ist daher nicht auf einem gewöhnlichen Linux-Runner möglich.

Die offizielle technische Anleitung: https://capacitorjs.com/docs


## Verbindliche Punkte vor dem fertigen Produkt
- Das Zeppelin-Museum ist ausschließlich ein Musterprofil für den Bodensee-Testpiloten. Vor einer allgemeinen Veröffentlichung müssen feste Testdaten, museumsspezifische Texte, Pilot-/Testkennzeichnungen und der direkte Beispiel-Link vollständig aus der Produktoberfläche entfernt bzw. durch echte, dynamisch geladene Ortsdaten ersetzt werden. Die allgemeinen Kategorien (z. B. Museum, Freizeit, Service) bleiben bestehen.
- Die Vorlesefunktion muss auf Android-Geräten und in unterstützten Browsern praktisch getestet werden. Neben „Seite vorlesen“ muss jeder wichtige Inhaltsabschnitt einzeln vorlesbar sein. Fehlende oder nicht verfügbare Gerätestimmen müssen verständlich angezeigt werden.

- Die Schaltfläche „Aktuelle Seite vorlesen“ liest den sichtbaren Seiteninhalt; zusätzliche Abschnittsschaltflächen ermöglichen gezieltes Anhören einzelner Inhaltsbereiche.

- Android-Testbuild vom 29.12.2026: automatische Prüfungen und APK-Erstellung erfolgreich; der abschließende Build wird nach den letzten Vorlese-Korrekturen erneut ausgeführt.
