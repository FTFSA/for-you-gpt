import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

const url = 'http://127.0.0.1/'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const errors = new Map<Page, string[]>()

test.beforeEach(async ({ page }) => {
  errors.set(page, [])
  page.on('pageerror', e => errors.get(page)!.push(e.message))
  await page.route(url, route => route.fulfill({ path: 'dist/index.html', contentType: 'text/html' }))
  await page.goto(url)
})
test.afterEach(({ page }) => {
  expect(errors.get(page)).toEqual([])
  errors.delete(page)
})

async function download(page: Page, label: string) {
  const wait = page.waitForEvent('download')
  await button(page, label).click()
  const file = await wait
  return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) }
}

function checkWav(data: Buffer) {
  expect(data.subarray(0, 4).toString()).toBe('RIFF')
  expect(data.subarray(8, 12).toString()).toBe('WAVE')
  expect(data.readUInt16LE(22)).toBe(2)
  expect(data.readUInt32LE(24)).toBe(44100)
  expect(data.readUInt32LE(40)).toBe(data.length - 44)
  expect(data.subarray(1000, 14000).some(n => n !== 0)).toBe(true)
}

test('the two instruments share a log, unlock the piano and tell the rest of the story', async ({ page }) => {
  test.setTimeout(60_000)
  const click = (name: string) => button(page, name).click()
  const dialog = page.getByRole('dialog')
  for (const pin of await page.getByRole('button', { name: /^Observe / }).all()) {
    await pin.click()
    await click('Close')
  }
  await click('Observatory')
  await click('Telescope')
  await click('Sound')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('heading')).toHaveText('The hourglass')
  await click('Previous constellation')
  await click('Zoom in')
  await click('Center constellation')
  for (let i = 0; i < 7; i++) {
    await expect(button(page, 'Trace star ' + (i + 1) + ' of 7')).toBeVisible()
    await page.locator('.sky-star.current').click()
  }
  await expect(dialog).toHaveAccessibleName('An estimate')
  await expect(dialog).toContainText('P.S.')
  await click('Next signal')
  await expect(page.getByRole('heading')).toHaveText('The hourglass')
  await click('Observatory')
  await click('Radio')
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext', '91.6 MHz')
  for (const world of ['Sere', 'Nemi', 'Isen', 'Pelago', 'Vesper']) {
    await click('Next station')
    await click('Receive signal · ' + world)
    await expect(dialog).not.toContainText('P.S.')
    if (world !== 'Vesper') await click('Next signal')
  }
  await dialog.getByRole('button', { name: 'Board the night ferry' }).click()
  await expect(page.getByRole('heading')).toHaveText('The night ferry')
  await page.reload()
  await expect(button(page, 'Signals 6 of 6')).toBeVisible()
  await page.keyboard.press('z')
  await expect(button(page, 'Sound')).toHaveAttribute('aria-pressed', 'true')
  await click('Play D sharp4')
  await click('The Crossing')
  await expect(button(page, 'Stop')).toBeVisible()
  await click('Sound')
  await expect(button(page, 'Stop')).toHaveCount(0)
  await click('Last entry')
  await expect(dialog).toHaveAccessibleName('Hand luggage')
  const song = await download(page, 'Save The Crossing')
  checkWav(song.bytes)
  expect(song.bytes.length).toBeGreaterThan(5_000_000)
  await click('Watch the film')
  await expect(dialog).toHaveAccessibleName('The Crossing')
  await expect.poll(() => page.getByRole('progressbar').evaluate(node => (node as HTMLProgressElement).value)).toBeGreaterThan(.1)
  await click('Close film')
  await expect(dialog).toHaveAccessibleName('Hand luggage')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page).toHaveURL(url + '#ferry')
  await expect(page.getByRole('heading')).toHaveText('The night ferry')
  await click('Signals 6 of 6')
  await dialog.getByRole('button', { name: /Nemi/ }).click()
  await expect(dialog).toHaveAccessibleName('A length of bridge')
})

