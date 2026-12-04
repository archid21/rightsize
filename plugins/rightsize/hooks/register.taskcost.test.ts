import { expect, test } from 'claude-code/testing'
import { CAL_STORE } from './cost'
import { FREE_SWITCHES, LOOKUP, SEARCH, bandText, drive, engine, mount, setBand } from './testkit'

// P-93: when a typed prompt's last turn ends, the Prompt row says what the task cost, and what rightsize saved on it when it changed
// something and saved money. It is never shown while a turn runs, never holds a prompt, and goes with the next prompt. The Task cost
// line row (on by default) and Band = Never turn it off.

for (const surface of ['desktop', 'terminal'] as const) {
  const buttons = async ($: unknown) => {
    const ui = await mount($, surface)
    const found = (await ui.findAll({ type: 'Button' })).map(b => ({ key: String(b.props?.key), label: String(b.props?.label ?? '') }))
    await ui.unmount()
    return found
  }
  const HIGH_OPUS = { model: 'claude-opus-5-5', effort: 'high', store: { [CAL_STORE]: FREE_SWITCHES } }
  const OPTS = { cacheTimer: 'off' }
  // Only Opus at low fits: nothing is changed.
  const FITS = '{"fit":{"haiku":"no","sonnet":"no","opus":"low","fable":"low"},"type":"lookup","read":2000,"write":300,"steps":1,"reason":"plain change"}'
  // A big lookup that is lowered: staying at high would have cost far more than the turn did.
  const BIG_LOWER = '{"level":"low","model":"same","size":"small","type":"lookup","read":300000,"write":20000,"steps":1,"reason":"one function lookup"}'
  const HAND_OFF = '{"level":"low","model":"haiku","size":"bulky","type":"search","read":150000,"write":3000,"steps":30,"reason":"repo-wide search"}'

  const turn = async (d: ReturnType<typeof drive>, h: ReturnType<typeof engine>, id: string, text: string, rating: string) => {
    h.rating = rating
    await d.submit(text)
    await d.step(id, 0)
    await d.complete(id)
  }
  const warmUp = async (d: ReturnType<typeof drive>) => {
    await d.start(surface)
    await d.step('t0')
    await d.complete('t0')
  }

  test(`a lowered task: the lowering text, then the cost and the saving, and the Redo button stays (${surface})`, { timeoutMs: 30000, options: OPTS }, async ($, on) => {
    const h = engine(on, HIGH_OPUS)
    // Run lines are stamped with the real time; the 30-day window counts back from the kit's clock.
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.1
    h.rating = BIG_LOWER
    await d.submit(LOOKUP)
    expect(await bandText($, surface), 'while the turn runs: no cost line').not.toContain('This task cost')
    await d.step('t1', 0)
    expect(await bandText($, surface), 'still running').not.toContain('This task cost')
    await d.complete('t1')
    const text = await bandText($, surface)
    expect(text).toMatch(/^Effort lowered: high → low\. .*This task cost \$0\.\d\d · rightsize saved ~\$[\d.]+$/)
    expect(text, 'the cost line follows the rest of the row').toContain('Why: One function lookup.')
    expect(text, 'no estimate comparison').not.toMatch(/vs ~|% saved/)
    expect((await buttons($)).find(b => b.key === 'retry')?.label, 'the undo stays').toMatch(/^Redo at high/)
  })

  test(`an unchanged task: a cost-only Prompt row on "when it acts", gone with the next prompt (${surface})`, { timeoutMs: 30000, options: OPTS }, async ($, on) => {
    const h = engine(on, { model: 'claude-opus-5-5', effort: 'low' })
    // Run lines are stamped with the real time; the 30-day window counts back from the kit's clock.
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.5
    await turn(d, h, 't1', LOOKUP, FITS)
    const text = await bandText($, surface)
    expect(text).toMatch(/^This task cost \$0\.\d\d$/)
    expect(text, 'nothing is said about savings when nothing changed').not.toContain('saved')
    h.rating = FITS
    await d.submit('and one more thing')
    expect(await bandText($, surface), 'the next prompt takes the line away').not.toContain('This task cost')
  })

  test(`a task under $0.05 has no line (${surface})`, { timeoutMs: 30000, options: OPTS }, async ($, on) => {
    const h = engine(on, { model: 'claude-opus-5-5', effort: 'low' })
    // Run lines are stamped with the real time; the 30-day window counts back from the kit's clock.
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.01
    await turn(d, h, 't1', LOOKUP, FITS)
    expect(await bandText($, surface)).toBe('')
  })

  test(`Task cost line off: no line, and the lowering text is as it was (${surface})`, { timeoutMs: 30000, options: { ...OPTS, taskCost: 'off' } }, async ($, on) => {
    const h = engine(on, HIGH_OPUS)
    // Run lines are stamped with the real time; the 30-day window counts back from the kit's clock.
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.1
    await turn(d, h, 't1', LOOKUP, BIG_LOWER)
    const text = await bandText($, surface)
    expect(text).toMatch(/^Effort lowered: high → low\./)
    expect(text).not.toContain('This task cost')
  })

  test(`Task cost line off: an unchanged task shows nothing either (${surface})`, { timeoutMs: 30000, options: { ...OPTS, taskCost: 'off' } }, async ($, on) => {
    const h = engine(on, { model: 'claude-opus-5-5', effort: 'low' })
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.5
    await turn(d, h, 't1', LOOKUP, FITS)
    expect(await bandText($, surface)).toBe('')
  })

  test(`Band = Never: no line (${surface})`, { timeoutMs: 30000, options: { ...OPTS, band: 'off' } }, async ($, on) => {
    const h = engine(on, { model: 'claude-opus-5-5', effort: 'low' })
    // Run lines are stamped with the real time; the 30-day window counts back from the kit's clock.
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.5
    await turn(d, h, 't1', LOOKUP, FITS)
    expect(await bandText($, surface)).toBe('')
  })

  test(`Band = always: the line joins the "fits" row (${surface})`, { timeoutMs: 30000, options: { ...OPTS, band: 'always' } }, async ($, on) => {
    const h = engine(on, { model: 'claude-opus-5-5', effort: 'low' })
    // Run lines are stamped with the real time; the 30-day window counts back from the kit's clock.
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    await setBand($, 'always')
    h.stepCost = 0.5
    await turn(d, h, 't1', LOOKUP, FITS)
    expect(await bandText($, surface)).toMatch(/^Low on Opus fits\. This task cost \$0\.\d\d$/)
  })

  test(`a hand-off: "Sent to Haiku." and the cost line, with no estimate comparison (${surface})`, { timeoutMs: 30000, options: OPTS }, async ($, on) => {
    const h = engine(on, { model: 'claude-opus-5-5', effort: 'medium' })
    // Run lines are stamped with the real time; the 30-day window counts back from the kit's clock.
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.1
    h.rating = HAND_OFF
    await d.submit(SEARCH)
    await d.step('t1', 0)
    await d.agent('haiku')
    await d.step('t1', 0, 'a1')
    await d.step('t1', 1, 'a1')
    await d.step('t1', 1)
    await d.complete('t1')
    const text = await bandText($, surface)
    expect(text).toMatch(/^Sent to Haiku\. This task cost \$0\.\d\d( · rightsize saved ~\$[\d.]+)?$/)
    expect(text).not.toMatch(/vs ~|% saved/)
  })

  test(`a subscription: the share of a 5-hour window, as one figure (${surface})`, { timeoutMs: 30000, options: { ...OPTS, billing: 'subscription' } }, async ($, on) => {
    const h = engine(on, HIGH_OPUS)
    h.rateLimits = [{ kind: 'five_hour', percentUsed: 10 }]
    h.windowStep = 1
    // Run lines are stamped with the real time; the 30-day window counts back from the kit's clock.
    h.now = Date.now()
    const d = drive($, h)
    await warmUp(d)
    h.stepCost = 0.5
    await turn(d, h, 't1', LOOKUP, BIG_LOWER)
    const text = await bandText($, surface)
    expect(text).toMatch(/This task used (~[\d.]+%|under 0\.1%) of a 5-hour window( · rightsize saved (~[\d.]+%|under 0\.1%))?$/)
    expect(text, 'no dollars on a subscription').not.toMatch(/\$/)
  })
}
