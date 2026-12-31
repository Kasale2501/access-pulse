# ACCESS PULSE – konkreter Umsetzungsauftrag für die europäische Sprachversion

**Projekt:** ACCESS PULSE (bestehende PWA im Repository `Kasale2501/access-pulse`)  
**Ziel:** Die vorhandene App von der bisherigen internationalen Sprachauswahl auf einen klaren europäischen Startumfang umstellen und die Übersetzungen zuverlässig vervollständigen.  
**Arbeitsmodus:** Direkt am bestehenden Code arbeiten. Keine neue App, kein Redesign und keine bloße Konzeptantwort.

## 1. Bereits vorhandener Projektstand – zuerst berücksichtigen

Die bestehende Anwendung enthält bereits:
- `index.html` mit der Sprach-Auswahlliste im Header.
- `i18n.js` als zentrale Übersetzungsdatei mit vorhandenen Sprachressourcen.
- `app.js` mit der App-Logik und der Sprach-/Sprachassistenten-Integration.
- `styles.css` mit dem bestehenden responsiven Design.
- `manifest.webmanifest` und `service-worker.js` für die installierbare PWA.

Die aktuelle Sprach-Auswahl in `index.html` enthält Deutsch, Englisch, Spanisch, Französisch, Portugiesisch, Chinesisch, Arabisch, Hindi, Türkisch, Japanisch und Russisch. In `i18n.js` existieren bereits umfangreiche deutsche und englische Texte sowie weitere Übersetzungsressourcen. Der aktuelle Code enthält außerdem einen Sprachassistenten mit Mikrofon-/Sprachbedienung.

**Deshalb:** Vor Änderungen die tatsächliche Sprachlogik, Sprachcodes, Fallbacks, Speichermechanismen und alle vorhandenen Übersetzungen vollständig prüfen. Bestehende Funktionen nicht durch eine vereinfachte Neuimplementierung ersetzen.

## 2. Verbindlicher europäischer Startumfang

Die sichtbare Sprachauswahl soll zunächst diese neun Sprachen anbieten:

| Sprache | Sprachcode | Einsatz |
|---|---|---|
| Deutsch | de | Standardsprache |
| Englisch | en | zweite Basissprache |
| Französisch | fr | Frankreich, Belgien, Luxemburg, Schweiz |
| Niederländisch | nl | Niederlande, Belgien |
| Polnisch | pl | Polen |
| Tschechisch | cs | Tschechien |
| Dänisch | da | Dänemark |
| Luxemburgisch | lb | Luxemburg |
| Italienisch | it | Schweiz und angrenzender Sprachraum |

Japanisch und weitere außereuropäische Sprachen sollen vorerst nicht in der sichtbaren Sprachauswahl erscheinen. Spanisch, Portugiesisch, Chinesisch, Arabisch, Hindi, Türkisch und Russisch werden ebenfalls zunächst aus der sichtbaren Startauswahl genommen. Vorhandene Übersetzungsdateien und Inhalte nicht löschen: Die spätere Wiedereinführung soll möglich bleiben.

Die Schweiz und Belgien sind mehrsprachig. Eine gemeinsame Sprachressource darf für mehrere Regionen genutzt werden, sofern Wortwahl und Verständlichkeit passen. Wo regionale Varianten relevant sind, diese sauber vorbereiten (z. B. de-DE/de-AT/de-CH, fr-FR/fr-BE/fr-CH, nl-NL/nl-BE, it-IT/it-CH), aber keine unnötigen Duplikate erzeugen.

## 3. Konkrete Umsetzung in der bestehenden App

### 3.1 Sprachwahl und Startverhalten
- Aktualisiere die sichtbaren Optionen in `index.html` auf die neun Startsprachen.
- Verwende verständliche Eigennamen der Sprachen, nicht nur Sprachcodes.
- Deutsch bleibt Standard, wenn keine gespeicherte Sprache und keine unterstützte Gerätesprache erkannt wird.
- Wenn noch keine Nutzerauswahl gespeichert ist, darf eine unterstützte Gerätesprache als Vorschlag/Startsprache verwendet werden.
- Eine bewusst gewählte Sprache muss lokal gespeichert und bei erneutem Öffnen wiederhergestellt werden.
- Die Sprache darf während einer laufenden Sitzung nicht unerwartet wechseln.
- Stelle sicher, dass `document.documentElement.lang` korrekt gesetzt wird.
- Erhalte barrierearme Beschriftungen, Tastaturbedienung und sichtbare Fokuszustände.

### 3.2 Übersetzungsressourcen
- Behalte `i18n.js` als zentrale Quelle oder verbessere die bestehende Architektur, ohne parallele Übersetzungslogiken zu schaffen.
- Deutsch und Englisch müssen für sämtliche sichtbaren Kernfunktionen vollständig sein.
- Französisch, Niederländisch, Polnisch, Tschechisch, Dänisch, Luxemburgisch und Italienisch sollen systematisch ergänzt werden.
- Prüfe nicht nur die Startseite, sondern jede Ansicht und jeden Zustand: Suche, Ergebnisse, Ortsprofile, Detailinformationen, Meldungen, Formulare, Einstellungen, Hinweise, Dialoge, Fehler, Ladezustände und leere Ansichten.
- Übersetze auch dynamisch erzeugte Texte, Platzhalter, Statusmeldungen, ARIA-Labels und Screenreader-Hinweise.
- Keine leeren Texte, sichtbaren Übersetzungsschlüssel oder ungewollte Sprachmischungen.
- Wenn eine Übersetzung fehlt, nutze den definierten englischen Fallback und protokolliere/prüfe die fehlende Ressource. Erfinde keine Übersetzung.
- Nutze für Datums-, Zahlen- und Einheitenformatierung geeignete Locale-Funktionen wie `Intl`.

