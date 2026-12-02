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
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

let index = null
const data = { blocks: [], workflows: [] }
let tab = new URLSearchParams(location.search).get('tab') === 'workflows' ? 'workflows' : 'blocks'

function fillCategories() {
  const select = $('category')
  const categories = [...new Set(data[tab].map((item) => item.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de'))
  select.replaceChildren(el('option', '', 'Alle Kategorien'), ...categories.map((category) => {
    const option = el('option', '', category)
    option.value = category
    return option
  }))
  select.firstChild.value = ''
}

function card(item) {
  const isWorkflow = tab === 'workflows'
  const node = el('li', 'card')
  const head = el('div', 'card-head')
  head.append(el('h2', '', item.name))
  if (item.category) head.append(el('span', 'tag', item.category))
  node.append(head)
  node.append(el('p', 'desc', item.description || 'Keine Beschreibung.'))
  const meta = el('div', 'meta')
  if (isWorkflow) {
    meta.append(el('span', '', `${plural(item.workflowCount, 'Workflow', 'Workflows')} · ${plural(item.nodeCount, 'Node', 'Nodes')}`))
    if (item.blocks?.length) meta.append(el('span', '', `braucht ${plural(item.blocks.length, 'Marketplace-Block', 'Marketplace-Blöcke')}`))
  } else {
    meta.append(el('code', '', item.file))
  }
  meta.append(el('span', '', `Stand ${formatDate(item.updatedAt)}`))
  if (item.author) meta.append(el('span', '', `von ${item.author}`))
  if (item.version) meta.append(el('span', '', `v${item.version}`))
  node.append(meta)
  const links = el('div', 'links')
  const code = el('a', 'btn small', isWorkflow ? 'Ansehen' : 'Code ansehen')
  code.href = `${safeUrl(index.repository, '#')}/blob/main/${tab}/${encodeURIComponent(item.file)}`
  code.rel = 'noopener'
  const download = el('a', 'btn small', 'Herunterladen')
  download.href = `${tab}/${encodeURIComponent(item.file)}`
  download.download = item.file
  links.append(code, download)
  node.append(links)
  return node
}

function render() {
  $('tab-blocks').setAttribute('aria-selected', String(tab === 'blocks'))
  $('tab-workflows').setAttribute('aria-selected', String(tab === 'workflows'))
  $('submit-link').href = safeUrl(tab === 'workflows' ? index.submitWorkflowUrl : index.submitUrl, '#')
  $('submit-link').textContent = tab === 'workflows' ? 'Workflow einreichen' : 'Block einreichen'
  const words = $('search').value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const category = $('category').value
  const sort = $('sort').value
  const items = data[tab]
  const visible = items
    .filter((item) => !category || item.category === category)
    .filter((item) => words.every((word) => `${item.name} ${item.category} ${item.description} ${item.file} ${item.author ?? ''}`.toLowerCase().includes(word)))
    .sort((a, b) => (sort === 'updated' ? String(b.updatedAt).localeCompare(String(a.updatedAt)) : a.name.localeCompare(b.name, 'de')))
  $('count').textContent = `${visible.length} von ${items.length}`
  $('list').replaceChildren(...visible.map(card))
  if (visible.length === 0) {
    let message = 'Nichts gefunden.'
    if (items.length === 0) message = tab === 'workflows' ? 'Noch keine Workflow-Vorlagen – reiche die erste ein!' : 'Noch keine Blöcke.'
    $('list').append(el('li', 'empty', message))
  }
}

function switchTab(next) {
  tab = next
  history.replaceState(null, '', next === 'workflows' ? '?tab=workflows' : location.pathname)
  $('search').value = ''
  fillCategories()
  render()
}

try {
  const response = await fetch('index.json', { cache: 'no-cache' })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  index = await response.json()
  data.blocks = (Array.isArray(index.blocks) ? index.blocks : []).filter((block) => !block.hidden)
  data.workflows = Array.isArray(index.workflows) ? index.workflows : []
  $('summary').textContent = `${plural(data.blocks.length, 'Block', 'Blöcke')} · ${plural(data.workflows.length, 'Workflow-Vorlage', 'Workflow-Vorlagen')} · aktualisiert ${formatDate(index.generatedAt)}`
  $('count-blocks').textContent = data.blocks.length
  $('count-workflows').textContent = data.workflows.length
  $('repo-link').href = safeUrl(index.repository, '#')
  $('tab-blocks').addEventListener('click', () => switchTab('blocks'))
  $('tab-workflows').addEventListener('click', () => switchTab('workflows'))
  ;['search', 'category', 'sort'].forEach((id) => $(id).addEventListener('input', render))
  fillCategories()
  render()
} catch (error) {
  $('summary').textContent = `Katalog konnte nicht geladen werden (${error.message}).`
}
