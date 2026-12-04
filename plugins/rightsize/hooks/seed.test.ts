import { expect, test } from 'claude-code/testing'
import { DEFAULT_PRICES, usageCost } from './cost'
import { SEED_DAYS, SEED_GATE, SEED_MAX_PROMPTS, buildTasks, joinParsed, learnedText, learnLabel, learnQuestion, parseTranscript, seedFrom, withSeed, type Parsed } from './seed'

// P-95 (ADR 0109): seeding calibration from past chats. The pure parts: what a transcript's typed prompts and tasks are, what a task
// cost, which ones are left out, and how seeded runs weigh in calibration.

const near = (a: number | undefined, b: number) => a !== undefined && Math.abs(a - b) < 1e-4
const DAY = 24 * 60 * 60_000
const NOW = Date.parse('2027-01-15T18:00:00Z')
const iso = (msAgo: number) => new Date(NOW - msAgo).toISOString()
const USAGE = { input_tokens: 100, output_tokens: 200, cache_read_input_tokens: 5000, cache_creation_input_tokens: 300 }
const text = (...lines: object[]) => lines.map(l => JSON.stringify(l)).join('\n')
const user = (uuid: string, msAgo: number, content: unknown, over: Record<string, unknown> = {}) => ({ type: 'user', uuid, timestamp: iso(msAgo), isSidechain: false, cwd: '/proj', sessionId: 's1', message: { role: 'user', content }, ...over })
const reply = (uuid: string, msAgo: number, over: Record<string, unknown> = {}, msg: Record<string, unknown> = {}) => ({
  type: 'assistant',
  uuid,
  timestamp: iso(msAgo),
  isSidechain: false,
  effort: 'medium',
  cwd: '/proj',
  sessionId: 's1',
  message: { id: `msg-${uuid}`, role: 'assistant', model: 'claude-sonnet-5-5', content: [{ type: 'text', text: `answer ${uuid}` }], usage: USAGE, ...msg },
  ...over,
})
const cost = (model = 'claude-sonnet-5-5', u = USAGE) => usageCost(DEFAULT_PRICES, model, u)
const tasksOf = (parts: Parsed[], over: { now?: number; max?: number } = {}) => buildTasks([joinParsed(parts)], { now: NOW, prices: DEFAULT_PRICES, ...over })
const one = (...lines: object[]) => parseTranscript(text(...lines))

test('a typed prompt is a user line the person wrote: text or text blocks, not tool results, meta lines or what the system sent', () => {
  const p = one(
    user('u1', 9000, 'rename foo to bar'),
    user('u2', 8000, [{ type: 'text', text: 'second' }, { type: 'text', text: 'part' }]),
    user('u3', 7000, [{ type: 'tool_result', tool_use_id: 't', content: 'ok' }], { toolUseResult: { stdout: 'ok' } }),
    user('u4', 6000, 'meta text', { isMeta: true }),
    user('u5', 5000, 'from a peer', { turnOrigin: 'peer', promptSource: 'system' }),
    user('u6', 4000, '<command-name>/clear</command-name>'),
    user('u7', 3000, '<task-notification>done</task-notification>', { turnOrigin: 'task_notification' }),
    user('u8', 2000, [{ type: 'text', text: '[Request interrupted by user]' }]),
    user('u9', 1500, 'a sidechain prompt', { isSidechain: true }),
    user('u10', 1000, '   '),
    user('u11', 900, 'typed by a person', { turnOrigin: 'human', promptSource: 'sdk' }),
  )
  expect(p.prompts.map(x => x.uuid)).toEqual(['u1', 'u2', 'u11'])
  expect(p.prompts[1]?.text).toBe('second\npart')
})

