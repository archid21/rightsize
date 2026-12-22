import type { RightsizeTaskType as TaskType, RightsizeTier as Tier } from '../types'
import { TASK_TYPES, TIERS, isLevel, isTaskType, isTier, modelVersion, versionKey } from './cost'
import type { RunLine } from './report'

// How often the rater (Haiku) was wrong, scored against what happened. Each rated
// turn, 👍/👎 and Sonnet spot-check in the run log is one outcome for a task type and
// model: a hit when the rater's judgement held, a miss when it did not. Pure
// functions, no engine calls.

/** Per `${type}:${tier}`, the outcomes seen and how many were misses. */
export type Rates = Record<string, { n: number; misses: number }>

/** Outcomes a key needs before its own rate is used. */
export const MISS_MIN = 5

/** The tasks a research prior stands for: the most any profile asks for, so every profile can start from it. */
export const PRIOR_N = 10

// Research priors: the share of misses each kind of work had on a cheaper model in rightsize's own research,
// where the strongest model did the same work reliably. Every profile starts from them. A prior counts as
// PRIOR_N pseudo-tasks; every real outcome on this machine pushes one out, and with PRIOR_N real outcomes only
// this machine's log is left. Work with no prior waits for its own log. Opus and Fable are the reference: none.
export const RESEARCH_PRIORS: Readonly<Record<string, number>> = {
  'lookup:haiku': 0,
  'search:haiku': 0,
  'bulk-edit:haiku': 0,
  'debug:haiku': 0,
  'refactor:haiku': 0,
  'feature:haiku': 0,
  /** Reviews hunt subtle bugs, which a Haiku-level read tends to miss. */
  'review:haiku': 0.8,
  /** Writing is judged on style. The research could not tell models apart on it, so this is a starting guess. */
  'writing:haiku': 0.5,
  'lookup:sonnet': 0,
  'search:sonnet': 0,
  'bulk-edit:sonnet': 0,
  'debug:sonnet': 0,
  'refactor:sonnet': 0,
  'feature:sonnet': 0,
  'review:sonnet': 0.3,
}

export const missKey = (type: string, tier: string) => `${type}:${tier}`

/** A route's research prior, or undefined: a tier on another version than the research's has none (P-77). */
const priorFor = (key: string, current?: Versions): number | undefined => {
  const tier = key.split(':')[1] ?? ''
  return current !== undefined && currentVersion(current, tier) !== researchVersion(tier) ? undefined : RESEARCH_PRIORS[key]
}

// Model versions (P-77). Misses, pauses and probation belong to a model VERSION: a new version starts with a clean slate.
/** The version each model family is on now, by version key (`claude-sonnet-5-6`); a family not listed has not been seen yet and stands on the research's. */
export type Versions = Partial<Record<Tier, string>>

/**
 * The versions rightsize's research ran on. They move only when the research is run again, not when a newer model comes out
 * (ADR 0113): the priors, and the log lines from before lines carried a `model`, are these versions' results and no other's.
 */
export const RESEARCHED: Record<Tier, readonly [number, number]> = { haiku: [5, 5], sonnet: [5, 5], opus: [5, 5], fable: [5, 2] }

/** The version key of `tier` the research priors are for, and the one a log line with no `model` stands for. */
export const researchVersion = (tier: string): string => (isTier(tier) ? versionKey(tier, RESEARCHED[tier]) : '')

/** The version `tier` is on now: the one in `current`, else the research's. */
export const currentVersion = (current: Versions | undefined, tier: string): string => (isTier(tier) ? current?.[tier] : undefined) ?? researchVersion(tier)

/** The version key a model ID names for `tier`, or undefined when it names none or another family. */
export function versionOfModel(model: string | null | undefined, tier: string): string | undefined {
  const mv = modelVersion(model)
  return mv && mv.tier === tier ? versionKey(mv.tier, mv.v) : undefined
}

