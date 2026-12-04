import { expect, test } from 'claude-code/testing'
import { COMPACT_SUMMARY_TOKENS, DEFAULT_PRICES, coldCost, idleCost } from './cost'
import { COMPACT_GAP_MIN, IDLE_COMPACT_DEFAULT, IDLE_COMPACT_FLOOR, compactBoundary, compactedText, idleCompactState, idleCompactThreshold, COMPACT_VALUE, IDLE_CAP, addGap, compactWorth, idleEstimate, ALWAYS_AFTER, BACK_OFF_AFTER, LEARN_OVER, OFFER_AFTER_MS, DEFAULT_START, ROW_OF, breakEvenMs, coldBar, offerCountdown, COLD_BAR_CELLS, CONTEXT_SHOWN_FROM, timerText, idleCompactTimerText, idleCompactDoneText, breakEvenPings, clockText, coldPlan, planLength, alwaysText, ignoredLately, keepWarmChoices, leadMs, learnedChoice, netSaving, nextStart, offerAt, offerText, pingCost, pingEvery, pingsFor, standingChoice, usualStart, warmEndText, warmPlan, warmReturned, warmingText, WARM_PROOF, cacheHeld, PAYS_MAX, PAYS_MIN_STRETCHES, PAYS_PRIOR, type Stretch, compactGate, laterChance, paysCheck, paysSend, replayOld, replayPays, returnChance, stretchesOf, backfillLines } from './warm'

const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR
const OPUS = DEFAULT_PRICES.opus
/** Local time, so the tests hold in any time zone. */
const local = (day: number, h: number, m = 0) => new Date(2027, 0, day, h, m, 0, 0).getTime()
const usd = (d: number) => `$${d.toFixed(2)}`

test('the lead is 3 minutes before a 1-hour cache expires and 1 minute before a 5-minute one, and pings come each cache life less the lead', async () => {
  expect(leadMs(HOUR)).toBe(3 * MIN)
  expect(leadMs(5 * MIN)).toBe(MIN)
  expect(pingEvery(HOUR)).toBe(57 * MIN)
  expect(pingEvery(5 * MIN)).toBe(4 * MIN)
})

test('a ping is priced from its usage, and from a cache read of the whole conversation when the usage is missing', async () => {
  expect(Number(pingCost(OPUS, 80_000).toFixed(6))).toBe(0.016)
  expect(Number(pingCost(OPUS, 80_000, { input_tokens: 12, output_tokens: 4, cache_read_input_tokens: 80_000, cache_creation_input_tokens: 0 }).toFixed(6))).toBe(0.016128)
  // A ping that found the cache gone wrote the conversation again: that is what it cost.
  expect(pingCost(OPUS, 80_000, { input_tokens: 12, output_tokens: 4, cache_read_input_tokens: 0, cache_creation_input_tokens: 80_000 })).toBeGreaterThan(0.6)
})

test('the number of pings is the number of times one falls before the end', async () => {
  expect(pingsFor(2 * HOUR, HOUR), 'at 57 and 114 minutes; the next, at 171, is past 2 hours').toBe(2)
  expect(pingsFor(8 * HOUR, HOUR)).toBe(8)
  expect(pingsFor(57 * MIN, HOUR), 'the cache itself lives that long: the first ping would land at the end').toBe(0)
  expect(pingsFor(0, HOUR)).toBe(0)
  expect(pingsFor(30 * MIN, 5 * MIN), 'every 4 minutes').toBe(7)
  expect(pingsFor(HOUR, 5 * MIN)).toBe(14)
})

test('break-even: how many pings cost no more than coming back cold, and how long that lasts', async () => {
  const context = 150_500
  const p5 = { ...OPUS, cacheWrite: 5 }
  const cold = idleCost(p5, context).resend
  const ping = pingCost(p5, context)
  expect(breakEvenPings(cold, ping), 'a write costs 24 reads more than a read on Opus with a 5-minute write: floating point does not cost the last one').toBe(24)
  expect(breakEvenMs(cold, ping, 5 * MIN) / MIN, '24 pings, 4 minutes apart').toBe(96)
  const c1 = idleCost(OPUS, 80_500).resend
  expect(breakEvenPings(c1, pingCost(OPUS, 80_500)), 'a 1-hour write: 39 reads').toBe(39)
  expect(breakEvenPings(1, 0), 'a free ping never stops').toBe(Infinity)
})

test('a keep-warm plan is capped at break-even, and says where the cache stays warm until', async () => {
  const base = { ttl: HOUR, endedAt: 1000, cold: 0.63, ping: 0.016 }
  const two = warmPlan({ ...base, ms: 2 * HOUR })
  expect(two).toMatchObject({ pings: 2, wanted: 2, capped: false })
  expect(Number(two.cost.toFixed(6))).toBe(0.032)
  expect(two.endsAt, 'the chosen end: the last ping keeps it warm past that').toBe(1000 + 2 * HOUR)
  // 8 hours at a ping costing a quarter of a cold return: 4 pings is as many as pay.
  const capped = warmPlan({ ...base, ping: 0.63 / 4, ms: 8 * HOUR })
  expect(capped).toMatchObject({ pings: 4, wanted: 8, capped: true })
  expect(capped.endsAt, 'the last ping at 4 x 57 minutes, and an hour after it').toBe(1000 + 4 * 57 * MIN + HOUR)
  expect(warmPlan({ ...base, ping: 1, ms: 2 * HOUR }), 'one ping costs more than a cold return: none').toMatchObject({ pings: 0, capped: true })
})

test('the usual start time is the median first prompt of each day over 14 days, rounded to 15 minutes', async () => {
  const now = local(20, 15)
  const day = (d: number, h: number, m: number, more: Record<string, unknown> = {}) => ({ at: new Date(local(d, h, m + 40)).toISOString(), submittedAt: new Date(local(d, h, m)).toISOString(), kind: 'run', ...more })
  const lines = [
    // Five days; each day's first prompt counts, not its later ones.
    day(15, 8, 20), day(15, 13, 0), day(16, 9, 5), day(17, 8, 50), day(18, 9, 40), day(19, 8, 30), day(19, 17, 45),
  ]
  // 8:20, 9:05, 8:50, 9:40, 8:30: the median is 8:50, which rounds to 8:45.
  expect(usualStart(lines, now)).toEqual({ minutes: 8 * 60 + 45, days: 5, fallback: false })
  // An even number of days: the middle two average (8:50 and 9:05 make 8:57.5, which rounds to 9:00).
  expect(usualStart([...lines, day(14, 9, 50)], now)).toMatchObject({ minutes: 9 * 60, days: 6 })
  // Rounded to the nearest 15 minutes.
  const early = [day(15, 6, 5), day(16, 6, 5), day(17, 6, 5), day(18, 6, 5), day(19, 6, 5)]
  expect(usualStart(early, now).minutes).toBe(6 * 60)
  const late = [day(15, 7, 53), day(16, 7, 53), day(17, 7, 53), day(18, 7, 53), day(19, 7, 53)]
  expect(usualStart(late, now).minutes, '7:53 is 8:00').toBe(8 * 60)
})

