# ACCESS PULSE DATA CHECK

Eigenständige, installierbare Progressive Web App im Unterordner `/data-check`. Sie teilt das GitHub-Repository und Supabase-Projekt mit ACCESS PULSE, besitzt aber eine eigene App-Oberfläche, Manifest-Datei, Service-Worker-Scope und einen eigenen geschützten API-Zugriff.

## Bereits enthalten
- Supabase-E-Mail/Passwort-Anmeldung und Registrierung
- Organisationsliste und Organisationsanlage
- Rollenanzeige aus der Mitgliedschaft
- Prüfobjekte anlegen und auflisten
- Mobile Darstellung und PWA-Manifest
- Aufrufe privater Daten ausschließlich über die Edge Function `data-check-api`

## Sicherheit
Im Browser liegt ausschließlich der öffentliche Supabase Publishable Key. Der Service-Role-Key wird nicht in die App eingebaut. Die Edge Function validiert das JWT und prüft die Organisationsmitgliedschaft sowie Schreibrollen.

## Noch offen
- Attribute/Barrieren strukturiert erfassen
- Nachweise und Fotos sicher hochladen
- KI-gestützte Plausibilitäts- und Vollständigkeitsprüfung
- menschliche Prüfung und Freigabe
- Veröffentlichung freigegebener Daten an ACCESS PULSE
- Ende-zu-Ende-Test mit echtem Benutzerkonto

Die App muss über HTTPS ausgeliefert werden, damit die Installation als PWA möglich ist.