#!/usr/bin/env python3
"""Validate local links and sitemap entries for this static website."""
from __future__ import annotations

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlparse
import sys
import struct
import re
import json
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SKIP_SCHEMES = {"http", "https", "mailto", "tel", "javascript", "data"}
errors: list[str] = []
checked_links = 0
checked_pages = 0


class LinkParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.links: list[str] = []
        self.anchors: list[str] = []
        self.anchor_attributes: list[dict[str, str]] = []
        self.script_sources: list[str] = []
        self.current_anchor: dict[str, str] | None = None
        self.fragment_targets: set[str] = set()
        self.images_without_alt: int = 0
        self.title_seen = False
        self.description_seen = False
        self.title_parts: list[str] = []
        self.description = ""
        self.open_graph: dict[str, list[str]] = {}
        self.h1_parts: list[str] = []
        self.in_h1 = False
        self.h1_count = 0
        self.in_title = False
        self.canonicals: list[str] = []
        self.robots_directives: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        attrs = dict(attrs)
        if attrs.get("id"):
            self.fragment_targets.add(attrs["id"])
        if tag == "a" and attrs.get("name"):
            self.fragment_targets.add(attrs["name"])
        if tag == "a" and attrs.get("href"):
            self.links.append(attrs["href"])
            self.anchors.append(attrs["href"])
            self.anchor_attributes.append(attrs)
            attrs["_text"] = ""
            self.current_anchor = attrs
        if tag == "script" and attrs.get("src"):
            self.script_sources.append(attrs["src"])
        if tag == "img" and "alt" not in attrs:
            self.images_without_alt += 1
        if tag in {"img", "script", "iframe", "source", "link"}:
            key = "src" if tag in {"img", "script", "iframe", "source"} else "href"
            if attrs.get(key):
                self.links.append(attrs[key])
        if tag == "link" and "canonical" in attrs.get("rel", "").lower().split():
            self.canonicals.append(attrs.get("href", "").strip())
        if tag == "meta" and attrs.get("name", "").lower() == "robots":
            self.robots_directives.extend(
                directive.strip().lower()
                for directive in attrs.get("content", "").split(",")
            )
        if tag == "title":
            self.in_title = True
        if tag == "h1":
            self.h1_count += 1
            self.in_h1 = True
        if tag == "meta" and attrs.get("property", "").startswith("og:"):
            self.open_graph.setdefault(attrs["property"], []).append(attrs.get("content", "").strip())
        if tag == "meta" and attrs.get("name", "").lower() == "description":
            self.description = attrs.get("content", "").strip()
            self.description_seen = bool(self.description)

    def handle_endtag(self, tag: str) -> None:
        if tag == "a":
            self.current_anchor = None
        if tag == "title":
            self.in_title = False
        if tag == "h1":
            self.in_h1 = False

    def handle_data(self, data: str) -> None:
        if self.current_anchor is not None:
            self.current_anchor["_text"] += data
        if self.in_h1:
            self.h1_parts.append(data)
        if self.in_title:
            self.title_parts.append(data)
            if data.strip():
                self.title_seen = True


def resolve_local(source: Path, raw_url: str) -> Path | None:
    parsed = urlparse(raw_url.strip())
    # Absolute and protocol-relative same-site URLs are local references too.
    if parsed.netloc:
        if parsed.hostname not in {"misheng88.cn", "www.misheng88.cn"} or parsed.scheme.lower() not in {"", "http", "https"}:
            return None
        raw_path = unquote(parsed.path or "/")
    elif parsed.scheme.lower() in SKIP_SCHEMES:
        return None
    else:
        raw_path = unquote(parsed.path)
    if not raw_path:
        return source
    target = (ROOT / raw_path.lstrip("/")) if raw_path.startswith("/") else (source.parent / raw_path)
    target = target.resolve()
    try:
        target.relative_to(ROOT.resolve())
    except ValueError:
        return None
    if target.is_dir():
        target = target / "index.html"
    elif not target.suffix:
        if (target / "index.html").is_file():
            target = target / "index.html"
        elif not target.exists():
            target = target.with_suffix(".html")
    return target


