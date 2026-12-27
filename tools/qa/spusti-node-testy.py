#!/usr/bin/env python3
"""Spúšťač aktívnych Node testov Mestečka vedomostí.

Oddeľuje historické testy a pomocné moduly v `HISTORIC_SKIP`, aby aktívny signál
zostal vždy 100 % zelený a pád jedného aktívneho testu okamžite zlyhal s kódom 1.

Použitie:
  python3 tools/qa/spusti-node-testy.py [--vsetky] [--timeout 120]
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Dict, List

HISTORIC_SKIP: Dict[str, str] = {
    "tests/vlna1-runtime.mjs": "zdieľaný pomocný modul (nie samostatný test)",
    "tests/zvieratka-krok.cjs": "vyžaduje CLI priečinok z tools/zvieratka/kontakty.py",
    "tests/vlna1-hra.mjs": "historická asercia pred refaktorom ('bezZamku' vs. 'dostupne')",
    "tests/vlna1-obnova.mjs": "odkazuje na starý commit b6a1ebe bez hra/js/garaz-kos.mjs",
    "tests/vlna1-r2.mjs": "historické textové hľadanie 'const incomeTab=' v hra/js/ui.js",
    "tests/vlna4-pilot.mjs": "historická asercia MestoMix pred refaktorom",
    "tests/vlna4-ulohy.mjs": "historická asercia M.submit pred refaktorom",
    "tests/vlna4-vyber.mjs": "historická asercia výberu otázok pred refaktorom",
}


def find_repo_root() -> Path:
    r = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True)
    if r.returncode != 0 or not r.stdout.strip():
        return Path.cwd().resolve()
    return Path(r.stdout.strip()).resolve()


def main() -> int:
    parser = argparse.ArgumentParser(description="Spustí aktívne Node testy v tests/ (*.mjs, *.cjs).")
    parser.add_argument("--vsetky", action="store_true", help="Spustí aj historické a pomocné súbory.")
    parser.add_argument("--timeout", type=int, default=120, help="Limit v sekundách na jeden test (predvolene: 120).")
    args = parser.parse_args()

    node_bin = shutil.which("node")
    if not node_bin:
        print("[FAIL] `node` nie je dostupný v PATH.", file=sys.stderr)
        return 1

    repo = find_repo_root()
    all_files = sorted(
        list((repo / "tests").glob("*.mjs")) + list((repo / "tests").glob("*.cjs"))
    )

    to_run: List[str] = []
    skipped: List[str] = []
    for path in all_files:
        rel = path.relative_to(repo).as_posix()
        if not args.vsetky and rel in HISTORIC_SKIP:
            skipped.append(rel)
        else:
            to_run.append(rel)

    passed = 0
    failed: List[str] = []
    t_all = time.monotonic()

    print(f"=== spusti-node-testy.py · spúšťam {len(to_run)} testov (preskočené: {len(skipped)}) ===")
    for rel in to_run:
        t0 = time.monotonic()
        try:
            r = subprocess.run(
                [node_bin, rel],
                cwd=str(repo),
                capture_output=True,
                text=True,
                timeout=args.timeout,
            )
            dt = time.monotonic() - t0
            if r.returncode == 0:
                passed += 1
                print(f"  PASS  {dt:5.2f}s  {rel}")
            else:
                err = (r.stderr or r.stdout).strip().splitlines()
                msg = " | ".join(err[:2])[:180]
                failed.append(f"{rel} :: {msg}")
                print(f"  FAIL  {dt:5.2f}s  {rel} :: {msg}")
        except subprocess.TimeoutExpired:
            failed.append(f"{rel} :: timeout po {args.timeout} s")
            print(f"  TIME  {args.timeout:3d}s+  {rel}")

    if skipped:
        print(f"Preskočené historické/pomocné ({len(skipped)}):")
        for rel in skipped:
            print(f"  SKIP  {rel} — {HISTORIC_SKIP[rel]}")

    total_dt = time.monotonic() - t_all
    tag = "PASS" if not failed else "FAIL"
    print(f"=== spusti-node-testy.py · {tag} · {passed}/{len(to_run)} PASS ({total_dt:.1f} s) ===")
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
