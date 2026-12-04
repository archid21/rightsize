import { expect, test } from 'claude-code/testing'
import { LOOKUP, RUNS_FILE, drive, engine } from './testkit'

// P-96: the rater also says what field the request is in; the run line logs it (`domain`), and nothing else uses it yet.

for (const surface of ['desktop', 'terminal'] as const) {
  const rating = (extra: string) => `{"fit":{"haiku":"no","sonnet":"no","opus":"medium","fable":"medium"},"type":"lookup","read":2000,"write":300,"steps":1,"reason":"plain change"${extra}}`
  const run = async ($: unknown, on: Parameters<Parameters<typeof test>[2]>[1], extra: string) => {
    const h = engine(on, { model: 'claude-opus-5-5', effort: 'high' })
    h.now = Date.now()
    const d = drive($, h)
    await d.start(surface)
    await d.step('t0')
    await d.complete('t0')
    h.rating = rating(extra)
    await d.submit(LOOKUP)
    await d.step('t1', 0)
    await d.complete('t1')
    const lines = (h.files[RUNS_FILE] ?? '').trim().split('\n').map(l => JSON.parse(l) as Record<string, unknown>)
    return lines.find(l => l.kind === 'run') ?? {}
  }
  const ROUTE_FIELDS = ['level', 'route', 'change', 'offered', 'estimate', 'stay', 'taken', 'stayRaw', 'tier', 'model', 'fit', 'type'] as const
  const routing = (l: Record<string, unknown>) => Object.fromEntries(ROUTE_FIELDS.map(k => [k, l[k]]))

  for (const [extra, want] of [[',"domain":"data"', 'data'], [',"domain":"poetry"', 'other'], ['', 'other']] as const) {
    test(`the run line carries the domain the rater gave; invalid or missing is "other": ${extra || 'missing'} gives ${want} (${surface})`, { timeoutMs: 30000 }, async ($, on) => {
      expect((await run($, on, extra)).domain).toBe(want)
    })
  }

  // One engine per test: each domain runs in its own test, and the last one compares what they logged.
  const seen: Record<string, Record<string, unknown>> = {}
  for (const domain of ['code', 'business']) {
    test(`a prompt rated in the ${domain} domain (${surface})`, { timeoutMs: 30000 }, async ($, on) => {
      const line = await run($, on, `,"domain":"${domain}"`)
      expect(line.domain).toBe(domain)
      seen[`${surface}:${domain}`] = routing(line)
    })
  }
  test(`a different domain changes no routing, estimate or cost field of the run line (${surface})`, async () => {
    const a = seen[`${surface}:code`]
    const b = seen[`${surface}:business`]
    expect(a, 'both ran').toBeDefined()
    expect(a).toEqual(b)
    expect(a?.change, 'a real route was taken').not.toBeUndefined()
  })
}