parsed_pages: dict[Path, LinkParser] = {}
for page in sorted(ROOT.rglob("*.html")):
    if any(part.startswith(".") for part in page.relative_to(ROOT).parts):
        continue
    if page.relative_to(ROOT).parts[0] == "templates" or page.name.startswith("baidu_verify_"):
        continue
    checked_pages += 1
    parser = LinkParser()
    try:
        parser.feed(page.read_text(encoding="utf-8"))
    except (UnicodeDecodeError, OSError) as exc:
        errors.append(f"{page.relative_to(ROOT)}: cannot read HTML ({exc})")
        continue
    parsed_pages[page.resolve()] = parser
    if not parser.title_seen:
        errors.append(f"{page.relative_to(ROOT)}: missing title")
    if not parser.description_seen:
        errors.append(f"{page.relative_to(ROOT)}: missing meta description")
    if parser.h1_count != 1:
        errors.append(f"{page.relative_to(ROOT)}: expected exactly one h1, found {parser.h1_count}")
    if parser.images_without_alt:
        errors.append(f"{page.relative_to(ROOT)}: {parser.images_without_alt} image(s) missing alt text")
    for raw in parser.links:
        target = resolve_local(page, raw)
        if target is None:
            continue
        checked_links += 1
        if not target.is_file():
            errors.append(f"{page.relative_to(ROOT)}: broken local link/resource {raw!r}")

# Check same-site section links, including legacy landing-page fragments.
# Fragments on external sites or on non-HTML resources are not checked here.
for page, parser in parsed_pages.items():
    for href in parser.anchors:
        parsed = urlparse(href)
        if not parsed.fragment:
            continue
        if parsed.netloc:
            if parsed.netloc not in {"misheng88.cn", "www.misheng88.cn"} or parsed.scheme not in {"https", "http", ""}:
                continue
            target = resolve_local(page, parsed.path or "/")
        else:
            target = resolve_local(page, href)
        if target in parsed_pages and unquote(parsed.fragment) not in parsed_pages[target].fragment_targets:
            errors.append(f"{page.relative_to(ROOT)}: missing section target {href!r}")

# Ensure each software has the three expected guides and the reading path is connected.
tutorial_root = ROOT / "articles" / "overseas-apps"
for app_dir in sorted(p for p in tutorial_root.iterdir() if p.is_dir()):
    if not (app_dir / "download").is_dir() and not (app_dir / "register").is_dir() and not (app_dir / "login").is_dir():
        continue
    expected = {
        "download": app_dir / "download" / "index.html",
        "register": app_dir / "register" / "index.html",
        "login": app_dir / "login" / "index.html",
    }
    for kind, target in expected.items():
        if not target.is_file():
            errors.append(f"{app_dir.name}: missing {kind} guide")
    transitions = {"download": "register", "register": "login", "login": "download"}
    for kind, next_kind in transitions.items():
        source = expected[kind]
        target = expected[next_kind].resolve()
        if not source.is_file():
            continue
        parser = LinkParser()
        parser.feed(source.read_text(encoding="utf-8"))
        linked_targets = {
            resolved
            for href in parser.anchors
            if (resolved := resolve_local(source, href)) is not None
        }
        if target not in linked_targets:
            errors.append(f"{source.relative_to(ROOT)}: missing link to {next_kind} guide")

sitemap = ROOT / "sitemap.xml"
seen_urls: set[str] = set()
sitemap_titles: dict[str, str] = {}
sitemap_descriptions: dict[str, str] = {}
if not sitemap.is_file():
    errors.append("sitemap.xml: missing")
