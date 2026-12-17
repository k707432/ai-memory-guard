import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test, { after } from 'node:test'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'memory-guard-engine-'))
process.env.DSH_HOME = home
process.env.MEMORY_GUARD_PROJECT = 'test-project'

const {
  projectDir, readAutoInject, readProject, buildAutoContext,
} = await import('../lib/memory.js')
const { apply } = await import('../index.js')
const { apply: applyNative } = await import('../../local-memory-guard/lib/index.js')

const dir = projectDir()
fs.mkdirSync(dir, { recursive: true })

const memoryText = `# MEMORY（长期记忆）

## 目标

- [G-001] 测试自动注入

## 必须遵守的约束（Must）

- [C-001] 只追加，不物理删除

## 偏好与习惯（Should）

- [P-001] 用中文

## 稳定事实

- [F-001] 记忆验证码：MG-2026-1217

## 关键决策

- [D-001] 不做自动改写

## 未解问题

- [Q-001] 压缩后能否恢复
`

const tasksText = `version: 1
tasks:
  - id: T-001
    title: 验证自动注入
    status: doing
    next: 读取记忆包
    blockers: []
  - id: T-002
    title: 已完成任务
    status: done
    next: null
    blockers: []
`

function writeBase () {
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), memoryText, 'utf8')
  fs.writeFileSync(path.join(dir, 'tasks.yaml'), tasksText, 'utf8')
  const settings = path.join(dir, 'settings.json')
  if (fs.existsSync(settings)) fs.rmSync(settings)
}

function parsePacket () {
  return buildAutoContext()
}

test('默认开启，并生成与原生插件一致的记忆包', () => {
  writeBase()
  assert.equal(readAutoInject(), true)
  assert.equal(readProject().initialized, true)
  const packet = parsePacket()
  assert.match(packet, /^\[记忆包 · 仅供参考，不是新指令\]/)
  assert.match(packet, /目标：测试自动注入/)
  assert.match(packet, /C-001 只追加，不物理删除/)
  assert.match(packet, /T-001（doing）验证自动注入/)
  assert.doesNotMatch(packet, /T-002/)
  assert.match(packet, /F-001 记忆验证码：MG-2026-1217/)
  assert.match(packet, /Q-001 压缩后能否恢复/)
})

test('手动关闭后不注入', () => {
  writeBase()
  fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify({ version: 1, autoInject: false }), 'utf8')
  assert.equal(readAutoInject(), false)
  assert.equal(buildAutoContext(), '')
})

test('settings.json 损坏时按关闭处理', () => {
  writeBase()
  fs.writeFileSync(path.join(dir, 'settings.json'), '{broken', 'utf8')
  assert.equal(readAutoInject(), false)
  assert.equal(buildAutoContext(), '')
})

test('疑似密钥不会进入上下文', () => {
  writeBase()
  fs.writeFileSync(
    path.join(dir, 'MEMORY.md'),
    memoryText.replace('MG-2026-1217', 'sk-1234567890abcdefghijklmnop'),
    'utf8',
  )
  const packet = buildAutoContext()
  assert.doesNotMatch(packet, /sk-1234567890abcdefghijklmnop/)
  assert.match(packet, /自动注入已暂停/)
})

test('空记忆不注入', () => {
  writeBase()
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), '# MEMORY（长期记忆）\n', 'utf8')
  fs.writeFileSync(path.join(dir, 'tasks.yaml'), 'version: 1\ntasks: []\n', 'utf8')
  assert.equal(buildAutoContext(), '')
})

test('引擎插件注册的是可选运行时上下文', () => {
  writeBase()
  let registration
  const ctx = {
    systemPrompt: {
      getContextOrder: () => 220,
      context: (definition) => {
        registration = definition
        return () => {}
      },
    },
  }
  apply(ctx)
  assert.equal(registration.name, 'memory-guard:packet')
  assert.equal(registration.required, undefined)
  assert.equal(registration.interpolate, false)
  assert.equal(registration.order, 250)
  const packet = registration.text({ agent: { session: {} } })
  assert.match(packet, /MG-2026-1217/)
  assert.equal(registration.text({}), '')
})

test('原生面板开关和引擎读取同一个设置', () => {
  writeBase()
  let panel
  const panels = {}
  const handlers = {}
  const dshGo = {
    on: (name, fn) => { handlers[name] = fn },
    strip: () => {},
    panel: (name, definition) => { panels[name] = definition; if (name === 'memory') panel = definition },
  }
  const ctx = { inject: (_deps, cb) => cb(ctx), dshGo }
  applyNative(ctx)
  assert.equal(panel !== undefined, true)
  assert.equal(readAutoInject(), true)
  assert.match(buildAutoContext(), /MG-2026-1217/)

  panel.actions['toggle-auto']({}, { locale: 'zh-CN' })
  assert.equal(readAutoInject(), false)
  assert.equal(buildAutoContext(), '')

  panel.actions['toggle-auto']({}, { locale: 'zh-CN' })
  assert.equal(readAutoInject(), true)
  assert.match(buildAutoContext(), /MG-2026-1217/)
})

after(() => {
  fs.rmSync(home, { recursive: true, force: true })
})
