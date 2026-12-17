import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'memory-guard-dsh-import-'))
process.env.DSH_HOME = home
process.env.MEMORY_GUARD_PROJECT = 'import-test'

const { projectDir, readSettings } = await import('../lib/store.js')
const { createMemoryGuardWeb } = await import('../lib/web.js')

const dir = projectDir()

const MEMORY_A = `# MEMORY（长期记忆）

## 目标

- [G-001] 从手机导入

## 稳定事实

- [F-001] 手机里的测试事实
`

const TASKS_A = `version: 1
tasks:
  - id: T-001
    title: 手机里的任务
    status: doing
    next: 导入到电脑
    blockers: []
`

const TOOLS_A = '# 工具与产物索引\n'

const MEMORY_B = `# MEMORY（长期记忆）

## 稳定事实

- [F-002] 电脑里已有的记忆
`

const TASKS_B = `version: 1
tasks: []
`

const TOOLS_B = '# 工具与产物索引\n\n- 测试工具\n'

const PACKAGE_A = {
  kind: 'memory-guard-export',
  version: 1,
  files: {
    'MEMORY.md': MEMORY_A,
    'tasks.yaml': TASKS_A,
    'tools.md': TOOLS_A,
  },
  settings: { autoInject: false, autoExtract: true, extractEveryTurns: 8 },
  lastInjection: {
    version: 1,
    at: '2026-12-17T10:00:00.000Z',
    query: '测试',
    chars: 4,
    tokens: 2,
    truncated: false,
    included: { goals: 0, constraints: 0, tasks: 0, recalled: ['F-001'], questions: [], taskIds: [] },
    text: '[记忆包]',
  },
  lastExtraction: {
    at: '2026-12-17T10:01:00.000Z',
    status: 'success',
    reason: '测试',
    added: [{ id: 'F-001' }],
    updatedTasks: [],
    skipped: [],
  },
}

function resetProject () {
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(path.join(dir, 'raw'), { recursive: true })
  fs.writeFileSync(path.join(dir, 'raw', 'keep.md'), 'raw 原文\n', 'utf8')
}

function writeProject (memory = MEMORY_B, tasks = TASKS_B, tools = TOOLS_B) {
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), memory, 'utf8')
  fs.writeFileSync(path.join(dir, 'tasks.yaml'), tasks, 'utf8')
  fs.writeFileSync(path.join(dir, 'tools.md'), tools, 'utf8')
}

function route (api, pathName) {
  return api.routes.find((item) => item.path === pathName)
}

function requestAction (api, body) {
  return new Promise((resolve, reject) => {
    const text = JSON.stringify(body)
    const req = Readable.from([Buffer.from(text)])
    req.method = 'POST'
    req.headers = {
      'content-type': 'application/json',
      'content-length': String(Buffer.byteLength(text)),
    }
    const response = {
      statusCode: 200,
      headers: {},
      setHeader (key, value) {
        this.headers[key.toLowerCase()] = value
      },
      end (payload) {
        const bodyText = payload || ''
        resolve({
          status: this.statusCode,
          text: async () => bodyText,
          json: async () => JSON.parse(bodyText),
        })
      },
    }
    Promise.resolve(route(api, '/memory-guard/action').handler(req, response)).catch(reject)
  })
}

async function requestState (api) {
  const response = await route(api, '/memory-guard/state')
    .resource(new Request('http://memory-guard.local/memory-guard/state'))
  return { status: response.status, body: await response.json() }
}

async function requestExport (api) {
  const response = await route(api, '/memory-guard/export')
    .resource(new Request('http://memory-guard.local/memory-guard/export'))
  return { status: response.status, body: await response.json() }
}

test('从空项目导入手机记忆包，保留 raw 原文', async () => {
  resetProject()
  const api = createMemoryGuardWeb({ token: 'test-token' })
  const response = await requestAction(api, {
    action: 'import',
    token: 'test-token',
    confirm: true,
    package: PACKAGE_A,
  })
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.ok, true)
  assert.equal(body.state.project.memory.fact[0].text, '手机里的测试事实')
  assert.equal(body.state.project.tasks[0].title, '手机里的任务')
  assert.equal(body.state.project.tools.length, 0)
  assert.equal(body.state.project.initialized, true)
  assert.equal(body.state.settings.autoInject, false)
  assert.equal(body.state.settings.autoExtract, true)
  assert.equal(body.state.settings.extractEveryTurns, 8)
  assert.equal(body.state.injection.text, '[记忆包]')
  assert.equal(body.state.extraction.status, 'success')
  assert.equal(body.state.snapshots.length, 0)
  assert.equal(fs.readFileSync(path.join(dir, 'raw', 'keep.md'), 'utf8'), 'raw 原文\n')
  assert.equal(readSettings().autoExtract, true)
})

