// Checks blocks and workflow templates: node scripts/check-blocks.mjs [blocks/a.js workflows/b.json ...]
// (without arguments: everything). Writes a Markdown report to $GITHUB_STEP_SUMMARY (if set) and optionally
// --json <file>; exit code 1 on errors.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  BLOCKS_DIR, ROOT, WORKFLOWS_DIR, checkBlock, checkWorkflow, listBlockFiles, listWorkflowFiles, mapLimit, reportMarkdown,
} from './lib.mjs'

const args = process.argv.slice(2)
const jsonIndex = args.indexOf('--json')
const jsonFile = jsonIndex >= 0 ? args.splice(jsonIndex, 2)[1] : ''

const targets = args.length > 0
  ? args.map((arg) => path.resolve(ROOT, arg))
  : [...listBlockFiles().map((file) => path.join(BLOCKS_DIR, file)), ...listWorkflowFiles().map((file) => path.join(WORKFLOWS_DIR, file))]
const blockFiles = new Set(listBlockFiles().map((file) => file.toLowerCase()))

const results = (await mapLimit(targets, Math.max(2, os.availableParallelism?.() ?? 4), async (full) => {
  const file = path.basename(full)
  const dir = path.dirname(full)
  if (dir !== BLOCKS_DIR && dir !== WORKFLOWS_DIR) {
    return { file: path.relative(ROOT, full), status: 'error', issues: [{ level: 'error', message: 'Blöcke gehören direkt nach blocks/, Workflow-Vorlagen nach workflows/.' }], meta: {} }
  }
  if (!fs.existsSync(full) || file === '.gitkeep') return null // deleted in this change / placeholder of an empty folder
  return dir === BLOCKS_DIR ? checkBlock(file, fs.readFileSync(full)) : checkWorkflow(file, fs.readFileSync(full), blockFiles)
})).filter(Boolean)

const markdown = reportMarkdown(results)
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Prüfung\n\n${markdown}`)
if (jsonFile) fs.writeFileSync(jsonFile, `${JSON.stringify(results, null, 2)}\n`)
const count = (status) => results.filter((result) => result.status === status).length
console.log(`${results.length} Dateien geprüft: ${count('ok')} ok, ${count('review')} prüfen, ${count('warning')} Warnungen, ${count('error')} Fehler`)
results.filter((result) => result.status === 'error').forEach((result) => {
  console.log(`  ${result.file}: ${result.issues.filter((issue) => issue.level === 'error').map((issue) => issue.message).join(' · ')}`)
})
process.exit(count('error') > 0 ? 1 : 0)
