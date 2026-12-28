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


class RecoveryTests(unittest.TestCase):
    def setUp(self):
        import indexnow_recovery as recovery
        self.r = recovery
        self.enterContext(patch.dict("os.environ", GITHUB_SHA="head",
            GITHUB_REF="refs/heads/main", GITHUB_RUN_ATTEMPT="1",
            GITHUB_REPOSITORY="owner/site", GITHUB_RUN_ID="123"))
        self.enterContext(patch.object(app.time, "sleep"))
        self.enterContext(patch.object(app, "ROOT", Path(self.enterContext(tempfile.TemporaryDirectory()))))
        (app.ROOT / (app.KEY + ".txt")).touch()
        self.xml = f"<urlset><url><loc>{URL}</loc></url></urlset>"
        self.git = self.enterContext(patch.object(app, "git", side_effect=self.history))
        self.wait = self.enterContext(patch.object(app, "wait_for_publication"))
        self.original = app.notify
        self.notify = self.enterContext(patch.object(app, "notify"))
        self.rows = []
        self.api = self.enterContext(patch.object(recovery, "api", side_effect=self.github))

    def history(self, op, *args):
        return {"rev-parse": "head", "log": "install", "rev-list": "head\nfailed\ninstall",
                "show": self.xml, "diff": app.public_to_repo(URL)}[op]

    def github(self, path, data=None):
        if path == "git/ref/heads/main":
            return {"object": {"sha": "head"}}
        if data:
            self.rows.insert(0, dict(data, creator={"login": "github-actions[bot]"}))
            return self.rows[0]
        return self.rows if path.startswith("commits/head/") else []

    def test_preflight_failure_recovers_once(self):
        self.wait.side_effect = [RuntimeError("not live"), None]
        with self.assertRaises(RuntimeError):
            self.r.main()
        self.assertFalse(self.rows)
        self.r.main()
        self.r.main()
        self.notify.assert_called_once_with([URL])
        self.assertEqual([r["state"] for r in self.rows], ["success", "pending"])

    def test_pending_blocks_replay(self):
        self.notify.side_effect = TimeoutError()
        with self.assertRaises(TimeoutError):
            self.r.main()
        with self.assertRaisesRegex(RuntimeError, "uncertain"):
            self.r.main()
        self.notify.assert_called_once()

    def test_older_pending_blocks_new_push(self):
        self.api.side_effect = lambda p: [{"context": self.r.CONTEXT,
            "creator": {"login": "github-actions[bot]"}, "state": "pending"}] if "failed" in p else []
        with self.assertRaisesRegex(RuntimeError, "uncertain"):
            self.r.checkpoint("head")

    def test_activation_and_previous_success(self):
        self.assertEqual(self.r.checkpoint("head"), "install^")
        self.api.side_effect = lambda p: [{"context": self.r.CONTEXT,
            "creator": {"login": "github-actions[bot]"}, "state": "success"}] if "install" in p else []
        self.assertEqual(self.r.checkpoint("head"), "install")

    def test_empty_diff(self):
        with patch.object(self.r, "plan", return_value=({}, [])):
            self.r.main()
        self.notify.assert_not_called()
        self.assertEqual(self.rows[0]["state"], "success")

    def test_stale_head(self):
        with patch.object(self.r, "current", side_effect=[True, False]):
            self.r.main()
        self.notify.assert_not_called()
        self.assertFalse(self.rows)

    def test_history_unavailable(self):
        self.api.side_effect = OSError("403")
        with self.assertRaises(OSError):
            self.r.main()
        self.notify.assert_not_called()

    def test_http_202_and_200_do_not_retry(self):
        for status in (202, 200):
            self.rows.clear()
            response = MagicMock()
            response.__enter__.return_value.status = status
            with patch.object(app.urllib.request, "urlopen", return_value=response) as post:
                self.notify.side_effect = self.original
                self.r.main()
                self.r.main()
                post.assert_called_once()

    def test_http_429_stops(self):
        self.notify.side_effect = self.original
        with patch.object(app.urllib.request, "urlopen",
                          side_effect=urllib.error.HTTPError(URL, 429, "quota", {}, None)) as post:
            for _ in range(2):
                with self.assertRaises(RuntimeError):
                    self.r.main()
            post.assert_called_once()

    def test_large_batch_verified_in_groups_but_sent_once(self):
        urls = [URL + str(n) for n in range(10)]
        with patch.object(self.r, "plan", return_value=({}, urls)):
            self.r.main()
        self.assertEqual(self.wait.call_count, 2)
        self.notify.assert_called_once_with(urls)

    def test_history_and_batch_limits(self):
        self.api.side_effect = lambda path: [{}] * 100
        with self.assertRaises(RuntimeError):
            self.r.checkpoint("head")
        with patch.object(self.r, "current", return_value=True), patch.object(
                self.r, "checkpoint", return_value="base"), patch.object(
                self.r, "plan", return_value=({}, [URL] * 10001)):
            with self.assertRaises(RuntimeError):
                self.r.main()
        self.notify.assert_not_called()

    def test_refuse_rerun(self):
        with patch.dict("os.environ", GITHUB_RUN_ATTEMPT="2"):
            with self.assertRaises(RuntimeError):
                self.r.main()
        self.notify.assert_not_called()

    def test_sitemap_and_file_dedup_and_removal(self):
        old = {URL: "1", URL + "removed/": "1"}
        self.assertEqual(app.changed_urls(old, {URL: "2"}, {app.public_to_repo(URL)}),
                         [URL, URL + "removed/"])


    def test_marker_failure_before_post(self):
        with patch.object(self.r, "mark", side_effect=OSError("forbidden")):
            with self.assertRaises(OSError):
                self.r.main()
        self.notify.assert_not_called()

    def test_receipt_write_loss_holds(self):
        real = self.r.mark
        def write(head, state, count):
            if state == "success":
                raise OSError("receipt lost")
            real(head, state, count)
        with patch.object(self.r, "mark", side_effect=write):
            with self.assertRaises(OSError):
                self.r.main()
        with self.assertRaisesRegex(RuntimeError, "uncertain"):
            self.r.main()
        self.notify.assert_called_once()

    def test_missing_anchor(self):
        self.git.side_effect = lambda *args: ""
        with self.assertRaises(RuntimeError):
            self.r.checkpoint("head")
        self.notify.assert_not_called()

if __name__ == "__main__":
    unittest.main()
