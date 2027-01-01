#!/usr/bin/env python3
"""Spúšťač aktívnych Node testov Mestečka vedomostí.

Predvolene spúšťa rýchle aktívne testy (bez Playwrightu, s `--jobs 4` nad čistými Node testami) a oddeľuje:
- historické/CLI testy v `HISTORIC_SKIP` (iba s `--vsetky`),
- ťažké hromadné bankové testy v `HEAVY_BANK_TESTS` (s `--banky` alebo `--vsetky`),
- vyčerpávajúci 63-bunkový test `tests/vlna4-vyber.mjs` v `EXHAUSTIVE_TESTS` (`--banky` = 3 reprezentatívne `CELL=` bunky; `--vyber` / `--vsetky` = všetkých 63 buniek paralelne po `CELL=`).

Použitie:
  python3 tools/qa/spusti-node-testy.py [--banky] [--vyber] [--vsetky] [--jobs N] [--timeout N]
"""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Dict, List, Optional, Tuple

HISTORIC_SKIP: Dict[str, str] = {
    "tests/vlna1-runtime.mjs": "zdieľaný pomocný modul (nie samostatný test)",
    "tests/zvieratka-krok.cjs": "vyžaduje CLI priečinok z tools/zvieratka/kontakty.py",
    "tests/vlna1-hra.mjs": "historická asercia pred refaktorom ('bezZamku' vs. 'dostupne')",
    "tests/vlna1-obnova.mjs": "odkazuje na starý commit b6a1ebe bez hra/js/garaz-kos.mjs",
    "tests/vlna1-r2.mjs": "historické textové hľadanie 'const incomeTab=' v hra/js/ui.js",
}

HEAVY_BANK_TESTS: Dict[str, str] = {
    "tests/vlna1-a1.mjs": "plný akceptačný test banky otázok (~20 s, spusti s --banky)",
    "tests/vlna1-a2.mjs": "vyhodnocovanie všetkých možností banky (~44 s, spusti s --banky)",
    "tests/vlna1-b.mjs": "kontrola revízií banky a balíkov Futbal/Preteky (~28 s, spusti s --banky)",
    "tests/vlna1-cykly.mjs": "ťažký vyčerpávajúci test cyklov nad celou bankou otázok (spusti s --banky)",
    "tests/vlna1-prechody.mjs": "prechody ročníkov nad celou bankou (~42 s, spusti s --banky)",
    "tests/vlna1-sport.mjs": "kontrola všetkých buniek indexu pre šport (~40 s, spusti s --banky)",
}

EXHAUSTIVE_TESTS: Dict[str, str] = {
    "tests/vlna4-vyber.mjs": "vyčerpávajúci výber nad 63 bunkami (s --banky bežia 3 reprezentatívne bunky; všetkých 63 cez --vyber)",
}

DEFAULT_VYBER_CELLS: Tuple[str, ...] = ("sk/2", "en/6", "de/4")


def find_repo_root() -> Path:
    r = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True)
    if r.returncode != 0 or not r.stdout.strip():
        return Path.cwd().resolve()
    return Path(r.stdout.strip()).resolve()


def load_all_vyber_cells(repo: Path) -> List[str]:
    idx = json.loads((repo / "hra/garaz-kos/index.json").read_text(encoding="utf-8"))
    return sorted(idx["cells"].keys())