else:
    try:
        root = ET.parse(sitemap).getroot()
        for loc in root.findall(".//{*}loc"):
            url = (loc.text or "").strip()
            parsed = urlparse(url)
            if parsed.scheme != "https" or parsed.netloc != "misheng88.cn" or parsed.params or parsed.query or parsed.fragment:
                errors.append(f"sitemap.xml: expected canonical HTTPS URL on misheng88.cn: {url}")
                continue
            target = resolve_local(ROOT / "index.html", parsed.path or "/")
            if target is None or not target.is_file():
                errors.append(f"sitemap.xml: URL has no matching file: {url}")
                continue
            relative = target.relative_to(ROOT).as_posix()
            if relative == "index.html":
                expected_path = "/"
            elif relative.endswith("/index.html"):
                expected_path = "/" + relative.removesuffix("index.html")
            elif relative.endswith(".html"):
                expected_path = "/" + relative.removesuffix(".html")
            else:
                expected_path = "/" + relative
            expected_url = "https://misheng88.cn" + expected_path
            if url != expected_url:
                errors.append(f"sitemap.xml: use final public URL {expected_url} instead of {url}")
            if relative == "404.html":
                errors.append("sitemap.xml: do not include the error page")
                continue
            parser = LinkParser()
            source = target.read_text(encoding="utf-8")
            parser.feed(source)
            if parser.canonicals != [url]:
                errors.append(f"{relative}: canonical {parser.canonicals!r} must match sitemap URL {url}")
            if "noindex" in parser.robots_directives or "none" in parser.robots_directives:
                errors.append(f"{relative}: noindex page must not appear in sitemap")
            # Keep search and sharing metadata consistent with the public page.
            for key in ("og:title", "og:description", "og:type", "og:url", "og:site_name"):
                values = parser.open_graph.get(key, [])
                if len(values) != 1 or not values[0]:
                    errors.append(f"{relative}: expected exactly one nonempty {key}")
            if parser.open_graph.get("og:site_name") != ["米盛教程"]:
                errors.append(f"{relative}: og:site_name must match the preferred site name")
            if "米盛教程" not in "".join(parser.title_parts):
                errors.append(f"{relative}: title missing preferred site name")
            if parser.open_graph.get("og:type") == ["article"]:
                main = re.search(r"<main\b[^>]*>(.*?)</main>", source, re.IGNORECASE | re.DOTALL)
                main_parser = LinkParser()
                if main:
                    main_parser.feed(main.group(1))
                # The current banner uses a descriptive aria-label and a visible
                # "了解详情" CTA; validate the destination and sponsorship rather
                # than its previous literal label or attribute order.
                promo = [
                    a for a in main_parser.anchor_attributes
                    if "ms-go" in a.get("class", "").split()
                    and urlparse(a["href"]).scheme == "https"
                    and urlparse(a["href"]).netloc == "haiwaizhanghao.cn"
                    and {"sponsored", "noopener", "noreferrer"} <= set(a.get("rel", "").lower().split())
                    and a.get("target") == "_blank"
                    and "hidden" not in a and a.get("aria-hidden") != "true"
                    and a.get("_text", "").strip()
                ]
                if len(promo) != 1:
                    errors.append(f"{relative}: expected one visible, sponsored store link in article content")
                # Customer support moved from an inline link to the shared
                # Tawk chat widget. Accept either a verified public link or the
                # exact local script, whose configured official embed is checked.
                support_links = [
                    a for a in main_parser.anchor_attributes
                    if "ms-customer" in a.get("class", "").split()
                    and urlparse(a["href"]).scheme == "https"
                    and urlparse(a["href"]).netloc == "tawk.to"
                    and urlparse(a["href"]).path == "/chat/6b223f0109ad0043b3f7f062/1k9usc7tq"
                ]
                support_script = ROOT / "assets" / "tawk.js"
                widget_loaded = (
                    any(resolve_local(target, src) == support_script.resolve() for src in parser.script_sources)
                    and support_script.is_file()
                    and "https://embed.tawk.to/6b223f0109ad0043b3f7f062/1k9usc7tq" in support_script.read_text(encoding="utf-8")
                )
                if len(support_links) != 1 and not widget_loaded:
                    errors.append(f"{relative}: expected the configured public customer support link or chat widget")
            if parser.open_graph.get("og:url") != [url]:
                errors.append(f"{relative}: og:url must match sitemap URL {url}")
            schemas = re.findall(
                r'<script\b[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script\s*>',
                source, flags=re.IGNORECASE | re.DOTALL,
            )
            def schema_nodes(value):
                if isinstance(value, list):
                    return [node for item in value for node in schema_nodes(item)]
                if isinstance(value, dict):
                    return schema_nodes(value["@graph"]) if "@graph" in value else [value]
                raise ValueError("structured data must be an object or array")
            nodes = []
            for schema in schemas:
                try:
                    nodes.extend(schema_nodes(json.loads(schema)))
                except (ValueError, TypeError) as exc:
                    errors.append(f"{relative}: invalid JSON-LD ({exc})")
            if not nodes:
                errors.append(f"{relative}: missing structured data")
            if relative == "index.html":
                brand = "米盛教程"
                publisher_name = "米盛 · 全球数字教程"
                websites = [node for node in nodes if node.get("@type") == "WebSite"]
                if len(websites) != 1 or websites[0].get("name") != brand or websites[0].get("url") != url:
                    errors.append("index.html: expected one WebSite node with the canonical site name and URL")
                organizations = [node for node in nodes if node.get("@type") == "Organization"]
                if len(organizations) != 1:
                    errors.append("index.html: expected one Organization node")
                else:
                    org = organizations[0]
                    if org.get("name") != publisher_name or org.get("url") != url or org.get("@id") != url + "#organization":
                        errors.append("index.html: Organization identity must match canonical site")
                    if websites and (brand not in org.get("alternateName", []) or publisher_name not in websites[0].get("alternateName", []) or websites[0].get("publisher") != {"@id": org.get("@id")}):
                        errors.append("index.html: Organization and WebSite identity are inconsistent")
                    logo = org.get("logo", {})
                    logo_path = ROOT / "assets" / "brand-logo.png"
                    try:
                        header = logo_path.read_bytes()[:24]
                        if header[:16] != bytes.fromhex("89504e470d0a1a0a0000000d49484452"):
                            raise ValueError("invalid PNG header")
                        width, height = struct.unpack(">II", header[16:24])
                        if min(width, height) < 112 or logo.get("url") != url + "assets/brand-logo.png" or (logo.get("width"), logo.get("height")) != (width, height):
                            raise ValueError("logo URL or dimensions do not match the image")
                    except (OSError, ValueError, struct.error, AttributeError) as exc:
                        errors.append(f"index.html: invalid organization logo ({exc})")
                if parser.open_graph.get("og:site_name") != [brand]:
                    errors.append("index.html: og:site_name must match the preferred site name")
                if not "".join(parser.title_parts).startswith(brand) or brand not in "".join(parser.h1_parts):
                    errors.append("index.html: site name must appear in the title and visible h1")
            for node in nodes:
                publisher = node.get("publisher", {})
                if isinstance(publisher, dict) and publisher.get("name") == "全球数字教程网":
                    errors.append(f"{relative}: legacy publisher name; use the canonical brand name")
                if node.get("@type") == "Article":
                    if " ".join(str(node.get("headline", "")).split()) != " ".join("".join(parser.h1_parts).split()):
                        errors.append(f"{relative}: Article headline differs from visible heading")
                    if " ".join(str(node.get("description", "")).split()) != " ".join(parser.description.split()):
                        errors.append(f"{relative}: Article description differs from meta description")
            for label, value, seen in (
                ("title", "".join(parser.title_parts), sitemap_titles),
                ("description", parser.description, sitemap_descriptions),
            ):
                normalized = " ".join(value.casefold().split())
                if not normalized:
                    errors.append(f"{relative}: missing sitemap page {label}")
                    continue
                if normalized in seen:
                    errors.append(f"{relative}: duplicate {label} with {seen[normalized]}")
                else:
                    seen[normalized] = relative
    except ET.ParseError as exc:
        errors.append(f"sitemap.xml: invalid XML ({exc})")