/** The version a run line's route ran on: its own `model` (a hand-down's helper, else the main chat), else the research's (a line from before P-77). */
const lineVersion = (l: RunLine, tier: string) => versionOfModel(l.model, tier) ?? researchVersion(tier)

// Unsure lowerings (P-83, ADR 0096): a prompt the rater was not sure of, planned as "lower effort", is lowered one level with its
// own miss bucket, `unsure:${type}:${tier}`. Its run line carries `unsureTry`: 'lowered', or 'paused' when the bucket was paused
// and the prompt was left as it was. Both enter the bucket's window; neither enters the normal bucket.

/** The prompts an unsure bucket is judged on: the last ten, lowered or left. */
export const UNSURE_WINDOW = 10

export const unsureKey = (type: string, tier: string) => `unsure:${type}:${tier}`

const delegateTier = (l: RunLine) => {
  const t = (l.route ?? '').startsWith('delegate:') ? (l.route ?? '').slice('delegate:'.length) : ''
  return isTier(t) ? t : undefined
}

type Outcome = { type: TaskType; tier: Tier; miss: boolean }
/** An outcome, the task it belongs to (a run's task, its own id before 0.8; a feedback's run's; a check is a task of its own), and where it came from. */
type Counted = [Outcome, string, 'auto' | 'verdict', string, string]

/** The model a run's work ran on: a hand-off's subagent, else the main chat. */
const workedOn = (l: RunLine) => delegateTier(l) ?? (isTier(l.tier) ? l.tier : undefined)

// What one run line says about the rater, apart from feedback. A test run that failed at the turn's end is a miss on a
// cheaper route (the objective outcome); one that passed is not read as a hit on its own, since rework may have come first.
function ofRun(l: RunLine): Outcome | undefined {
  // A lowering the person chose at the Big-turn warning (P-46, since removed; older lines) says nothing about the rater.
  // An unsure lowering has its own bucket (unsureOutcomes).
  if (l.aborted || l.loweredBy === 'you' || l.unsureTry || !isTaskType(l.type)) return undefined
  const type = l.type
  const tier = isTier(l.tier) ? l.tier : undefined
  const raised = (l.escalations?.length ?? 0) > 0
  const failed = l.tests === 'failed'
  // Handed to a cheaper model: more than one subagent call is rework.
  const sub = delegateTier(l)
  if (sub && l.change === 'delegate-down') return { type, tier: sub, miss: (l.agentCalls ?? 0) > 1 || failed }
  if (!tier) return undefined
  // Lowered: it had to step back up after a tool error, or was raised mid-turn. Stepping up on the 5-step rule alone is not a miss.
  if (l.change === 'lower') return { type, tier, miss: (l.steppedUp === true && l.steppedUpBy !== 'steps') || raised || failed }
  // Left in the main chat unchanged: only a mid-turn raise says the rating was wrong.
  if (!sub && (l.change ?? 'none') === 'none' && raised) return { type, tier, miss: true }
  return undefined
}

// A Sonnet check: for each model Haiku named a level for, a miss where Sonnet says it would struggle.
function ofCheck(l: RunLine): Outcome[] {
  if (!isTaskType(l.type) || !l.fit || !l.check?.fit) return []
  const out: Outcome[] = []
  for (const tier of TIERS) {
    const [first, second] = [l.fit[tier], l.check.fit[tier]]
    if (!isLevel(first) || second === undefined) continue
    out.push({ type: l.type, tier, miss: second === null })
  }
  return out
}

/** Sonnet's spot-checks that compared at least one model, and how many of them agreed with Haiku on every model. */
export function checkTotals(lines: readonly RunLine[]) {
  let n = 0
  let agreed = 0
  for (const l of lines) {
    if (l.kind !== 'check') continue
    const o = ofCheck(l)
    if (!o.length) continue
    n += 1
    if (!o.some(x => x.miss)) agreed += 1
  }
  return { n, agreed }
}

