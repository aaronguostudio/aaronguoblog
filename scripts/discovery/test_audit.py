"""Runs the auditor against a small bilingual fixture site: python3 -m unittest scripts/discovery/test_audit.py"""
import contextlib, io, json, sys, tempfile, threading, unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import audit  # noqa: E402

WEB = "https://example.test"
PNG = b"\x89PNG\r\n\x1a\n" + b"\0" * 16


def page(path, lang, other, body="", ld=""):
    en, zh = (path, other) if lang == "en" else (other, path)
    return f"""<html lang="{lang}"><head><title>{path}</title><meta name="description" content="d">
<link rel="canonical" href="{WEB}{path}"><meta property="og:image" content="{WEB}/og.png">
<link rel="alternate" hreflang="en" href="{WEB}{en}"><link rel="alternate" hreflang="zh" href="{WEB}{zh}">
<link rel="alternate" hreflang="x-default" href="{WEB}{en}">
<link rel="alternate" type="application/rss+xml" href="{'/zh' if lang == 'zh' else ''}/rss.xml">
<script type="application/ld+json">{ld}</script></head><body>Ada <a href="{other}">switch</a>{body}</body></html>"""


def article(path, lang, other):
    ld = {"@type": "BlogPosting", "url": WEB + path, "headline": "A", "datePublished": "2026-01-02",
          "inLanguage": lang, "author": {"@type": "Person", "name": "Ada"}}
    return page(path, lang, other, '<time datetime="2026-01-02">Jan 2</time>', json.dumps(ld))


def fixture():
    def urlset(*paths):
        return "<urlset>" + "".join(f"<url><loc>{WEB}{p}</loc><image:image xmlns:image='i'><image:loc>{WEB}/og.png"
                                    f"</image:loc></image:image></url>" for p in paths) + "</urlset>"

    def catalog(lang, path):
        item = {"kind": "article", "title": "A", "description": "d", "url": WEB + path, "date": "2026-01-02"}
        return json.dumps({"version": 1, "language": lang, "items": [item]})

    def rss(lang, self_path, path):
        return (f'<rss xmlns:atom="http://www.w3.org/2005/Atom"><channel><language>{lang}</language><atom:link rel="self" '
                f'href="{WEB}{self_path}"/><item><link>{WEB}{path}</link></item></channel></rss>')

    return {
        "/robots.txt": ("text/plain", f"User-agent: *\nDisallow:\nSitemap: {WEB}/sitemap_index.xml\n"),
        "/sitemap_index.xml": ("text/xml", f"<sitemapindex><sitemap><loc>{WEB}/s/en.xml</loc></sitemap>"
                                           f"<sitemap><loc>{WEB}/s/zh.xml</loc></sitemap></sitemapindex>"),
        "/s/en.xml": ("text/xml", urlset("/", "/posts/a")),
        "/s/zh.xml": ("text/xml", urlset("/zh", "/zh/posts/a")),
        "/llms.txt": ("text/plain", "[en](/content-index/en.json) [zh](/content-index/zh.json) [f](/rss.xml) [g](/zh/rss.xml)"),
        "/content-index/en.json": ("application/json", catalog("en", "/posts/a")),
        "/content-index/zh.json": ("application/json", catalog("zh", "/zh/posts/a")),
        "/rss.xml": ("application/rss+xml", rss("en", "/rss.xml", "/posts/a")),
        "/zh/rss.xml": ("application/rss+xml", rss("zh", "/zh/rss.xml", "/zh/posts/a")),
        "/og.png": ("image/png", PNG),
        "/": ("text/html", page("/", "en", "/zh", '<a href="/posts/a">a</a>')),
        "/zh": ("text/html", page("/zh", "zh", "/", '<a href="/zh/posts/a">a</a>')),
        "/posts/a": ("text/html", article("/posts/a", "en", "/zh/posts/a")),
        "/zh/posts/a": ("text/html", article("/zh/posts/a", "zh", "/posts/a")),
    }