# Sitemap URLs must be unique, and all three guide pages for each software must be present.
if sitemap.is_file():
    try:
        sitemap_root = ET.parse(sitemap).getroot()
        sitemap_urls = [
            (loc.text or "").strip()
            for loc in sitemap_root.findall(".//{*}loc")
        ]
        seen_urls = set()
        for url in sitemap_urls:
            if url in seen_urls:
                errors.append(f"sitemap.xml: duplicate URL {url}")
            seen_urls.add(url)
        sitemap_paths = set()
        for url in sitemap_urls:
            parsed = urlparse(url)
            if parsed.netloc and parsed.netloc not in {"misheng88.cn", "www.misheng88.cn"}:
                continue
            path = unquote(parsed.path or "/")
            if not path.endswith("/") and not Path(path).suffix:
                path += "/"
            sitemap_paths.add(path)
        app_dirs = [
            p for p in tutorial_root.iterdir()
            if p.is_dir() and any((p / kind).is_dir() for kind in ("download", "register", "login"))
        ]
        if len(app_dirs) != 21:
            errors.append(f"Expected 21 software tutorial directories, found {len(app_dirs)}")
        for app_dir in sorted(app_dirs):
            for kind in ("download", "register", "login"):
                expected_url_path = f"/articles/overseas-apps/{app_dir.name}/{kind}/"
                if not (app_dir / kind / "index.html").is_file():
                    errors.append(f"{app_dir.name}: missing {kind} guide")
                if expected_url_path not in sitemap_paths:
                    errors.append(f"sitemap.xml: missing software guide URL {expected_url_path}")
    except ET.ParseError:
        pass
