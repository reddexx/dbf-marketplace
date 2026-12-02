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
