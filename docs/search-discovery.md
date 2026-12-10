# Search and agent discovery

A local run follows the same links a reader or crawler can follow. It checks server-rendered pages and then asks the two read-only WebMCP tools to locate and cite specific sources in English and Chinese. Each run saves private evidence and compares it with the last complete run made with the same checks and questions. An unresolved check in an unavailable browser stays unresolved.

## Run it

Use the project's Node 24 and pnpm versions, Python 3.9 or later, and a local Chrome installation with the experimental WebMCP testing interface. Set `CHROME_PATH` when Chrome is in a nonstandard location. The evaluator launches a separate headless browser, enables the experimental features there and blocks external page requests.

```sh
pnpm run verify:local
pnpm run discovery:loop
pnpm run discovery:loop --base-url http://127.0.0.1:8801 --revision <served-commit>
```

The normal verification command builds the site and runs discovery automatically. The second command starts the existing Nitro build on a temporary loopback port and shuts it down afterwards. The third checks a preview that is already running. Supply a revision only when the server is known to serve it.

### Check a released site

Use a separate private history for the live site. Confirm the Git revision attached to the production domain in Vercel before passing `--revision`. The production flag targets `https://www.aaronguo.com`. The browser blocks third-party requests, including analytics.

```sh
pnpm run discovery:signals --history "$LIVE_HISTORY"
pnpm run discovery:loop --production --history "$LIVE_HISTORY" --preserve-urls "$OLD_URLS" --revision "$LIVE_SHA"
```

Build the private `OLD_URLS` JSON map from the last production sitemaps before a migration. Each original path maps to itself or its intended replacement in the same language, for example `{"/blogs":"/blogs","/drum":"/videos"}`. A preserved address must serve the indexable canonical page or issue HTTP 301/308 directly to its specified destination. The history compares runs against the same target, test suite and URL map. Compare dated Search Console results only when a complete post-release reporting window is available.

A local review worktree can also audit every ordinary `pnpm run build`. Enable it with `git config --worktree portfolio.discoveryOnBuild true` when Git's worktree configuration is enabled. It is enabled on Aaron's portfolio review checkout. Vercel builds keep their existing site build. Local verification does not contact analytics providers.

## Read the result

Set `DISCOVERY_HISTORY` or `git config --worktree portfolio.discoveryHistory /absolute/private/folder` to choose a directory outside the checkout. By default the runner uses `$XDG_STATE_HOME/aaron-portfolio/discovery` or `~/.local/state/aaron-portfolio/discovery`. Each completed run has a timestamped directory containing `result.json` and a readable `review.md`.

- The HTTP checker discovers pages through sitemaps, ordinary links, catalogs and feeds. Findings include a route, the failed condition and a specific repair. It checks author/date evidence on cited records (the author's name must appear inside the page's `<main>` when it has one; a name in the site header or footer is not a byline), local preview images, accessible canonicals, language links, search-bot access and eligibility for snippets.
- The browser runner opens the actual URL returned by `search_portfolio` and calls `get_page_citation` there. The report records result paths, rank and citation validity. It also exercises ordinary JavaScript-enabled and JavaScript-disabled browsing.
- The report lists new, persistent and resolved issues. When evidence is available, it also identifies a real search or AI landing page without a matching question. Check the source, add a reader question in each relevant language to `scripts/discovery/questions.json`, and run the same updated suite on the prior preview and candidate. An evaluator change starts a new comparison series.
- Exit 0 means the requested checks passed, 1 indicates actionable findings, and 2 means the strict run could not finish. The general build gate records an unavailable experimental Chrome interface as incomplete and continues. Run `pnpm run discovery:loop` for strict browser acceptance.

Choose a test outcome before making changes. For example, when a repeatable query misses an article, require its actual canonical source within the first three results, correct citation metadata after navigation, and zero results for unrelated prompts. Keep observed landing pages as independent test cases.

## Measure visits and citations

`pnpm run discovery:signals` explicitly reads aggregate data from the live Rybbit property, saves a private snapshot and exits. It uses `RYBBIT_SITE_ID` and `RYBBIT_API_KEY` from the environment, or those two values from the local file identified by `DISCOVERY_ENV_FILE` / `portfolio.discoveryEnvFile`. The regular build reads the most recent saved snapshot offline. The snapshot includes two adjacent complete 28-day periods in America/Edmonton, with organic search sessions, AI referral sessions, total pageviews and the leading entry pages for each channel. A disconnected provider or incomplete set of daily rows stays unknown.

When the property is linked, the collector can read up to 100 finalized Google Search Console page/query rows for a separate 28-day window ending four days before the request. Dates in those rows follow Search Console's Pacific time. Actual Google impressions and clicks appear only after that connection supplies them.

For Bing AI citations, import the English **Pages** CSV exported from Bing Webmaster Tools for the stated dates. The runner validates canonical portfolio URLs, per-page counts and duplicate rows. The imported file stays private.

```sh
pnpm run discovery:loop --bing-csv /private/bing-pages.csv --start YYYY-MM-DD --end YYYY-MM-DD
```

The next local report includes those observed page-level citations with their dates. Referral sessions count visits, and the Bing report counts displayed citations on its supported surfaces. Local retrieval tests measure whether the expected source is available to the browser agent. Attribution to a site revision needs a verified release date and post-release observations.

See [Google’s search and AI guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), [OpenAI’s crawler descriptions](https://developers.openai.com/api/docs/bots), [Bing AI Performance](https://www.bing.com/webmasters/help/ai-performance-9f8e7d6c), and the [WebMCP draft](https://webmachinelearning.github.io/webmcp/).

## IndexNow pings after each production deploy

After every successful production deploy, the site submits the public URLs it changed to
[IndexNow](https://www.indexnow.org/) so Bing, Yandex, Seznam, Naver and the other participating
engines recrawl them within minutes instead of weeks. Google does not use IndexNow; that is
expected.

- **What runs when:** `.github/workflows/indexnow.yml` listens to the `deployment_status` event and
  runs only for a successful `Production` deployment (Vercel's main-branch deploys). It diffs the
  deployed commit against the previous successful production deployment (falling back to the parent
  commit) and runs the submission script with a five-minute propagation wait.
- **Where the key is:** the key lives in a single file, `public/<32-hex-key>.txt`, whose content is
  exactly the key. The script finds the key from that one file, so the key is not repeated anywhere
  else. Replace the file to rotate the key.
- **Run it by hand** — dry run first (prints the payload and makes no network requests):

  ```sh
  node scripts/discovery/indexnow.mjs --from <previous-sha> --to <deployed-sha>
  node scripts/discovery/indexnow.mjs --from <previous-sha> --to <deployed-sha> --submit --wait 300
  ```

- **Confirm submissions:** a `200`/`202` response from `api.indexnow.org` means the payload was
  accepted. In Bing Webmaster Tools, open the **IndexNow** report to see submitted URLs and their
  per-engine status; check the workflow's “Submit changed URLs to IndexNow” step for the HTTP status
  of the latest run.