test('the usual start time is 9:00 with fewer than 5 days of data, and the log lines it ignores', async () => {
  const now = local(20, 15)
  const at = (d: number, h: number) => ({ at: new Date(local(d, h)).toISOString(), kind: 'run' })
  expect(usualStart([], now)).toEqual({ minutes: DEFAULT_START, days: 0, fallback: true })
  expect(DEFAULT_START).toBe(540)
  expect(usualStart([at(15, 6), at(16, 6), at(17, 6), at(18, 6)], now), 'four days say nothing').toMatchObject({ minutes: 540, days: 4, fallback: true })
  // Two lines on one day are one day; older than 14 days, or not a run, do not count.
  const five = [at(15, 6), at(15, 7), at(16, 6), at(17, 6), at(18, 6), at(19, 6)]
  expect(usualStart(five, now)).toMatchObject({ minutes: 360, days: 5, fallback: false })
  const four = [at(15, 6), at(16, 6), at(17, 6), at(18, 6)]
  expect(usualStart([...four, { at: new Date(local(1, 6)).toISOString(), kind: 'run' }], now), 'over 14 days ago').toMatchObject({ days: 4, fallback: true })
  expect(usualStart([...four, { ...at(19, 6), kind: 'warm' }], now), 'a keep-warm line is no prompt').toMatchObject({ days: 4, fallback: true })
  // `at` is when a turn ended: the day starts when its prompt was submitted.
  const submitted = [15, 16, 17, 18, 19].map(d => ({ at: new Date(local(d, 10)).toISOString(), submittedAt: new Date(local(d, 8, 0)).toISOString() }))
  expect(usualStart(submitted, now).minutes).toBe(8 * 60)
})

test('the next start: the next time the clock reads that, with whether it is tomorrow', async () => {
  const evening = nextStart(local(15, 18), 9 * 60 + 15)
  expect(evening).toEqual({ at: local(16, 9, 15), tomorrow: true })
  const earlyHours = nextStart(local(15, 2), 9 * 60)
  expect(earlyHours, 'at 2 a.m. the next 9:00 is the same day').toEqual({ at: local(15, 9), tomorrow: false })
  expect(nextStart(local(15, 9), 9 * 60).tomorrow, 'at 9:00 sharp the next one is tomorrow').toBe(true)
  expect(clockText(local(16, 9, 5))).toBe('9:05')
  expect(clockText(local(16, 14, 30))).toBe('14:30')
})

test('the offer on a 1-hour cache: 2 h, 8 h and until the usual start, each priced; the usual start hidden when it costs more than coming back cold', async () => {
  const ping = 0.016
  const o = { ttl: HOUR, endedAt: local(15, 18), cold: 0.63, ping, startMinutes: 9 * 60, tag: usd }
  const choices = keepWarmChoices(o)
  // 18:00 to 9:00 is 15 hours: 15 pings.
  expect(choices.map(c => c.label)).toEqual(['Keep warm to 20:00 ($0.03)', 'Keep warm to 2:00 tomorrow ($0.13)', 'Keep warm to 9:00 tomorrow ($0.24)'])
  expect(choices.map(c => c.id)).toEqual(['2h', '8h', 'start'])
  expect(choices[2]?.endsAt).toBe(local(16, 9))
  // Pricier pings: 15 of them cost more than a cold return.
  expect(keepWarmChoices({ ...o, ping: 0.05 }).map(c => c.id), '15 x $0.05 is $0.75, over $0.63').toEqual(['2h', '8h'])
  expect(keepWarmChoices({ ...o, ping: 0.1 }).map(c => c.id), '8 x $0.10 is $0.80').toEqual(['2h'])
  expect(keepWarmChoices({ ...o, ping: 0.4 }), 'two pings cost more than a cold return').toEqual([])
  // A turn that ends at 5 a.m.: the usual 9:00 is 4 hours away, labelled with no "tomorrow".
  expect(keepWarmChoices({ ...o, endedAt: local(15, 5) }).map(c => c.label)).toEqual(['Keep warm to 7:00 ($0.03)', 'Keep warm to 13:00 ($0.13)', 'Keep warm to 9:00 ($0.06)'])
  // "tomorrow" whenever the end is on a later calendar day than the turn's end: 22:00 to 9:00 is 11 hours, 20:00 to 9:00 is 13.
  expect(keepWarmChoices({ ...o, endedAt: local(15, 22) }).map(c => c.label)[2], '11 hours').toBe('Keep warm to 9:00 tomorrow ($0.18)')
  expect(keepWarmChoices({ ...o, endedAt: local(15, 20) }).map(c => c.label)[2], '13 hours').toBe('Keep warm to 9:00 tomorrow ($0.21)')
  // A turn that ends at 8 a.m.: 9:00 is inside the 2 h choice.
  expect(keepWarmChoices({ ...o, endedAt: local(15, 8) }).map(c => c.id)).toEqual(['2h', '8h'])
})

test('the offer on a 5-minute cache: only 30 min and 1 h, and only when they cost less than coming back cold', async () => {
  const o = { ttl: 5 * MIN, endedAt: local(15, 18), cold: 0.72, ping: 0.03, startMinutes: 9 * 60, tag: usd }
  expect(keepWarmChoices(o).map(c => c.label), '7 and 14 pings').toEqual(['Keep warm to 18:30 ($0.21)', 'Keep warm to 19:00 ($0.42)'])
  expect(keepWarmChoices({ ...o, ping: 0.06 }).map(c => c.id), '14 x $0.06 is $0.84, over $0.72').toEqual(['30m'])
  expect(keepWarmChoices({ ...o, ping: 0.12 }), '7 x $0.12 is $0.84').toEqual([])
})