// Every outcome in the log, in order, with its task. With `current`, only outcomes on the version each model family is on now
// (P-77): the others belong to an older version and say nothing about this one.
function counted(lines: readonly RunLine[], current?: Versions): Counted[] {
  const out: Counted[] = []
  const runs = new Map<string, RunLine>()
  const verdicts = new Map<string, { value: 'up' | 'down'; at: string }>()
  // A correction counts once per run, and a verdict on that run stands over it.
  const corrected = new Map<string, Counted>()
  const taskOf = (l: RunLine, i: number) => l.task ?? l.id ?? `line ${i}`
  // A check line names no model of its own: the versions it recorded, else the research's.
  const checkVersion = (l: RunLine, tier: Tier) => l.versions?.[tier] ?? researchVersion(tier)
  const keep = (c: Counted) => current === undefined || c[4] === currentVersion(current, c[0].tier)
  lines.forEach((l, i) => {
    const kind = l.kind ?? 'run'
    if (kind === 'run') {
      const o = ofRun(l)
      if (o) out.push([o, taskOf(l, i), 'auto', l.at, lineVersion(l, o.tier)])
      if (l.id) runs.set(l.id, l)
    } else if (kind === 'feedback') {
      // A person who changed their mind is counted once, on the last verdict.
      if (l.ref && (l.value === 'up' || l.value === 'down')) verdicts.set(l.ref, { value: l.value, at: l.at })
    } else if (kind === 'corrected') {
      // The person's next prompt said the reply was wrong: one miss on the cheaper route that made it, however many times it is said.
      const run = l.ref ? runs.get(l.ref) : undefined
      const tier = run ? workedOn(run) : undefined
      if (run && l.ref && tier && isTaskType(run.type) && !run.unsureTry && (run.change === 'lower' || run.change === 'delegate-down') && !corrected.has(l.ref)) {
        corrected.set(l.ref, [{ type: run.type, tier, miss: true }, run.task ?? l.ref, 'auto', l.at, lineVersion(run, tier)])
      }
    } else if (kind === 'check') {
      for (const o of ofCheck(l)) out.push([o, `check ${i}`, 'auto', l.at, checkVersion(l, o.tier)])
    }
  })
  for (const [ref, c] of corrected) if (!verdicts.has(ref)) out.push(c)
  for (const [ref, { value, at }] of verdicts) {
    const run = runs.get(ref)
    const tier = run ? workedOn(run) : undefined
    if (run && tier && isTaskType(run.type) && !run.unsureTry) out.push([{ type: run.type, tier, miss: value === 'down' }, run.task ?? ref, 'verdict', at, lineVersion(run, tier)])
  }
  return out.filter(keep)
}

/** One unsure prompt in a bucket's window: a miss, when it happened, and whether it was lowered (else left because the bucket was paused). */
export type UnsureOutcome = RouteOutcome & { lowered: boolean }

/**
 * The unsure buckets: per `unsure:${type}:${tier}`, every unsure prompt that was lowered or left because the bucket was paused,
 * in log order. A lowered one is a miss as a normal lowering is (stepped up after a tool error, raised mid-turn, failing last test
 * run, corrected, or 👎; a person's verdict stands over a correction). A left one is never a miss. With `current`, only
 * the prompts on the version each family is on now (P-77).
 */
