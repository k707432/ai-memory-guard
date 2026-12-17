import crypto from 'node:crypto'
import path from 'node:path'
import {
  MEMORY_FILES,
  atomicWrite,
  ensureDirs,
  fileExists,
  latestSnapshot,
  listSnapshots,
  projectDir,
  readJsonFile,
  readProject,
  readText,
  readSettings,
  rollbackLatestSnapshot,
  snapshotProject,
  writeSettings,
} from './store.js'
import { DEFAULT_MEMORY, DEFAULT_TASKS, DEFAULT_TOOLS } from './defaults.js'

const DEFAULT_FILES = {
  'MEMORY.md': DEFAULT_MEMORY,
  'tasks.yaml': DEFAULT_TASKS,
  'tools.md': DEFAULT_TOOLS,
}

export const EXPORT_KIND = 'memory-guard-export'
export const EXPORT_VERSION = 1
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024

export class WebActionError extends Error {
  constructor (message, status = 400, code = 'invalid-request') {
    super(message)
    this.name = 'WebActionError'
    this.status = status
    this.code = code
  }
}

function json (body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

function sendJson (res, body, status = 200) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(body))
}

function tokenMatches (given, expected) {
  if (typeof given !== 'string') return false
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

function snapshotList (names) {
  const dir = projectDir()
  return names.map((name) => {
    const record = readJsonFile(path.join(dir, 'snapshots', name, 'snapshot.json'))
    return {
      name,
      reason: record?.reason || '',
      createdAt: record?.createdAt || '',
      files: Array.isArray(record?.files) ? record.files : [],
    }
  })
}

/** Read everything the Web panel needs from the Memory Guard project directory. */
export function buildWebState (token) {
  const settings = readSettings()
  const project = readProject()
  const snapshotNames = listSnapshots()
  const memoryText = readText(path.join(project.dir, 'MEMORY.md'))
  const tasksText = readText(path.join(project.dir, 'tasks.yaml'))
  const toolsText = readText(path.join(project.dir, 'tools.md'))
  return {
    version: 1,
    at: new Date().toISOString(),
    token,
    settings,
    project: {
      dir: project.dir,
      initialized: project.initialized,
      updatedAt: project.updatedAt,
      counts: project.counts,
      memory: project.memory,
      tasks: project.tasks,
      tools: project.tools,
      files: {
        memory: fileExists(path.join(project.dir, 'MEMORY.md')),
        tasks: fileExists(path.join(project.dir, 'tasks.yaml')),
        tools: fileExists(path.join(project.dir, 'tools.md')),
      },
      blank: {
        memory: memoryText.trim() === '',
        tasks: tasksText.trim() === '',
        tools: toolsText.trim() === '',
      },
    },
    injection: readJsonFile(path.join(project.dir, 'last-injection.json')),
    extraction: readJsonFile(path.join(project.dir, 'last-extraction.json')),
    snapshots: snapshotList(snapshotNames.slice(0, 8)),
    snapshotTotal: snapshotNames.length,
  }
}

function initializeMemory () {
  const dir = projectDir()
  ensureDirs(dir)
  let created = false
  for (const file of MEMORY_FILES) {
    const target = path.join(dir, file)
    if (fileExists(target) && readText(target).trim() !== '') continue
    atomicWrite(target, DEFAULT_FILES[file])
    created = true
  }
  return created
}

function clearMemory () {
  // Snapshot first: if the snapshot fails, the memory files are untouched.
  snapshotProject('clear-web')
  const dir = projectDir()
  ensureDirs(dir)
  for (const file of MEMORY_FILES) {
    atomicWrite(path.join(dir, file), DEFAULT_FILES[file])
  }
}

function isPlainObject (value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function normalizeIncluded (value) {
  const included = isPlainObject(value) ? value : {}
  const number = (item) => Number.isFinite(Number(item)) ? Number(item) : 0
  const ids = (item) => Array.isArray(item) ? item.filter((id) => typeof id === 'string') : []
  return {
    goals: number(included.goals),
    constraints: number(included.constraints),
    tasks: number(included.tasks),
    recalled: ids(included.recalled),
    questions: ids(included.questions),
    taskIds: ids(included.taskIds),
  }
}

function normalizeInjection (value) {
  if (!isPlainObject(value) || typeof value.text !== 'string' || value.text === '') return null
  return {
    version: Number(value.version) || 1,
    at: typeof value.at === 'string' ? value.at : '',
    sessionId: typeof value.sessionId === 'string' ? value.sessionId : null,
    turn: Number.isFinite(Number(value.turn)) ? Number(value.turn) : null,
    query: typeof value.query === 'string' ? value.query : '',
    chars: Number.isFinite(Number(value.chars)) ? Number(value.chars) : value.text.length,
    tokens: Number.isFinite(Number(value.tokens)) ? Number(value.tokens) : 0,
    truncated: value.truncated === true,
    included: normalizeIncluded(value.included),
    text: value.text,
  }
}

function normalizeSettings (value) {
  if (value === undefined) return null
  if (!isPlainObject(value)) {
    throw new WebActionError('导入包的 settings 不是对象', 400, 'import-invalid')
  }
  const settings = {}
  if (value.autoInject !== undefined) {
    if (typeof value.autoInject !== 'boolean') {
      throw new WebActionError('导入包的 autoInject 不是布尔值', 400, 'import-invalid')
    }
    settings.autoInject = value.autoInject
  }
  if (value.autoExtract !== undefined) {
    if (typeof value.autoExtract !== 'boolean') {
      throw new WebActionError('导入包的 autoExtract 不是布尔值', 400, 'import-invalid')
    }
    settings.autoExtract = value.autoExtract
  }
  if (value.extractEveryTurns !== undefined) {
    const turns = Number(value.extractEveryTurns)
    if (!Number.isFinite(turns)) {
      throw new WebActionError('导入包的 extractEveryTurns 不是数字', 400, 'import-invalid')
    }
    settings.extractEveryTurns = Math.min(20, Math.max(2, Math.round(turns)))
  }
  return settings
}

function parseImportPackage (input) {
  if (!isPlainObject(input)) {
    throw new WebActionError('导入内容不是 JSON 对象', 400, 'import-invalid')
  }
  if (input.kind != null && input.kind !== EXPORT_KIND) {
    throw new WebActionError('这不是 Memory Guard 导出包', 400, 'import-invalid')
  }
  const files = input.files
  if (!isPlainObject(files)) {
    throw new WebActionError('导入包缺少 files', 400, 'import-invalid')
  }
  const memory = files['MEMORY.md']
  const tasks = files['tasks.yaml']
  const tools = files['tools.md']
  if (typeof memory !== 'string' || typeof tasks !== 'string' || typeof tools !== 'string') {
    throw new WebActionError('导入包缺少完整的 MEMORY.md、tasks.yaml 或 tools.md', 400, 'import-invalid')
  }
  if (memory.length + tasks.length + tools.length > MAX_IMPORT_BYTES) {
    throw new WebActionError('导入包太大，最大 2MB', 413, 'import-too-large')
  }

  const hasInjection = Object.prototype.hasOwnProperty.call(input, 'lastInjection')
  const hasExtraction = Object.prototype.hasOwnProperty.call(input, 'lastExtraction')
  let lastInjection
  if (hasInjection && input.lastInjection !== null && input.lastInjection !== undefined) {
    lastInjection = normalizeInjection(input.lastInjection)
    if (!lastInjection) {
      throw new WebActionError('导入包的注入记录格式不正确', 400, 'import-invalid')
    }
  }
  let lastExtraction = null
  if (hasExtraction && input.lastExtraction !== null && input.lastExtraction !== undefined) {
    if (!isPlainObject(input.lastExtraction) || JSON.stringify(input.lastExtraction).length > 200 * 1024) {
      throw new WebActionError('导入包的整理记录格式不正确', 400, 'import-invalid')
    }
    lastExtraction = input.lastExtraction
  }

  return {
    files: {
      'MEMORY.md': memory,
      'tasks.yaml': tasks,
      'tools.md': tools,
    },
    settings: normalizeSettings(input.settings),
    hasInjection,
    lastInjection: lastInjection || null,
    hasExtraction,
    lastExtraction,
  }
}

export function buildExportPackage () {
  const project = readProject()
  const settings = readSettings()
  return {
    kind: EXPORT_KIND,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    source: 'memory-guard-dsh',
    files: {
      'MEMORY.md': readText(path.join(project.dir, 'MEMORY.md')),
      'tasks.yaml': readText(path.join(project.dir, 'tasks.yaml')),
      'tools.md': readText(path.join(project.dir, 'tools.md')),
    },
    settings: {
      autoInject: settings.autoInject,
      autoExtract: settings.autoExtract,
      extractEveryTurns: settings.extractEveryTurns,
    },
    lastInjection: readJsonFile(path.join(project.dir, 'last-injection.json')),
    lastExtraction: readJsonFile(path.join(project.dir, 'last-extraction.json')),
  }
}

function importMemory (input) {
  const data = parseImportPackage(input)
  const dir = projectDir()
  ensureDirs(dir)
  const hasCurrent = MEMORY_FILES.some((file) => readText(path.join(dir, file)).trim() !== '')
  if (hasCurrent) snapshotProject('import')

  for (const file of MEMORY_FILES) {
    atomicWrite(path.join(dir, file), data.files[file])
  }
  if (data.settings && Object.keys(data.settings).length) {
    writeSettings(data.settings)
  }
  if (data.hasInjection) {
    atomicWrite(
      path.join(dir, 'last-injection.json'),
      data.lastInjection ? `${JSON.stringify(data.lastInjection, null, 2)}\n` : 'null\n',
    )
  }
  if (data.hasExtraction) {
    atomicWrite(
      path.join(dir, 'last-extraction.json'),
      data.lastExtraction ? `${JSON.stringify(data.lastExtraction, null, 2)}\n` : 'null\n',
    )
  }
}

/**
 * Execute one Web-panel operation. The caller must already have verified the
 * session; this only checks the per-plugin action token and the operation's
 * confirmation fields.
 */
export function runWebAction (payload, expectedToken) {
  if (!tokenMatches(payload?.token, expectedToken)) {
    throw new WebActionError('页面已过期，请刷新后再试', 403, 'expired-token')
  }
  const action = typeof payload?.action === 'string' ? payload.action : ''

  switch (action) {
    case 'toggle-inject': {
      const settings = readSettings()
      writeSettings({ autoInject: !settings.autoInject })
      break
    }
    case 'toggle-extract': {
      const settings = readSettings()
      writeSettings({ autoExtract: !settings.autoExtract })
      break
    }
    case 'init': {
      initializeMemory()
      break
    }
    case 'clear': {
      if (payload?.confirm !== true) {
        throw new WebActionError('清空记忆需要确认', 400, 'confirm-required')
      }
      clearMemory()
      break
    }
    case 'rollback': {
      if (payload?.confirm !== true) {
        throw new WebActionError('回滚需要确认', 400, 'confirm-required')
      }
      const latest = latestSnapshot()
      if (!latest) {
        throw new WebActionError('还没有可回滚的快照', 409, 'no-snapshot')
      }
      if (typeof payload?.snapshot !== 'string' || !payload.snapshot) {
        throw new WebActionError('缺少要回滚的快照名称', 400, 'snapshot-required')
      }
      if (payload.snapshot !== latest) {
        throw new WebActionError('快照已变化，请刷新面板后再试', 409, 'snapshot-changed')
      }
      const result = rollbackLatestSnapshot()
      if (!result) {
        throw new WebActionError('回滚失败，没有可恢复的快照', 409, 'no-snapshot')
      }
      break
    }
    case 'import': {
      if (payload?.confirm !== true) {
        throw new WebActionError('导入记忆需要确认', 400, 'confirm-required')
      }
      importMemory(payload?.package)
      break
    }
    default:
      throw new WebActionError('不支持的操作', 400, 'invalid-action')
  }
}

function readNodePayload (req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    if (req.method !== 'POST') {
      reject(new WebActionError('只支持 POST', 405, 'method-not-allowed'))
      return
    }
    const declared = Number(req.headers['content-length'] || 0)
    if (declared > limit) {
      reject(new WebActionError('请求内容过大', 413, 'payload-too-large'))
      return
    }
    let size = 0
    let settled = false
    const chunks = []
    const fail = (error) => {
      if (settled) return
      settled = true
      reject(error)
    }
    const onData = (chunk) => {
      if (settled) return
      size += chunk.length
      if (size > limit) {
        settled = true
        req.removeListener('data', onData)
        req.resume()
        reject(new WebActionError('请求内容过大', 413, 'payload-too-large'))
        return
      }
      chunks.push(chunk)
    }
    req.on('data', onData)
    req.on('end', () => {
      if (settled) return
      settled = true
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        reject(new WebActionError('请求格式不正确', 400, 'invalid-json'))
      }
    })
    req.on('error', fail)
    req.on('aborted', () => fail(new WebActionError('请求已取消', 400, 'request-aborted')))
  })
}

