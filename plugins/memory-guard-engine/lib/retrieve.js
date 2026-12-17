const STOP_RE = /^(?:的|了|是|在|和|与|我|你|他|它|这|那|我们|你们|他们|这个|那个|可以|怎么|什么|一下|继续|现在|请问|吗|呢|吧)$/u

const TYPE_WEIGHT = {
  constraint: 1,
  decision: 0.9,
  preference: 0.82,
  fact: 0.8,
  lesson: 0.7,
  question: 0.6,
}

function pushPhraseTokens (set, run) {
  const value = run.replace(/\s+/g, '')
  if (!value) return
  if (value.length === 1) {
    if (!STOP_RE.test(value)) set.add(value)
    return
  }
  for (let i = 0; i < value.length - 1; i++) set.add(value.slice(i, i + 2))
}

/** Small, deterministic tokenizer for Chinese bigrams and Latin/number words. */
export function tokenize (text) {
  const set = new Set()
  const value = String(text ?? '').toLowerCase()
  for (const match of value.matchAll(/[\u3400-\u9fff]+/g)) pushPhraseTokens(set, match[0])
  for (const match of value.matchAll(/[a-z0-9][a-z0-9._-]*/g)) {
    const token = match[0]
    if (token.length >= 2 && !STOP_RE.test(token)) set.add(token)
  }
  return set
}

function overlapCount (a, b) {
  let count = 0
  const [small, large] = a.size <= b.size ? [a, b] : [b, a]
  for (const token of small) if (large.has(token)) count++
  return count
}

/**
 * Rank active recalled entries by keyword relevance, recency and type.
 * Entries with superseded/archived status must already be filtered out.
 */
export function rankMemories (items, query, limit = 8) {
  const list = items.filter((entry) => !entry.status || entry.status === 'active')
  if (!list.length) return []
  const terms = tokenize(query)
  if (!terms.size) return list.slice(0, limit)
  const total = list.length || 1
  const scored = list.map((entry, index) => {
    const tokens = tokenize(entry.text)
    const overlap = overlapCount(terms, tokens)
    const relevance = terms.size ? overlap / terms.size : 0
    const tagHit = terms.size && Array.isArray(entry.tags)
      ? entry.tags.some((tag) => terms.has(String(tag).toLowerCase()) || String(query).toLowerCase().includes(`#${String(tag).toLowerCase()}`)) ? 1 : 0
      : 0
    const recency = total === 1 ? 1 : 1 - index / (total - 1)
    const importance = TYPE_WEIGHT[entry.type] ?? 0.75
    const score = relevance * 0.6 + tagHit * 0.25 + recency * 0.1 + importance * 0.05
    return { entry, score, relevance, overlap }
  })
  scored.sort((a, b) => b.score - a.score || b.relevance - a.relevance || b.entry.id.localeCompare(a.entry.id))
  return scored.slice(0, limit).map((item) => item.entry)
}

export function flattenRecalled (memory) {
  return [
    ...memory.fact,
    ...memory.preference,
    ...memory.decision,
    ...memory.lesson,
  ].map((entry) => ({ ...entry, type: entry.type || inferType(memory, entry.id) }))
}

export function inferType (memory, id) {
  for (const [type, list] of Object.entries(memory)) {
    if (!Array.isArray(list)) continue
    if (list.some((entry) => entry.id === id)) return type
  }
  return 'fact'
}
