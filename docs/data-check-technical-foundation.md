# ACCESS PULSE DATA CHECK – technische Grundlage

## Status

Diese Dokumentation beschreibt den ersten tatsächlich eingerichteten Backend-Stand. Sie ist keine Aussage darüber, dass die Benutzeroberfläche oder der vollständige Prüfprozess bereits fertig sind.

## Gemeinsame Plattform, getrennte Anwendungen

- ACCESS PULSE bleibt die öffentliche, nutzerorientierte Anwendung.
- DATA CHECK ist die eigenständige Anwendung für Unternehmen, Datenerfassung, Nachweise, Qualitätsprüfung und Freigabe.
- Beide Anwendungen verwenden dasselbe Supabase-Projekt: `access-pulse`.
- DATA CHECK speichert seine internen Arbeitsdaten im privaten PostgreSQL-Schema `data_check`.
- Bestehende ACCESS-PULSE-Tabellen im Schema `public` werden nicht durch DATA CHECK ersetzt.

## Private Datenstruktur

| Tabelle | Zweck |
| --- | --- |
| `data_check.organizations` | Unternehmen, Einrichtungen und andere Träger |
| `data_check.organization_members` | Mitgliedschaft und Rolle pro Organisation |
| `data_check.submissions` | Erfassungs- und Prüfaufträge für einen Ort |
| `data_check.attributes` | Einzelne Zugänglichkeitsangaben mit Quelle und Prüfstatus |
| `data_check.evidence` | Metadaten zu Fotos, Dokumenten, Messungen und Quellen |
| `data_check.validation_runs` | Ergebnisse von Regel- und KI-Prüfungen |
| `data_check.publication_events` | Protokoll von Freigabe und Veröffentlichung |

Angaben werden nicht zu einem pauschalen „barrierefrei/nicht barrierefrei“-Urteil zusammengefasst. Quelle und Verifizierungsstatus bleiben je Einzelangabe sichtbar.

## Sicherheitsgrenzen

- Row Level Security ist auf allen sieben DATA-CHECK-Tabellen aktiviert.
- `anon` und `authenticated` haben keine direkten Tabellenrechte auf dem privaten Schema.
- Nur die serverseitige Edge Function verwendet den Service-Role-Key. Dieser Schlüssel darf niemals in Browser-Code oder GitHub-Frontend-Dateien stehen.
- Die Edge Function prüft das Supabase-Benutzertoken und die Organisationsmitgliedschaft bei jeder Datenoperation.
- Lesende Rollen: owner, admin, editor, reviewer, viewer.
- Schreibende Rollen: owner, admin, editor.
- Interne Nachweise, Prüfnotizen und KI-Ergebnisse werden nicht direkt an ACCESS PULSE veröffentlicht.

## Aktive API – Edge Function `data-check-api`

Die Funktion verlangt ein gültiges Supabase-JWT (Gateway-Prüfung aktiviert) und zusätzlich eine serverseitige Benutzerprüfung.

Basis-URL:
`https://xkvvypgmplucaabiyujg.supabase.co/functions/v1/data-check-api`

Alle Anfragen benötigen:
`Authorization: Bearer <Supabase-Access-Token>`

Unterstützte Routen:

- `GET /organizations` – Organisationen des angemeldeten Benutzers.
- `POST /organizations` – Organisation anlegen; der Ersteller wird Owner.
- `GET /submissions?organization_id=<uuid>` – Einreichungen einer Organisation lesen.
- `POST /submissions` – Einreichung anlegen. Erforderlich: `organization_id`, `title`, `place_name`. Optional: `address_text`, `category`.

## Noch nicht umgesetzt

- DATA-CHECK-Weboberfläche und eigener Anmelde-/Einladungsablauf.
- Erfassung und Bearbeitung einzelner Attribute über die API.
- Sicherer Datei-Upload in einen privaten Storage-Bucket.
- Automatische Plausibilitäts- und Vollständigkeitsprüfungen.
- KI-Analyse mit nachvollziehbaren Fundstellen und menschlicher Prüfung.
- Freigabeprozess und kontrollierte Veröffentlichung ausgewählter Daten für ACCESS PULSE.
- Automatisierte Sicherheitstests für die API und organisationsübergreifende Zugriffstests.

## Nächster technischer Schritt

Eine eigenständige DATA-CHECK-Weboberfläche aufbauen, die Supabase Auth verwendet und ausschließlich über die geschützte Edge Function auf die privaten Daten zugreift. Danach werden Attribute, Nachweise und Prüfabläufe schrittweise ergänzt.
