#!/usr/bin/env python3
"""Spúšťač aktívnych Node testov Mestečka vedomostí.

Predvolene spúšťa rýchle aktívne testy (bez Playwrightu, s `--jobs 4` nad čistými Node testami) a oddeľuje:
- historické/CLI testy v `HISTORIC_SKIP` (iba s `--vsetky`),
- ťažké hromadné bankové testy v `HEAVY_BANK_TESTS` (s `--banky` alebo `--vsetky`).

Použitie:
  python3 tools/qa/spusti-node-testy.py [--banky] [--vsetky] [--jobs N] [--timeout N]
"""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Dict, List, Tuple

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
    "tests/vlna4-vyber.mjs": "ťažký štatistický výber nad celou 28 777-kartovou bankou (spusti s --banky)",
}


def find_repo_root() -> Path:
    r = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True)
    if r.returncode != 0 or not r.stdout.strip():
        return Path.cwd().resolve()
    return Path(r.stdout.strip()).resolve()


def run_one(node_bin: str, repo: Path, rel: str, timeout_s: int) -> Tuple[str, str, float, str]:
    t0 = time.monotonic()
    try:
        r = subprocess.run(
            [node_bin, rel],
            cwd=str(repo),
            capture_output=True,
            text=True,
            timeout=timeout_s,
        )
        dt = time.monotonic() - t0
        if r.returncode == 0:
            return rel, "PASS", dt, ""
        err = (r.stderr or r.stdout).strip().splitlines()
        msg = " | ".join(err[:2])[:180]
        return rel, "FAIL", dt, msg
    except subprocess.TimeoutExpired:
        return rel, "TIME", float(timeout_s), f"timeout po {timeout_s} s"


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Spustí rýchle aktívne Node testy v tests/ (*.mjs, *.cjs); ťažké bankové testy cez --banky."
    )
    parser.add_argument(
        "--banky",
        action="store_true",
        help="Zahrnie aj ťažké bankové testy (vlna1-*, vlna4-vyber.mjs) pri zmene hra/data/, hra/garaz-kos/ alebo spolocny-kos.js.",
    )
    parser.add_argument("--vsetky", action="store_true", help="Spustí aj historické, pomocné a ťažké bankové súbory.")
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
        help="Limit v sekundách na jeden test (predvolene: 120 pre rýchly beh, 420 pre --banky/--vsetky).",
    )
    args = parser.parse_args()
    timeout_s = args.timeout if args.timeout is not None else (420 if (args.banky or args.vsetky) else 120)
    jobs = max(1, args.jobs)

    node_bin = shutil.which("node")
    if not node_bin:
        print("[FAIL] `node` nie je dostupný v PATH.", file=sys.stderr)
        return 1

    repo = find_repo_root()
    all_files = sorted(
        list((repo / "tests").glob("*.mjs")) + list((repo / "tests").glob("*.cjs"))
    )

    to_run: List[str] = []
    skipped_hist: List[str] = []
    skipped_heavy: List[str] = []
    for path in all_files:
        rel = path.relative_to(repo).as_posix()
        if not args.vsetky and rel in HISTORIC_SKIP:
            skipped_hist.append(rel)
        elif not (args.banky or args.vsetky) and rel in HEAVY_BANK_TESTS:
            skipped_heavy.append(rel)
        else:
            to_run.append(rel)

    passed = 0
    failed: List[str] = []
    results: Dict[str, Tuple[str, float, str]] = {}
    t_all = time.monotonic()
    skipped_total = len(skipped_hist) + len(skipped_heavy)

    print(
        f"=== spusti-node-testy.py · spúšťam {len(to_run)} testov (preskočené: {skipped_total}, jobs: {jobs}, limit: {timeout_s} s) ===",
        flush=True,
    )
    if jobs == 1:
        for rel in to_run:
            _, status, dt, msg = run_one(node_bin, repo, rel, timeout_s)
            results[rel] = (status, dt, msg)
    else:
        with ThreadPoolExecutor(max_workers=jobs) as pool:
            futs = [pool.submit(run_one, node_bin, repo, rel, timeout_s) for rel in to_run]
            for fut in as_completed(futs):
                rel, status, dt, msg = fut.result()
                results[rel] = (status, dt, msg)

    for rel in to_run:
        status, dt, msg = results[rel]
        if status == "PASS":
            passed += 1
            print(f"  PASS  {dt:5.2f}s  {rel}", flush=True)
        elif status == "FAIL":
            failed.append(f"{rel} :: {msg}")
            print(f"  FAIL  {dt:5.2f}s  {rel} :: {msg}", flush=True)
        else:
            failed.append(f"{rel} :: {msg}")
            print(f"  TIME  {timeout_s:3d}s+  {rel}", flush=True)

    if skipped_heavy:
        print(
            f"Preskočené ťažké bankové testy ({len(skipped_heavy)}) — spusti s --banky pri zmene hra/data/, hra/garaz-kos/ alebo spolocny-kos.js:",
            flush=True,
        )
        for rel in skipped_heavy:
            print(f"  SKIP  {rel} — {HEAVY_BANK_TESTS[rel]}", flush=True)

    if skipped_hist:
        print(f"Preskočené historické/pomocné ({len(skipped_hist)}):", flush=True)
        for rel in skipped_hist:
            print(f"  SKIP  {rel} — {HISTORIC_SKIP[rel]}", flush=True)

    total_dt = time.monotonic() - t_all
    tag = "PASS" if not failed else "FAIL"
    print(f"=== spusti-node-testy.py · {tag} · {passed}/{len(to_run)} PASS ({total_dt:.1f} s) ===", flush=True)
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
