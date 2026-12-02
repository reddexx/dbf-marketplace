// Checks block files: node scripts/check-blocks.mjs [blocks/a.js ...] (without arguments: every block).
// Writes a Markdown report to $GITHUB_STEP_SUMMARY (if set) and optionally --json <file>; exit code 1 on errors.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { BLOCKS_DIR, ROOT, checkBlock, listBlockFiles, mapLimit, reportMarkdown } from './lib.mjs'

const args = process.argv.slice(2)
const jsonIndex = args.indexOf('--json')
const jsonFile = jsonIndex >= 0 ? args.splice(jsonIndex, 2)[1] : ''

const targets = args.length > 0
  ? args.map((arg) => path.resolve(ROOT, arg))
  : listBlockFiles().map((file) => path.join(BLOCKS_DIR, file))

const results = (await mapLimit(targets, Math.max(2, os.availableParallelism?.() ?? 4), async (full) => {
  const file = path.basename(full)
  if (path.dirname(full) !== BLOCKS_DIR) {
    return { file: path.relative(ROOT, full), status: 'error', issues: [{ level: 'error', message: 'Blöcke gehören direkt in den Ordner blocks/.' }], meta: {} }
  }
  if (!fs.existsSync(full)) return null // deleted in this change
  return checkBlock(file, fs.readFileSync(full))
})).filter(Boolean)

const markdown = reportMarkdown(results)
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Block-Prüfung\n\n${markdown}`)
if (jsonFile) fs.writeFileSync(jsonFile, `${JSON.stringify(results, null, 2)}\n`)
const count = (status) => results.filter((result) => result.status === status).length
console.log(`${results.length} Blöcke geprüft: ${count('ok')} ok, ${count('review')} prüfen, ${count('warning')} Warnungen, ${count('error')} Fehler`)
results.filter((result) => result.status === 'error').forEach((result) => {
  console.log(`  ${result.file}: ${result.issues.filter((issue) => issue.level === 'error').map((issue) => issue.message).join(' · ')}`)
})
process.exit(count('error') > 0 ? 1 : 0)
