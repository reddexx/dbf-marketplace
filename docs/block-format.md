# Block-Format

Ein Block ist eine CommonJS-Datei in `blocks/`:

```js
module.exports = {
  name: 'Nachricht an Webhook senden',     // Anzeigename
  description: 'Sendet eine Nachricht an eine Webhook-URL.',
  category: 'Webhook',                     // Kategorie in der Block-Auswahl
  author: 'deinname',                      // optional
  version: '1.0.0',                        // optional

  inputs: [
    { id: 'action', name: 'Action', types: ['action'] },
    { id: 'url', name: 'Webhook-URL', types: ['text', 'unspecified'], required: true },
  ],
  options: [
    { id: 'content', name: 'Text', type: 'TEXT', defaultValue: '' },
  ],
  outputs: [
    { id: 'action', name: 'Action', types: ['action'] },
    { id: 'status', name: 'Status', types: ['number'] },
  ],

  async code(cache) {
    const url = this.GetInputValue('url', cache)
    const content = this.GetOptionValue('content', cache)
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content }) })
    this.StoreOutputValue(response.status, 'status', cache)
    this.RunNextBlock('action', cache)
  },
}
```

## Regeln

- **Dateiname:** endet auf `.js`, keine Ordner, beginnt nicht mit `.`, max. 120 Zeichen; Namen der
  DBF-Standard-Blöcke (`data/standard-blocks.json`) sind reserviert.
- **Größe:** max. 512 KB.
- **CommonJS:** `module.exports = { … }`, kein `import`/`export`; keine relativen `require('./…')`.
- **Module:** nur Node-Module und die Module aus `data/dbf-modules.json`; andere ergeben eine Warnung,
  weil sie in DBF nicht installiert sind.
- **Ports:** jede Ein-/Ausgabe und Option braucht eine eindeutige `id`; `inputs`, `outputs`, `options` dürfen
  Funktionen sein, die eine Liste zurückgeben.
- **Beim Laden nichts tun:** Code außerhalb von `code()` darf keine Verbindungen öffnen, Dateien schreiben oder
  Timer starten.

## Was die Prüfung markiert (🔍)

Programme starten (`child_process`), dynamischer Code (`eval`, `new Function`, `vm`), Umgebungsvariablen, Zugriff aufs
Bot-Token, Dateien schreiben/löschen, Server-Ports, kodierte Daten und sehr lange Zeilen. Das ist kein Ausschluss –
manche Blöcke brauchen das –, aber solche Stellen werden vor der Freigabe besonders genau angesehen.