test('chart edits, keyboard input, playback and full-resolution image and audio exports work offline', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const click = (name: string) => button(page, name).click()
  await click('Observatory')
  await click('Drawing desk')
  await page.getByRole('textbox').fill('Small Hours')
  const paper = page.getByRole('application')
  await paper.click({ position: { x: 55, y: 120 } })
  await paper.click({ position: { x: 170, y: 48 } })
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(page.getByText('3 / 24 stars')).toBeVisible()
  await click('Undo')
  await click('Clear')
  await expect(button(page, 'Play')).toBeDisabled()
  await click('Undo')
  await page.reload()
  await expect(page.getByRole('textbox')).toHaveValue('Small Hours')
  await expect(page.getByText('2 / 24 stars')).toBeVisible()
  await click('Play')
  await expect(button(page, 'Sound')).toHaveAttribute('aria-pressed', 'true')
  await click('Stop')
  const image = await download(page, 'Save PNG')
  expect(image.name).toBe('Small Hours.png')
  expect(image.bytes.readUInt32BE(16)).toBe(2160)
  expect(image.bytes.readUInt32BE(20)).toBe(1440)
  const song = await download(page, 'Save WAV')
  expect(song.name).toBe('Small Hours.wav')
  checkWav(song.bytes)

  await click('Clear')
  await page.getByRole('textbox').fill('Something else')
  const picker = page.locator('input[type="file"]')
  await picker.setInputFiles({ name: 'other.png', mimeType: 'image/png', buffer: image.bytes.subarray(0, 60) })
  await expect(page.getByRole('alert')).toBeVisible()
  await picker.setInputFiles({ name: image.name, mimeType: 'image/png', buffer: image.bytes })
  await expect(page.getByRole('textbox')).toHaveValue('Small Hours')
  await expect(page.getByText('2 / 24 stars')).toBeVisible()
  await click('Undo')
  await expect(page.getByRole('textbox')).toHaveValue('Something else')
  await expect(button(page, 'Play')).toBeDisabled()
})

test('an uninitialized or private browser can explore and follow a signal without persistence', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled') } })
  })
  await page.goto(url + '#ferry')
  await page.reload()
  await expect(page.getByRole('heading')).toHaveText('The night shift')
  await button(page, 'Signals 0 of 6').click()
  await page.getByRole('button', { name: /Vesper/ }).click()
  await expect(page.getByRole('heading')).toHaveText('The paper kite')
  for (let i = 1; i <= 8; i++) await button(page, 'Trace star ' + i + ' of 8').click()
  await expect(page.getByRole('dialog')).toHaveAccessibleName('An amendment')
  await button(page, 'Close').click()
  await button(page, 'Observatory').click()
  await button(page, 'Atlas').click()
  await button(page, 'Observatory').click()
  await expect(button(page, 'Signals 1 of 6')).toBeVisible()
})

test('dragging turns the sky and a continuous stroke can trace a whole constellation', async ({ page }) => {
  await page.goto(url + '#telescope')
  const field = page.locator('.scope-field')
  await expect(page.locator('.sky-star.current')).toBeInViewport()
  const rect = (await field.boundingBox())!
  const start = await page.locator('.coords').textContent()
  await page.mouse.move(rect.x + 30, rect.y + 30)
  await page.mouse.down()
  await page.mouse.move(rect.x + 300, rect.y + 90, { steps: 8 })
  await page.mouse.up()
  await expect(page.locator('.coords')).not.toHaveText(start!)
  await button(page, 'Center constellation').click()
  await expect(page.locator('.coords')).toHaveText(start!)
  const points = await page.locator('.sky-star').evaluateAll(stars => stars.map(star => {
    const { x, y, width, height } = star.getBoundingClientRect()
    return [x + width / 2, y + height / 2]
  }))
  for (const [i, [x, y]] of points.entries()) {
    await page.mouse.move(x, y, { steps: 4 })
    if (i === 0) await page.mouse.down()
  }
  await page.mouse.up()
  await expect(page.getByRole('dialog')).toHaveAccessibleName('An estimate')
})

test('the instruments fit phone, tablet and ultrawide viewports', async ({ page }) => {
  for (const [width, height] of [[320,568], [844,390], [768,1024], [2560,1080]]) {
    await page.setViewportSize({ width, height })
    await button(page, 'Observatory').click()
    for (const label of ['Telescope', 'Radio', 'Drawing desk']) {
      const instrument = button(page, label)
      await expect(instrument).toBeInViewport({ ratio: .99 })
      await instrument.click()
      if (label === 'Telescope') {
        await expect(page.locator('.sky-star.current')).toBeInViewport({ ratio: .99 })
      }
      if (label === 'Radio') {
        await button(page, 'Tune to 89.3 MHz').click()
        await expect(button(page, 'Receive signal · Aurelia')).toBeVisible()
      }
      if (label === 'Drawing desk') await expect(button(page, 'Save WAV')).toBeInViewport()
      await button(page, 'Observatory').click()
    }
    await button(page, 'Atlas').click()
  }
})
