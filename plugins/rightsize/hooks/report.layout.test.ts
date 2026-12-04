import { expect, test } from 'claude-code/testing'
import type { OptResult } from './optimize'
import { buildReport, totals, type RunLine } from './report'
import type { StartBlock } from './start'

// The summary report leads with three blocks: RESULTS, WHERE IT WENT, WHAT TO CHANGE. Everything else is in `details`.
// Local noon on Thu 2026-12-03, so "days" are the person's local days whatever the machine's zone.
const NOW = new Date(2026, 11, 3, 12, 0, 0).getTime()
const at = (daysAgo: number, hour = 9) => {
  const d = new Date(NOW)
  d.setDate(d.getDate() - daysAgo)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}
let seq = 0
const run = (x: Partial<RunLine>): RunLine => ({ at: at(0), kind: 'run', session: 's', id: `r${++seq}`, task: `t${seq}`, type: 'feature', model: 'claude-opus-5', level: 'high', change: 'none', offered: 'none', actual: 1, stay: 1, taken: 1, overhead: 0, ...x })

/** 12 lowered prompts, 2 raised, 36 left alone, over 20 days: enough for a checked saving. Window readings on the lowered ones give a 5-hour rate. */
function month(): RunLine[] {
  return [
    ...Array.from({ length: 12 }, (_, i) => run({ at: at(1 + (i % 20)), task: `lo${i}`, change: 'lower', offered: 'lower', actual: 0.5, stay: 1, taken: 0.5, before: { five_hour: 10 + i }, after: { five_hour: 11 + i } })),
    ...Array.from({ length: 2 }, (_, i) => run({ at: at(2 + i), task: `hi${i}`, change: 'raise', offered: 'raise', actual: 1.5, stay: 1, taken: 1.5 })),
    ...Array.from({ length: 36 }, (_, i) => run({ at: at(1 + (i % 20)), task: `no${i}`, actual: 1, stay: 1, before: { five_hour: 10 + i }, after: { five_hour: 10.5 + i } })),
  ]
}
const opt: OptResult = { enough: true, prompts: 40, days: 20, suggestions: [{ id: 'beforeCold', title: 'Before the cache goes cold', from: 'while it pays', to: 'off', now: 'keep warm cost $2.00, saved $1.00  →  net $1.00 more', after: '$0.00 spent, $0.00 saved  →  $1.00 less', basis: 'Measured from your keep-warm requests and the returns they saved.', saving: 1 }] }
const build = (lines: RunLine[], x: { subscription?: boolean; details?: boolean; markdown?: boolean; optimize?: OptResult; start?: StartBlock } = {}) =>
  buildReport(lines, [], { now: NOW, session: 's', subscription: x.subscription ?? false, details: x.details === true, markdown: x.markdown === true, ...(x.optimize ? { optimize: x.optimize } : {}), ...(x.start ? { start: x.start } : {}) })
/** The block starting at `title` (a line that starts with it) up to the next blank line. */
const block = (text: string, title: string) => {
  const rows = text.split('\n')
  const i = rows.findIndex(l => l.startsWith(title))
  return i < 0 ? [] : rows.slice(i, rows.findIndex((l, j) => j > i && l === '') < 0 ? undefined : rows.findIndex((l, j) => j > i && l === ''))
}
const MOVED = ['SAVING CHECK', 'DID IT WORK?', 'WHAT RIGHTSIZE DID', 'YOUR SAVINGS', '30-DAY SUMMARY', 'ACCURACY', 'CACHE REBUILDS', 'NOT COUNTED AS SAVINGS', 'WHOLE TASKS']

test('the summary is the header, RESULTS, WHERE IT WENT, WHAT TO CHANGE and the details pointer, in that order (API)', () => {
  const text = build(month(), { optimize: opt })
  const rows = text.split('\n')
  expect(rows[0]).toBe('rightsize report · 30 days · 2026-11-03 – 2026-12-03 · API $')
  expect(rows.filter(l => /^[A-Z]/.test(l) && l !== rows[0] && !l.startsWith('Details:'))).toEqual(['RESULTS', 'WHERE IT WENT · last 7 days', 'WHAT TO CHANGE'])
  const idx = ['RESULTS', 'WHERE IT WENT · last 7 days', 'WHAT TO CHANGE', 'Details: /rightsize report details'].map(h => rows.indexOf(h))
  expect(idx.every(i => i > 0)).toBe(true)
  expect([...idx].sort((a, b) => a - b)).toEqual(idx)
  expect(rows[rows.length - 1]).toBe('Details: /rightsize report details')
  for (const t of MOVED) expect(text, `${t} is not in the summary`).not.toContain(t)
  expect(text).not.toContain('(7 days)')
})

