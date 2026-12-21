#!/usr/bin/env python3
"""Notify IndexNow only about canonical site URLs changed in a publication."""
from __future__ import annotations
import argparse
import hashlib
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
import json
import re
import subprocess
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlparse, urljoin

ROOT = Path(__file__).resolve().parents[1]
HOST = "misheng88.cn"
ORIGIN = "https://" + HOST
# This is a public ownership-verification key, not a password or API secret.
KEY = "08b30abd3b75a93fd26f1819b457b455"
KEY_URL = f"{ORIGIN}/{KEY}.txt"
ENDPOINT = "https://api.indexnow.org/indexnow"

def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True)

def sitemap_entries(raw):
    entries = {}
    for node in ET.fromstring(raw).findall(".//{*}url"):
        url = (node.findtext("{*}loc") or "").strip()
        parsed = urlparse(url)
        if parsed.scheme != "https" or parsed.netloc != HOST or parsed.query or parsed.fragment or parsed.params:
            raise ValueError("Noncanonical sitemap URL: " + url)
        if url in entries:
            raise ValueError("Duplicate sitemap URL: " + url)
        entries[url] = (node.findtext("{*}lastmod") or "").strip()
    return entries

def public_to_repo(url):
    path = urlparse(url).path
    if path.endswith("/"):
        return path.lstrip("/") + "index.html"
    return path.lstrip("/") + ("" if Path(path).suffix else ".html")

def changed_urls(before, after, changed_files):
    # A removed URL is also eligible, so the search engine can discover the deletion.
    return sorted(u for u in set(before) | set(after)
                  if public_to_repo(u) in changed_files or before.get(u) != after.get(u)
                  or (u in before) != (u in after))

def fetch(url, *, require_indexable=False):
    req = urllib.request.Request(url, headers={"Cache-Control": "no-cache", "User-Agent": "Misheng-IndexNow/1.0"})
    with urllib.request.urlopen(req, timeout=20) as response:
        if require_indexable:
            # A canonical HTML page must be directly reachable, not a redirected
            # duplicate, and an HTTP-level robots directive must not block it.
            if response.status != 200 or response.geturl() != url:
                raise ValueError(f"{url}: expected HTTP 200 at the canonical URL, got {response.status} at {response.geturl()}")
            robot_headers = ", ".join(response.headers.get_all("X-Robots-Tag", []))
            if re.search(r"\b(?:noindex|none)\b", robot_headers, flags=re.IGNORECASE):
                raise ValueError(f"{url}: X-Robots-Tag contains an indexing exclusion")
            if response.headers.get_content_type() != "text/html":
                raise ValueError(f"{url}: expected HTML content type")
        return response.read().decode("utf-8")

