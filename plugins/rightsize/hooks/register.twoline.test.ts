import { expect, test } from 'claude-code/testing'
import { CAL_STORE } from './cost'
import { DEBUG, FREE_SWITCHES, LOOKUP, REVIEW, SEARCH, bandText, drive, engine, mount, untilAsked } from './testkit'
import { WHY_MAX, menuWhy, whyFull, whyShort } from './register'

// P-97 (ADR 0107): when rightsize changed something the Prompt row is two lines. Line 1 says what it did and why, the same before
// and at the end of the turn; line 2 is the task cost line. Confidence and who decided are in the ⋯ menu's first line.

test('whyFull and whyShort: lowercase first letter, no final period, 40 characters cut at a word with …', () => {
  expect(whyFull('One function lookup.')).toBe('one function lookup')
  expect(whyFull('API change in one file')).toBe('API change in one file')
  expect(whyFull('  ')).toBe('')
  expect(whyShort('One function lookup.')).toBe('one function lookup')
  const long = 'Rename a symbol across many files and update every caller'
  const cut = whyShort(long)
  expect(cut).toBe('rename a symbol across many files and…')
  expect(cut.length).toBeLessThanOrEqual(WHY_MAX)
  expect(whyShort('x'.repeat(60))).toBe(`${'x'.repeat(WHY_MAX - 1)}…`)
  expect(whyShort('a'.repeat(WHY_MAX)), 'exactly 40: not cut').toBe('a'.repeat(WHY_MAX))
})

test('menuWhy: the reason, then confidence, the rule and who decided; nothing without a reason or confidence', () => {
  expect(menuWhy({ why: 'one function lookup', sure: 'confidence low, 12 of your tasks, 4% missed', rule: 'lower', decidedBy: 'the default decided' })).toBe('Why: one function lookup (confidence low, 12 of your tasks, 4% missed; Lowering rule; the default decided). ')
  expect(menuWhy({ why: 'one function lookup', rule: 'lower' })).toBe('Why: one function lookup (Lowering rule). ')
  expect(menuWhy({ why: 'subtle bug hunt', rule: 'up', decidedBy: 'Changes: Ask decided' })).toBe('Why: subtle bug hunt (Stronger model rule; Changes: Ask decided). ')
  expect(menuWhy({ sure: 'confidence low, 0 of your tasks', rule: 'lower' })).toBe('Why: no reason given (confidence low, 0 of your tasks; Lowering rule). ')
  expect(menuWhy({ rule: 'lower' })).toBe('')
  expect(menuWhy({ rule: 'raise', decidedBy: 'the default decided' })).toBe('Why: no reason given (Raising rule; the default decided). ')
})