test('RESULTS: Saved range with its prompt count, Extra spend with step-ups, Spent: separate labeled lines, no Net (API)', () => {
  const lines = month()
  const t = totals(lines)
  const rows = block(build(lines), 'RESULTS')
  const saved = rows.find(l => l.startsWith('  Saved'))
  const extra = rows.find(l => l.startsWith('  Extra spend'))
  const spent = rows.find(l => l.startsWith('  Spent'))
  expect(saved, 'saved: a dollar range and the prompts it was checked on').toMatch(/^ {2}Saved {2,}~\$[\d.]+(–\$[\d.]+)? {2,}checked on 50 prompts$/)
  expect(extra, 'extra spend is its own line, with the step-ups').toMatch(/^ {2}Extra spend {2,}~?\$[\d.]+ {2,}2 step-ups$/)
  expect(rows.some(l => l.startsWith('  Net')), 'no Net: a checked saving is not mixed with an unchecked extra').toBe(false)
  expect(t.spent).toBeGreaterThan(0)
  const [, , amount, note] = (spent ?? '').split(/ {2,}/)
  expect(amount).toMatch(/^\$[\d.,]+$/)
  expect(note).toBe('observed')
  expect(rows.length).toBe(4)
})

test('RESULTS on a subscription: shares of the 5-hour limit with API-equivalent dollars', () => {
  const text = build(month(), { subscription: true, optimize: opt })
  expect(text.split('\n').slice(0, 2).join(' ').replace(/ +/g, ' ')).toBe('rightsize report · 30 days · 2026-11-03 – 2026-12-03 · share of 5h limit (API-eq. $)')
  const rows = block(text, 'RESULTS')
  for (const label of ['Saved', 'Extra spend', 'Spent']) {
    const row = rows.find(l => l.startsWith(`  ${label}`))
    expect(row, label).toMatch(/of 5h limit \(API-eq\. ~?-?\$[\d.]+/)
  }
  expect(rows.find(l => l.startsWith('  Saved'))).toContain('checked on 50 prompts')
  expect(rows.find(l => l.startsWith('  Spent'))).toContain('observed')
  const heads = text.split('\n').filter(l => ['RESULTS', 'WHERE IT WENT · last 7 days', 'WHAT TO CHANGE', 'Details: /rightsize report details'].includes(l))
  expect(heads).toEqual(['RESULTS', 'WHERE IT WENT · last 7 days', 'WHAT TO CHANGE', 'Details: /rightsize report details'])
})

test('RESULTS: worded empty states when there is too little to check', () => {
  const few = [run({ at: at(1), change: 'lower', actual: 0.5, stay: 1 }), run({ at: at(1), actual: 1 })]
  const rows = block(build(few), 'RESULTS')
  expect(rows.find(l => l.startsWith('  Saved'))).toMatch(/^ {2}Saved {2,}Need (unchanged|changed) prompts: \d+ of \d+$/)
  expect(rows.find(l => l.startsWith('  Extra spend'))).toMatch(/^ {2}Extra spend {2,}none {2,}0 step-ups$/)
  expect(rows.find(l => l.startsWith('  Spent'))).toMatch(/^ {2}Spent {2,}\$1\.50 {2,}observed$/)
  const none = block(build([]), 'RESULTS')
  expect(none.find(l => l.startsWith('  Saved'))).toMatch(/Need unchanged prompts: 0 of \d+$/)
  expect(none.find(l => l.startsWith('  Spent'))).toMatch(/Nothing spent yet/)
  expect(build([]).split('\n').at(-1)).toBe('Details: /rightsize report details')
})

test('WHERE IT WENT: one 7-day label, Biggest driver, Spike and Top tasks with route; empty states in words', () => {
  const text = build(month())
  const rows = block(text, 'WHERE IT WENT · last 7 days')
  expect(rows.some(l => l.startsWith('  Biggest driver'))).toBe(true)
  expect(rows.find(l => l.startsWith('  Spike'))).toMatch(/^ {2}Spike {2,}(Not enough history yet|No spikes\.)$/)
  expect(rows.some(l => l.startsWith('  Top tasks'))).toBe(true)
  expect(rows.some(l => /^ {4}1\. .* · (unchanged|lowered|handed off|raised)/.test(l))).toBe(true)
  expect(rows.join('\n')).not.toContain('(7 days)')
  const empty = block(build([]), 'WHERE IT WENT · last 7 days')
  expect(empty).toEqual(['WHERE IT WENT · last 7 days', '  Biggest driver  Nothing spent in the last 7 days.', '  Spike  Not enough history yet', '  Top tasks  Nothing spent in the last 7 days.'])
})

test('WHAT TO CHANGE: Now, Proposed, Likely, Evidence per suggestion, then the apply line; empty states in words', () => {
  const rows = block(build(month(), { optimize: opt }), 'WHAT TO CHANGE')
  expect(rows).toEqual([
    'WHAT TO CHANGE',
    '  Before the cache goes cold',
    '    Now       keep warm cost $2.00, saved $1.00  →  net $1.00 more',
    '    Proposed  off (from while it pays)',
    '    Likely    $0.00 spent, $0.00 saved  →  $1.00 less · 30-day saving $1.00',
    '    Evidence  Measured from your keep-warm requests and the returns they',
    '      saved.',
    '  Apply with /rightsize optimize',
  ])
  expect(block(build(month()), 'WHAT TO CHANGE')).toEqual(['WHAT TO CHANGE', '  Nothing to change.'])
  expect(block(build(month(), { optimize: { enough: false, prompts: 3, days: 1, suggestions: [] } }), 'WHAT TO CHANGE')[1]).toBe('  Need rated prompts: 3 of 30 · days of use: 1 of 7')
})

test('plain text wraps at 78 columns; markdown keeps the blocks in code fences', () => {
  const text = build(month(), { subscription: true, optimize: opt })
  for (const l of text.split('\n')) expect(l.length, l).toBeLessThanOrEqual(78)
  const md = build(month(), { optimize: opt, markdown: true })
  expect(md).toContain('```')
  for (const h of ['RESULTS', 'WHERE IT WENT · last 7 days', 'WHAT TO CHANGE']) expect(md).toContain(h)
  expect(md.split('\n').filter(l => l === '```').length % 2).toBe(0)
})

test('details has every section the summary dropped, and the old headline', () => {
  const text = build(month(), { details: true })
  for (const t of ['YOUR SAVINGS', 'SAVING CHECK (last 30 days', 'SAVING CHECK: CHANGED PROMPTS ONLY', '30-DAY SUMMARY', 'ACCURACY', 'NOT COUNTED AS SAVINGS']) expect(text, t).toContain(t)
  expect(text).toContain('For the full context breakdown, use `/usage` and `/trim:context`.')
  expect(text).toMatch(/You saved ~\$[\d.]+|Cost ~\$[\d.]+ more than it saved/)
  // The sections that only show with their data are in details too.
  const watch = buildReport(month(), [], { now: NOW, session: 's', subscription: false, details: true, watching: true })
  expect(watch).toContain('Watch only')
  const did = build(month(), { details: true })
  expect(did).toContain('WHAT RIGHTSIZE DID (last 30 days)')
  expect(did).not.toContain('WHERE IT WENT')
  expect(did).not.toContain('WHAT TO CHANGE')
})

const START: StartBlock = { head: 'Opus at high, 120 rated prompts in 30 days', rows: [], tip: 'Starting on Sonnet at medium would have cost ~38% less than Opus at high on your last 120 rated prompts. Switch with /model.', change: { now: 'Opus at high', to: 'Sonnet at medium', likely: '~38% less cost · ~6% go to a stronger model', evidence: 'Replayed on your last 120 rated prompts' } }

test('WHAT TO CHANGE: a suggested start comes first, applied with /model', () => {
  const rows = block(build(month(), { optimize: opt, start: START }), 'WHAT TO CHANGE')
  expect(rows.slice(1, 6)).toEqual([
    '  Starting model',
    '    Now       Opus at high',
    '    Proposed  Sonnet at medium (switch with /model)',
    '    Likely    ~38% less cost · ~6% go to a stronger model',
    '    Evidence  Replayed on your last 120 rated prompts',
  ])
  expect(rows[6]).toBe('  Before the cache goes cold')
  expect(rows.at(-1)).toBe('  Apply with /rightsize optimize')
})

test('WHAT TO CHANGE: a start alone has no optimize line', () => {
  const rows = block(build(month(), { optimize: { enough: true, prompts: 40, days: 20, suggestions: [] }, start: START }), 'WHAT TO CHANGE')
  expect(rows[1]).toBe('  Starting model')
  expect(rows.join('\n')).not.toContain('Apply with')
  expect(rows.join('\n')).not.toContain('Nothing to change')
})

test('details: no RECOMMENDATIONS repeat of the start tip or of keep-warm advice optimize already gives', () => {
  const text = build(month(), { optimize: opt, start: START, details: true })
  expect(text).not.toContain('Starting on Sonnet at medium would have')
  expect(text).not.toContain('Keep warm cost more than it saved')
})

test('WHAT TO CHANGE: the empty state names only what is short', () => {
  const need = (prompts: number, days: number) => block(build(month(), { optimize: { enough: false, prompts, days, suggestions: [] } }), 'WHAT TO CHANGE')[1]
  expect(need(107, 3)).toBe('  Need days of use: 3 of 7')
  expect(need(12, 9)).toBe('  Need rated prompts: 12 of 30')
})
