# ACCESS PULSE – globale Plattform für Alltag, Zugänglichkeit und Inklusion

ACCESS PULSE wird als internationale, inklusive persönliche Assistenzplattform entwickelt. Die Bodenseeregion ist ausschließlich die erste Pilotregion; das Zeppelin Museum Friedrichshafen dient als technisches Musterprofil und ist nicht der langfristige Schwerpunkt.

**Öffentliche Testversion:** https://kasale2501.github.io/access-pulse/

## Aktueller Entwicklungsstand

- Mobile-first Progressive Web App (PWA), die per Link auf Smartphones, Tablets und Computern geöffnet werden kann.
- Auf unterstützten Geräten kann sie zum Startbildschirm hinzugefügt werden.
- Die zentrale Sprachverwaltung bietet die neun vereinbarten europäischen Startsprachen: Deutsch, Englisch, Französisch, Niederländisch, Polnisch, Tschechisch, Dänisch, Luxemburgisch und Italienisch.
- Deutsch und Englisch sind als vollständige Kernsprachen angelegt. Französisch sowie Niederländisch, Polnisch, Tschechisch, Dänisch, Luxemburgisch und Italienisch sind derzeit ausdrücklich als Übersetzung in Arbeit gekennzeichnet; nicht übersetzte Texte fallen auf Englisch zurück. Die Oberfläche zeigt diesen Status an.
- Die Spracheinstellung wird lokal gespeichert und beim ersten Start anhand der Gerätesprache vorgeschlagen. Die Sprachsteuerung erhält die gewählte Sprachkennung für Browser- und native Spracherkennung sowie Sprachausgabe; die tatsächliche Geräteunterstützung hängt vom installierten Sprachdienst ab.
- Ortsnamen, Adressen, Originalbeschreibungen, Quellen und Prüfstatus bleiben unverändert. Die Übersetzungsverwaltung betrifft ausschließlich die Bedienoberfläche und übersetzbare UI-Bezeichnungen.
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

## Freiwillige Übersetzung von Meldungen

- Bei Meldungen kann die absendende Person die Textsprache angeben und optional ausdrücklich einer Übertragung genau dieses Meldungstextes an einen externen Übersetzungsdienst zustimmen.
- Die Übersetzung wird ausschließlich durch eine angemeldete Administration ausgelöst und zunächst ins Englische erstellt. Ohne Einwilligung wird kein Text an den Übersetzungsdienst übertragen.
- Originaltext und Übersetzung werden getrennt gespeichert. Die Übersetzung ist als maschinell übersetzt gekennzeichnet und ändert niemals Prüf- oder Verifizierungsstatus.
- Die Datenbankmigration und Edge Function liegen im Entwicklungszweig. Sie werden nicht automatisch auf das produktive Supabase-Projekt angewendet oder bereitgestellt.
- Die Übersetzungsfunktion bleibt deaktiviert, bis ein kostenloser, datenschutzrechtlich geprüfter HTTPS-Endpunkt als Supabase-Edge-Function-Secret `TRANSLATION_API_URL` eingerichtet ist. Der offizielle gehostete LibreTranslate-Dienst erfordert einen kostenpflichtigen API-Schlüssel; daher wird er nicht automatisch verwendet.
- ACCESS PULSE sendet keine Meldung an einen Anbieter, solange kein solcher Endpunkt eingerichtet und die Einwilligung für genau diese Meldung erteilt wurde.

## Kostenlos veröffentlichen und testen

Die Testversion ist über den oben genannten Link öffentlich erreichbar. Sie kann an Testpersonen weitergegeben werden. Für Rückmeldungen bitte keine Passwörter, Gesundheitsdaten oder andere vertrauliche persönliche Informationen in das Meldeformular eintragen.

Zum Installieren auf Android: Link in Chrome öffnen und über **⋮ → Zum Startbildschirm hinzufügen** auswählen. Die genaue Bezeichnung kann je nach Gerät und Browser variieren.

## Automatische Prüfungen

Bei Änderungen an `main` und bei Pull Requests startet GitHub Actions die Prüfungen in `tests/validate.mjs`. Geprüft werden JavaScript-Syntax, die neun vereinbarten Sprachoptionen, zentrale Übersetzungsschlüssel, eindeutige HTML-IDs und die PWA-Cache-Dateien.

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


## Mehrsprachigkeitsarchitektur

- `i18n.js` ist die zentrale UI-Übersetzungsverwaltung mit Sprachkennung, lokal gespeicherter Auswahl, Gerätespracherkennung, Fallback und getrenntem Vollständigkeitsstatus. Sie stellt außerdem eine getrennte Verarbeitungssprachen-Richtlinie bereit: zunächst Deutsch und Englisch.
- Die neun Startsprachen sind fest definiert. Nur Deutsch und Englisch werden als vollständige Kernsprachen ausgewiesen; die sieben weiteren Sprachen bleiben sichtbar als „Übersetzung in Arbeit“.
- **Verarbeitung:** Deutsch (`de`) und Englisch (`en`) sind die einzigen initial freigegebenen Verarbeitungssprachen. Inhalte in anderen Sprachen werden nicht stillschweigend als übersetzt behandelt: Die zentrale Sprachrichtlinie markiert sie als übersetzungsbedürftig und blockiert die Verarbeitung, bis eine echte Übersetzung in Englisch vorliegt. Eine Übersetzung wird derzeit nicht automatisch durchgeführt. Unbekannte Quellsprachen werden ebenfalls angehalten.
- Die Sprache wird an die Browser- und Capacitor-Sprachfunktionen weitergereicht. Die verfügbaren Stimmen und Erkennungsmodelle bleiben geräteabhängig. Häufige Sprachbefehle und Rückmeldungen sind für Deutsch und Englisch vorgesehen; die Befehlsauswertung für Französisch, Niederländisch, Polnisch, Tschechisch, Dänisch, Luxemburgisch und Italienisch ist noch nicht vollständig.
- Die vorhandenen Ortsbeschreibungen und Quellen bleiben in ihrer Originalsprache. Es gibt noch keine geprüften, separat gespeicherten Ortsübersetzungen.
- Diese gemeinsame technische Grundlage kann auch von ACCESS PULSE DATA CHECK eingebunden werden. DATA CHECK wurde in diesem Arbeitsschritt nicht verändert; seine Oberfläche, Berechtigungen und Funktionen bleiben getrennt.
- Ortsdaten und Quellen werden nicht automatisch übersetzt. Ein künftiger Übersetzungsdatensatz muss neben dem Originaltext eine eigene Sprachkennung und Herkunft führen und darf niemals Prüfstatus oder Messwerte verändern.
