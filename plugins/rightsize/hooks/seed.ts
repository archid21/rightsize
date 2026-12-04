// Learn from past chats (P-95, ADR 0109): seeds calibration from the person's last 30 days of Claude Code transcripts.
// Pure functions. A transcript is read into typed prompts and replies; a task is one typed prompt and every reply until the next
// one (a subagent's included); its real cost is its replies' usage priced as the rest of rightsize prices it. register.tsx scans
// the files, rates each task with the live rater and stores the results; `seedFrom` and `withSeed` turn them into calibration.

import type { RightsizeLevel as Level, RightsizeTaskType as TaskType, RightsizeTier as Tier } from '../types'
import { type Calibration, type Prices, type Usage, CAL_WINDOW, SWITCH_KEY, contextOf, isLevel, mainKeys, tierOf, usageCost } from './cost'

/** How far back the transcripts are read. */
export const SEED_DAYS = 30
/** Typed prompts rated at most, the most recent first. */
export const SEED_MAX_PROMPTS = 300
/** The hard cap on what the rating calls may cost, in API-equivalent dollars. */
export const SEED_CAP_USD = 6
/** A seeded run counts this much of a live one. */
export const SEED_WEIGHT = 0.5
/** Live runs of a task type and model after which its seed is ignored. */
export const SEED_GATE = 10
/** What the offer and the confirm say it costs. */
export const SEED_RANGE = '$2–6'

/** A prompt the person typed. */
export type Typed = { uuid: string; at: number; text: string }
/** One line of an assistant response: its usage, model and effort; `side`: a subagent's. */
export type Reply = { uuid: string; key: string; at: number; model: string; usage?: Usage; side: boolean; effort?: string; text: string }
/** One transcript, or the files of one session joined. `ownRun`: written by rightsize's own test runs, which are never read. */
export type Parsed = { prompts: Typed[]; replies: Reply[]; ownRun: boolean }

const MAX_TEXT = 8000

const asNumber = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined)

function usageOf(v: unknown): Usage | undefined {
  if (!v || typeof v !== 'object') return undefined
  const u = v as Record<string, unknown>
  const output = asNumber(u.output_tokens)
  const input = asNumber(u.input_tokens)
  if (output === undefined || input === undefined) return undefined
  return { input_tokens: input, output_tokens: output, cache_read_input_tokens: asNumber(u.cache_read_input_tokens) ?? 0, cache_creation_input_tokens: asNumber(u.cache_creation_input_tokens) ?? 0 }
}

/** What a user line says as text: a string, or the text blocks of a list. Undefined when it holds a tool result or no text. */
function textOf(content: unknown): string | undefined {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return undefined
  const parts: string[] = []
  for (const b of content) {
    if (!b || typeof b !== 'object') continue
    const block = b as { type?: unknown; text?: unknown }
    if (block.type === 'tool_result') return undefined
    if (block.type === 'text' && typeof block.text === 'string') parts.push(block.text)
  }
  return parts.length ? parts.join('\n') : undefined
}

// What Claude Code and other tools put in a user line that the person did not type.
const NOT_TYPED = /^\s*(?:<(?:command-name|command-message|command-args|local-command|bash-input|bash-stdout|system-reminder|task-notification)|\[Request interrupted|Caveat:)/

/** The person's own prompt in a user line, or undefined when the line is a tool result, meta, a subagent's or sent by the system. */
function typedOf(l: Record<string, unknown>): string | undefined {
  if (l.type !== 'user' || l.isSidechain === true || l.isMeta === true || l.toolUseResult !== undefined) return undefined
  if (l.promptSource === 'system' || (typeof l.turnOrigin === 'string' && l.turnOrigin !== 'human')) return undefined
  const message = l.message as { content?: unknown } | undefined
  const text = textOf(message?.content)
  if (text === undefined || text.trim() === '' || NOT_TYPED.test(text)) return undefined
  return text.slice(0, MAX_TEXT)
}

const ownRunDir = (cwd: unknown) => typeof cwd === 'string' && cwd.includes('/.claude/mods-logs')

/** Reads one transcript file (JSONL). A line that does not parse is skipped. */
export function parseTranscript(raw: string): Parsed {
  const out: Parsed = { prompts: [], replies: [], ownRun: false }
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue
    let l: Record<string, unknown>
    try {
      const v: unknown = JSON.parse(line)
      if (!v || typeof v !== 'object' || Array.isArray(v)) continue
      l = v as Record<string, unknown>
    } catch {
      continue
    }
    if (ownRunDir(l.cwd)) out.ownRun = true
    const at = typeof l.timestamp === 'string' ? Date.parse(l.timestamp) : Number.NaN
    const uuid = typeof l.uuid === 'string' ? l.uuid : ''
    if (!Number.isFinite(at) || !uuid) continue
    const typed = typedOf(l)
    if (typed !== undefined) {
      out.prompts.push({ uuid, at, text: typed })
      continue
    }
    if (l.type !== 'assistant') continue
    const m = (l.message ?? {}) as { id?: unknown; model?: unknown; usage?: unknown; content?: unknown }
    const usage = usageOf(m.usage)
    const text = Array.isArray(m.content) ? (m.content as { type?: unknown; text?: unknown }[]).filter(b => b?.type === 'text' && typeof b.text === 'string').map(b => b.text as string).join('\n') : ''
    out.replies.push({
      uuid,
      key: typeof m.id === 'string' && m.id ? m.id : uuid,
      at,
      model: typeof m.model === 'string' ? m.model : '',
      ...(usage ? { usage } : {}),
      side: l.isSidechain === true,
      ...(typeof l.effort === 'string' ? { effort: l.effort } : {}),
      text: text.slice(-1500),
    })
  }
  return out
}

