import { type TestBody, expect, test } from 'claude-code/testing'
import { CAL_STORE, DEFAULT_PRICES, factor, rawMainCost, usageCost } from './cost'
import { parseRating, ratingSystem } from './rate'
import { LOG_PATH, NO_ONE, RUNS_FILE, drive, engine, flush, mount, settle } from './testkit'

// P-95 (ADR 0109): Learn from past chats. One band row offers it once ("Learn from your last 30 days of chats? About $2–6 at API
// prices."); /rightsize learn runs it any time after a confirm. It reads the last 30 days of transcripts (at most 300 typed prompts,
// most recent first), rates each with the live rater in the background, and seeds calibration at half weight. Seeded results live
// in the plugin's store, not the run log: no report total, saving or task cost reads them.

const near = (a: number | undefined, b: number) => a !== undefined && Math.abs(a - b) < 1e-4
const DAY = 24 * 60 * 60_000
const NOW = Date.parse('2027-01-15T18:00:00Z')
const iso = (msAgo: number) => new Date(NOW - msAgo).toISOString()
const HEADER = 'Learn'
const HOME = '/home/test'
const PROJECTS = `${HOME}/.claude/projects`
const USAGE = { input_tokens: 100, output_tokens: 200, cache_read_input_tokens: 5000, cache_creation_input_tokens: 300 }
const OPUS = { model: 'claude-opus-5-5', effort: 'medium' }
const RATING = '{"fit":{"haiku":"no","sonnet":"low","opus":"low","fable":"low"},"type":"lookup","subject":"code","read":2000,"write":300,"steps":2,"continues":false,"sure":true,"reason":"one lookup"}'
/** A rating call that costs $2.00 (200,000 output tokens on Sonnet at $10 a million). */
const TWO_DOLLARS = { input_tokens: 0, output_tokens: 200_000, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }

type Prompt = { id: string; msAgo: number; text?: string; usage?: object | null; model?: string; effort?: string; cwd?: string }
const transcript = (prompts: Prompt[]) =>
  prompts
    .flatMap(p => {
      const cwd = p.cwd ?? '/proj'
      const lines: object[] = [{ type: 'user', uuid: p.id, timestamp: iso(p.msAgo), isSidechain: false, cwd, sessionId: 's1', message: { role: 'user', content: p.text ?? `prompt ${p.id}` } }]
      if (p.usage !== null) {
        lines.push({ type: 'assistant', uuid: `r-${p.id}`, timestamp: iso(p.msAgo - 1000), isSidechain: false, effort: p.effort ?? 'medium', cwd, sessionId: 's1', message: { id: `m-${p.id}`, role: 'assistant', model: p.model ?? 'claude-sonnet-5-5', content: [{ type: 'text', text: 'ok' }], ...(p.usage === undefined ? { usage: USAGE } : { usage: p.usage }) } })
      }
      return lines
    })
    .map(l => JSON.stringify(l))
    .join('\n')
const at = (name: string, folder = '-proj') => `${PROJECTS}/${folder}/${name}.jsonl`
const some = (n: number, over: Partial<Prompt> = {}): Prompt[] => Array.from({ length: n }, (_, k) => ({ id: `p${k}`, msAgo: (n - k) * 60_000 + 60_000, ...over }))

