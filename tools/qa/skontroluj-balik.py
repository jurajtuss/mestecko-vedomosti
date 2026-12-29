#!/usr/bin/env python3
"""Rýchla pred-náhľadová QA kontrola balíka Mestečka vedomostí.

Bez externých závislostí (len štandardná knižnica Python + git + node --check).
Overuje oproti základnej vetve (--base main):
1. Chránené cesty (`game/`, `hra/css/styl.css` bez --povolit-chranene) a priečinok `-`.
2. Aktualizované cache-bustery `?v=` v `hra/index.html`, `hra/js/zive-mesto.js`,
   `hra/js/futbal-most.js`, `futbal/index.html` a synchronizáciu `katalog.js` pre parcely.
   (Zmazané súbory sa z `?v=` kontroly automaticky vynechávajú.)
3. Zvýšenie `CACHE_NAME` v `sw.js` pri zmene herných súborov (obchádza iba `--bez-sw`).
4. Žiadny balast v zozname zmien (`__pycache__/`, `*.pyc`/`*.pyo`, zatúlané `--*` priečinky).
5. Existenciu každej URL z `SHELL_URLS` v `sw.js` na disku (`SW SHELL_URLS`).
6. Ochranu pred opätovným zavlečením mŕtvych pre-2K odkazov do herného kódu.
7. Syntax JS/MJS/CJS súborov cez `node --check`.
"""
from __future__ import annotations

import argparse
import json
import posixpath
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple
from urllib.parse import parse_qs, urlsplit

LOADERS = (
    "hra/index.html",
    "hra/js/zive-mesto.js",
    "hra/js/futbal-most.js",
    "futbal/index.html",
    "preteky/index.html",
    "hra/js/banky-loader.js",
    "sw.js",
    "futbal/otazky/kos-vyber.mjs",
    "futbal/host.mjs",
    "futbal/vstup.mjs",
    "preteky/kos-preteky.mjs",
    "preteky/stav-kola.js",
    "preteky/k5.js",
    "preteky/garaz-k5.js",
    "hra/js/sport-riesenia.mjs",
    "hra/js/garaz-l1.js",
    "hra/tovarne/dielna.js",
    "hra/pristav/hra.mjs",
    "hra/pristav/most.js",
    "hra/js/obchod-panel.js",
    "hra/js/stavebny-panel.js",
)

RUNTIME_PREFIXES = (
    "hra/index.html",
    "hra/js/",
    "hra/css/",
    "hra/data/",
    "hra/lang/",
    "hra/dom/",
    "hra/tovarne/",
    "hra/pristav/",
    "hra/garaz-l1/",
    "hra/garaz-kos/",
    "hra/assets/",
    "ostrov.js",
    "katalog.js",
    "assets2k/",
    "futbal/",
    "preteky/",
)

LEGACY_PATTERNS = (
    "assets/ozdoby.webp.js",
    "assets/rozsirenia-den.webp.js",
    "assets/rozsirenia-noc.webp.js",
    "assets/garaz-l5-prazdny-box.js",
    "MestoGarazL5PrazdnyBox",
    "MestoOstrov.picture(",
    "MestoOstrov.atlasData(",
)

HREF_SRC_RE = re.compile(r"""(?:src|href)\s*=\s*["']([^"']+)["']""", re.IGNORECASE)
ART2K_RE = re.compile(r"""art2k\(\s*["']([^"']+)["']\s*\)""")
NEW_URL_RE = re.compile(r"""new\s+URL\(\s*["']([^"']+)["']""")
BANK_DATA_RE = re.compile(r"""["'](data/[^"']+)["']""")
JS_IMPORT_RE = re.compile(r"""(?:from\s+|import\s*\(\s*)["']([^"']+)["']""")
LOC_NAV_RE = re.compile(r"""location\.(?:assign|replace)\(\s*["']([^"']+)["']""")
SW_CACHE_RE = re.compile(r"""const\s+CACHE_NAME\s*=\s*["']([^"']+)["']""")
SW_SHELL_RE = re.compile(r"""const\s+SHELL_URLS\s*=\s*\[([\s\S]*?)\];""")


def run_git(repo: Path, args: List[str], check: bool = False) -> subprocess.CompletedProcess:
    return subprocess.run(
        ["git", *args],
        cwd=str(repo),
        capture_output=True,
        text=True,
        check=check,
    )


