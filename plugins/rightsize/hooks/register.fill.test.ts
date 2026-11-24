import { type TestBody, expect, test } from 'claude-code/testing'
import { LOG_PATH, NO_CHANGE, NO_COLD, drive, engine } from './testkit'

// ---- Context fill ---------------------------------------------------------------------------------------------------
// A gray layer rises from the bottom of the window as the context fills. After each main turn the fill percent is stored; the
// Backdrop hook draws it. auto sets the backdrop unless another plugin owns it, on always does, off never. A surface that
// draws no theme (the terminal) is asked once.

const OPUS = { model: 'claude-opus-5-5', effort: 'medium' }
const API = { billing: 'api' }
type Mounted = { findAll: (q: { type: string }) => Promise<{ props?: { source?: string } }[]>; unmount: () => Promise<void> }
const mountBackdrop = (api: unknown, surface: string, plugin = 'rightsize') =>
  (api as { ui: { mount: (x: unknown) => Promise<Mounted> } }).ui.mount({ plugin: 'rightsize', component: 'Backdrop', props: { scene: 'context-fill', plugin, glass: false }, surface })

for (const surface of ['desktop', 'terminal'] as const) {
  const setup = (on: Parameters<TestBody>[1], tokens: number, stored: Record<string, string> = {}) => {
    const h = engine(on, { ...OPUS, stored: { ...NO_COLD, ...API, cacheTimer: 'off', ...stored } })
    h.rating = NO_CHANGE
    h.contextTokens = tokens
    h.themeDrawn = surface === 'desktop'
    return h
  }
  const turn = async (d: ReturnType<typeof drive>, id: string) => {
    await d.submit('continue')
    await d.turnStart(id, 'continue')
    await d.step(id)
    await d.complete(id)
  }
  const sets = (h: ReturnType<typeof engine>) => h.themeSets.filter(x => x !== null)

  test(`by default the backdrop is set once, to the context-fill scene alone (${surface})`, { timeoutMs: 30000, options: API }, async ($, on) => {
    const h = setup(on, 100_000)
    const d = drive($, h)
    await d.start(surface)
    await turn(d, 't1')
    await turn(d, 't2')
    if (surface === 'desktop') expect(sets(h)).toEqual([{ backdrop: { scene: 'context-fill' } }])
    else expect(sets(h).length, 'a surface that draws no theme is asked once, not every turn').toBe(1)
  })

  test(`Context fill off: nothing is set (${surface})`, { timeoutMs: 30000, options: { ...API, contextFill: 'off' } }, async ($, on) => {
    const h = setup(on, 100_000, { contextFill: 'off' })
    const d = drive($, h)
    await d.start(surface)
    await turn(d, 't1')
    expect(sets(h)).toEqual([])
    expect(h.files[LOG_PATH] ?? '').not.toContain('context fill')
  })
}

test('the Backdrop hook draws the stored percent, rising from the bottom (desktop)', { timeoutMs: 30000, options: API }, async ($, on) => {
  const h = engine(on, { ...OPUS, stored: { ...NO_COLD, ...API, cacheTimer: 'off' } })
  h.rating = NO_CHANGE
  h.contextTokens = 100_000
  const d = drive($, h)
  await d.start('desktop')
  await d.submit('continue')
  await d.turnStart('t1', 'continue')
  await d.step('t1')
  await d.complete('t1')
  const ui = await mountBackdrop($, 'desktop')
  const svg = (await ui.findAll({ type: 'Svg' }))[0]?.props?.source ?? ''
  await ui.unmount()
  expect(svg, '100K of 200K tokens: the layer is half the window').toContain('height="50"')
  expect(svg).toContain('y="50"')
})

test("another plugin's backdrop is left alone: the hook draws nothing of ours (desktop)", { timeoutMs: 30000, options: API }, async ($, on) => {
  const h = engine(on, { ...OPUS, stored: { ...NO_COLD, ...API, cacheTimer: 'off' } })
  const d = drive($, h)
  await d.start('desktop')
  const ui = await mountBackdrop($, 'desktop', 'other-mod')
  const svgs = await ui.findAll({ type: 'Svg' })
  await ui.unmount()
  expect(svgs.length).toBe(0)
})