type H = ReturnType<typeof engine>
type Over = { store?: Record<string, unknown>; options?: Record<string, string>; files?: Record<string, string>; surface?: string; log?: string }
const begin = async ($: unknown, on: Parameters<TestBody>[1], over: Over = {}) => {
  const h = engine(on, { ...OPUS, store: over.store ?? {} })
  h.now = NOW
  h.rating = RATING
  h.ratingUsage = {}
  for (const [path, text] of Object.entries(over.files ?? {})) h.files[path] = text
  if (over.log) h.files[RUNS_FILE] = over.log
  h.answers = { [HEADER]: 'OK' }
  const d = drive($, h)
  const surface = over.surface ?? 'terminal'
  await d.start(surface)
  let n = 0
  const turnEnd = async () => {
    const id = `e${++n}`
    await d.step(id)
    await d.complete(id)
    await settle()
  }
  return { h, d, turnEnd, surface }
}
/** Waits until the seed is stored (a run finished) or a row has said it found nothing. */
const done = async (h: H, until: () => boolean = () => h.store.learnSeed !== undefined && h.store.learnSeed !== null) => {
  for (let i = 0; i < 400 && !until(); i++) await flush()
  await settle()
}
const asks = (h: H) => h.asked.filter(a => a.header === HEADER)
const logOf = (h: H) => h.files[LOG_PATH] ?? ''
const runLines = (h: H) => (h.files[RUNS_FILE] ?? '').split('\n').filter(Boolean).map(l => JSON.parse(l) as Record<string, unknown>)
const phases = (h: H) => h.stateWrites.filter(w => w.key === 'learnPhase').map(w => w.value as { at: string; tick?: number } | null)
const lastPhase = (h: H) => phases(h).at(-1)?.at
const seedN = (h: H) => (h.store.learnSeed as { n?: number } | undefined)?.n
const OPTS = { cacheTimer: 'off' }
const FILES = (n = 3) => ({ [at('s1')]: transcript(some(n)) })
const OFFER = 'Learn from your last 30 days of chats? About $2–6 at API prices.'
const UNOFFERED = { learnOffered: undefined }

for (const surface of ['desktop', 'terminal'] as const) {
  const OFFER_TEST = { options: { ...OPTS }, timeoutMs: 30000 }

  test(`the offer shows once, at a turn's end, as a band row with Learn and Not now (${surface})`, OFFER_TEST, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, store: UNOFFERED, files: FILES() })
    await turnEnd()
    expect(asks(h).length).toBe(1)
    expect(asks(h)[0]?.question).toBe(OFFER)
    expect(asks(h)[0]?.options).toEqual(['Learn', 'Not now'])
    expect(h.store.learnOffered).toBe(true)
    await turnEnd()
    await turnEnd()
    expect(asks(h).length, 'never again').toBe(1)
    expect(h.ratings, 'asking costs nothing').toBe(0)
  })

  test(`Not now never asks again, not even in a later session, and nothing is read or rated (${surface})`, OFFER_TEST, async ($, on) => {
    const first = await begin($, on, { surface, store: UNOFFERED, files: FILES() })
    first.h.answers = { [HEADER]: 'Not now' }
    await first.turnEnd()
    expect(asks(first.h).length).toBe(1)
    expect(first.h.ratings).toBe(0)
    expect(first.h.store.learnSeed ?? null).toBeNull()
    // A later session: the same store, started again.
    await first.d.start(surface)
    await first.turnEnd()
    expect(asks(first.h).length, 'a new session').toBe(1)
    expect(first.h.ratings).toBe(0)
  })

  test(`an unanswered offer goes at the next prompt and is not offered again (${surface})`, OFFER_TEST, async ($, on) => {
    const { h, d, turnEnd } = await begin($, on, { surface, store: UNOFFERED, files: FILES() })
    h.answers = { [HEADER]: NO_ONE }
    await turnEnd()
    expect(h.question?.header).toBe(HEADER)
    await d.submit('continue')
    await turnEnd()
    expect(asks(h).length).toBe(1)
    expect(h.ratingPrompts.filter(p => p.includes('prompt p')), 'no past prompt was rated').toEqual([])
    expect(h.store.learnSeed ?? null).toBeNull()
    expect(logOf(h)).toContain('no answer on the band to Learn')
  })

  test(`the offer never holds a prompt: it is not a blocking question (${surface})`, OFFER_TEST, async ($, on) => {
    const { h, d, turnEnd } = await begin($, on, { surface, store: UNOFFERED, files: FILES() })
    h.answers = { [HEADER]: NO_ONE }
    await turnEnd()
    const r = await d.submit('continue')
    expect(JSON.stringify(r ?? {})).not.toContain('block')
  })

  test(`Learn runs it: every kept prompt is rated, a seed is stored, and the band label says Done with no extra row (${surface})`, OFFER_TEST, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, store: UNOFFERED, files: FILES(4) })
    h.answerQueue = { [HEADER]: ['Learn'] }
    await turnEnd()
    await done(h)
    expect(h.ratings).toBe(4)
    expect(h.completions.every(m => m === 'sonnet')).toBe(true)
    expect(seedN(h)).toBe(4)
    expect(asks(h).filter(a => a.options.length === 1), 'no done row').toEqual([])
    const ticks = phases(h).filter(p => p?.at === 'running').map(p => p?.tick)
    expect(ticks, 'the dots move once per rated prompt').toEqual([0, 1, 2, 3, 4])
    expect(lastPhase(h)).toBe('done')
    expect(logOf(h)).toContain('Learned from 4 past prompts')
  })

  test(`the offer is not marked and not shown with Band set to Never, so it comes at a later start (${surface})`, { options: { ...OPTS, band: 'off' }, timeoutMs: 30000 }, async ($, on) => {
    const { h, turnEnd } = await begin($, on, { surface, store: UNOFFERED, files: FILES() })
    await turnEnd()
    expect(asks(h)).toEqual([])
    expect(h.store.learnOffered ?? null).toBeNull()
    expect(h.ratings).toBe(0)
  })
}