### 3.3 Sprachassistent
Der bereits vorhandene Sprachassistent bleibt erhalten und wird an die europäische Sprachstrategie angepasst:
- Aktive UI-Sprache als bevorzugte Sprache für Spracherkennung und Sprachausgabe verwenden.
- Geeignete BCP-47-Sprachkennungen nutzen (z. B. de-DE, en-GB, fr-FR, nl-NL, pl-PL, cs-CZ, da-DK, lb-LU, it-IT).
- Verfügbarkeit von Browser-Spracherkennung und Stimmen zur Laufzeit prüfen.
- Wenn eine Sprache oder Stimme nicht unterstützt wird, eine verständliche Meldung in der aktiven UI-Sprache anzeigen und eine nutzbare Alternative anbieten.
- Mikrofon nur nach bewusster Aktion der nutzenden Person aktivieren.
- Keine Behauptung, dass jede Sprache auf jedem Gerät vollständig per Spracheingabe funktioniert.
- Vorhandene Einstellungen für Sprachbedienung und Unterstützung beibehalten.

### 3.4 Ortsinhalte und Datenqualität
- UI-Sprache und Originalsprache eines Ortsprofils sind getrennte Dinge.
- Ortsnamen, Adressen, Originalangaben, Quellen und Nutzerbeiträge nicht automatisch überschreiben.
- Übersetzungen von Ortsinhalten müssen als Übersetzungen erkennbar bleiben und die Originalquelle nachvollziehbar erhalten.
- Automatische Übersetzung darf niemals den Prüfstatus, die Herkunft oder den Verifikationsgrad einer Barrierefreiheitsangabe verändern.
- Maße, Türbreiten, Stufen, Steigungen, Verfügbarkeiten und andere sicherheitsrelevante Informationen müssen präzise bleiben.
- Keine Barrierefreiheitsmerkmale, Quellen, Prüfungen oder Aussagen erfinden.

## 4. Verbindung mit DATA CHECK

ACCESS PULSE und ACCESS PULSE DATA CHECK bleiben zwei eigenständige Anwendungen. Sie können dieselbe Sprachstrategie und kompatible Übersetzungsprinzipien verwenden, aber:
- keine Oberflächen oder App-Funktionen miteinander vermischen,
- keine Berechtigungen oder Datenzugriffe verändern,
- keine organisationsinternen DATA-CHECK-Daten in der öffentlichen PULSE-App sichtbar machen.

Sprachpräferenzen können später optional übergreifend abgestimmt werden. Für diese Umsetzung reicht eine eigenständige, zuverlässige Sprachwahl in ACCESS PULSE.

## 5. Tests und Abnahmekriterien

Vor Abschluss mindestens prüfen:
1. Alle neun Sprachen erscheinen korrekt in der Auswahl.
2. Die Auswahl funktioniert auf Smartphone-Breite und Desktop.
3. Eine bewusst gewählte Sprache bleibt nach Neuladen und erneutem Öffnen erhalten.
4. Eine unterstützte Gerätesprache wird nur dann als Startsprache verwendet, wenn keine gespeicherte Auswahl vorliegt.
5. Deutsch und Englisch sind in allen Kernansichten vollständig.
6. Alle sieben weiteren Sprachen sind auf fehlende sichtbare Texte geprüft; unvollständige Bereiche werden offen ausgewiesen.
7. Sprachassistent verwendet die aktive Sprache, soweit Browser und Gerät dies unterstützen.
8. Nicht verfügbare Stimmen/Spracherkennung werden verständlich behandelt.
9. Tastaturbedienung, Fokus und Screenreader-Beschriftungen funktionieren.
10. Bestehende Suche, Ortsprofile, Meldungen, Navigation, Datenzugriffe und PWA-Installation bleiben funktionsfähig.
11. Service Worker/Cache-Version wird bei geänderten Ressourcen passend aktualisiert.
12. Vorhandene Tests ausführen und gezielte Tests für Sprachwahl, Fallback und Persistenz ergänzen.

## 6. Arbeitsregeln und Ergebnisbericht

- Arbeite direkt im bestehenden Repository `Kasale2501/access-pulse`.
- Prüfe den aktuellen Dateiinhalt und SHA vor jedem Update.
- Ändere nur erforderliche Dateien.
- Keine Zugangsdaten, privaten Schlüssel oder Service-Role-Schlüssel in Client-Code aufnehmen.
- Keine Datenbankänderungen vornehmen, sofern sie für diese Sprachumstellung nicht nachweislich erforderlich sind.
- Keine produktive Vollständigkeit behaupten, wenn sie nicht getestet wurde.
- Nach Änderungen konkrete GitHub-Commits und Testresultate nennen.

Der Abschlussbericht muss enthalten:
- geänderte Dateien,
- tatsächlich umgesetzte Sprachen und Abdeckung,
- noch fehlende Übersetzungsbereiche,
- Ergebnisse der Tests,
- bekannte Einschränkungen des Sprachassistenten.

**Priorität:** Eine zuverlässige, verständliche und barrierearme europäische Sprachversion ist wichtiger als eine möglichst große Anzahl von Sprachen.