/** The files of one session (its transcript and its subagents') as one. */
export function joinParsed(parts: readonly Parsed[]): Parsed {
  return { prompts: parts.flatMap(p => p.prompts), replies: parts.flatMap(p => p.replies), ownRun: parts.some(p => p.ownRun) }
}

/** One past prompt, ready to rate: what it cost in all, and the situation it began in. */
export type SeedTask = { id: string; at: number; text: string; lastReply: string; tier: Tier; model: string; level: Level; context: number; actual: number }

/**
 * The tasks to rate from sessions already joined (`joinParsed`): typed prompts from the last 30 days, the 300 most recent, each with
 * the cost of its replies. Left out: sessions written by rightsize's own test runs, a message uuid seen before (a fork or copy), a
 * prompt with no reply that reported usage, and one whose replies priced at nothing. `typed` counts the prompts kept before the usage
 * check. Most recent first.
 */
export function buildTasks(sessions: readonly Parsed[], o: { now: number; prices: Prices; days?: number; max?: number }): { tasks: SeedTask[]; typed: number } {
  const from = o.now - (o.days ?? SEED_DAYS) * 24 * 60 * 60_000
  const seen = new Set<string>()
  const kept: { s: Parsed; prompts: Typed[] }[] = []
  for (const s of sessions) {
    if (s.ownRun) continue
    // Each uuid counts once over all the sessions, the first one that has it.
    const prompts = s.prompts.filter(p => !seen.has(p.uuid) && (seen.add(p.uuid), true)).filter(p => p.at >= from && p.at <= o.now)
    kept.push({ s: { ...s, replies: s.replies.filter(r => !seen.has(r.uuid) && (seen.add(r.uuid), true)) }, prompts })
  }
  const all = kept.flatMap(k => k.prompts).sort((a, b) => b.at - a.at).slice(0, o.max ?? SEED_MAX_PROMPTS)
  const chosen = new Set(all.map(p => p.uuid))
  const tasks: SeedTask[] = []
  for (const { s, prompts } of kept) {
    // Every prompt of the session bounds the one before it, kept or not.
    const marks = [...new Map(s.prompts.map(x => [x.uuid, x])).values()].sort((a, b) => a.at - b.at)
    const replies = [...s.replies].sort((a, b) => a.at - b.at)
    for (const [i, p] of marks.entries()) {
      if (!chosen.has(p.uuid) || !prompts.some(x => x.uuid === p.uuid)) continue
      const end = marks[i + 1]?.at ?? Number.POSITIVE_INFINITY
      const mine = replies.filter(r => r.at >= p.at && r.at < end)
      // A response written as several lines (one per content block) is one response: its last line's usage.
      const byKey = new Map<string, Reply>()
      for (const r of mine) if (r.usage) byKey.set(r.key, r)
      const priced = [...byKey.values()]
      const main = mine.find(r => !r.side && r.usage && tierOf(r.model))
      if (!main?.usage) continue
      const tier = tierOf(main.model)
      if (!tier) continue
      const actual = priced.reduce((n, r) => n + (r.usage ? usageCost(o.prices, r.model, r.usage) : 0), 0)
      if (!(actual > 0)) continue
      const before = replies.filter(r => !r.side && r.at < p.at && r.text.trim()).at(-1)
      tasks.push({
        id: p.uuid,
        at: p.at,
        text: p.text,
        lastReply: before?.text ?? '',
        tier,
        model: main.model,
        level: isLevel(main.effort) ? main.effort : 'medium',
        context: contextOf(main.usage),
        actual,
      })
    }
  }
  return { tasks: tasks.sort((a, b) => b.at - a.at), typed: all.length }
}

