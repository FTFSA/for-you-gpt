import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// The portable HTML carries the notices for its embedded code, icons and fonts.
const bundledPackages = [
  'react', 'react-dom', 'scheduler', 'lucide-react',
  '@fontsource-variable/dm-sans', '@fontsource-variable/newsreader',
]

export default defineConfig({
  plugins: [
    react(),
    viteSingleFile(),
    {
      name: 'embedded-notices',
      apply: 'build',
      transformIndexHtml() {
        const notices = bundledPackages.map(name => {
          const license = readFileSync(`node_modules/${name}/LICENSE`, 'utf8')
          return `${name}\n\n${license}`
        })
        return [{
          tag: 'script',
          attrs: { type: 'text/plain', id: 'licenses' },
          children: notices.join('\n\n'),
          injectTo: 'body',
        }]
      },
    },
  ],
})
