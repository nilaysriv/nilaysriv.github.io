import type { Theme } from './content'

export const THEMES: Record<'amoled' | 'dracula' | 'matrix' | 'light', Theme> = {
  amoled: { bg: '#000000', panel: '#0d1117', text: '#e6edf3', accent: '#3fb950', muted: '#8b949e' },
  dracula: { bg: '#282a36', panel: '#343746', text: '#f8f8f2', accent: '#bd93f9', muted: '#a4a8c4' },
  matrix: { bg: '#020a02', panel: '#061506', text: '#b6ffb6', accent: '#00ff41', muted: '#4f9e5f' },
  light: { bg: '#f6f8fa', panel: '#ffffff', text: '#1f2328', accent: '#0969da', muted: '#59636e' },
}