test('the offer text counts the minutes left and names the clock time the cache goes cold, with the cold cost; a 5-minute cache adds the time keeping warm stops paying', async () => {
  const ended = local(15, 13, 55)
  const one = { ttl: HOUR, endedAt: ended, cost: '~$0.63', breakEven: 39 * 57 * MIN }
  expect(offerText({ ...one, now: local(15, 14, 13) }), '42 min left at 14:13').toBe('▰▰▰▰▱ 42m · cold 2:55p · return ~$0.63')
  expect(offerText({ ...one, now: local(15, 14, 54) + 30_000 }), 'under a minute left: 1 min, rounded up').toBe('▰▱▱▱▱ 1m · cold 2:55p · return ~$0.63')
  expect(offerText({ ...one, now: local(15, 14, 55) }), 'never 0 min while the cache is warm').toBe('▰▱▱▱▱ 1m · cold 2:55p · return ~$0.63')
  expect(offerText({ ...one, now: local(15, 14, 13), cost: '~2% ($1.10)' })).toBe('▰▰▰▰▱ 42m · cold 2:55p · return ~2% ($1.10)')
  expect(offerText({ ...one, ttl: 5 * MIN, endedAt: local(15, 13), breakEven: 96 * MIN, now: local(15, 13) })).toBe(
    '▰▰▰▰▰ 5m · cold 1:05p · return ~$0.63',
  )
  expect(offerText({ ...one, ttl: 5 * MIN, endedAt: local(15, 13), breakEven: 96 * MIN, now: local(15, 13) + 30_000 }), 'the short-cache tail is gone; 4 min 30 s left is 5 min').toBe(
    '▰▰▰▰▰ 5m · cold 1:05p · return ~$0.63',
  )
})

test('with a warm cost, the cache rows pair replying now with coming back cold', async () => {
  const one = { ttl: HOUR, endedAt: local(15, 13, 55), cost: '~$0.63', breakEven: 0, warm: '~$0.02' }
  expect(offerText({ ...one, now: local(15, 14, 13) }), 'the countdown says when; no clock').toBe('▰▰▰▰▱ 42m · now ~$0.02 · cold ~$0.63')
  expect(offerText({ ...one, now: local(15, 14, 13), warm: '~0%', cost: '~2%' })).toBe('▰▰▰▰▱ 42m · now ~0% · cold ~2%')
  const bar = '▰'.repeat(COLD_BAR_CELLS)
  expect(timerText({ coldAt: local(5, 19), cost: '~$0.16', warm: '~$0.01', bar }), 'no countdown: the clock stays beside cold').toBe(`${bar} now ~$0.01 · cold 7:00p ~$0.16`)
})

test('keep-warm buttons: clock times counted from the turn end, in API and subscription words; one button per end minute', async () => {
  const o = { ttl: HOUR, endedAt: local(15, 14), cold: 0.63, ping: 0.016, startMinutes: 9 * 60 }
  const sub = (d: number) => `~${(d * 2).toFixed(1)}% usage`
  expect(keepWarmChoices({ ...o, tag: usd }).map(c => c.label)).toEqual(['Keep warm to 16:00 ($0.03)', 'Keep warm to 22:00 ($0.13)', 'Keep warm to 9:00 tomorrow ($0.30)'])
  expect(keepWarmChoices({ ...o, tag: sub }).map(c => c.label)).toEqual(['Keep warm to 16:00 (~0.1% usage)', 'Keep warm to 22:00 (~0.3% usage)', 'Keep warm to 9:00 tomorrow (~0.6% usage)'])
  expect(keepWarmChoices({ ...o, tag: d => `~$${d.toFixed(2)}` })[0]?.label).toBe('Keep warm to 16:00 (~$0.03)')
  // The usual start at 16:00 is the 2 h choice's own end: one button.
  const same = keepWarmChoices({ ...o, startMinutes: 16 * 60, tag: usd })
  expect(same.map(c => c.id), 'same clock minute: the first stays').toEqual(['2h', '8h'])
  // The end is the turn's end plus the choice, whatever time it is pressed.
  expect(keepWarmChoices({ ...o, tag: usd }).map(c => c.endsAt)).toEqual([local(15, 16), local(15, 22), local(16, 9)])
})

test('the offer shows 5 minutes after the turn on a cache of 1 hour or more, and at once on a shorter one', async () => {
  const ended = local(15, 18)
  expect(offerAt(ended, HOUR)).toBe(ended + 5 * MIN)
  expect(offerAt(ended, HOUR)).toBe(ended + OFFER_AFTER_MS)
  expect(offerAt(ended, 5 * MIN)).toBe(ended)
})

test('the keep-warm line says until when and what it used so far, with no ping count', async () => {
  const until = local(15, 22, 5)
  expect(warmingText({ until, used: '$0.00' })).toBe('Warm until 22:05 · $0.00')
  expect(warmingText({ until, used: '~0% used' })).toBe('Warm until 22:05 · ~0% used')
  expect(warmingText({ until, used: '~0.1% used' })).toBe('Warm until 22:05 · ~0.1% used')
  expect(warmingText({ until, used: '~$0.04' })).toBe('Warm until 22:05 · ~$0.04')
  expect(warmingText({ until, used: '$0.04' })).toBe('Warm until 22:05 · $0.04')
  expect(warmEndText('Stopped keeping warm', '~0.1% used')).toBe('Stopped keeping warm · ~0.1% used.')
  expect(warmEndText('Kept the cache warm until 22:05', '$0.04')).toBe('Kept the cache warm until 22:05 · $0.04.')
  expect(warmEndText('Stopped keeping warm', undefined)).toBe('Stopped keeping warm · nothing used.')
})

// P-5: the offer's countdown bar, from the cache life the session reports (ADR 0028). Keep warm shows none.
const bar = (n: number) => '▰'.repeat(n) + '▱'.repeat(COLD_BAR_CELLS - n)

test('the countdown bar matches the cache life: a 1-hour cache, from full to cold, in three colors', async () => {
  const ended = local(15, 21, 0)
  const at = (m: number, s = 0) => offerCountdown({ ttl: HOUR, endedAt: ended, now: ended + m * MIN + s * 1000 })
  expect(at(0), 'just written: the whole life, full and green').toEqual({ text: `${bar(5)} 60m`, color: 'success' })
  expect(at(5), 'when the offer shows').toEqual({ text: `${bar(5)} 55m`, color: 'success' })
  expect(at(18)).toEqual({ text: `${bar(4)} 42m`, color: 'success' })
  expect(at(30), 'half the life left is yellow').toEqual({ text: `${bar(3)} 30m`, color: 'warning' })
  expect(at(48), 'a fifth left is still yellow').toEqual({ text: `${bar(1)} 12m`, color: 'warning' })
  expect(at(51), 'under a fifth is red').toEqual({ text: `${bar(1)} 9m`, color: 'error' })
  expect(at(59, 20), 'the last minute keeps 1 min and one cell').toEqual({ text: `${bar(1)} 1m`, color: 'error' })
  expect(coldBar(ended + HOUR, ended + HOUR, HOUR), 'cold: an empty bar').toEqual({ bar: bar(0), tone: 'error' })
})

test('the countdown bar matches the cache life: a 5-minute cache', async () => {
  const ended = local(15, 21, 0)
  const at = (m: number, s = 0) => offerCountdown({ ttl: 5 * MIN, endedAt: ended, now: ended + m * MIN + s * 1000 })
  expect(at(0)).toEqual({ text: `${bar(5)} 5m`, color: 'success' })
  expect(at(2), '3 of 5 minutes left is green').toEqual({ text: `${bar(3)} 3m`, color: 'success' })
  expect(at(3)).toEqual({ text: `${bar(2)} 2m`, color: 'warning' })
  expect(at(4), 'a fifth left is yellow').toEqual({ text: `${bar(1)} 1m`, color: 'warning' })
  expect(at(4, 30)).toEqual({ text: `${bar(1)} 1m`, color: 'error' })
})

