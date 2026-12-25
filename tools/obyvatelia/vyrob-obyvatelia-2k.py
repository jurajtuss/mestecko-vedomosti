#!/usr/bin/env python3
"""Render 6 storybook Mediterranean residents via local Three.js r180 in headless Chromium WebGL2,
downscale via LANCZOS, tight alpha-trim, shelf-pack into assets2k/obyvatelia-2k.webp + .json (v2),
and write a visual QA contact sheet to scratch/etapa3/obyvatelia_atlas_sheet.png.
"""
import argparse
import base64
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
import json
from pathlib import Path
import threading
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
ART_DEFAULT = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
    "f0721e56-e961-4fc7-8194-64f47229283b/scratch/etapa3"
)

RES_IDS = ["pekar", "pan", "pani", "babka", "dievca", "chlapec"]
ANGLES_DEG = [0, 45, 90, 135, 180]  # d0..d4 (mirrors to 8 directions)
WALK_FRAMES = 8
ATLAS_SCALE = 1.48
TARGET_PPU = 46.0  # atlas px per 3D unit (pekar ~107px, children ~85px -> ~4.8 MiB decoded RGBA < 6.0 MiB cap)
TRIM_PAD = 2
PACK_PAD = 2
HARD_RAM_MIB = 6.0
HARD_WEBP_KB = 480.0


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def shelf_pack(items, max_width):
    ordered = sorted(items, key=lambda it: (-it["h"], -it["w"], it["key"]))
    x = PACK_PAD
    y = PACK_PAD
    row_h = 0
    used_w = 0
    placed = {}
    for it in ordered:
        w, h = it["w"], it["h"]
        if x + w + PACK_PAD > max_width and x > PACK_PAD:
            x = PACK_PAD
            y += row_h + PACK_PAD
            row_h = 0
        placed[it["key"]] = (x, y)
        x += w + PACK_PAD
        used_w = max(used_w, x)
        row_h = max(row_h, h)
    return placed, used_w, y + row_h + PACK_PAD


def best_pack(items):
    best = None
    for max_w in range(960, 1820, 24):
        placed, w, h = shelf_pack(items, max_w)
        area = w * h
        if best is None or area < best[0]:
            best = (area, placed, w, h)
    return best[1], best[2], best[3]