def find_repo_root() -> Path:
    r = subprocess.run(
        ["git", "rev-parse", "--show-toplevel"],
        capture_output=True,
        text=True,
    )
    if r.returncode != 0 or not r.stdout.strip():
        return Path.cwd().resolve()
    return Path(r.stdout.strip()).resolve()


def normalize_rel(base_file: str, ref: str) -> Tuple[Optional[str], Optional[str]]:
    """Resolve a local relative URL to (repo_rel_path, v_query_value_or_none)."""
    ref = ref.strip()
    if not ref or ref.startswith(("http://", "https://", "data:", "mailto:", "#", "//")):
        return None, None
    parsed = urlsplit(ref)
    path_part = parsed.path
    if not path_part:
        return None, None
    base_dir = posixpath.dirname(base_file)
    norm = posixpath.normpath(posixpath.join(base_dir, path_part))
    if norm.startswith("../") or norm == "..":
        return None, None
    qs = parse_qs(parsed.query)
    v_val = qs["v"][0] if "v" in qs and qs["v"] else None
    return norm, v_val


def extract_loader_refs(loader_path: str, content: str) -> Dict[str, List[Tuple[str, Optional[str]]]]:
    """Return mapping repo_rel_path -> list of (loader_path, v_value_or_none)."""
    refs: Dict[str, List[Tuple[str, Optional[str]]]] = {}

    def add(rel: Optional[str], v_val: Optional[str]) -> None:
        if not rel:
            return
        refs.setdefault(rel, []).append((loader_path, v_val))

    if loader_path.endswith(".html"):
        for m in HREF_SRC_RE.finditer(content):
            rel, v_val = normalize_rel(loader_path, m.group(1))
            add(rel, v_val)
    elif loader_path == "hra/js/zive-mesto.js":
        for m in ART2K_RE.finditer(content):
            raw = m.group(1)
            parsed = urlsplit(raw)
            if not parsed.path:
                continue
            norm = posixpath.normpath(posixpath.join("assets2k", parsed.path))
            qs = parse_qs(parsed.query)
            v_val = qs["v"][0] if "v" in qs and qs["v"] else None
            add(norm, v_val)
        for m in NEW_URL_RE.finditer(content):
            rel, v_val = normalize_rel(loader_path, m.group(1))
            add(rel, v_val)
    elif loader_path == "hra/js/futbal-most.js":
        for m in NEW_URL_RE.finditer(content):
            rel, v_val = normalize_rel("hra/index.html", m.group(1))
            add(rel, v_val)
    elif loader_path == "hra/js/banky-loader.js":
        for m in BANK_DATA_RE.finditer(content):
            rel, v_val = normalize_rel("hra/index.html", m.group(1))
            add(rel, v_val)
    elif loader_path == "sw.js":
        sm = SW_SHELL_RE.search(content)
        if sm:
            for raw in re.findall(r"""["']([^"']+)["']""", sm.group(1)):
                if "?v=" not in raw:
                    continue
                rel, v_val = normalize_rel("sw.js", raw)
                add(rel, v_val)
    else:
        for m in JS_IMPORT_RE.finditer(content):
            rel, v_val = normalize_rel(loader_path, m.group(1))
            add(rel, v_val)
        for m in LOC_NAV_RE.finditer(content):
            rel, v_val = normalize_rel("hra/index.html", m.group(1))
            add(rel, v_val)
    return refs


def read_git_file(repo: Path, rev: str, rel_path: str) -> Optional[str]:
    r = run_git(repo, ["show", f"{rev}:{rel_path}"])
    return r.stdout if r.returncode == 0 else None


def read_worktree_file(repo: Path, rel_path: str) -> Optional[str]:
    fp = repo / rel_path
    if not fp.is_file():
        return None
    try:
        return fp.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return None


def collect_changed_files(repo: Path, base_ref: str) -> Tuple[List[str], bool]:
    changed: Set[str] = set()
    base_ok = run_git(repo, ["rev-parse", "--verify", base_ref]).returncode == 0
    if base_ok:
        r = run_git(repo, ["diff", "--name-only", f"{base_ref}...HEAD"])
        changed.update(ln.strip() for ln in r.stdout.splitlines() if ln.strip())
    for args in (
        ["diff", "--name-only"],
        ["diff", "--cached", "--name-only"],
        ["ls-files", "--others", "--exclude-standard"],
    ):
        r = run_git(repo, args)
        changed.update(ln.strip() for ln in r.stdout.splitlines() if ln.strip())
    return sorted(changed), base_ok


