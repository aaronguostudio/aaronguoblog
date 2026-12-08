// Run against a built site with Chrome installed: pnpm verify:reel http://127.0.0.1:8801
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

const base = process.argv[2] || 'http://127.0.0.1:8801'
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: 'chrome' }),
  args: [
    '--autoplay-policy=document-user-activation-required',
    '--disable-features=PreloadMediaEngagementData,MediaEngagementBypassAutoplayPolicies',
  ],
})

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const mediaRequests = new Set()
  const unvisitedSections = new Set()
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (/^\/zh\/(signal|learn)\/_payload\.json$/.test(path)) unvisitedSections.add(path)
    if (path.startsWith('/portfolio/reel/') && path.endsWith('.mp4')) mediaRequests.add(path)
  })
  await page.addInitScript(() => localStorage.setItem('aaron-video-sound', 'true'))

  // Locator/evaluate helpers can grant test-only user activation. Use real pointer events and
  // non-activating reads to reproduce a returning visitor's very first hover.
  const session = await page.context().newCDPSession(page)
  async function read(expression) {
    const { result, exceptionDetails } = await session.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      userGesture: false,
    })
    assert.ok(!exceptionDetails, exceptionDetails?.text)
    return result.value
  }
  async function until(expression) {
    const end = Date.now() + 12000
    while (Date.now() < end) {
      if (await read(expression)) return
      await delay(50)
    }
    throw new Error('Timed out waiting for ' + expression)
  }
  async function point(selector) {
    return read(
      `(() => {const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}})()`,
    )
  }
  await page.goto(new URL('/zh', base).href, { waitUntil: 'load' })
  await until("!!document.querySelector('.reel-viewport[data-ready]')")
  assert.equal(mediaRequests.size, 0, 'A resting wall should request posters only')
  assert.equal(await read('navigator.userActivation.hasBeenActive'), false)
  const card = '[data-panel="drums"]'
  const video = `document.querySelector('${card} video')`
  const speaker = "document.querySelector('.site-sound-toggle').getAttribute('aria-pressed')"
  await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...(await point(card)) })
  await until(`${video}?.muted && ${video}.currentTime > 0.1`)
  assert.equal(await read(speaker), 'false', 'The speaker should reflect a browser-blocked tab')

  const button = await point(card + ' button')
  for (const type of ['mousePressed', 'mouseReleased']) {
    await session.send('Input.dispatchMouseEvent', {
      type,
      ...button,
      button: 'left',
      clickCount: 1,
    })
  }
  await until(`${video} && !${video}.paused && !${video}.muted && ${speaker} === 'true'`)
  assert.equal(mediaRequests.size, 1, 'Only the chosen clip should load')
  const [path] = mediaRequests
  const request = await fetch(new URL(path, base), { headers: { Range: 'bytes=0-1' } })
  assert.equal(request.status, 206, 'Safari must be able to probe just the requested bytes')
  assert.match(request.headers.get('content-range') || '', /^bytes 0-1\/\d+$/)
  assert.equal((await request.arrayBuffer()).byteLength, 2)
  assert.deepEqual(
    [...unvisitedSections],
    [],
    'Unvisited navigation sections should not compete with the clip',
  )
  console.log(
    'PASS cold wall, on-demand navigation, blocked sound, first-click recovery and byte ranges',
  )
} finally {
  await browser.close()
}