export function unsureOutcomes(lines: readonly RunLine[], current?: Versions): Record<string, UnsureOutcome[]> {
  const corrected = new Set<string>()
  const verdicts = new Map<string, 'up' | 'down'>()
  for (const l of lines) {
    if (l.kind === 'corrected' && l.ref) corrected.add(l.ref)
    else if (l.kind === 'feedback' && l.ref && (l.value === 'up' || l.value === 'down')) verdicts.set(l.ref, l.value)
  }
  const byKey: Record<string, UnsureOutcome[]> = {}
  for (const l of lines) {
    if ((l.kind ?? 'run') !== 'run' || !l.unsureTry || l.aborted || !isTaskType(l.type) || !isTier(l.tier)) continue
    if (current !== undefined && lineVersion(l, l.tier) !== currentVersion(current, l.tier)) continue
    const lowered = l.unsureTry === 'lowered'
    const verdict = l.id ? verdicts.get(l.id) : undefined
    const miss = lowered && (verdict ? verdict === 'down' : (l.id !== undefined && corrected.has(l.id)) || (l.steppedUp === true && l.steppedUpBy !== 'steps') || (l.escalations?.length ?? 0) > 0 || l.tests === 'failed')
    ;(byKey[unsureKey(l.type, l.tier)] ??= []).push({ miss, at: l.at, lowered })
  }
  return byKey
}

/**
 * Whether unsure prompts are left as they are now: the bucket's last UNSURE_WINDOW prompts hold more misses than `line` allows.
 * `line` is the Pause after misses share (null: never pause). With fewer than UNSURE_WINDOW prompts, lowering is allowed.
 */
export function unsurePaused(list: readonly RouteOutcome[] | undefined, line: number | null): { paused: boolean; misses: number; n: number } {
  const last = (list ?? []).slice(-UNSURE_WINDOW)
  const misses = last.filter(o => o.miss).length
  return { paused: line !== null && last.length >= UNSURE_WINDOW && misses / last.length > line, misses, n: last.length }
}

/** Every outcome in the log, in order. */
export const outcomes = (lines: readonly RunLine[], current?: Versions): Outcome[] => counted(lines, current).map(([o]) => o)

/** Outcomes and misses per task type and model. */
export function missRates(lines: readonly RunLine[], current?: Versions): Rates {
  const rates: Rates = {}
  for (const o of outcomes(lines, current)) {
    const e = (rates[missKey(o.type, o.tier)] ??= { n: 0, misses: 0 })
    e.n += 1
    if (o.miss) e.misses += 1
  }
  return rates
}

/**
 * The rates the pause decision uses: as missRates, but the first automatic miss on each route not in `used` is
 * forgiven (left out). A person's 👎 is never forgiven. `forgiven` lists the routes whose forgiveness this call used.
 */
export function pauseRates(lines: readonly RunLine[], used: ReadonlySet<string>, current?: Versions): { rates: Rates; forgiven: string[] } {
  const { byKey, forgiven } = routeOutcomes(lines, used, current)
  const rates: Rates = {}
  for (const [key, list] of Object.entries(byKey)) rates[key] = { n: list.length, misses: list.filter(o => o.miss).length }
  return { rates, forgiven }
}

/** One outcome on a route, with the time of the log line that gave it. */
export type RouteOutcome = { miss: boolean; at: string }

/**
 * Every outcome per `${type}:${tier}`, in log order, with the same forgiveness as pauseRates: the first automatic miss
 * on each route not in `used` is left out. What the lowering pause (lowerpause.ts) judges from.
 */
export function routeOutcomes(lines: readonly RunLine[], used: ReadonlySet<string>, current?: Versions): { byKey: Record<string, RouteOutcome[]>; forgiven: string[] } {
  const byKey: Record<string, RouteOutcome[]> = {}
  const forgiven: string[] = []
  for (const [o, , source, at] of counted(lines, current)) {
    const key = missKey(o.type, o.tier)
    if (o.miss && source === 'auto' && !used.has(key) && !forgiven.includes(key)) {
      forgiven.push(key)
      continue
    }
    ;(byKey[key] ??= []).push({ miss: o.miss, at })
  }
  return { byKey, forgiven }
}

/**
 * The share of wrong judgements for a task type on a model; with too few outcomes, the model's across all types; with too few of those, 0.
 * A key with a research prior (RESEARCH_PRIORS) and fewer than PRIOR_N own outcomes is scored on its own outcomes
 * plus enough prior pseudo-outcomes to make PRIOR_N.
 */