def check_protected(files: List[str], allow_protected: bool) -> List[str]:
    issues: List[str] = []
    for f in files:
        if f == "-" or f.startswith("-/"):
            issues.append(f"Zakázaný nesúvisiaci priečinok `-`: `{f}`")
        elif not allow_protected and (f.startswith("game/") or f == "hra/css/styl.css"):
            issues.append(
                f"Chránená cesta bez `--povolit-chranene`: `{f}`"
            )
    return issues


def check_junk(repo: Path, files: List[str]) -> List[str]:
    issues: List[str] = []
    for f in files:
        if "__pycache__/" in f or f.endswith((".pyc", ".pyo")):
            issues.append(f"Python cache súbor v zmenách: `{f}`")
        elif f.startswith("--"):
            issues.append(f"Zatúlaný priečinok/súbor pripomínajúci CLI prepínač: `{f}`")
    # Also catch stray top-level --* dirs even if empty/ignored
    if repo.is_dir():
        for entry in sorted(repo.iterdir()):
            if entry.name.startswith("--") and entry.name != "--":
                issues.append(f"Zatúlaný koreňový priečinok/súbor: `{entry.name}`")
    return issues


def is_runtime_file(f: str) -> bool:
    return any(f == p or f.startswith(p) for p in RUNTIME_PREFIXES)


def needs_cache_buster(f: str) -> bool:
    if f in ("katalog.js", "ostrov.js", "hra/otazky.js"):
        return True
    return f.startswith((
        "hra/js/", "hra/css/", "hra/lang/", "hra/data/",
        "hra/tovarne/", "hra/pristav/", "assets2k/", "futbal/", "preteky/",
    ))


def check_cache_busters(
    repo: Path, base_ref: str, base_ok: bool, files: List[str]
) -> Tuple[List[str], List[str]]:
    issues: List[str] = []
    warnings: List[str] = []
    if not base_ok:
        warnings.append(f"Základná vetva `{base_ref}` neexistuje — kontrola `?v=` oproti nej preskočená.")
        return issues, warnings

    cur_refs: Dict[str, List[Tuple[str, Optional[str]]]] = {}
    base_refs: Dict[str, List[Tuple[str, Optional[str]]]] = {}
    for loader in LOADERS:
        b_txt = read_git_file(repo, base_ref, loader)
        if b_txt is not None:
            for k, vals in extract_loader_refs(loader, b_txt).items():
                base_refs.setdefault(k, []).extend(vals)
        c_txt = read_worktree_file(repo, loader)
        if c_txt is not None:
            for k, vals in extract_loader_refs(loader, c_txt).items():
                cur_refs.setdefault(k, []).extend(vals)

    futbal_bridge_base = {v for ldr, v in base_refs.get("futbal/index.html", []) if ldr == "hra/js/futbal-most.js"}
    futbal_bridge_cur = {v for ldr, v in cur_refs.get("futbal/index.html", []) if ldr == "hra/js/futbal-most.js"}
    futbal_bridge_bumped = bool(futbal_bridge_cur) and futbal_bridge_cur != futbal_bridge_base

    file_set = set(files)
    for f in files:
        if not needs_cache_buster(f):
            continue
        # Deleted files don't exist in worktree and must not force artificial ?v= bumps.
        if not (repo / f).exists():
            continue
        if f.startswith("assets2k/parcels/"):
            if "katalog.js" not in file_set:
                issues.append(
                    f"Zmenená parcela `{f}`, ale `katalog.js` nebol upravený (`hits` / `parcelRevisions`)."
                )
            continue

        refs_c = cur_refs.get(f, [])
        refs_b = base_refs.get(f, [])
        if refs_c:
            for ldr in sorted({l for l, _ in refs_c}):
                c_vals = [v for l, v in refs_c if l == ldr]
                b_vals = [v for l, v in refs_b if l == ldr]
                if all(v is None for v in c_vals):
                    if ldr in ("hra/index.html", "hra/js/zive-mesto.js") and (
                        f.startswith(("hra/js/", "hra/css/", "assets2k/")) or f in ("katalog.js", "ostrov.js")
                    ):
                        issues.append(
                            f"Chýba `?v=` cache-buster pre `{f}` v `{ldr}`."
                        )
                    elif f.startswith("futbal/") and not futbal_bridge_bumped:
                        issues.append(
                            f"Zmenený `{f}` nemá vlastné `?v=` v `{ldr}` ani zvýšené `?v=` pre `futbal/index.html` v `hra/js/futbal-most.js`."
                        )
                    else:
                        warnings.append(
                            f"Odkaz na `{f}` v `{ldr}` nemá `?v=` cache-buster — skontroluj, či nie je potrebný."
                        )
                else:
                    c_non = {v for v in c_vals if v is not None}
                    b_non = {v for v in b_vals if v is not None}
                    if c_non == b_non:
                        if f.startswith("futbal/") and futbal_bridge_bumped:
                            continue
                        issues.append(
                            f"Nezvýšený `?v=` cache-buster pre `{f}` v `{ldr}` (stále `{sorted(c_non)[0]}`)."
                        )
        elif f.startswith("futbal/") and f.endswith((".js", ".mjs", ".css", ".html")):
            if not futbal_bridge_bumped:
                issues.append(
                    f"Zmenený `{f}`, ale `?v=` pre `futbal/index.html` v `hra/js/futbal-most.js` nebolo zvýšené."
                )
        elif f.startswith("assets2k/") and f.endswith((".webp", ".json")):
            warnings.append(
                f"Asset `{f}` sa priamo nenašiel v statických loaderoch — skontroluj ručne, či má `?v=`."
            )
    return issues, warnings


