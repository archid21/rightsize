import { type Price, type Tokens, atPrompt, dollars } from './cost'

// Before the cache goes cold: what rightsize can do for a big session that has ended a turn, before its prompt
// cache expires. Prices and the times come from rightsize's own parts (cost.ts prices, idleCost, cacheTtl).
// This file is the pure part: what each choice costs, how long keeping warm can last, the person's usual start
// time, and the words of the offer. Pure functions, no engine calls; register.tsx does the waiting and the calls.

const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

/**
 * What an action nets against coming back cold: the cold cost, less the action's own cost. The row acts only when this is
 * above zero (dollars; API-equivalent on a subscription too). There is no minimum size: a small saving counts if it is a saving.
 * `ping` is one keep-warm request (and a handoff, which reads the warm conversation once), `compact` a compaction's read.
 * `ask` is judged by its cheapest choice; `off` does nothing, so it nets nothing; `pays` (keep warm while it pays) is judged by its first request, like a ping. A keep-warm run is also capped by `warmPlan`:
 * it never costs more than coming back cold.
 */
export function netSaving(action: ColdPlan['action'], o: { cold: number; ping: number; compact: number }) {
  if (action === 'off') return 0
  const cost = action === 'compact' ? o.compact : action === 'ask' ? Math.min(o.ping, o.compact) : o.ping
  return o.cold - cost
}

/** The row's size bar while Idle warning is off; otherwise the row uses the Idle warning amount. Dollars, API-equivalent on a subscription too. The cold-return log and report line have no minimum. */
export const COLD_MIN = 0.5

/** The request that keeps the cache warm: the fork re-reads the whole conversation from the cache, and so refreshes it. */
export const PING_PROMPT = 'Reply with the single word OK.'

/** The prompt whatsnext's skill answers with its wrap-up flow. */
export const WRAP_UP = 'wrap up'

/** How long before the cache expires rightsize acts: 3 minutes for a 1-hour cache, 1 minute for a 5-minute cache. */
export const leadMs = (ttl: number) => (ttl >= HOUR ? 3 * MIN : MIN)

/** Time between two keep-warm requests: the cache's life less the lead. */
export const pingEvery = (ttl: number) => ttl - leadMs(ttl)

/**
 * What one keep-warm request cost, from its usage; when the usage is missing, a cache read of the whole conversation.
 * The fork answers over the cached conversation, so that is what it is billed for, give or take a few tokens.
 */
export function pingCost(price: Price, context: number, usage?: { input_tokens: number; output_tokens: number; cache_read_input_tokens: number; cache_creation_input_tokens: number }) {
  const t: Tokens = usage
    ? { input: usage.input_tokens, output: usage.output_tokens, cacheRead: usage.cache_read_input_tokens, cacheWrite: usage.cache_creation_input_tokens }
    : { cacheRead: context }
  // The ping's prompt is the whole conversation: over 100,000 tokens Haiku pays its higher prices.
  return dollars(atPrompt(price, usage ? usage.input_tokens + usage.cache_read_input_tokens + usage.cache_creation_input_tokens : context), t)
}

/** The returning prompt's first request must read at least this share of the kept conversation from the cache, or keeping warm is not credited. */
export const WARM_PROOF = 0.8

/**
 * Whether a person's prompt at `now` is a return that keeping warm earned: a request of the run was answered after the turn
 * ended (`lastWarmAt`), the cache it refreshed was still alive (within `ttl` of that request, so the run was still going or had just
 * ended), and the prompt came after the time the cache would have gone cold without it (`endedAt + ttl`). A prompt before that
 * would have found a warm cache anyway, and one after the last request's life finds a cold one.
 */
export const warmReturned = (o: { now: number; endedAt: number; lastWarmAt: number; ttl: number }) =>
  o.lastWarmAt > o.endedAt && o.now - o.lastWarmAt <= o.ttl && o.now > o.endedAt + o.ttl

/** True when the cache read of a request is the kept conversation: at least WARM_PROOF of its tokens. */
export const cacheHeld = (read: number, context: number) => context > 0 && read >= context * WARM_PROOF

/** How many requests keep the cache warm for `ms` after the turn ended: one each `pingEvery`, while the time is before the end. */
export const pingsFor = (ms: number, ttl: number) => Math.max(0, Math.ceil(ms / pingEvery(ttl)) - 1)

/** How many requests cost no more than coming back cold (the 1e-9 keeps a division that should be a whole number from rounding down). */
export const breakEvenPings = (cold: number, ping: number) => (ping > 0 ? Math.floor(cold / ping + 1e-9) : Infinity)

/** How long keeping warm lasts before it costs more than coming back cold, in ms. */
export const breakEvenMs = (cold: number, ping: number, ttl: number) => breakEvenPings(cold, ping) * pingEvery(ttl)

