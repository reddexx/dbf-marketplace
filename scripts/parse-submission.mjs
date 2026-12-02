// Reads a submission (issue form "Block einreichen" or "Workflow einreichen", event from $GITHUB_EVENT_PATH),
// checks it and writes $RUNNER_TEMP/submission/submission.json, <out>/report.md and <out>/content (the file to add).
// Never fails: the result goes back as a comment. Runs without write rights; the next job only copies the file.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  BLOCKS_DIR, WORKFLOWS_DIR, checkBlock, checkWorkflow, fileNameProblem, listBlockFiles, reportMarkdown, workflowEntries, workflowSlug,
} from './lib.mjs'

// fixed folder: $RUNNER_TEMP/submission (the next steps read it from there)
const out = path.join(process.env.RUNNER_TEMP || os.tmpdir(), 'submission')
fs.mkdirSync(out, { recursive: true })
const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'))
const issue = event.issue ?? {}
const body = String(issue.body ?? '').replace(/\r\n/g, '\n')
const author = String(issue.user?.login ?? '')

/** Sections of an issue form: "### Label\n\nvalue". */
function sections(text) {
  const map = new Map()
  text.split(/^### /m).slice(1).forEach((part) => {
    const newline = part.indexOf('\n')
    const label = (newline < 0 ? part : part.slice(0, newline)).trim()
    const value = newline < 0 ? '' : part.slice(newline + 1).trim()
    map.set(label, value === '_No response_' ? '' : value)
  })
  return map
}

const unfence = (value) => value.match(/^```[\w-]*\n([\s\S]*?)\n?```\s*$/)?.[1] ?? value

const done = (result) => {
  fs.writeFileSync(path.join(out, 'submission.json'), `${JSON.stringify({ issue: issue.number, author, ...result }, null, 2)}\n`)
  fs.writeFileSync(path.join(out, 'report.md'), result.report ?? `❌ ${result.error}\n`)
  console.log(result.error ? `Einreichung abgelehnt: ${result.error}` : `Einreichung ${result.dir}/${result.file}: ${result.status}`)
  process.exit(0)
}

const fields = sections(body)
const isUpdate = /update/i.test(fields.get('Art der Einreichung') ?? '')
const notes = (fields.get('Beschreibung / Änderungen') ?? fields.get('Beschreibung') ?? '').slice(0, 4000)
if (!/- \[x\]/i.test(fields.get('Bestätigung') ?? '')) done({ error: 'Bitte die Bestätigung ankreuzen.' })

const checkExisting = (dir, file) => {
  const exists = fs.existsSync(path.join(dir, file))
  if (isUpdate && !exists) done({ error: `„${file}“ gibt es noch nicht im Marketplace – als neue Einreichung senden.` })
  if (!isUpdate && exists) done({ error: `„${file}“ gibt es bereits – als „Update“ einreichen oder einen anderen Namen wählen.` })
  return exists
}

if (fields.has('Workflow-JSON')) {
  // workflow template: the pasted export is wrapped into { schema, name, description, category, author, workflows }
  const name = (fields.get('Name') ?? '').trim().slice(0, 120)
  if (!name) done({ error: 'Das Feld „Name“ fehlt.' })
  let data
  try {
    data = JSON.parse(unfence(fields.get('Workflow-JSON') ?? ''))
  } catch (error) {
    done({ error: `„Workflow-JSON“ ist kein gültiges JSON: ${error.message}` })
  }
  const file = workflowSlug(name)
  const exists = checkExisting(WORKFLOWS_DIR, file)
  const content = {
    schema: 1,
    name,
    description: (fields.get('Beschreibung') ?? '').trim().slice(0, 1000),
    category: (fields.get('Kategorie') ?? '').trim().slice(0, 60),
    author,
    workflows: workflowEntries(data),
  }
  const buffer = Buffer.from(`${JSON.stringify(content, null, 2)}\n`, 'utf8')
  const result = checkWorkflow(file, buffer, new Set(listBlockFiles().map((item) => item.toLowerCase())))
  fs.writeFileSync(path.join(out, 'content'), buffer)
  done({ kind: 'workflow', dir: 'workflows', file, update: exists, name, status: result.status, notes: '', report: reportMarkdown([result]) })
}

// block
const file = (fields.get('Dateiname') ?? '').replace(/`/g, '').trim()
const code = unfence(fields.get('Block-Code') ?? '')
if (!file) done({ error: 'Das Feld „Dateiname“ fehlt.' })
const nameProblem = fileNameProblem(file)
if (nameProblem) done({ error: nameProblem })
if (!code.trim()) done({ error: 'Das Feld „Block-Code“ ist leer.' })
const exists = checkExisting(BLOCKS_DIR, file)
const buffer = Buffer.from(`${code.replace(/\s+$/, '')}\n`, 'utf8')
const result = await checkBlock(file, buffer)
fs.writeFileSync(path.join(out, 'content'), buffer)
done({
  kind: 'block',
  dir: 'blocks',
  file,
  update: exists,
  name: result.meta?.name || file.replace(/\.js$/, ''),
  status: result.status,
  notes,
  report: reportMarkdown([result]),
})
