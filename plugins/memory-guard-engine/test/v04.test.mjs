import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test, { after } from 'node:test'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'memory-guard-v04-'))
process.env.DSH_HOME = home
process.env.MEMORY_GUARD_PROJECT = 'v04-test'

const {
  projectDir, parseMemory, parseTasks, readText, readAutoExtract, readSettings, hashText,
  buildAutoContext, buildPacket, resetInjectionRecordSignature, snapshotProject,
} = await import('../lib/memory.js')
const {
  applyExtraction, parseExtractionResponse, runExtractionForTurn, shouldExtract, collectTurnConversation,
} = await import('../lib/extraction.js')
const { apply: applyNative } = await import('../../local-memory-guard/lib/index.js')
const { apply: applyEngine } = await import('../index.js')

const dir = projectDir()
fs.mkdirSync(dir, { recursive: true })

const memoryText = `# MEMORY（长期记忆）

> 最后更新：2026-12-17

## 目标

- [G-001] 测试 v0.4 自动整理

## 必须遵守的约束（Must）

- [C-001] 不要自动发布（来源：测试）

## 偏好与习惯（Should）

- [P-001] 用中文解释 #语言

## 稳定事实

- [F-001] 记忆验证码：MG-2026-1217 #验证
- [F-002] 旧事实：旧值（状态：superseded；superseded_by: F-003）
- [F-003] 新事实：新值（来源：测试）

## 关键决策

- [D-001] 决策：只做本地记忆

## 未解问题

- [Q-001] 许可证未定

## 已解决历史（superseded，不参与自动注入）

- [Q-002] 已解决的历史问题
`

const tasksText = `version: 1
updated_at: "2026-12-17T08:00:00+08:00"
tasks:
  - id: T-001
    title: 实现 v0.4
    goal: 测试
    status: doing
    next: 写测试
    blockers: []
    updated_at: "2026-12-17T08:00:00+08:00"
  - id: T-002
    title: 已完成的旧任务
    status: done
    next: null
    blockers: []
    updated_at: "2026-12-17T08:00:00+08:00"
`

function writeBase () {
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), memoryText, 'utf8')
  fs.writeFileSync(path.join(dir, 'tasks.yaml'), tasksText, 'utf8')
  fs.writeFileSync(path.join(dir, 'tools.md'), '# 工具\n', 'utf8')
  const settings = path.join(dir, 'settings.json')
  if (fs.existsSync(settings)) fs.rmSync(settings)
  const snapshots = path.join(dir, 'snapshots')
  if (fs.existsSync(snapshots)) fs.rmSync(snapshots, { recursive: true, force: true })
  const injection = path.join(dir, 'last-injection.json')
  if (fs.existsSync(injection)) fs.rmSync(injection)
  const extraction = path.join(dir, 'last-extraction.json')
  if (fs.existsSync(extraction)) fs.rmSync(extraction)
  resetInjectionRecordSignature()
}

test('解析 status/tags，并排除 superseded 历史', () => {
  writeBase()
  const memory = parseMemory(memoryText)
  assert.equal(memory.fact.find((x) => x.id === 'F-002').status, 'superseded')
  assert.deepEqual(memory.fact.find((x) => x.id === 'F-001').tags, ['验证'])
  assert.equal(memory.superseded.some((x) => x.id === 'Q-002'), true)
  const packet = buildPacket({ initialized: true, dir, memory, tasks: parseTasks(tasksText) }, { query: '旧事实 旧值' })
  assert.doesNotMatch(packet, /F-002 旧事实/)
  assert.doesNotMatch(packet, /Q-002/)
})

