import { TIER_NAME, tierOf } from './cost'
import { OPT_MIN_DAYS, OPT_MIN_PROMPTS, type OptResult } from './optimize'
import { type RunLine, type TaskRoute, taskRoute } from './report'

// /rightsize report: where the money went (P-92). Pure functions over the run log, no engine calls. A figure is a dollar
// amount here; the report turns it into dollars (API) or a share of the 5-hour window (subscription) through `Fmt`.

const DAY = 24 * 60 * 60 * 1000
/** Formats dollars the way the report headline does (costTag on the person's billing). */
export type Fmt = (usd: number) => string

const isRun = (l: RunLine) => (l.kind ?? 'run') === 'run'
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
/** What one line cost: a rated run's actual (helpers inside), plus the overhead any line carries (rating calls, keep-warm requests). A 'subagent' line's cost is already in its run's. */
const lineCost = (l: RunLine) => num(l.overhead) + (isRun(l) ? num(l.actual) : 0)
const at = (l: RunLine) => Date.parse(l.at)
const pct = (share: number) => `${Math.round(share * 100)}%`
const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const two = (n: number) => String(n).padStart(2, '0')
/** An absolute local date: `Wed 2026-12-02`. */
export const dayText = (ms: number) => {
  const d = new Date(ms)
  return `${WEEKDAY[d.getDay()]} ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}
const median = (xs: readonly number[]) => {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? (s[m] ?? 0) : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2
}

// ---- The prompt start ------------------------------------------------------------

/** How many characters of a prompt the run log keeps. */
export const START_CHARS = 40
/** Known secret shapes, replaced with [secret]. The value-after-keyword and URL forms keep the word or host around the secret. */
const SECRETS: readonly [RegExp, string][] = [
  [/(\b[a-z][a-z0-9+.-]*:\/\/)[^\s:@/]+:[^\s@/]+@/gi, '$1[secret]@'],
  [/\b(password|passwd|pwd|token|secret|api[_-]?key|apikey)(\s*[=:]\s*)\S+/gi, '$1$2[secret]'],
  [/\beyJ[\w-]{5,}(?:\.[\w-]+)*/g, '[secret]'],
  [/\b(?:sk-ant-|sk-|ghp_|gho_|ghs_|github_pat_|xoxb-|xoxp-|glpat-)[\w-]{6,}/g, '[secret]'],
  [/\bAKIA[0-9A-Z]{16}\b/g, '[secret]'],
  [/\bAIza[\w-]{10,}/g, '[secret]'],
]
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g
/** A run of 20 or more characters with no spaces that mixes letters and digits: a token. */
const TOKENISH = /[A-Za-z0-9_+=-]{20,}/g

/**
 * The start of a prompt for the run log: the first 200 characters, whitespace collapsed, common secrets and emails
 * replaced with [secret] and [email], then cut to 40 characters (so a secret cut in half is still caught). A cut never
 * leaves half a marker. Undefined when nothing but redactions is left. Over-redacting is the safe side: a file name of
 * 20 or more letters, digits and hyphens counts as a token.
 */
export function safeStart(prompt: string): string | undefined {
  let s = prompt.slice(0, 200).replace(/\s+/g, ' ').trim()
  for (const [re, to] of SECRETS) s = s.replace(re, to)
  s = s.replace(EMAIL, '[email]')
  s = s.replace(TOKENISH, m => (/[A-Za-z]/.test(m) && /\d/.test(m) ? '[secret]' : m))
  s = s.slice(0, START_CHARS)
  if (s.lastIndexOf('[') > s.lastIndexOf(']')) s = s.slice(0, s.lastIndexOf('['))
  s = s.trim()
  return s.replace(/\[(?:secret|email)\]/g, '').replace(/[\s\p{P}]/gu, '') === '' ? undefined : s
}

// ---- Tasks in a window ------------------------------------------------------------

/** The task a line belongs to; a run with no task id (an old log) stands alone. */
const keyOf = (l: RunLine) => l.task || (isRun(l) ? `run:${l.id ?? l.at}` : undefined)

type Group = { key: string; lines: RunLine[]; first?: RunLine }
const earliest = (a: RunLine, b: RunLine) => Date.parse(a.submittedAt ?? a.at) - Date.parse(b.submittedAt ?? b.at)

function group(lines: readonly RunLine[]): Group[] {
  const by = new Map<string, RunLine[]>()
  for (const l of lines) {
    const k = keyOf(l)
    if (k !== undefined) by.set(k, [...(by.get(k) ?? []), l])
  }
  return [...by].map(([key, g]) => ({ key, lines: g, first: [...g].filter(isRun).sort(earliest)[0] }))
}

/** The name a task shows under: its prompt start in quotes, else its type and the day it began. */
function labelOf(all: readonly RunLine[], key: string): string {
  const g = all.filter(l => keyOf(l) === key)
  const start = g.find(l => l.promptStart)?.promptStart
  if (start) return `"${start}"`
  const first = [...g].filter(isRun).sort(earliest)[0]
  const began = Math.min(...g.map(l => Date.parse(l.submittedAt ?? l.at)).filter(Number.isFinite))
  return `${first?.type ?? 'other'} task, ${dayText(began)}`
}

const tierName = (l: RunLine | undefined) => {
  const t = tierOf(l?.model ?? l?.tier)
  return t ? TIER_NAME[t] : 'Other'
}

const sinceDays = (lines: readonly RunLine[], now: number, days: number) => lines.filter(l => now - at(l) <= days * DAY && now - at(l) >= 0)

// ---- Where it went ------------------------------------------------------------------

export type WhereRow = { type: string; tasks: number; usd: number; share: number; example: string }
export type Where = {
  /** Everything the tasks cost in the window: runs' actual plus the overhead of every line a task carries. */
  total: number
  types: WhereRow[]
  models: { name: string; usd: number; share: number }[]
  main: number
  sub: number
}

/** The last 7 days: cost by type of work, by model, and main chat against subagents (hand-offs and Claude's own). Biggest first. */
export function whereItWent(lines: readonly RunLine[], now: number): Where {
  const week = sinceDays(lines, now, 7)
  const groups = group(week)
  const byType = new Map<string, { tasks: number; usd: number; best: { usd: number; key: string } }>()
  const byModel = new Map<string, number>()
  let total = 0
  let sub = 0
  for (const g of groups) {
    const cost = g.lines.reduce((n, l) => n + lineCost(l), 0)
    total += cost
    const type = g.first?.type ?? 'other'
    const row = byType.get(type) ?? { tasks: 0, usd: 0, best: { usd: -1, key: g.key } }
    row.tasks += 1
    row.usd += cost
    if (cost > row.best.usd) row.best = { usd: cost, key: g.key }
    byType.set(type, row)
    // A line's cost goes under its own model; a keep-warm or rating line under the task's first run's.
    for (const l of g.lines) byModel.set(tierName(isRun(l) ? l : g.first), (byModel.get(tierName(isRun(l) ? l : g.first)) ?? 0) + lineCost(l))
    // Rightsize's hand-offs (the run's helpers of kind 'handoff') and Claude's own subagents ('subagent' lines): both already inside their runs' cost.
    for (const l of g.lines) {
      if (l.kind === 'subagent') sub += num(l.actual)
      else if (isRun(l)) sub += (l.helpers ?? []).filter(h => h.kind === 'handoff').reduce((n, h) => n + num(h.spend), 0)
    }
  }
  sub = Math.min(sub, total)
  const share = (usd: number) => (total > 0 ? usd / total : 0)
  return {
    total,
    types: [...byType].map(([type, r]) => ({ type, tasks: r.tasks, usd: r.usd, share: share(r.usd), example: labelOf(week, r.best.key) })).sort((a, b) => b.usd - a.usd),
    models: [...byModel].map(([name, usd]) => ({ name, usd, share: share(usd) })).sort((a, b) => b.usd - a.usd),
    main: total - sub,
    sub,
  }
}

export function whereText(w: Where, fmt: Fmt): string[] {
  if (!(w.total > 0)) return ['Nothing spent in the last 7 days.']
  const width = Math.max(...w.types.map(r => r.type.length))
  const tasks = (n: number) => `${n} ${n === 1 ? 'task' : 'tasks'}`
  const cost = w.types.map(r => fmt(r.usd))
  const cw = Math.max(...cost.map(c => c.length))
  const tw = Math.max(...w.types.map(r => tasks(r.tasks).length))
  return [
    ...w.types.map((r, i) => `${r.type.padEnd(width)}  ${tasks(r.tasks).padEnd(tw)}  ${(cost[i] ?? '').padStart(cw)}  ${pct(r.share).padStart(4)}  e.g. ${r.example}`),
    `By model: ${w.models.map(m => `${m.name} ${pct(m.share)}`).join(' · ')}`,
    `Main chat ${fmt(w.main)} (${pct(w.total > 0 ? w.main / w.total : 0)}) · Subagents ${fmt(w.sub)} (${pct(w.total > 0 ? w.sub / w.total : 0)})`,
  ]
}

// ---- Spikes ---------------------------------------------------------------------------

export type Spike = { date: string; usd: number; usual: number; ratio?: number; top?: { label: string; usd: number } }
export type Spikes = { enough: boolean; days: Spike[]; week?: Spike }
const DAY_RATIO = 2
const DAY_FLOOR = 5
const WEEK_RATIO = 1.5

/**
 * Each of the last 7 local days (today and the 6 before) against the median daily cost of the 14 days before them, and the
 * last 7 days against the median of the 4 weeks before. A day is marked at 2x the median and at least $5; a week at 1.5x.
 * Days and weeks before the first logged line are left out of the medians. Not enough: under 7 days of history, or no day before the 7.
 */
export function spikes(lines: readonly RunLine[], now: number): Spikes {
  const today = new Date(now).setHours(0, 0, 0, 0)
  const back = (l: RunLine) => Math.round((today - new Date(at(l)).setHours(0, 0, 0, 0)) / DAY)
  const dated = lines.filter(l => Number.isFinite(at(l)) && back(l) >= 0)
  const oldest = Math.max(-1, ...dated.map(back))
  if (oldest + 1 < 7 || oldest < 7) return { enough: false, days: [] }
  const cost = new Map<number, number>()
  for (const l of dated) cost.set(back(l), (cost.get(back(l)) ?? 0) + lineCost(l))
  const sum = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => cost.get(from + i) ?? 0).reduce((a, b) => a + b, 0)
  const dayStart = (b: number) => {
    const d = new Date(today)
    d.setDate(d.getDate() - b)
    return d.getTime()
  }
  const top = (from: number, to: number) => {
    const inside = dated.filter(l => back(l) >= from && back(l) <= to)
    const best = group(inside).map(g => ({ key: g.key, usd: g.lines.reduce((n, l) => n + lineCost(l), 0) })).sort((a, b) => b.usd - a.usd)[0]
    return best && best.usd > 0 ? { label: labelOf(dated, best.key), usd: best.usd } : undefined
  }
  const days: Spike[] = []
  const baseline = Array.from({ length: 14 }, (_, i) => 7 + i).filter(b => b <= oldest)
  const usual = median(baseline.map(b => cost.get(b) ?? 0))
  for (let b = 6; b >= 0; b--) {
    const usd = cost.get(b) ?? 0
    if (usd >= DAY_FLOOR && usd >= DAY_RATIO * usual) days.push({ date: dayText(dayStart(b)), usd, usual, ...(usual > 0 ? { ratio: usd / usual } : {}), ...opt('top', top(b, b)) })
  }
  // A prior week counts only when the log covers all of it.
  const weeks = [1, 2, 3, 4].filter(w => 7 * w + 6 <= oldest).map(w => sum(7 * w, 7 * w + 6))
  const wk = median(weeks)
  const usd = sum(0, 6)
  const out: Spikes = { enough: true, days }
  if (weeks.length && wk > 0 && usd >= WEEK_RATIO * wk) out.week = { date: `Week to ${dayText(now)}`, usd, usual: wk, ratio: usd / wk, ...opt('top', top(0, 6)) }
  return out
}
const opt = <K extends string, V>(k: K, v: V | undefined) => (v === undefined ? {} : ({ [k]: v } as Record<K, V>))

export function spikeText(s: Spikes, fmt: Fmt): string[] {
  if (!s.enough) return ['Not enough history yet']
  const rows = [...s.days, ...(s.week ? [s.week] : [])].map(x => `${x.date}: ${fmt(x.usd)}, usual ${fmt(x.usual)}${x.ratio !== undefined ? ` (${x.ratio.toFixed(1)}x)` : ''}.${x.top ? ` Top task: ${x.top.label} ${fmt(x.top.usd)}` : ''}`)
  return rows.length ? rows : ['No spikes.']
}

// ---- Top tasks ---------------------------------------------------------------------------

export type TopTask = { label: string; type: string; model: string; effort: string; usd: number; route: TaskRoute }

/** The `n` costliest tasks of the last 7 days: what each cost (runs, helpers, rating calls, keep warm), its type, model, effort and route. */
export function topTasks(lines: readonly RunLine[], now: number, n = 5): TopTask[] {
  const week = sinceDays(lines, now, 7)
  return group(week)
    .map(g => ({ g, usd: g.lines.reduce((s, l) => s + lineCost(l), 0) }))
    .sort((a, b) => b.usd - a.usd)
    .slice(0, n)
    .map(({ g, usd }) => ({
      label: labelOf(week, g.key),
      type: g.first?.type ?? 'other',
      model: tierName(g.first),
      effort: g.first?.level ?? 'unknown',
      usd,
      route: taskRoute(g.lines, g.key),
    }))
}

export function topText(t: readonly TopTask[], fmt: Fmt): string[] {
  if (!t.length) return ['Nothing spent in the last 7 days.']
  return t.map((x, i) => `${i + 1}. ${x.label} · ${x.type} · ${x.model} · ${x.effort} · ${fmt(x.usd)} · ${x.route}`)
}

// ---- What to change ---------------------------------------------------------------------------

/** The suggestions `/rightsize optimize` would show, each with its 30-day saving and whether it is measured or estimated. Changes nothing. */
export function changeText(r: OptResult | undefined, fmt: Fmt): string[] {
  if (!r || !r.enough || !r.suggestions.length) return ['Nothing to change.']
  const rows = r.suggestions.map(s => {
    const label = s.basis.startsWith('Measured') ? 'measured' : 'estimated'
    return `${s.title}: ${s.from} → ${s.to}. 30-day saving${s.saving !== undefined ? ` ${fmt(s.saving)}` : ': no dollar figure'} (${label}).`
  })
  return [...rows, 'Apply with /rightsize optimize']
}

/**
 * The summary's WHAT TO CHANGE rows, the way `/rightsize optimize` orders a suggestion: Now, Proposed, Likely, Evidence under its title,
 * then the apply line. `Likely` carries the 30-day saving when there is a figure. Words for each empty state.
 */
export function changeRows(r: OptResult | undefined, fmt: Fmt, start?: StartChange): string[] {
  // A suggested start comes first; /model applies it, not optimize.
  const first = start ? ['Starting model', `  Now       ${start.now}`, `  Proposed  ${start.to} (switch with /model)`, `  Likely    ${start.likely}`, `  Evidence  ${start.evidence}`] : []
  const rest = changeRest(r, fmt)
  return first.length && (rest[0] === 'Nothing to change.' || rest[0]?.startsWith('Need ')) ? first : [...first, ...rest]
}

function changeRest(r: OptResult | undefined, fmt: Fmt): string[] {
  if (r && !r.enough) {
    // Only what is short, as "have of need".
    const short = [r.prompts < OPT_MIN_PROMPTS ? `rated prompts: ${r.prompts} of ${OPT_MIN_PROMPTS}` : '', r.days < OPT_MIN_DAYS ? `days of use: ${r.days} of ${OPT_MIN_DAYS}` : ''].filter(Boolean)
    return [`Need ${short.join(' · ')}`]
  }
  if (!r || !r.suggestions.length) return ['Nothing to change.']
  return [
    ...r.suggestions.flatMap(s => [
      s.title,
      `  Now       ${s.now}`,
      `  Proposed  ${s.to} (from ${s.from})`,
      `  Likely    ${s.after}${s.saving !== undefined ? ` · 30-day saving ${fmt(s.saving)}` : ''}`,
      `  Evidence  ${s.basis}`,
    ]),
    'Apply with /rightsize optimize',
  ]
}
