// Builds the published marketplace (GitHub Pages): dist/index.json, dist/blocks/*.js, dist/workflows/*.json and
// the catalog page. DBF reads index.json, downloads the files and only accepts a file whose SHA-256 matches the index.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import {
  BLOCKS_DIR, ROOT, WORKFLOWS_DIR, checkBlock, checkWorkflow, isListed, listBlockFiles, listWorkflowFiles, mapLimit, sha256,
} from './lib.mjs'

const DIST = path.join(ROOT, 'dist')
const SITE = path.join(ROOT, 'site')
const repository = process.env.GITHUB_REPOSITORY || 'reddexx/dbf-marketplace'
const repositoryUrl = `${process.env.GITHUB_SERVER_URL || 'https://github.com'}/${repository}`

/** Date of the last commit of every file in blocks/ and workflows/ (one git call); key: relative path. */
const GIT = ['/usr/bin/git', '/usr/local/bin/git', 'C:/Program Files/Git/cmd/git.exe'].find((file) => fs.existsSync(file))

function commitDates() {
  const dates = new Map()
  if (!GIT) return dates
  try {
    const log = execFileSync(GIT, ['-c', 'core.quotePath=false', 'log', '--format=%x00%cI', '--name-only', '--', 'blocks', 'workflows'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] })
    let current = ''
    log.split('\n').forEach((line) => {
      if (line.startsWith('\0')) current = line.slice(1).trim()
      else if (/^(?:blocks|workflows)\//.test(line) && current) {
        const file = line.replace(/^"|"$/g, '')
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
    updatedAt: dates.get(`blocks/${file}`) ?? fs.statSync(path.join(BLOCKS_DIR, file)).mtime.toISOString(),
    // dbb__ files: exact block versions of imported DBB bots, installed automatically, not listed
    ...(isListed(file) ? {} : { hidden: true }),
    ...(result.status === 'review' ? { review: result.issues.filter((issue) => issue.level === 'review').map((issue) => issue.message) } : {}),
  }
})

// workflow templates: only with every block they need (standard blocks or published marketplace blocks)
const published = new Set(blocks.map((block) => block.file.toLowerCase()))
fs.mkdirSync(path.join(DIST, 'workflows'), { recursive: true })
const workflows = listWorkflowFiles().flatMap((file) => {
  const buffer = fs.readFileSync(path.join(WORKFLOWS_DIR, file))
  const result = checkWorkflow(file, buffer, published)
  if (result.status === 'error') {
    console.error(`${file}: ${result.issues.filter((issue) => issue.level === 'error').map((issue) => issue.message).join(' · ')}`)
    return []
  }
  fs.writeFileSync(path.join(DIST, 'workflows', file), buffer)
  return [{
    file,
    name: result.meta.name,
    category: result.meta.category,
    description: result.meta.description,
    ...(result.meta.author ? { author: result.meta.author } : {}),
    ...(result.meta.version ? { version: result.meta.version } : {}),
    workflowCount: result.meta.workflowCount,
    nodeCount: result.meta.nodeCount,
    ...(result.meta.trigger ? { trigger: result.meta.trigger } : {}),
    blocks: result.meta.blocks,
    sha256: result.sha256,
    size: result.size,
    updatedAt: dates.get(`workflows/${file}`) ?? fs.statSync(path.join(WORKFLOWS_DIR, file)).mtime.toISOString(),
  }]
})

let submitApi = process.env.DBF_SUBMIT_API ?? ''
while (submitApi.endsWith('/')) submitApi = submitApi.slice(0, -1)

const index = {
  schema: 1,
  name: 'DBF Marketplace',
  generatedAt: new Date().toISOString(),
  repository: repositoryUrl,
  submitUrl: `${repositoryUrl}/issues/new?template=block.yml`,
  submitWorkflowUrl: `${repositoryUrl}/issues/new?template=workflow.yml`,
  // submission without a GitHub account (worker/, Cloudflare); DBF falls back to the issue forms without it
  ...(submitApi.startsWith('https://') && !/\s/.test(submitApi) ? { submitApi } : {}),
  blocks,
  workflows,
}
fs.writeFileSync(path.join(DIST, 'index.json'), `${JSON.stringify(index)}\n`)
fs.readdirSync(SITE).forEach((file) => fs.copyFileSync(path.join(SITE, file), path.join(DIST, file)))
// cache busting: GitHub Pages caches for 10 minutes; a cached old page must never meet a new script
const assetVersion = (file) => sha256(fs.readFileSync(path.join(SITE, file))).slice(0, 10)
const page = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8')
  .replace('href="style.css"', `href="style.css?v=${assetVersion('style.css')}"`)
  .replace('src="app.js"', `src="app.js?v=${assetVersion('app.js')}"`)
fs.writeFileSync(path.join(DIST, 'index.html'), page)
fs.writeFileSync(path.join(DIST, '.nojekyll'), '')
console.log(`index.json: ${blocks.length} Blöcke (${blocks.filter((block) => !block.hidden).length} sichtbar), ${workflows.length} Workflows`)