/** The plan for keeping warm for `ms` after the turn ended: the requests, whether break-even cut them short, and what they cost. */
export function warmPlan(o: { ms: number; ttl: number; cold: number; ping: number; endedAt: number }) {
  const wanted = pingsFor(o.ms, o.ttl)
  const most = breakEvenPings(o.cold, o.ping)
  const pings = Math.min(wanted, most)
  // The cache is warm until the last request's life runs out, or the chosen end if that is first.
  const endsAt = Math.min(o.endedAt + o.ms, o.endedAt + pings * pingEvery(o.ttl) + o.ttl)
  return { pings, wanted, capped: pings < wanted, cost: pings * o.ping, endsAt }
}

// ---- Claude Code's idle auto-compact ------------------------------------------
//
// Measured twice (2026-11-06 and 2026-11-07 UTC): with idleCompaction on (the default), Claude Code compacts a session 54:00
// after the last main-thread request when its context is at or above CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS (default 200,000,
// floor 100,000). Keep-warm requests do not reset that timer, and after the compact each ping paid about 25K uncached tokens
// (the fork does not re-cache the summary). So in that state rightsize does not keep warm, compact or offer; it notices the
// compact when it has happened. Pure functions here; register.tsx reads the settings and acts.

/** The default and the floor of CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS. */
export const IDLE_COMPACT_DEFAULT = 200_000
export const IDLE_COMPACT_FLOOR = 100_000
/** An idle gap this long, or longer, with a drop in context and no /compact from the person, is Claude's idle compact (it fires at 54 minutes). */
export const COMPACT_GAP_MIN = 50 * MIN

/** The idle-compact threshold in tokens: the variable's value, at least the floor; the default when it is unset or not a number. */
export function idleCompactThreshold(raw: string | undefined): number {
  const n = Number(raw?.trim())
  if (!raw?.trim() || !Number.isFinite(n)) return IDLE_COMPACT_DEFAULT
  return Math.max(IDLE_COMPACT_FLOOR, Math.floor(n))
}

/** What the idle-compact state reads: the two settings (undefined: not set), DISABLE_AUTO_COMPACT, the cache's life, the context and CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS. */
export type IdleCompactInput = { idleCompaction: unknown; autoCompactEnabled: unknown; disableAutoCompact: string | undefined; ttl: number; context: number; minTokens: string | undefined }

/**
 * True when Claude Code will compact this session on its own while it sits idle: idleCompaction is not false, autoCompactEnabled
 * is not false, DISABLE_AUTO_COMPACT is unset (an empty value counts as unset), the cache lives 1 hour, and the context is at or
 * above the threshold. Below the threshold, or with any of these off, keep warm and the before-cold options are as they were.
 */
export function idleCompactState(o: IdleCompactInput): boolean {
  return o.idleCompaction !== false && o.autoCompactEnabled !== false && !o.disableAutoCompact?.trim() && o.ttl >= HOUR && o.context >= idleCompactThreshold(o.minTokens)
}

/**
 * A compact boundary: the context dropped after an idle gap of 50 minutes or more, and the person did not run /compact. Claude
 * compacted it. A drop with a shorter gap is the engine's ordinary auto-compact or a rewind, and not this.
 */
export const compactBoundary = (o: { gap: number; before: number; after: number; manual: boolean }) => !o.manual && o.gap >= COMPACT_GAP_MIN && o.before > 0 && o.after > 0 && o.after < o.before

/** "Claude compacted this while you were away (210K to 18K tokens)", then the handoff path when whatsnext reported one. */
export function compactedText(o: { before: number; after: number; handoff?: string }) {
  const k = (n: number) => `${Math.round(n / 1000)}K`
  const base = `Claude compacted this while you were away (${k(o.before)} to ${k(o.after)} tokens).`
  return o.handoff ? `${base} Handoff: ${o.handoff}` : base
}

// ---- How long the session will probably sit idle -------------------------------

/** Idle gaps shorter than this are a pause, not an absence: they are not recorded. */
export const IDLE_GAP_MIN = 5 * MIN
/** How many of the latest gaps in a project the estimate reads. */
export const IDLE_GAPS_KEPT = 20
/** Fewer recorded gaps than this say nothing about a habit: the estimate is the cap. */
export const IDLE_MIN_GAPS = 5
/** The longest idle time the estimate gives. */
export const IDLE_CAP = 8 * HOUR
/** A compaction pays only when keeping the cache warm over the expected idle time costs at least this many times what it costs. */
export const COMPACT_VALUE = 3

/** The latest gaps, oldest first, with `gap` added when it is long enough to be an absence. */
export function addGap(gaps: readonly number[], gap: number): number[] {
  const kept = gaps.filter(g => Number.isFinite(g) && g > 0)
  return (Number.isFinite(gap) && gap >= IDLE_GAP_MIN ? [...kept, gap] : kept).slice(-IDLE_GAPS_KEPT)
}

/** The expected idle time E, in ms: the median of the last 20 recorded gaps, at most 8 hours; fewer than 5 gaps: 8 hours. */
export function idleEstimate(gaps: readonly number[]): number {
  const sorted = gaps.filter(g => Number.isFinite(g) && g > 0).slice(-IDLE_GAPS_KEPT).sort((a, b) => a - b)
  if (sorted.length < IDLE_MIN_GAPS) return IDLE_CAP
  const mid = sorted.length >> 1
  const median = sorted.length % 2 ? (sorted[mid] as number) : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2
  return Math.min(IDLE_CAP, median)
}

