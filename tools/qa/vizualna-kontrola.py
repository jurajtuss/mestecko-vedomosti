#!/usr/bin/env python3
"""Pilotná vizuálna QA kontrola cez Gemini Decision 2 (`v1beta`).

Hodnotí vygenerované 2K sprity (`--profil sprite`) alebo PNG náhľady scény
(`--profil scena`) cez kalibrované áno/nie (`noul`) a bodové (`score`) otázky.
Používa `google-genai` SDK (`client.decisions.create`), a ak nie je nainštalované,
automaticky použije oficiálny REST endpoint `POST /v1beta/decisions` cez štandardnú
knižnicu Pythonu.

Ak `GEMINI_API_KEY` nie je nastavený, skript vypíše zrozumiteľnú nápovedu a skončí
s kódom `0`, aby nezablokoval zvyšok QA brány (pri `--strict` vráti kód `1`).
"""
from __future__ import annotations

import argparse
import base64
import json
import mimetypes
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict, Tuple

REST_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/decisions"

PROFILES: Dict[str, Dict[str, Dict[str, Any]]] = {
    "sprite": {
        "halo_obrys": {
            "type": "noul",
            "instructions": (
                "Vidno okolo postavy alebo objektu nežiaduci biely, sivý alebo tvrdý tmavý "
                "obrys či artefakt po vyrezaní pozadia?"
            ),
            "criteria": {
                "true_description": "Viditeľné biele/sivé halo, zubatý lem alebo zvyšky pozadia po okrajoch.",
                "false_description": "Čisté mäkké okraje bez nežiaduceho obrysu či halo artefaktov.",
            },
        },
        "orezanie_defekt": {
            "type": "noul",
            "instructions": (
                "Je objekt neprirodzene odrezaný na okraji dlaždice alebo má zjavne chýbajúcu časť?"
            ),
            "criteria": {
                "true_description": "Časť strechy, komína, kolesa alebo postavy je rovnobežne orezaná okrajom obrázka.",
                "false_description": "Celý objekt má prirodzený priestor a nič podstatné nechýba.",
            },
        },
        "malovany_styl": {
            "type": "score",
            "instructions": (
                "Ako dobre zapadá objekt do ručne maľovaného 2K stredomorského štýlu hry "
                "(1 = plochý kartónový vektor, 5 = prirodzený maľovaný 2K detail)?"
            ),
            "criteria": [
                "1 – Plochý kartónový vektor, tvrdé jednoliate farby a umelé obrysy.",
                "2 – Slabé tieňovanie, pôsobí plastovo alebo nesúrodo s maľbou.",
                "3 – Prijateľný stred, miestami príliš jednoduché plochy.",
                "4 – Dobrá maľovaná štruktúra a svetlo s drobnými nedostatkami.",
                "5 – Prirodzený, detailný ručne maľovaný 2K stredomorský štýl.",
            ],
        },
    },
    "scena": {
        "ui_prekryv": {
            "type": "noul",
            "instructions": (
                "Prekrývajú sa nejaké prvky UI, tlačidlá, popisky alebo texty tak, že sú nečitateľné?"
            ),
            "criteria": {
                "true_description": "Text alebo tlačidlo sa prekrýva s iným textom/prvkom alebo je odrezané okrajom panelu.",
                "false_description": "Všetky UI prvky a popisky sú čitateľné bez neželaného prekrývania.",
            },
        },
        "vizualny_defekt": {
            "type": "noul",
            "instructions": (
                "Vidno v scéne zjavný vizuálny defekt (odrezaný komín alebo strecha, plávajúci objekt, "
                "biele halo okolo postavy, mesačný svit v oblohe, neprirodzené tvrdé čiary na vode alebo tráve)?"
            ),
            "criteria": {
                "true_description": "Scéna obsahuje jasnú vizuálnu chybu, nelogicky umiestnený objekt alebo artefakt.",
                "false_description": "Scéna pôsobí súdržne, bez zjavných chýb perspektívy, halo obrysov či rezov.",
            },
        },
        "celkova_kvalita": {
            "type": "score",
            "instructions": (
                "Celková vizuálna kvalita náhľadu pripraveného na schválenie autorom hry "
                "(1 = slabé/chybové, 5 = pripravené na vydanie)."
            ),
            "criteria": [
                "1 – Závažné defekty, nevhodné na schválenie.",
                "2 – Viditeľné vizuálne chyby, vyžaduje výraznú opravu.",
                "3 – Funkčné, ale obsahuje drobné estetické nedostatky.",
                "4 – Kvalitný náhľad s čistými detailmi, pripravený na kontrolu.",
                "5 – Výborný, čistý a jednotný maľovaný 2K náhľad pripravený na vydanie.",
            ],
        },
    },
}


