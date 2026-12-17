#!/usr/bin/env node
/**
 * Export the current Memory Guard project as one JSON file that can be
 * imported by the Memory Guard DSH desktop plugin.
 *
 * Usage:
 *   node scripts/export-memory.mjs [--out path] [--project name]
 */
import fs from 'node:fs'
import path from 'node:path'
import {
  MEMORY_FILES,
  projectDir,
  readJsonFile,
  readSettings,
  readText,
} from '../lib/store.js'

function parseArgs (argv) {
  const args = { out: 'memory-guard-export.json', project: null }
  for (let i = 0; i < argv.length; i++) {
    const item = argv[i]
    if (item === '--out' || item === '-o') {
      if (!argv[i + 1]) throw new Error('--out 需要一个路径')
      args.out = argv[++i]
    } else if (item === '--project') {
      if (!argv[i + 1]) throw new Error('--project 需要一个项目名')
      args.project = argv[++i]
    } else if (item === '--help' || item === '-h') {
      args.help = true
    } else {
      throw new Error(`未知参数：${item}`)
    }
  }
  return args
}

const args = parseArgs(process.argv.slice(2))
if (args.help) {
  console.log('用法：node scripts/export-memory.mjs [--out 文件路径] [--project 项目名]')
  process.exit(0)
}
if (args.project) process.env.MEMORY_GUARD_PROJECT = args.project

const dir = projectDir()
if (!MEMORY_FILES.some((file) => fs.existsSync(path.join(dir, file)))) {
  console.error(`没有找到记忆文件：${dir}`)
  process.exit(1)
}

const settings = readSettings()
const pkg = {
  kind: 'memory-guard-export',
  version: 1,
  exportedAt: new Date().toISOString(),
  source: 'memory-guard-export-script',
  files: Object.fromEntries(MEMORY_FILES.map((file) => [file, readText(path.join(dir, file))])),
  settings: {
    autoInject: settings.autoInject,
    autoExtract: settings.autoExtract,
    extractEveryTurns: settings.extractEveryTurns,
  },
  lastInjection: readJsonFile(path.join(dir, 'last-injection.json')),
  lastExtraction: readJsonFile(path.join(dir, 'last-extraction.json')),
}

const out = path.resolve(args.out)
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, `${JSON.stringify(pkg, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
console.log(`已导出记忆包：${out}`)
console.log(`项目目录：${dir}`)
console.log(`包含 ${MEMORY_FILES.length} 个文件和 1 个设置快照；不包含 raw/ 和快照目录。`)