/**
 * Is a compaction before the cache goes cold worth it? Keeping warm for the expected idle time E costs ceil(E / ttl)
 * requests of `ping` each; a compaction costs `compact`, and the summary it leaves is read cold once (`summaryCold`).
 * Compact only when keeping warm costs at least COMPACT_VALUE times that.
 */
export function compactWorth(o: { estimate: number; ttl: number; ping: number; compact: number; summaryCold: number }) {
  const keepWarm = Math.ceil(o.estimate / o.ttl) * o.ping
  const cost = o.compact + o.summaryCold
  return { worth: keepWarm >= COMPACT_VALUE * cost, keepWarm, cost }
}

// ---- The person's usual start time -------------------------------------------

export const START_DAYS = 14
/** Fewer days of runs than this say nothing about a habit. */
export const START_MIN_DAYS = 5
/** Used until the log shows a habit: 9:00 local time. */
export const DEFAULT_START = 9 * 60

type Stamped = { at: string; submittedAt?: string; kind?: string }

/**
 * The time of day the person usually sends their first prompt: the median, over the last 14 days of the run log, of each
 * day's first prompt (local time; the prompt's `submittedAt`, else the line's `at`), rounded to 15 minutes. As minutes
 * after midnight. Fewer than 5 days of runs: 9:00.
 */
export function usualStart(lines: readonly Stamped[], now: number): { minutes: number; days: number; fallback: boolean } {
  const first = new Map<string, number>()
  for (const l of lines) {
    if ((l.kind ?? 'run') !== 'run') continue
    const t = Date.parse(l.submittedAt ?? l.at)
    if (!Number.isFinite(t) || t > now || now - t > START_DAYS * DAY) continue
    const d = new Date(t)
    const day = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    const minute = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60
    const had = first.get(day)
    if (had === undefined || minute < had) first.set(day, minute)
  }
  const days = first.size
  if (days < START_MIN_DAYS) return { minutes: DEFAULT_START, days, fallback: true }
  const sorted = [...first.values()].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  const median = sorted.length % 2 ? (sorted[mid] as number) : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2
  return { minutes: (Math.round(median / 15) * 15) % (24 * 60), days, fallback: false }
}

/** The next time the clock reads `minutes` after midnight (local time) after `from`; `tomorrow` says it is on the next calendar day. */
export function nextStart(from: number, minutes: number) {
  const d = new Date(from)
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0)
  if (d.getTime() <= from) d.setDate(d.getDate() + 1)
  const today = new Date(from)
  const tomorrow = d.getDate() !== today.getDate() || d.getMonth() !== today.getMonth() || d.getFullYear() !== today.getFullYear()
  return { at: d.getTime(), tomorrow }
}