const T = { options: { ...OPTS }, timeoutMs: 30000 }

test('/rightsize learn states the cost and asks first; Not now reads and rates nothing', T, async ($, on) => {
  const { h, d } = await begin($, on, { files: FILES() })
  h.answers = { [HEADER]: 'Not now' }
  const r = await d.command('learn')
  expect(r.text).toBe('Nothing was learned.')
  expect(asks(h).length).toBe(1)
  expect(asks(h)[0]?.question).toContain('Learn from your last 30 days of chats? About $2–6 at API prices.')
  expect(asks(h)[0]?.options).toEqual(['Learn', 'Not now'])
  await settle()
  expect(h.ratings).toBe(0)
  expect(h.store.learnSeed ?? null).toBeNull()
})

test('/rightsize learn after a Yes runs in the background and says so', T, async ($, on) => {
  const { h, d } = await begin($, on, { files: FILES(3) })
  h.answers = { [HEADER]: 'Learn' }
  const r = await d.command('learn')
  expect(r.text).toContain('Learning from your last 30 days of chats in the background')
  await done(h)
  expect(h.ratings).toBe(3)
  expect(seedN(h)).toBe(3)
})

test('on a subscription the confirm says API-equivalent until the 5-hour window rate is known', { options: { ...OPTS, billing: 'subscription' }, timeoutMs: 30000 }, async ($, on) => {
  const { h, d } = await begin($, on, { files: FILES() })
  h.rateLimits = [{ kind: 'five_hour', percentUsed: 10 }]
  h.answers = { [HEADER]: 'Not now' }
  await d.command('learn')
  expect(asks(h)[0]?.question).toContain('Learn from your last 30 days of chats? About $2–6 API-equivalent.')
})

test('on a subscription with a known rate the confirm says a share of the 5-hour window', { options: { ...OPTS, billing: 'subscription' }, timeoutMs: 30000 }, async ($, on) => {
  const log = Array.from({ length: 5 }, (_, k) => JSON.stringify({ at: new Date(NOW - (k + 1) * 3600_000).toISOString(), kind: 'run', session: 'old', actual: 1, before: { five_hour: 10 + k }, after: { five_hour: 12 + k }, durationMs: 60_000 })).join('\n')
  const { h, d } = await begin($, on, { files: FILES(), log })
  h.rateLimits = [{ kind: 'five_hour', percentUsed: 10 }]
  h.answers = { [HEADER]: 'Not now' }
  await d.command('learn')
  expect(asks(h)[0]?.question).toMatch(/About ~[\d.]+(–[\d.]+)?% of a 5-hour window\./)
})

test('it is in the help list', T, async ($, on) => {
  const { d } = await begin($, on)
  expect((await d.command('help')).text).toMatch(/\/rightsize learn +/)
})

