// Shared helpers: inspecting and checking block files (check-blocks.mjs, build-index.mjs, submission workflow).
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { isBuiltin } from 'node:module'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const BLOCKS_DIR = path.join(ROOT, 'blocks')
const WORKER = path.join(ROOT, 'scripts', 'block-worker.mjs')
const MAX_BLOCK_BYTES = 512 * 1024
const TIMEOUT_MS = 8000

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', file), 'utf8'))
const STANDARD = new Set(readJson('standard-blocks.json').map((file) => String(file).toLowerCase()))
const DBF_MODULES = new Set(readJson('dbf-modules.json'))
// replaced by node:sqlite in the DBF runtime
const SHIMMED = new Set(['sqlite', 'sqlite3'])

/** Allowed file names: one .js file, no folders, no hidden files, no characters Windows refuses. */
export function fileNameProblem(file) {
  const name = String(file ?? '')
  if (!/\.js$/.test(name)) return 'Dateiname muss auf „.js“ enden.'
  if (name.length > 120) return 'Dateiname ist zu lang (max. 120 Zeichen).'
  // eslint-disable-next-line no-control-regex
  if (/[\\/:*?"<>|\u0000-\u001f]/.test(name) || name.startsWith('.') || name.trim() !== name) return 'Dateiname enthält ungültige Zeichen.'
  if (STANDARD.has(name.toLowerCase())) return 'Name eines DBF-Standard-Blocks: bitte einen eigenen Dateinamen wählen.'
  return ''
}

export const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex')
export const isListed = (file) => !file.startsWith('dbb__')
export const listBlockFiles = () => fs.readdirSync(BLOCKS_DIR, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
  .map((entry) => entry.name)
  .sort((a, b) => a.localeCompare(b))

/** Runs task(item) for every item, at most `limit` at a time; results keep the order. */
export async function mapLimit(items, limit, task) {
  const results = new Array(items.length)
  let next = 0
  const run = async () => {
    while (next < items.length) {
      const index = next
      next += 1
      results[index] = await task(items[index], index)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run))
  return results
}

/** Runs the worker: structure and metadata of the block, without running its code(). */
export function inspectBlock(source, fileName) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['--permission', `--allow-fs-read=${WORKER}`, '--max-old-space-size=128', WORKER], {
      env: process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {},
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    })
    const chunks = []
    let stderr = ''
    let timedOut = false
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL') }, TIMEOUT_MS)
    const fail = (message) => resolve({ issues: [{ level: 'error', message }], meta: {} })
    child.stdout.on('data', (chunk) => chunks.push(chunk))
    child.stderr.on('data', (chunk) => { stderr = (stderr + chunk).slice(-2000) })
    child.stdin.on('error', () => {})
    child.on('error', (error) => { clearTimeout(timer); fail(`Prüfung konnte nicht gestartet werden: ${error.message}`) })
    child.on('close', () => {
      clearTimeout(timer)
      if (timedOut) return fail('Block lässt sich nicht laden: Zeitüberschreitung (Endlosschleife beim Laden?).')
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        fail(`Block lässt sich nicht laden: ${stderr.match(/^\w*Error.*$/m)?.[0] ?? 'Prüfung abgebrochen'}`)
      }
    })
    child.stdin.end(JSON.stringify({ source, fileName }))
  })
}