test('a task is one typed prompt and every reply until the next one; its cost is the replies priced from usage', () => {
  const parsed = one(user('u1', 9000, 'first'), reply('a1', 8900), reply('a2', 8800), user('u2', 5000, 'second'), reply('a3', 4900))
  const { tasks } = tasksOf([parsed])
  expect(tasks.map(t => t.id)).toEqual(['u2', 'u1'])
  expect(near(tasks[1]?.actual, 2 * cost())).toBe(true)
  expect(near(tasks[0]?.actual, cost())).toBe(true)
  expect(tasks[1]?.text).toBe('first')
})

test('the model, effort and starting context come from the first main-chat reply; a later prompt is shown the last reply before it', () => {
  const parsed = one(user('u1', 9000, 'first'), reply('a1', 8900, { effort: 'high' }, { model: 'claude-opus-5-5', usage: { ...USAGE, cache_read_input_tokens: 40_000 } }), reply('a2', 8800, { effort: 'low' }), user('u2', 5000, 'yes go ahead'), reply('a3', 4900))
  const { tasks } = tasksOf([parsed])
  const first = tasks.find(t => t.id === 'u1')
  expect(first).toMatchObject({ tier: 'opus', level: 'high', model: 'claude-opus-5-5', context: 100 + 40_000 + 300 })
  expect(tasks.find(t => t.id === 'u2')?.lastReply).toBe('answer a2')
  expect(first?.lastReply).toBe('')
})

test('an effort that is not a level reads as medium', () => {
  const { tasks } = tasksOf([one(user('u1', 9000, 'x'), reply('a1', 8900, { effort: 'turbo' }))])
  expect(tasks[0]?.level).toBe('medium')
})

test("a subagent's usage counts toward the task it ran in, by time", () => {
  const main = one(user('u1', 9000, 'first'), reply('a1', 8900), user('u2', 5000, 'second'), reply('a2', 4900))
  const sub = one(reply('s1', 8800, { isSidechain: true }, { model: 'claude-haiku-5-5' }), reply('s2', 4800, { isSidechain: true }, { model: 'claude-haiku-5-5' }), reply('s3', 4700, { isSidechain: true }, { model: 'claude-haiku-5-5' }))
  const { tasks } = tasksOf([main, sub])
  expect(near(tasks.find(t => t.id === 'u1')?.actual, cost() + cost('claude-haiku-5-5'))).toBe(true)
  expect(near(tasks.find(t => t.id === 'u2')?.actual, cost() + 2 * cost('claude-haiku-5-5'))).toBe(true)
  expect(tasks.find(t => t.id === 'u1')?.tier, 'the tier is the main chat\'s').toBe('sonnet')
})

test('a sidechain reply in the main file counts toward the task too', () => {
  const { tasks } = tasksOf([one(user('u1', 9000, 'x'), reply('a1', 8900), reply('s1', 8800, { isSidechain: true }))])
  expect(near(tasks[0]?.actual, 2 * cost())).toBe(true)
})

test('the same message uuid in two files (a fork) is counted once; response lines that share one message id are one response', () => {
  const a = one(user('u1', 9000, 'first'), reply('a1', 8900), reply('a2', 8800))
  const fork = one(user('u1', 9000, 'first'), reply('a1', 8900), reply('a2', 8800), user('u3', 100, 'later'), reply('a4', 50))
  const { tasks, typed } = tasksOf([a, fork])
  expect(typed, 'the prompt u1 counts once').toBe(2)
  expect(near(tasks.find(t => t.id === 'u1')?.actual, 2 * cost())).toBe(true)
  // Three lines of one response: the same id, the usage as the last line reported it.
  const blocks = one(user('u1', 9000, 'x'), reply('b1', 8900, {}, { id: 'm1', usage: { ...USAGE, output_tokens: 10 } }), reply('b2', 8890, {}, { id: 'm1', usage: { ...USAGE, output_tokens: 200 } }), reply('b3', 8880, {}, { id: 'm1', usage: { ...USAGE, output_tokens: 200 } }))
  expect(near(tasksOf([blocks]).tasks[0]?.actual, cost())).toBe(true)
})