/** "9:15", "14:05": local time, 24-hour clock. */
export function clockText(ms: number) {
  const d = new Date(ms)
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** "3:45 PM", "12:05 AM": local time, 12-hour clock. */
export function clock12(ms: number) {
  const d = new Date(ms)
  const h = d.getHours() % 12 || 12
  return `${h}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'AM' : 'PM'}`
}

/** "3:45p", "12:05a": the Cache row's short 12-hour clock. */
export function clockShort(ms: number) {
  const d = new Date(ms)
  return `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}${d.getHours() < 12 ? 'a' : 'p'}`
}

/** True when two times fall on the same local calendar day. */
const sameDay = (a: number, b: number) => {
  const x = new Date(a)
  const y = new Date(b)
  return x.getDate() === y.getDate() && x.getMonth() === y.getMonth() && x.getFullYear() === y.getFullYear()
}

// ---- The offer ---------------------------------------------------------------

export type Choice = { id: string; label: string; /** Where keeping warm ends, for a duration. */ endsAt?: number; cost?: number }

/** How long a duration is, by id, for the offer: 2 and 8 hours on a 1-hour cache; 30 min and 1 hour on a 5-minute one. */
const DURATIONS: Record<'long' | 'short', readonly { id: string; ms: number; name: string }[]> = {
  long: [
    { id: '2h', ms: 2 * HOUR, name: '2 hours' },
    { id: '8h', ms: 8 * HOUR, name: '8 hours' },
  ],
  short: [
    { id: '30m', ms: 30 * MIN, name: '30 min' },
    { id: '1h', ms: HOUR, name: '1 hour' },
  ],
}

/**
 * The keep-warm choices for the offer, each with its price: only those that cost less than coming back cold. On a 1-hour
 * cache they are 2 h, 8 h and until the person's usual start time; on a 5-minute cache 30 min and 1 h, so a 5-minute
 * cache never offers more than break-even. `tag` writes a cost for a button.
 *
 * Each label gives the clock time keeping warm ends ("Keep warm to 16:00 ($0.06)"), counted from the turn's end, so it
 * never goes stale; " tomorrow" follows when that is a later calendar day than the turn's end. Two choices that end at the
 * same minute are one choice: the first stays.
 */
export function keepWarmChoices(o: { ttl: number; endedAt: number; cold: number; ping: number; startMinutes: number; tag: (usd: number) => string }): Choice[] {
  const long = o.ttl >= HOUR
  const out: Choice[] = []
  const seen = new Set<string>()
  const add = (id: string, ms: number) => {
    const plan = warmPlan({ ms, ttl: o.ttl, cold: Infinity, ping: o.ping, endedAt: o.endedAt })
    if (plan.pings < 1 || plan.cost >= o.cold) return
    const end = o.endedAt + ms
    const until = `${clockText(end)}${sameDay(end, o.endedAt) ? '' : ' tomorrow'}`
    if (seen.has(until)) return
    seen.add(until)
    out.push({ id, label: `Keep warm to ${until} (${o.tag(plan.cost)})`, endsAt: end, cost: plan.cost })
  }
  for (const d of DURATIONS[long ? 'long' : 'short']) add(d.id, d.ms)
  if (long) {
    const next = nextStart(o.endedAt, o.startMinutes)
    // Shorter than the 2 h choice, it would be the same choice twice.
    if (next.at - o.endedAt > 2 * HOUR) add('start', next.at - o.endedAt)
  }
  return out
}

// ---- The Cache timer (ADR 0094, group 3) ---------------------------------------------

/** Claude Code compacts an idle session this long after its last request (measured; see COMPACT_GAP_MIN). */
export const IDLE_COMPACT_AFTER = 54 * MIN

/**
 * The Cache row after every main-chat turn: "Goes cold at 11:12 PM · coming back then costs ~$0.40 · context 32%". A clock
 * time, never a countdown: the terminal band redraws only on events, so a countdown would go stale. `cost` is the cold cost as
 * the caller writes it ("~$0.40", "~2%"); `percent` is how full the conversation is, left out when the window is not known.
 */
export function timerText(o: { coldAt: number; cost: string; percent?: number; bar?: string; warm?: string }) {
  const bar = o.bar ? `${o.bar} ` : ''
  // `warm`: what replying now costs, beside what coming back cold costs.
  if (o.warm) return `${bar}now ${o.warm} · cold ${clockShort(o.coldAt)} ${o.cost}`
  return `${bar}cold ${clockShort(o.coldAt)} · return ${o.cost}`
}

/** The context share shows on the Cache row only from this percent: below it, compacting saves little (the first context-warning step). */
export const CONTEXT_SHOWN_FROM = 40

/** " · context 52%" from CONTEXT_SHOWN_FROM up, else nothing. */
const contextPart = (percent: number | undefined) => (percent === undefined || percent < CONTEXT_SHOWN_FROM ? '' : ` · context ${percent}%`)

/**
 * The timer row once the cache has gone cold, for a chat too small for the cold-compact tip, with advice: continuing costs one reload
 * (`cost`, "~$0.40" or "~2%"), a new topic is a fresh start. `handoff`: whatsnext can save a note (`offer`), already did (`saved`),
 * or is not here (`none`).
 */
export function coldRowText(o: { coldAt: number; cost: string; handoff: 'offer' | 'saved' | 'none' }) {
  const head = `Cold since ${clockShort(o.coldAt)} · continue ${o.cost}`
  if (o.handoff === 'saved') return `${head} · handoff saved · new topic? Clear chat`
  return `${head} · new topic? Clear chat${o.handoff === 'offer' ? ' · pausing? Save a handoff' : ''}`
}

/** The same row while Claude Code's idle compact will run by itself: "Claude Code compacts this at about 12:05 AM · context 52%". */
export function idleCompactTimerText(o: { at: number; percent?: number }) {
  return `Claude Code compacts this ~${clockShort(o.at)}`
}

/** The idle-compact row once that time has passed: "Claude Code compacted this at about 12:05 AM · context 52%". */
export function idleCompactDoneText(o: { at: number; percent?: number }) {
  return `Claude Code compacted this ~${clockShort(o.at)}`
}

/**
 * The offer's line, under the band's Cache label: "Goes cold in 42 min (14:55) · coming back after costs ~2%". `endedAt`
 * is when the turn ended; the cache goes cold one `ttl` later. `now` sets the minutes left, never below 1 while the cache
 * is warm, and the clock time in brackets stays true however long the row shows. `cost` is the cold cost as the caller
 * writes it ("about $1.10", "~2%"). On a 5-minute cache it adds where keeping warm stops paying, also as a clock time.
 */
export function offerText(o: { ttl: number; endedAt: number; cost: string; breakEven: number; now: number; warm?: string }) {
  // `warm`: what replying now costs; the countdown already says when, so the clock goes.
  if (o.warm) return `${offerCountdown(o).text} · now ${o.warm} · cold ${o.cost}`
  return `${offerCountdown(o).text} · cold ${clockShort(o.endedAt + o.ttl)} · return ${o.cost}`
}

/**
 * The offer's countdown, the part of its line the band colors (P-5): "42 min ▰▰▰▰▰▰▰▱▱▱". Minutes round up and never
 * read 0 while the cache is warm; the bar is the share of the cache life left (coldBar).
 */
export function offerCountdown(o: { ttl: number; endedAt: number; now: number }): { text: string; color: ColdTone } {
  const left = Math.max(1, Math.ceil((o.endedAt + o.ttl - o.now) / MIN))
  // The minutes never read 0, so the bar keeps one cell with them.
  const b = coldBar(o.endedAt + o.ttl, Math.min(o.now, o.endedAt + o.ttl - 1), o.ttl)
  return { text: `${b.bar} ${left}m`, color: b.tone }
}

/** How long after a turn ends the offer shows on a cache of 1 hour or more: the person may be about to send a prompt, and the offer would only be in the way. */
export const OFFER_AFTER_MS = 5 * MIN

/** When the offer shows, for a turn that ended at `endedAt`: at once on a cache under 1 hour, `OFFER_AFTER_MS` later on a longer one. */
export const offerAt = (endedAt: number, ttl: number) => (ttl >= HOUR ? endedAt + OFFER_AFTER_MS : endedAt)

/** The theme colors the offer's countdown takes: green with over half the cache life left, yellow down to a fifth, red under it. */
export type ColdTone = 'success' | 'warning' | 'error'
/** Cells in the countdown bar. */
export const COLD_BAR_CELLS = 5

/**
 * The share of the cache life left at `now`, for a cache warm until `coldAt` with a life of `ttl`, as a 10-cell bar:
 * "▰▰▰▰▰▰▰▱▱▱" at 42 of 60 minutes. Cells round to the nearest, and any time left shows at least one. `tone` is its color.
 */
export function coldBar(coldAt: number, now: number, ttl: number): { bar: string; tone: ColdTone } {
  const left = Math.max(0, coldAt - now)
  const share = ttl > 0 ? Math.min(1, left / ttl) : 0
  const cells = left > 0 ? Math.max(1, Math.round(share * COLD_BAR_CELLS)) : 0
  return { bar: '▰'.repeat(cells) + '▱'.repeat(COLD_BAR_CELLS - cells), tone: share > 0.5 ? 'success' : share >= 0.2 ? 'warning' : 'error' }
}

/**
 * The band while keeping warm: "Warm until 14:05 · ~0.1% used", "· ~$0.04", "· $0.04", "· $0.00". `used` is what the
 * requests cost, as the caller writes it ("~0.1% used", "~$0.04", "$0.04", or the zero text before the first request).
 * No countdown: keep warm refreshes the cache before it goes cold, so the time that matters is when it stops (P-5).
 */
export function warmingText(o: { until: number; used: string }) {
  return `Warm until ${clockText(o.until)} · ${o.used}`
}

/** How a keep-warm run ends on the band: "Stopped keeping warm · ~0.1% used." `what` is the end's words, without a full stop. */
export const warmEndText = (what: string, used: string | undefined) => `${what} · ${used ?? 'nothing used'}.`

// ---- What the person picks ---------------------------------------------------

/** A log line as the offer's history reads it: a `cold` line carries the choice pressed, or `ignored`. */
type Answered = { at: string; kind?: string; choice?: string }

/** The offers' outcomes in the log, oldest first. */
const outcomes = (lines: readonly Answered[]) =>
  lines
    .filter(l => l.kind === 'cold' && typeof l.choice === 'string')
    .sort((a, b) => (Date.parse(a.at) || 0) - (Date.parse(b.at) || 0))
    .map(l => l.choice as string)

/** Offers that were pressed, not ignored. */
const pressed = (lines: readonly Answered[]) => outcomes(lines).filter(c => c !== 'ignored')

/** The one button looks back over this many answered offers. */
export const LEARN_OVER = 10

/**
 * The choice the person picked most often in their last 10 answered offers (any session), counting only the choices in
 * `among`: those this offer has. A tie goes to the one picked most recently. Undefined with no history or no match.
 */
export function learnedChoice(lines: readonly Answered[], among: readonly string[]): string | undefined {
  const last = pressed(lines).slice(-LEARN_OVER)
  let best: { id: string; count: number; latest: number } | undefined
  for (const id of new Set(last)) {
    if (!among.includes(id)) continue
    const count = last.filter(c => c === id).length
    const latest = last.lastIndexOf(id)
    if (!best || count > best.count || (count === best.count && latest > best.latest)) best = { id, count, latest }
  }
  return best?.id
}

/** The /config row value a choice stands for; a choice with none (a keep-warm until the usual start, let it go cold) is not here. */
export const ROW_OF: Readonly<Record<string, string>> = { '2h': 'keep warm 2 h', '8h': 'keep warm 8 h', handoff: 'save a handoff', compact: 'compact' }

/** The same answer this many offers in a row makes the person a standing-rule offer. */
export const ALWAYS_AFTER = 3

const ALWAYS: Readonly<Record<string, string>> = { '2h': 'Always keep warm 2 hours?', '8h': 'Always keep warm 8 hours?', handoff: 'Always save a handoff?', compact: 'Always compact?' }

/** The standing-rule question for a choice: "Always keep warm 2 hours?", "Always save a handoff?", "Always compact?". */
export const alwaysText = (choice: string) => ALWAYS[choice] ?? ''

/** The choice to ask "Always …?" about: the last 3 answered offers were that one choice, it has a row value, this offer has it, and it was not asked about before. */
export function standingChoice(lines: readonly Answered[], among: readonly string[], asked: readonly string[]): string | undefined {
  const last = pressed(lines).slice(-ALWAYS_AFTER)
  const id = last[0]
  if (last.length < ALWAYS_AFTER || id === undefined || !last.every(c => c === id)) return undefined
  return id in ROW_OF && among.includes(id) && !asked.includes(id) ? id : undefined
}

/** This many offers in a row with no answer make the person a back-off offer. */
export const BACK_OFF_AFTER = 5

/** True when the last 5 offers were all ignored. */
export const ignoredLately = (lines: readonly Answered[]) => {
  const last = outcomes(lines).slice(-BACK_OFF_AFTER)
  return last.length === BACK_OFF_AFTER && last.every(c => c === 'ignored')
}

/** What a row value does at a turn's end: `warm` has the hours, or `untilStart` (the usual start time, at most the hours); `pays` is keep warm while it pays (P-40). A handoff without whatsnext is a compaction. */
export type ColdPlan = { action: 'ask' | 'warm' | 'pays' | 'handoff' | 'compact' | 'off'; hours?: number; untilStart?: true }

/**
 * How long a keep-warm plan pings after a turn that ended at `endedAt`: its hours (8 unless set), and for "until my usual
 * start" no later than the next time the clock reads `startMinutes`.
 */
export function planLength(plan: ColdPlan, endedAt: number, startMinutes: number): number {
  const hours = (plan.hours ?? 8) * 60 * 60_000
  return plan.untilStart ? Math.min(hours, nextStart(endedAt, startMinutes).at - endedAt) : hours
}

export function coldPlan(value: string, whatsnext: boolean): ColdPlan {
  switch (value) {
    case 'while it pays':
      return { action: 'pays' }
    case 'keep warm 2 h':
      return { action: 'warm', hours: 2 }
    case 'keep warm 8 h':
      return { action: 'warm', hours: 8 }
    case 'keep warm until my usual start':
      return { action: 'warm', hours: 8, untilStart: true }
    case 'save a handoff':
      return { action: whatsnext ? 'handoff' : 'compact' }
    case 'compact':
      return { action: 'compact' }
    case 'off':
      return { action: 'off' }
    default:
      return { action: 'ask' }
  }
}

// ---- Keep warm while it pays (P-40) -------------------------------------------
//
// The default of Before the cache goes cold. At each time a keep-warm request is due, the person's own record decides: it
// goes out only when the chance they come back before the next expiry, times what a cold return costs, is at least twice
// what the request costs. The record is the run log's `idle` lines: one per idle stretch, however it ended.

/** One idle stretch as the chance reads it: how long the person was away, and how it ended (`never`: the session ended or died with no return). */
export type Stretch = { gapMs: number; ended: 'warm' | 'cold' | 'never' }

/** Stretches this old, at most, count. */
export const STRETCH_DAYS = 30
/** Fewer stretches than this in the record, and the rule uses a fixed plan instead of a chance. */
export const PAYS_MIN_STRETCHES = 20
/** The chance of a later return the compaction gate uses until the record has PAYS_MIN_STRETCHES stretches. */
export const PAYS_PRIOR = 0.25
/** A request goes out when the chance times a cold return is at least this many times its cost. */
export const PAYS_MARGIN = 2
/** The most requests the rule sends in one stretch (the Extend button goes beyond this). */
export const PAYS_MAX = 2
/** The self-check looks at keep warm's runs once there are this many. */
export const PAYS_CHECK_RUNS = 10

type IdleLine = { at: string; kind?: string; gapMs?: unknown; ended?: unknown; billing?: unknown }

/** The stretches in the run log for this billing: `idle` lines of the last 30 days, at least IDLE_GAP_MIN long. */
export function stretchesOf(lines: readonly IdleLine[], billing: string, now: number): Stretch[] {
  const out: Stretch[] = []
  for (const l of lines) {
    if (l.kind !== 'idle' || l.billing !== billing) continue
    const at = Date.parse(l.at)
    const gap = l.gapMs
    if (!Number.isFinite(at) || now - at > STRETCH_DAYS * DAY || typeof gap !== 'number' || !Number.isFinite(gap) || gap < IDLE_GAP_MIN) continue
    if (l.ended !== 'warm' && l.ended !== 'cold' && l.ended !== 'never') continue
    out.push({ gapMs: gap, ended: l.ended })
  }
  return out
}

/** A run line as the backfill reads it. */
type BackfillRun = { at: string; kind?: string; session?: string; submittedAt?: string; aborted?: boolean; after?: unknown; context?: number; contextEnd?: number; history?: unknown }

/** One idle stretch made from the run log's earlier runs: an `idle` line marked `history`. */
export type HistoryStretch = {
  at: string
  kind: 'idle'
  session: string
  gapMs: number
  ended: 'cold' | 'never'
  hour: number
  weekday: number
  billing: 'api' | 'subscription'
  context: number
  cold: number
  history: true
}

/**
 * The idle stretches the run log's runs of the last STRETCH_DAYS days imply, so a new install does not start with an empty record.
 * Per session, in time order: a stretch from one run's end to the next run's start (its `submittedAt`, else its `at`) when it is at
 * least IDLE_GAP_MIN long, `cold` (the chance only tells returned from never); the session's last run, when it ended over IDLE_CAP
 * ago, gives a `never` stretch as long as the time since. Empty when `history` lines are already there.
 */
export function backfillLines(lines: readonly BackfillRun[], now: number): HistoryStretch[] {
  if (lines.some(l => l.kind === 'idle' && l.history === true)) return []
  const bySession = new Map<string, { end: number; start: number; line: BackfillRun }[]>()
  for (const l of lines) {
    if ((l.kind !== undefined && l.kind !== 'run') || l.aborted === true) continue
    const end = Date.parse(l.at)
    if (!Number.isFinite(end) || now - end > STRETCH_DAYS * DAY) continue
    const submitted = typeof l.submittedAt === 'string' ? Date.parse(l.submittedAt) : NaN
    const key = l.session || 'unknown'
    bySession.set(key, [...(bySession.get(key) ?? []), { end, start: Number.isFinite(submitted) ? submitted : end, line: l }])
  }
  const out: HistoryStretch[] = []
  for (const [session, runs] of bySession) {
    runs.sort((a, b) => a.end - b.end)
    runs.forEach((r, i) => {
      const next = runs[i + 1]
      const gap = next ? next.start - r.end : now - r.end
      if (next ? gap < IDLE_GAP_MIN : gap <= IDLE_CAP) return
      const d = new Date(r.end)
      const context = r.line.contextEnd ?? r.line.context
      out.push({ at: new Date(next ? next.start : r.end + IDLE_CAP).toISOString(), kind: 'idle', session, gapMs: gap, ended: next ? 'cold' : 'never', hour: d.getHours(), weekday: d.getDay(), billing: r.line.after ? 'subscription' : 'api', context: typeof context === 'number' && Number.isFinite(context) ? context : 0, cold: 0, history: true })
    })
  }
  return out.sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
}

/** The stretches still going at `at`: a return needs a gap past it; a stretch that never returned counts to its end, `at` included. */
const atRisk = (stretches: readonly Stretch[], at: number) => stretches.filter(s => (s.ended === 'never' ? s.gapMs >= at : s.gapMs > at))

/**
 * The chance the person comes back in the `ttlMs` after `elapsedMs` of idling: among the stretches still going at `elapsedMs`,
 * the share that returned with `elapsedMs` < gap <= `elapsedMs + ttlMs`. `n` is how many were still going. No stretch: p is 0.
 */
export function returnChance(stretches: readonly Stretch[], elapsedMs: number, ttlMs: number): { p: number; n: number } {
  const risk = atRisk(stretches, elapsedMs)
  const back = risk.filter(s => s.ended !== 'never' && s.gapMs <= elapsedMs + ttlMs).length
  return { p: risk.length ? back / risk.length : 0, n: risk.length }
}

/** The chance the person comes back at any time after `atMs`: among the stretches still going then, the share that returned. */
export function laterChance(stretches: readonly Stretch[], atMs: number): { p: number; n: number } {
  const risk = atRisk(stretches, atMs)
  const back = risk.filter(s => s.ended !== 'never').length
  return { p: risk.length ? back / risk.length : 0, n: risk.length }
}

/**
 * Does the request due at decision point `k` (at `k * pingEvery(ttl)` after the turn ended) go out? Before PAYS_MIN_STRETCHES
 * stretches are logged: one request at k = 1 on a cache of 1 hour or more, none on a shorter one. After: when the return chance
 * times a cold return is at least PAYS_MARGIN times the request's cost. The cap (PAYS_MAX) and break-even are the caller's.
 */
export function paysSend(o: { stretches: readonly Stretch[]; k: number; ttl: number; cold: number; ping: number }) {
  if (o.stretches.length < PAYS_MIN_STRETCHES) return { send: o.ttl >= HOUR && o.k === 1, early: true, p: undefined as number | undefined, n: o.stretches.length }
  const { p, n } = returnChance(o.stretches, o.k * pingEvery(o.ttl), o.ttl)
  return { send: p * o.cold >= PAYS_MARGIN * o.ping, early: false, p: p as number | undefined, n }
}

/**
 * The gate before an expiry no request covers: compact when the chance of coming back after it, times what the compaction
 * saves on that return (a cold read of the conversation less a cold read of the summary), is more than the compaction costs.
 * `atMs` is the expiry, from the turn's end. Before PAYS_MIN_STRETCHES stretches the chance is PAYS_PRIOR.
 */
export function compactGate(o: { stretches: readonly Stretch[]; atMs: number; cold: number; summaryCold: number; compact: number }) {
  const early = o.stretches.length < PAYS_MIN_STRETCHES
  const later = early ? { p: PAYS_PRIOR, n: o.stretches.length } : laterChance(o.stretches, o.atMs)
  const gain = later.p * (o.cold - o.summaryCold)
  return { pays: gain > o.compact, early, p: later.p, n: later.n, gain }
}

type PaysLine = { at: string; kind?: string; pays?: unknown; warmRun?: string; overhead?: unknown; saved?: unknown }

/**
 * The self-check: over the last 30 days, the runs of the lines the rule wrote (`pays`, distinct `warmRun`), and what they
 * saved less what they cost. With PAYS_CHECK_RUNS runs or more and a net below zero, `paused` is true: no more idle requests.
 */
export function paysCheck(lines: readonly PaysLine[], now: number) {
  const mine = lines.filter(l => l.pays === true && (l.kind === 'warm' || l.kind === 'warmSaved') && now - Date.parse(l.at) <= STRETCH_DAYS * DAY)
  const runs = new Set(mine.map(l => l.warmRun).filter((r): r is string => typeof r === 'string')).size
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
  const net = mine.reduce((n, l) => n + (l.kind === 'warmSaved' ? num(l.saved) : -num(l.overhead)), 0)
  return { runs, net, paused: runs >= PAYS_CHECK_RUNS && net < 0 }
}

/**
 * The requests "while it pays" sends in one stretch, as it would have run with only `before` in the record: one at each decision
 * point while the person is still away, until a decision says no, PAYS_MAX or break-even. `gateAt` is where it stopped with the
 * person still away (the expiry no request covers), undefined when the stretch ended first.
 */
export function paysRun(s: Stretch, before: readonly Stretch[], o: { ttl: number; cold: number; ping: number }) {
  const every = pingEvery(o.ttl)
  const most = breakEvenPings(o.cold, o.ping)
  const back = s.ended !== 'never'
  const alive = (at: number) => (back ? s.gapMs > at : s.gapMs >= at)
  let sent = 0
  let gateAt: number | undefined
  for (let k = 1; alive(k * every); k++) {
    if (sent < PAYS_MAX && sent < most && paysSend({ stretches: before, k, ttl: o.ttl, cold: o.cold, ping: o.ping }).send) {
      sent += 1
      continue
    }
    gateAt = k * every
    break
  }
  return { sent, gateAt }
}

/** What the rule, or the old default, did over a list of stretches: requests sent, what they and any compactions cost, what the returns saved, compactions made, and saved less cost. */
export type Replay = { requests: number; cost: number; saved: number; compacts: number; net: number }
type ReplayPrices = { ttl: number; cold: number; ping: number; compact: number; summaryCold: number }

/**
 * Plays the rule over `list` in order, as it would have run: each stretch's decisions read only the stretches before it, so the
 * first PAYS_MIN_STRETCHES behave as the rule does before it has a record. A request pays when the person comes back after the
 * cache would have expired without it and before it expires with it (saving a cold return); a compaction pays when they come
 * back after the expiry (saving a cold read of the conversation less one of the summary).
 */
export function replayPays(list: readonly Stretch[], o: ReplayPrices): Replay {
  const every = pingEvery(o.ttl)
  const lead = leadMs(o.ttl)
  const r = { requests: 0, cost: 0, saved: 0, compacts: 0 }
  list.forEach((s, i) => {
    const before = list.slice(0, i)
    const back = s.ended !== 'never'
    const { sent, gateAt } = paysRun(s, before, o)
    r.requests += sent
    r.cost += sent * o.ping
    const lastRefresh = sent * every
    if (back && sent > 0 && s.gapMs > o.ttl && s.gapMs <= lastRefresh + o.ttl) r.saved += o.cold
    if (gateAt !== undefined && compactGate({ stretches: before, atMs: gateAt + lead, cold: o.cold, summaryCold: o.summaryCold, compact: o.compact }).pays) {
      r.compacts += 1
      r.cost += o.compact
      if (back && s.gapMs > gateAt + lead) r.saved += o.cold - o.summaryCold
    }
  })
  return { ...r, net: r.saved - r.cost }
}

/** The old default on the same stretches: a request every pingEvery until 8 hours, cut at break-even, whatever the person's record. */
export function replayOld(list: readonly Stretch[], o: ReplayPrices): Replay {
  const every = pingEvery(o.ttl)
  const planned = warmPlan({ ms: IDLE_CAP, ttl: o.ttl, cold: o.cold, ping: o.ping, endedAt: 0 }).pings
  const r = { requests: 0, cost: 0, saved: 0 }
  for (const s of list) {
    const back = s.ended !== 'never'
    let sent = 0
    while (sent < planned && (back ? s.gapMs > (sent + 1) * every : s.gapMs >= (sent + 1) * every)) sent += 1
    r.requests += sent
    r.cost += sent * o.ping
    if (back && sent > 0 && s.gapMs > o.ttl && s.gapMs <= sent * every + o.ttl) r.saved += o.cold
  }
  return { ...r, compacts: 0, net: r.saved - r.cost }
}