def detect_mime(image_path: Path) -> str:
    ext = image_path.suffix.lower()
    if ext == ".png":
        return "image/png"
    if ext == ".webp":
        return "image/webp"
    if ext in (".jpg", ".jpeg"):
        return "image/jpeg"
    guess, _ = mimetypes.guess_type(str(image_path))
    return guess or "image/png"


def call_decisions_api(
    api_key: str,
    model: str,
    image_b64: str,
    mime_type: str,
    resolution: str,
    questions: Dict[str, Dict[str, Any]],
) -> Tuple[Dict[str, Any], str]:
    input_blocks = [
        {
            "type": "text",
            "text": (
                "Vizuálna QA kontrola náhľadu z 2K ručne maľovanej hry Mestečko vedomostí."
            ),
        },
        {
            "type": "image",
            "data": image_b64,
            "mime_type": mime_type,
            "resolution": resolution,
        },
    ]

    # 1. Prefer official google-genai SDK when installed with Decisions API support
    try:
        from google import genai  # type: ignore

        client = genai.Client(api_key=api_key, http_options={"api_version": "v1beta"})
        if hasattr(client, "decisions"):
            resp = client.decisions.create(
                model=model,
                input=input_blocks,
                questions=questions,
            )
            if hasattr(resp, "model_dump"):
                return resp.model_dump(), "google-genai SDK (v1beta)"
            return json.loads(json.dumps(resp, default=lambda o: o.__dict__)), "google-genai SDK (v1beta)"
    except ImportError:
        pass

    # 2. Clean stdlib fallback to official Decisions REST endpoint (v1beta)
    payload = json.dumps(
        {
            "model": model,
            "input": input_blocks,
            "questions": questions,
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        REST_ENDPOINT,
        data=payload,
        method="POST",
        headers={
            "x-goog-api-key": api_key,
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return json.loads(resp.read().decode("utf-8")), "REST v1beta"
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {exc.code} z Decisions API: {body}") from exc


def format_report(
    image_path: Path,
    profile: str,
    model: str,
    resolution: str,
    transport: str,
    data: Dict[str, Any],
) -> Dict[str, Any]:
    answers = data.get("answers", {})
    rows = []
    warnings = []

    for qid, qdef in PROFILES[profile].items():
        ans = answers.get(qid, {})
        qtype = ans.get("type", qdef["type"])
        conf = ans.get("confidence")
        if qtype == "noul":
            p_yes = float(ans.get("noul", 0.0))
            flag = p_yes >= 0.50
            if flag:
                warnings.append(f"{qid}: zvýšené riziko (P(áno)={p_yes:.2f})")
            rows.append(
                {
                    "id": qid,
                    "type": "noul",
                    "p_yes": round(p_yes, 4),
                    "confidence": round(float(conf), 4) if conf is not None else None,
                    "flag": flag,
                }
            )
        elif qtype == "score":
            raw_score = float(ans.get("score", 0.0))
            score_1_5 = raw_score + 1.0
            probs = ans.get("probabilities", {}) or {}
            top_idx = max(probs, key=lambda k: probs[k]) if probs else None
            if score_1_5 < 3.5:
                warnings.append(f"{qid}: nižšie skóre ({score_1_5:.2f}/5)")
            rows.append(
                {
                    "id": qid,
                    "type": "score",
                    "score_1_5": round(score_1_5, 2),
                    "raw_score_0_4": round(raw_score, 3),
                    "top_level": int(top_idx) + 1 if top_idx is not None else None,
                    "confidence": round(float(conf), 4) if conf is not None else None,
                    "probabilities": probs,
                }
            )

    return {
        "status": "OK" if not warnings else "POZOR",
        "image": str(image_path),
        "profile": profile,
        "model": model,
        "resolution": resolution,
        "transport": transport,
        "results": rows,
        "warnings": warnings,
        "usage": data.get("usage", {}),
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Vizuálna QA kontrola PNG náhľadov a 2K spritov cez Gemini Decision 2 (v1beta)."
    )
    parser.add_argument("obrazok", type=Path, help="Cesta k PNG/WebP/JPEG obrázku.")
    parser.add_argument(
        "--profil",
        choices=sorted(PROFILES.keys()),
        default="scena",
        help="Profil otázok: `scena` (náhľad ostrova/UI) alebo `sprite` (izolovaný 2K asset).",
    )
    parser.add_argument(
        "--resolution",
        choices=("ultra_high", "high", "medium", "low"),
        default="ultra_high",
        help="Rozlíšenie spracovania vstupného obrázka (predvolene: ultra_high).",
    )
    parser.add_argument(
        "--model",
        default="gemini-decision-2",
        help="Model Decisions API (predvolene: gemini-decision-2).",
    )
    parser.add_argument("--json", action="store_true", help="Vypíše výsledok vo formáte JSON.")
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Vráti kód 1 aj pri chýbajúcom GEMINI_API_KEY alebo stave POZOR.",
    )
    args = parser.parse_args()

    if not args.obrazok.is_file():
        print(f"[CHYBA] Súbor neexistuje: {args.obrazok}", file=sys.stderr)
        return 1

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        msg = (
            "[INFO] `GEMINI_API_KEY` nie je nastavený — vizuálna kontrola cez `gemini-decision-2` "
            "sa preskočila.\n"
            "Zapnutie: `export GEMINI_API_KEY=\"...\"` (voliteľne `pip install -U google-genai`)."
        )
        if args.json:
            print(json.dumps({"status": "SKIPPED", "reason": msg}, ensure_ascii=False, indent=2))
        else:
            print(msg)
        return 1 if args.strict else 0

    image_b64 = base64.b64encode(args.obrazok.read_bytes()).decode("utf-8")
    mime_type = detect_mime(args.obrazok)
    try:
        raw, transport = call_decisions_api(
            api_key=api_key,
            model=args.model,
            image_b64=image_b64,
            mime_type=mime_type,
            resolution=args.resolution,
            questions=PROFILES[args.profil],
        )
    except Exception as exc:
        print(f"[CHYBA] Volanie Decisions API zlyhalo: {exc}", file=sys.stderr)
        return 1

    report = format_report(args.obrazok, args.profil, args.model, args.resolution, transport, raw)

    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print(
            f"=== vizualna-kontrola.py · {report['status']} "
            f"(profil: {report['profile']}, model: {report['model']}, "
            f"rozlíšenie: {report['resolution']}, transport: {report['transport']}) ==="
        )
        print(f"Obrázok: {report['image']}")
        for r in report["results"]:
            conf_s = f"{r['confidence']:.2f}" if r["confidence"] is not None else "-"
            if r["type"] == "noul":
                tag = "POZOR" if r["flag"] else "OK"
                print(f"  [{tag:5}] {r['id']:18} P(áno)={r['p_yes']:.3f}  confidence={conf_s}")
            else:
                top_s = f"úroveň {r['top_level']}/5" if r["top_level"] is not None else "-"
                print(
                    f"  [SCORE] {r['id']:18} {r['score_1_5']:.2f}/5  ({top_s}, confidence={conf_s})"
                )
        usage = report.get("usage") or {}
        if usage:
            print(
                f"Tokeny: vstup={usage.get('total_input_tokens', '?')}, "
                f"výstup={usage.get('total_output_tokens', 0)}"
            )
        for w in report["warnings"]:
            print(f"  -> {w}")

    return 1 if (args.strict and report["status"] != "OK") else 0


if __name__ == "__main__":
    sys.exit(main())