for (const surface of ['desktop', 'terminal'] as const) {
  const OPTS = { cacheTimer: 'off' }
  const HIGH_OPUS = { model: 'claude-opus-5-5', effort: 'high', store: { [CAL_STORE]: FREE_SWITCHES } }
  const BIG_LOWER = '{"level":"low","model":"same","size":"small","type":"lookup","read":300000,"write":20000,"steps":1,"reason":"One function lookup."}'
  const HAND_OFF = '{"level":"low","model":"haiku","size":"bulky","type":"search","read":150000,"write":3000,"steps":30,"reason":"repo-wide search"}'
  const RAISE = '{"level":"high","model":"same","type":"review","read":20000,"write":3000,"steps":8,"reason":"unknown cause"}'
  const FITS = '{"fit":{"haiku":"no","sonnet":"no","opus":"low","fable":"low"},"type":"lookup","read":2000,"write":300,"steps":1,"reason":"plain change"}'
  const warmUp = async (d: ReturnType<typeof drive>) => {
    await d.start(surface)
    await d.step('t0')
    await d.complete('t0')
  }
  test(`lowered: line 1 before the turn ends, the cost line added under it at the end (${surface})`, { timeoutMs: 30000, options: OPTS }, async ($, on) => {
    const h = engine(on, HIGH_OPUS)
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.1
    h.rating = BIG_LOWER
    await d.submit(LOOKUP)
    expect(await bandText($, surface), 'before the turn ends: line 1 only').toBe('Effort high → low: one function lookup')
    await d.step('t1', 0)
    await d.complete('t1')
    const text = await bandText($, surface)
    const [one, two, ...rest] = text.split('\n')
    expect(one, 'line 1 does not change at turn end').toBe('Effort high → low: one function lookup')
    expect(two).toMatch(/^This task cost \$0\.\d\d · saved ~\$[\d.]+$/)
    expect(rest).toEqual([])
    expect(text, 'no Confidence and no decider on the row').not.toMatch(/Confidence|default decided|⋯ changes/)
  })

  test(`raised: "Effort medium → high: unknown cause" (${surface})`, { timeoutMs: 30000, options: OPTS }, async ($, on) => {
    const h = engine(on, { model: 'claude-opus-5-5', effort: 'medium' })
    const d = drive($, h)
    await warmUp(d)
    h.rating = RAISE
    await d.submit(DEBUG)
    expect(await bandText($, surface)).toBe('Effort medium → high: unknown cause')
  })

  test(`hand-off: "Sent to Haiku: repo-wide search", no estimate on the row, cost line under it (${surface})`, { timeoutMs: 30000, options: OPTS }, async ($, on) => {
    const h = engine(on, { model: 'claude-opus-5-5', effort: 'medium' })
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.1
    h.rating = HAND_OFF
    await d.submit(SEARCH)
    expect(await bandText($, surface)).toMatch(/^Sent to Haiku: repo-wide search$/)
    await d.step('t1', 0)
    await d.agent('haiku')
    await d.step('t1', 0, 'a1')
    await d.step('t1', 1, 'a1')
    await d.step('t1', 1)
    await d.complete('t1')
    const [one, two] = (await bandText($, surface)).split('\n')
    expect(one).toBe('Sent to Haiku: repo-wide search')
    expect(two).toMatch(/^This task cost \$0\.\d\d( · saved ~\$[\d.]+)?$/)
  })

  test(`hand-off with no cost line (under $0.05): line 1 only, and no estimate comparison (${surface})`, { timeoutMs: 30000, options: OPTS }, async ($, on) => {
    const h = engine(on, { model: 'claude-opus-5-5', effort: 'medium' })
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.005
    h.rating = HAND_OFF
    await d.submit(SEARCH)
    await d.step('t1', 0)
    await d.agent('haiku')
    await d.step('t1', 0, 'a1')
    await d.step('t1', 1, 'a1')
    await d.step('t1', 1)
    await d.complete('t1')
    expect(await bandText($, surface)).toBe('Sent to Haiku: repo-wide search')
  })

  test(`review switch: "Review ran on Opus: subtle bug hunt" (${surface})`, { timeoutMs: 30000, options: OPTS }, async ($, on) => {
    const h = engine(on, { model: 'claude-sonnet-5-5', effort: 'medium', store: { [CAL_STORE]: FREE_SWITCHES } })
    const d = drive($, h)
    await warmUp(d)
    h.rating = REVIEW
    await d.submit(DEBUG)
    expect(await bandText($, surface)).toBe('Review ran on Opus: subtle bug hunt')
  })

  test(`no reason from the rater: line 1 is the action alone, no colon (${surface})`, { timeoutMs: 30000, options: OPTS }, async ($, on) => {
    const h = engine(on, HIGH_OPUS)
    const d = drive($, h)
    await warmUp(d)
    h.rating = BIG_LOWER.replace(',"reason":"One function lookup."', '')
    await d.submit(LOOKUP)
    expect(await bandText($, surface)).toBe('Effort high → low')
  })

  test(`a reason over 40 characters is cut at a word with … (${surface})`, { timeoutMs: 30000, options: OPTS }, async ($, on) => {
    const h = engine(on, HIGH_OPUS)
    const d = drive($, h)
    await warmUp(d)
    h.rating = BIG_LOWER.replace('One function lookup.', 'Rename a symbol across many files and update every caller.')
    await d.submit(LOOKUP)
    expect(await bandText($, surface)).toBe('Effort high → low: rename a symbol across many files and…')
  })

  test(`no cost line (under $0.05): only line 1 shows (${surface})`, { timeoutMs: 30000, options: OPTS }, async ($, on) => {
    const h = engine(on, HIGH_OPUS)
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.005
    h.rating = BIG_LOWER
    await d.submit(LOOKUP)
    await d.step('t1', 0)
    await d.complete('t1')
    expect(await bandText($, surface)).toBe('Effort high → low: one function lookup')
  })

  test(`Task cost line off: only line 1 shows (${surface})`, { timeoutMs: 30000, options: { ...OPTS, taskCost: 'off' } }, async ($, on) => {
    const h = engine(on, HIGH_OPUS)
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.1
    h.rating = BIG_LOWER
    await d.submit(LOOKUP)
    await d.step('t1', 0)
    await d.complete('t1')
    expect(await bandText($, surface)).toBe('Effort high → low: one function lookup')
  })

  test(`an unchanged task stays one line (${surface})`, { timeoutMs: 30000, options: OPTS }, async ($, on) => {
    const h = engine(on, { model: 'claude-opus-5-5', effort: 'low' })
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.5
    h.rating = FITS
    await d.submit(LOOKUP)
    await d.step('t1', 0)
    await d.complete('t1')
    expect(await bandText($, surface)).toMatch(/^This task cost \$0\.\d\d$/)
  })

  test(`a subscription: line 2 is the share of a 5-hour window with "saved" (${surface})`, { timeoutMs: 30000, options: { ...OPTS, billing: 'subscription' } }, async ($, on) => {
    const h = engine(on, HIGH_OPUS)
    h.rateLimits = [{ kind: 'five_hour', percentUsed: 10 }]
    h.windowStep = 1
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.5
    h.rating = BIG_LOWER
    await d.submit(LOOKUP)
    await d.step('t1', 0)
    await d.complete('t1')
    const [one, two] = (await bandText($, surface)).split('\n')
    expect(one).toBe('Effort high → low: one function lookup')
    expect(two).toMatch(/^This task used (~[\d.]+%|under 0\.1%) of a 5-hour window( · saved (~[\d.]+%|under 0\.1%))?$/)
  })

  test(`the ⋯ menu starts with Why, confidence, the rule and who decided; the estimate follows (${surface})`, { timeoutMs: 30000, options: OPTS }, async ($, on) => {
    const h = engine(on, HIGH_OPUS)
    const d = drive($, h)
    await warmUp(d)
    h.rating = BIG_LOWER
    await d.submit(LOOKUP)
    h.answers = {}
    const before = h.asked.length
    const ui = await mount($, surface)
    await ui.press({ key: 'mode' })
    await untilAsked(h, before)
    await ui.unmount()
    expect(h.asked.at(-1)?.question).toMatch(/^Why: one function lookup \(confidence low, [^;]+; Lowering rule; the default decided\)\. .*Options for this band\. /)
  })
}
