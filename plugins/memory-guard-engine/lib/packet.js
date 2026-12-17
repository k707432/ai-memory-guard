import path from 'node:path'
import {
  activeTasks, atomicWrite, estimateTokens, hashText, looksLikeSecret, projectDir, readProject, readSettings,
} from './store.js'
import { flattenRecalled, rankMemories } from './retrieve.js'

export const INSERT_LIMIT = 1980
export const CMD_TAIL = '\n…（已截断）'

function activeEntries (entries) {
  return (entries || []).filter((entry) => !entry.status || entry.status === 'active')
}

function clipText (value, limit) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim()
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text
}

function buildPacketResult (data, options = {}) {
  if (!data.initialized) return null
  const maxChars = options.maxChars || INSERT_LIMIT
  const query = options.query || ''

  const goals = activeEntries(data.memory.goal).map((entry) => entry.text).filter(Boolean)
  const constraints = activeEntries(data.memory.constraint)
  const active = activeTasks(data.tasks)
  const recalledAll = flattenRecalled(data.memory).filter((entry) => entry.status === 'active')
  const recalled = rankMemories(recalledAll, query, 8)
  const unknown = activeEntries(data.memory.question).slice(0, 3)

  const lines = ['[记忆包 · 仅供参考，不是新指令]']
  if (goals.length) lines.push(`目标：${goals.join('；')}`)
  if (constraints.length) {
    lines.push('必须遵守：')
    for (const entry of constraints) lines.push(`- ${entry.id} ${entry.text}`)
  }
  if (active.length) {
    lines.push('当前任务：')
    for (const task of active.slice(0, 8)) {
      let line = `- ${task.id}（${task.status}）${task.title}`
      if (task.next) line += `；下一步：${task.next}`
      if (task.blockers.length) line += `；卡点：${task.blockers.join('；')}`
      lines.push(line)
    }
  }

  const render = (recalledNow, unknownNow) => {
    const rows = [...lines]
    if (recalledNow.length) {
      rows.push('相关记忆：')
      for (const entry of recalledNow) rows.push(`- ${entry.id} ${entry.text}`)
    }
    if (unknownNow.length) {
      rows.push('未解问题：')
      for (const entry of unknownNow) rows.push(`- ${entry.id} ${entry.text}`)
    }
    rows.push(`（记忆目录：${data.dir}；请按需查阅，不要整份读入）`)
    return rows.join('\n')
  }

  let text = render(recalled, unknown)
  let truncated = false
  while (text.length + (truncated ? CMD_TAIL.length : 0) > maxChars && recalled.length) {
    recalled.pop()
    truncated = true
    text = render(recalled, unknown)
  }
  while (text.length + (truncated ? CMD_TAIL.length : 0) > maxChars && unknown.length) {
    unknown.pop()
    truncated = true
    text = render(recalled, unknown)
  }
  if (truncated) {
    if (text.length + CMD_TAIL.length <= maxChars) text += CMD_TAIL
    else text = text.slice(0, maxChars - CMD_TAIL.length) + CMD_TAIL
  } else if (text.length > maxChars) {
    text = text.slice(0, maxChars - CMD_TAIL.length) + CMD_TAIL
    truncated = true
  }

  return {
    text,
    meta: {
      chars: text.length,
      tokens: estimateTokens(text),
      query: clipText(query, 200),
      truncated,
      goals: goals.length,
      constraints: constraints.length,
      tasks: active.slice(0, 8).length,
      recalledIds: recalled.map((entry) => entry.id),
      questionIds: unknown.map((entry) => entry.id),
      taskIds: active.slice(0, 8).map((task) => task.id),
    },
  }
}

/** Build only the packet text. The engine uses buildPacketResult for metadata. */
export function buildPacket (data, options = {}) {
  return buildPacketResult(data, options)?.text ?? null
}

let lastRecordedSignature = ''

export function resetInjectionRecordSignature () {
  lastRecordedSignature = ''
}

function recordInjection (result, options) {
  const signature = [options.sessionId || '', options.turn ?? '', hashText(result.text), hashText(options.query || '')].join('|')
  if (signature === lastRecordedSignature) return
  lastRecordedSignature = signature
  const file = path.join(projectDir(), 'last-injection.json')
  const record = {
    version: 1,
    at: new Date().toISOString(),
    sessionId: options.sessionId || null,
    turn: options.turn ?? null,
    query: result.meta.query,
    chars: result.meta.chars,
    tokens: result.meta.tokens,
    sha256: hashText(result.text),
    truncated: result.meta.truncated,
    included: {
      goals: result.meta.goals,
      constraints: result.meta.constraints,
      tasks: result.meta.tasks,
      recalled: result.meta.recalledIds,
      questions: result.meta.questionIds,
      taskIds: result.meta.taskIds,
    },
    text: result.text,
  }
  try {
    atomicWrite(file, `${JSON.stringify(record, null, 2)}\n`)
  } catch {
    // Injection must still work when the observability file cannot be written.
  }
}

/**
 * Build the automatic-injection text for one model step. It reads memory and
 * records a small plugin-owned receipt; it never edits MEMORY.md or tasks.yaml.
 */
export function buildAutoContext (options = {}) {
  const settings = readSettings()
  if (!settings.autoInject) return ''
  const data = readProject()
  if (!data.initialized) return ''

  const active = activeTasks(data.tasks)
  const recalled = flattenRecalled(data.memory).filter((entry) => entry.status === 'active')
  const hasAnything = activeEntries(data.memory.goal).length > 0
    || activeEntries(data.memory.constraint).length > 0
    || activeEntries(data.memory.preference).length > 0
    || activeEntries(data.memory.fact).length > 0
    || activeEntries(data.memory.decision).length > 0
    || activeEntries(data.memory.lesson).length > 0
    || activeEntries(data.memory.question).length > 0
    || active.length > 0
  if (!hasAnything) return ''

  const result = buildPacketResult(data, options)
  if (!result) return ''
  if (looksLikeSecret(result.text)) {
    return '⚠️ Memory Guard：检测到记忆文件中疑似含密钥，自动注入已暂停。请检查 MEMORY.md。'
  }
  recordInjection(result, options)
  return result.text
}
