import { copyFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

/** GitHub Pages sends 404.html for every address it has no file for, so a copy of the site makes all links work. */
const forGitHubPages: Plugin = {
  name: 'github-pages',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' } }],
  writeBundle: ({ dir }) => copyFileSync(`${dir}/index.html`, `${dir}/404.html`),
}

// "demo" and "preview" keep applications in the visitor's own browser. They are for showing the site
// to people, never for real use. "demo" is one self-contained HTML file. "preview" is the copy on GitHub Pages.
export default defineConfig(({ mode }) => ({
  base: mode === 'preview' ? '/scholarship-students-web/' : '/',
  plugins: [react(), ...(mode === 'demo' ? [viteSingleFile()] : mode === 'preview' ? [forGitHubPages] : [])],
  build: { outDir: { demo: 'dist-demo', preview: 'dist-preview' }[mode] ?? 'dist' },
  server: { proxy: { '/api': 'http://localhost:3000' } },
}))
