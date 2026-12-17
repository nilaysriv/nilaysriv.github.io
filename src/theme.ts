import type { Theme } from './content'

export function applyTheme(theme: Theme) {
  for (const [key, value] of Object.entries(theme)) document.documentElement.style.setProperty(`--${key}`, value)
}
