import type { Theme } from './content'
import schemes from './schemes.json'

// Generated from the colour schemes on https://terminalcolors.com/
const own: Record<string, Theme> = {
  amoled: { bg: '#000000', panel: '#0d1117', text: '#e6edf3', accent: '#3fb950', muted: '#8b949e', glow: ['#58a6ff', '#bc8cff', '#3fb950'] },
  matrix: { bg: '#020a02', panel: '#061506', text: '#b6ffb6', accent: '#00ff41', muted: '#4f9e5f', glow: ['#00ff41', '#008f11', '#39ff88'] },
}

export const THEMES: Record<string, Theme> = { ...own }
export const THEME_GROUPS: Record<string, string[]> = { site: Object.keys(own) }
for (const [name, { family, ...theme }] of Object.entries(schemes)) {
  THEMES[name] = theme
  ;(THEME_GROUPS[family] ??= []).push(name)
}

// Accepts a variant ("tokyo-night-storm") or a family ("dracula").
export function resolveTheme(name: string): string | undefined {
  if (Object.hasOwn(THEMES, name)) return name
  if (!Object.hasOwn(THEME_GROUPS, name)) return undefined
  const variants = THEME_GROUPS[name]
  return variants.find((v) => v === `${name}-default`) ?? variants.find((v) => v === `${name}-dark`) ?? variants[0]
}
