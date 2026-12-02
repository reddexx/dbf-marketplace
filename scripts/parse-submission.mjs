// Reads a block submission (issue form, event from $GITHUB_EVENT_PATH), checks the block and writes
// <out>/submission.json, <out>/report.md and <out>/<file>. Never fails: the result goes back as a comment.
// Runs without write rights; the next job only copies the file (it never runs the block).
import fs from 'node:fs'
import path from 'node:path'
import { BLOCKS_DIR, checkBlock, fileNameProblem, reportMarkdown } from './lib.mjs'

const out = path.resolve(process.argv[2] || 'submission')
fs.mkdirSync(out, { recursive: true })
const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'))
const issue = event.issue ?? {}
const body = String(issue.body ?? '').replace(/\r\n/g, '\n')

/** Sections of an issue form: "### Label\n\nvalue". */
function sections(text) {
  const map = new Map()
  const parts = text.split(/^### /m).slice(1)
  parts.forEach((part) => {
    const newline = part.indexOf('\n')
    const label = (newline < 0 ? part : part.slice(0, newline)).trim()
    const value = newline < 0 ? '' : part.slice(newline + 1).trim()
    map.set(label, value === '_No response_' ? '' : value)
  })
  return map
}

function unfence(value) {
  const match = value.match(/^```[\w-]*\n([\s\S]*?)\n?```\s*$/)
  return match ? match[1] : value
}

const done = (result) => {
  fs.writeFileSync(path.join(out, 'submission.json'), `${JSON.stringify({ issue: issue.number, author: issue.user?.login ?? '', ...result }, null, 2)}\n`)
  fs.writeFileSync(path.join(out, 'report.md'), result.report ?? `❌ ${result.error}\n`)
  console.log(result.error ? `Einreichung abgelehnt: ${result.error}` : `Einreichung ${result.file}: ${result.status}`)
  process.exit(0)
}

const fields = sections(body)
const file = (fields.get('Dateiname') ?? '').replace(/`/g, '').trim()
const code = unfence(fields.get('Block-Code') ?? '')
const kind = fields.get('Art der Einreichung') ?? ''
const notes = (fields.get('Beschreibung / Änderungen') ?? '').slice(0, 4000)
const confirmed = /- \[x\]/i.test(fields.get('Bestätigung') ?? '')

if (!file) done({ error: 'Das Feld „Dateiname“ fehlt.' })
const nameProblem = fileNameProblem(file)
if (nameProblem) done({ error: nameProblem })
if (!code.trim()) done({ error: 'Das Feld „Block-Code“ ist leer.' })
if (!confirmed) done({ error: 'Bitte die Bestätigung (Rechte am Code) ankreuzen.' })

const exists = fs.existsSync(path.join(BLOCKS_DIR, file))
const isUpdate = /update/i.test(kind)
if (isUpdate && !exists) done({ error: `„${file}“ gibt es noch nicht im Marketplace – als „Neuer Block“ einreichen.` })
if (!isUpdate && exists) done({ error: `„${file}“ gibt es bereits – als „Update“ einreichen oder einen anderen Dateinamen wählen.` })

const buffer = Buffer.from(`${code.replace(/\s+$/, '')}\n`, 'utf8')
const result = await checkBlock(file, buffer)
fs.writeFileSync(path.join(out, 'block.js'), buffer)
done({
  file,
  update: exists,
  name: result.meta?.name || file.replace(/\.js$/, ''),
  status: result.status,
  notes,
  report: reportMarkdown([result]),
})
