# DBF Marketplace

Freigegebene Blöcke für **DBF**. Jede DBF-Installation lädt den Katalog von
**https://reddexx.github.io/dbf-marketplace/** und bietet die Blöcke unter *Bot-Einstellungen → Marketplace* zur Installation an.

## Block einreichen

**Variante A – Formular (ohne Git):**
[Block einreichen](../../issues/new?template=block.yml) → Dateiname, Art (neu/Update) und Code eintragen.
Eine Action prüft den Block und legt daraus einen Pull Request an. Das Ergebnis steht als Kommentar im Issue;
Korrekturen einfach durch Bearbeiten des Issues.

**Variante B – Pull Request:**
Repository forken, die Datei nach `blocks/` legen (eine `.js`-Datei pro Block) und einen Pull Request öffnen.
Die Prüfung läuft automatisch, das Ergebnis steht in der Zusammenfassung des Checks.

Format und Regeln: [docs/block-format.md](docs/block-format.md).

## Freigabe

Ein Block ist erst im Marketplace, wenn sein Pull Request in `main` gemergt ist.

1. Prüfbericht lesen: ✅ ok · 🔍 vor der Freigabe ansehen · ⚠️ sollte behoben werden · ❌ wird nicht angenommen.
2. Code lesen – Blöcke laufen mit allen Rechten im Bot-Prozess. Die automatische Prüfung ersetzt das Review nicht.
3. Mergen. Die Action *Marketplace veröffentlichen* baut `index.json` und die Katalogseite neu (ca. 1 Minute).
4. DBF-Installationen holen den neuen Stand automatisch (alle 6 Stunden oder über *Katalog aktualisieren*).

Ablehnen: Pull Request mit Begründung schließen.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `blocks/` | die freigegebenen Blöcke (`dbb__*.js`: exakte DBB-Versionen für importierte Bots, nicht im Katalog sichtbar) |
| `data/standard-blocks.json` | Standard-Blöcke von DBF – diese Namen sind reserviert |
| `data/dbf-modules.json` | Module, die DBF mitbringt (andere ergeben eine Warnung) |
| `scripts/check-blocks.mjs` | Prüfung: `node scripts/check-blocks.mjs [blocks/datei.js …]` |
| `scripts/build-index.mjs` | baut `dist/` (index.json, blocks/, Katalogseite) |
| `site/` | Katalogseite |

`index.json` enthält zu jedem Block Name, Kategorie, Beschreibung, Stand und SHA-256. DBF installiert nur Dateien,
deren Hash zum Index passt.

Lokal testen (Node.js 24): `node scripts/check-blocks.mjs` und `node scripts/build-index.mjs`, danach `dist/` mit einem
beliebigen statischen Server öffnen.
