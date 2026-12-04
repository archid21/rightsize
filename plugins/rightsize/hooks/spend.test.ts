import { expect, test } from 'claude-code/testing'
import type { OptResult } from './optimize'
import { buildReport, costTag, totals, type RunLine } from './report'
import { changeText, safeStart, spikes, spikeText, topTasks, whereItWent, whereText } from './spend'

// Local noon on Thu 2026-12-03, so "days" are the person's local days whatever the machine's zone.
const NOW = new Date(2026, 11, 3, 12, 0, 0).getTime()
const DAY = 24 * 60 * 60 * 1000
const at = (daysAgo: number, hour = 9) => {
  const d = new Date(NOW)
  d.setDate(d.getDate() - daysAgo)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}
let seq = 0
const run = (x: Partial<RunLine>): RunLine => ({ at: at(0), kind: 'run', session: 's', id: `r${++seq}`, task: `t${seq}`, type: 'feature', model: 'claude-opus-5', level: 'high', change: 'none', offered: 'none', actual: 1, stay: 1, taken: 1, overhead: 0, ...x })
const usd = (n: number) => `$${n}`

test('safeStart: each secret pattern is replaced, normal text is not', () => {
  const cases: [string, string][] = [
    ['use sk-ant-api03-abcdefghij1234 here', 'use [secret] here'],
    ['key sk-proj1234567890abcdef', 'key [secret]'],
    ['ghp_abcdefghijklmnop12 and gho_abcdefghijklmnop12 and ghs_abcdefghijklmnop12', '[secret] and [secret] and [secret]'],
    ['pat github_pat_11ABCDEFG0abcdefghij_xyz ok', 'pat [secret] ok'],
    ['xoxb-1234-abcdefgh and xoxp-1234-abcdefgh', '[secret] and [secret]'],
    ['id AKIAIOSFODNN7EXAMPLE ok', 'id [secret] ok'],
    ['maps AIzaSyA1234567890abcdef ok', 'maps [secret] ok'],
    ['gitlab glpat-abcdefghij12345 ok', 'gitlab [secret] ok'],
    ['jwt eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0.abc_def-ghi ok', 'jwt [secret] ok'],
    ['clone https://bob:hunter2@example.com/repo', 'clone https://[secret]@example.com/repo'],
    ['password=hunter2 now', 'password=[secret] now'],
    ['my token: abc123 ok', 'my token: [secret] ok'],
    ['API_KEY = zzz', 'API_KEY = [secret]'],
    ['pwd:foo passwd=bar', 'pwd:[secret] passwd=[secret]'],
    ['secret=baz apikey=q', 'secret=[secret] apikey=[secret]'],
    ['mail me at jane.doe+x@example.co.uk now', 'mail me at [email] now'],
    ['value a1b2c3d4e5f6g7h8i9j0k1l2 end', 'value [secret] end'],
  ]
  for (const [input, want] of cases) expect(safeStart(input), input).toBe(want)
})

test('safeStart: normal prompts and paths pass unchanged, whitespace collapses, 40 chars at most', () => {
  expect(safeStart('refactor report.ts')).toBe('refactor report.ts')
  expect(safeStart('edit plugins/rightsize/hooks/report.ts please')).toBe('edit plugins/rightsize/hooks/report.ts p')
  expect(safeStart('  fix\n\n the   bug  ')).toBe('fix the bug')
  expect(safeStart('x'.repeat(100))?.length).toBe(40)
  expect(safeStart('plugins/rightsize/hooks/report.ts')).toBe('plugins/rightsize/hooks/report.ts')
})

test('safeStart: a secret that would be cut at 40 characters is redacted first; nothing left means nothing stored', () => {
  const out = safeStart('please use this key sk-ant-api03-ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 now')
  expect(out).toBe('please use this key [secret] now')
  expect(safeStart('0123456789012345678901234 sk-ant-api03-ABCDEFGHIJKLMNOPQRSTUVWXYZ')).not.toContain('sk-')
  expect(safeStart('sk-ant-api03-ABCDEFGHIJKLMNOPQRSTUVWXYZ')).toBeUndefined()
  expect(safeStart('   ')).toBeUndefined()
  expect(safeStart('jane@example.com')).toBeUndefined()
  expect(safeStart('[secret] [email]')).toBeUndefined()
  // A marker is never cut in half.
  expect(safeStart('abc '.repeat(8) + 'token=hunter2')).toBe('abc abc abc abc abc abc abc abc token=')
})