test('the offer line carries the bar after its minutes', async () => {
  const ended = local(15, 14, 0)
  expect(offerText({ ttl: HOUR, endedAt: ended, cost: '~$0.63', breakEven: 3 * HOUR, now: ended + 18 * MIN })).toBe(`${bar(4)} 42m · cold 3:00p · return ~$0.63`)
})

test('each row value is a plan: a handoff without whatsnext is a compaction, and an unknown value asks', async () => {
  expect(coldPlan('ask', true)).toEqual({ action: 'ask' })
  expect(coldPlan('keep warm 2 h', false)).toEqual({ action: 'warm', hours: 2 })
  expect(coldPlan('keep warm 8 h', true)).toEqual({ action: 'warm', hours: 8 })
  expect(coldPlan('save a handoff', true)).toEqual({ action: 'handoff' })
  expect(coldPlan('save a handoff', false)).toEqual({ action: 'compact' })
  expect(coldPlan('compact', true)).toEqual({ action: 'compact' })
  expect(coldPlan('off', true)).toEqual({ action: 'off' })
  expect(coldPlan('something else', true)).toEqual({ action: 'ask' })
})

test('there is no size bar: a row acts when its action nets above zero, the action\'s own cost taken off the cold cost', async () => {
  const p = DEFAULT_PRICES.opus
  // 20K tokens on Opus: $0.156 to come back cold, under the old $0.50 bar.
  const cold = (20_000 * (p.cacheWrite - p.cacheRead)) / 1e6
  const ping = pingCost(p, 20_000)
  const compact = (20_000 * p.input) / 1e6
  const cents = (n: number) => Math.round(n * 1e6) / 1e6
  expect(cents(cold)).toBe(0.156)
  expect(cents(netSaving('warm', { cold, ping, compact })), 'one request against the cold cost').toBe(cents(cold - ping))
  expect(cents(netSaving('handoff', { cold, ping, compact }))).toBe(cents(cold - ping))
  expect(cents(netSaving('compact', { cold, ping, compact })), 'a compaction reads the conversation as input').toBe(cents(cold - compact))
  expect(cents(netSaving('ask', { cold, ping, compact })), 'ask is judged by its cheapest choice').toBe(cents(cold - Math.min(ping, compact)))
  for (const action of ['warm', 'handoff', 'compact', 'ask'] as const) expect(netSaving(action, { cold, ping, compact }), `${action}: a saving of any size counts`).toBeGreaterThan(0)
  // An action that costs as much as, or more than, coming back cold nets nothing: the row does not act.
  expect(netSaving('compact', { cold: 0.1, ping: 0.01, compact: 0.1 })).toBe(0)
  expect(netSaving('compact', { cold: 0.1, ping: 0.01, compact: 0.12 })).toBeLessThan(0)
  expect(netSaving('warm', { cold: 0.005, ping: 0.01, compact: 0.1 })).toBeLessThan(0)
  expect(netSaving('off', { cold: 1, ping: 0.01, compact: 0.1 }), 'off does nothing').toBe(0)
  expect(DAY).toBe(86_400_000)
})

/** Cold lines, oldest first, a day apart. */
const answers = (...choices: string[]) => choices.map((choice, i) => ({ at: new Date(local(1 + i, 12)).toISOString(), kind: 'cold', choice }))
const HERE = ['2h', '8h', 'start', 'handoff', 'let-go', 'off']

test('the one button is the choice picked most in the last 10 answered offers; a tie goes to the most recent', async () => {
  expect(LEARN_OVER).toBe(10)
  expect(learnedChoice([], HERE), 'no history').toBeUndefined()
  expect(learnedChoice(answers('8h', '8h', '2h'), HERE)).toBe('8h')
  expect(learnedChoice(answers('8h', '2h'), HERE), 'a tie: the 2 hours was picked last').toBe('2h')
  expect(learnedChoice(answers('2h', '8h'), HERE)).toBe('8h')
  expect(learnedChoice(answers('8h', 'ignored', 'ignored', 'ignored', '2h', 'ignored'), HERE), 'ignored offers are no answers').toBe('2h')
  // Only the last 10 answers count: 8 hours leads over all 14, 2 hours over the last 10.
  const long = answers('8h', '8h', '8h', '8h', '2h', '8h', '2h', '8h', '2h', 'let-go', '2h', '8h', '2h', 'let-go')
  expect(learnedChoice(long, HERE)).toBe('2h')
  expect(learnedChoice(long.slice(-9), HERE), 'ignored lines do not use up the 10').toBe('2h')
  expect(learnedChoice(answers('handoff', 'handoff', '8h'), ['2h', '8h', 'compact']), 'only choices this offer has').toBe('8h')
  expect(learnedChoice(answers('handoff', 'handoff'), ['2h', 'compact']), 'no match: the default stands').toBeUndefined()
  expect(learnedChoice([{ at: new Date(local(1, 12)).toISOString(), kind: 'run', choice: '8h' }, { at: new Date(local(2, 12)).toISOString(), kind: 'cold' }], HERE), 'only cold lines with a choice').toBeUndefined()
  // Lines out of order in the log are read by time.
  expect(learnedChoice([...answers('2h', '2h', '8h', '8h', '8h')].reverse(), HERE)).toBe('8h')
  expect(learnedChoice([...answers('8h', '8h', '2h', '2h')].reverse(), HERE), 'a tie by time, not by position').toBe('2h')
})

test('3 answers of one choice with a row value make an "Always …?" offer, once per choice', async () => {
  expect(ALWAYS_AFTER).toBe(3)
  expect(ROW_OF).toEqual({ '2h': 'keep warm 2 h', '8h': 'keep warm 8 h', handoff: 'save a handoff', compact: 'compact' })
  expect(standingChoice(answers('2h', '2h', '2h'), HERE, [])).toBe('2h')
  expect(standingChoice(answers('let-go', '8h', '8h', '8h'), HERE, []), 'the last 3').toBe('8h')
  expect(standingChoice(answers('handoff', 'handoff', 'handoff'), HERE, [])).toBe('handoff')
  expect(standingChoice(answers('compact', 'compact', 'compact'), ['2h', 'compact'], [])).toBe('compact')
  expect(standingChoice(answers('2h', '2h'), HERE, []), 'two is not three').toBeUndefined()
  expect(standingChoice(answers('2h', '8h', '2h'), HERE, [])).toBeUndefined()
  expect(standingChoice(answers('2h', '2h', 'ignored', '2h'), HERE, []), 'ignored offers are no answers').toBe('2h')
  expect(standingChoice(answers('let-go', 'let-go', 'let-go'), HERE, []), 'no row value').toBeUndefined()
  expect(standingChoice(answers('start', 'start', 'start'), HERE, []), 'no row value').toBeUndefined()
  expect(standingChoice(answers('2h', '2h', '2h'), HERE, ['2h']), 'asked once already').toBeUndefined()
  expect(standingChoice(answers('2h', '2h', '2h'), HERE, ['8h']), 'another choice\'s question does not count').toBe('2h')
  expect(standingChoice(answers('8h', '8h', '8h'), ['2h', 'compact'], []), 'this offer does not have it').toBeUndefined()
  expect(alwaysText('2h')).toBe('Always keep warm 2 hours?')
  expect(alwaysText('8h')).toBe('Always keep warm 8 hours?')
  expect(alwaysText('handoff')).toBe('Always save a handoff?')
  expect(alwaysText('compact')).toBe('Always compact?')
})

