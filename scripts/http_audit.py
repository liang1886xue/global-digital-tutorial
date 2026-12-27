"""Manual public HTTP audit. Python standard library only."""
import http.client as http
import json
import os
import re
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urldefrag, urlsplit

MAIN = "https://misheng88.cn"
OLD = "https://global-digital-tutorial.pages.dev"
PATHS = ("/articles/okx-account-security/", "/articles/windows-safe-software-install/", "/articles/gmail/")
MAP = MAIN + "/sitemap.xml"
PAGES = [MAIN + p for p in PATHS]
URLS = PAGES + [OLD + p for p in PATHS] + [MAP]
OUT = Path("http-audit")
UA = "Misheng-HTTP-Audit/1.0"
LIMIT = 5 * 1024 * 1024


class SEO(HTMLParser):
    def __init__(self):
        super().__init__()
        self.fields = {}
        self.active = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        key = (a.get("property") or a.get("name") or "").lower()
        if tag == "meta" and key in ("robots", "googlebot", "og:url", "description"):
            self.fields.setdefault(key, []).append(a.get("content") or "")
        if tag == "link" and "canonical" in (a.get("rel") or "").lower().split():
            self.fields.setdefault("canonical", []).append(a.get("href") or "")
        if tag == "title" or (tag == "script" and "ld+json" in (a.get("type") or "").lower()):
            self.active = tag
            self.fields.setdefault(tag, []).append("")

    def handle_data(self, data):
        if self.active:
            self.fields[self.active][-1] += data

    def handle_endtag(self, tag):
        if self.active == tag:
            self.active = None


def inspect_body(body, target, row):
    issues = row["issues"]
    if target == MAP:
        root = ET.fromstring(body)
        locs = [(n.findtext("{*}loc") or "").strip() for n in root.findall("{*}url")]
        row["sitemap"] = dict(count=len(locs), unique=len(set(locs)), urls=locs)
        if root.tag.split("}")[-1] != "urlset" or len(locs) != 211 or len(set(locs)) != 211:
            issues.append("sitemap baseline")
        if not set(PAGES) <= set(locs) or any(not u.startswith(MAIN + "/") for u in locs):
            issues.append("sitemap URLs")
        return
    parser = SEO()
    parser.feed(body.decode("utf-8-sig"))
    parser.close()
    fields = row["seo"] = parser.fields
    for key in ("canonical", "og:url"):
        if fields.get(key) != [target]:
            issues.append(key)
    for key in ("robots", "googlebot"):
        if re.search(r"\b(noindex|none)\b", " ".join(fields.get(key, [])), re.I):
            issues.append(key)
    data = fields["jsonld"] = [json.loads(s) for s in fields.pop("script", [])]
    nodes = []
    for obj in data:
        nodes.extend(obj if isinstance(obj, list) else obj.get("@graph", [obj]))
    key, kind = ("url", "CollectionPage") if target == PAGES[2] else ("mainEntityOfPage", "Article")
    if not any(n.get("@type") == kind and n.get(key) == target for n in nodes):
        issues.append("JSON-LD identity")
    if OLD in json.dumps(fields):
        issues.append("old host in metadata")


def audit(url, folder, row):
    target = MAIN + urlsplit(url).path
    issues, hops = row["issues"], row["hops"]
    seen = set()
    while True:
        if url in seen or url not in URLS:
            issues.append("loop or outside allowlist")
            return
        seen.add(url)
        parts = urlsplit(url)
        conn = http.HTTPSConnection(parts.hostname, timeout=15)
        hop = dict(url=url, utc=datetime.now(timezone.utc).isoformat())
        hops.append(hop)
        start = time.monotonic()
        try:
            conn.request("GET", parts.path, headers={"User-Agent": UA, "Accept-Encoding": "identity"})
            res = conn.getresponse()
            headers = [(k, "[redacted]" if k.lower() in ("set-cookie", "set-cookie2") else v)
                       for k, v in res.getheaders()]
            hop.update(status=res.status, reason=res.reason, version=res.version, headers=headers)
            path = folder / f"hop-{len(hops)}.body"
            with path.open("wb") as f:
                while f.tell() <= LIMIT:
                    chunk = res.read1(65536)
                    if not chunk:
                        break
                    f.write(chunk)
            if path.stat().st_size > LIMIT or res.length:
                raise ValueError("oversize or incomplete response")
            if res.status in (301, 302, 303, 307, 308):
                loc = res.getheader("Location")
                if not loc:
                    raise ValueError("missing Location")
                url = urldefrag(urljoin(url, loc)).url
                hop["next"] = url
                if res.status not in (301, 308) or url != target:
                    issues.append("unexpected redirect")
                continue
            row["final"] = url
            if url != target or res.status != 200 or len(hops) != (2 if row["url"].startswith(OLD) else 1):
                issues.append("status, destination or hop count")
            if re.search(r"\b(noindex|none)\b", res.getheader("X-Robots-Tag", ""), re.I):
                issues.append("X-Robots-Tag")
            mime = res.headers.get_content_type()
            if mime not in (("application/xml", "text/xml") if target == MAP else ("text/html",)):
                issues.append("Content-Type")
            if res.getheader("Content-Encoding", "identity").lower() != "identity":
                raise ValueError("encoded body retained for review")
            inspect_body(path.read_bytes(), target, row)
            return
        finally:
            hop["ms"] = round((time.monotonic() - start) * 1000)
            conn.close()


def main():
    OUT.mkdir()
    lines = ["# HTTP audit", "", "|URL|HTTP|Issues|", "|---|---|---|"]
    failed = False
    for i, url in enumerate(URLS, 1):
        folder = OUT / str(i)
        folder.mkdir()
        row = dict(url=url, agent=UA, sha=os.getenv("GITHUB_SHA"), hops=[], issues=[])
        try:
            audit(url, folder, row)
        except Exception as exc:
            row["issues"].append(f"{type(exc).__name__}: {exc}")
        (folder / "result.json").write_text(json.dumps(row, indent=2, ensure_ascii=False), encoding="utf-8")
        chain = " → ".join(str(h.get("status", "?")) for h in row["hops"])
        count = len(row["issues"])
        failed |= count > 0
        lines.append(f"|{url}|{chain}|{count}|")
        (OUT / "summary.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    raise SystemExit(int(failed))


if __name__ == "__main__":
    main()