function actionError (error) {
  if (error instanceof WebActionError) {
    return {
      status: error.status,
      body: { ok: false, error: error.message, code: error.code },
    }
  }
  return {
    status: 500,
    body: { ok: false, error: '操作失败', code: 'internal-error' },
  }
}

/**
 * Build the authenticated Web routes. The host grant is checked by webServer;
 * the returned state carries a per-instance token for state-changing actions.
 */
export function createMemoryGuardWeb (options = {}) {
  const token = options.token || crypto.randomBytes(24).toString('base64url')

  const stateResource = async (request) => {
    if (request.method !== 'GET') return json({ ok: false, error: 'Method not allowed' }, 405)
    try {
      return json({ ok: true, state: buildWebState(token) })
    } catch {
      return json({ ok: false, error: '操作失败', code: 'internal-error' }, 500)
    }
  }

  const actionHandler = async (req, res) => {
    try {
      const payload = await readNodePayload(req, 3 * 1024 * 1024)
      runWebAction(payload, token)
      sendJson(res, { ok: true, state: buildWebState(token) })
    } catch (error) {
      const failure = actionError(error)
      sendJson(res, failure.body, failure.status)
    }
  }

  const exportResource = async (request) => {
    if (request.method !== 'GET') return json({ ok: false, error: 'Method not allowed' }, 405)
    try {
      return json({ ok: true, export: buildExportPackage() })
    } catch {
      return json({ ok: false, error: '操作失败', code: 'internal-error' }, 500)
    }
  }

  return {
    token,
    routes: [
      {
        kind: 'exact',
        path: '/memory-guard/state',
        auth: 'required',
        resource: stateResource,
      },
      {
        kind: 'exact',
        path: '/memory-guard/action',
        auth: 'required',
        handler: actionHandler,
      },
      {
        kind: 'exact',
        path: '/memory-guard/export',
        auth: 'required',
        resource: exportResource,
      },
    ],
  }
}
