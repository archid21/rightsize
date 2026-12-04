import { type TestBody, expect, test } from 'claude-code/testing'
import { LOG_PATH, NO_ONE, RUNS_FILE, drive, engine, settle } from './testkit'

// P-94 (ADR 0108): /rightsize optimize also runs by itself. Optimize check (daily, weekly, monthly, off; default weekly): at a main
// turn's end, when the period has passed since the last check, the same computation /rightsize optimize uses runs and changes nothing.
// The time is recorded whether or not it found anything. The first check waits one full period from the first run. When it finds
// suggestions, one band row says how many and the most they would save; Review opens the optimize pane, Not now hides the row.

const DAY = 24 * 60 * 60_000
const NOW = Date.parse('2027-01-15T18:00:00Z')
const ago = (d: number) => new Date(NOW - d * DAY).toISOString()
const HEADER = 'Optimize'
const CHECKED = 'optimizeCheckedAt'
const SKIPPED = 'optimizeSkipped'
const OPUS = { model: 'claude-opus-5-5', effort: 'medium' }

const rated = (actual = 0.1) => Array.from({ length: 40 }, (_, k) => ({ at: ago(k / 2), kind: 'run', session: 'old', actual }))
/** Keep warm that cost $20 and saved $5: one suggestion, "while it pays" to "off", saving $15.00. */
const WARM = [
  ...rated(),
  { at: ago(1), kind: 'run', session: 'old', actual: 5 },
  ...Array.from({ length: 10 }, (_, k) => ({ at: ago(k), kind: 'warm', session: 'old', overhead: 2 })),
  { at: ago(1), kind: 'warmSaved', session: 'old', saved: 5 },
]
/** Forty lowered turns that cost $2.00 more than staying: a second suggestion, Lowering to never lower, saving $2.00. */
const LOWERED = Array.from({ length: 40 }, (_, k) => ({ at: ago(k % 10), kind: 'run', session: 'old', change: 'lower', stay: 1, actual: 1.05 }))
const ONE = WARM
const TWO = [...WARM, ...LOWERED]
const NONE = rated()

type H = ReturnType<typeof engine>
type Over = { log?: readonly object[]; store?: Record<string, unknown>; options?: Record<string, string>; surface?: string }
const begin = async ($: unknown, on: Parameters<TestBody>[1], over: Over = {}) => {
  const h = engine(on, { ...OPUS, store: over.store ?? {} })
  h.now = NOW
  h.files[RUNS_FILE] = `${(over.log ?? ONE).map(l => JSON.stringify(l)).join('\n')}\n`
  h.answers = { [HEADER]: 'Not now' }
  const d = drive($, h)
  const surface = over.surface ?? 'terminal'
  await d.start(surface)
  let n = 0
  /** A main-chat request and the turn's end, with no prompt of its own: no run line joins the seeded ones. */
  const turnEnd = async () => {
    const id = `e${++n}`
    await d.step(id)
    await d.complete(id)
    await settle()
  }
  return { h, d, turnEnd, surface }
}
const asks = (h: H) => h.asked.filter(a => a.header === HEADER)
const logOf = (h: H) => h.files[LOG_PATH] ?? ''
const ran = (h: H) => /optimize check: (\d+ suggestion|not enough)/.test(logOf(h))
const OPTS = { cacheTimer: 'off' }