test('按当前问题做关键词/标签检索并记录最近注入', () => {
  writeBase()
  const packet = buildAutoContext({ query: '记忆验证码是什么 #验证', sessionId: 'session-v04', turn: 3 })
  assert.match(packet, /F-001 记忆验证码/)
  const record = JSON.parse(fs.readFileSync(path.join(dir, 'last-injection.json'), 'utf8'))
  assert.equal(record.sessionId, 'session-v04')
  assert.equal(record.turn, 3)
  assert.equal(record.included.recalled.includes('F-001'), true)
  assert.match(record.text, /记忆验证码/)
  assert.equal(record.chars, packet.length)
})

test('记忆包超限时先丢低优先级检索项，保留约束', () => {
  writeBase()
  const big = `${memoryText}\n## 稳定事实补充\n${Array.from({ length: 40 }, (_, i) => `- [F-${String(i + 10).padStart(3, '0')}] 这是一条很长的可检索事实说明，用来测试截断优先级，第 ${i} 条。`).join('\n')}\n`
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), big, 'utf8')
  const packet = buildPacket({ initialized: true, dir, memory: parseMemory(big), tasks: parseTasks(tasksText) }, { query: '测试截断优先级', maxChars: 400 })
  assert.ok(packet.length <= 400)
  assert.match(packet, /C-001 不要自动发布/)
  assert.match(packet, /已截断/)
})

test('抽取响应校验严格，未知任务和非法类型会被丢弃', () => {
  const plan = parseExtractionResponse(`\`\`\`json
  {"facts":[{"type":"preference","text":"以后都用中文","confidence":"high","tags":["语言"],"supersedes":["F-001"]},{"type":"nonsense","text":"不要这个"}],"task_updates":[{"id":"T-001","status":"done","next":null},{"id":"T-999","status":"done"}]}
  \`\`\``)
  assert.equal(plan.error, null)
  assert.equal(plan.facts.length, 1)
  assert.equal(plan.facts[0].type, 'preference')
  assert.deepEqual(plan.facts[0].supersedes, ['F-001'])
  assert.equal(plan.taskUpdates.length, 2)
  assert.equal(parseExtractionResponse('not json').error, 'not json')
})

test('写入新事实、标记 superseded、更新任务并保留快照', () => {
  writeBase()
  const plan = parseExtractionResponse(JSON.stringify({
    facts: [
      { type: 'fact', text: 'v0.4 已实现自动整理', confidence: 'high', tags: ['版本'], supersedes: ['F-003'] },
      { type: 'decision', text: '自动整理默认关闭，由面板开关控制', confidence: 'high', reason: '控制调用成本' },
    ],
    task_updates: [
      { id: 'T-001', status: 'done', next: null, blockers: [] },
      { id: 'T-002', status: 'blocked', next: '等待许可证', blockers: ['许可证未确认'] },
    ],
  }))
  const result = applyExtraction(plan, {
    expected: { memory: hashText(memoryText), tasks: hashText(tasksText) },
    source: '自动整理：test·第 1 轮',
    now: new Date('2026-12-17T09:00:00Z'),
  })
  assert.equal(result.status, 'success')
  assert.equal(result.updatedTasks.includes('T-001'), true)
  const nextMemory = readText(path.join(dir, 'MEMORY.md'))
  const nextTasks = readText(path.join(dir, 'tasks.yaml'))
  assert.match(nextMemory, /\[F-004\] v0\.4 已实现自动整理/)
  assert.match(nextMemory, /F-003\] 新事实：新值.*superseded_by: F-004/)
  assert.match(nextMemory, /\[D-002\] 决策：自动整理默认关闭/)
  assert.match(nextTasks, /status: done/)
  assert.match(nextTasks, /  - id: T-001[\s\S]*next: null/)
  assert.equal(parseTasks(nextTasks).find((t) => t.id === 'T-001').status, 'done')
  assert.deepEqual(parseTasks(nextTasks).find((t) => t.id === 'T-002').blockers, ['许可证未确认'])
  assert.equal(fs.readdirSync(path.join(dir, 'snapshots')).some((name) => name.includes('auto-extract')), true)
})