export function missRate(rates: Rates, type: string, tier: string, current?: Versions) {
  const own = rates[missKey(type, tier)]
  const prior = priorFor(missKey(type, tier), current)
  if (prior !== undefined && (own?.n ?? 0) < PRIOR_N) return ((own?.misses ?? 0) + (PRIOR_N - (own?.n ?? 0)) * prior) / PRIOR_N
  if (own && own.n >= MISS_MIN) return own.misses / own.n
  let n = 0
  let misses = 0
  for (const [key, e] of Object.entries(rates)) {
    if (!key.endsWith(`:${tier}`)) continue
    n += e.n
    misses += e.misses
  }
  return n >= MISS_MIN ? misses / n : 0
}

/** Every task type and model with a rate above zero, for Situation.misses. */
export function missMap(rates: Rates, current?: Versions): Record<string, number> {
  const out: Record<string, number> = {}
  for (const type of TASK_TYPES) {
    for (const tier of TIERS) {
      const m = missRate(rates, type, tier, current)
      if (m > 0) out[missKey(type, tier)] = m
    }
  }
  return out
}

/** The tasks the log itself holds per task type and model: none of them research priors. A task with several outcomes (a run and its 👎) counts once. */
export function ownTasks(lines: readonly RunLine[], current?: Versions): Record<string, number> {
  const tasks = new Map<string, Set<string>>()
  for (const [o, task] of counted(lines, current)) {
    const key = missKey(o.type, o.tier)
    const seen = tasks.get(key) ?? new Set<string>()
    seen.add(task)
    tasks.set(key, seen)
  }
  return Object.fromEntries([...tasks].map(([key, seen]) => [key, seen.size]))
}

/**
 * The tasks per task type and model: what the profile's minimum of logged tasks is counted against. A task with
 * several outcomes (a run and its 👎) counts once. A key with a research prior counts its PRIOR_N pseudo-tasks
 * until real tasks outnumber them.
 */
export function missCounts(lines: readonly RunLine[], current?: Versions): Record<string, number> {
  const out = ownTasks(lines, current)
  for (const key of Object.keys(RESEARCH_PRIORS)) if (priorFor(key, current) !== undefined) out[key] = Math.max(out[key] ?? 0, PRIOR_N)
  return out
}

/**
 * How confident rightsize is that a route's cheaper model does this kind of work well: a level for the band and the
 * detail behind it for the ⋯ menu. `own` is the person's own logged tasks per `${type}:${tier}` (ownTasks, not
 * missCounts: that one counts the research priors as tasks), and `misses` the miss shares (missMap). Fewer than
 * PRIOR_N own tasks: low, from the research and those tasks. PRIOR_N or more: only the person's own log counts: high
 * under 10% missed, else medium.
 */
export function confidence(type: string, tier: string, own: Readonly<Record<string, number>>, misses: Readonly<Record<string, number>>, current?: Versions): { level: 'high' | 'medium' | 'low'; detail: string } {
  const key = missKey(type, tier)
  const n = own[key] ?? 0
  if (n < PRIOR_N) {
    // Only routes with a research prior start from research; the rest have only this machine's few tasks.
    if (priorFor(key, current) === undefined) return { level: 'low', detail: n > 0 ? `only ${n} of your tasks` : 'none of your tasks yet' }
    return { level: 'low', detail: `from research${n > 0 ? ` and ${n} of your tasks` : ''}` }
  }
  const share = misses[key] ?? 0
  return { level: share < 0.1 ? 'high' : 'medium', detail: `${n} of your tasks, ${Math.round(share * 100)}% missed` }
}

/** All outcomes together: how many were misses of how many. */
export function missTotals(rates: Rates) {
  return Object.values(rates).reduce((t, e) => ({ n: t.n + e.n, misses: t.misses + e.misses }), { n: 0, misses: 0 })
}
