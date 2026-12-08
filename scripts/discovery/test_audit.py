"""Runs the auditor against a small bilingual fixture site: python3 -m unittest scripts/discovery/test_audit.py"""
import contextlib, io, json, sys, threading, unittest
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


def run(files, expected_origin=WEB):
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            ctype, body = files.get(self.path, ("text/html", None))
            data = body.encode() if isinstance(body, str) else body or b"missing"
            self.send_response(200 if body is not None else 404)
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
        with contextlib.redirect_stdout(out):
            code = audit.main(["--base-url", f"http://127.0.0.1:{server.server_address[1]}", "--timeout", "5", "--public-origin", expected_origin])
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

    def test_omitted_indexable_sibling_differs_from_broken_catalog_target(self):
        files = edit("/", '<a href="/posts/a">a</a>', '<a href="/posts/a">a</a><a href="/posts/b">b</a>')
        files["/posts/b"] = ("text/html", page("/posts/b", "en", "/posts/b").replace('hreflang="zh"', 'hreflang="en-GB"'))
        self.assertEqual(run(files)[1], {("indexable-not-in-sitemap", "/posts/b")})
        _, issues, _ = run(edit("/content-index/en.json", f"{WEB}/posts/a", f"{WEB}/posts/gone"))
        self.assertIn(("catalog-target-broken", "/posts/gone"), issues)
        self.assertNotIn(("indexable-not-in-sitemap", "/posts/a"), issues)

    def test_unusable_base_exits_2(self):
        with self.assertRaises(SystemExit) as stop, contextlib.redirect_stderr(io.StringIO()):
            audit.main(["--base-url", "https://example.test"])
        self.assertEqual(stop.exception.code, 2)
        code, issues, _ = run({})
        self.assertEqual(code, 2)
        self.assertIn(("setup", "/sitemap_index.xml"), issues)


if __name__ == "__main__":
    unittest.main()