class PageEvidence(HTMLParser):
    """Compare crawler-visible HTML without relying on byte-identical CDN output."""
    def __init__(self, url):
        super().__init__(convert_charrefs=True)
        self.url = url
        self.base = url
        self.parts = []
        self.ignored = None
        self.json_parts = None
        self.canonical = ""
        self.robots = ""

    def handle_starttag(self, tag, attrs):
        if self.ignored:
            return
        attrs = dict(attrs)
        if tag in ("script", "style"):
            self.ignored = tag
            if tag == "script" and attrs.get("type", "").lower() == "application/ld+json":
                self.json_parts = []
            if tag == "script" and attrs.get("src"):
                src = urljoin(self.base, attrs["src"])
                if urlparse(src).netloc == HOST and urlparse(src).path.startswith("/assets/"):
                    self.parts.append(("script", src))
            return
        if tag == "meta":
            name = attrs.get("name", "").lower() or attrs.get("property", "").lower()
            if name in {"description", "robots", "og:title", "og:description", "og:url", "og:type", "og:site_name"}:
                content = attrs.get("content", "").strip()
                self.parts.append(("meta", name, content))
                if name == "robots":
                    self.robots = content.lower()
        if tag == "link" and attrs.get("href"):
            rel = attrs.get("rel", "").lower().split()
            href = urljoin(self.base, attrs["href"])
            if "canonical" in rel:
                self.canonical = href
                self.parts.append(("canonical", href))
            elif "stylesheet" in rel or "icon" in rel:
                self.parts.append(("resource", " ".join(rel), href))
        if tag == "a" and attrs.get("href"):
            self.parts.append(("link", urljoin(self.base, attrs["href"]), attrs.get("rel", "")))
        if tag == "img" and attrs.get("src"):
            self.parts.append(("image", urljoin(self.base, attrs["src"]), attrs.get("alt", "")))

    def handle_endtag(self, tag):
        if tag != self.ignored:
            return
        if self.json_parts is not None:
            self.parts.append(("schema", json.loads("".join(self.json_parts))))
            self.json_parts = None
        self.ignored = None

    def handle_data(self, data):
        if self.json_parts is not None:
            self.json_parts.append(data)
        elif not self.ignored:
            clean = " ".join(data.split())
            if clean:
                self.parts.append(("text", clean))

    def digest(self):
        # Ignore whitespace around text nodes, but retain text, SEO data and destinations.
        return hashlib.sha256(json.dumps(self.parts, ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest()


def page_evidence(url, html):
    parser = PageEvidence(url)
    parser.feed(html)
    parser.close()
    return parser


def verification_sample(urls, cap=8):
    """Check all small releases; distribute larger samples across canonical URLs."""
    urls = sorted(set(urls))
    if len(urls) <= cap:
        return urls
    return [urls[i * (len(urls) - 1) // (cap - 1)] for i in range(cap)]


def verify_changed_page(url, expected):
    try:
        live = page_evidence(url, fetch(url, require_indexable=url in expected))
    except urllib.error.HTTPError as exc:
        if url not in expected and exc.code in (404, 410):
            return None
        return f"{url}: HTTP {exc.code}"
    if url not in expected:
        if (live.canonical and live.canonical != url) or "noindex" in {d.strip() for d in live.robots.split(",")}:
            return None
        return f"{url}: removed URL is still indexable"
    desired = page_evidence(url, (ROOT / public_to_repo(url)).read_text(encoding="utf-8"))
    if live.canonical != url or live.digest() != desired.digest():
        return f"{url}: public HTML does not match the new release"
    return None


def wait_for_publication(expected, urls, tries):
    # Verify every URL for ordinary releases and eight representative pages in bulk.
    # Include a changed homepage explicitly, and verify removed URLs independently.
    removed = [url for url in urls if url not in expected]
    sample = verification_sample([url for url in urls if url in expected])
    sample = sorted(set(sample + removed + ([ORIGIN + "/"] if ORIGIN + "/" in urls else [])))
    print(f"Verifying public HTML for {len(sample)} of {len(urls)} changed URLs.", flush=True)
    for attempt in range(1, tries + 1):
        try:
            key = fetch(KEY_URL).strip()
            live = sitemap_entries(fetch(ORIGIN + "/sitemap.xml"))
            if key == KEY and live == expected:
                with ThreadPoolExecutor(max_workers=4) as pool:
                    failures = [result for result in pool.map(lambda url: verify_changed_page(url, expected), sample) if result]
                if not failures:
                    print("Public ownership key, current sitemap, and sampled changed HTML verified.", flush=True)
                    return
                print("Waiting for updated public page: " + failures[0], flush=True)
            else:
                print(f"Waiting for Cloudflare Pages publication ({attempt}/{tries}).", flush=True)
        except (OSError, ValueError, ET.ParseError) as exc:
            print(f"Waiting for live publication ({attempt}/{tries}): {exc}", flush=True)
        if attempt < tries:
            time.sleep(15)
    raise RuntimeError("The new publication could not be verified; no URL submission was sent.")

def notify(urls):
    data=json.dumps({"host":HOST,"key":KEY,"keyLocation":KEY_URL,"urlList":urls}).encode("utf-8")
    request=urllib.request.Request(ENDPOINT,data=data,headers={"Content-Type":"application/json; charset=utf-8","User-Agent":"Misheng-IndexNow/1.0"},method="POST")
    try:
        with urllib.request.urlopen(request,timeout=30) as response:
            status=response.status
            print(f"IndexNow response HTTP {status}; {len(urls)} URLs submitted.",flush=True)
            if status == 200:
                print("Accepted by IndexNow; this is not proof of search indexing.")
            elif status == 202:
                print("Received by IndexNow; ownership key validation is pending.")
            else:
                raise RuntimeError(f"Unexpected response HTTP {status}.")
    except urllib.error.HTTPError as exc:
        # Do not repeatedly retry a quota or validation failure.
        raise RuntimeError(f"IndexNow rejected the request (HTTP {exc.code}); no indexing success is claimed.") from exc

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base",default="HEAD^",help="Previous deployed branch head")
    parser.add_argument("--dry-run",action="store_true",help="Print the eligible URLs without contacting search engines")
    parser.add_argument("--tries",type=int,default=20,help="Maximum publication checks")
    args=parser.parse_args()
    base=args.base.strip()
    if not base or set(base)=={"0"}:
        base="HEAD^"
    git("rev-parse","--verify",base+"^{commit}")
    before=sitemap_entries(git("show",base+":sitemap.xml"))
    after=sitemap_entries((ROOT/"sitemap.xml").read_text(encoding="utf-8"))
    changed=set(git("diff","--name-only","--no-renames",base,"HEAD").splitlines())
    urls=changed_urls(before,after,changed)
    print(f"Eligible changed canonical URLs: {len(urls)}",flush=True)
    if not urls: return
    if args.dry_run:
        print("\n".join(urls))
        return
    if not (ROOT/(KEY+".txt")).is_file():
        raise RuntimeError("The public IndexNow ownership file is missing.")
    # Give the deployment time to publish, then validate the actual site before sending.
    time.sleep(20)
    wait_for_publication(after,urls,args.tries)
    for start in range(0,len(urls),10000):
        notify(urls[start:start+10000])

if __name__ == "__main__":
    main()