/** Blanks comments; strings stay. */
function stripComments(source) {
  return source.replace(
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`)|\/\*[\s\S]*?\*\/|(^|[^:\\/])\/\/[^\n]*/g,
    (_match, text, before) => text ?? before ?? ' ',
  )
}

// things the reviewer has to look at (not errors: some blocks need them on purpose)
const REVIEW_RULES = [
  [/\bchild_process\b|\b(?:execSync|execFile|spawnSync)\s*\(/, 'Startet Programme (child_process).'],
  [/\beval\s*\(|\bnew\s+Function\s*\(|\brequire\s*\(\s*["'`]vm["'`]\s*\)/, 'Führt dynamischen Code aus (eval / new Function / vm).'],
  [/\bprocess\s*\.\s*env\b/, 'Liest Umgebungsvariablen (process.env).'],
  [/\b(?:client|bot)\s*\.\s*token\b|\btoken\s*\]/, 'Greift auf das Bot-Token zu.'],
  [/\b(?:writeFile|appendFile|unlink|rmdir|rm|rename|copyFile|chmod)(?:Sync)?\s*\(/, 'Schreibt, löscht oder verschiebt Dateien.'],
  [/\.\s*listen\s*\(|\bcreateServer\s*\(/, 'Öffnet einen Netzwerk-Port (Server).'],
  [/\batob\s*\(|Buffer\s*\.\s*from\s*\([^)]*["'`]base64["'`]|(?:\\x[0-9a-f]{2}){20,}/i, 'Enthält kodierte Daten (base64 / hex) – auf Verschleierung prüfen.'],
  [/\bprocess\s*\.\s*(?:exit|kill)\s*\(/, 'Beendet Prozesse (process.exit / kill).'],
]

const packageOf = (name) => (name.startsWith('@') ? name.split('/').slice(0, 2).join('/') : name.split('/')[0]).replace(/^(@?[^@]+)@.*$/, '$1')

/**
 * Checks one block file. level: error (refused), warning (should be fixed), review (look at it before approving).
 * Returns { file, status, issues, meta, sha256, size }.
 */
export async function checkBlock(file, buffer) {
  const issues = []
  const add = (level, message) => issues.push({ level, message })
  const nameProblem = fileNameProblem(file)
  if (nameProblem) add('error', nameProblem)
  const text = buffer.toString('utf8').replace(/^﻿/, '')
  let meta = {}
  if (buffer.length > MAX_BLOCK_BYTES) add('error', 'Datei ist zu groß (max. 512 KB).')
  else if (!text.trim()) add('error', 'Datei ist leer.')
  else if (text.includes('\0')) add('error', 'Datei enthält Binärdaten.')
  else {
    const report = await inspectBlock(text, file)
    issues.push(...report.issues)
    meta = report.meta ?? {}
    const clean = stripComments(text)
    REVIEW_RULES.forEach(([pattern, message]) => { if (pattern.test(clean)) add('review', message) })
    if (text.split('\n').some((line) => line.length > 3000)) add('review', 'Sehr lange Zeilen – auf minifizierten oder verschleierten Code prüfen.')
    const modules = [...new Set([...clean.matchAll(/\brequire\s*\(\s*["'`]([^"'`$\n]+)["'`]\s*\)/g)].map((match) => match[1]))]
    const unknown = modules.filter((name) => !isBuiltin(name) && !name.startsWith('.') && !SHIMMED.has(packageOf(name)) && !DBF_MODULES.has(packageOf(name)))
    if (unknown.length > 0) add('warning', `Module, die DBF nicht mitbringt: ${unknown.map((name) => `„${name}“`).join(', ')}`)
    if (modules.some((name) => name.startsWith('.'))) add('error', 'Relative require()-Pfade funktionieren in DBF nicht.')
  }
  const has = (level) => issues.some((issue) => issue.level === level)
  return {
    file,
    status: has('error') ? 'error' : has('warning') ? 'warning' : has('review') ? 'review' : 'ok',
    issues,
    meta,
    sha256: sha256(buffer),
    size: buffer.length,
  }
}

export const WORKFLOWS_DIR = path.join(ROOT, 'workflows')
const MAX_WORKFLOW_BYTES = 5 * 1024 * 1024

export const listWorkflowFiles = () => (fs.existsSync(WORKFLOWS_DIR) ? fs.readdirSync(WORKFLOWS_DIR, { withFileTypes: true }) : [])
  .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
  .map((entry) => entry.name)
  .sort((a, b) => a.localeCompare(b))

/** Allowed workflow file names: one .json file, no folders, not hidden. */
export function workflowFileProblem(file) {
  const name = String(file ?? '')
  if (!name.endsWith('.json')) return 'Dateiname muss auf „.json“ enden.'
  if (name.length > 120) return 'Dateiname ist zu lang (max. 120 Zeichen).'
  // eslint-disable-next-line no-control-regex
  if (/[\\/:*?"<>|\u0000-\u001f]/.test(name) || name.startsWith('.') || name.trim() !== name) return 'Dateiname enthält ungültige Zeichen.'
  return ''
}

/** File name for a workflow template: lower-case slug of its name. */
export const workflowSlug = (name) => `${String(name ?? '').toLowerCase()
  .replace(/[äöüß]/g, (char) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' })[char])
  .replace(/[^a-z0-9]+/g, '-').split('-').filter(Boolean).join('-').slice(0, 80) || 'workflow'}.json`

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const isDbfWorkflow = (value) => isObject(value) && Array.isArray(value.nodes) && value.nodes.every((node) => isObject(node) && node.id != null)
  && (value.edges === undefined || (Array.isArray(value.edges) && value.edges.every(isObject)))
const isDbbWorkspace = (value) => isObject(value) && Array.isArray(value.blocks)

/** Workflows of a pasted export: one workflow, a list, { workflows: [...] } or DBB workspaces. */
export function workflowEntries(data) {
  if (Array.isArray(data)) return data
  return Array.isArray(data?.workflows) ? data.workflows : [data]
}

// secrets that must never be published with a workflow
const SECRET_RULES = [
  [/[MN][A-Za-z\d_-]{23,27}\.[A-Za-z\d_-]{6}\.[A-Za-z\d_-]{27,40}/, 'Discord-Bot-Token'],
  [/discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]{20,}/i, 'Discord-Webhook-URL'],
  [/\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}/, 'API-Schlüssel (sk-…)'],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}/, 'GitHub-Token'],
  [/\bAIza[0-9A-Za-z_-]{30,}/, 'Google-API-Schlüssel'],
  [/\bxox[abposr]-[A-Za-z0-9-]{10,}/, 'Slack-Token'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'privater Schlüssel'],
  [/\b(?:mongodb(?:\+srv)?|mysql|postgres(?:ql)?):\/\/[^\s:"]+:[^\s@"]+@/i, 'Datenbank-Zugang mit Passwort'],
]

/** Most severe level of a list of issues ('ok' without issues). */
const statusOf = (issues) => ['error', 'warning', 'review'].find((level) => issues.some((issue) => issue.level === level)) ?? 'ok'
const trimmed = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

/** Parses the template JSON; problems go to add(). Returns the data or null. */
function parseTemplate(buffer, text, add) {
  if (buffer.length > MAX_WORKFLOW_BYTES) {
    add('error', 'Datei ist zu groß (max. 5 MB).')
    return null
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    add('error', `Kein gültiges JSON: ${error.message}`)
    return null
  }
}

/** Format of the template and its workflows: { entries, dbf }. */
function checkTemplateShape(data, add) {
  if (!isObject(data) || data.schema !== 1) add('error', 'Unbekanntes Format: erwartet { "schema": 1, "name", "workflows": [...] }.')
  const entries = isObject(data) && Array.isArray(data.workflows) ? data.workflows : []
  if (entries.length === 0) add('error', 'Die Vorlage enthält keine Workflows.')
  const dbf = entries.every(isDbfWorkflow)
  const dbb = !dbf && entries.every(isDbbWorkspace)
  if (entries.length > 0 && !dbf && !dbb) add('error', 'Unbekanntes Workflow-Format (DBF-Export oder DBB-Workspace erwartet).')
  if (typeof data?.name !== 'string' || !data.name.trim()) add('error', '„name“ fehlt.')
  if (typeof data?.description !== 'string' || !data.description.trim()) add('warning', '„description“ fehlt.')
  return { entries, dbf }
}

/** Non-standard blocks the nodes use: lower-case name -> file name. */
function neededBlocks(nodes) {
  const needed = new Map()
  nodes.forEach((node) => {
    const id = String(node.templateId ?? '')
    if (!id.startsWith('blk-')) return
    const blockFile = `${id.slice(4)}.js`
    if (!STANDARD.has(blockFile.toLowerCase())) needed.set(blockFile.toLowerCase(), blockFile)
  })
  return needed
}

/** Secrets (error), Discord IDs and suspicious code (review) in the template text. */
function checkTemplateContent(text, add) {
  SECRET_RULES.forEach(([pattern, label]) => { if (pattern.test(text)) add('error', `Enthält vermutlich ein Geheimnis (${label}) – bitte entfernen.`) })
  const ids = new Set(text.match(/(?<![\d.])\d{17,20}(?![\d.])/g) ?? [])
  if (ids.size > 0) add('review', `Enthält ${ids.size} Discord-ID(s) (Server, Kanäle, Rollen) – bei anderen Bots meist anzupassen.`)
  const clean = stripComments(text.replaceAll(String.raw`\n`, '\n').replaceAll(String.raw`\"`, '"'))
  REVIEW_RULES.forEach(([pattern, message]) => { if (pattern.test(clean)) add('review', `Im Workflow-Code: ${message}`) })
}

/**
 * Checks one workflow template (package: { schema, name, description, category, author, workflows }).
 * blockFiles: lower-case file names of the marketplace blocks. Returns { file, status, issues, meta, sha256, size }.
 */
export function checkWorkflow(file, buffer, blockFiles) {
  const issues = []
  const add = (level, message) => issues.push({ level, message })
  const nameProblem = workflowFileProblem(file)
  if (nameProblem) add('error', nameProblem)
  const text = buffer.toString('utf8').replace(/^\uFEFF/, '')
  const data = parseTemplate(buffer, text, add)
  let meta = {}
  if (data !== null) {
    const { entries, dbf } = checkTemplateShape(data, add)
    const nodes = dbf ? entries.flatMap((workflow) => workflow.nodes) : []
    const needed = neededBlocks(nodes)
    const missing = [...needed.values()].filter((blockFile) => !blockFiles.has(blockFile.toLowerCase()))
    if (missing.length > 0) {
      const names = missing.map((name) => `„${name}“`).join(', ')
      add('error', `Benötigte Blöcke fehlen im Marketplace: ${names} – zuerst die Blöcke einreichen.`)
    }
    checkTemplateContent(text, add)
    meta = {
      name: trimmed(data?.name, 120),
      category: trimmed(data?.category, 60),
      description: trimmed(data?.description, 1000),
      author: trimmed(data?.author, 80),
      version: trimmed(data?.version, 30),
      workflowCount: entries.length,
      nodeCount: dbf ? nodes.length : entries.reduce((sum, workspace) => sum + (workspace.blocks?.length ?? 0), 0),
      trigger: dbf && typeof entries[0]?.trigger === 'string' ? entries[0].trigger.slice(0, 60) : '',
      blocks: [...needed.values()].sort((x, y) => x.localeCompare(y)),
    }
  }
  return { file, status: statusOf(issues), issues, meta, sha256: sha256(buffer), size: buffer.length }
}

const ICON = { ok: '✅', review: '🔍', warning: '⚠️', error: '❌' }
const LABEL = { error: 'Fehler', warning: 'Warnung', review: 'Prüfen' }
const escapeMd = (value) => String(value ?? '').replace(/[|<>`*_[\]]/g, (char) => `\\${char}`)

/** Markdown report for the job summary / the comment on a submission. */
export function reportMarkdown(results) {
  if (results.length === 0) return 'Keine Block-Dateien geändert.\n'
  const lines = ['| | Datei | Name | Hinweise |', '|---|---|---|---|']
  results.forEach((result) => {
    const notes = result.issues.map((issue) => `**${LABEL[issue.level]}:** ${escapeMd(issue.message)}`).join('<br>') || '–'
    lines.push(`| ${ICON[result.status]} | \`${result.file.replace(/`/g, '')}\` | ${escapeMd(result.meta?.name || '–')} | ${notes} |`)
  })
  lines.push('', '✅ ok · 🔍 vor der Freigabe ansehen · ⚠️ sollte behoben werden · ❌ wird nicht angenommen')
  return `${lines.join('\n')}\n`
}
