#!/usr/bin/env python3
"""Audit the portfolio for crawlability, language fidelity and citeable public records.

    python3 scripts/discovery/audit.py --base-url http://127.0.0.1:8801

Pages come from sitemap_index.xml, its URL sets, the content catalogs, llms.txt, the feeds and every
same-site link. Requests go only to the chosen preview or the official production origin.
Prints one JSON object. Exit 0 clean, 1 findings, 2 the audit could not run to completion.
"""
import argparse, http.client, ipaddress, json, re, sys
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib import error, request, robotparser
from urllib.parse import quote, unquote, urljoin, urlsplit
from xml.etree import ElementTree

PRODUCTION = "https://www.aaronguo.com"

ACTIONS = {  # stable issue id -> what to fix
    "legacy-url": "Restore the original indexable URL or a permanent HTTP redirect to the matching canonical page.",
    "entry-unreadable": "Serve this entry point with status 200, its proper content type and valid content.",
    "sitemap-origin": "Use the portfolio’s production HTTPS origin in the sitemap and canonical links.",
    "sitemap-image-url": "Decode HTML query separators in image locations before the sitemap XML is serialized.",
    "search-bot-blocked": "Allow the named search crawler to read this public URL in robots.txt.",
    "snippets-blocked": "Review the snippet directive for this public page if it should be eligible for search excerpts.",
    "setup": "Check that the target serves its sitemap index and language sitemaps, then rerun.",
    "transport-error": "The server did not answer; make sure it is running and rerun (raise --timeout if it is slow).",
    "crawl-limit": "More pages than --max-pages were discovered; raise the limit so the whole site is audited.",
    "robots-sitemap-missing": "Add a 'Sitemap:' line to robots.txt pointing at the public /sitemap_index.xml.",
    "robots-disallows-sitemap-url": "Remove the Disallow rule covering this URL or take the URL out of the sitemap.",
    "sitemap-broken": "Remove this URL from the sitemap or restore the page (it must be a 200 page on the public origin).",
    "sitemap-redirect": "List the redirect's destination in the sitemap, not the alias.",
    "sitemap-noindex": "Exclude this noindex page from the sitemap, or drop the noindex if it should rank.",
    "sitemap-not-canonical": "List only canonical URLs: fix the page's canonical or exclude this URL from the sitemap.",
    "sitemap-alternates-mismatch": "Make the sitemap's hreflang alternates match the page's own <link rel=alternate>.",
    "sitemap-page-unlinked": "Link this page from another page so crawlers can reach it without the sitemap.",
    "sitemap-page-not-in-catalog": "Publish this entry in the content catalog, or exclude the page if it is not a public record.",
    "indexable-not-in-sitemap": "Add this page to the sitemap, or mark it noindex / canonicalise it if it should not rank.",
    "page-not-html": "Serve this page as text/html.",
    "title-missing": "Give the page a non-empty <title>.",
    "description-missing": "Give the page a meta description.",
    "canonical-missing": "Give the page exactly one absolute <link rel=canonical> on the public origin.",
    "canonical-target-broken": "Point the canonical at a page that returns 200, is indexable and is its own canonical.",
    "lang-mismatch": "Set <html lang> to the language of the hreflang code this page declares for itself.",
    "hreflang-no-self": "Add an hreflang alternate that points at the page itself.",
    "hreflang-target-broken": "Point this hreflang alternate at an indexable, canonical page on this site.",
    "hreflang-not-reciprocal": "Give this page the same hreflang alternates as the translation that links to it.",
    "og-image-missing": "Add an og:image so shared links and AI citations show a card.",
    "og-image-broken": "Make this og:image URL return 200 with an image/* content type and real image bytes.",
    "og-image-webp": "Replace this og:image with a JPG or a PNG of at most 600 KB. LinkedIn and Mastodon skip WebP link previews.",
    "og-image-too-large": "Replace this og:image with a JPG or a PNG of at most 600 KB so preview crawlers do not time out.",
    "catalog-target-broken": "Fix the catalog item's url: it must be a same-site page that returns 200 without redirecting.",
    "catalog-target-not-canonical": "Catalog the canonical, indexable URL of this page.",
    "catalog-target-not-in-sitemap": "Add the catalogued page to the sitemap (or remove the item from the catalog).",
    "catalog-anchor-missing": "Render an element with this id on the page, or fix the #fragment in the catalog.",
    "catalog-language-mismatch": "Catalog language, <html lang> and JSON-LD inLanguage must agree; fix whichever is wrong.",
    "citation-schema-missing": "Render JSON-LD on the page whose url equals the catalogued canonical URL, with a headline.",
    "citation-author-missing": "Add author.name to the page's JSON-LD.",
    "citation-date-mismatch": "Make JSON-LD datePublished agree with the catalog date.",
    "citation-date-not-rendered": "Show the published or updated date on the page in a <time datetime=...> element matching the record.",
    "citation-byline-not-rendered": "Show the author's name as a byline in the page's main content; the site header and footer do not count.",
    "rss-missing": "Advertise a feed for this language with <link rel=alternate type=application/rss+xml>.",
    "rss-self-link": "Set the feed's atom:link rel=self to its own public URL.",
    "rss-item-not-in-catalog": "Feed items must be entries of the same-language catalog; fix the link or the catalog.",
    "catalog-entry-not-in-rss": "Add this catalogued entry to the feed of its language.",
    "llms-link-broken": "Fix or remove this llms.txt link: it must return 200 without redirecting.",
    "llms-missing-entry": "Link this catalog or feed from /llms.txt.",
    "link-broken": "Fix or remove the links to this address (it does not return 200).",
    "link-nofollow": "Remove rel=nofollow from these first-party links so crawlers follow them.",
    "link-wrong-language": "Link to the translation in the page's own language.",
    "redirect-offsite": "This same-site address redirects to another site; link the destination directly or fix the redirect.",
}
MAGIC = (b"\xff\xd8", b"\x89PNG", b"GIF8", b"RIFF", b"<svg", b"<?xml")
SOCIAL_IMAGE_LIMIT = 600 * 1024


