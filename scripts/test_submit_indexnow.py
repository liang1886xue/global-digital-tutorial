import unittest
from unittest.mock import patch, MagicMock
from pathlib import Path
import tempfile
import urllib.error
from email.message import Message
import submit_indexnow as app

URL = app.ORIGIN + "/articles/test/"
PAGE = """<!doctype html><html><head><title>教程</title><meta name="description" content="说明"><meta name="robots" content="index,follow"><link rel="canonical" href="https://misheng88.cn/articles/test/"><script type="application/ld+json">{"name":"教程","@type":"Article"}</script></head><body><main><h1>教程</h1><p>新版操作步骤</p><a href="/articles/">相关教程</a></main><script src="/assets/tawk.js?v=new"></script></body></html>"""

class PublicationTests(unittest.TestCase):
    def test_article_edit_with_unchanged_sitemap_notifies_only_after_publication(self):
        """A body-only edit must be submitted once, even without a lastmod change."""
        other = app.ORIGIN + "/articles/unchanged/"
        xml = "<urlset>" + "".join(
            f"<url><loc>{u}</loc></url>" for u in (URL, other)
        ) + "</urlset>"
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            article = root / app.public_to_repo(URL)
            article.parent.mkdir(parents=True)
            article.write_text(PAGE, encoding="utf-8")
            (root / "sitemap.xml").write_text(xml, encoding="utf-8")
            (root / (app.KEY + ".txt")).write_text(app.KEY, encoding="utf-8")

            def git(*args):
                return {"rev-parse": "base", "show": xml, "diff": app.public_to_repo(URL)}[args[0]]

            live = {app.KEY_URL: app.KEY, app.ORIGIN + "/sitemap.xml": xml, URL: PAGE}
            with (
                patch("sys.argv", ["submit_indexnow.py", "--base", "base", "--tries", "1"]),
                patch.object(app, "ROOT", root),
                patch.object(app, "git", side_effect=git),
                patch.object(app.time, "sleep"),
                patch.object(app, "fetch", side_effect=lambda url, **kw: live[url]),
                patch.object(app, "notify") as notify,
            ):
                live[URL] = PAGE.replace("新版操作步骤", "旧版操作步骤")
                with self.assertRaises(RuntimeError):
                    app.main()
                notify.assert_not_called()
                live[URL] = PAGE
                app.main()
                notify.assert_called_once_with([URL])

    def digest(self, page):
        return app.page_evidence(URL, page).digest()

    def test_injected_cdn_scripts_and_whitespace_do_not_change_evidence(self):
        modified = PAGE.replace("</body>", '<script src="/cdn-cgi/scripts/example.js"></script><script src="https://static.cloudflareinsights.com/beacon.js"></script></body>').replace("<h1>教程</h1>", "<h1>  教程  </h1>").replace('{"name":"教程","@type":"Article"}', '{ "@type": "Article", "name": "教程" }')
        self.assertEqual(self.digest(PAGE), self.digest(modified))

    def test_detects_stale_body_metadata_links_and_local_script(self):
        for old,new in [("新版操作步骤","旧版操作步骤"),('content="说明"','content="旧摘要"'),('href="/articles/"','href="/wrong/"'),("v=new","v=old"),('"name":"教程"','"name":"旧教程"')]:
            with self.subTest(old=old):
                self.assertNotEqual(self.digest(PAGE), self.digest(PAGE.replace(old,new)))

    def test_small_and_bulk_sample(self):
        urls = [app.ORIGIN + f"/{i:03d}/" for i in range(157)]
        self.assertEqual(app.verification_sample(urls[:4]), urls[:4])
        sample = app.verification_sample(urls)
        self.assertEqual(len(sample),8)
        self.assertEqual((sample[0],sample[-1]),(urls[0],urls[-1]))

    def test_unchanged_sitemap_does_not_allow_stale_article(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / app.public_to_repo(URL)
            path.parent.mkdir(parents=True)
            path.write_text(PAGE, encoding="utf-8")
            xml = '<urlset><url><loc>' + URL + '</loc></url></urlset>'
            expected = app.sitemap_entries(xml)
            def response(url, **kwargs):
                if url == app.KEY_URL: return app.KEY
                if url.endswith("sitemap.xml"): return xml
                return PAGE.replace("新版操作步骤","旧版操作步骤")
            with patch.object(app, "ROOT", Path(directory)), patch.object(app, "fetch", side_effect=response):
                with self.assertRaises(RuntimeError):
                    app.wait_for_publication(expected,[URL],1)
            def fresh(url, **kwargs):
                if url == app.KEY_URL: return app.KEY
                if url.endswith("sitemap.xml"): return xml
                return PAGE
            with patch.object(app, "ROOT", Path(directory)), patch.object(app, "fetch", side_effect=fresh):
                app.wait_for_publication(expected,[URL],1)

    def test_fetch_rejects_redirect_exclusion_and_non_html(self):
        for final, status, robots, content_type in [
            (URL + "index.html", 200, "", "text/html"),
            (URL, 203, "", "text/html"),
            (URL, 200, "googlebot: noindex", "text/html"),
            (URL, 200, "none", "text/html"),
            (URL, 200, "", "text/plain"),
        ]:
            with self.subTest(final=final, status=status, robots=robots, content_type=content_type):
                response = MagicMock()
                response.status = status
                response.geturl.return_value = final
                response.headers = Message()
                response.headers["Content-Type"] = content_type
                if robots:
                    response.headers["X-Robots-Tag"] = robots
                response.__enter__.return_value = response
                with patch.object(app.urllib.request, "urlopen", return_value=response):
                    with self.assertRaises(ValueError):
                        app.fetch(URL, require_indexable=True)

    def test_fetch_accepts_indexable_canonical_html(self):
        response = MagicMock()
        response.status = 200
        response.geturl.return_value = URL
        response.headers = Message()
        response.headers["Content-Type"] = "text/html; charset=utf-8"
        response.headers["X-Robots-Tag"] = "index, follow"
        response.read.return_value = PAGE.encode("utf-8")
        response.__enter__.return_value = response
        with patch.object(app.urllib.request, "urlopen", return_value=response):
            self.assertEqual(app.fetch(URL, require_indexable=True), PAGE)

    def test_removed_url_must_be_gone_or_nonindexable(self):
        with patch.object(app,"fetch",side_effect=urllib.error.HTTPError(URL,404,"Not Found",{},None)):
            self.assertIsNone(app.verify_changed_page(URL,{}))
        with patch.object(app,"fetch",return_value=PAGE):
            self.assertIsNotNone(app.verify_changed_page(URL,{}))
        with patch.object(app,"fetch",return_value=PAGE.replace("index,follow","noindex, follow")):
            self.assertIsNone(app.verify_changed_page(URL,{}))

if __name__ == "__main__":
    unittest.main()