test('5 offers in a row with no answer make the back-off offer', async () => {
  expect(BACK_OFF_AFTER).toBe(5)
  expect(ignoredLately(answers('ignored', 'ignored', 'ignored', 'ignored', 'ignored'))).toBe(true)
  expect(ignoredLately(answers('2h', 'ignored', 'ignored', 'ignored', 'ignored', 'ignored'))).toBe(true)
  expect(ignoredLately(answers('ignored', 'ignored', 'ignored', 'ignored'))).toBe(false)
  expect(ignoredLately(answers('ignored', 'ignored', 'let-go', 'ignored', 'ignored'))).toBe(false)
  expect(ignoredLately(answers('ignored', 'ignored', 'ignored', 'ignored', 'ignored', '2h'))).toBe(false)
  expect(ignoredLately([])).toBe(false)
})

test('a return is earned by keeping warm only after the time the cache would have gone cold, and while a request still kept it alive', async () => {
  const ended = 1_000 * HOUR
  const ping = ended + 57 * MIN
  const base = { endedAt: ended, lastWarmAt: ping, ttl: HOUR }
  expect(warmReturned({ ...base, now: ended + 62 * MIN }), 'during the run, after the would-be expiry').toBe(true)
  expect(warmReturned({ ...base, now: ping + HOUR }), 'at the last request\'s life').toBe(true)
  expect(warmReturned({ ...base, now: ended + 60 * MIN }), 'exactly at the would-be expiry: the cache was still warm').toBe(false)
  expect(warmReturned({ ...base, now: ended + 59 * MIN }), 'before it: it would have been warm anyway').toBe(false)
  expect(warmReturned({ ...base, now: ping + HOUR + 1 }), 'after the last request\'s life: cold anyway').toBe(false)
  expect(warmReturned({ endedAt: ended, lastWarmAt: 0, ttl: HOUR, now: ended + 3 * HOUR }), 'no request answered').toBe(false)
  expect(warmReturned({ endedAt: ended, lastWarmAt: ended - MIN, ttl: HOUR, now: ended + 62 * MIN }), 'a request of an earlier turn').toBe(false)
  // A 5-minute cache: requests every 4 minutes.
  expect(warmReturned({ endedAt: ended, lastWarmAt: ended + 4 * MIN, ttl: 5 * MIN, now: ended + 6 * MIN })).toBe(true)
})

test('the cache held when the first request read at least 80% of the kept conversation', async () => {
  expect(WARM_PROOF).toBe(0.8)
  expect(cacheHeld(80_000, 80_500)).toBe(true)
  expect(cacheHeld(64_400, 80_500), 'exactly 80%').toBe(true)
  expect(cacheHeld(64_399, 80_500)).toBe(false)
  expect(cacheHeld(0, 80_500), 'a whole rewrite').toBe(false)
  expect(cacheHeld(10, 0), 'no known context').toBe(false)
})

test('keep warm until my usual start is a warm plan of at most 8 hours, cut to the usual start by the caller', async () => {
  expect(coldPlan('keep warm until my usual start', false)).toEqual({ action: 'warm', hours: 8, untilStart: true })
})

test('idle gaps: only absences of 5 minutes or more are kept, the latest 20', async () => {
  expect(addGap([], 4 * MIN), 'a pause, not an absence').toEqual([])
  expect(addGap([HOUR], 5 * MIN)).toEqual([HOUR, 5 * MIN])
  const many = Array.from({ length: 20 }, (_, i) => (i + 1) * MIN * 10)
  const next = addGap(many, HOUR)
  expect(next.length).toBe(20)
  expect(next.at(-1)).toBe(HOUR)
  expect(next[0], 'the oldest goes').toBe(20 * MIN)
})

test('expected idle time E: the median of the gaps, at most 8 hours, and 8 hours with fewer than 5 gaps', async () => {
  expect(idleEstimate([]), 'no gaps').toBe(IDLE_CAP)
  expect(idleEstimate([HOUR, HOUR, HOUR, HOUR]), 'four gaps say nothing yet').toBe(IDLE_CAP)
  expect(idleEstimate([HOUR, 2 * HOUR, 3 * HOUR, 4 * HOUR, 5 * HOUR])).toBe(3 * HOUR)
  expect(idleEstimate([HOUR, 2 * HOUR, 3 * HOUR, 4 * HOUR, 5 * HOUR, 6 * HOUR]), 'even count: the middle two').toBe(3.5 * HOUR)
  expect(idleEstimate([10 * HOUR, 11 * HOUR, 12 * HOUR, 13 * HOUR, 14 * HOUR]), 'capped').toBe(IDLE_CAP)
})

test('compact only when keeping warm over E costs at least 3 times the compaction and its summary\'s cold read', async () => {
  expect(COMPACT_VALUE).toBe(3)
  const base = { ttl: HOUR, ping: 0.1, compact: 0.5, summaryCold: 0.1 }
  // 8 hours on a 1-hour cache is 8 requests: $0.80 against 3 x $0.60 = $1.80.
  expect(compactWorth({ ...base, estimate: 8 * HOUR }).worth).toBe(false)
  const w = compactWorth({ ...base, estimate: 8 * HOUR, ping: 0.3 })
  expect(Math.abs(w.keepWarm - 2.4)).toBeLessThan(1e-9)
  expect(Math.abs(w.cost - 0.6)).toBeLessThan(1e-9)
  expect(w.worth, '$2.40 is at least $1.80').toBe(true)
  expect(compactWorth({ ...base, estimate: 30 * MIN, ping: 0.3 }).keepWarm, 'under one cache life is one request').toBe(0.3)
  expect(compactWorth({ ...base, estimate: 6 * HOUR, ping: 0.4 }).worth, '6 x 0.40 = $2.40 clears $1.80').toBe(true)
})