def social_image_issues(path, got):
    """Issue ids for an og:image that link-preview crawlers skip or time out on."""
    target = path.split("?", 1)[0].lower()
    webp = target.endswith(".webp") or got.ctype == "image/webp" or (
        len(got.body) >= 12 and got.body.startswith(b"RIFF") and got.body[8:12] == b"WEBP")
    size = got.length if isinstance(got.length, int) and got.length >= 0 else len(got.body)
    found = []
    if webp:
        found.append(("og-image-webp", "WebP og:image"))
    if size > SOCIAL_IMAGE_LIMIT:
        found.append(("og-image-too-large", f"{size} bytes is over 600 KB"))
    return found


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.lang = self.title = self.refresh = None
        self.meta, self.alternates, self.ids = {}, {}, set()
        self.canonicals, self.og_images, self.feeds, self.links, self.times, self.ld = [], [], [], [], [], []
        self.words, self._tag, self._buf = [], None, []
        self.main_words, self.mains, self._in_main = [], 0, 0
        self.feed(text)
        self.text = " ".join("".join(self.words).split())
        # Text inside <main>: where a byline belongs. The site header and footer repeat the name on every page.
        self.main_text = " ".join("".join(self.main_words).split())

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "").strip() for k, v in attrs}
        rel = a.get("rel", "").lower().split()
        if a.get("id"):
            self.ids.add(a["id"])
        if tag == "main":
            self.mains += 1
            self._in_main += 1
        if tag == "html":
            self.lang = a.get("lang")
        elif tag == "meta":
            key = (a.get("property") or a.get("name") or a.get("http-equiv") or "").lower()
            if key == "og:image":
                self.og_images.append(a.get("content", ""))
            elif key == "refresh":
                self.refresh = (re.search(r"url=(.+)", a.get("content", ""), re.I) or [None, ""])[1].strip("'\" ")
            elif key:
                self.meta.setdefault(key, a.get("content", ""))
        elif tag == "link" and "canonical" in rel:
            self.canonicals.append(a.get("href", ""))
        elif tag == "link" and "alternate" in rel and a.get("hreflang"):
            self.alternates[a["hreflang"]] = a.get("href", "")
        elif tag == "link" and "alternate" in rel and "rss" in a.get("type", ""):
            self.feeds.append(a.get("href", ""))
        elif tag == "a" and a.get("href"):
            self.links.append((a["href"], "nofollow" in rel))
        elif tag == "time":
            self.times.append(a.get("datetime", ""))
        if tag in ("title", "script", "style"):
            self._tag, self._buf = ("ld" if "ld+json" in a.get("type", "") else tag), []

    def handle_data(self, data):
        (self._buf if self._tag else self.words).append(data)
        if self._in_main and not self._tag:
            self.main_words.append(data)

    def handle_endtag(self, tag):
        if tag == "main" and self._in_main:
            self._in_main -= 1
        if self._tag and tag in ("title", "script", "style"):
            data = "".join(self._buf).strip()
            if self._tag == "title" and self.title is None:
                self.title = data
            elif self._tag == "ld":
                try:
                    node = json.loads(data)
                    self.ld += node.get("@graph", [node]) if isinstance(node, dict) else node
                except ValueError:
                    pass
            self._tag = None