test('a prompt with no usage on its replies, or no replies, is skipped; one that cost nothing (an unknown model) too', () => {
  const noUsage = reply('a1', 8900, {}, { usage: undefined })
  const unknown = reply('a2', 4900, {}, { model: 'mystery-1' })
  const parsed = one(user('u1', 9000, 'no usage'), noUsage, user('u2', 5000, 'unknown model'), unknown, user('u3', 3000, 'no reply at all'), user('u4', 2000, 'fine'), reply('a4', 1900))
  const { tasks, typed } = tasksOf([parsed])
  expect(typed).toBe(4)
  expect(tasks.map(t => t.id)).toEqual(['u4'])
})

test('the window is the last 30 days', () => {
  const parsed = one(user('old', SEED_DAYS * DAY + 1000, 'too old'), reply('a0', SEED_DAYS * DAY, {}), user('in', (SEED_DAYS - 1) * DAY, 'inside'), reply('a1', (SEED_DAYS - 1) * DAY - 1000))
  const { tasks, typed } = tasksOf([parsed])
  expect(tasks.map(t => t.id)).toEqual(['in'])
  expect(typed).toBe(1)
})

test('at most 300 typed prompts, the most recent first', () => {
  const lines = Array.from({ length: SEED_MAX_PROMPTS + 5 }, (_, k) => [user(`u${k}`, (SEED_MAX_PROMPTS + 5 - k) * 60_000, `prompt ${k}`), reply(`a${k}`, (SEED_MAX_PROMPTS + 5 - k) * 60_000 - 1000)]).flat()
  const { tasks, typed } = tasksOf([one(...lines)])
  expect(SEED_MAX_PROMPTS).toBe(300)
  expect(typed).toBe(300)
  expect(tasks.length).toBe(300)
  expect(tasks[0]?.id).toBe(`u${SEED_MAX_PROMPTS + 4}`)
  expect(tasks.some(t => t.id === 'u0'), 'the oldest five are left out').toBe(false)
})

test("a transcript from rightsize's own test runs (a cwd under mods-logs) is left out", () => {
  const own = one(user('m1', 9000, 'test run prompt', { cwd: '/home/u/.claude/mods-logs/rightsize/sess-1' }), reply('a1', 8900, { cwd: '/home/u/.claude/mods-logs/rightsize/sess-1' }))
  const mine = one(user('u1', 7000, 'mine'), reply('a2', 6900))
  expect(own.ownRun).toBe(true)
  expect(mine.ownRun).toBe(false)
  const { tasks, typed } = tasksOf([own])
  expect(tasks).toEqual([])
  expect(typed).toBe(0)
  expect(buildTasks([own, mine], { now: NOW, prices: DEFAULT_PRICES }).tasks.map(t => t.id)).toEqual(['u1'])
})

test('garbage lines are skipped without stopping the read', () => {
  const p = parseTranscript(`not json\n${text(user('u1', 9000, 'ok'))}\n{"type":`)
  expect(p.prompts.length).toBe(1)
})

test('seeded runs count half: 4 seeded runs weigh as 2', () => {
  const seed = seedFrom(Array.from({ length: 4 }, () => ({ type: 'lookup' as const, tier: 'opus' as const, level: 'medium' as const, actual: 2, estimated: 1 })))
  expect(seed['lookup:main']).toEqual({ n: 4, act: 2, est: 1 })
  const cal = withSeed({}, seed)
  expect(cal['lookup:main']?.n).toBe(2)
  expect(near(cal['lookup:main']?.ratio, 2)).toBe(true)
  expect(Object.keys(cal).sort()).toEqual(['lookup:main', 'lookup:main:opus', 'lookup:main:opus:medium'])
})

