import { buildAutoContext } from './lib/memory.js'
import { readSettings } from './lib/store.js'
import {
  collectTurnConversation, messageText, recordExtraction, runExtractionForTurn, shouldExtract,
} from './lib/extraction.js'

export const name = 'memory-guard-engine'
export const inject = ['systemPrompt']

function callLlm (ctx, pluginSignal) {
  const llm = typeof ctx.get === 'function' ? ctx.get('llm') : ctx.llm
  if (!llm || typeof llm.stream !== 'function') return null
  return async ({ provider, model, system, prompt, signal }) => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 30_000)
    const abort = () => controller.abort()
    const sources = [pluginSignal, signal].filter(Boolean)
    for (const source of sources) source.addEventListener?.('abort', abort, { once: true })
    if (sources.some((source) => source.aborted)) controller.abort()
    try {
      let text = ''
      for await (const chunk of llm.stream({
        provider,
        model,
        system,
        messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
        maxTokens: 900,
        signal: controller.signal,
      })) {
        if (chunk.type === 'text-delta') text += chunk.text
        else if (chunk.type === 'finish') {
          if (chunk.reason?.kind === 'error') throw new Error(chunk.reason.failure?.message || '模型整理失败')
          if (chunk.reason?.kind === 'aborted') throw new Error('整理调用已取消')
        }
      }
      return text
    } finally {
      clearTimeout(timer)
      for (const source of sources) source.removeEventListener?.('abort', abort)
    }
  }
}

/**
 * Register the local memory packet as optional runtime context and schedule an
 * opt-in incremental extraction after eligible turns. Extraction is off by
 * default; it only writes memory when settings.json enables autoExtract.
 */
export function apply (ctx) {
  const current = new Map()
  const seenTurns = new Set()
  const timers = new Set()
  const controller = new AbortController()
  let stopped = false
  let busy = false

  if (typeof ctx.effect === 'function') {
    ctx.effect(() => () => {
      stopped = true
      controller.abort()
      for (const timer of timers) clearTimeout(timer)
      timers.clear()
      current.clear()
      seenTurns.clear()
    }, 'memoryGuard.extract')
  }

  if (typeof ctx.on === 'function') {
    ctx.on('agent/inbox/claimed', ({ agent, message, turn }) => {
      if (!agent?.id || message?.source?.kind !== 'user') return
      const query = messageText(message).trim()
      if (query) current.set(agent.id, { query, turn })
    })

    ctx.on('session/event', (session, event) => {
      if (!session?.id) return
      if (event.type === 'turn/end') {
        const state = current.get(session.id)
        current.delete(session.id)
        const reason = event.data?.reason?.kind
        if (reason !== 'completed' && reason !== 'max-tokens') return
        const turn = Number(event.data?.turn)
        if (!settingEnabled()) return
        const settings = readSettings()
        const query = state?.query || ''
        if (!shouldExtract({ turn, query: query || collectTurnConversation(session, turn), everyTurns: settings.extractEveryTurns })) return
        const key = `${session.id}:${turn}`
        if (seenTurns.has(key)) return
        seenTurns.add(key)
        if (seenTurns.size > 500) seenTurns.clear()
        schedule(session, turn, query)
      }
    })

    ctx.on('agent/disposed', ({ agent }) => {
      if (agent?.id) current.delete(agent.id)
    })
  }

  function settingEnabled () {
    return readSettings().autoExtract
  }

  function schedule (session, turn, query) {
    if (stopped) return
    const timer = setTimeout(async () => {
      timers.delete(timer)
      if (stopped || busy) return
      const settings = readSettings()
      if (!settings.autoExtract) return
      if (busy) return
      busy = true
      try {
        const callModel = callLlm(ctx, controller.signal)
        if (!callModel) {
          recordExtraction({
            status: 'skipped', reason: '没有可用的模型服务', sessionId: session.id, turn,
          })
          return
        }
        await runExtractionForTurn({
          session,
          turn,
          query,
          settings,
          callModel,
          signal: controller.signal,
        })
      } catch (error) {
        recordExtraction({
          status: 'error',
          reason: `自动整理异常：${String(error?.message || error).slice(0, 140)}`,
          sessionId: session.id,
          turn,
        })
      } finally {
        busy = false
      }
    }, 80)
    timers.add(timer)
  }

  ctx.systemPrompt.context({
    name: 'memory-guard:packet',
    order: ctx.systemPrompt.getContextOrder('PLUGIN_CLIS') + 30,
    interpolate: false,
    text: ({ agent, session }) => {
      const target = agent?.session ?? session
      if (!target) return ''
      const state = target.id ? current.get(target.id) : undefined
      return buildAutoContext({
        query: state?.query || '',
        sessionId: target.id,
        turn: state?.turn,
      })
    },
  })
}