def check_sw_cache(
    repo: Path, base_ref: str, base_ok: bool, files: List[str], skip_sw: bool
) -> Tuple[List[str], List[str]]:
    issues: List[str] = []
    warnings: List[str] = []
    if skip_sw or not base_ok:
        return issues, warnings
    if not any(is_runtime_file(f) for f in files):
        return issues, warnings

    b_txt = read_git_file(repo, base_ref, "sw.js")
    c_txt = read_worktree_file(repo, "sw.js")
    if b_txt is None or c_txt is None:
        warnings.append("`sw.js` sa nepodarilo načítať pre kontrolu `CACHE_NAME`.")
        return issues, warnings

    bm = SW_CACHE_RE.search(b_txt)
    cm = SW_CACHE_RE.search(c_txt)
    if not cm:
        issues.append("V `sw.js` chýba definícia `const CACHE_NAME = \"...\";`.")
    elif bm and cm.group(1) == bm.group(1):
        issues.append(
            f"Zmenené herné súbory, ale `CACHE_NAME` v `sw.js` nebolo zvýšené (stále `{cm.group(1)}`)."
        )
    return issues, warnings


def check_sw_shell_urls(repo: Path) -> List[str]:
    issues: List[str] = []
    txt = read_worktree_file(repo, "sw.js")
    if txt is None:
        return issues
    m = re.search(r"""const\s+SHELL_URLS\s*=\s*\[([\s\S]*?)\];""", txt)
    if not m:
        issues.append("V `sw.js` chýba definícia `SHELL_URLS`.")
        return issues
    for raw in re.findall(r"""["']([^"']+)["']""", m.group(1)):
        clean = urlsplit(raw).path.lstrip("./")
        if not clean or not (repo / clean).is_file():
            issues.append(f"Neexistujúca URL v `sw.js` `SHELL_URLS`: `{raw}` (`{clean}`).")
    return issues


def check_legacy_refs(repo: Path, files: List[str]) -> List[str]:
    issues: List[str] = []
    for f in files:
        if not is_runtime_file(f) or not f.endswith((".js", ".mjs", ".html")):
            continue
        txt = read_worktree_file(repo, f)
        if txt is None:
            continue
        for pat in LEGACY_PATTERNS:
            if pat in txt:
                issues.append(f"Zavlečený mŕtvy pre-2K odkaz `{pat}` v `{f}`.")
    return issues


def check_js_syntax(repo: Path, files: List[str]) -> Tuple[List[str], List[str]]:
    issues: List[str] = []
    warnings: List[str] = []
    node_bin = shutil.which("node")
    js_files = [
        f for f in files
        if f.endswith((".js", ".mjs", ".cjs")) and (repo / f).is_file()
    ]
    if not js_files:
        return issues, warnings
    if not node_bin:
        warnings.append("`node` nie je dostupný — kontrola syntaxe JS preskočená.")
        return issues, warnings
    for f in js_files:
        r = subprocess.run(
            [node_bin, "--check", str(repo / f)],
            capture_output=True,
            text=True,
        )
        if r.returncode != 0:
            err = (r.stderr or r.stdout).strip().splitlines()
            first = err[0] if err else "neznáma chyba syntaxe"
            issues.append(f"JS syntax chyba v `{f}`: {first}")
    return issues, warnings