def directives(raw, agent):
    """Unqualified directives apply to every bot; a qualified group lasts until the next one."""
    group = "*"
    for part in raw.lower().split(","):
        directive = part.strip()
        qualifier = re.match(r"^([\w*-]+):\s*(.*)$", directive)
        if qualifier and qualifier[1] not in {"max-snippet", "max-image-preview", "max-video-preview", "unavailable_after"}:
            group, directive = qualifier.groups()
        if group in {"*", agent}:
            yield re.sub(r"\s*:\s*", ":", directive)


class Got:
    def __init__(self, status, ctype="", body=b"", location=None, robots="", err="", length=None):
        self.status, self.ctype, self.body, self.location, self.err, self.length = status, ctype, body, location, err, length
        html = status == 200 and ctype == "text/html"
        self.page = Page(body.decode("utf-8", "replace")) if html else None
        self.header_robots = robots
        general = set(directives(robots, "*"))
        if html:
            general.update(directives(self.page.meta.get("robots", ""), "*"))
        self.noindex = bool({"noindex", "none"} & general)


class Site:
    """Fetch paths from the selected origin. Redirects are inspected before following them."""

    def __init__(self, base, timeout, expected_origin):
        u = urlsplit(base)
        host = u.hostname or ""
        local = u.scheme == "http" and (host == "localhost" or _loopback(host))
        if ((not local and base.rstrip("/") != PRODUCTION) or u.username or u.password
                or u.path not in {"", "/"} or u.query or u.fragment):
            raise ValueError("--base-url must be an HTTP loopback origin or " + PRODUCTION)
        self.base, self.timeout, self.cache = f"{u.scheme}://{u.netloc}", timeout, {}
        self.expected_origin = expected_origin.rstrip("/")
        self.public, self.origins = self.base, {self.base}
        no_redirect = type("NoRedirect", (request.HTTPRedirectHandler,), {"redirect_request": lambda *a, **k: None})
        self.opener = request.build_opener(no_redirect, request.ProxyHandler({}))

    def local(self, href, source="/"):
        """(path, fragment) for a URL on this site, else None."""
        u = urlsplit(urljoin(self.public + source, href.strip()))
        if f"{u.scheme}://{u.netloc}" not in self.origins:
            return None
        return (unquote(u.path) or "/") + ("?" + u.query if u.query else ""), unquote(u.fragment)

    def get(self, path):
        if path not in self.cache:
            self.cache[path] = self._fetch(path)
        return self.cache[path]

    def _fetch(self, path):
        part, _, query = path.partition("?")
        url, failure = self.base + quote(part, safe="/") + ("?" + quote(query, safe="=&%+,;:@/") if query else ""), ""
        for _ in range(2):
            try:
                try:
                    r = self.opener.open(url, timeout=self.timeout)
                except error.HTTPError as e:
                    r = e
                with r:
                    ctype = r.headers.get_content_type()
                    text = ctype.startswith("text/") or "json" in ctype or "xml" in ctype
                    try:
                        length = int(r.headers["Content-Length"])
                    except (KeyError, ValueError):
                        length = None
                    if text:
                        body = r.read(16 << 20)
                    else:
                        # Read a whole modest image so the server can finish. A larger
                        # declared size is already over the social-preview limit.
                        cap = 2 << 20
                        body = r.read(cap if length is None or length > cap else length)
                    return Got(r.status, ctype, body,
                               r.headers.get("Location") if 300 <= r.status < 400 else None,
                               r.headers.get("X-Robots-Tag", ""), length=length)
            except (OSError, http.client.HTTPException) as e:
                failure = type(e).__name__
        return Got(0, err=failure)

    def resolve(self, path):
        """Follow same-site HTTP and meta-refresh redirects: (final path, response or None if off-site, hops)."""
        for hops in range(6):
            got = self.get(path)
            target = got.location or (got.page.refresh if got.page else None)
            if not target or hops == 5:
                return path, got, hops
            nxt = self.local(target, path.partition("?")[0])
            if nxt is None:
                return path, None, hops + 1
            path = nxt[0]