test('300 prompts at most, most recent first', T, async ($, on) => {
  const { h, d } = await begin($, on, { files: { [at('s1')]: transcript(some(305)) } })
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  expect(h.ratings).toBe(300)
  expect(seedN(h)).toBe(300)
  expect(h.ratingPrompts.some(p => p.includes('prompt p0\n')), 'the oldest is left out').toBe(false)
  expect(h.ratingPrompts[0]).toContain('prompt p304')
})

test('only the last 30 days: older prompts and files are not read for rating', T, async ($, on) => {
  const old = transcript([{ id: 'o1', msAgo: 31 * DAY }])
  const files = { ...FILES(2), [at('old')]: old }
  const { h, d } = await begin($, on, { files })
  h.mtimes[at('old')] = NOW - 31 * DAY
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  expect(h.ratings).toBe(2)
  expect(h.ratingPrompts.some(p => p.includes('prompt o1'))).toBe(false)
})

test('a prompt that falls just outside 30 days inside a recently written file is not rated either', T, async ($, on) => {
  const { h, d } = await begin($, on, { files: { [at('s1')]: transcript([{ id: 'o1', msAgo: 30 * DAY + 5000 }, { id: 'i1', msAgo: 29 * DAY }]) } })
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  expect(h.ratings).toBe(1)
})

test('the $6 cap stops it, counted from the rating calls real usage; the rest is left unrated', T, async ($, on) => {
  const { h, d } = await begin($, on, { files: FILES(10) })
  h.ratingUsage = TWO_DOLLARS
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  expect(h.ratings, 'three calls of $2.00 reach $6').toBe(3)
  const overhead = runLines(h).filter(l => l.kind === 'overhead').reduce((n, l) => n + Number(l.overhead), 0)
  expect(near(overhead, 6)).toBe(true)
  expect(seedN(h)).toBe(3)
  expect(lastPhase(h)).toBe('capped')
})

