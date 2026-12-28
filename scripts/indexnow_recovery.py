"""Serial main-only IndexNow sender. Never replay an uncertain POST."""
import json
import os
import time
import urllib.request

import submit_indexnow as app

CONTEXT = "indexnow/delivery-v1"
SCRIPT = "scripts/indexnow_recovery.py"


def api(path, payload=None):
    repo = os.environ["GITHUB_REPOSITORY"]
    request = urllib.request.Request(
        f"https://api.github.com/repos/{repo}/{path}",
        data=None if payload is None else json.dumps(payload).encode(),
        headers={"Authorization": "Bearer " + os.environ["GH_TOKEN"],
                 "Accept": "application/vnd.github+json",
                 "Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=15) as response:
        return json.load(response)


def mark(head, state, count):
    run = os.environ["GITHUB_RUN_ID"]
    repo = os.environ["GITHUB_REPOSITORY"]
    result = api("statuses/" + head, {
        "context": CONTEXT, "state": state,
        "description": f"{count} URL(s) | run {run}",
        "target_url": f"https://github.com/{repo}/actions/runs/{run}"})
    if (result["state"] != state or result["context"] != CONTEXT
            or result["creator"]["login"] != "github-actions[bot]"):
        raise RuntimeError("Unconfirmed delivery marker")


def checkpoint(head):
    # Initial installation must be a dedicated, code-only commit.
    origin = app.git("log", "--first-parent", "--diff-filter=A",
                     "--format=%H", head, "--", SCRIPT).splitlines()
    if len(origin) != 1:
        raise RuntimeError("Unknown activation boundary")
    for sha in app.git("rev-list", "--first-parent", "--max-count=64", head).splitlines():
        rows = api(f"commits/{sha}/statuses?per_page=100")
        if not isinstance(rows, list) or len(rows) >= 100:
            raise RuntimeError("Incomplete status history")
        for row in rows:  # GitHub returns newest first.
            if row["context"] == CONTEXT:
                if row["creator"]["login"] != "github-actions[bot]" or row["state"] != "success":
                    raise RuntimeError(f"Review uncertain delivery at {sha}; no automatic replay")
                return sha
        if sha == origin[0]:
            return sha + "^"
    raise RuntimeError("No reliable checkpoint within 64 commits")


def plan(base, head):
    before = app.sitemap_entries(app.git("show", base + ":sitemap.xml"))
    after = app.sitemap_entries(app.git("show", head + ":sitemap.xml"))
    files = set(app.git("diff", "--name-only", "--no-renames", base, head).splitlines())
    return after, app.changed_urls(before, after, files)


def current(head):
    return api("git/ref/heads/main")["object"]["sha"] == head


def main():
    head = app.git("rev-parse", "HEAD").strip()
    if os.environ["GITHUB_REF"] != "refs/heads/main" or os.environ["GITHUB_SHA"] != head:
        raise RuntimeError("Expected checked-out main event SHA")
    if os.environ["GITHUB_RUN_ATTEMPT"] != "1":
        raise RuntimeError("Use a new main dispatch instead of replaying a historical run")
    if not current(head):
        print("Superseded; next run will reconcile from checkpoint.")
        return
    base = checkpoint(head)
    if base == head:
        print("Already reconciled.")
        return
    after, urls = plan(base, head)
    print(f"IndexNow {base}..{head}: {len(urls)} URLs", flush=True)
    if not urls:
        mark(head, "success", 0)
        return
    if len(urls) > 10000 or not (app.ROOT / (app.KEY + ".txt")).is_file():
        raise RuntimeError("Cannot verify a single batch and key")
    print("\n".join(urls), flush=True)
    time.sleep(20)
    # The existing validator samples batches above eight. Check every URL.
    for start in range(0, len(urls), 8):
        app.wait_for_publication(after, urls[start:start + 8], 20)
    if not current(head):
        print("Superseded during verification; defer.")
        return
    # Any error after this point leaves a hold, including response loss.
    mark(head, "pending", len(urls))
    app.notify(urls)  # returns only for HTTP 200 / 202
    mark(head, "success", len(urls))


if __name__ == "__main__":
    main()