test('异步整理期间文件被改动时放弃写入', () => {
  writeBase()
  const stale = hashText(memoryText)
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), `${memoryText}\n- [F-099] 并发新条目\n`, 'utf8')
  const plan = parseExtractionResponse('{"facts":[{"type":"fact","text":"不应写入"}],"task_updates":[]}')
  const result = applyExtraction(plan, { expected: { memory: stale, tasks: hashText(tasksText) }, source: 'test' })
  assert.equal(result.status, 'conflict')
  assert.doesNotMatch(readText(path.join(dir, 'MEMORY.md')), /不应写入/)
})

test('密钥不会写入记忆', () => {
  writeBase()
  const plan = parseExtractionResponse(JSON.stringify({
    facts: [{ type: 'fact', text: 'key sk-1234567890abcdefghijklmnop' }], task_updates: [],
  }))
  const result = applyExtraction(plan, { source: 'test' })
  assert.equal(result.status, 'nochange')
  assert.deepEqual(result.skipped, ['secret'])
  assert.doesNotMatch(readText(path.join(dir, 'MEMORY.md')), /sk-123/)
})

test('自动整理触发条件：明确提示或每 N 轮', () => {
  assert.equal(shouldExtract({ turn: 1, query: '继续做 v0.4', everyTurns: 6 }), true)
  assert.equal(shouldExtract({ turn: 3, query: '今天天气不错', everyTurns: 6 }), false)
  assert.equal(shouldExtract({ turn: 6, query: '今天天气不错', everyTurns: 6 }), true)
})

test('回合结束后走模型抽取流程并写入最近整理记录', async () => {
  writeBase()
  const events = [
    { type: 'user/message', data: { turn: 4, source: { kind: 'user' }, content: [{ type: 'text', text: '请记住：以后都用中文，任务 T-001 已经完成。' }] } },
    { type: 'assistant/message', data: { turn: 4, message: { content: [{ type: 'text', text: '好的，已按中文处理。' }] } } },
  ]
  const session = {
    id: 'session-v04-abcdef',
    header: {},
    snapshotEvents: () => events,
    requestHeader: () => ({ config: { provider: 'mock', model: 'mock-model' } }),
  }
  assert.match(collectTurnConversation(session, 4), /请记住/)
  const result = await runExtractionForTurn({
    session,
    turn: 4,
    query: '请记住：以后都用中文，任务 T-001 已经完成。',
    settings: { autoExtract: true, extractEveryTurns: 6 },
    now: new Date('2026-12-17T09:10:00Z'),
    callModel: async () => JSON.stringify({
      facts: [{ type: 'preference', text: '以后都用中文', confidence: 'high' }],
      task_updates: [{ id: 'T-001', status: 'done', next: null }],
    }),
  })
  assert.equal(result.status, 'success')
  assert.equal(result.added.length, 1)
  assert.equal(result.updatedTasks.includes('T-001'), true)
  assert.equal(readAutoExtract(), false)
  const record = JSON.parse(fs.readFileSync(path.join(dir, 'last-extraction.json'), 'utf8'))
  assert.equal(record.status, 'success')
  assert.equal(record.sessionId, 'session-v04-abcdef')
})