test('rating calls are logged as overhead, so the report counts them as rightsize\'s cost', T, async ($, on) => {
  const { h, d } = await begin($, on, { files: FILES(3) })
  h.ratingUsage = { input_tokens: 1000, output_tokens: 100, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  const lines = runLines(h)
  expect(lines.filter(l => l.kind === 'overhead').length).toBe(3)
  expect(lines.some(l => l.kind === 'run'), 'no run line is made from a past prompt').toBe(false)
  const each = 1000 * 2e-6 + 100 * 10e-6
  expect(lines.filter(l => l.kind === 'overhead').every(l => Math.abs(Number(l.overhead) - each) < 1e-4)).toBe(true)
})

test('a prompt whose replies have no usage is skipped and never rated', T, async ($, on) => {
  const files = { [at('s1')]: transcript([{ id: 'a', msAgo: 300_000 }, { id: 'b', msAgo: 200_000, usage: null }, { id: 'c', msAgo: 100_000 }]) }
  const { h, d } = await begin($, on, { files })
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  expect(h.ratings).toBe(2)
  expect(h.ratingPrompts.some(p => p.includes('prompt b'))).toBe(false)
  expect(lastPhase(h)).toBe('done')
})

test("transcripts from rightsize's own test runs (mods-logs) are skipped", T, async ($, on) => {
  const files = {
    [at('s1')]: transcript(some(2)),
    [at('own', '-home-test--claude-mods-logs-rightsize-sess-1')]: transcript([{ id: 'x1', msAgo: 100_000 }]),
    [at('own2')]: transcript([{ id: 'x2', msAgo: 100_000, cwd: `${HOME}/.claude/mods-logs/rightsize/sess-2` }]),
  }
  const { h, d } = await begin($, on, { files })
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  expect(h.ratings).toBe(2)
  expect(h.ratingPrompts.some(p => p.includes('prompt x'))).toBe(false)
})

test('a fork or copy that repeats a message uuid is counted once', T, async ($, on) => {
  const base = transcript(some(3))
  const files = { [at('s1')]: base, [at('fork')]: `${base}\n${transcript([{ id: 'n1', msAgo: 10_000 }])}` }
  const { h, d } = await begin($, on, { files })
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  expect(h.ratings, 'three shared prompts and one new').toBe(4)
  expect(seedN(h)).toBe(4)
})

test("a subagent's transcript counts toward its prompt's real cost", T, async ($, on) => {
  const sub = [{ type: 'assistant', uuid: 'sub1', timestamp: iso(150_000 - 500), isSidechain: true, effort: 'low', sessionId: 's1', message: { id: 'ms1', role: 'assistant', model: 'claude-haiku-5-5', content: [], usage: USAGE } }].map(l => JSON.stringify(l)).join('\n')
  const files = { [at('s1')]: transcript([{ id: 'a', msAgo: 200_000 }]), [`${PROJECTS}/-proj/s1/subagents/agent-1.jsonl`]: sub }
  const { h, d } = await begin($, on, { files })
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  const state = h.store.learnSeed as { keys: Record<string, { act: number }> }
  const expected = usageCost(DEFAULT_PRICES, 'claude-sonnet-5-5', USAGE) + usageCost(DEFAULT_PRICES, 'claude-haiku-5-5', USAGE)
  expect(near(state.keys['lookup:main']?.act, expected)).toBe(true)
})

test('the rater is exactly the live rater: its system text, its prompt, Sonnet', T, async ($, on) => {
  const { h, d } = await begin($, on, { files: { [at('s1')]: transcript([{ id: 'a', msAgo: 200_000, text: 'rename foo to bar', effort: 'high' }]) } })
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  expect(h.completions).toEqual(['sonnet'])
  expect(h.completionSystems[0]).toBe(ratingSystem('sonnet', 'high'))
  expect(h.ratingPrompts[0]).toContain('<request>\nrename foo to bar\n</request>')
  expect(h.ratingTimeouts[0]).toBeGreaterThan(0)
})

test('seeded runs count half in calibration: the report details line says the factor and where it was seeded from', T, async ($, on) => {
  const { h, d } = await begin($, on, { files: FILES(4) })
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  const r = parseRating(RATING, 'sonnet')
  if (!r) throw new Error('rating fixture')
  const context = 100 + 5000 + 300
  const estimated = rawMainCost(r, { tier: 'sonnet', level: 'medium', context, prices: DEFAULT_PRICES, cal: {}, stepExp: 0 }, 'medium')
  const actual = usageCost(DEFAULT_PRICES, 'claude-sonnet-5-5', USAGE)
  const ratio = actual / estimated
  const half = factor({ 'lookup:main': { n: 2, ratio, act: actual, est: estimated } }, 'lookup:main')
  const full = factor({ 'lookup:main': { n: 4, ratio, act: actual, est: estimated } }, 'lookup:main')
  expect(Math.abs(half - full), 'the two weights differ in this fixture').toBeGreaterThan(0.005)
  const text = (await d.command('report details')).text ?? ''
  expect(text).toContain(`lookup ${half.toFixed(2)}x`)
  expect(text).toContain('seeded from 4 past prompts')
  expect(text).not.toContain('4 runs measured')
})

const LIVE_AND_SEED = (liveN: number) => ({
  [CAL_STORE]: { 'lookup:main': { n: liveN, ratio: 2, act: 2, est: 1 }, 'lookup:main:opus': { n: liveN, ratio: 2, act: 2, est: 1 } },
  learnSeed: { n: 8, at: '2027-01-14T00:00:00.000Z', keys: { 'lookup:main': { n: 8, act: 4, est: 1 }, 'lookup:main:opus': { n: 8, act: 4, est: 1 } } },
})

test('with 10 live runs of a type and model the seed is ignored: the report shows the live factor alone', T, async ($, on) => {
  const { d } = await begin($, on, { store: LIVE_AND_SEED(10) })
  const text = (await d.command('report details')).text ?? ''
  expect(text).toContain(`lookup ${factor({ 'lookup:main': { n: 10, ratio: 2 } }, 'lookup:main').toFixed(2)}x`)
})

test('with 9 live runs the seed still counts, at half weight', T, async ($, on) => {
  const { d } = await begin($, on, { store: LIVE_AND_SEED(9) })
  const text = (await d.command('report details')).text ?? ''
  // 9 live runs at 2.0 and 8 seeded (4 of weight) at 4.0: dollar-weighted ratio (9*2 + 4*4) / 13.
  const blended = factor({ 'lookup:main': { n: 13, ratio: (9 * 2 + 4 * 4) / 13 } }, 'lookup:main')
  expect(text).toContain(`lookup ${blended.toFixed(2)}x`)
  expect(text).toContain('seeded from 8 past prompts')
})

test('seeded results change no report total: the plain report is the same after Learn when the rating calls are free', T, async ($, on) => {
  const log = Array.from({ length: 6 }, (_, k) => JSON.stringify({ at: new Date(NOW - (k + 1) * 3600_000).toISOString(), kind: 'run', session: 'old', type: 'lookup', route: 'main', tier: 'opus', model: 'claude-opus-5-5', change: 'lower', stay: 1, taken: 0.4, actual: 0.4, estimate: 0.5, level: 'low', normal: 'medium', promptStart: `task ${k}`, submittedAt: new Date(NOW - (k + 1) * 3600_000 - 60_000).toISOString() })).join('\n')
  const { h, d } = await begin($, on, { files: FILES(5), log })
  const before = (await d.command('report')).text ?? ''
  const status = (await d.command('status')).text ?? ''
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  const after = (await d.command('report')).text ?? ''
  expect(after).toBe(before)
  expect(before).toContain('lookup')
  expect(runLines(h).filter(l => l.kind === 'run').length, 'only the six that were there').toBe(6)
  // The session's totals and the status summary read the log's lines only.
  expect(((await d.command('status')).text ?? '').split('\n').filter(l => /rated|run/i.test(l))).toEqual(status.split('\n').filter(l => /rated|run/i.test(l)))
})

test('a second Learn replaces the seed: no double counting', T, async ($, on) => {
  const { h, d } = await begin($, on, { files: FILES(3) })
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  expect(seedN(h)).toBe(3)
  const first = h.store.learnSeed
  h.files[at('s1')] = transcript(some(5).map(p => ({ ...p, id: `q${p.id}` })))
  h.store.learnSeed = { ...(first as object) }
  await d.command('learn')
  await done(h, () => seedN(h) === 5)
  expect(seedN(h), 'the new run replaces the old one').toBe(5)
  const keys = (h.store.learnSeed as { keys: Record<string, { n: number }> }).keys
  expect(keys['lookup:main']?.n).toBe(5)
  expect(h.ratings, 'every prompt of the second run was rated afresh').toBe(8)
})

test('/rightsize reset (Cost measurement) clears the seed too, and the report line goes', T, async ($, on) => {
  const { h, d } = await begin($, on, { files: FILES(3) })
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  expect(((await d.command('report details')).text ?? '')).toContain('seeded from 3 past prompts')
  h.answers = { Reset: 'Cost measurement', Confirm: 'Yes' }
  await d.command('reset')
  expect(h.store.learnSeed ?? null).toBeNull()
  expect(h.store.learnState ?? null).toBeNull()
  expect(((await d.command('report details')).text ?? '')).not.toContain('seeded from')
  expect(h.store.learnOffered, 'the offer is not made again').toBe(true)
})

test('/rightsize reset (Both) clears the seed too', T, async ($, on) => {
  const { h, d } = await begin($, on, { store: LIVE_AND_SEED(3) })
  h.answers = { Reset: 'Both', Confirm: 'Yes' }
  await d.command('reset')
  expect(h.store.learnSeed ?? null).toBeNull()
})

test('an interrupted run restarts at the next start and does not pay twice for prompts it already rated', T, async ($, on) => {
  const rated = { t: 'lookup', m: 'sonnet', l: 'medium', a: 0.01, e: 0.01 }
  const store = { learnState: { startedAt: NOW - 3600_000, spent: 0.5, rated: { p0: rated, p1: rated } } }
  const h = engine(on, { ...OPUS, store })
  h.now = NOW
  h.rating = RATING
  h.ratingUsage = {}
  h.files[at('s1')] = transcript(some(5))
  h.answers = { [HEADER]: 'OK' }
  await drive($, h).start('terminal')
  await done(h)
  expect(h.ratings, 'p0 and p1 were rated before').toBe(3)
  expect(h.ratingPrompts.some(p => p.includes('prompt p0\n') || p.includes('prompt p1\n'))).toBe(false)
  expect(seedN(h)).toBe(5)
  expect(logOf(h)).toContain('learn from past chats: resuming')
})

test('the spend before an interruption counts toward the $6 cap', T, async ($, on) => {
  const store = { learnState: { startedAt: NOW - 3600_000, spent: 5, rated: {} } }
  const h = engine(on, { ...OPUS, store })
  h.now = NOW
  h.rating = RATING
  h.ratingUsage = TWO_DOLLARS
  h.files[at('s1')] = transcript(some(6))
  h.answers = { [HEADER]: 'OK' }
  await drive($, h).start('terminal')
  await done(h)
  expect(h.ratings, 'one call fits under $6 once $5 is spent: the first runs alone, and $7 stops the rest').toBe(1)
})

test('another session that is learning now (a fresh lock) blocks a second run', T, async ($, on) => {
  const { h, d } = await begin($, on, { files: FILES(3), store: { learnLock: NOW - 5000 } })
  h.answers = { [HEADER]: 'Learn' }
  const r = await d.command('learn')
  expect(r.text).toContain('already learning')
  await settle()
  expect(h.ratings).toBe(0)
})

test('no transcripts: it says so and stores nothing', T, async ($, on) => {
  const { h, d } = await begin($, on)
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h, () => lastPhase(h) === 'none')
  expect(lastPhase(h)).toBe('none')
  expect(asks(h).filter(a => a.options.length === 1), 'no done row').toEqual([])
  expect(h.store.learnSeed ?? null).toBeNull()
  expect(h.ratings).toBe(0)
})

