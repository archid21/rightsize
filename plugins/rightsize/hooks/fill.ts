// Context fill: a gray layer rises from the bottom of the window as the context fills, like water in a glass. It is the
// backdrop of the desktop and mobile apps (the terminal draws none). This file is the pure part: the fill height, the gray
// and the SVG; register.tsx sets the backdrop, reads the usage after each turn and draws this scene.

export const FILL_MODES = ['auto', 'on', 'off'] as const
export type FillMode = (typeof FILL_MODES)[number]

/** The backdrop's scene name, the one `$.theme.set` is given. */
export const FILL_SCENE = 'context-fill'

/** The share of the window used, as a whole percent from 1 to 100 (a sliver under 1% still shows); undefined when a figure is unusable. */
export function fillPercent(tokens: number | undefined, window: number | undefined): number | undefined {
  if (typeof tokens !== 'number' || typeof window !== 'number' || !Number.isFinite(tokens) || !Number.isFinite(window) || window <= 0 || tokens <= 0) return undefined
  return Math.min(100, Math.max(1, Math.round((tokens / window) * 100)))
}

const hex2 = (n: number) => Math.round(n).toString(16).padStart(2, '0')

/** The gray at a fill percent: light mode darkens from #dcdcdc to #8c8c8c; dark mode, which cannot go darker than the window, lightens from #2e2e2e to #7a7a7a. */
export function fillShade(percent: number, mode: 'light' | 'dark'): string {
  const t = Math.min(100, Math.max(0, percent)) / 100
  const [from, to] = mode === 'light' ? [0xdc, 0x8c] : [0x2e, 0x7a]
  const v = hex2(from + (to - from) * t)
  return `#${v}${v}${v}`
}

/** The scene: a full-window SVG with one rectangle whose top is `percent` of the way up. Pure vector, so the app accepts it. */
export function fillScene(percent: number): string {
  const p = Math.min(100, Math.max(0, Math.round(percent)))
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">' +
    `<style>.w{fill:${fillShade(p, 'light')};opacity:.55;transition:y 1s ease,height 1s ease}` +
    `@media (prefers-color-scheme: dark){.w{fill:${fillShade(p, 'dark')};opacity:.6}}</style>` +
    `<rect class="w" x="0" y="${100 - p}" width="100" height="${p}"/>` +
    '</svg>'
  )
}

/**
 * Whether rightsize draws the fill: on always, off never, auto unless another plugin owns the backdrop (`owner`, as the
 * Backdrop hook reports it; undefined while no backdrop stands).
 */
export function fillWanted(mode: FillMode, owner: string | undefined): boolean {
  if (mode === 'off') return false
  if (mode === 'on') return true
  return owner === undefined || owner === 'rightsize'
}