const week = () => [
  run({ task: 'a', type: 'debug', model: 'claude-opus-5', actual: 6, overhead: 0.5, promptStart: 'fix the login bug', at: at(1) }),
  run({ task: 'a', type: 'debug', model: 'claude-opus-5', actual: 2, at: at(1, 10) }),
  { at: at(1, 11), kind: 'warm', session: 's', task: 'a', overhead: 0.25 } as RunLine,
  run({ task: 'b', type: 'refactor', model: 'claude-sonnet-5', actual: 3, promptStart: 'refactor report.ts', at: at(2) }),
  run({ task: 'c', type: 'refactor', model: 'claude-haiku-5', route: 'delegate:haiku', change: 'delegate-down', actual: 1, overhead: 0.1, helpers: [{ agent: 'x', kind: 'handoff', steps: 1, ms: 1, errors: 0, blocked: 0, spend: 0.8 }], at: at(3) }),
  run({ task: 'd', type: 'lookup', model: 'claude-sonnet-5', actual: 0.4, at: at(0) }),
  { at: at(0, 10), kind: 'subagent', session: 's', task: 'd', run: 'x', actual: 0.2, overhead: 0 } as RunLine,
  run({ task: 'old', type: 'feature', actual: 99, at: at(20) }),
]

test('where it went: types, models and main vs subagents add up to the report totals', () => {
  const lines = week()
  const w = whereItWent(lines, NOW)
  const inWeek = lines.filter(l => NOW - Date.parse(l.at) <= 7 * DAY)
  const t = totals(inWeek)
  expect(Number(w.total.toFixed(6))).toBe(Number((t.spent + t.overhead).toFixed(6)))
  expect(Number(w.types.reduce((n, r) => n + r.usd, 0).toFixed(6))).toBe(Number(w.total.toFixed(6)))
  expect(Number(w.models.reduce((n, r) => n + r.usd, 0).toFixed(6))).toBe(Number(w.total.toFixed(6)))
  expect(Number((w.main + w.sub).toFixed(6))).toBe(Number(w.total.toFixed(6)))
  expect(w.types.map(r => [r.type, r.tasks])).toEqual([['debug', 1], ['refactor', 2], ['lookup', 1]])
  expect(w.types[0]).toMatchObject({ type: 'debug', example: '"fix the login bug"' })
  expect(w.types[1]?.example).toBe('"refactor report.ts"')
  expect(w.models.map(m => m.name)).toEqual(['Opus', 'Sonnet', 'Haiku'])
  // Claude's own subagent line (0.2) and the hand-off's helper spend (0.8).
  expect(Number(w.sub.toFixed(6))).toBe(1)
  expect(Math.abs(w.types.reduce((n, r) => n + r.share, 0) - 1)).toBeLessThan(1e-9)
})

test('where it went: text shows the type rows, one model line and main vs subagents, in dollars or usage', () => {
  const text = whereText(whereItWent(week(), NOW), usd).join('\n')
  expect(text).toContain('debug')
  expect(text).toMatch(/Opus \d+% · Sonnet \d+% · Haiku \d+%/)
  expect(text).toMatch(/Main chat \$[\d.]+ \(\d+%\) · Subagents \$[\d.]+ \(\d+%\)/)
  const sub = whereText(whereItWent(week(), NOW), n => costTag(n, true, { low: 1, high: 1 })).join('\n')
  expect(sub).toContain('usage')
  expect(sub).not.toContain('$')
  expect(whereText(whereItWent([], NOW), usd)).toEqual(['Nothing spent in the last 7 days.'])
})

/** `days` of history: one run a day, costing `usdFor(daysAgo)`. */
const history = (days: number, usdFor: (d: number) => number) => Array.from({ length: days }, (_, d) => run({ task: `h${d}`, actual: usdFor(d), promptStart: `task ${d}`, at: at(d) }))

test('day spike: 2x the median and at least $5 marks the day; under $5 does not', () => {
  const lines = history(21, d => (d === 1 ? 41 : d === 2 ? 4 : 1))
  const s = spikes(lines, NOW)
  expect(s.enough).toBe(true)
  expect(s.days.map(d => d.date)).toEqual(['Wed 2026-12-02'])
  expect(s.days[0]).toMatchObject({ usd: 41, usual: 1 })
  expect(s.days[0]?.top).toMatchObject({ label: '"task 1"', usd: 41 })
  // 4 is 4x the median but under the $5 floor.
  expect(s.days.some(d => d.date === 'Tue 2026-12-01')).toBe(false)
  expect(spikeText(s, usd).join('\n')).toContain('Wed 2026-12-02: $41, usual $1 (41.0x). Top task: "task 1" $41')
})

test('week spike: the last 7 days at 1.5x the median of the 4 weeks before', () => {
  const lines = history(35, d => (d < 7 ? 3 : 1))
  const s = spikes(lines, NOW)
  expect(s.week).toMatchObject({ usd: 21, usual: 7 })
  expect(s.days).toEqual([])
  expect(spikeText(s, usd).join('\n')).toMatch(/Week to Thu 2026-12-03: \$21, usual \$7 \(3\.0x\)\. Top task: "task \d" \$3/)
  expect(spikes(history(35, () => 1), NOW).week).toBeUndefined()
  expect(spikeText(spikes(history(35, () => 1), NOW), usd)).toEqual(['No spikes.'])
})