test('the idle-compact threshold is the variable, at least 100,000; 200,000 when it is unset or not a number', async () => {
  expect([IDLE_COMPACT_DEFAULT, IDLE_COMPACT_FLOOR]).toEqual([200_000, 100_000])
  expect(idleCompactThreshold(undefined)).toBe(200_000)
  expect(idleCompactThreshold('')).toBe(200_000)
  expect(idleCompactThreshold('soon')).toBe(200_000)
  expect(idleCompactThreshold('50000'), 'under the floor').toBe(100_000)
  expect(idleCompactThreshold('150000')).toBe(150_000)
  expect(idleCompactThreshold(' 300000 ')).toBe(300_000)
})

test('the idle-compact state: both settings not false, DISABLE_AUTO_COMPACT unset, a 1-hour cache, and the context at or above the threshold', async () => {
  const on = { idleCompaction: undefined, autoCompactEnabled: undefined, disableAutoCompact: undefined, ttl: HOUR, context: 200_000, minTokens: undefined }
  expect(idleCompactState(on)).toBe(true)
  expect(idleCompactState({ ...on, idleCompaction: true, autoCompactEnabled: true, disableAutoCompact: '' })).toBe(true)
  expect(idleCompactState({ ...on, context: 199_999 }), 'one token under').toBe(false)
  expect(idleCompactState({ ...on, idleCompaction: false })).toBe(false)
  expect(idleCompactState({ ...on, autoCompactEnabled: false })).toBe(false)
  expect(idleCompactState({ ...on, disableAutoCompact: '1' })).toBe(false)
  expect(idleCompactState({ ...on, ttl: 5 * MIN }), 'a 5-minute cache').toBe(false)
  expect(idleCompactState({ ...on, context: 120_000, minTokens: '100000' })).toBe(true)
  expect(idleCompactState({ ...on, context: 120_000, minTokens: '10' }), 'the floor').toBe(true)
  expect(idleCompactState({ ...on, context: 99_999, minTokens: '10' })).toBe(false)
})

test('a compact boundary: a drop after a gap of 50 minutes or more with no /compact from the person', async () => {
  expect(COMPACT_GAP_MIN).toBe(50 * MIN)
  const base = { gap: 54 * MIN, before: 200_000, after: 18_000, manual: false }
  expect(compactBoundary(base)).toBe(true)
  expect(compactBoundary({ ...base, gap: 50 * MIN }), 'exactly 50 minutes').toBe(true)
  expect(compactBoundary({ ...base, gap: 50 * MIN - 1 })).toBe(false)
  expect(compactBoundary({ ...base, manual: true })).toBe(false)
  expect(compactBoundary({ ...base, after: 200_000 }), 'no drop').toBe(false)
  expect(compactBoundary({ ...base, after: 0 }), 'size unknown').toBe(false)
  expect(compactBoundary({ ...base, before: 0 })).toBe(false)
})

test('the return note says what Claude did, with the handoff path when there is one', async () => {
  expect(compactedText({ before: 210_400, after: 18_300 })).toBe('Claude compacted this while you were away (210K to 18K tokens).')
  expect(compactedText({ before: 210_400, after: 18_300, handoff: 'docs/project/HANDOFF.md' })).toBe('Claude compacted this while you were away (210K to 18K tokens). Handoff: docs/project/HANDOFF.md')
})

test('a keep-warm plan pings for its hours, and "until my usual start" no later than the next start (ADR 0013)', async () => {
  const HOUR = 60 * 60_000
  const evening = new Date(2026, 10, 9, 22, 0).getTime()
  expect(planLength({ action: 'warm', hours: 2 }, evening, 9 * 60)).toBe(2 * HOUR)
  expect(planLength({ action: 'warm' }, evening, 9 * 60), 'no hours: 8').toBe(8 * HOUR)
  expect(planLength({ action: 'warm', hours: 8, untilStart: true }, evening, 23 * 60), 'start at 23:00: 1 hour').toBe(HOUR)
  expect(planLength({ action: 'warm', hours: 8, untilStart: true }, evening, 9 * 60), 'start at 9:00 tomorrow: capped at 8 hours').toBe(8 * HOUR)
})


// ---- Keep warm while it pays (P-40) --------------------------------------------------------------------------------

const back = (min: number): Stretch => ({ gapMs: min * MIN, ended: min * MIN > HOUR ? 'cold' : 'warm' })
const never = (min: number): Stretch => ({ gapMs: min * MIN, ended: 'never' })

test('the row value "while it pays" is its own plan, judged by its first request like a ping', async () => {
  expect(coldPlan('while it pays', false)).toEqual({ action: 'pays' })
  expect(coldPlan('while it pays', true)).toEqual({ action: 'pays' })
  expect(netSaving('pays', { cold: 1, ping: 0.1, compact: 0.5 })).toBe(0.9)
  expect(netSaving('pays', { cold: 0.05, ping: 0.1, compact: 0.01 }), 'a request dearer than a cold return nets below zero').toBeLessThan(0)
})

test('return chance: of the stretches still going at the time, the share that came back in the next cache life; a never-returned stretch is at risk, a shorter gap is not', async () => {
  const list: Stretch[] = [back(30), back(70), back(100), never(200), never(40), back(300)]
  // At 60 minutes: still going are 70, 100, 200 (never), 300; 30 and 40 are over. Back within (60, 120]: 70 and 100.
  expect(returnChance(list, 60 * MIN, HOUR)).toEqual({ p: 0.5, n: 4 })
  // A never stretch lasting exactly the elapsed time is still at risk; a returned one with exactly that gap is not.
  expect(returnChance([never(60), back(60)], 60 * MIN, HOUR)).toEqual({ p: 0, n: 1 })
  // A return exactly at elapsed + ttl counts; one past it does not.
  expect(returnChance([back(120), back(121), never(500)], 60 * MIN, HOUR)).toEqual({ p: 1 / 3, n: 3 })
  expect(returnChance([], 60 * MIN, HOUR), 'no stretch: no chance').toEqual({ p: 0, n: 0 })
  expect(returnChance([back(30)], 60 * MIN, HOUR), 'the only stretch was shorter than the elapsed time').toEqual({ p: 0, n: 0 })
})

test('later chance: of the stretches still going at the time, the share that came back at any time after it', async () => {
  const list: Stretch[] = [back(30), back(70), back(100), never(200), never(40), back(300)]
  expect(laterChance(list, 60 * MIN)).toEqual({ p: 3 / 4, n: 4 })
  expect(laterChance(list, 250 * MIN), 'only the 300-minute return is still going').toEqual({ p: 1, n: 1 })
  expect(laterChance([never(200)], 60 * MIN), 'a never-returned stretch is at risk and never returns').toEqual({ p: 0, n: 1 })
  expect(laterChance([], 60 * MIN)).toEqual({ p: 0, n: 0 })
})

