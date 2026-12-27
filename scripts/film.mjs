// Re-render the in-app short with a deterministic clock instead of capturing
// the desktop in real time. Run from the repository root with npm run film.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { createServer } from 'vite'

const fps = 24
const path = 'dist/The-Crossing'
await mkdir('dist', { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 4174, hmr: false } })
await server.listen()
let browser
try {
  browser = await chromium.launch({
    executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
  })
  const page = await browser.newPage()
  const origin = server.resolvedUrls.local[0]
  await page.goto(origin)
  await page.locator('h1').first().waitFor()
  const download = page.waitForEvent('download')
  const duration = await page.evaluate(async () => {
    const { soundtrack, makeFilm, door, duration } = await import('/src/night/film.ts')
    const { exportAudio } = await import('/src/night/instrument.ts')
    const canvas = document.createElement('canvas')
    const frame = await makeFilm(canvas, false)
    window.draw = t => {
      frame(t)
      return canvas.toDataURL('image/jpeg', 0.965).split(',')[1]
    }
    window.door = door
    await exportAudio(soundtrack, 'The-Crossing')
    return duration
  })
  await (await download).saveAs(path + '.wav')
  const poster = page.waitForEvent('download')
  await page.evaluate(async () => {
    const { exportPlate } = await import('/src/night/print.ts')
    await exportPlate({ title: 'The open door', points: window.door }, 'The-open-door')
  })
  await (await poster).saveAs('dist/The-open-door.png')

  const ffmpeg = spawn('ffmpeg', [
    '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-i', path + '.wav', '-c:v', 'libx264', '-threads', '3', '-preset', 'fast',
    '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k',
    '-movflags', '+faststart', '-metadata', 'title=Elsewhere — The Crossing',
    '-shortest', path + '.mp4',
  ], { stdio: ['pipe', 'inherit', 'inherit'] })
  const done = once(ffmpeg, 'exit')
  try {
    for (let i = 0; i < Math.ceil(duration * fps); i++) {
      const image = await page.evaluate(t => window.draw(t), i / fps)
      if (!ffmpeg.stdin.write(Buffer.from(image, 'base64'))) await once(ffmpeg.stdin, 'drain')
      if (i % (fps * 5) === 0) console.log(Math.round(i / fps) + 's / ' + Math.ceil(duration) + 's')
    }
  } finally { ffmpeg.stdin.end() }
  const [code] = await done
  if (code !== 0) throw new Error('Film encoding failed')
  console.log('Saved film, stereo master and star chart in dist/')
} finally {
  await browser?.close()
  await server.close()
}