def run_one(
    node_bin: str,
    repo: Path,
    rel: str,
    timeout_s: int,
    *,
    label: Optional[str] = None,
    env_extra: Optional[Dict[str, str]] = None,
) -> Tuple[str, str, float, str]:
    display = label or rel
    env = {**os.environ, **env_extra} if env_extra else None
    t0 = time.monotonic()
    try:
        r = subprocess.run(
            [node_bin, rel],
            cwd=str(repo),
            env=env,
            capture_output=True,
            text=True,
            timeout=timeout_s,
        )
        dt = time.monotonic() - t0
        if r.returncode == 0:
            return display, "PASS", dt, ""
        err = (r.stderr or r.stdout).strip().splitlines()
        msg = " | ".join(err[:2])[:180]
        return display, "FAIL", dt, msg
    except subprocess.TimeoutExpired:
        return display, "TIME", float(timeout_s), f"timeout po {timeout_s} s"


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Spustí rýchle aktívne Node testy v tests/ (*.mjs, *.cjs); ťažké bankové testy cez --banky a všetkých 63 buniek vlna4-vyber cez --vyber."
    )
    parser.add_argument(
        "--banky",
        action="store_true",
        help="Zahrnie aj 6 ťažkých bankových testov (vlna1-*) a 3 reprezentatívne CELL= rezy vlna4-vyber.mjs (sk/2, en/6, de/4).",
    )
    parser.add_argument(
        "--vyber",
        action="store_true",
        help="Spustí všetkých 63 buniek tests/vlna4-vyber.mjs paralelne po CELL=.",
    )
    parser.add_argument("--vsetky", action="store_true", help="Spustí aj historické, pomocné, ťažké bankové testy a všetkých 63 buniek vlna4-vyber.mjs.")
    parser.add_argument(
        "--jobs",
        type=int,
        default=4,
        help="Počet paralelných workerov pre čisté Node testy (predvolene: 4; 1 = sekvenčne). Nikdy pre Playwright.",
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=None,
        help="Limit v sekundách na jednu úlohu (predvolene: 120 pre rýchly beh/--vyber, 420 pre --banky/--vsetky).",
    )
    args = parser.parse_args()
    timeout_s = args.timeout if args.timeout is not None else (420 if (args.banky or args.vsetky) else 120)
    jobs = max(1, args.jobs)

    node_bin = shutil.which("node")
    if not node_bin:
        print("[FAIL] `node` nie je dostupný v PATH.", file=sys.stderr)
        return 1

    repo = find_repo_root()
    tasks: List[Tuple[str, str, Optional[Dict[str, str]]]] = []
    skipped_hist: List[str] = []
    skipped_heavy: List[str] = []
    skipped_exhaustive: List[str] = []

    vyber_only = args.vyber and not args.banky and not args.vsetky
    if vyber_only:
        for cell in load_all_vyber_cells(repo):
            tasks.append(("tests/vlna4-vyber.mjs", f"tests/vlna4-vyber.mjs [CELL={cell}]", {"CELL": cell}))
    else:
        all_files = sorted(
            list((repo / "tests").glob("*.mjs")) + list((repo / "tests").glob("*.cjs"))
        )
        for path in all_files:
            rel = path.relative_to(repo).as_posix()
            if not args.vsetky and rel in HISTORIC_SKIP:
                skipped_hist.append(rel)
            elif not (args.banky or args.vsetky) and rel in HEAVY_BANK_TESTS:
                skipped_heavy.append(rel)
            elif rel in EXHAUSTIVE_TESTS:
                if args.vyber or args.vsetky:
                    for cell in load_all_vyber_cells(repo):
                        tasks.append((rel, f"{rel} [CELL={cell}]", {"CELL": cell}))
                elif args.banky:
                    for cell in DEFAULT_VYBER_CELLS:
                        tasks.append((rel, f"{rel} [CELL={cell}]", {"CELL": cell}))
                else:
                    skipped_exhaustive.append(rel)
            else:
                tasks.append((rel, rel, None))

    passed = 0
    failed: List[str] = []
    results: Dict[str, Tuple[str, float, str]] = {}
    t_all = time.monotonic()
    skipped_total = len(skipped_hist) + len(skipped_heavy) + len(skipped_exhaustive)

    print(
        f"=== spusti-node-testy.py · spúšťam {len(tasks)} testov (preskočené: {skipped_total}, jobs: {jobs}, limit: {timeout_s} s) ===",
        flush=True,
    )
    if jobs == 1:
        for rel, label, env_extra in tasks:
            _, status, dt, msg = run_one(node_bin, repo, rel, timeout_s, label=label, env_extra=env_extra)
            results[label] = (status, dt, msg)
    else:
        with ThreadPoolExecutor(max_workers=jobs) as pool:
            futs = [
                pool.submit(run_one, node_bin, repo, rel, timeout_s, label=label, env_extra=env_extra)
                for rel, label, env_extra in tasks
            ]
            for fut in as_completed(futs):
                label, status, dt, msg = fut.result()
                results[label] = (status, dt, msg)

    for _, label, _ in tasks:
        status, dt, msg = results[label]
        if status == "PASS":
            passed += 1
            print(f"  PASS  {dt:5.2f}s  {label}", flush=True)
        elif status == "FAIL":
            failed.append(f"{label} :: {msg}")
            print(f"  FAIL  {dt:5.2f}s  {label} :: {msg}", flush=True)
        else:
            failed.append(f"{label} :: {msg}")
            print(f"  TIME  {timeout_s:3d}s+  {label}", flush=True)

    if skipped_heavy:
        print(
            f"Preskočené ťažké bankové testy ({len(skipped_heavy)}) — spusti s --banky pri zmene hra/data/, hra/garaz-kos/ alebo spolocny-kos.js:",
            flush=True,
        )
        for rel in skipped_heavy:
            print(f"  SKIP  {rel} — {HEAVY_BANK_TESTS[rel]}", flush=True)

    if skipped_exhaustive:
        print(
            f"Preskočené vyčerpávajúce testy ({len(skipped_exhaustive)}) — --banky (3 bunky) alebo --vyber (všetkých 63 buniek paralelne):",
            flush=True,
        )
        for rel in skipped_exhaustive:
            print(f"  SKIP  {rel} — {EXHAUSTIVE_TESTS[rel]}", flush=True)

    if skipped_hist:
        print(f"Preskočené historické/pomocné ({len(skipped_hist)}):", flush=True)
        for rel in skipped_hist:
            print(f"  SKIP  {rel} — {HISTORIC_SKIP[rel]}", flush=True)

    total_dt = time.monotonic() - t_all
    tag = "PASS" if not failed else "FAIL"
    print(f"=== spusti-node-testy.py · {tag} · {passed}/{len(tasks)} PASS ({total_dt:.1f} s) ===", flush=True)
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
