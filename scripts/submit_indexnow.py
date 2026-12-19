#!/usr/bin/env python3
"""Notify IndexNow only about canonical site URLs changed in a publication."""
from __future__ import annotations
import argparse
import json
import subprocess
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlparse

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

def fetch(url):
    req = urllib.request.Request(url, headers={"Cache-Control": "no-cache", "User-Agent": "Misheng-IndexNow/1.0"})
    with urllib.request.urlopen(req, timeout=20) as response:
        return response.read().decode("utf-8")

def wait_for_publication(expected, tries):
    for attempt in range(1, tries + 1):
        try:
            key = fetch(KEY_URL).strip()
            live = sitemap_entries(fetch(ORIGIN + "/sitemap.xml"))
            if key == KEY and live == expected:
                print("Public ownership key and current sitemap verified.", flush=True)
                return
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
    wait_for_publication(after,args.tries)
    for start in range(0,len(urls),10000):
        notify(urls[start:start+10000])

if __name__ == "__main__":
    main()
