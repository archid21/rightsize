import { expect, test } from 'claude-code/testing'
import { FILL_MODES, fillPercent, fillScene, fillShade, fillWanted } from './fill'

test('the fill is tokens over window as a whole percent, held between 0 and 100', async () => {
  expect(fillPercent(100_000, 200_000)).toBe(50)
  expect(fillPercent(1_000, 200_000), 'under 1% still shows a sliver').toBe(1)
  expect(fillPercent(250_000, 200_000), 'over the window is full').toBe(100)
})

test('unusable figures give no fill', async () => {
  for (const [t, w] of [[undefined, 200_000], [100_000, undefined], [0, 200_000], [100_000, 0], [Number.NaN, 200_000], [-5, 200_000]] as const) expect(fillPercent(t, w)).toBeUndefined()
})

test('light mode: the gray gets darker as the context fills', async () => {
  const lum = (hex: string) => parseInt(hex.slice(1, 3), 16)
  expect(lum(fillShade(0, 'light')), 'pale at the start').toBeGreaterThan(lum(fillShade(50, 'light')))
  expect(lum(fillShade(50, 'light'))).toBeGreaterThan(lum(fillShade(100, 'light')))
})

test('dark mode: the gray gets lighter as the context fills, since it cannot go darker than the window', async () => {
  const lum = (hex: string) => parseInt(hex.slice(1, 3), 16)
  expect(lum(fillShade(0, 'dark'))).toBeLessThan(lum(fillShade(50, 'dark')))
  expect(lum(fillShade(50, 'dark'))).toBeLessThan(lum(fillShade(100, 'dark')))
})

test('every shade is a gray: equal red, green and blue', async () => {
  for (const mode of ['light', 'dark'] as const) for (const p of [0, 13, 50, 99, 100]) expect(fillShade(p, mode)).toMatch(/^#([0-9a-f]{2})\1\1$/)
})

test('the scene is a pure-vector svg that rises from the bottom by the percent', async () => {
  const s = fillScene(40)
  expect(s).toContain('<svg')
  expect(s).toContain('viewBox="0 0 100 100"')
  expect(s).toContain('height="40"')
  expect(s).toContain('y="60"')
  expect(s, 'dark mode has its own shade').toContain('prefers-color-scheme: dark')
  expect(s, 'the engine refuses embedded pictures and fonts').not.toMatch(/<image|@font-face|href|CDATA/i)
  expect(s.length).toBeLessThan(131_072)
  expect(fillScene(0)).toContain('height="0"')
})

test('auto draws unless another plugin owns the backdrop; on draws always; off never', async () => {
  expect(FILL_MODES).toEqual(['auto', 'on', 'off'])
  expect(fillWanted('auto', undefined)).toBe(true)
  expect(fillWanted('auto', 'rightsize')).toBe(true)
  expect(fillWanted('auto', 'other-mod')).toBe(false)
  expect(fillWanted('on', 'other-mod')).toBe(true)
  expect(fillWanted('off', undefined)).toBe(false)
})
