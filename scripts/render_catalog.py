#!/usr/bin/env python3
"""Pre-render article cards for visitors and crawlers before JavaScript runs."""
from __future__ import annotations

import argparse
from html import escape
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
CATEGORIES = {
    "software": "海外软件教程", "accounts": "账号注册指南",
    "security": "账号安全", "tools": "实用工具", "faq": "常见问题",
    "exchanges": "交易所教程",
}
PLATFORMS = {"okx": "OKX（欧易）", "binance": "币安（Binance）",
             "htx": "火币（HTX）", "gateio": "Gate.io"}


def read_catalog():
    raw = (ROOT / "assets/tutorials.js").read_text(encoding="utf-8")
    match = re.search(r"window\.TUTORIALS\s*=\s*(\[.*\])\s*;\s*$", raw, re.DOTALL)
    if match is None:
        raise ValueError("Expected JSON array assigned to window.TUTORIALS")
    return json.loads(match.group(1))


def card(item, *, homepage=False):
    category = CATEGORIES.get(item["category"], "教程")
    if not homepage and item["category"] == "exchanges":
        category = PLATFORMS.get(item.get("platform"), category)
    heading = "h3" if homepage else "h2"
    url = escape(item["url"], quote=True)
    title = escape(item["title"])
    description = escape(item["description"])
    date = escape(item.get("date", ""))
    read_time = escape(item.get("readTime") or ("阅读时间以正文为准" if homepage else "教程"))
    return (f'<article class="article-card"><div class="article-meta"><span>{escape(category)}</span>'
            f'<span>{date}</span></div><{heading}><a href="{url}">{title}</a></{heading}>'
            f'<p>{description}</p><div class="article-card-foot"><span>{read_time}</span>'
            f'<a href="{url}">阅读教程 →</a></div></article>')


def replace_grid(html, grid_id, cards):
    # The marker boundaries let regeneration replace the whole generated region
    # without interpreting the nested card markup.
    opening = f'<div class="article-grid" id="{grid_id}">'
    start_marker = "<!-- CATALOG:START -->"
    end_marker = "<!-- CATALOG:END -->"
    block = opening + start_marker + "\n" + "\n".join(cards) + "\n" + end_marker + "</div>"
    pattern = re.escape(opening) + r"(?:<!-- CATALOG:START -->.*?<!-- CATALOG:END -->)?</div>"
    result, count = re.subn(pattern, lambda _: block, html, flags=re.DOTALL)
    if count != 1:
        raise ValueError(f"Expected exactly one generated region: {grid_id}")
    return result


def rendered_pages():
    records = read_catalog()
    center = ROOT / "articles/index.html"
    home = ROOT / "index.html"
    center_html = replace_grid(center.read_text(encoding="utf-8"), "article-list",
                               [card(item) for item in records])
    center_html, count = re.subn(r'(<span class="listing-count" id="listing-count" aria-live="polite">).*?(</span>)',
                                 lambda m: m[1] + f"共 {len(records)} 篇教程" + m[2], center_html)
    if count != 1:
        raise ValueError("Expected one listing count")
    latest = sorted(records, key=lambda x: x.get("date", ""), reverse=True)[:6]
    home_html = replace_grid(home.read_text(encoding="utf-8"), "home-latest-grid",
                             [card(item, homepage=True) for item in latest])
    return {center: center_html, home: home_html}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail if generated content is stale")
    args = parser.parse_args()
    stale = []
    for path, content in rendered_pages().items():
        if path.read_text(encoding="utf-8") != content:
            if args.check:
                stale.append(str(path.relative_to(ROOT)))
            else:
                path.write_text(content, encoding="utf-8")
    if stale:
        parser.error("Regenerate static catalog: python scripts/render_catalog.py (" + ", ".join(stale) + ")")
    print("Static article catalog is in sync.")


if __name__ == "__main__":
    main()