def _loopback(host):
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


class Audit:
    def __init__(self, site, max_pages, workers):
        self.site, self.max_pages, self.pool = site, max_pages, ThreadPoolExecutor(workers)
        self.issues, self.metrics, self.fatal = {}, {}, False
        self.sitemap, self.primary, self.alias, self.noindex, self.crawled = {}, set(), {}, set(), []
        self.images, self.external_images = set(), set()

    def flag(self, issue, path, detail, fatal=False):
        self.fatal |= fatal
        self.issues.setdefault((issue, path), {"id": issue, "path": path, "detail": detail, "action": ACTIONS[issue]})

    def xml(self, path, issue):
        got = self.site.get(path)
        try:
            if got.status == 200 and "xml" in got.ctype:
                return ElementTree.fromstring(got.body)
        except ElementTree.ParseError:
            pass
        self.flag(issue, path, f"status {got.status}, content type {got.ctype or 'none'}, or invalid XML")

    def run(self, legacy=None):
        site, m = self.site, self.metrics
        index = self.xml("/sitemap_index.xml", "entry-unreadable")
        locs = [e.text or "" for e in index.findall("./{*}sitemap/{*}loc")] if index is not None else []
        if not locs:
            return self.flag("setup", "/sitemap_index.xml", "no readable sitemap index with child sitemaps", True)
        first = urlsplit(locs[0])
        site.public = f"{first.scheme}://{first.netloc}"
        if site.public != site.expected_origin:
            self.flag("sitemap-origin", "/sitemap_index.xml", f"expected {site.expected_origin}, found {site.public}")
        site.origins.add(site.public)
        m["sitemap_image_entries"] = 0
        for loc in locs:
            child = site.local(loc)
            urlset = self.xml(child[0], "entry-unreadable") if child else None
            if not child:
                self.flag("sitemap-broken", loc, "child sitemap is not on the public origin")
            if urlset is not None:
                images = [e.text or "" for e in urlset.findall("./{*}url/{*}image/{*}loc")]
                m["sitemap_image_entries"] += len(images)
                malformed = [u for u in images if re.search(r"&amp;[\w.-]+[=_]", u)]
                if malformed:
                    self.flag("sitemap-image-url", child[0], f"{len(malformed)} doubly escaped image entries, e.g. {malformed[0]}")
            for url in urlset.findall("./{*}url") if urlset is not None else []:
                page = site.local(url.findtext("{*}loc") or "")
                if not page:
                    self.flag("sitemap-broken", url.findtext("{*}loc") or "", f"listed in {child[0]} but not on the public origin")
                    continue
                alts = {e.get("hreflang"): site.local(e.get("href", "")) for e in url.findall("{*}link")}
                self.sitemap[page[0]] = {k: v and v[0] for k, v in alts.items() if k}
        if not self.sitemap:
            return self.flag("setup", "/sitemap_index.xml", "the sitemaps list no page of this site", True)
        llms = site.get("/llms.txt")
        llms_links = sorted(set(re.findall(r"\]\(([^)\s]+)\)", llms.body.decode("utf-8", "replace"))))
        self.crawl({"/", "/robots.txt", *self.sitemap} | {t[0] for t in map(site.local, llms_links) if t})
        langs = sorted({g.page.lang.split("-")[0] for g in map(site.get, self.crawled) if g.page and g.page.lang})
        catalogs = {lang: self.catalog(f"/content-index/{lang}.json", lang) for lang in langs}  # one per site language
        self.crawl({i["_path"] for c in catalogs.values() for i in c if i["_path"]})
        self.classify()
        if legacy:
            self.check_legacy(legacy)
        self.check_robots()
        self.check_sitemap()
        for path in sorted(self.primary):
            self.check_page(path, site.get(path).page)
        for lang, items in catalogs.items():
            self.check_catalog(lang, items)
        records = {i["_path"] for c in catalogs.values() for i in c}
        shelves = {i["_path"].rsplit("/", 1)[0] for c in catalogs.values() for i in c if i["_cite"] and i["_path"]}
        for path in sorted(set(self.sitemap) & self.primary - records):
            if path.rsplit("/", 1)[0] in shelves:
                self.flag("sitemap-page-not-in-catalog", path, "indexable sibling of catalogued records, absent from both catalogs")
        feeds = self.check_feeds(catalogs)
        if llms.status != 200 or not llms.ctype.startswith("text/"):
            self.flag("entry-unreadable", "/llms.txt", f"status {llms.status}, content type {llms.ctype or 'none'}")
        linked = set()
        for href in llms_links:
            target = site.local(href)
            final, got, hops = site.resolve(target[0]) if target else (href, None, 0)
            linked.add(final)
            if target and (got is None or got.status != 200 or hops):
                self.flag("llms-link-broken", target[0], f"status {got.status if got else 'off-site'} after {hops} redirect(s)")
        for path in sorted({f"/content-index/{lang}.json" for lang in langs} | set(feeds)):
            if llms.status == 200 and path not in linked:
                self.flag("llms-missing-entry", path, "not linked from /llms.txt")
        self.check_links()
        for path in self.crawled:
            if site.get(path).status == 0:
                self.flag("transport-error", path, site.get(path).err, True)
        m.update(pages_crawled=len(self.crawled), sitemap_files=len(locs), sitemap_urls=len(self.sitemap),
                 indexable_pages=len(self.primary), alias_pages=len(self.alias), noindex_pages=len(self.noindex),
                 catalog_items=sum(map(len, catalogs.values())), feeds=len(feeds), llms_links=len(llms_links),
                 hreflang_pages=sum(bool(site.get(p).page.alternates) for p in self.primary),
                 og_images_checked=len(self.images), og_images_external=len(self.external_images), addresses_fetched=len(site.cache))

    def crawl(self, seeds):
        seen, wave = set(self.crawled), sorted(seeds - set(self.crawled))
        while wave:
            if len(seen) + len(wave) > self.max_pages:
                self.flag("crawl-limit", "/", f"more than {self.max_pages} addresses discovered", True)
                break
            seen.update(wave)
            found = set()
            for path, got in zip(wave, self.pool.map(self.site.get, wave)):
                page = got.page
                refs = [got.location] if got.location else []
                if page:
                    refs += [h for h, _ in page.links] + page.canonicals + list(page.alternates.values()) + page.feeds
                    refs += [page.refresh] if page.refresh else []
                found.update(t[0] for t in (self.site.local(r, path.partition("?")[0]) for r in refs) if t)
            wave = sorted(found - seen)
        self.crawled = sorted(seen)

    def classify(self):
        """primary = indexable and its own canonical; alias = canonical elsewhere; noindex and redirects are exclusions."""
        for path in self.crawled:
            got = self.site.get(path)
            if not got.page or got.page.refresh:
                continue
            canon = [self.site.local(c, path) for c in got.page.canonicals]
            if got.noindex:
                self.noindex.add(path)
            elif len(canon) != 1 or canon[0] is None:
                self.flag("canonical-missing", path, f"canonical links: {sorted(got.page.canonicals) or 'none'}")
            elif canon[0][0] != path:
                self.alias[path] = canon[0][0]
            else:
                self.primary.add(path)
        for path, target in sorted(self.alias.items()):
            if target not in self.primary:
                self.flag("canonical-target-broken", path, f"canonical {target} is not an indexable canonical page")

    def check_robots(self):
        got = self.site.get("/robots.txt")
        if got.status != 200 or got.ctype != "text/plain":
            return self.flag("entry-unreadable", "/robots.txt", f"status {got.status}, content type {got.ctype or 'none'}")
        lines = got.body.decode("utf-8", "replace").splitlines()
        rules = robotparser.RobotFileParser()
        rules.parse(lines)
        if self.site.public + "/sitemap_index.xml" not in [l.partition(":")[2].strip() for l in lines if l.lower().startswith("sitemap:")]:
            self.flag("robots-sitemap-missing", "/robots.txt", f"no Sitemap: {self.site.public}/sitemap_index.xml line")
        for path in sorted(self.sitemap):
            url = self.site.public + quote(path, safe="/?=&")
            blocked = [bot for bot in ("Googlebot", "bingbot", "OAI-SearchBot", "PerplexityBot") if not rules.can_fetch(bot, url)]
            if blocked:
                self.flag("search-bot-blocked", path, "blocked in robots.txt for " + ", ".join(blocked))
            if not rules.can_fetch("*", url):
                self.flag("robots-disallows-sitemap-url", path, "robots.txt disallows this sitemap URL for all crawlers")

    def check_legacy(self, targets):
        direct = moved = 0
        for path, expected in targets.items():
            got = self.site.get(path)
            if expected in self.primary and expected in self.sitemap:
                if path == expected and got.status == 200:
                    direct += 1
                    continue
                if got.status in (301, 308) and self.site.local(got.location or "", path) == (expected, ""):
                    moved += 1
                    continue
            target = got.location or (got.page.refresh if got.page else None)
            self.flag("legacy-url", path, f"HTTP {got.status}; destination {target or path}; expected indexable {expected}.")
        self.metrics.update(legacy_urls=len(targets), legacy_direct=direct, legacy_permanent_redirects=moved)

    def check_sitemap(self):
        for path, alts in sorted(self.sitemap.items()):
            final, got, hops = self.site.resolve(path)
            page = self.site.get(path).page
            if got is None or got.status != 200:
                self.flag("sitemap-broken", path, f"status {got.status if got else 'off-site redirect'}")
            elif hops:
                self.flag("sitemap-redirect", path, f"redirects to {final}")
            elif not page:
                self.flag("page-not-html", path, f"content type {got.ctype}")
            elif path in self.noindex:
                self.flag("sitemap-noindex", path, "page is marked noindex")
            elif path in self.alias:
                self.flag("sitemap-not-canonical", path, f"page canonical is {self.alias[path]}")
            elif alts and path in self.primary and alts != {k: v and v[0] for k, v in self.alternates(path).items()}:
                self.flag("sitemap-alternates-mismatch", path, f"sitemap lists {json.dumps(alts, sort_keys=True)}")
        for path in sorted(self.primary - set(self.sitemap)):
            self.flag("indexable-not-in-sitemap", path, "returns 200, indexable, self-canonical, reachable by links, not in any sitemap")

    def alternates(self, path):
        return {code: self.site.local(href, path) for code, href in self.site.get(path).page.alternates.items()}

    def check_page(self, path, page):
        google = set(directives(self.site.get(path).header_robots, "googlebot"))
        google.update(directives(page.meta.get("robots", ""), "googlebot"))
        google.update(directives(page.meta.get("googlebot", ""), "googlebot"))
        if {"nosnippet", "max-snippet:0", "noindex", "none"} & google:
            self.flag("snippets-blocked", path, "Google Search excerpt restricted by " + ", ".join(sorted(google)))
        if not page.title:
            self.flag("title-missing", path, "empty or missing <title>")
        if not page.meta.get("description"):
            self.flag("description-missing", path, "empty or missing meta description")
        alts = self.alternates(path)
        own = [code for code, t in alts.items() if t and t[0] == path and code != "x-default"]
        if not page.lang or (own and page.lang.split("-")[0] not in {c.split("-")[0] for c in own}):
            self.flag("lang-mismatch", path, f"<html lang={page.lang}>; the page is its own {'/'.join(sorted(own)) or 'no'} alternate")
        if alts and not own:
            self.flag("hreflang-no-self", path, f"alternates {sorted(alts)} do not include this page")
        for code, target in sorted(alts.items()):
            if target is None or target[0] not in self.primary:
                self.flag("hreflang-target-broken", path, f"{code} -> {page.alternates[code]} is not an indexable canonical page of this site")
            elif target[0] != path and self.alternates(target[0]) != alts:
                diff = sorted(k for k in set(alts) | set(self.alternates(target[0])) if alts.get(k) != self.alternates(target[0]).get(k))
                self.flag("hreflang-not-reciprocal", target[0], f"{path} names this page as {code}, but its alternates differ for {', '.join(diff)}")
        if not page.og_images:
            self.flag("og-image-missing", path, "no og:image meta tag")
        for src in page.og_images:
            image = self.site.local(src, path)
            if image is None:
                self.external_images.add(src)
                continue
            got = self.site.get(image[0])
            self.images.add(image[0])
            if got.status != 200 or not got.ctype.startswith("image/") or not (got.body.startswith(MAGIC) or b"ftyp" in got.body[:12]):
                self.flag("og-image-broken", image[0], f"status {got.status}, content type {got.ctype or 'none'}; first used by {path}")
            else:
                for issue, detail in social_image_issues(image[0], got):
                    self.flag(issue, image[0], f"{detail}; first used by {path}")

    def catalog(self, path, lang):
        got = self.site.get(path)
        try:
            data = json.loads(got.body) if got.status == 200 and "json" in got.ctype else None
            items = [dict(i) for i in data["items"]]
            assert data["language"] == lang and all(isinstance(i.get("url"), str) for i in items)
        except (ValueError, KeyError, TypeError, AssertionError, AttributeError):
            self.flag("entry-unreadable", path, f"status {got.status}, content type {got.ctype or 'none'}, or not a {lang} catalog")
            return []
        for item in items:
            item["_path"], item["_frag"] = self.site.local(item["url"]) or ("", "")
            item["_cite"] = not item["_frag"] and item.get("kind") != "project"  # project anchors share a page
        return items

    def check_catalog(self, lang, items):
        for item in sorted(items, key=lambda i: i["url"]):
            path, key = item["_path"], item["_path"] + ("#" + item["_frag"] if item["_frag"] else "")
            final, got, hops = self.site.resolve(path) if path else ("", None, 0)
            if got is None or got.status != 200 or hops or not got.page:
                self.flag("catalog-target-broken", key or item["url"], f"{lang} catalog {item.get('kind')} '{item.get('title')}': "
                          f"status {got.status if got else 'off-site'} after {hops} redirect(s)")
                continue
            page = got.page
            if path not in self.primary:
                self.flag("catalog-target-not-canonical", key, f"{lang} catalog item; page is noindex or canonical elsewhere ({self.alias.get(path, 'noindex or no canonical')})")
            elif path not in self.sitemap:
                self.flag("catalog-target-not-in-sitemap", key, f"{lang} catalog {item.get('kind')} page is missing from every sitemap")
            if item["_frag"] and item["_frag"] not in page.ids:
                self.flag("catalog-anchor-missing", key, f"no element with id '{item['_frag']}' on {path}")
            if (page.lang or "").split("-")[0] != lang:
                self.flag("catalog-language-mismatch", key, f"{lang} catalog item, but the page is <html lang={page.lang}>")
            if not item["_cite"]:
                continue
            self.metrics["citation_pages"] = self.metrics.get("citation_pages", 0) + 1
            node = next((n for n in page.ld if isinstance(n, dict) and n.get("url") == item["url"] and n.get("headline")), None)
            date = item.get("date") or ""
            dates = {date, *(str((node or {}).get(k, ""))[:10] for k in ("datePublished", "dateModified"))} - {""}
            if node is None:
                self.flag("citation-schema-missing", key, f"no JSON-LD with url {item['url']} and a headline")
            else:
                people = node.get("author") if isinstance(node.get("author"), list) else [node.get("author")]
                author = next((p.get("name") for p in people if isinstance(p, dict) and p.get("name")), "")
                if not author:
                    self.flag("citation-author-missing", key, "JSON-LD has no author.name")
                elif author not in (page.main_text if page.mains else page.text):
                    where = "inside <main>" if page.mains else "in the page text"
                    self.flag("citation-byline-not-rendered", key, f"'{author}' does not appear {where}")
                if date and not str(node.get("datePublished", "")).startswith(date):
                    self.flag("citation-date-mismatch", key, f"catalog {date}, JSON-LD datePublished {node.get('datePublished')}")
                if str(node.get("inLanguage", "")).split("-")[0] != lang:
                    self.flag("catalog-language-mismatch", key, f"{lang} catalog item, but JSON-LD inLanguage is {node.get('inLanguage')}")
            if dates and not any(t[:10] in dates for t in page.times):
                self.flag("citation-date-not-rendered", key, f"no <time datetime> equal to {' or '.join(sorted(dates))}")

    def check_feeds(self, catalogs):
        feeds = {}
        for path in self.crawled:
            page = self.site.get(path).page
            feeds.update({t[0]: None for t in (self.site.local(h, path) for h in (page.feeds if page else [])) if t})
        for path in sorted(feeds):
            root = self.xml(path, "entry-unreadable")
            channel = root.find("channel") if root is not None else None
            if channel is None:
                continue
            lang = feeds[path] = (channel.findtext("language") or "").split("-")[0]
            own = [self.site.local(e.get("href", "")) for e in channel.findall("{http://www.w3.org/2005/Atom}link") if e.get("rel") == "self"]
            if own != [(path, "")]:
                self.flag("rss-self-link", path, "atom:link rel=self is missing or is not this feed's public URL")
            by_url = {i["url"]: i for i in catalogs.get(lang, [])}
            links = {(i.findtext("link") or "").strip() for i in channel.findall("item")}
            self.metrics["rss_items"] = self.metrics.get("rss_items", 0) + len(links)
            for link in sorted(links - set(by_url)):
                self.flag("rss-item-not-in-catalog", (self.site.local(link) or (link,))[0], f"{path} item is not in the {lang or 'unknown'} catalog")
            kinds = {by_url[l].get("kind") for l in links & set(by_url)}
            for url in sorted(u for u, i in by_url.items() if i.get("kind") in kinds and u not in links):
                self.flag("catalog-entry-not-in-rss", by_url[url]["_path"], f"{by_url[url].get('kind')} in the {lang} catalog but not in {path}")
        for lang in sorted(set(catalogs) - set(feeds.values())):
            self.flag("rss-missing", f"/content-index/{lang}.json", f"no advertised RSS feed declares <language>{lang}</language>")
        return feeds

    def check_links(self):
        broken, nofollow, inbound, count = {}, {}, set(), 0
        for src in self.crawled:
            page = self.site.get(src).page
            mine = {t[0] for t in self.alternates(src).values() if t} if page else set()
            wrong = set()
            for href, nf in page.links if page and not page.refresh else []:
                target = self.site.local(href, src.partition("?")[0])
                if target is None:
                    continue
                count += 1
                final, got, _ = self.site.resolve(target[0])
                if got is None:
                    self.flag("redirect-offsite", target[0], f"linked from {src}; redirects away from this site")
                elif got.status != 200:
                    broken.setdefault(target[0], set()).add(src)
                else:
                    inbound.update({final, target[0]} - {src})
                    if nf:
                        nofollow.setdefault(src, set()).add(target[0])
                    local = self.alternates(final).get(page.lang) if final in self.primary and src in self.primary else None
                    theirs = {t[0] for t in self.alternates(final).values() if t} if local else set()
                    if local and local[0] != final and final not in mine and src not in theirs:  # not a language switch
                        wrong.add(f"{final} (use {local[0]})")
            if wrong:
                self.flag("link-wrong-language", src, f"{page.lang} page links to other-language pages: {'; '.join(sorted(wrong)[:5])}")
        for target, sources in sorted(broken.items()):
            got = self.site.resolve(target)[1]
            self.flag("link-broken", target, f"status {got.status}; linked from {len(sources)} page(s), e.g. {', '.join(sorted(sources)[:3])}")
        for src, targets in sorted(nofollow.items()):
            self.flag("link-nofollow", src, f"rel=nofollow on first-party links: {', '.join(sorted(targets)[:5])}")
        for path in sorted(set(self.sitemap) & self.primary - inbound):
            self.flag("sitemap-page-unlinked", path, "no other crawled page links to this sitemap URL")
        self.metrics["internal_links"] = count