test('the stretches the chance reads: idle lines of this billing, the last 30 days, at least 5 minutes', async () => {
  const now = local(15, 12)
  const line = (over: Record<string, unknown>) => ({ at: new Date(now - DAY).toISOString(), kind: 'idle', billing: 'api', gapMs: 30 * MIN, ended: 'warm', ...over })
  const lines = [
    line({}),
    line({ gapMs: 2 * MIN }),
    line({ billing: 'subscription' }),
    line({ at: new Date(now - 31 * DAY).toISOString() }),
    line({ kind: 'run' }),
    line({ ended: 'sometimes' }),
    line({ gapMs: 'long' }),
    line({ ended: 'never', gapMs: 9 * HOUR }),
  ]
  expect(stretchesOf(lines, 'api', now)).toEqual([{ gapMs: 30 * MIN, ended: 'warm' }, { gapMs: 9 * HOUR, ended: 'never' }])
  expect(stretchesOf(lines, 'subscription', now)).toEqual([{ gapMs: 30 * MIN, ended: 'warm' }])
})

test('the rule: before 20 stretches one request at the first expiry on a 1-hour cache and none on a 5-minute one; after, a request when chance x cold return is at least twice its cost', async () => {
  const few = Array.from({ length: PAYS_MIN_STRETCHES - 1 }, () => back(30))
  expect(paysSend({ stretches: few, k: 1, ttl: HOUR, cold: 1, ping: 0.5 })).toMatchObject({ send: true, early: true })
  expect(paysSend({ stretches: few, k: 2, ttl: HOUR, cold: 1, ping: 0.01 }), 'only the first').toMatchObject({ send: false, early: true })
  expect(paysSend({ stretches: few, k: 1, ttl: 5 * MIN, cold: 1, ping: 0.01 }), 'a short cache: none').toMatchObject({ send: false, early: true })
  // 20 stretches: 5 come back 60-100 minutes in, 15 are gone by 30 minutes. At 57 minutes only the 5 are going: all return in the next hour.
  const known = [...Array.from({ length: 5 }, () => back(80)), ...Array.from({ length: 15 }, () => back(30))]
  expect(paysSend({ stretches: known, k: 1, ttl: HOUR, cold: 1, ping: 0.5 })).toMatchObject({ send: true, early: false, p: 1, n: 5 })
  // 20 stretches, one in 20 returning in the hour: 0.05 x $1 is under twice a $0.05 request.
  const rare = [back(80), ...Array.from({ length: 4 }, () => never(600)), ...Array.from({ length: 15 }, () => back(1000))]
  expect(paysSend({ stretches: rare, k: 1, ttl: HOUR, cold: 1, ping: 0.05 }).send, 'p = 1/20: 0.05 against 0.10').toBe(false)
  expect(paysSend({ stretches: rare, k: 1, ttl: HOUR, cold: 1, ping: 0.025 }).send, '0.05 against 0.05: at least twice is enough').toBe(true)
  expect(PAYS_MAX).toBe(2)
})

test('the compaction gate: compact when chance x (cold - summary cold) is more than the compaction costs; a prior of 25% until 20 stretches', async () => {
  const o = { atMs: 117 * MIN, cold: 1.2, summaryCold: 0.05, compact: 0.6 }
  expect(PAYS_PRIOR).toBe(0.25)
  expect(compactGate({ ...o, stretches: [back(300)] })).toMatchObject({ early: true, p: 0.25, pays: false })
  expect(compactGate({ ...o, compact: 0.2, stretches: [back(300)] })).toMatchObject({ early: true, p: 0.25, pays: true })
  const known = Array.from({ length: 20 }, () => back(300))
  expect(compactGate({ ...o, stretches: known })).toMatchObject({ early: false, p: 1, n: 20, pays: true })
  expect(compactGate({ ...o, stretches: [...known, ...Array.from({ length: 60 }, () => never(600))] }), 'a fifth come back: 0.2 x 1.15 is under 0.6').toMatchObject({ pays: false })
})

test('the self-check: the last 30 days of the rule\'s own lines; paused from 10 runs when they cost more than they saved', async () => {
  const now = local(15, 12)
  const at = new Date(now - DAY).toISOString()
  const warm = (run: number, cost: number, pays = true) => ({ at, kind: 'warm', warmRun: `run-${run}`, overhead: cost, ...(pays ? { pays: true as const } : {}) })
  const losing = Array.from({ length: 10 }, (_, i) => warm(i, 0.1))
  expect(paysCheck(losing, now)).toMatchObject({ runs: 10, paused: true })
  expect(paysCheck(losing.slice(0, 9), now), 'nine runs: not yet').toMatchObject({ runs: 9, paused: false })
  const saved = { at, kind: 'warmSaved', pays: true as const, saved: 0.5 }
  expect(paysCheck([...losing, saved], now), 'saved 0.5 of 1.0 spent').toMatchObject({ paused: true })
  expect(Math.abs(paysCheck([...losing, saved, saved], now).net), 'break-even').toBeLessThan(1e-9)
  expect(paysCheck([...losing, saved, saved, saved], now), 'ahead').toMatchObject({ paused: false })
  expect(paysCheck([...losing.map(l => ({ ...l, pays: undefined })), saved], now).runs, 'lines of other keep-warm rows are not the rule\'s').toBe(0)
  expect(paysCheck(losing.map(l => ({ ...l, at: new Date(now - 31 * DAY).toISOString() })), now).runs, 'older than 30 days').toBe(0)
})

// Synthetic stretches shaped like a person who mostly steps away briefly (no real data): 80 that never came back (8 hours or more),
// and 300 that did: 86% within 5-57 minutes, 8% in 57-117, 1% in 117-177, 3% in 177-480 and 2% over 480.
// They come in proportion, each group spread evenly through the list: the first 20 are a fair mix, and no draw of luck decides the test.
function synthetic(): Stretch[] {
  const spread = (n: number, from: number, to: number) => Array.from({ length: n }, (_, i) => back(from + ((i + 0.5) / n) * (to - from)))
  const groups = [
    Array.from({ length: 80 }, (_, i) => never(480 + (i * 240) / 80)),
    spread(258, 5, 57),
    spread(24, 57, 117),
    spread(3, 117, 177),
    spread(9, 177, 480),
    spread(6, 480, 720),
  ]
  return groups
    .flatMap(g => g.map((x, i) => ({ x, key: (i + 0.5) / g.length })))
    .sort((a, b) => a.key - b.key)
    .map(k => k.x)
}