/** One rated past prompt: its type, the model and level it ran on, what it cost, and what the estimate was. */
export type SeedResult = { type: TaskType; tier: Tier; level: Level; actual: number; estimated: number }
/** Per calibration key: how many seeded runs, and the means of their actual and estimated cost. */
export type SeedCal = Record<string, { n: number; act: number; est: number }>

/** Calibration's keys for the seeded runs: each run teaches its type, model and level keys, as a live main-chat run does. */
export function seedFrom(results: readonly SeedResult[]): SeedCal {
  const sums: Record<string, { n: number; act: number; est: number }> = {}
  for (const r of results) {
    if (!(r.estimated > 0) || !(r.actual >= 0) || !Number.isFinite(r.actual) || !Number.isFinite(r.estimated)) continue
    for (const key of mainKeys(r.type, r.tier, r.level)) {
      const e = sums[key] ?? { n: 0, act: 0, est: 0 }
      sums[key] = { n: e.n + 1, act: e.act + r.actual, est: e.est + r.estimated }
    }
  }
  return Object.fromEntries(Object.entries(sums).map(([k, e]) => [k, { n: e.n, act: e.act / e.n, est: e.est / e.n }]))
}

/** The live runs the key's task type and model have: what the gate counts. A model's level keys follow the model. */
function liveRuns(live: Calibration, key: string) {
  const [type, route, tier] = key.split(':')
  return live[tier ? `${type}:${route}:${tier}` : key]?.n ?? 0
}

/**
 * Calibration as the estimates read it: the live calibration, and the seeded runs blended in at half weight. A key whose task type
 * and model have SEED_GATE live runs keeps the live value alone. A seeded run weighs its own cost: the blend is of the dollar
 * averages, as live learning is, and the ratio is their ratio (0.1 to 10).
 */
export function withSeed(live: Calibration, seed: SeedCal): Calibration {
  const out: Calibration = { ...live }
  for (const [key, s] of Object.entries(seed)) {
    if (key === SWITCH_KEY || !(s.n > 0) || !(s.est > 0)) continue
    if (liveRuns(live, key) >= SEED_GATE) continue
    const own = live[key]
    const ws = s.n * SEED_WEIGHT
    if (!own) {
      out[key] = { n: ws, ratio: Math.min(10, Math.max(0.1, s.act / s.est)), act: s.act, est: s.est }
      continue
    }
    // The live key's averages: a key learned before dollar averages has only its ratio, over a unit estimate.
    const wl = Math.min(own.n, CAL_WINDOW)
    const la = own.act ?? own.ratio
    const le = own.est ?? 1
    const act = (wl * la + ws * s.act) / (wl + ws)
    const est = (wl * le + ws * s.est) / (wl + ws)
    out[key] = { n: own.n + ws, ratio: est > 0 ? Math.min(10, Math.max(0.1, act / est)) : own.ratio, act, est }
  }
  return out
}

/** How many past prompts a seed was made from. */
export const seedCount = (seed: SeedCal) => Object.entries(seed).filter(([k]) => k.split(':').length === 2).reduce((n, [, e]) => n + e.n, 0)

/** The offer's and the confirm's question; `cost` is "$2–6 at API prices" (or the subscription's wording). */
export const learnQuestion = (cost: string) => `Learn from your last ${SEED_DAYS} days of chats? About ${cost}.`

/** The final row's text. */
export function learnedText(n: number, capped: boolean): string {
  if (n <= 0) return 'Found no past prompts to learn from.'
  return `Learned from ${n} past prompt${n === 1 ? '' : 's'}${capped ? ' (stopped at the cost limit)' : ''} · estimates now start from your own work.`
}

/** Where a learn run stands, for the band's top-left label. `tick` counts rated prompts. */
export type LearnPhase = { at: 'running'; tick: number } | { at: 'done' | 'capped' | 'none' | 'stopped' }

/** The band label's learning part: the dots move with each rated prompt, so dots that stop mean the run stopped. */
export function learnLabel(p: LearnPhase): string {
  if (p.at === 'running') return `Learning${'.'.repeat((p.tick % 3) + 1)}`
  return `Learning... ${{ done: 'Done', capped: 'Done (cost limit)', none: 'Nothing found', stopped: 'Stopped' }[p.at]}`
}
