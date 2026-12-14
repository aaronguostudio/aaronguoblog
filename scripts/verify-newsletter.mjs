// Run against a local build with node scripts/verify-newsletter.mjs http://127.0.0.1:8801
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const base = new URL(process.argv[2] || 'http://127.0.0.1:8801')
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname), 'Use a local preview')
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
)

try {
  for (const [prefix, label] of [
    ['', 'Newsletter'],
    ['/zh', '邮件订阅'],
  ]) {
    const page = await browser.newPage({ baseURL: base.origin, serviceWorkers: 'block' })
    page.on('pageerror', (error) => console.error(error.message))
    const submitted = []
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      if (url.origin !== base.origin) return route.abort()
      if (url.pathname !== '/api/subscribe') return route.continue()
      submitted.push(route.request().postDataJSON())
      return route.fulfill({ json: { success: true, status: 'active' } })
    })
    await page.goto(prefix || '/')
    const entry = page.getByRole('banner').getByRole('link', { name: label, exact: true })
    for (const width of [320, 390, 960, 1280]) {
      await page.setViewportSize({ width, height: 720 })
      await page.evaluate(() => document.fonts.ready)
      assert.ok(await entry.isVisible(), `Missing ${label} in the closed header at ${width}px`)
      const bounds = await entry.boundingBox()
      assert.ok(
        bounds && bounds.x >= 0 && bounds.x + bounds.width <= width && bounds.y < 60,
        `${label} should be visible in the closed header at ${width}px`,
      )
      assert.equal(await entry.getAttribute('href'), prefix + '/subscribe')
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    }

    const form = page.getByRole('form', { name: label })
    const email = form.getByRole('textbox')
    const signup = async () => {
      const count = submitted.length
      const address = 'reader@example.test'
      await email.fill('bad@address')
      await email.press('Enter')
      const status = form.getByRole('status').filter({ hasText: /\S/ })
      await status.waitFor({ state: 'visible' })
      assert.equal(submitted.length, count)
      await email.fill(address)
      await email.press('Enter')
      await page.waitForFunction(
        () => document.querySelector('main input[type=email]')?.value === '',
      )
      assert.deepEqual(submitted.slice(count), [{ email: address }])
      await status.waitFor({ state: 'visible' })
    }
    await signup()
    await page.setViewportSize({ width: 390, height: 844 })
    await email.scrollIntoViewIfNeeded()
    const scrolled = await entry.boundingBox()
    assert.ok(
      scrolled && scrolled.y >= 0 && scrolled.y < 60,
      'Newsletter must stay visible while reading on mobile',
    )
    await entry.click()
    await page.waitForURL(prefix + '/subscribe')
    await page
      .getByRole('heading', { level: 1, name: prefix ? '订阅我的文章' : 'My newsletter' })
      .waitFor()
    await email.waitFor({ state: 'visible' })
    const field = await email.boundingBox()
    assert.ok(field && field.y + field.height < 844, 'Email should be above the fold')
    await signup()
    await page.goto(prefix + '/blogs/pqc-explained')
    assert.equal(await entry.getAttribute('href'), prefix + '/subscribe')
    await signup()
    await page.close()
  }
  console.log('PASS bilingual newsletter entry, responsive header and local signup forms')
} finally {
  await browser.close()
}
