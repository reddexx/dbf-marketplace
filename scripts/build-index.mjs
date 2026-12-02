// Builds the published marketplace (GitHub Pages): dist/index.json, dist/blocks/*.js and the catalog page.
// DBF reads index.json, downloads the blocks and only accepts a file whose SHA-256 matches the index.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { BLOCKS_DIR, ROOT, checkBlock, isListed, listBlockFiles, mapLimit } from './lib.mjs'

const DIST = path.join(ROOT, 'dist')
const SITE = path.join(ROOT, 'site')
const repository = process.env.GITHUB_REPOSITORY || 'reddexx/dbf-marketplace'
const repositoryUrl = `${process.env.GITHUB_SERVER_URL || 'https://github.com'}/${repository}`

/** Date of the last commit of every block (one git call); files without history use their modification date. */
function commitDates() {
  const dates = new Map()
  try {
    const log = execFileSync('git', ['-c', 'core.quotePath=false', 'log', '--format=%x00%cI', '--name-only', '--', 'blocks'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] })
    let current = ''
    log.split('\n').forEach((line) => {
      if (line.startsWith('\0')) current = line.slice(1).trim()
      else if (line.startsWith('blocks/') && current) {
        const file = line.slice('blocks/'.length).replace(/^"|"$/g, '')
        if (!dates.has(file)) dates.set(file, current)
      }
    })
  } catch {
    // no git (local build without history)
  }
  return dates
}

const dates = commitDates()
const files = listBlockFiles()
const results = await mapLimit(files, Math.max(2, os.availableParallelism?.() ?? 4), async (file) => {
  const buffer = fs.readFileSync(path.join(BLOCKS_DIR, file))
  return { file, buffer, result: await checkBlock(file, buffer) }
})

const failed = results.filter(({ result }) => result.status === 'error')
if (failed.length > 0) {
  failed.forEach(({ file, result }) => console.error(`${file}: ${result.issues.filter((issue) => issue.level === 'error').map((issue) => issue.message).join(' · ')}`))
  console.error(`${failed.length} Blöcke mit Fehlern werden nicht veröffentlicht.`)
}

fs.rmSync(DIST, { recursive: true, force: true })
fs.mkdirSync(path.join(DIST, 'blocks'), { recursive: true })
const blocks = results.filter(({ result }) => result.status !== 'error').map(({ file, buffer, result }) => {
  fs.writeFileSync(path.join(DIST, 'blocks', file), buffer)
  return {
    file,
    name: result.meta.name || path.basename(file, '.js'),
    category: result.meta.category || '',
    description: result.meta.description || '',
    ...(result.meta.author ? { author: result.meta.author } : {}),
    ...(result.meta.version ? { version: result.meta.version } : {}),
    sha256: result.sha256,
    size: result.size,
    updatedAt: dates.get(file) ?? fs.statSync(path.join(BLOCKS_DIR, file)).mtime.toISOString(),
    // dbb__ files: exact block versions of imported DBB bots, installed automatically, not listed
    ...(isListed(file) ? {} : { hidden: true }),
    ...(result.status === 'review' ? { review: result.issues.filter((issue) => issue.level === 'review').map((issue) => issue.message) } : {}),
  }
})

const index = {
  schema: 1,
  name: 'DBF Marketplace',
  generatedAt: new Date().toISOString(),
  repository: repositoryUrl,
  submitUrl: `${repositoryUrl}/issues/new?template=block.yml`,
  blocks,
}
fs.writeFileSync(path.join(DIST, 'index.json'), `${JSON.stringify(index)}\n`)
fs.readdirSync(SITE).forEach((file) => fs.copyFileSync(path.join(SITE, file), path.join(DIST, file)))
fs.writeFileSync(path.join(DIST, '.nojekyll'), '')
console.log(`index.json: ${blocks.length} Blöcke (${blocks.filter((block) => !block.hidden).length} sichtbar)`)