def main(argv=None):
    args = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    args.add_argument("--base-url", required=True, help="loopback preview or the official production site")
    args.add_argument("--public-origin", default=PRODUCTION, help="Expected public canonical origin")
    args.add_argument("--preserve-urls", type=Path, help="Private JSON map of historic paths to their expected canonical paths")
    args.add_argument("--timeout", type=float, default=30, help="seconds per request")
    args.add_argument("--max-pages", type=int, default=20000, help="stop (exit 2) beyond this many addresses")
    args.add_argument("--workers", type=int, default=6)
    opts = args.parse_args(argv)
    try:
        audit = Audit(Site(opts.base_url, opts.timeout, opts.public_origin), opts.max_pages, opts.workers)
        legacy = json.loads(opts.preserve_urls.read_text()) if opts.preserve_urls else None
        if opts.preserve_urls and (not isinstance(legacy, dict) or not legacy or
                not all(isinstance(p, str) and p.startswith("/") and not p.startswith("//")
                        and not any(c in p for c in "?#") for pair in legacy.items() for p in pair)):
            raise ValueError("--preserve-urls requires a nonempty map of site-relative paths")
    except (OSError, ValueError) as e:
        args.error(str(e))  # exits 2
    audit.run(legacy)
    issues = [audit.issues[k] for k in sorted(audit.issues)]
    report = {"version": 1, "metrics": dict(sorted({**audit.metrics, "issues": len(issues)}.items())), "issues": issues}
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 2 if audit.fatal else 1 if issues else 0


if __name__ == "__main__":
    sys.exit(main())