test('with live runs, the seed is blended at half weight', () => {
  const seed = seedFrom(Array.from({ length: 4 }, () => ({ type: 'lookup' as const, tier: 'opus' as const, level: 'medium' as const, actual: 1, estimated: 1 })))
  const live = { 'lookup:main': { n: 2, ratio: 2, act: 2, est: 1 } }
  const cal = withSeed(live, seed)
  expect(cal['lookup:main']?.n).toBe(4)
  expect(near(cal['lookup:main']?.ratio, 1.5)).toBe(true)
})

test('the seed is ignored for a task type and model once it has 10 live runs', () => {
  const seed = seedFrom([
    ...Array.from({ length: 4 }, () => ({ type: 'lookup' as const, tier: 'opus' as const, level: 'medium' as const, actual: 1, estimated: 1 })),
    ...Array.from({ length: 4 }, () => ({ type: 'lookup' as const, tier: 'sonnet' as const, level: 'medium' as const, actual: 3, estimated: 1 })),
  ])
  expect(SEED_GATE).toBe(10)
  const live = { 'lookup:main': { n: 10, ratio: 2, act: 2, est: 1 }, 'lookup:main:opus': { n: 10, ratio: 2, act: 2, est: 1 }, 'lookup:main:opus:medium': { n: 9, ratio: 2, act: 2, est: 1 } }
  const cal = withSeed(live, seed)
  expect(cal['lookup:main'], 'ten live runs of the type: left as it was').toEqual(live['lookup:main'])
  expect(cal['lookup:main:opus'], 'ten live runs on Opus').toEqual(live['lookup:main:opus'])
  expect(cal['lookup:main:opus:medium'], 'the level key follows its model: ten on Opus').toEqual(live['lookup:main:opus:medium'])
  expect(cal['lookup:main:sonnet']?.n, 'Sonnet has none live: the seed stands').toBe(2)
  const nine = withSeed({ 'lookup:main:opus': { n: 9, ratio: 2, act: 2, est: 1 } }, seed)
  expect(nine['lookup:main:opus']?.n, '9 live runs: the seed still counts').toBe(11)
})

test('a seed leaves other keys alone and a result with no estimate teaches nothing', () => {
  const seed = seedFrom([{ type: 'debug', tier: 'opus', level: 'high', actual: 1, estimated: 0 }])
  expect(seed).toEqual({})
  const live = { 'review:main': { n: 3, ratio: 1.2, act: 1.2, est: 1 }, 'cache:effort-switch': { n: 20, ratio: 0 } }
  expect(withSeed(live, {})).toEqual(live)
})

test('the offer and the final row say what they cost and found', () => {
  expect(learnQuestion('$2–6 at API prices')).toBe('Learn from your last 30 days of chats? About $2–6 at API prices.')
  expect(learnedText(284, false)).toBe('Learned from 284 past prompts · estimates now start from your own work.')
  expect(learnedText(1, false)).toBe('Learned from 1 past prompt · estimates now start from your own work.')
  expect(learnedText(212, true)).toBe('Learned from 212 past prompts (stopped at the cost limit) · estimates now start from your own work.')
  expect(learnedText(0, false)).toBe('Found no past prompts to learn from.')
})

test('the band label: dots cycle with each rated prompt while it runs, then it says how it ended', () => {
  expect(learnLabel({ at: 'running', tick: 0 })).toBe('Learning.')
  expect(learnLabel({ at: 'running', tick: 1 })).toBe('Learning..')
  expect(learnLabel({ at: 'running', tick: 2 })).toBe('Learning...')
  expect(learnLabel({ at: 'running', tick: 3 })).toBe('Learning.')
  expect(learnLabel({ at: 'done' })).toBe('Learning... Done')
  expect(learnLabel({ at: 'capped' })).toBe('Learning... Done (cost limit)')
  expect(learnLabel({ at: 'none' })).toBe('Learning... Nothing found')
  expect(learnLabel({ at: 'stopped' })).toBe('Learning... Stopped')
})
