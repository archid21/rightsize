import { type TestBody, expect, test } from 'claude-code/testing'
import { LOOKUP, RUNS_FILE, drive, engine } from './testkit'

// P-92 (ADR 0104): the run line keeps a 40-character prompt start with secrets removed, and /rightsize report shows
// where the money went and what optimize would change, without changing anything.

const readRuns = (h: ReturnType<typeof engine>) => (h.files[RUNS_FILE] ?? '').trim().split('\n').map(l => JSON.parse(l) as Record<string, unknown>)

const promptLine = async ($: unknown, on: Parameters<TestBody>[1], prompt: string) => {
  const h = engine(on, { model: 'claude-opus-5-5', effort: 'medium' })
  const d = drive($, h)
  await d.start('terminal')
  await d.submit(prompt)
  await d.turnStart('t1', prompt)
  await d.step('t1')
  await d.complete('t1')
  return { h, line: readRuns(h).find(l => l.kind === 'run') }
}

test('the run line carries the first 40 characters of the prompt', { timeoutMs: 30000 }, async ($, on) => {
  const { line } = await promptLine($, on, LOOKUP)
  expect(line?.promptStart).toBe('what does the parseConfig function in sr')
})

test('a secret in the prompt never reaches the run line', { timeoutMs: 30000 }, async ($, on) => {
  const { h, line } = await promptLine($, on, `use sk-ant-api03-ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 to ${LOOKUP}`)
  expect(line?.promptStart).toBe('use [secret] to what does the parseConfi')
  expect(h.files[RUNS_FILE] ?? '').not.toContain('sk-ant-api03-ABCDEFGHIJ')
})

test('/rightsize report has the four sections and reads optimize without applying it', { timeoutMs: 30000 }, async ($, on) => {
  const NOW = Date.parse('2027-01-15T18:00:00Z')
  const DAY = 24 * 60 * 60_000
  const ago = (d: number) => new Date(NOW - d * DAY).toISOString()
  const log = [
    ...Array.from({ length: 40 }, (_, k) => ({ at: ago(k / 2), kind: 'run', session: 'old', task: `t${k}`, type: 'debug', model: 'claude-opus-5', level: 'high', promptStart: `job ${k}`, actual: 0.1 })),
    ...Array.from({ length: 10 }, (_, k) => ({ at: ago(k), kind: 'warm', session: 'old', overhead: 2 })),
    { at: ago(1), kind: 'warmSaved', session: 'old', saved: 5 },
  ]
  const h = engine(on, { model: 'claude-opus-5-5', effort: 'medium' })
  h.now = NOW
  h.files[RUNS_FILE] = `${log.map(l => JSON.stringify(l)).join('\n')}\n`
  const d = drive($, h)
  await d.start('terminal')
  const text = (await d.command('report')).text ?? ''
  const at = ['Where it went (7 days)', 'Spikes', 'Top 5 tasks (7 days)', 'What to change'].map(t => text.indexOf(`\n${t}\n`))
  expect(at.every(i => i > 0)).toBe(true)
  expect([...at].sort((a, b) => a - b)).toEqual(at)
  expect(text).toContain('Before the cache goes cold: while it pays → off. 30-day saving')
  expect(text).toContain('Apply with /rightsize optimize')
  expect(h.paneOpens, 'no pane opened').toEqual([])
  expect(Object.keys(h.files).filter(p => p.endsWith('changes.jsonl')), 'nothing applied').toEqual([])
})