# All public HTML pages must be in the sitemap and reachable through actual
# static anchor links from the homepage (without waiting for client-side JS).
from collections import deque
home_page = (ROOT / "index.html").resolve()
public_pages = {
    page for page, parser in parsed_pages.items()
    if not any(d in parser.robots_directives for d in ("noindex", "none"))
}
sitemap_pages = {
    target for url in seen_urls
    if (target := resolve_local(home_page, url)) in parsed_pages
}
for page in sorted(public_pages - sitemap_pages):
    errors.append(f"{page.relative_to(ROOT)}: indexable HTML page missing from sitemap")
depths = {home_page: 0}
queue = deque([home_page])
while queue:
    page = queue.popleft()
    if page not in parsed_pages:
        continue
    for href in parsed_pages[page].anchors:
        target = resolve_local(page, href)
        if target in parsed_pages and target not in depths:
            depths[target] = depths[page] + 1
            queue.append(target)
for page in sorted(sitemap_pages - depths.keys()):
    errors.append(f"{page.relative_to(ROOT)}: sitemap page unreachable from homepage via HTML links")
if sitemap_pages:
    max_depth = max((depths[page] for page in sitemap_pages if page in depths), default=0)
    print(f"Discovery audit: {len(sitemap_pages)} sitemap pages; {len(sitemap_pages & depths.keys())} reachable; max click depth {max_depth}.")

# Internal search data must point to real, unique canonical article pages.
catalog = ROOT / "assets" / "tutorials.js"
try:
    raw = catalog.read_text(encoding="utf-8")
    match = re.search(r"window\.TUTORIALS\s*=\s*(\[.*\])\s*;\s*$", raw, re.DOTALL)
    if match is None:
        raise ValueError("expected JSON array assigned to window.TUTORIALS")
    records = json.loads(match.group(1))
    catalog_urls: set[str] = set()
    for record in records:
        url = record.get("url", "")
        if not url.startswith("/articles/") or not url.endswith("/"):
            errors.append(f"tutorials.js: expected canonical article URL: {url!r}")
            continue
        if url in catalog_urls:
            errors.append(f"tutorials.js: duplicate article URL {url}")
        catalog_urls.add(url)
        if "https://misheng88.cn" + url not in seen_urls:
            errors.append(f"tutorials.js: article not listed in sitemap: {url}")
        target = resolve_local(ROOT / "index.html", url)
        if target is None or not target.is_file():
            errors.append(f"tutorials.js: target does not exist: {url}")
        if not record.get("title", "").strip() or not record.get("description", "").strip():
            errors.append(f"tutorials.js: missing title or description: {url}")
        keywords = record.get("keywords", [])
        if not isinstance(keywords, list) or not keywords or any(not isinstance(k, str) or not k.strip() for k in keywords):
            errors.append(f"tutorials.js: missing valid site search keywords: {url}")
except (OSError, ValueError, TypeError, AttributeError) as exc:
    errors.append(f"tutorials.js: {exc}")

not_found = ROOT / "404.html"
if not not_found.is_file():
    errors.append("404.html: missing custom error page")
else:
    parser = LinkParser()
    parser.feed(not_found.read_text(encoding="utf-8"))
    if "noindex" not in parser.robots_directives:
        errors.append("404.html: missing noindex directive")
robots = ROOT / "robots.txt"
if robots.is_file() and "sitemap:" not in robots.read_text(encoding="utf-8").lower():
    errors.append("robots.txt: Sitemap directive missing")

print(f"Checked {checked_pages} HTML pages and {checked_links} local links/resources.")
if errors:
    print(f"Found {len(errors)} issue(s):")
    for error in errors:
        print(f" - {error}")
    sys.exit(1)
print("Site validation passed.")
