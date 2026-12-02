// Loads one block in isolation and prints its structure as JSON (started by lib.mjs).
// Same approach as DBF (packages/api/src/blockCheckWorker.js): require() returns stand-ins,
// no env, no network modules, no file access (node --permission). The block's code() is never run.
import fs from 'node:fs'
import vm from 'node:vm'

const { source, fileName } = JSON.parse(fs.readFileSync(0, 'utf8'))
const report = { issues: [], inputs: [], outputs: [], options: [], meta: {} }
const add = (level, message) => report.issues.push({ level, message })
const finish = () => {
  fs.writeSync(1, JSON.stringify(report))
  process.exit(0)
}

/** Stands for any module: callable, constructable, every property is again a stand-in. */
function standIn() {
  const target = function () {}
  return new Proxy(target, {
    get(base, key) {
      if (key === Symbol.toPrimitive) return () => ''
      if (key === Symbol.iterator) return function* () {}
      if (key === 'then') return undefined
      if (key === 'prototype') return base.prototype
      return standIn()
    },
    set: () => true,
    apply: standIn,
    construct: standIn,
  })
}

function locate(error) {
  const line = String(error?.stack ?? '').split(`${fileName}:`)[1]?.match(/^\d+/)?.[0]
  return `${error?.name ? `${error.name}: ` : ''}${error?.message ?? String(error)}${line ? ` (Zeile ${line})` : ''}`
}

const noop = () => {}
const sandbox = vm.createContext({
  console: standIn(), process: standIn(), Buffer: standIn(), fetch: standIn(),
  URL: standIn(), URLSearchParams: standIn(), TextEncoder: standIn(), TextDecoder: standIn(),
  AbortController: standIn(), performance: standIn(), structuredClone: standIn(), crypto: standIn(),
  setTimeout: noop, setInterval: noop, setImmediate: noop, clearTimeout: noop, clearInterval: noop, queueMicrotask: noop,
})
sandbox.global = sandbox
process.on('unhandledRejection', noop)

let load
try {
  load = vm.compileFunction(source, ['exports', 'require', 'module', '__filename', '__dirname'], { parsingContext: sandbox, filename: fileName })
} catch (error) {
  const isModule = /^\s*(?:import\s|import\{|export\s)/m.test(source)
  add('error', isModule
    ? 'ES-Modul (import/export): Blöcke müssen „module.exports = { … }“ verwenden.'
    : `Syntaxfehler: ${locate(error).replace(/^SyntaxError: /, '')}`)
  finish()
}

const module = { exports: {} }
const fakeRequire = () => standIn()
fakeRequire.resolve = (name) => name
fakeRequire.cache = {}

try {
  load.call(module.exports, module.exports, fakeRequire, module, fileName, '.')
} catch (error) {
  add('error', `Block lässt sich nicht laden: ${locate(error)}`)
  finish()
}

const block = module.exports
if (!block || typeof block !== 'object' || Array.isArray(block) || Object.keys(block).length === 0) {
  add('error', 'Kein Block: „module.exports = { … }“ fehlt oder ist leer.')
  finish()
}

if (typeof block.code !== 'function' && typeof block.init !== 'function') {
  add('error', block.code === undefined ? 'Die Funktion „code“ fehlt.' : '„code“ ist keine Funktion.')
}
if (typeof block.name !== 'string' || !block.name.trim()) add('warning', '„name“ fehlt: Es wird der Dateiname angezeigt.')
if (typeof block.description !== 'string' || !block.description.trim()) add('warning', '„description“ fehlt.')

const SECTIONS = { inputs: 'Eingänge', outputs: 'Ausgänge', options: 'Optionen' }
const contextOf = () => ({
  options: Object.fromEntries(report.options.map(({ id, value }) => [id, value])),
  inputs: Object.fromEntries(report.inputs.map(({ id }) => [id, null])),
  outputs: Object.fromEntries(report.outputs.map(({ id }) => [id, [null]])),
})

function resolveSection(key, isFinal) {
  let section = block[key]
  if (typeof section === 'function') {
    try {
      section = section.call(block, contextOf())
    } catch (error) {
      if (isFinal) add('error', `„${key}“ kann nicht berechnet werden: ${locate(error)}`)
      return []
    }
  }
  if (section === undefined || section === null) return []
  if (!Array.isArray(section)) {
    if (isFinal) add('error', `„${key}“ muss eine Liste sein.`)
    return []
  }
  const ids = new Set()
  return section.flatMap((entry) => {
    if (key !== 'options' && typeof entry === 'string') return [{ id: entry }]
    if (!entry || typeof entry !== 'object') {
      if (isFinal) add('error', `${SECTIONS[key]}: ungültiger Eintrag.`)
      return []
    }
    const id = String(entry.id ?? '').trim()
    if (isFinal && !id) add('error', `${SECTIONS[key]}: Eintrag „${String(entry.name ?? '?')}“ ohne id.`)
    if (isFinal && id && ids.has(id)) add('warning', `${SECTIONS[key]}: id „${id}“ ist doppelt.`)
    ids.add(id)
    return id ? [{ id, value: entry.defaultValue }] : []
  })
}

for (const isFinal of [false, true]) {
  for (const key of ['inputs', 'outputs', 'options']) report[key] = resolveSection(key, isFinal)
}

const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
report.meta = {
  name: text(block.name, 120),
  category: text(block.category, 60),
  description: text(block.description, 1000),
  author: text(block.author, 80),
  version: text(block.version, 30),
}
report.counts = { inputs: report.inputs.length, outputs: report.outputs.length, options: report.options.length }
delete report.inputs
delete report.outputs
delete report.options
finish()