for (const surface of ['desktop', 'terminal'] as const) {
  const WEEK = { options: { ...OPTS }, timeoutMs: 30000 }

  test(`weekly (the default), 6 days after the last check: nothing runs and the time stays (${surface})`, WEEK, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, store: { [CHECKED]: NOW - 6 * DAY } })
    await turnEnd()
    expect(ran(h)).toBe(false)
    expect(asks(h)).toEqual([])
    expect(h.store[CHECKED]).toBe(NOW - 6 * DAY)
  })

  test(`weekly, 7 days after: runs, records the time, and asks once (${surface})`, WEEK, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, store: { [CHECKED]: NOW - 7 * DAY } })
    await turnEnd()
    expect(ran(h)).toBe(true)
    expect(h.store[CHECKED], 'the time is recorded').toBe(NOW)
    expect(asks(h).length).toBe(1)
    expect(asks(h)[0]?.options).toEqual(['Review now', 'Not now'])
    await turnEnd()
    expect(asks(h).length, 'not again until the next check').toBe(1)
  })

  test(`daily: due after 1 day and not after 23 hours (${surface})`, { options: { ...OPTS, optimizeCheck: 'daily' }, timeoutMs: 30000 }, async ($, on) => {
    const early = await begin($, on, { surface, store: { [CHECKED]: NOW - 23 * 60 * 60_000 } })
    await early.turnEnd()
    expect(ran(early.h), '23 hours').toBe(false)
  })
  test(`daily: runs and records the time after 1 day (${surface})`, { options: { ...OPTS, optimizeCheck: 'daily' }, timeoutMs: 30000 }, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, store: { [CHECKED]: NOW - DAY } })
    await turnEnd()
    expect(ran(h)).toBe(true)
    expect(h.store[CHECKED]).toBe(NOW)
    expect(asks(h).length).toBe(1)
  })

  test(`the saving's unit mirrors the setting: daily says /day (${surface})`, { options: { ...OPTS, optimizeCheck: 'daily' }, timeoutMs: 30000 }, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, log: TWO, store: { [CHECKED]: NOW - DAY } })
    await turnEnd()
    expect(asks(h)[0]?.question).toBe('Found 2 optimizations · potential savings ~$0.57/day')
  })
  test(`monthly says /month, the 30-day figure as it is (${surface})`, { options: { ...OPTS, optimizeCheck: 'monthly' }, timeoutMs: 30000 }, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, log: TWO, store: { [CHECKED]: NOW - 30 * DAY } })
    await turnEnd()
    expect(asks(h)[0]?.question).toBe('Found 2 optimizations · potential savings ~$17/month')
  })

  test(`monthly: 29 days is not due, 30 days is (${surface})`, { options: { ...OPTS, optimizeCheck: 'monthly' }, timeoutMs: 30000 }, async ($, on) => {
    const early = await begin($, on, { surface, store: { [CHECKED]: NOW - 29 * DAY } })
    await early.turnEnd()
    expect(ran(early.h), '29 days').toBe(false)
  })
  test(`monthly: runs and records the time after 30 days (${surface})`, { options: { ...OPTS, optimizeCheck: 'monthly' }, timeoutMs: 30000 }, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, store: { [CHECKED]: NOW - 30 * DAY } })
    await turnEnd()
    expect(ran(h)).toBe(true)
    expect(h.store[CHECKED]).toBe(NOW)
  })

  test(`off: no check at all, no time recorded (${surface})`, { options: { ...OPTS, optimizeCheck: 'off' }, timeoutMs: 30000 }, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, store: { [CHECKED]: NOW - 90 * DAY } })
    await turnEnd()
    expect(ran(h)).toBe(false)
    expect(asks(h)).toEqual([])
    expect(h.store[CHECKED]).toBe(NOW - 90 * DAY)
  })

  test(`off: not even a first-run time is stored (${surface})`, { options: { ...OPTS, optimizeCheck: 'off' }, timeoutMs: 30000 }, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface })
    await turnEnd()
    expect(h.store[CHECKED]).toBeUndefined()
  })

  test(`the first period after install is skipped: the first run starts the clock, one full period later it checks (${surface})`, WEEK, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface })
    await turnEnd()
    expect(ran(h), 'day one').toBe(false)
    expect(asks(h)).toEqual([])
    expect(h.store[CHECKED], 'the clock starts at the first run').toBe(NOW)
    h.now = NOW + 6 * DAY
    await turnEnd()
    expect(ran(h), 'day 6').toBe(false)
    h.now = NOW + 7 * DAY
    await turnEnd()
    expect(ran(h), 'day 7').toBe(true)
    expect(h.store[CHECKED]).toBe(NOW + 7 * DAY)
  })

  test(`found 2 changes: the row counts them and says the most they would save over 30 days (${surface})`, WEEK, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, log: TWO, store: { [CHECKED]: NOW - 8 * DAY } })
    await turnEnd()
    expect(asks(h)[0]?.question).toBe('Found 2 optimizations · potential savings ~$3.97/week')
  })

  test(`found 1 change: singular (${surface})`, WEEK, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, log: ONE, store: { [CHECKED]: NOW - 8 * DAY } })
    await turnEnd()
    expect(asks(h)[0]?.question).toBe('Found 1 optimization · potential savings ~$3.50/week')
  })

  test(`a subscription says API-equivalent, as the optimize pane does (${surface})`, { options: { ...OPTS, billing: 'subscription' }, timeoutMs: 30000 }, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, log: TWO, store: { [CHECKED]: NOW - 8 * DAY } })
    h.rateLimits = [{ kind: 'five_hour', percentUsed: 10 }]
    await turnEnd()
    expect(asks(h)[0]?.question).toBe('Found 2 optimizations · potential savings ~$3.97 API-equivalent/week')
  })

  test(`a suggestion with no dollar figure adds nothing to the total; with no figure at all the row has no amount (${surface})`, WEEK, async ($, on) => {
    // Lowering that saved a little: its suggestion has no saving; "never lower" would lose that little.
    const little = Array.from({ length: 40 }, (_, k) => ({ at: ago(k % 10), kind: 'run', session: 'old', change: 'lower', stay: 1, actual: 0.995 }))
    const { h, turnEnd } = await begin($, on, { surface, log: [...rated(), ...little], store: { [CHECKED]: NOW - 8 * DAY } })
    await turnEnd()
    expect(asks(h)[0]?.question).toBe('Found 1 optimization')
  })

  test(`nothing found: no row, silent, and the time is recorded (${surface})`, WEEK, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, log: NONE, store: { [CHECKED]: NOW - 8 * DAY } })
    await turnEnd()
    expect(ran(h)).toBe(true)
    expect(asks(h)).toEqual([])
    expect(h.store[CHECKED]).toBe(NOW)
  })

  test(`suggestions the person skipped in the last 30 days are not counted (${surface})`, WEEK, async ($, on) => {
    const skipped = { [SKIPPED]: { beforeCold: NOW - 5 * DAY } }
    const { h, turnEnd } = await begin($, on, { surface, log: TWO, store: { [CHECKED]: NOW - 8 * DAY, ...skipped } })
    await turnEnd()
    expect(asks(h)[0]?.question, 'the other one is counted').toBe('Found 1 optimization · potential savings ~$0.47/week')
  })

  test(`when the only suggestion was skipped the check is silent and the time is recorded (${surface})`, WEEK, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, log: ONE, store: { [CHECKED]: NOW - 8 * DAY, [SKIPPED]: { beforeCold: NOW - 5 * DAY } } })
    await turnEnd()
    expect(asks(h)).toEqual([])
    expect(h.store[CHECKED]).toBe(NOW)
  })

  test(`Band set to Never: no row, the check still runs and the time is recorded (${surface})`, { options: { ...OPTS, band: 'off' }, timeoutMs: 30000 }, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, store: { [CHECKED]: NOW - 8 * DAY } })
    await turnEnd()
    expect(ran(h)).toBe(true)
    expect(asks(h)).toEqual([])
    expect(h.store[CHECKED]).toBe(NOW)
  })

  test(`Review opens the same checklist pane as /rightsize optimize, and changes nothing (${surface})`, WEEK, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, store: { [CHECKED]: NOW - 8 * DAY } })
    h.answers = { [HEADER]: 'Review now' }
    await turnEnd()
    expect(h.paneOpens.at(-1)).toEqual({ id: 'rightsize-optimize', title: 'rightsize optimize', focus: true, closeOnEscape: true, holdToasts: true })
    expect(h.sets.filter(x => x.key !== 'optimizeCheck'), 'nothing applied').toEqual([])
  })

  test(`Not now opens no pane and the row is gone until the next check (${surface})`, WEEK, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, store: { [CHECKED]: NOW - 8 * DAY } })
    await turnEnd()
    expect(asks(h).length).toBe(1)
    expect(h.paneOpens).toEqual([])
    expect(h.question, 'dismissed').toBeNull()
    h.now = NOW + 7 * DAY
    await turnEnd()
    expect(asks(h).length, 'the next check asks again').toBe(2)
  })

  test(`an unanswered row goes at the next prompt and does not come back until the next check (${surface})`, WEEK, async ($, on) => {
    const { h, d, turnEnd } = await begin($, on, { surface, store: { [CHECKED]: NOW - 8 * DAY } })
    h.answers = { [HEADER]: NO_ONE }
    await turnEnd()
    expect(h.question?.header, 'on the band').toBe(HEADER)
    await d.submit('continue')
    expect(h.question?.header ?? null, 'gone with the prompt').not.toBe(HEADER)
    await turnEnd()
    expect(asks(h).length, 'not shown again').toBe(1)
    expect(logOf(h)).toContain('no answer on the band to Optimize')
  })

  test(`it never holds a prompt: the row is not a blocking question (${surface})`, WEEK, async ($, on) => {
    const { h, d, turnEnd } = await begin($, on, { surface, store: { [CHECKED]: NOW - 8 * DAY } })
    h.answers = { [HEADER]: NO_ONE }
    await turnEnd()
    const r = await d.submit('continue')
    expect(JSON.stringify(r ?? {})).not.toContain('block')
  })

  test(`never mid-turn: a subagent's end and a stopped turn do not check (${surface})`, WEEK, async ($, on) => {
    const { h, d } = await begin($, on, { surface, store: { [CHECKED]: NOW - 8 * DAY } })
    await d.answer('agent-helper')
    await settle()
    expect(ran(h), 'a subagent finished').toBe(false)
    await d.step('x1')
    await d.abort('x1')
    await settle()
    expect(ran(h), 'the person stopped the turn').toBe(false)
    expect(h.store[CHECKED]).toBe(NOW - 8 * DAY)
    await d.step('x2')
    await d.complete('x2')
    await settle()
    expect(ran(h), 'a main turn ended').toBe(true)
  })
}
