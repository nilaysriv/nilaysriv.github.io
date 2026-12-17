import type { Theme } from './content'

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

export const mix = (a: string, b: string, t: number) =>
  '#' + rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * t).toString(16).padStart(2, '0')).join('')

function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

const glowOf = (t: Theme) => t.glow ?? [t.accent, t.accent, t.muted]

// Strongest glow (percent, up to 30) that keeps text readable on top of it.
export function glowStrength(theme: Theme): number {
  const readable = (colour: string, behind: string, target: number) =>
    contrast(colour, behind) >= Math.min(target, contrast(colour, theme.bg) * 0.9)
  for (let percent = 30; percent > 0; percent--) {
    const ok = glowOf(theme).every((colour) => {
      const behind = mix(theme.bg, colour, percent / 100)
      return readable(theme.text, behind, 4.5) && readable(theme.muted, behind, 3)
    })
    if (ok) return percent
  }
  return 0
}

export function applyTheme(theme: Theme) {
  const { glow: _, ...colors } = theme
  const glow = glowOf(theme)
  const vars = { ...colors, glow1: glow[0], glow2: glow[1], glow3: glow[2], 'glow-strength': `${glowStrength(theme)}%` }
  for (const [key, value] of Object.entries(vars)) document.documentElement.style.setProperty(`--${key}`, value)
}
