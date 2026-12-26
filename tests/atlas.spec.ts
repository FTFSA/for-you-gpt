import { expect, test } from '@playwright/test'

const names = ['Aurelia', 'Sere', 'Nemi', 'Isen', 'Pelago', 'Vesper']

test.beforeEach(async ({ page }) => {
  // Serve just the finished document to an offline browser, including on reload.
  const url = 'http://127.0.0.1/'
  await page.route(url, route => route.fulfill({ path: 'dist/index.html', contentType: 'text/html' }))
  await page.goto(url)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aurelia')
})

test('the journal links back to a world and remembers only distinct observations', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const dialog = page.getByRole('dialog')
  await page.keyboard.press('ArrowLeft')
  await expect(button('Vesper')).toHaveAttribute('aria-current', 'true')
  await button('Next world').click()

  const pin = button('Observe The silver road')
  await pin.click()
  await expect(dialog).toHaveAccessibleName('The silver road')
  await page.keyboard.press('Escape')
  await expect(pin).toBeFocused()
  await pin.click()
  await button('View in journal').click()
  await expect(dialog).toHaveAccessibleName('The long sunset')
  await dialog.getByText('The silver road').click()
  await expect(dialog.getByText(/butter cold/)).toBeVisible()

  await dialog.getByRole('button', { name: 'Journal' }).click()
  await expect(dialog).toContainText('1 / 18 notes found')
  await dialog.getByRole('button', { name: /Pelago/ }).click()
  await expect(dialog).toHaveAccessibleName('The sky tide')
  await button('Explore Pelago').click()
  await expect(page.getByRole('heading')).toHaveText('Pelago')
  await page.reload()
  await button('Journal').click()
  await expect(dialog).toContainText('1 / 18 notes found')
})

test('all 18 points are reachable on a phone and reveal the last page', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const dialog = page.getByRole('dialog')
  const observed = new Set<string>()
  for (const name of names) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect(page.getByRole('heading')).toHaveText(name)
    await expect.poll(() => page.locator('.current img').evaluate((img: HTMLImageElement) =>
      img.complete && img.naturalHeight > img.naturalWidth,
    )).toBe(true)

    for (const pin of await page.getByRole('button', { name: /^Observe / }).all()) {
      await pin.click()
      observed.add(await dialog.getByRole('heading').innerText())
      if (observed.size < 18) {
        await expect(dialog.getByRole('button', { name: 'Open letter' })).toHaveCount(0)
        await dialog.getByRole('button', { name: 'Close' }).click()
      }
    }
  }

  expect(observed.size).toBe(18)
  await dialog.getByRole('button', { name: 'Open letter' }).click()
  await expect(dialog).toHaveAccessibleName('The last page')
  await expect(dialog).toContainText('Thank you for the walk.')
  await page.reload()
  await page.getByRole('button', { name: 'Journal' }).click()
  await dialog.getByRole('button', { name: 'Read the last page' }).click()
  await expect(dialog).toHaveAccessibleName('The last page')
})

test('the landscape view supports world changes and restores its controls', async ({ page }) => {
  const sound = page.getByRole('button', { name: 'Sound' })
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'View full landscape' }).click()
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await page.keyboard.press('ArrowRight')
  await page.getByRole('button', { name: 'Return to explorer' }).click()
  await expect(page.getByRole('heading')).toHaveText('Sere')
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
})

test('wide screens keep the desert and ice markers inside the viewport', async ({ page }) => {
  for (const viewport of [{ width: 844, height: 390 }, { width: 3200, height: 1080 }]) {
    await page.setViewportSize(viewport)
    for (const name of ['Sere', 'Isen']) {
      await page.getByRole('button', { name, exact: true }).click()
      for (const pin of await page.getByRole('button', { name: /^Observe / }).all()) {
        await expect(pin).toBeInViewport({ ratio: 0.99 })
        await pin.click({ trial: true })
      }
    }
  }
})
