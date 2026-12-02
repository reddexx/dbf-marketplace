// Catalog page: reads index.json (built by scripts/build-index.mjs). All texts go in via textContent.
const $ = (id) => document.getElementById(id)
const el = (tag, className, text) => {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}
const formatDate = (value) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
const safeUrl = (value, fallback) => (/^https:\/\//.test(String(value ?? '')) ? value : fallback)

let blocks = []
let index = null

function render() {
  const words = $('search').value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const category = $('category').value
  const sort = $('sort').value
  const visible = blocks
    .filter((block) => !category || block.category === category)
    .filter((block) => words.every((word) => `${block.name} ${block.category} ${block.description} ${block.file} ${block.author ?? ''}`.toLowerCase().includes(word)))
    .sort((a, b) => (sort === 'updated' ? String(b.updatedAt).localeCompare(String(a.updatedAt)) : a.name.localeCompare(b.name, 'de')))
  $('count').textContent = `${visible.length} von ${blocks.length} Blöcken`
  const list = $('list')
  list.replaceChildren(...visible.map((block) => {
    const item = el('li', 'card')
    const head = el('div', 'card-head')
    head.append(el('h2', '', block.name))
    if (block.category) head.append(el('span', 'tag', block.category))
    item.append(head)
    item.append(el('p', 'desc', block.description || 'Keine Beschreibung.'))
    const meta = el('div', 'meta')
    meta.append(el('code', '', block.file))
    meta.append(el('span', '', `Stand ${formatDate(block.updatedAt)}`))
    if (block.author) meta.append(el('span', '', `von ${block.author}`))
    if (block.version) meta.append(el('span', '', `v${block.version}`))
    item.append(meta)
    const links = el('div', 'links')
    const code = el('a', 'btn small', 'Code ansehen')
    code.href = `${safeUrl(index.repository, '#')}/blob/main/blocks/${encodeURIComponent(block.file)}`
    code.rel = 'noopener'
    const download = el('a', 'btn small', 'Herunterladen')
    download.href = `blocks/${encodeURIComponent(block.file)}`
    download.download = block.file
    links.append(code, download)
    item.append(links)
    return item
  }))
  if (visible.length === 0) list.append(el('li', 'empty', 'Keine Blöcke gefunden.'))
}

try {
  const response = await fetch('index.json', { cache: 'no-cache' })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  index = await response.json()
  blocks = (Array.isArray(index.blocks) ? index.blocks : []).filter((block) => !block.hidden)
  $('summary').textContent = `${blocks.length} freigegebene Blöcke · aktualisiert ${formatDate(index.generatedAt)}`
  $('repo-link').href = safeUrl(index.repository, '#')
  $('submit-link').href = safeUrl(index.submitUrl, '#')
  const categories = [...new Set(blocks.map((block) => block.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de'))
  $('category').append(...categories.map((category) => {
    const option = el('option', '', category)
    option.value = category
    return option
  }))
  ;['search', 'category', 'sort'].forEach((id) => $(id).addEventListener('input', render))
  render()
} catch (error) {
  $('summary').textContent = `Katalog konnte nicht geladen werden (${error.message}).`
}