def run(files, expected_origin=WEB, legacy=None):
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            ctype, body = files.get(self.path, ("text/html", None))
            data = body.encode() if isinstance(body, str) else body or b"missing"
            redirect = isinstance(ctype, int)
            self.send_response(ctype if redirect else 200 if body is not None else 404)
            if redirect:
                self.send_header("Location", body)
                ctype = "text/html"
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def log_message(self, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    out = io.StringIO()
    try:
        with contextlib.redirect_stdout(out), tempfile.TemporaryDirectory() as folder:
            args = ["--base-url", f"http://127.0.0.1:{server.server_address[1]}", "--timeout", "5", "--public-origin", expected_origin]
            if legacy is not None:
                manifest = Path(folder) / "legacy.json"
                manifest.write_text(json.dumps(legacy))
                args += ["--preserve-urls", str(manifest)]
            code = audit.main(args)
    finally:
        server.shutdown()
        server.server_close()
    report = json.loads(out.getvalue())
    return code, {(i["id"], i["path"]) for i in report["issues"]}, report


def edit(path, old, new=""):
    files = fixture()
    ctype, body = files[path]
    assert old in body, old
    files[path] = (ctype, body.replace(old, new))
    return files


class AuditTest(unittest.TestCase):
    def test_sitemap_image_queries_are_escaped_exactly_once(self):
        files = fixture()
        sitemap = next(path for path, (_, data) in files.items() if path.endswith(".xml") and "<image:loc>" in str(data))
        ctype, xml = files[sitemap]
        def check(query):
            files[sitemap] = (ctype, xml.replace("/og.png</image:loc>", f"/og.png?w=300{query}q=80</image:loc>"))
            return run(files)[1]
        self.assertIn(("sitemap-image-url", sitemap), check("&amp;amp;"))
        self.assertNotIn(("sitemap-image-url", sitemap), check("&amp;"))

    def test_real_domain_and_loopback_are_the_only_audit_targets(self):
        official = "https://www.aaronguo.com"
        self.assertEqual(audit.Site(official, 5, official).base, official)
        for other in ["http://www.aaronguo.com", "https://www.aaronguo.com.example.org",
                      "https://user@www.aaronguo.com", "https://www.aaronguo.com:1234", "https://example.org"]:
            with self.subTest(other=other), self.assertRaises(ValueError):
                audit.Site(other, 5, other)

    def test_preserve_old_destinations_and_accept_only_permanent_server_moves(self):
        files = fixture()
        files["/old"] = (301, "/posts/a")
        files["/soft"] = ("text/html", '<meta http-equiv="refresh" content="0;url=/posts/a">')
        files["/temporary"] = (302, "/posts/a")
        files["/wrong"] = (308, "/")
        legacy = {p: "/posts/a" for p in ("/posts/a", "/old", "/soft", "/temporary", "/wrong", "/gone")}
        code, issues, report = run(files, legacy=legacy)
        self.assertEqual(code, 1)
        self.assertEqual(issues, {("legacy-url", p) for p in ("/soft", "/temporary", "/wrong", "/gone")})
        self.assertEqual(report["metrics"]["legacy_direct"], 1)
        self.assertEqual(report["metrics"]["legacy_permanent_redirects"], 1)

    def test_consistent_preview_domain_is_still_the_wrong_canonical_origin(self):
        _, issues, _ = run(fixture(), expected_origin="https://public.example")
        self.assertIn(("sitemap-origin", "/sitemap_index.xml"), issues)

    def test_ai_search_bot_can_be_blocked_even_when_everyone_else_is_allowed(self):
        files = fixture()
        ctype, old = files["/robots.txt"]
        files["/robots.txt"] = (ctype, "User-agent: OAI-SearchBot\nDisallow: /posts/\n\n" + old)
        _, issues, _ = run(files)
        self.assertIn(("search-bot-blocked", "/posts/a"), issues)

    def test_snippet_eligibility_is_checked_on_the_article(self):
        _, issues, _ = run(edit("/posts/a", "</head>", '<meta name="googlebot" content="max-snippet:0"></head>'))
        self.assertIn(("snippets-blocked", "/posts/a"), issues)

    def test_healthy_site_is_clean(self):
        code, issues, report = run(fixture())
        self.assertEqual((code, issues), (0, set()))
        self.assertEqual((report["version"], report["metrics"]["sitemap_urls"], report["metrics"]["citation_pages"]), (1, 4, 2))

    def test_catalogued_article_without_canonical_is_named(self):
        code, issues, _ = run(edit("/posts/a", f'<link rel="canonical" href="{WEB}/posts/a">'))
        self.assertEqual(code, 1)
        self.assertIn(("canonical-missing", "/posts/a"), issues)
        self.assertIn(("catalog-target-not-canonical", "/posts/a"), issues)

    def test_one_sided_hreflang_names_the_page_missing_the_return_link(self):
        _, issues, _ = run(edit("/posts/a", f'<link rel="alternate" hreflang="zh" href="{WEB}/zh/posts/a">'))
        self.assertEqual(issues, {("hreflang-not-reciprocal", "/posts/a")})

    def test_citation_needs_matching_date_and_author(self):
        _, issues, _ = run(edit("/posts/a", '"datePublished": "2026-01-02"', '"datePublished": "2025-12-31"'))
        self.assertEqual(issues, {("citation-date-mismatch", "/posts/a")})
        _, issues, _ = run(edit("/posts/a", '"author": {"@type": "Person", "name": "Ada"}', '"author": {}'))
        self.assertEqual(issues, {("citation-author-missing", "/posts/a")})

    def test_byline_must_be_in_the_main_content_when_the_page_has_one(self):
        # A name in the site header or footer is not a byline once the page marks up its main content.
        chrome_only = edit("/posts/a", '<time datetime="2026-01-02">Jan 2</time>',
                           '<main><article><time datetime="2026-01-02">Jan 2</time></article></main>')
        self.assertEqual(run(chrome_only)[1], {("citation-byline-not-rendered", "/posts/a")})
        byline = edit("/posts/a", '<time datetime="2026-01-02">Jan 2</time>',
                      '<main><article><p>Ada</p><time datetime="2026-01-02">Jan 2</time></article></main>')
        self.assertEqual(run(byline)[1], set())
        # A byline beside a nested reader <article> (one quoted item) still belongs to the page.
        beside_reader = edit("/posts/a", '<time datetime="2026-01-02">Jan 2</time>',
                             '<main><p>Ada</p><time datetime="2026-01-02">Jan 2</time><article>A pick</article></main>')
        self.assertEqual(run(beside_reader)[1], set())

    def test_omitted_indexable_sibling_differs_from_broken_catalog_target(self):
        files = edit("/", '<a href="/posts/a">a</a>', '<a href="/posts/a">a</a><a href="/posts/b">b</a>')
        files["/posts/b"] = ("text/html", page("/posts/b", "en", "/posts/b").replace('hreflang="zh"', 'hreflang="en-GB"'))
        self.assertEqual(run(files)[1], {("indexable-not-in-sitemap", "/posts/b")})
        _, issues, _ = run(edit("/content-index/en.json", f"{WEB}/posts/a", f"{WEB}/posts/gone"))
        self.assertIn(("catalog-target-broken", "/posts/gone"), issues)
        self.assertNotIn(("indexable-not-in-sitemap", "/posts/a"), issues)

    def test_webp_og_image_is_rejected(self):
        webp = b"RIFF\x18\x00\x00\x00WEBP" + b"\0" * 16
        files = fixture()
        files["/cover.webp"] = ("image/webp", webp)
        ctype, body = files["/posts/a"]
        files["/posts/a"] = (ctype, body.replace(f'content="{WEB}/og.png"', f'content="{WEB}/cover.webp"'))
        _, issues, _ = run(files)
        self.assertIn(("og-image-webp", "/cover.webp"), issues)

    def test_og_image_over_600kb_is_rejected(self):
        big = b"\xff\xd8" + b"\0" * (600 * 1024)
        files = fixture()
        files["/big.jpg"] = ("image/jpeg", big)
        ctype, body = files["/posts/a"]
        files["/posts/a"] = (ctype, body.replace(f'content="{WEB}/og.png"', f'content="{WEB}/big.jpg"'))
        _, issues, _ = run(files)
        self.assertIn(("og-image-too-large", "/big.jpg"), issues)

    def test_small_jpeg_og_image_is_accepted(self):
        files = fixture()
        files["/small.jpg"] = ("image/jpeg", b"\xff\xd8" + b"\0" * 32)
        ctype, body = files["/posts/a"]
        files["/posts/a"] = (ctype, body.replace(f'content="{WEB}/og.png"', f'content="{WEB}/small.jpg"'))
        _, issues, _ = run(files)
        self.assertFalse({("og-image-webp", "/small.jpg"), ("og-image-too-large", "/small.jpg")} & issues)

    def test_unusable_base_exits_2(self):
        with self.assertRaises(SystemExit) as stop, contextlib.redirect_stderr(io.StringIO()):
            audit.main(["--base-url", "https://example.test"])
        self.assertEqual(stop.exception.code, 2)
        code, issues, _ = run({})
        self.assertEqual(code, 2)
        self.assertIn(("setup", "/sitemap_index.xml"), issues)


if __name__ == "__main__":
    unittest.main()
