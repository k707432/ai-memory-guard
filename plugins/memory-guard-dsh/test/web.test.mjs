import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'memory-guard-dsh-'))
process.env.DSH_HOME = home
process.env.MEMORY_GUARD_PROJECT = 'web-test'

const { projectDir, readSettings } = await import('../lib/store.js')
const { createMemoryGuardWeb } = await import('../lib/web.js')

const dir = projectDir()
fs.mkdirSync(dir, { recursive: true })

const MEMORY = `# MEMORY（长期记忆）

## 目标

- [G-001] 测试电脑版面板

## 必须遵守的约束（Must）

- [C-001] 不要自动发布

## 关键决策

- [D-001] 先做只读面板
`

const TASKS = `version: 1
tasks:
  - id: T-001
    title: 测试任务
    status: doing
    next: 打开面板
    blockers: []
`

function writeProject () {
  fs.mkdirSync(dir, { recursive: true })
  fs.mkdirSync(path.join(dir, 'raw'), { recursive: true })
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), MEMORY, 'utf8')
  fs.writeFileSync(path.join(dir, 'tasks.yaml'), TASKS, 'utf8')
  fs.writeFileSync(path.join(dir, 'tools.md'), '# 工具与产物索引\n', 'utf8')
  fs.writeFileSync(path.join(dir, 'raw', '2026-12-17.md'), 'raw 原文\n', 'utf8')
}

function requestState (api, method = 'GET') {
  return api.routes[0].resource(new Request('http://memory-guard.local/memory-guard/state', { method }))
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
    Promise.resolve(api.routes[1].handler(req, response)).catch(reject)
  })
}

test('状态接口返回记忆、任务、注入和空记录', async () => {
  writeProject()
  const api = createMemoryGuardWeb({ token: 'test-token' })
  const response = await requestState(api)
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.ok, true)
  assert.equal(body.state.token, 'test-token')
  assert.equal(body.state.settings.autoInject, true)
  assert.equal(body.state.settings.autoExtract, false)
  assert.equal(body.state.project.initialized, true)
  assert.equal(body.state.project.memory.goal[0].id, 'G-001')
  assert.equal(body.state.project.tasks[0].id, 'T-001')
  assert.equal(body.state.injection, null)
  assert.equal(body.state.extraction, null)
  assert.equal(body.state.snapshots.length, 0)
  assert.equal(body.state.snapshotTotal, 0)
  assert.deepEqual(body.state.project.files, { memory: true, tasks: true, tools: true })
  assert.deepEqual(body.state.project.blank, { memory: false, tasks: false, tools: false })
  assert.equal(api.routes[0].auth, 'required')
  assert.equal(api.routes[1].auth, 'required')
  assert.equal(typeof api.routes[0].resource, 'function')
  assert.equal(typeof api.routes[1].handler, 'function')
  assert.equal(api.routes[1].resource, undefined)
})

test('状态接口只接受 GET', async () => {
  const api = createMemoryGuardWeb({ token: 'test-token' })
  const response = await requestState(api, 'POST')
  assert.equal(response.status, 405)
})

test('注入、整理记录和快照元数据从记忆目录读取', async () => {
  writeProject()
  fs.writeFileSync(path.join(dir, 'last-injection.json'), JSON.stringify({
    version: 1,
    at: '2026-12-17T10:00:00.000Z',
    query: '测试',
    chars: 12,
    tokens: 6,
    included: {},
    text: '记忆包测试',
  }), 'utf8')
  fs.writeFileSync(path.join(dir, 'last-extraction.json'), JSON.stringify({
    at: '2026-12-17T10:01:00.000Z',
    status: 'success',
    reason: 'test',
  }), 'utf8')
  const api = createMemoryGuardWeb({ token: 'test-token' })
  let response = await requestState(api)
  let body = await response.json()
  assert.equal(body.state.injection.text, '记忆包测试')
  assert.equal(body.state.injection.query, '测试')
  assert.equal(body.state.extraction.status, 'success')

  response = await requestAction(api, { action: 'clear', token: 'test-token', confirm: true })
  body = await response.json()
  assert.equal(body.state.snapshots[0].reason, 'clear-web')
  assert.ok(body.state.snapshots[0].createdAt)
  assert.deepEqual(body.state.snapshots[0].files, ['MEMORY.md', 'tasks.yaml', 'tools.md'])
  fs.rmSync(path.join(dir, 'snapshots'), { recursive: true, force: true })
  fs.rmSync(path.join(dir, 'last-injection.json'), { force: true })
  fs.rmSync(path.join(dir, 'last-extraction.json'), { force: true })
})

test('动作接口校验令牌和确认字段', async () => {
  writeProject()
  const api = createMemoryGuardWeb({ token: 'test-token' })
  let response = await requestAction(api, { action: 'toggle-inject', token: 'wrong' })
  assert.equal(response.status, 403)
  assert.deepEqual(await response.json(), {
    ok: false,
    error: '页面已过期，请刷新后再试',
    code: 'expired-token',
  })

  response = await requestAction(api, { action: 'toggle-inject', token: 'test-token' })
  assert.equal(response.status, 200)
  assert.equal((await response.json()).state.settings.autoInject, false)
  assert.equal(readSettings().autoInject, false)

  response = await requestAction(api, { action: 'clear', token: 'test-token' })
  assert.equal(response.status, 400)
  assert.match(readFile('MEMORY.md'), /测试电脑版面板/)

  response = await requestAction(api, { action: 'rollback', token: 'test-token', confirm: true, snapshot: 'no-such-snapshot' })
  assert.equal(response.status, 409)
})

