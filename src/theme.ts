import type { Theme } from './content'

export function applyTheme(theme: Theme) {
  const { glow = [theme.accent, theme.accent, theme.muted], ...colors } = theme
  const vars = { ...colors, glow1: glow[0], glow2: glow[1], glow3: glow[2] }
  for (const [key, value] of Object.entries(vars)) document.documentElement.style.setProperty(`--${key}`, value)
}
