import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixture = path.join(here, 'fixtures', 'v04')
const conversations = JSON.parse(fs.readFileSync(path.join(here, 'conversations.json'), 'utf8')).conversations
const tempHome = fs.mkdtempSync(path.join(os.tmpdir(), 'memory-guard-eval-'))
const project = 'v04-eval'
const projectDir = path.join(tempHome, 'memory-guard', 'projects', project)
fs.mkdirSync(projectDir, { recursive: true })
for (const file of ['MEMORY.md', 'tasks.yaml']) {
  fs.copyFileSync(path.join(fixture, file), path.join(projectDir, file))
}
process.env.DSH_HOME = tempHome
process.env.MEMORY_GUARD_PROJECT = project

const { readProject, parseMemory, parseTasks, buildPacket, estimateTokens } = await import('../plugins/memory-guard-engine/lib/memory.js')
const memory = parseMemory(fs.readFileSync(path.join(projectDir, 'MEMORY.md'), 'utf8'))
const tasks = parseTasks(fs.readFileSync(path.join(projectDir, 'tasks.yaml'), 'utf8'))
const data = { dir: projectDir, initialized: true, memory, tasks, tools: [] }
let failed = 0
const rows = []

for (const item of conversations) {
  const packet = buildPacket(data, { query: item.query })
  const errors = []
  if (!packet) errors.push('packet 为空')
  if (packet && packet.length > 1980) errors.push(`超过 1980 字：${packet.length}`)
  for (const include of item.mustInclude) if (!packet?.includes(include)) errors.push(`缺少 ${include}`)
  for (const exclude of item.mustExclude) if (packet?.includes(exclude)) errors.push(`不应包含 ${exclude}`)
  if (errors.length) failed++
  rows.push({
    id: item.id,
    pass: errors.length === 0,
    chars: packet?.length || 0,
    tokens: packet ? estimateTokens(packet) : 0,
    errors,
  })
}

console.log('Memory Guard v0.4 离线评估')
for (const row of rows) {
  console.log(`${row.pass ? 'PASS' : 'FAIL'}  ${row.id}  ${row.chars}字 / 约${row.tokens} tokens${row.errors.length ? `  ${row.errors.join('；')}` : ''}`)
}
console.log(`结论：${rows.length - failed}/${rows.length} 通过（只检查记忆包结构，不调用模型）`)
fs.rmSync(tempHome, { recursive: true, force: true })
if (failed) process.exitCode = 1