test('replay: over a person who rarely comes back after the first hour, the rule nets money and beats the old default (150K tokens, Opus, 1-hour prices)', async () => {
  const context = 150_000
  const o = { ttl: HOUR, cold: idleCost(OPUS, context).resend, ping: pingCost(OPUS, context), compact: idleCost(OPUS, context).compact, summaryCold: coldCost(DEFAULT_PRICES, 'opus', COMPACT_SUMMARY_TOKENS) }
  const list = synthetic()
  expect(list.length).toBe(380)
  const rule = replayPays(list, o)
  const old = replayOld(list, o)
  // $1.17 cold, $0.03 a request. A compaction is a warm cache read plus a summary (P-85), so the rule compacts more often and nets more than the old default.
  expect(Math.round(rule.net * 100) / 100, 'net about $25.58 (a warm compact costs a cache read and a summary, P-85)').toBe(25.58)
  expect(Math.round(old.net * 100) / 100, 'against about $19.14').toBe(19.14)
  expect(rule.net, 'the rule nets money').toBeGreaterThan(0)
  expect(rule.net, 'and more than the old default').toBeGreaterThan(old.net)
  expect(rule.requests, 'with far fewer requests').toBeLessThan(old.requests)
})

test('replay: on a 5-minute cache the rule does not lose money', async () => {
  const context = 150_000
  const p5 = { ...OPUS, cacheWrite: 5 }
  const o = { ttl: 5 * MIN, cold: idleCost(p5, context).resend, ping: pingCost(p5, context), compact: idleCost(p5, context).compact, summaryCold: coldCost({ ...DEFAULT_PRICES, opus: p5 }, 'opus', COMPACT_SUMMARY_TOKENS) }
  const rule = replayPays(synthetic(), o)
  expect(rule.net, 'about $5.55 net: 439 requests cost about $13.17, the returns they kept warm saved about $18.72').toBeGreaterThanOrEqual(0)
})

// ---- The idle stretches made from the run log (P-42) -----------------------------------------------------------

const runAt = (sess: string, submitted: number, over: Record<string, unknown> = {}) => ({ at: new Date(submitted + 2 * MIN).toISOString(), kind: 'run', session: sess, submittedAt: new Date(submitted).toISOString(), context: 60_000, ...over })

test('backfill: a stretch from one run\'s end to the next prompt, ended cold; a pause under 5 minutes is none', async () => {
  const now = local(15, 18)
  const lines = [runAt('s', local(13, 9)), runAt('s', local(13, 9, 32)), runAt('s', local(13, 9, 36)), runAt('s', local(15, 17))]
  const got = backfillLines(lines, now)
  expect(got.map(l => [l.gapMs / MIN, l.ended, l.hour, l.weekday, l.at])).toEqual([
    [30, 'cold', 9, 3, new Date(local(13, 9, 32)).toISOString()],
    [(local(15, 17) - local(13, 9, 38)) / MIN, 'cold', 9, 3, new Date(local(15, 17)).toISOString()],
  ])
  expect(got.every(l => l.kind === 'idle' && l.history === true && l.cold === 0 && l.billing === 'api' && l.context === 60_000 && l.session === 's')).toBe(true)
})

test('backfill: the last run of a session ended over 8 hours ago gives a never stretch as long as the time since; a younger one gives none', async () => {
  const now = local(15, 18)
  const old = backfillLines([runAt('old', local(14, 8))], now)
  expect(old.map(l => [l.ended, l.gapMs, l.at])).toEqual([['never', now - (local(14, 8) + 2 * MIN), new Date(local(14, 8) + 2 * MIN + IDLE_CAP).toISOString()]])
  expect(backfillLines([runAt('young', now - 3 * HOUR)], now)).toEqual([])
  expect(backfillLines([runAt('edge', now - 8 * HOUR - 2 * MIN)], now), 'exactly 8 hours is not over').toEqual([])
})

test('backfill: subscription when the run has windows; context from contextEnd, else context, else 0; sessions apart; aborted, other kinds and old runs left out', async () => {
  const now = local(15, 18)
  const lines = [
    runAt('a', local(13, 9), { after: { five_hour: 5 }, contextEnd: 90_000 }),
    runAt('a', local(13, 12)),
    runAt('b', local(13, 10), { context: undefined }),
    runAt('b', local(13, 10, 6), { aborted: true }),
    { at: new Date(local(13, 11)).toISOString(), kind: 'warm', session: 'b', overhead: 0.1 },
    runAt('c', now - 40 * DAY),
    runAt('d', local(14, 9)),
  ]
  const got = backfillLines(lines, now)
  const by = (s: string) => got.filter(l => l.session === s).map(l => [l.ended, l.billing, l.context])
  expect(by('a')).toEqual([['cold', 'subscription', 90_000], ['never', 'api', 60_000]])
  expect(by('b'), 'the aborted run and the warm line are no runs: one run, one never').toEqual([['never', 'api', 0]])
  expect(by('c')).toEqual([])
  expect(by('d')).toEqual([['never', 'api', 60_000]])
})

test('backfill: nothing when history lines are already there; the lines it makes are read as stretches', async () => {
  const now = local(15, 18)
  const lines = Array.from({ length: 21 }, (_, i) => runAt('s', now - 2 * DAY + i * HOUR))
  const got = backfillLines(lines, now)
  expect(got.length).toBe(21)
  expect(backfillLines([...lines, got[0] as object as { at: string; kind: string; history: true }], now)).toEqual([])
  const stretches = stretchesOf(got, 'api', now)
  expect(stretches.length, 'P-40 reads every one, so 20 or more is a record').toBe(21)
  expect(stretches.length).toBeGreaterThanOrEqual(PAYS_MIN_STRETCHES)
  expect(stretches.filter(s => s.ended === 'never').length).toBe(1)
  expect(stretchesOf(got, 'subscription', now)).toEqual([])
})

test('timerText: the bar first, the cost to return, and no context share', async () => {
  const coldAt = local(5, 19)
  const bar = '▰'.repeat(COLD_BAR_CELLS)
  expect(CONTEXT_SHOWN_FROM).toBe(40)
  expect(timerText({ coldAt, cost: '~$0.16', bar })).toBe(`${bar} cold 7:00p · return ~$0.16`)
  expect(timerText({ coldAt, cost: '~$0.16' }), 'no bar, no prefix').toBe('cold 7:00p · return ~$0.16')
  expect(timerText({ coldAt, cost: '~$0.16', bar, percent: 39 }), '39% is left out').toBe(`${bar} cold 7:00p · return ~$0.16`)
  expect(timerText({ coldAt, cost: '~$0.16', bar, percent: 40 })).toBe(`${bar} cold 7:00p · return ~$0.16`)
  expect(idleCompactTimerText({ at: coldAt, percent: 39 })).toBe('Claude Code compacts this ~7:00p')
  expect(idleCompactTimerText({ at: coldAt, percent: 52 })).toBe('Claude Code compacts this ~7:00p')
  expect(idleCompactDoneText({ at: coldAt, percent: 39 })).toBe('Claude Code compacted this ~7:00p')
  expect(idleCompactDoneText({ at: coldAt, percent: 52 })).toBe('Claude Code compacted this ~7:00p')
})