test('a rating that fails is skipped and not retried; the others still seed', T, async ($, on) => {
  const { h, d } = await begin($, on, { files: FILES(3) })
  h.ratingQueue = ['unavailable']
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  expect(h.ratings).toBe(3)
  expect(seedN(h)).toBe(2)
})

test('privacy: no prompt text is stored, and nothing is sent anywhere but the rater', T, async ($, on) => {
  const secret = 'rename the zebra-quartz widget in src/zebra.ts'
  const { h, d } = await begin($, on, { files: { [at('s1')]: transcript([{ id: 'a', msAgo: 100_000, text: secret }]) } })
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  expect(h.ratingPrompts[0]).toContain(secret)
  expect(JSON.stringify(h.store)).not.toContain('zebra')
  expect(Object.values(h.files).filter(t => t.includes('zebra')).length, 'only the transcript itself').toBe(1)
  expect(h.posts).toEqual([])
})

test('nothing runs at a normal start when nobody said Learn', T, async ($, on) => {
  const { h, turnEnd } = await begin($, on, { files: FILES(3) })
  await turnEnd()
  await settle()
  expect(h.ratings).toBe(0)
  expect(h.store.learnState ?? null).toBeNull()
})

test('the Done label is drawn top left, stays until a prompt after it was drawn, then the label is plain again', { options: { ...OPTS, band: 'always' }, timeoutMs: 30000 }, async ($, on) => {
  const { h, d, turnEnd } = await begin($, on, { files: FILES(2) })
  h.answers = { [HEADER]: 'Learn' }
  await d.command('learn')
  await done(h)
  await d.submit('continue')
  await turnEnd()
  expect(lastPhase(h), 'not drawn yet: a prompt does not clear it').toBe('done')
  const ui = await mount($, 'terminal')
  const texts = (await ui.findAll({ type: 'Text' })).map(t => t.text ?? '')
  expect(texts.some(t => t.startsWith('rightsize · Learning... Done'))).toBe(true)
  await ui.unmount()
  await d.submit('next')
  await settle()
  expect(phases(h).at(-1) ?? null).toBeNull()
})