test('切换自动整理状态', async () => {
  writeProject()
  const api = createMemoryGuardWeb({ token: 'test-token' })
  const response = await requestAction(api, { action: 'toggle-extract', token: 'test-token' })
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.state.settings.autoExtract, true)
  assert.equal(readSettings().autoExtract, true)
})

test('清空前保存快照，保留 raw，回滚恢复原文', async () => {
  writeProject()
  const api = createMemoryGuardWeb({ token: 'test-token' })
  let response = await requestAction(api, { action: 'clear', token: 'test-token', confirm: true })
  assert.equal(response.status, 200)
  let body = await response.json()
  assert.equal(body.ok, true)
  assert.equal(body.state.snapshots.length, 1)
  assert.equal(body.state.snapshotTotal, 1)
  assert.match(readFile('MEMORY.md'), /# MEMORY（长期记忆）/)
  assert.doesNotMatch(readFile('MEMORY.md'), /测试电脑版面板/)
  assert.equal(readFile('raw/2026-12-17.md'), 'raw 原文\n')

  const snapshot = body.state.snapshots[0].name
  response = await requestAction(api, {
    action: 'rollback',
    token: 'test-token',
    confirm: true,
    snapshot,
  })
  assert.equal(response.status, 200)
  body = await response.json()
  assert.equal(body.ok, true)
  assert.match(readFile('MEMORY.md'), /测试电脑版面板/)
  assert.equal(readFile('raw/2026-12-17.md'), 'raw 原文\n')
})

test('初始化创建缺失的记忆文件', async () => {
  const previous = process.env.MEMORY_GUARD_PROJECT
  process.env.MEMORY_GUARD_PROJECT = 'web-init-test'
  const initDir = projectDir()
  fs.rmSync(initDir, { recursive: true, force: true })
  const api = createMemoryGuardWeb({ token: 'test-token' })
  let response = await requestState(api)
  let body = await response.json()
  assert.equal(body.state.project.initialized, false)

  response = await requestAction(api, { action: 'init', token: 'test-token' })
  assert.equal(response.status, 200)
  body = await response.json()
  assert.equal(body.state.project.initialized, true)
  assert.ok(fs.existsSync(path.join(initDir, 'MEMORY.md')))
  assert.ok(fs.existsSync(path.join(initDir, 'tasks.yaml')))
  assert.ok(fs.existsSync(path.join(initDir, 'tools.md')))
  process.env.MEMORY_GUARD_PROJECT = previous
})

test('初始化只补齐缺失或空白文件，不覆盖已有内容', async () => {
  const previous = process.env.MEMORY_GUARD_PROJECT
  process.env.MEMORY_GUARD_PROJECT = 'web-partial-test'
  const partialDir = projectDir()
  fs.rmSync(partialDir, { recursive: true, force: true })
  fs.mkdirSync(partialDir, { recursive: true })
  fs.writeFileSync(path.join(partialDir, 'MEMORY.md'), MEMORY, 'utf8')
  fs.writeFileSync(path.join(partialDir, 'tools.md'), '   \n', 'utf8')

  const api = createMemoryGuardWeb({ token: 'test-token' })
  let response = await requestState(api)
  let body = await response.json()
  assert.equal(body.state.project.initialized, true)
  assert.deepEqual(body.state.project.files, { memory: true, tasks: false, tools: true })
  assert.deepEqual(body.state.project.blank, { memory: false, tasks: true, tools: true })

  response = await requestAction(api, { action: 'init', token: 'test-token' })
  assert.equal(response.status, 200)
  body = await response.json()
  assert.equal(body.state.project.files.tasks, true)
  assert.equal(body.state.project.files.tools, true)
  assert.match(fs.readFileSync(path.join(partialDir, 'MEMORY.md'), 'utf8'), /测试电脑版面板/)
  assert.match(fs.readFileSync(path.join(partialDir, 'tasks.yaml'), 'utf8'), /version: 1/)
  assert.match(fs.readFileSync(path.join(partialDir, 'tools.md'), 'utf8'), /# 工具与产物索引/)
  process.env.MEMORY_GUARD_PROJECT = previous
})

test('所有文件都在但有一个空白时仍能报告需要补齐', async () => {
  const previous = process.env.MEMORY_GUARD_PROJECT
  process.env.MEMORY_GUARD_PROJECT = 'web-blank-test'
  const blankDir = projectDir()
  fs.rmSync(blankDir, { recursive: true, force: true })
  fs.mkdirSync(blankDir, { recursive: true })
  fs.writeFileSync(path.join(blankDir, 'MEMORY.md'), MEMORY, 'utf8')
  fs.writeFileSync(path.join(blankDir, 'tasks.yaml'), TASKS, 'utf8')
  fs.writeFileSync(path.join(blankDir, 'tools.md'), '   \n', 'utf8')

  const api = createMemoryGuardWeb({ token: 'test-token' })
  let response = await requestState(api)
  let body = await response.json()
  assert.equal(body.state.project.initialized, true)
  assert.deepEqual(body.state.project.files, { memory: true, tasks: true, tools: true })
  assert.deepEqual(body.state.project.blank, { memory: false, tasks: false, tools: true })

  response = await requestAction(api, { action: 'init', token: 'test-token' })
  assert.equal(response.status, 200)
  body = await response.json()
  assert.equal(body.state.project.blank.tools, false)
  assert.match(fs.readFileSync(path.join(blankDir, 'tools.md'), 'utf8'), /# 工具与产物索引/)
  process.env.MEMORY_GUARD_PROJECT = previous
})

function readFile (name) {
  return fs.readFileSync(path.join(dir, name), 'utf8')
}
