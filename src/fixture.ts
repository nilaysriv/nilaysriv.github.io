import type { Content, Page } from './content'

export const theme = { bg: '#000000', panel: '#111111', text: '#eeeeee', accent: '#00ff00', muted: '#888888' }
export const home: Page = {
  slug: 'home', title: 'Home', columns: 1,
  blocks: [{ type: 'links', links: [{ label: 'GitHub', url: 'https://github.com/nilaysriv' }] }],
}
export const fixture: Content = {
  name: 'Nilay', theme,
  pages: [
    home,
    { slug: 'skills', title: 'Skills', columns: 2, blocks: [{ type: 'tags', groups: [{ label: 'Frontend', tags: ['React'] }] }] },
    {
      slug: 'experience', title: 'Experience', columns: 1,
      blocks: [{ type: 'timeline', entries: [{ role: 'Software Engineer', org: 'Hinduja Renewables', period: '2026', bullets: ['Built apps'] }] }],
    },
  ],
}