def build_contact_sheet(sprites, out_path: Path):
    bg = (234, 227, 210, 255)
    panel = (246, 241, 229, 255)
    top_cell_w = 128
    left_w = 112
    row_h = 132
    sheet_w = max(left_w + 8 * 108 + 32, left_w + 5 * top_cell_w + 48)
    sheet_h = 72 + len(RES_IDS) * row_h + 64 + len(RES_IDS) * 124
    sheet = Image.new("RGBA", (sheet_w, sheet_h), bg)
    draw = ImageDraw.Draw(sheet)
    try:
        fb = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 18)
        fs = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
    except OSError:
        fb = fs = ImageFont.load_default()

    draw.text((22, 16), "ETAPA 3 · Atlas obyvateľov (5 uhlov d0–d4 → 8 smerov, idle + 8-snímková chôdza)", fill=(34, 44, 52), font=fb)
    for ai, ang in enumerate(ANGLES_DEG):
        cx = left_w + ai * top_cell_w + top_cell_w // 2
        draw.text((cx - 28, 46), f"d{ai} ({ang}°)", fill=(70, 74, 80), font=fs)

    for ri, rid in enumerate(RES_IDS):
        ry = 72 + ri * row_h
        draw.rectangle((14, ry + 4, sheet_w - 14, ry + row_h - 6), fill=panel, outline=(212, 202, 182))
        draw.text((24, ry + row_h // 2 - 10), rid.upper(), fill=(34, 44, 52), font=fb)
        for ai in range(len(ANGLES_DEG)):
            im, fcx, fy = sprites[(rid, -1, ai)]
            cx = left_w + ai * top_cell_w + top_cell_w // 2
            gy = ry + row_h - 18
            draw.ellipse((cx - 20, gy - 4, cx + 20, gy + 5), fill=(120, 106, 86, 55))
            sheet.alpha_composite(im, (int(round(cx - fcx)), int(round(gy - fy))))

    # Bottom section: full 8-frame side walk cycle (d2 = 90°) for all 6 residents!
    by0 = 72 + len(RES_IDS) * row_h + 18
    draw.text((22, by0), "8-snímkový cyklus chôdze (d2 bočný pohľad vpravo, w0–w7)", fill=(34, 44, 52), font=fb)
    w_cell = 108
    for wi in range(WALK_FRAMES):
        cx = left_w + wi * w_cell + w_cell // 2
        draw.text((cx - 10, by0 + 26), f"w{wi}", fill=(70, 74, 80), font=fs)
    for ri, rid in enumerate(RES_IDS):
        ry = by0 + 50 + ri * 124
        draw.rectangle((14, ry + 2, sheet_w - 14, ry + 118), fill=panel, outline=(212, 202, 182))
        draw.text((24, ry + 48), rid, fill=(34, 44, 52), font=fb)
        for wi in range(WALK_FRAMES):
            im, fcx, fy = sprites[(rid, wi, 2)]
            cx = left_w + wi * w_cell + w_cell // 2
            gy = ry + 108
            draw.ellipse((cx - 18, gy - 4, cx + 18, gy + 4), fill=(120, 106, 86, 52))
            sheet.alpha_composite(im, (int(round(cx - fcx)), int(round(gy - fy))))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path)
    print(f"Contact sheet saved: {out_path} ({sheet.width}x{sheet.height})", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--sheet", type=Path, default=ART_DEFAULT / "obyvatelia_atlas_sheet.png")
    args = parser.parse_args()

    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()

    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                ],
            )
            page = browser.new_page(viewport={"width": 320, "height": 360})
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

            page.goto(f"http://127.0.0.1:{port}/tools/obyvatelia/scena.html", wait_until="domcontentloaded")
            page.wait_for_function("window.RES_GEN_READY === true", timeout=30000)
            info = page.evaluate("""() => ({
                w: RES_GEN.renderW,
                h: RES_GEN.renderH,
                originPx: RES_GEN.originPx,
                ppu: RES_GEN.ppu,
            })""")
            downscale = TARGET_PPU / info["ppu"]
            print(
                f"Three.js resident scene ready: {info['w']}x{info['h']}, ppu={info['ppu']:.2f}, "
                f"target_ppu={TARGET_PPU:.2f}, downscale={downscale:.4f}, origin={info['originPx']}",
                flush=True,
            )

            items = []
            sprites = {}
            poses = [-1] + list(range(WALK_FRAMES))  # -1 = idle, 0..7 = walk frames
            for rid in RES_IDS:
                for p_idx in poses:
                    for ai, ang in enumerate(ANGLES_DEG):
                        data_url = page.evaluate(
                            "([id, a, f]) => RES_GEN.renderFrame(id, a, f)",
                            [rid, ang, p_idx],
                        )
                        raw = base64.b64decode(data_url.split(",", 1)[1])
                        im = Image.open(BytesIO(raw)).convert("RGBA")
                        sw = max(1, int(round(im.width * downscale)))
                        sh = max(1, int(round(im.height * downscale)))
                        im_s = im.resize((sw, sh), Image.LANCZOS)
                        bbox = im_s.getbbox()
                        if not bbox:
                            raise RuntimeError(f"Empty render for {rid} d{ai} f{p_idx}")
                        x0 = max(0, bbox[0] - TRIM_PAD)
                        y0 = max(0, bbox[1] - TRIM_PAD)
                        x1 = min(sw, bbox[2] + TRIM_PAD)
                        y1 = min(sh, bbox[3] + TRIM_PAD)
                        crop = im_s.crop((x0, y0, x1, y1))
                        fcx = round(info["originPx"][0] * downscale - x0, 2)
                        fy = round(info["originPx"][1] * downscale - y0, 2)
                        key = f"{rid}_{p_idx}_d{ai}"
                        items.append({
                            "key": key, "rid": rid, "p_idx": p_idx, "ai": ai,
                            "img": crop, "w": crop.width, "h": crop.height,
                            "fcx": fcx, "fy": fy,
                        })
                        sprites[(rid, p_idx, ai)] = (crop, fcx, fy)
            browser.close()
            if errors:
                raise RuntimeError(f"WebGL/console errors during resident render: {errors}")
    finally:
        server.shutdown()

    placed, atlas_w, atlas_h = best_pack(items)
    atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    res_meta = {}
    for rid in RES_IDS:
        res_meta[rid] = {"idle": {}, "walk": [{} for _ in range(WALK_FRAMES)]}

    for it in items:
        px, py = placed[it["key"]]
        atlas.alpha_composite(it["img"], (px, py))
        entry = [px, py, it["w"], it["h"], it["fcx"], it["fy"]]
        if it["p_idx"] == -1:
            res_meta[it["rid"]]["idle"][f"d{it['ai']}"] = entry
        else:
            res_meta[it["rid"]]["walk"][it["p_idx"]][f"d{it['ai']}"] = entry

    out_webp = ROOT / "assets2k/obyvatelia-2k.webp"
    out_json = ROOT / "assets2k/obyvatelia-2k.json"
    atlas.save(out_webp, "WEBP", quality=76, method=6)
    meta_out = {
        "version": 2,
        "atlas": {"w": atlas_w, "h": atlas_h, "scale": ATLAS_SCALE},
        "residents": res_meta,
    }
    out_json.write_text(json.dumps(meta_out, separators=(",", ":")), encoding="utf-8")

    ram_mib = atlas_w * atlas_h * 4 / 1048576
    webp_kb = out_webp.stat().st_size / 1024
    print(
        f"Atlas packed: {atlas_w}x{atlas_h} ({len(items)} sprites), "
        f"decoded RGBA = {ram_mib:.2f} MiB (limit < {HARD_RAM_MIB}), "
        f"WebP = {webp_kb:.1f} KB (limit <= {HARD_WEBP_KB})",
        flush=True,
    )
    for rid in RES_IDS:
        d0 = res_meta[rid]["idle"]["d0"]
        d2 = res_meta[rid]["idle"]["d2"]
        print(f"  {rid}: idle d0={d0[2]}x{d0[3]}, d2={d2[2]}x{d2[3]}", flush=True)

    build_contact_sheet(sprites, args.sheet)

    if ram_mib >= HARD_RAM_MIB:
        print(f"WARNING: RAM {ram_mib:.2f} MiB >= {HARD_RAM_MIB} MiB cap!", flush=True)
    if webp_kb > HARD_WEBP_KB:
        print(f"WARNING: WebP {webp_kb:.1f} KB > {HARD_WEBP_KB} KB cap!", flush=True)


if __name__ == "__main__":
    main()