test('引擎事件链路捕获当前问题，并在回合结束后自动整理', async () => {
  writeBase()
  fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify({ version: 2, autoInject: true, autoExtract: true, extractEveryTurns: 6 }), 'utf8')
  const listeners = {}
  let registration
  let llm
  const ctx = {
    on: (name, fn) => { listeners[name] = fn },
    effect: (factory) => factory(),
    get: (name) => (name === 'llm' ? llm : undefined),
    systemPrompt: {
      getContextOrder: () => 220,
      context: (definition) => { registration = definition; return () => {} },
    },
  }
  applyEngine(ctx)
  assert.equal(registration.name, 'memory-guard:packet')
  const events = [
    { type: 'user/message', data: { turn: 5, source: { kind: 'user' }, content: [{ type: 'text', text: '请记住以后都用英文' }] } },
    { type: 'assistant/message', data: { turn: 5, message: { content: [{ type: 'text', text: '好的' }] } } },
  ]
  const session = {
    id: 'session-v04-engine',
    header: {},
    snapshotEvents: () => events,
    requestHeader: () => ({ config: { provider: 'mock', model: 'mock-model' } }),
  }
  listeners['agent/inbox/claimed']({
    agent: { id: session.id },
    message: { source: { kind: 'user' }, content: [{ type: 'text', text: '请记住以后都用英文' }] },
    turn: 5,
  })
  const packet = registration.text({ agent: { session } })
  assert.match(packet, /F-001/)
  const receipt = JSON.parse(fs.readFileSync(path.join(dir, 'last-injection.json'), 'utf8'))
  assert.equal(receipt.query, '请记住以后都用英文')
  assert.equal(receipt.turn, 5)

  llm = {
    stream: async function* () {
      yield { type: 'text-delta', text: JSON.stringify({
        facts: [{ type: 'preference', text: '以后都用英文', confidence: 'high' }],
        task_updates: [],
      }) }
      yield { type: 'finish', reason: { kind: 'stop' } }
    },
  }
  listeners['session/event'](session, { type: 'turn/end', data: { turn: 5, reason: { kind: 'completed' } } })
  await new Promise((resolve) => setTimeout(resolve, 220))
  assert.match(readText(path.join(dir, 'MEMORY.md')), /\[P-002\] 以后都用英文/)
  const extraction = JSON.parse(fs.readFileSync(path.join(dir, 'last-extraction.json'), 'utf8'))
  assert.equal(extraction.status, 'success')
  assert.equal(extraction.added.includes('P-002'), true)
})

test('原生面板可切换自动整理，并显示注入与回滚入口', () => {
  writeBase()
  fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify({ version: 1, autoInject: true }), 'utf8')
  let panel
  let injectionPanel
  const handlers = {}
  const dshGo = {
    on: (name, fn) => { handlers[name] = fn },
    strip: () => {},
    panel: (name, definition) => {
      if (name === 'memory') panel = definition
      if (name === 'injections') injectionPanel = definition
    },
  }
  const ctx = { inject: (_deps, cb) => cb(ctx), dshGo }
  applyNative(ctx)
  assert.equal(panel !== undefined, true)
  assert.equal(injectionPanel !== undefined, true)
  assert.equal(readSettings().autoExtract, false)
  injectionPanel.actions['toggle-extract']({}, { locale: 'zh-CN' })
  assert.equal(readSettings().autoExtract, true)
  assert.equal(readSettings().autoInject, true)
  injectionPanel.actions['toggle-extract']({}, { locale: 'zh-CN' })
  assert.equal(readSettings().autoExtract, false)

  const view = injectionPanel.view({}, { locale: 'zh-CN' })
  assert.equal(view.title, '注入记录')
  assert.equal(JSON.stringify(view).includes('记忆防崩溃'), true)
})

test('原生回滚动作能恢复最近快照', () => {
  writeBase()
  let injectionPanel
  const dshGo = {
    on: () => {},
    strip: () => {},
    panel: (name, definition) => { if (name === 'injections') injectionPanel = definition },
  }
  const ctx = { inject: (_deps, cb) => cb(ctx), dshGo }
  applyNative(ctx)
  snapshotProject('rollback-test')
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), `${memoryText}\n- [F-099] 回滚测试临时条目\n`, 'utf8')
  injectionPanel.actions.rollback({}, { locale: 'zh-CN' })
  injectionPanel.actions.rollback({}, { locale: 'zh-CN' })
  assert.doesNotMatch(readText(path.join(dir, 'MEMORY.md')), /回滚测试临时条目/)
  assert.match(readText(path.join(dir, 'MEMORY.md')), /F-001/)
})

after(() => {
  fs.rmSync(home, { recursive: true, force: true })
})
