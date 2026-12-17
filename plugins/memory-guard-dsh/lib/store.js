import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const MEMORY_FILES = ['MEMORY.md', 'tasks.yaml', 'tools.md']

/** Same directory convention as the DSH Go Memory Guard plugin. */
export function projectDir () {
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  const raw = process.env.MEMORY_GUARD_PROJECT || 'default'
  const safe = String(raw).replace(/[^A-Za-z0-9._-]/g, '-') || 'default'
  return path.join(home, 'memory-guard', 'projects', safe)
}

export function readText (file) {
  try {
    return fs.readFileSync(file, 'utf8')
  } catch {
    return ''
  }
}

export function fileExists (file) {
  try {
    fs.accessSync(file)
    return true
  } catch {
    return false
  }
}

export function ensureDirs (dir = projectDir()) {
  fs.mkdirSync(path.join(dir, 'raw'), { recursive: true })
  fs.mkdirSync(path.join(dir, 'summaries'), { recursive: true })
  fs.mkdirSync(path.join(dir, 'snapshots'), { recursive: true })
}

export function atomicWrite (file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`
  try {
    fs.writeFileSync(tmp, text, { encoding: 'utf8', mode: 0o600 })
    fs.renameSync(tmp, file)
  } catch (error) {
    try { fs.rmSync(tmp, { force: true }) } catch {}
    throw error
  }
}

export function unquote (s) {
  let v = String(s ?? '').trim()
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    v = v.slice(1, -1)
  }
  return v
}

export function looksLikeSecret (text) {
  return /sk-[A-Za-z0-9_-]{16,}/.test(text) || /-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text)
}

export function hashText (text) {
  return crypto.createHash('sha256').update(String(text ?? ''), 'utf8').digest('hex')
}

function parseTags (text) {
  const tags = new Set()
  const labelled = String(text).match(/(?:标签|tags?)\s*[:：]\s*([^）)；;]+)/i)
  if (labelled) {
    for (const part of labelled[1].split(/[、,，\s]+/)) {
      const tag = part.replace(/^#/, '').trim()
      if (tag) tags.add(tag)
    }
  }
  for (const match of String(text).matchAll(/#([\p{L}\p{N}_-]{1,24})/gu)) tags.add(match[1])
  return [...tags]
}

export function memoryStatus (text) {
  const raw = String(text ?? '')
  if (/(?:状态|status)\s*[:：]\s*archived/i.test(raw)) return 'archived'
  if (/(?:状态|status)\s*[:：]\s*superseded/i.test(raw) || /superseded_by/i.test(raw) || /被\s*[A-Z]-\d+\s*替代/.test(raw)) return 'superseded'
  return 'active'
}

function decorateEntry (entry, forceStatus) {
  const status = forceStatus || memoryStatus(entry.text)
  return { ...entry, status, tags: parseTags(entry.text) }
}

export function parseMemory (text) {
  const raw = {
    goal: [], constraint: [], preference: [], fact: [], decision: [], lesson: [], question: [], superseded: [],
  }
  let current = null
  let last = null
  const lines = String(text ?? '').split(/\r?\n/)

  const sectionKey = (heading) => {
    if (heading.includes('已解决历史')) return 'superseded'
    if (heading.includes('目标')) return 'goal'
    if (heading.includes('必须遵守') || heading.includes('约束')) return 'constraint'
    if (heading.includes('偏好')) return 'preference'
    if (heading.includes('稳定事实') || heading.includes('事实')) return 'fact'
    if (heading.includes('关键决策') || heading.includes('决策')) return 'decision'
    if (heading.includes('经验') || heading.includes('教训')) return 'lesson'
    if (heading.includes('未解问题') || heading.includes('问题')) return 'question'
    return null
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()
    const heading = line.match(/^#{2,3}\s+(.+?)\s*$/)
    if (heading) {
      current = sectionKey(heading[1])
      last = null
      continue
    }
    if (!current) continue
    const item = line.match(/^-\s*\[([CFPDLQG]-\d+)\]\s*(.*)$/)
    if (item) {
      last = { id: item[1], text: item[2].trim() }
      raw[current].push(last)
      continue
    }
    if (last && /^\s+\S/.test(line) && !line.match(/^\s*-\s+/)) {
      const more = line.trim()
      if (more) last.text = `${last.text} ${more}`
      continue
    }
    if (line.trim() === '') last = null
  }

  const out = {}
  for (const key of Object.keys(raw)) {
    out[key] = raw[key].map((entry) => decorateEntry(entry, key === 'superseded' ? 'superseded' : undefined))
  }
  return out
}

export function parseTasks (text) {
  const lines = String(text ?? '').split(/\r?\n/)
  const tasks = []
  let inTasks = false
  let cur = null
  let currentList = null

  const push = () => {
    if (cur) tasks.push(cur)
    cur = null
    currentList = null
  }

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, '')
    if (/^tasks:\s*$/.test(line)) {
      inTasks = true
      continue
    }
    if (!inTasks) continue
    if (/^\S/.test(line)) {
      push()
      inTasks = false
      continue
    }

    let m = line.match(/^\s{2}-\s+id:\s*(.+?)\s*$/)
    if (m) {
      push()
      cur = { id: unquote(m[1]), fields: {}, lists: {} }
      continue
    }
    if (!cur) continue

    m = line.match(/^\s{4}([A-Za-z_]+):\s*(.*?)\s*$/)
    if (m) {
      const key = m[1]
      const value = m[2]
      if (value === '') {
        cur.lists[key] = []
        currentList = key
      } else {
        currentList = null
        cur.fields[key] = value
      }
      continue
    }

    m = line.match(/^\s{6,}-\s+(.+?)\s*$/)
    if (m && currentList) cur.lists[currentList].push(unquote(m[1]))
  }
  push()

  return tasks.map((t) => {
    const f = t.fields || {}
    const statusRaw = String(f.status ?? 'todo').split(/\s+/)[0]
    const status = ['todo', 'doing', 'blocked', 'done', 'dropped'].includes(statusRaw) ? statusRaw : 'todo'
    const nextRaw = unquote(f.next ?? '')
    return {
      id: t.id || 'T-???',
      title: unquote(f.title ?? ''),
      goal: unquote(f.goal ?? ''),
      status,
      next: nextRaw === 'null' ? '' : nextRaw,
      blockers: Array.isArray(t.lists?.blockers) ? t.lists.blockers : [],
      fields: f,
      lists: t.lists || {},
    }
  })
}

export function activeTasks (tasks) {
  return tasks.filter((t) => !['done', 'dropped'].includes(t.status))
}

export function parseTools (text) {
  const tools = []
  let cur = null
  for (const rawLine of String(text ?? '').split(/\r?\n/)) {
    const line = rawLine.trimEnd()
    const heading = line.match(/^##\s+(.+?)\s*$/)
    if (heading) {
      if (cur) tools.push(cur)
      cur = { name: heading[1], location: '', purpose: '' }
      continue
    }
    if (!cur) continue
    const loc = line.match(/^-\s*(位置|location)\s*[:：]\s*(.*)$/i)
    if (loc) cur.location = loc[2].trim()
    const purpose = line.match(/^-\s*(用途|purpose)\s*[:：]\s*(.*)$/i)
    if (purpose) cur.purpose = purpose[2].trim()
  }
  if (cur) tools.push(cur)
  return tools.filter((t) => t.name && !t.name.includes('工具名') && t.name !== '工具与产物索引')
}

export function readProject () {
  const dir = projectDir()
  const memoryText = readText(path.join(dir, 'MEMORY.md'))
  const tasksText = readText(path.join(dir, 'tasks.yaml'))
  const toolsText = readText(path.join(dir, 'tools.md'))
  const initialized = Boolean(memoryText || tasksText)
  const memory = parseMemory(memoryText)
  const tasks = parseTasks(tasksText)
  const updateMatch = memoryText.match(/最后更新\s*[:：]\s*(.*)/)
  const updatedAt = updateMatch ? updateMatch[1].trim() : ''
  const activeMemories = [
    ...memory.constraint,
    ...memory.preference,
    ...memory.fact,
    ...memory.decision,
    ...memory.lesson,
  ].filter((entry) => entry.status === 'active')

  return {
    dir,
    initialized,
    memory,
    tasks,
    tools: parseTools(toolsText),
    updatedAt,
    hashes: {
      memory: hashText(memoryText),
      tasks: hashText(tasksText),
    },
    counts: {
      tasks: activeTasks(tasks).length,
      memories: activeMemories.length,
      tools: parseTools(toolsText).length,
    },
  }
}

export function readSettings () {
  const file = path.join(projectDir(), 'settings.json')
  const defaults = { version: 2, autoInject: true, autoExtract: false, extractEveryTurns: 6 }
  if (!fileExists(file)) return { ...defaults, corrupt: false, exists: false }
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    const interval = Number(parsed?.extractEveryTurns)
    return {
      version: Number(parsed?.version) || 1,
      autoInject: parsed?.autoInject !== false,
      autoExtract: parsed?.autoExtract === true,
      extractEveryTurns: Number.isFinite(interval) ? Math.min(20, Math.max(2, Math.round(interval))) : 6,
      corrupt: false,
      exists: true,
    }
  } catch {
    return { version: 0, autoInject: false, autoExtract: false, extractEveryTurns: 6, corrupt: true, exists: true }
  }
}

export function readAutoInject () {
  return readSettings().autoInject
}

export function readAutoExtract () {
  return readSettings().autoExtract
}

export function readSettingsFile () {
  try {
    return JSON.parse(fs.readFileSync(path.join(projectDir(), 'settings.json'), 'utf8'))
  } catch {
    return {}
  }
}

export function writeSettings (next) {
  const current = readSettingsFile()
  const merged = {
    ...current,
    version: 2,
    autoInject: next.autoInject ?? (current.autoInject !== false),
    autoExtract: next.autoExtract ?? (current.autoExtract === true),
    extractEveryTurns: next.extractEveryTurns ?? current.extractEveryTurns ?? 6,
    ...next,
    updatedAt: new Date().toISOString(),
  }
  atomicWrite(path.join(projectDir(), 'settings.json'), `${JSON.stringify(merged, null, 2)}\n`)
  return merged
}

export function allMemoryIds (text) {
  const ids = new Set()
  const maxima = new Map()
  for (const match of String(text ?? '').matchAll(/\[([A-Z])-(\d+)\]/g)) {
    ids.add(`${match[1]}-${match[2]}`)
    const n = Number(match[2])
    if (!maxima.has(match[1]) || n > maxima.get(match[1])) maxima.set(match[1], n)
  }
  return { ids, maxima }
}

export function nextMemoryId (text, prefix) {
  const { maxima } = allMemoryIds(text)
  return `${prefix}-${String((maxima.get(prefix) || 0) + 1).padStart(3, '0')}`
}

function snapshotStamp (date = new Date()) {
  return date.toISOString().replace(/[:.]/g, '-')
}

function copyMemoryFiles (dir, target) {
  fs.mkdirSync(target, { recursive: true })
  const copied = []
  for (const file of MEMORY_FILES) {
    const src = path.join(dir, file)
    if (fileExists(src)) {
      fs.copyFileSync(src, path.join(target, file))
      copied.push(file)
    }
  }
  return copied
}

/** Copy the memory documents before a write. Raw archives are never included. */
export function snapshotProject (reason = 'update', date = new Date()) {
  const dir = projectDir()
  ensureDirs(dir)
  const safe = String(reason).replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 32) || 'update'
  let name = `${snapshotStamp(date)}-${safe}`
  let target = path.join(dir, 'snapshots', name)
  let n = 1
  while (fileExists(target)) {
    name = `${snapshotStamp(date)}-${safe}-${n++}`
    target = path.join(dir, 'snapshots', name)
  }
  const files = copyMemoryFiles(dir, target)
  const manifest = { version: 1, createdAt: date.toISOString(), reason: String(reason), files }
  fs.writeFileSync(path.join(target, 'snapshot.json'), `${JSON.stringify(manifest, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
  return { name, dir: target, files, reason }
}

export function listSnapshots () {
  const dir = path.join(projectDir(), 'snapshots')
  try {
    return fs.readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort((a, b) => b.localeCompare(a))
  } catch {
    return []
  }
}

export function latestSnapshot () {
  const names = listSnapshots()
  return names.length ? names[0] : null
}

/**
 * Restore the newest snapshot. The current documents are first copied to a
 * hidden safety folder so the rollback itself can be inspected or undone.
 */
export function rollbackLatestSnapshot () {
  const dir = projectDir()
  const snaps = listSnapshots()
  if (!snaps.length) return null
  const name = snaps[0]
  const snapDir = path.join(dir, 'snapshots', name)
  ensureDirs(dir)
  const safety = path.join(dir, 'snapshots', `.before-rollback-${snapshotStamp()}`)
  copyMemoryFiles(dir, safety)
  const restored = []
  for (const file of MEMORY_FILES) {
    const src = path.join(snapDir, file)
    if (!fileExists(src)) continue
    const content = fs.readFileSync(src, 'utf8')
    atomicWrite(path.join(dir, file), content)
    restored.push(file)
  }
  return { name, restored, safety: path.basename(safety) }
}

export function readJsonFile (file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

export function estimateTokens (text) {
  const value = String(text ?? '')
  const han = (value.match(/[\u3400-\u9fff]/g) || []).length
  return Math.ceil(han + (value.length - han) / 4)
}
