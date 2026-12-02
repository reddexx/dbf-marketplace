# DBF Marketplace

Freigegebene **Blöcke** und **Workflow-Vorlagen** für **DBF**. Jede DBF-Installation lädt den Katalog von
**https://reddexx.github.io/dbf-marketplace/**:

- Blöcke: *Bot-Einstellungen → Marketplace* (Installation pro Bot)
- Workflows: *Neuer Workflow → Aus dem Marketplace* (benötigte Marketplace-Blöcke werden mit installiert)

## Einreichen

**Block – Formular (ohne Git):** [Block einreichen](../../issues/new?template=block.yml) → Dateiname, Art (neu/Update) und Code.

**Workflow – Formular:** in DBF beim Workflow *Im Marketplace einreichen* wählen (kopiert das JSON und öffnet das Formular)
oder [Workflow einreichen](../../issues/new?template=workflow.yml) → Name, Kategorie, Beschreibung und den Export einfügen.
Zugangsdaten (Tokens, Webhook-URLs, Passwörter) vorher entfernen – Vorlagen mit Geheimnissen werden abgelehnt.

Eine Action prüft die Einreichung und legt daraus einen Pull Request an. Das Ergebnis steht als Kommentar im Issue;
Korrekturen einfach durch Bearbeiten des Issues.

**Pull Request:** Datei nach `blocks/` (eine `.js` pro Block) bzw. `workflows/` (Vorlage, Format siehe unten) legen.
Die Prüfung läuft automatisch, das Ergebnis steht in der Zusammenfassung des Checks.

Formate und Regeln: [docs/block-format.md](docs/block-format.md), [docs/workflow-format.md](docs/workflow-format.md).

## Freigabe

Etwas ist erst im Marketplace, wenn sein Pull Request in `main` gemergt ist (`main` ist geschützt: nur per Pull Request).

1. Prüfbericht lesen: ✅ ok · 🔍 vor der Freigabe ansehen · ⚠️ sollte behoben werden · ❌ wird nicht angenommen.
2. Inhalt lesen – Blöcke laufen mit allen Rechten im Bot-Prozess, Workflows können Code-Optionen enthalten.
   Die automatische Prüfung ersetzt das Review nicht.
3. *Squash and merge*. Die Action *Marketplace veröffentlichen* baut `index.json` und die Katalogseite neu (ca. 1 Minute).
4. DBF-Installationen holen den neuen Stand automatisch (alle 6 Stunden oder über *Aktualisieren*).

Ablehnen: Pull Request mit Begründung schließen.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `blocks/` | freigegebene Blöcke (`dbb__*.js`: exakte DBB-Versionen für importierte Bots, nicht im Katalog sichtbar) |
| `workflows/` | freigegebene Workflow-Vorlagen (`.json`) |
| `data/standard-blocks.json` | Standard-Blöcke von DBF – diese Namen sind reserviert |
| `data/dbf-modules.json` | Module, die DBF mitbringt (andere ergeben eine Warnung) |
| `scripts/check-blocks.mjs` | Prüfung: `node scripts/check-blocks.mjs [blocks/x.js workflows/y.json …]` |
| `scripts/build-index.mjs` | baut `dist/` (index.json, blocks/, workflows/, Katalogseite) |
| `site/` | Katalogseite |

`index.json` enthält zu jeder Datei Name, Kategorie, Beschreibung, Stand und SHA-256. DBF übernimmt nur Dateien,
deren Hash zum Index passt. Eine Workflow-Vorlage wird nur veröffentlicht, wenn alle ihre Blöcke Standard-Blöcke
oder veröffentlichte Marketplace-Blöcke sind.

Lokal testen (Node.js 24): `node scripts/check-blocks.mjs` und `node scripts/build-index.mjs`, danach `dist/` mit einem
beliebigen statischen Server öffnen.
