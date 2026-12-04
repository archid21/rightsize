import { expect, test } from 'claude-code/testing'
import { SIZE_STEPS, contextBase, isSizeId, sizeStep, sizeText } from './size'

test('the steps are 60, 80 and 90 percent', async () => {
  expect([...SIZE_STEPS]).toEqual([60, 80, 90])
})

test('the percent is of the auto-compact point when Claude Code reports one, as Claude Code shows it', async () => {
  // A 1M window with auto-compact at 400K: 60% is 240K, 80% is 320K, 90% is 360K.
  expect(sizeStep(239_999, 1_000_000, 400_000, 0), 'under 60%').toBeUndefined()
  expect(sizeStep(240_000, 1_000_000, 400_000, 0), 'exactly 60%').toBe(60)
  expect(sizeStep(330_000, 1_000_000, 400_000, 0), 'jumped past 60: one warning, the highest').toBe(80)
  expect(sizeStep(330_000, 1_000_000, 400_000, 80), 'already said').toBeUndefined()
  expect(sizeStep(365_000, 1_000_000, 400_000, 80)).toBe(90)
})

test('with no auto-compact point (off, or 0) the percent is of the window', async () => {
  expect(sizeStep(120_000, 200_000, undefined, 0)).toBe(60)
  expect(sizeStep(170_000, 200_000, 0, 60), 'a threshold of 0 is no threshold').toBe(80)
  expect(sizeStep(100_000, 200_000, undefined, 0)).toBeUndefined()
})

test('contextBase: the auto-compact point, else the window', async () => {
  expect(contextBase(1_000_000, 400_000)).toBe(400_000)
  expect(contextBase(200_000, undefined)).toBe(200_000)
  expect(contextBase(200_000, 0)).toBe(200_000)
  expect(contextBase(undefined, undefined)).toBeUndefined()
})

test('unusable figures give no step', async () => {
  for (const [t, w] of [[undefined, 200_000], [100_000, undefined], [0, 200_000], [100_000, 0], [Number.NaN, 200_000]] as const) expect(sizeStep(t, w, undefined, 0)).toBeUndefined()
})

test('the words and ids', async () => {
  expect(sizeText(60, 120_000, 200_000)).toBe('Context is 60% full (120K of 200K tokens). A compact now makes every later turn cheaper.')
  expect(['size-compact', 'size-why', 'size-hide'].every(isSizeId)).toBe(true)
  expect(isSizeId('limit-compact')).toBe(false)
})
