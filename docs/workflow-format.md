# Workflow-Vorlagen

Eine Vorlage ist eine JSON-Datei in `workflows/` (Dateiname: Kleinbuchstaben, Ziffern, `-`, Endung `.json`):

```json
{
  "schema": 1,
  "name": "Bulk-Löschung protokollieren",
  "description": "Schreibt eine Nachricht, wenn viele Nachrichten auf einmal gelöscht wurden. Nach dem Import den Kanal im Block „Send Message“ wählen.",
  "category": "Moderation",
  "author": "deinname",
  "version": "1.0.0",
  "workflows": [ { "...": "Export aus DBF (Workflow → Exportieren)" } ]
}
```

`workflows` enthält einen oder mehrere Workflows, so wie DBF sie exportiert (auch DBB-Workspaces werden angenommen).
Über das Formular *Workflow einreichen* wird diese Hülle automatisch erzeugt – dort nur den Export einfügen.

## Regeln

- **Keine Zugangsdaten:** Bot-Tokens, Webhook-URLs, API-Schlüssel, Datenbank-Passwörter und private Schlüssel
  werden erkannt und führen zur Ablehnung.
- **Blöcke:** jeder Block ist ein DBF-Standard-Block oder liegt bereits in `blocks/`. Fehlende Blöcke zuerst einreichen.
  DBF installiert die benötigten Marketplace-Blöcke beim Übernehmen der Vorlage.
- **IDs:** Discord-IDs (Server, Kanäle, Rollen) des eigenen Servers werden markiert – in der Beschreibung angeben,
  was nach dem Import anzupassen ist.
- **Größe:** max. 5 MB (über das Formular ca. 60 KB, größere Vorlagen per Pull Request).

## Was die Prüfung markiert (🔍)

Discord-IDs sowie Code in Optionen, der Programme startet, dynamischen Code ausführt, Umgebungsvariablen oder das
Bot-Token liest, Dateien schreibt oder Ports öffnet.