test('spikes: under 7 days of history says so', () => {
  expect(spikeText(spikes(history(5, () => 50), NOW), usd)).toEqual(['Not enough history yet'])
  expect(spikeText(spikes([], NOW), usd)).toEqual(['Not enough history yet'])
})

test('top 5 tasks: biggest first, with type, model, effort, cost and route', () => {
  const lines = [
    ...[1, 9, 4, 7, 2, 8, 3].map((c, i) => run({ task: `k${i}`, actual: c, promptStart: `job ${c}`, at: at(i % 5) })),
    run({ task: 'k1', actual: 0.5, at: at(1, 10) }),
    run({ task: 'lw', type: 'debug', model: 'claude-sonnet-5', level: 'low', change: 'lower', actual: 5.5, promptStart: 'lowered one', at: at(2) }),
    run({ task: 'ho', actual: 6.5, change: 'delegate-down', route: 'delegate:haiku', promptStart: 'handed one', at: at(2) }),
  ]
  const top = topTasks(lines, NOW, 5)
  expect(top.map(t => t.label)).toEqual(['"job 9"', '"job 8"', '"job 7"', '"handed one"', '"lowered one"'])
  expect(top.map(t => Number(t.usd.toFixed(2)))).toEqual([9.5, 8, 7, 6.5, 5.5])
  expect(top.map(t => t.route)).toEqual(['unchanged', 'unchanged', 'unchanged', 'handed off', 'lowered'])
  expect(top[4]).toMatchObject({ type: 'debug', model: 'Sonnet', effort: 'low' })
  expect(top[0]).toMatchObject({ type: 'feature', model: 'Opus', effort: 'high' })
  expect(topTasks(lines, NOW, 3)).toHaveLength(3)
  expect(topTasks([run({ task: 'old', at: at(20) })], NOW)).toEqual([])
})

test('a task with no prompt start is named by its type and day', () => {
  const [t] = topTasks([run({ task: 'z', type: 'debug', at: at(1) })], NOW)
  expect(t?.label).toBe('debug task, Wed 2026-12-02')
})

const suggestion = (x: object) => ({ id: 'beforeCold', title: 'Before the cache goes cold', from: 'while it pays', to: 'off', now: 'n', after: 'a', basis: 'Measured from your keep-warm requests.', ...x })
const result = (suggestions: object[]): OptResult => ({ enough: true, prompts: 40, days: 20, suggestions: suggestions as OptResult['suggestions'] })

test('what to change: each suggestion with its 30-day saving and label, then the apply line; none: Nothing to change.', () => {
  const text = changeText(result([suggestion({ saving: 6.68 }), suggestion({ id: 'useHaiku', title: 'Use Haiku', from: 'on', to: 'off', basis: 'Estimated: what those turns cost.' })]), usd)
  expect(text).toEqual([
    'Before the cache goes cold: while it pays → off. 30-day saving $6.68 (measured).',
    'Use Haiku: on → off. 30-day saving: no dollar figure (estimated).',
    'Apply with /rightsize optimize',
  ])
  expect(changeText(result([]), usd)).toEqual(['Nothing to change.'])
  expect(changeText(undefined, usd)).toEqual(['Nothing to change.'])
  expect(changeText({ enough: false, prompts: 3, days: 1, suggestions: [] }, usd)).toEqual(['Nothing to change.'])
})

test('the report is the header, RESULTS, WHERE IT WENT, WHAT TO CHANGE and the details pointer; the old sections are in details', () => {
  const lines = [...history(21, d => (d === 1 ? 41 : 1)), ...week().slice(0, 7)]
  const opts = { now: NOW, session: 's', subscription: false, optimize: result([suggestion({ saving: 6.68 })]) }
  const text = buildReport(lines, [], opts)
  const at3 = ['RESULTS', 'WHERE IT WENT · last 7 days', 'WHAT TO CHANGE'].map(h => text.indexOf(`\n${h}\n`))
  expect(at3.every(i => i > 0)).toBe(true)
  expect([...at3].sort((a, b) => a - b)).toEqual(at3)
  expect(text.indexOf('\nDetails: /rightsize report details')).toBeGreaterThan(at3[2] ?? 0)
  for (const old of ['SAVING CHECK', 'WHAT RIGHTSIZE DID', 'For the full context breakdown']) expect(text).not.toContain(old)
  expect(text.indexOf('rightsize report')).toBe(0)
  expect(at3[0]).toBeGreaterThan(text.indexOf('\n', 0))
  expect(buildReport(lines, [], { ...opts, markdown: true })).toContain('```')
})
