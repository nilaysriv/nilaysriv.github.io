import { expect, test } from 'vitest'
import { contrast, glowStrength, mix } from './theme'
import { THEMES } from './themes'

test('contrast and mix follow the usual definitions', () => {
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
  expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080')
})

test('the glow never costs any scheme its readability', () => {
  for (const [name, t] of Object.entries(THEMES)) {
    const strength = glowStrength(t) / 100
    for (const colour of t.glow!) {
      const behind = mix(t.bg, colour, strength)
      expect(contrast(t.text, behind), name).toBeGreaterThanOrEqual(Math.min(4.5, contrast(t.text, t.bg) * 0.9))
      expect(contrast(t.muted, behind), name).toBeGreaterThanOrEqual(Math.min(3, contrast(t.muted, t.bg) * 0.9))
    }
  }
})
