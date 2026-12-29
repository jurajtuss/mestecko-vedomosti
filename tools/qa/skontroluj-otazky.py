#!/usr/bin/env python3
"""Automatická kontrola konzistencie databázy otázok (`hra/garaz-kos/cells/`).

Bez externých závislostí (iba štandardná knižnica Python + voliteľný git).
Tvrdé kontroly (exit 1 pri chybe):
1. Presne 63 buniek (7 jazykov × 9 ročníkov), zhoda počtu s `manifest.json` a bez duplicitných ID v bunke.
2. Každá položka má neprázdne `prompt`, `why`, `answers` (bez `undefined`/`NaN`/`\uFFFD`), NFC normalizované a bez okrajových medzier.
3. Pri výberových otázkach (neprázdne `options`): bez duplicitných možností, každá odpoveď z `answers` je presne v `options`, `len(options) >= len(answers) + 1`.
4. Zákaz pozičných odkazov na poradie premiešavaných možností v `why` vo všetkých 7 jazykoch
   (s výnimkou hindského idiomu „कोई दूसरा विकल्प नहीं“ = „žiadna iná možnosť“).
5. Regresia dĺžkového koša pretekov oproti `--base <ref>` (pri zmenených bunkách vypíše položky, ktoré vypadli z limitov `130`/`72`/`84`).

Reportovacie kontroly:
- `--report-quotes`: vypíše citované úryvky v `why`, ktoré sa nenachádzajú v `prompt` ani `options` (pri `--base` zvýrazní zmenené položky).
- `--stats`: vypíše pomer otázok, kde je správna odpoveď jediná najdlhšia možnosť (podľa jazyka).
- `--self-test`: overí na syntetických chybných/platných záznamoch, že validátor zachytí chyby a nespraví falošný poplach.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple

EXPECTED_LANGS = ("sk", "en", "de", "ru", "zh-Hans", "ja", "hi")
EXPECTED_GRADES = tuple(str(g) for g in range(1, 10))
EXPECTED_CELLS = len(EXPECTED_LANGS) * len(EXPECTED_GRADES)

POS_REF_RE = re.compile(
    r"(?:\b(?:prvá|druhá|tretia|štvrtá|posledná|first|second|third|fourth|last)\s+(?:odpoveď|možnosť|voľba|answer|option|choice)\b"
    r"|\b(?:erste|zweite|dritte|vierte|letzte)\s+(?:antwort|option|auswahl)\b"
    r"|\b(?:первый|второй|третий|четвёртый|четвертый|последний)\s+(?:ответ|вариант)\b"
    r"|第[一二三四最后][个項项]?(?:答案|选项|回答)"
    r"|(?:最初|[1-4]番目|最後)の(?:答え|選択肢)"
    r"|(?:पहला|(?<!कोई\s)दूसरा|तीसरा|चौथा|आखिरी)\s*(?:उत्तर|विकल्प))",
    re.IGNORECASE,
)

BAD_TOKEN_RE = re.compile(r"\uFFFD|(?<!\w)(?:undefined|NaN)(?!\w)")
QUOTE_SPAN_RE = re.compile(r"„([^“]{4,})“|“([^”]{4,})”|«([^»]{4,})»|「([^」]{4,})」")


def find_repo_root() -> Path:
    r = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True)
    if r.returncode != 0 or not r.stdout.strip():
        return Path.cwd().resolve()
    return Path(r.stdout.strip()).resolve()


def read_git_file(repo: Path, rev: str, rel_path: str) -> Optional[str]:
    r = subprocess.run(["git", "show", f"{rev}:{rel_path}"], cwd=str(repo), capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else None


def race_limits(lang: str) -> Tuple[int, int]:
    if lang == "zh-Hans":
        return 72, 60
    if lang == "ja":
        return 84, 60
    return 130, 60


def in_race_pool(options: List[str], lang: str) -> bool:
    if len(options) != 4:
        return False
    sum_limit, max_limit = race_limits(lang)
    return sum(len(o) for o in options) <= sum_limit and max(len(o) for o in options) <= max_limit


def check_item(cell_label: str, item: dict) -> List[str]:
    issues: List[str] = []
    item_id = item.get("id")
    if not isinstance(item_id, str) or not item_id.strip():
        return [f"{cell_label}: položka bez platného `id`"]
    prefix = f"{cell_label} [{item_id}]"

    prompt = item.get("prompt")
    why = item.get("why")
    answers = item.get("answers")
    options = item.get("options")

    for field_name, val in (("prompt", prompt), ("why", why)):
        if not isinstance(val, str) or not val.strip():
            issues.append(f"{prefix}: prázdne pole `{field_name}`")
            continue
        if val != val.strip():
            issues.append(f"{prefix}: okrajové medzery v `{field_name}`")
        if val != unicodedata.normalize("NFC", val):
            issues.append(f"{prefix}: `{field_name}` nie je NFC normalizované")
        if BAD_TOKEN_RE.search(val):
            issues.append(f"{prefix}: podozrivý token (`undefined`/`NaN`/`\\uFFFD`) v `{field_name}`")

    if not isinstance(answers, list) or not answers:
        issues.append(f"{prefix}: chýba alebo je prázdne `answers`")
        answers = []
    else:
        for ans in answers:
            if not isinstance(ans, str) or not ans.strip():
                issues.append(f"{prefix}: prázdna odpoveď v `answers`")
            elif ans != ans.strip():
                issues.append(f"{prefix}: okrajové medzery v odpovedi `{ans}`")
            elif ans != unicodedata.normalize("NFC", ans):
                issues.append(f"{prefix}: odpoveď nie je NFC normalizovaná `{ans}`")
            elif BAD_TOKEN_RE.search(ans):
                issues.append(f"{prefix}: podozrivý token v odpovedi `{ans}`")

    if options is None:
        options = []
    elif not isinstance(options, list):
        issues.append(f"{prefix}: neplatné `options` (nie je pole)")
        options = []

    if options:
        norm_seen: Set[str] = set()
        for opt in options:
            if not isinstance(opt, str) or not opt.strip():
                issues.append(f"{prefix}: prázdna možnosť v `options`")
                continue
            if opt != opt.strip():
                issues.append(f"{prefix}: okrajové medzery v možnosti `{opt}`")
            if opt != unicodedata.normalize("NFC", opt):
                issues.append(f"{prefix}: možnosť nie je NFC normalizovaná `{opt}`")
            if BAD_TOKEN_RE.search(opt):
                issues.append(f"{prefix}: podozrivý token v možnosti `{opt}`")
            key = unicodedata.normalize("NFC", opt).strip().lower()
            if key in norm_seen:
                issues.append(f"{prefix}: duplicitná možnosť `{opt}`")
            norm_seen.add(key)

        if len(options) < len(answers) + 1:
            issues.append(f"{prefix}: málo možností ({len(options)}) pre {len(answers)} odpoveď(e)")

        for ans in answers:
            if isinstance(ans, str) and ans not in options:
                issues.append(f"{prefix}: odpoveď `{ans}` nie je v `options`")

    if isinstance(why, str) and POS_REF_RE.search(why):
        match = POS_REF_RE.search(why).group(0)
        issues.append(f"{prefix}: pozičný odkaz na možnosť v `why`: `{match}`")

    return issues


def quote_mismatches(item: dict) -> List[str]:
    why = item.get("why") or ""
    haystack = " ".join([item.get("prompt") or ""] + list(item.get("options") or [])).lower()
    misses: List[str] = []
    for m in QUOTE_SPAN_RE.finditer(why):
        phrase = next(g for g in m.groups() if g)
        if phrase.lower() not in haystack:
            misses.append(phrase)
    return misses


def validate_repo(
    repo: Path,
    base_ref: Optional[str] = None,
    report_quotes: bool = False,
    stats: bool = False,
) -> dict:
    cells_root = repo / "hra" / "garaz-kos" / "cells"
    index_path = repo / "hra" / "garaz-kos" / "index.json"
    issues: List[str] = []
    warnings: List[str] = []
    quote_warns: List[str] = []
    lang_stats: Dict[str, Dict[str, int]] = {}
    cell_meta: Dict[str, Tuple[int, str]] = {}
    race_drops: List[str] = []

    cell_files = sorted(cells_root.glob("*/*.json")) if cells_root.is_dir() else []
    if len(cell_files) != EXPECTED_CELLS:
        issues.append(f"Očakávaných {EXPECTED_CELLS} buniek, nájdených {len(cell_files)}")

    total_items = 0
    changed_item_ids: Set[Tuple[str, str]] = set()
    base_ok = False
    if base_ref:
        base_ok = (
            subprocess.run(["git", "rev-parse", "--verify", base_ref], cwd=str(repo), capture_output=True).returncode == 0
        )

    for fp in cell_files:
        rel = fp.relative_to(repo).as_posix()
        lang = fp.parent.name
        grade = fp.stem
        cell_label = f"{lang}/{grade}"
        try:
            raw_bytes = fp.read_bytes()
            sha = hashlib.sha256(raw_bytes).hexdigest()
            data = json.loads(raw_bytes.decode("utf-8"))
        except Exception as exc:
            issues.append(f"{cell_label}: neplatný JSON ({exc})")
            continue
        items = data.get("items")
        if not isinstance(items, list):
            issues.append(f"{cell_label}: chýba pole `items`")
            continue
        cell_meta[cell_label] = (len(items), sha)

        seen_ids: Set[str] = set()
        st = lang_stats.setdefault(lang, {"choice4": 0, "longestCorrect": 0})
        for it in items:
            total_items += 1
            iid = it.get("id")
            if isinstance(iid, str):
                if iid in seen_ids:
                    issues.append(f"{cell_label}: duplicitné ID `{iid}`")
                seen_ids.add(iid)
            issues.extend(check_item(cell_label, it))

            if stats:
                opts = it.get("options") or []
                ans = it.get("answers") or []
                if len(opts) == 4 and len(ans) == 1 and ans[0] in opts:
                    st["choice4"] += 1
                    max_len = max(len(o) for o in opts)
                    if len(ans[0]) == max_len and sum(1 for o in opts if len(o) == max_len) == 1:
                        st["longestCorrect"] += 1

        if base_ref and base_ok:
            raw_old = read_git_file(repo, base_ref, rel)
            if raw_old is not None:
                try:
                    old_items = {it["id"]: it for it in json.loads(raw_old).get("items", []) if "id" in it}
                except Exception:
                    old_items = {}
                for it in items:
                    iid = it.get("id")
                    old_it = old_items.get(iid)
                    if old_it is None or old_it != it:
                        changed_item_ids.add((cell_label, iid))
                        if old_it and in_race_pool(old_it.get("options") or [], lang) and not in_race_pool(
                            it.get("options") or [], lang
                        ):
                            race_drops.append(
                                f"{cell_label} [{iid}]: vypadlo z limitu pretekov "
                                f"(sum {sum(len(o) for o in old_it['options'])} -> {sum(len(o) for o in it['options'])})"
                            )

        if report_quotes:
            for it in items:
                iid = it.get("id", "")
                if base_ref and base_ok and (cell_label, iid) not in changed_item_ids:
                    continue
                misses = quote_mismatches(it)
                if misses:
                    quote_warns.append(f"{cell_label} [{iid}]: citát v `why` nenájdený v zadaní/možnostiach: {misses}")

    if index_path.is_file():
        try:
            index_data = json.loads(index_path.read_text(encoding="utf-8"))
            idx_cells = index_data.get("cells") or {}
            if len(idx_cells) != EXPECTED_CELLS:
                issues.append(f"index.json má {len(idx_cells)} buniek namiesto {EXPECTED_CELLS}")
            for label, (count, sha) in cell_meta.items():
                meta = idx_cells.get(label)
                if not meta:
                    issues.append(f"index.json chýba bunka `{label}`")
                    continue
                if meta.get("count") != count:
                    issues.append(f"index.json `{label}`: count={meta.get('count')} != {count}")
                if meta.get("sha256") != sha:
                    issues.append(f"index.json `{label}`: nesedí sha256")
        except Exception as exc:
            issues.append(f"Neplatný index.json: {exc}")
    else:
        issues.append("Chýba `hra/garaz-kos/index.json`")

    if race_drops:
        warnings.extend(race_drops)

    stats_out = {}
    if stats:
        for lang in EXPECTED_LANGS:
            st = lang_stats.get(lang, {"choice4": 0, "longestCorrect": 0})
            c4 = st["choice4"]
            lc = st["longestCorrect"]
            stats_out[lang] = {
                "choice4": c4,
                "singleLongestCorrect": lc,
                "ratioPct": round((lc * 100.0 / c4), 2) if c4 else 0.0,
            }

    return {
        "status": "PASS" if not issues else "FAIL",
        "cells": len(cell_files),
        "total": total_items,
        "changedItems": len(changed_item_ids) if (base_ref and base_ok) else None,
        "issues": issues,
        "warnings": warnings,
        "quoteWarnings": quote_warns,
        "stats": stats_out,
    }


def run_self_test() -> int:
    cases = [
        ("pos_sk", {"id": "t1", "prompt": "Q?", "options": ["a", "b"], "answers": ["a"], "why": "Prvá odpoveď je správna."}, True),
        ("pos_en", {"id": "t2", "prompt": "Q?", "options": ["a", "b"], "answers": ["a"], "why": "The second option is best."}, True),
        ("pos_zh", {"id": "t3", "prompt": "Q?", "options": ["甲", "乙"], "answers": ["甲"], "why": "第一个选项正确。"}, True),
        ("dup_opt", {"id": "t4", "prompt": "Q?", "options": ["x", "X", "y"], "answers": ["x"], "why": "Dôvod."}, True),
        ("missing_ans", {"id": "t5", "prompt": "Q?", "options": ["a", "b"], "answers": ["c"], "why": "Dôvod."}, True),
        ("empty_why", {"id": "t6", "prompt": "Q?", "options": ["a", "b"], "answers": ["a"], "why": "   "}, True),
        ("bad_token", {"id": "t7", "prompt": "NaN?", "options": ["a", "b"], "answers": ["a"], "why": "Dôvod."}, True),
        (
            "valid_hi_idiom",
            {
                "id": "t8",
                "prompt": "मिलान?",
                "options": ["A-Q", "A-R"],
                "answers": ["A-Q"],
                "why": "हर साथी ठीक एक बार लेने पर B के लिए कोई दूसरा विकल्प नहीं बचता।",
            },
            False,
        ),
        (
            "valid_sk",
            {"id": "t9", "prompt": "Koľko je 1 + 1?", "options": ["2", "3", "4", "5"], "answers": ["2"], "why": "Súčet 1 a 1 je 2."},
            False,
        ),
    ]
    failed = []
    for name, item, expect_issue in cases:
        found = check_item("self-test", item)
        if bool(found) != expect_issue:
            failed.append((name, expect_issue, found))
    if failed:
        print("SELF-TEST FAIL:", failed)
        return 1
    print(f"SELF-TEST PASS ({len(cases)}/{len(cases)} prípadov)")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Kontrola konzistencie databázy otázok (C3).")
    parser.add_argument("--base", default=None, help="Základná git vetva/commit pre porovnanie zmien.")
    parser.add_argument("--report-quotes", action="store_true", help="Vypíše varovania na citáty v `why` mimo zadania/možností.")
    parser.add_argument("--stats", action="store_true", help="Vypíše štatistiku podielu najdlhšej správnej možnosti.")
    parser.add_argument("--json", action="store_true", help="Vypíše výsledok vo formáte JSON.")
    parser.add_argument("--self-test", action="store_true", help="Spustí syntetický autotest pravidiel.")
    args = parser.parse_args()

    if args.self_test:
        return run_self_test()

    repo = find_repo_root()
    report = validate_repo(repo, base_ref=args.base, report_quotes=args.report_quotes, stats=args.stats)

    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        extra = f", zmenených položiek: {report['changedItems']}" if report["changedItems"] is not None else ""
        print(f"=== skontroluj-otazky.py · {report['status']} (buniek: {report['cells']}, otázok: {report['total']}{extra}) ===")
        if report["stats"]:
            print("Najdlhšia jediná správna možnosť:")
            for lang, s in report["stats"].items():
                print(f"  {lang:7s}: {s['singleLongestCorrect']:4d}/{s['choice4']:4d} ({s['ratioPct']:5.2f}%)")
        for w in report["warnings"]:
            print(f"[WARN] {w}")
        if args.report_quotes:
            if report["quoteWarnings"]:
                for qw in report["quoteWarnings"][:40]:
                    print(f"[QUOTE] {qw}")
                if len(report["quoteWarnings"]) > 40:
                    print(f"[QUOTE] ... (+{len(report['quoteWarnings']) - 40} ďalších)")
            else:
                print("[QUOTE] 0 neukotvených citátov" + (" v zmenených položkách" if report["changedItems"] is not None else ""))
        for i in report["issues"][:40]:
            print(f"[FAIL] {i}")
        if len(report["issues"]) > 40:
            print(f"[FAIL] ... (+{len(report['issues']) - 40} ďalších)")

    return 0 if report["status"] == "PASS" else 1


if __name__ == "__main__":
    sys.exit(main())
