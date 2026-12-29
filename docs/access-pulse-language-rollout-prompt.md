# ACCESS PULSE – Sprachstrategie und Internationalisierung umsetzen

Du arbeitest am bestehenden Projekt **ACCESS PULSE**. Setze die folgende Sprachstrategie direkt im vorhandenen Code um. Erstelle keine neue App und baue keine parallele Oberfläche.

## 1. Verbindlicher Start-Sprachumfang

Die erste Produktphase konzentriert sich auf Deutschland und die direkten Nachbarländer. Unterstütze diese Sprachen:

- Deutsch (de) – Standardsprache
- Englisch (en) – vollständige zweite Basissprache
- Französisch (fr)
- Niederländisch (nl)
- Polnisch (pl)
- Tschechisch (cs)
- Dänisch (da)
- Luxemburgisch (lb)
- Italienisch (it)

Damit werden auch die Mehrsprachigkeit Belgiens (Deutsch, Französisch, Niederländisch), Luxemburgs (Luxemburgisch, Deutsch, Französisch) und der Schweiz (Deutsch, Französisch, Italienisch) berücksichtigt.

Japanisch und weitere außereuropäische Sprachen werden in dieser ersten Phase nicht aktiv angeboten. Bestehende Daten oder Übersetzungen dürfen nicht unbedacht gelöscht werden; entferne Sprachen nur aus der sichtbaren Auswahl, wenn das technisch und produktseitig sinnvoll ist und keine Nutzerinhalte verloren gehen.

## 2. Anforderungen an die Umsetzung

1. Prüfe zuerst die vorhandene Sprachverwaltung, alle Sprachoptionen, Übersetzungsdateien und die Sprachwahl.
2. Erhalte bestehende Funktionen und die aktuelle visuelle Gestaltung.
3. Verwende eine zentrale, wartbare Übersetzungsstruktur (z. B. JSON- oder JS-Ressourcen) statt verstreuter Textprüfungen im Code.
4. Deutsch und Englisch müssen für alle sichtbaren Kernbereiche vollständig und konsistent sein.
5. Die weiteren Startsprachen sollen alle wesentlichen Navigations-, Such-, Profil-, Formular-, Konto-, Einstellungs- und Hilfetexte abdecken. Fehlende Übersetzungen müssen sichtbar vermieden werden: keine leeren Labels, keine technischen Schlüssel und keine Mischsprache mitten in einem Satz. Nutze als klar definierten Fallback Englisch.
6. Übersetze auch Fehlermeldungen, Statusanzeigen, Dialoge, Screenreader-Texte, Platzhalter, Buttons, Hinweise und Sprachassistenten-Texte.
7. Die Sprachauswahl muss auf Smartphone und Desktop bedienbar sein, Tastatur- und Screenreader-Unterstützung bieten und eine verständliche Sprachenbezeichnung anzeigen (z. B. „Deutsch“, nicht nur „de“).
8. Speichere die freiwillige Spracheinstellung lokal auf dem Gerät. Wenn keine Einstellung existiert, nutze die Gerätesprache, sofern sie unterstützt wird, andernfalls Deutsch. Ändere die Sprache nicht überraschend während einer Sitzung.
9. Berücksichtige regionale Varianten dort, wo sie relevant sind (z. B. de-DE, de-AT, de-CH; fr-FR/fr-BE/fr-CH; nl-NL/nl-BE; it-CH). Vermeide unnötige Duplikate, wenn eine gemeinsame Sprachressource ausreicht.
10. Datums-, Zahlen-, Entfernungs- und Einheitenformatierung muss locale-aware erfolgen. Inhalte, Ortsnamen, Adressen und von Nutzern eingetragene Daten dürfen nicht automatisch übersetzt oder verändert werden.
11. Die Sprachwahl der Benutzeroberfläche darf nicht mit der Sprache eines Ortsprofils oder einer eingereichten Information verwechselt werden. Originalsprache und Übersetzungen von Inhalten müssen nachvollziehbar bleiben.
12. Für den Sprachassistenten müssen Spracherkennung und Sprachausgabe dieselbe aktive UI-Sprache verwenden, soweit Browser und Gerät dies unterstützen. Zeige verständlich an, wenn eine Sprache oder Stimme nicht verfügbar ist. Mikrofon niemals ohne bewusste Nutzeraktion aktivieren.
13. Baue die Architektur so, dass weitere Sprachen später ergänzt werden können, ohne die App neu zu strukturieren.

## 3. Qualitäts- und Sicherheitsregeln

- Keine Inhalte, Quellen, Barrierefreiheitsangaben oder Prüfstatus erfinden.
- Keine automatische Übersetzung darf den Verifikationsstatus einer Information verändern.
- Kritische Angaben wie Maße, Stufen, Türbreiten, Steigungen, Verfügbarkeit und Sicherheitsinformationen müssen präzise bleiben.
- Unklare oder nicht geprüfte Übersetzungen müssen als solche behandelt werden; keine falsche Sicherheit erzeugen.
- Keine API-Schlüssel oder Zugangsdaten in den Client-Code aufnehmen.
- Datenschutz und bestehende Authentifizierungs-/Datenbanklogik nicht schwächen.

## 4. Tests vor Abschluss

Prüfe mindestens:
- Sprachwechsel auf Smartphone-Breite und Desktop.
- Persistenz nach Neuladen und erneutem Öffnen.
- Login, Registrierung, Suche, Ortsprofile, Meldungen, Einstellungen und Sprachassistent.
- Lange Wörter und Textumbrüche in allen Sprachen.
- Tastaturbedienung, sichtbaren Fokus und Screenreader-Beschriftungen.
- Fallback bei fehlenden Übersetzungen und nicht unterstützter Gerätesprache.
- Bestehende App-Funktionen und Datenzugriffe bleiben intakt.

## 5. Arbeitsweise

Arbeite direkt im bestehenden Repository und ändere nur die dafür notwendigen Dateien. Prüfe vor jedem Update den aktuellen Stand. Führe die verfügbaren Tests aus und ergänze gezielte Tests für die Sprachumschaltung. Berichte anschließend konkret:
- welche Dateien geändert wurden,
- welche Sprachen tatsächlich vollständig verfügbar sind,
- welche Texte oder Bereiche noch fehlen,
- welche Tests erfolgreich waren und welche nicht.

**Wichtig:** Behaupte nicht, dass eine Sprache vollständig unterstützt wird, wenn nur die Sprachwahl ergänzt wurde oder wichtige UI-Bereiche noch unübersetzt sind. Qualität und Verständlichkeit sind wichtiger als eine möglichst lange Sprachliste.