test('导出接口返回当前记忆、设置和最近记录，不包含 raw', async () => {
  resetProject()
  writeProject()
  fs.writeFileSync(path.join(dir, 'last-injection.json'), JSON.stringify({
    version: 1,
    at: '2026-12-17T11:00:00.000Z',
    query: '导出测试',
    chars: 6,
    tokens: 3,
    included: { goals: 0, constraints: 0, tasks: 0, recalled: [], questions: [], taskIds: [] },
    text: '导出记忆包',
  }), 'utf8')
  fs.writeFileSync(path.join(dir, 'last-extraction.json'), JSON.stringify({
    at: '2026-12-17T11:01:00.000Z',
    status: 'nochange',
    reason: '测试',
  }), 'utf8')

  const api = createMemoryGuardWeb({ token: 'test-token' })
  const { status, body } = await requestExport(api)
  assert.equal(status, 200)
  assert.equal(body.ok, true)
  assert.equal(body.export.kind, 'memory-guard-export')
  assert.equal(body.export.version, 1)
  assert.equal(body.export.files['MEMORY.md'], MEMORY_B)
  assert.equal(body.export.files['tasks.yaml'], TASKS_B)
  assert.equal(body.export.files['tools.md'], TOOLS_B)
  assert.deepEqual(Object.keys(body.export.files), ['MEMORY.md', 'tasks.yaml', 'tools.md'])
  assert.equal(body.export.lastInjection.text, '导出记忆包')
  assert.equal(body.export.lastExtraction.status, 'nochange')
  assert.equal(body.export.settings.autoInject, true)
  assert.equal(route(api, '/memory-guard/export').auth, 'required')
  assert.equal(route(api, '/memory-guard/export').resource !== undefined, true)
})

test('已有记忆时导入先保存快照，回滚可恢复原记忆', async () => {
  resetProject()
  writeProject()
  const api = createMemoryGuardWeb({ token: 'test-token' })
  let response = await requestAction(api, {
    action: 'import',
    token: 'test-token',
    confirm: true,
    package: PACKAGE_A,
  })
  assert.equal(response.status, 200)
  let body = await response.json()
  assert.equal(body.state.snapshots.length, 1)
  assert.equal(body.state.snapshots[0].reason, 'import')
  assert.deepEqual(body.state.snapshots[0].files, ['MEMORY.md', 'tasks.yaml', 'tools.md'])
  assert.equal(body.state.project.memory.fact[0].id, 'F-001')

  response = await requestAction(api, {
    action: 'rollback',
    token: 'test-token',
    confirm: true,
    snapshot: body.state.snapshots[0].name,
  })
  assert.equal(response.status, 200)
  body = await response.json()
  assert.equal(body.state.project.memory.fact[0].id, 'F-002')
  assert.equal(body.state.project.memory.fact[0].text, '电脑里已有的记忆')
})

test('导入必须确认，格式错误不会改动记忆', async () => {
  resetProject()
  writeProject()
  const api = createMemoryGuardWeb({ token: 'test-token' })

  let response = await requestAction(api, {
    action: 'import',
    token: 'test-token',
    package: PACKAGE_A,
  })
  assert.equal(response.status, 400)
  assert.equal((await response.json()).code, 'confirm-required')

  response = await requestAction(api, {
    action: 'import',
    token: 'test-token',
    confirm: true,
    package: { ...PACKAGE_A, kind: 'something-else' },
  })
  assert.equal(response.status, 400)
  assert.equal((await response.json()).code, 'import-invalid')

  response = await requestAction(api, {
    action: 'import',
    token: 'test-token',
    confirm: true,
    package: { ...PACKAGE_A, files: { 'MEMORY.md': MEMORY_A, 'tasks.yaml': TASKS_A } },
  })
  assert.equal(response.status, 400)
  assert.equal((await response.json()).code, 'import-invalid')

  const { body } = await requestState(api)
  assert.equal(body.state.project.memory.fact[0].id, 'F-002')
  assert.equal(fs.readFileSync(path.join(dir, 'MEMORY.md'), 'utf8'), MEMORY_B)
})
