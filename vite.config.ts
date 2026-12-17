import { defineConfig } from 'vite'

// `content/` holds content.json and uploads/ (the `content` branch), served from the site root.
export default defineConfig({ base: '/', publicDir: 'content' })
