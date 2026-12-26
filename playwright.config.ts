import { existsSync } from 'node:fs'
import { defineConfig } from '@playwright/test'

const systemChromium = '/usr/bin/chromium'

export default defineConfig({
  testDir: './tests',
  use: {
    offline: true,
    launchOptions: {
      executablePath: existsSync(systemChromium) ? systemChromium : undefined,
    },
    reducedMotion: 'reduce',
  },
})