def check_questions(repo: Path, files: List[str]) -> Tuple[List[str], List[str]]:
    if not any(f.startswith(("hra/data/", "hra/garaz-kos/")) for f in files):
        return [], []
    script = repo / "tools" / "qa" / "skontroluj-otazky.py"
    if not script.is_file():
        return [], ["Chýba `tools/qa/skontroluj-otazky.py` — kontrola otázok preskočená."]
    r = subprocess.run(
        [sys.executable, str(script), "--json"],
        cwd=str(repo),
        capture_output=True,
        text=True,
    )
    try:
        payload = json.loads(r.stdout)
    except Exception:
        return [f"Kontrola otázok zlyhala (exit {r.returncode}): {(r.stderr or r.stdout).strip()[:200]}"], []
    issues = [f"Otázky: {i}" for i in payload.get("issues", [])[:15]]
    if len(payload.get("issues", [])) > 15:
        issues.append(f"Otázky: ... (+{len(payload['issues']) - 15} ďalších chýb)")
    return issues, payload.get("warnings", [])


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Rýchla QA kontrola balíka (chránené cesty, `?v=`, `sw.js`, balast, pre-2K odkazy, JS syntax, otázky)."
    )
    parser.add_argument("--base", default="main", help="Základná git vetva/commit (predvolene: main).")
    parser.add_argument(
        "--povolit-chranene",
        action="store_true",
        help="Povolí úpravy `game/` alebo `hra/css/styl.css` (iba na výslovný pokyn Juraja).",
    )
    parser.add_argument(
        "--bez-sw",
        action="store_true",
        help="Preskočí kontrolu zvýšenia `CACHE_NAME` v `sw.js`.",
    )
    parser.add_argument("--json", action="store_true", help="Vypíše výsledok vo formáte JSON.")
    args = parser.parse_args()

    repo = find_repo_root()
    branch = run_git(repo, ["branch", "--show-current"]).stdout.strip() or "(detached)"
    files, base_ok = collect_changed_files(repo, args.base)

    prot_issues = check_protected(files, args.povolit_chranene)
    junk_issues = check_junk(repo, files)
    cb_issues, cb_warns = check_cache_busters(repo, args.base, base_ok, files)
    sw_issues, sw_warns = check_sw_cache(repo, args.base, base_ok, files, args.bez_sw)
    sw_shell_issues = check_sw_shell_urls(repo)
    leg_issues = check_legacy_refs(repo, files)
    js_issues, js_warns = check_js_syntax(repo, files)
    q_issues, q_warns = check_questions(repo, files)

    all_issues = prot_issues + junk_issues + cb_issues + sw_issues + sw_shell_issues + leg_issues + js_issues + q_issues
    all_warns = cb_warns + sw_warns + js_warns + q_warns
    passed = not all_issues

    report = {
        "status": "PASS" if passed else "FAIL",
        "branch": branch,
        "base": args.base,
        "filesCount": len(files),
        "files": files,
        "checks": {
            "protectedPaths": "PASS" if not prot_issues else "FAIL",
            "junkFiles": "PASS" if not junk_issues else "FAIL",
            "cacheBusters": "PASS" if not cb_issues else "FAIL",
            "swCache": "PASS" if not sw_issues else "FAIL",
            "swShellUrls": "PASS" if not sw_shell_issues else "FAIL",
            "legacyRefs": "PASS" if not leg_issues else "FAIL",
            "jsSyntax": "PASS" if not js_issues else "FAIL",
            "questions": "PASS" if not q_issues else "FAIL",
        },
        "issues": all_issues,
        "warnings": all_warns,
    }

    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print(f"=== skontroluj-balik.py · {report['status']} (vetva: {branch}, základ: {args.base}) ===")
        print(f"Chránené cesty : {report['checks']['protectedPaths']}")
        print(f"Balast/cache   : {report['checks']['junkFiles']}")
        print(f"Cache-bustery  : {report['checks']['cacheBusters']}")
        print(f"SW CACHE_NAME  : {report['checks']['swCache']}")
        print(f"SW SHELL_URLS  : {report['checks']['swShellUrls']}")
        print(f"Legacy odkazy  : {report['checks']['legacyRefs']}")
        print(f"JS syntax      : {report['checks']['jsSyntax']}")
        print(f"Kontrola otázok: {report['checks']['questions']}")
        print(f"Dotknuté súbory ({len(files)}):")
        for f in files:
            print(f"  - {f}")
        if not files:
            print("  (žiadne zmeny oproti základu)")
        for w in all_warns:
            print(f"[WARN] {w}")
        for i in all_issues:
            print(f"[FAIL] {i}")

    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())
