#!/usr/bin/env python3
"""Overenie nasadenia na živom webe (GitHub Pages): HTTP 200 + SHA-256 parita a HTTP 404 na zmazané súbory.

Bez externých závislostí (štandardná knižnica Python + git).
Použitie:
  python3 tools/qa/over-nasadenie.py [--commit HEAD] [--base-url https://jurajtuss.github.io/mestecko-vedomosti/]
                                     [--retries 3] [--delay 5]
"""
from __future__ import annotations

import argparse
import hashlib
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import List, Tuple

DEFAULT_BASE_URL = "https://jurajtuss.github.io/mestecko-vedomosti/"
NON_WEB_PREFIXES = (".agents/", ".githooks/", "tests/", "tools/")
NON_WEB_EXACT = {".gitignore", "AGENTS.md", "LICENSE", ".nojekyll"}


def find_repo_root() -> Path:
    r = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True)
    if r.returncode != 0 or not r.stdout.strip():
        return Path.cwd().resolve()
    return Path(r.stdout.strip()).resolve()


def is_web_path(path: str) -> bool:
    if path in NON_WEB_EXACT or path == "-" or path.startswith("-/"):
        return False
    return not path.startswith(NON_WEB_PREFIXES)


def collect_commit_changes(repo: Path, commit: str) -> Tuple[List[str], List[str]]:
    r = subprocess.run(
        ["git", "diff-tree", "--no-commit-id", "--name-status", "-r", commit],
        cwd=str(repo),
        capture_output=True,
        text=True,
        check=True,
    )
    modified: List[str] = []
    deleted: List[str] = []
    for raw in r.stdout.splitlines():
        line = raw.strip()
        if not line:
            continue
        parts = line.split("\t")
        status = parts[0]
        if status.startswith("R") and len(parts) == 3:
            old_p, new_p = parts[1], parts[2]
            if is_web_path(old_p):
                deleted.append(old_p)
            if is_web_path(new_p):
                modified.append(new_p)
        elif status in ("A", "M", "T") and len(parts) >= 2:
            if is_web_path(parts[1]):
                modified.append(parts[1])
        elif status == "D" and len(parts) >= 2:
            if is_web_path(parts[1]):
                deleted.append(parts[1])
    return sorted(set(modified)), sorted(set(deleted))


def git_blob_bytes(repo: Path, commit: str, path: str) -> bytes:
    return subprocess.check_output(["git", "show", f"{commit}:{path}"], cwd=str(repo))


def fetch_url(url: str, timeout: int = 20) -> Tuple[int, bytes]:
    req = urllib.request.Request(url, headers={"Cache-Control": "no-cache", "Pragma": "no-cache"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as err:
        return err.code, b""


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Overí HTTP 200 + SHA-256 pre zmenené/pridané a HTTP 404 pre zmazané súbory na živom webe."
    )
    parser.add_argument("--commit", default="HEAD", help="Git commit na overenie (predvolene: HEAD).")
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL, help="Základná URL živého webu.")
    parser.add_argument("--retries", type=int, default=3, help="Počet pokusov pri nesúlade CDN (predvolene: 3).")
    parser.add_argument("--delay", type=float, default=5.0, help="Pauza v sekundách medzi pokusmi.")
    args = parser.parse_args()

    repo = find_repo_root()
    base_url = args.base_url.rstrip("/") + "/"
    modified, deleted = collect_commit_changes(repo, args.commit)

    if not modified and not deleted:
        print(f"=== over-nasadenie.py · PASS (commit: {args.commit}, žiadne webové súbory na kontrolu) ===")
        return 0

    sha_ok: List[str] = []
    del_ok: List[str] = []
    pending_mod = list(modified)
    pending_del = list(deleted)
    last_errors: List[str] = []

    for attempt in range(1, max(1, args.retries) + 1):
        ts = f"{int(time.time())}-{attempt}"
        next_mod: List[str] = []
        next_del: List[str] = []
        last_errors = []

        for path in pending_mod:
            local_bytes = git_blob_bytes(repo, args.commit, path)
            local_sha = hashlib.sha256(local_bytes).hexdigest()
            url = base_url + urllib.parse.quote(path, safe="/") + f"?t={ts}"
            try:
                status, remote_bytes = fetch_url(url)
            except Exception as exc:
                last_errors.append(f"ERR  {path}: {exc}")
                next_mod.append(path)
                continue
            remote_sha = hashlib.sha256(remote_bytes).hexdigest() if status == 200 else "-"
            if status == 200 and local_sha == remote_sha:
                print(f"OK   HTTP 200 {path} sha256={local_sha[:12]} ({len(local_bytes)} B)")
                sha_ok.append(path)
            else:
                last_errors.append(
                    f"FAIL HTTP {status} {path} local={local_sha[:12]} live={remote_sha[:12]}"
                )
                next_mod.append(path)

        for path in pending_del:
            url = base_url + urllib.parse.quote(path, safe="/") + f"?t={ts}"
            try:
                status, _ = fetch_url(url)
            except Exception as exc:
                last_errors.append(f"ERR  {path}: {exc}")
                next_del.append(path)
                continue
            if status == 404:
                print(f"OK   HTTP 404 {path} (odstránené)")
                del_ok.append(path)
            else:
                last_errors.append(f"FAIL HTTP {status} {path} (očakávané 404)")
                next_del.append(path)

        pending_mod = next_mod
        pending_del = next_del
        if not pending_mod and not pending_del:
            break
        if attempt < max(1, args.retries):
            print(f"[INFO] Pokus {attempt}/{args.retries}: zostáva {len(pending_mod) + len(pending_del)} súborov, čakám {args.delay:.0f} s...")
            time.sleep(args.delay)

    for err in last_errors:
        print(err)

    passed = not pending_mod and not pending_del
    tag = "PASS" if passed else "FAIL"
    print(
        f"=== over-nasadenie.py · {tag} (commit: {args.commit}) · "
        f"{len(sha_ok)}/{len(modified)} SHA-256, {len(del_ok)}/{len(deleted)} HTTP 404 ==="
    )
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())
