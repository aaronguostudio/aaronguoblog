// A cloud build only creates the site's delivery artifact. Local opt-in is per checkout.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const verify = process.argv.includes('--verify-discovery')
if (!verify && (process.env.VERCEL || process.env.CI)) process.exit(0)
const enabled =
  verify ||
  spawnSync('git', ['config', '--bool', '--get', 'portfolio.discoveryOnBuild'], {
    encoding: 'utf8',
  }).stdout?.trim() === 'true'
if (enabled) {
  const runner = fileURLToPath(new URL('./run.py', import.meta.url))
  const articleAliases = fileURLToPath(new URL('../../data/legacy-article-urls.json', import.meta.url))
  const args = ['-B', runner, '--just-built', '--allow-missing-browser', '--preserve-urls', articleAliases]
  const check = spawnSync('python3', args, {
    stdio: 'inherit',
  })
  if (check.error) console.error(check.error.message)
  process.exitCode = check.status ?? 2
}
