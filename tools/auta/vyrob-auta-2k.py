#!/usr/bin/env python3
"""Render modern European 3D city cars via local Three.js r180 in headless Chromium WebGL2,
downscale via LANCZOS, tight alpha-trim, shelf-pack into assets2k/auta-2k.webp + .json (v2),
and write a visual QA contact sheet to scratch/etapa2/auta_atlas_sheet.png.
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
    "f0721e56-e961-4fc7-8194-64f47229283b/scratch/etapa2"
)

CAR_IDS = ["kabrio", "hatch", "bus", "dodavka"]
ANGLES_DEG = [i * 22.5 for i in range(9)]  # a0..a8 (0..180 deg)
WHEEL_FRAMES = 3
ATLAS_SCALE = 2.6
TARGET_PPU = 34.5  # atlas pixels per 3D unit (108 sprites -> ~5.3 MiB decoded RGBA < 6.0 MiB cap)
TRIM_PAD = 2
PACK_PAD = 2
HARD_RAM_MIB = 6.0
HARD_WEBP_KB = 450.0


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def shelf_pack(items, max_width):
    """Deterministic height-sorted shelf packer returning (positions, width, height)."""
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
    total_h = y + row_h + PACK_PAD
    return placed, used_w, total_h


def best_pack(items):
    """Search candidate shelf widths to minimize total decoded RGBA area (w * h)."""
    best = None
    for max_w in range(900, 1720, 24):
        placed, w, h = shelf_pack(items, max_w)
        # Keep power-of-2-friendly modest width; minimize area with slight squareness preference
        area = w * h
        if best is None or area < best[0]:
            best = (area, placed, w, h)
    return best[1], best[2], best[3]


def build_contact_sheet(sprites_by_id, out_path: Path):
    """High-res QA sheet: all 9 angles per car + 2x zoomed side-view wheel-spin frames 0/1/2."""
    bg = (232, 224, 206, 255)  # warm island stone road tint
    panel_bg = (244, 238, 224, 255)
    col_w = 186
    left_label = 110
    row_h = 148
    sheet_w = left_label + len(ANGLES_DEG) * col_w + 32
    sheet_h = 72 + len(CAR_IDS) * row_h + 210
    sheet = Image.new("RGBA", (sheet_w, sheet_h), bg)
    draw = ImageDraw.Draw(sheet)
    try:
        font_b = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 18)
        font_s = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
    except OSError:
        font_b = font_s = ImageFont.load_default()

    draw.text((24, 18), "ETAPA 2 · Atlas moderných áut (9 uhlov a0–a8, krok 22.5°) + 2× zoom rotácie 5-lúčových kolies", fill=(36, 44, 52), font=font_b)

    for ci, ang in enumerate(ANGLES_DEG):
        cx = left_label + ci * col_w + col_w // 2
        draw.text((cx - 32, 48), f"a{ci} ({ang:.1f}°)", fill=(70, 74, 80), font=font_s)

    for ri, cid in enumerate(CAR_IDS):
        ry = 72 + ri * row_h
        draw.rectangle((14, ry + 4, sheet_w - 14, ry + row_h - 6), fill=panel_bg, outline=(210, 200, 180))
        draw.text((26, ry + row_h // 2 - 12), cid.upper(), fill=(34, 42, 50), font=font_b)
        for ci in range(len(ANGLES_DEG)):
            im, fcx, fy = sprites_by_id[(cid, 0, ci)]
            cx = left_label + ci * col_w + col_w // 2
            ground_y = ry + row_h - 24
            # Soft reference shadow line on contact sheet
            draw.ellipse((cx - 46, ground_y - 6, cx + 46, ground_y + 8), fill=(120, 108, 92, 55))
            sheet.alpha_composite(im, (int(round(cx - fcx)), int(round(ground_y - fy))))

    # Bottom row: 2x zoomed side-view (a4) wheel rotation check across frames 0, 1, 2
    zy0 = 72 + len(CAR_IDS) * row_h + 16
    draw.text((24, zy0), "2× zoom bočný pohľad a4 (90°): rotácia 5-lúčových diskov (0° → 24° → 48°)", fill=(36, 44, 52), font=font_b)
    cell_w = (sheet_w - 48) // len(CAR_IDS)
    for ci, cid in enumerate(CAR_IDS):
        bx = 24 + ci * cell_w
        draw.rectangle((bx, zy0 + 30, bx + cell_w - 14, zy0 + 186), fill=panel_bg, outline=(210, 200, 180))
        draw.text((bx + 12, zy0 + 38), cid, fill=(34, 42, 50), font=font_b)
        sub_w = (cell_w - 26) // WHEEL_FRAMES
        for wf in range(WHEEL_FRAMES):
            im, fcx, fy = sprites_by_id[(cid, wf, 4)]
            # Crop front-wheel area (right side, lower half of a4 facing right) at 2.1x zoom!
            zoom = im.resize((int(im.width * 2.1), int(im.height * 2.1)), Image.LANCZOS)
            cw = min(zoom.width, sub_w - 8)
            ch = min(zoom.height, 108)
            # Front axle sits near 80% across side sprite width
            fx_center = int(zoom.width * 0.78)
            x0 = max(0, min(zoom.width - cw, fx_center - cw // 2))
            y0 = max(0, zoom.height - ch)
            crop = zoom.crop((x0, y0, x0 + cw, y0 + ch))
            px = bx + 10 + wf * sub_w + (sub_w - crop.width) // 2
            py = zy0 + 162 - crop.height
            sheet.alpha_composite(crop, (px, py))
            draw.text((bx + 14 + wf * sub_w + sub_w // 2 - 10, zy0 + 165), f"f{wf}", fill=(80, 82, 86), font=font_s)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path)
    print(f"Contact sheet saved: {out_path} ({sheet.width}x{sheet.height})", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--sheet", type=Path, default=ART_DEFAULT / "auta_atlas_sheet.png")
    args = parser.parse_args()

    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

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
            page = browser.new_page(viewport={"width": 480, "height": 360})
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

            url = f"http://127.0.0.1:{port}/tools/auta/scena.html"
            page.goto(url, wait_until="domcontentloaded")
            page.wait_for_function("window.CAR_GEN_READY === true", timeout=30000)
            info = page.evaluate("""() => ({
                w: CAR_GEN.renderW,
                h: CAR_GEN.renderH,
                originPx: CAR_GEN.originPx,
                ppu: CAR_GEN.ppu,
                meta: CAR_GEN.meta(),
            })""")
            downscale = TARGET_PPU / info["ppu"]
            print(
                f"Three.js scene ready: {info['w']}x{info['h']}, ppu={info['ppu']:.2f}, "
                f"target_ppu={TARGET_PPU:.2f}, downscale={downscale:.4f}, origin={info['originPx']}",
                flush=True,
            )

            items = []
            sprites_by_id = {}
            for cid in CAR_IDS:
                for wf in range(WHEEL_FRAMES):
                    for ai, ang in enumerate(ANGLES_DEG):
                        data_url = page.evaluate(
                            "([id, a, f]) => CAR_GEN.renderFrame(id, a, f)",
                            [cid, ang, wf],
                        )
                        raw = base64.b64decode(data_url.split(",", 1)[1])
                        im = Image.open(BytesIO(raw)).convert("RGBA")
                        sw = max(1, int(round(im.width * downscale)))
                        sh = max(1, int(round(im.height * downscale)))
                        im_s = im.resize((sw, sh), Image.LANCZOS)
                        bbox = im_s.getbbox()
                        if not bbox:
                            raise RuntimeError(f"Empty transparent render for {cid} a{ai} f{wf}")
                        x0 = max(0, bbox[0] - TRIM_PAD)
                        y0 = max(0, bbox[1] - TRIM_PAD)
                        x1 = min(sw, bbox[2] + TRIM_PAD)
                        y1 = min(sh, bbox[3] + TRIM_PAD)
                        crop = im_s.crop((x0, y0, x1, y1))
                        fcx = round(info["originPx"][0] * downscale - x0, 2)
                        fy = round(info["originPx"][1] * downscale - y0, 2)
                        key = f"{cid}_{wf}_a{ai}"
                        items.append({
                            "key": key,
                            "cid": cid,
                            "wf": wf,
                            "ai": ai,
                            "img": crop,
                            "w": crop.width,
                            "h": crop.height,
                            "fcx": fcx,
                            "fy": fy,
                        })
                        sprites_by_id[(cid, wf, ai)] = (crop, fcx, fy)
            browser.close()
            if errors:
                raise RuntimeError(f"WebGL/console errors during car render: {errors}")
    finally:
        server.shutdown()

    placed, atlas_w, atlas_h = best_pack(items)
    atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    cars_meta = {}
    for cid in CAR_IDS:
        m = info["meta"][cid]
        cars_meta[cid] = {
            "hl": round(m["hl"] * TARGET_PPU, 1),
            "hw": round(m["hw"] * TARGET_PPU, 1),
            "lampH": round(m["lampH"] * TARGET_PPU, 1),
            "frames": [{} for _ in range(WHEEL_FRAMES)],
        }

    for it in items:
        px, py = placed[it["key"]]
        atlas.alpha_composite(it["img"], (px, py))
        cars_meta[it["cid"]]["frames"][it["wf"]][f"a{it['ai']}"] = [
            px, py, it["w"], it["h"], it["fcx"], it["fy"]
        ]

    out_webp = ROOT / "assets2k/auta-2k.webp"
    out_json = ROOT / "assets2k/auta-2k.json"
    atlas.save(out_webp, "WEBP", quality=88, method=6)
    meta_out = {
        "version": 2,
        "atlas": {"w": atlas_w, "h": atlas_h, "scale": ATLAS_SCALE},
        "cars": cars_meta,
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
    for cid in CAR_IDS:
        a0 = cars_meta[cid]["frames"][0]["a0"]
        a2 = cars_meta[cid]["frames"][0]["a2"]
        a4 = cars_meta[cid]["frames"][0]["a4"]
        print(f"  {cid}: a0={a0[2]}x{a0[3]}, a2={a2[2]}x{a2[3]}, a4={a4[2]}x{a4[3]} (hl={cars_meta[cid]['hl']}, hw={cars_meta[cid]['hw']})", flush=True)

    build_contact_sheet(sprites_by_id, args.sheet)

    if ram_mib >= HARD_RAM_MIB:
        print(f"WARNING: RAM {ram_mib:.2f} MiB >= {HARD_RAM_MIB} MiB cap!", flush=True)
    if webp_kb > HARD_WEBP_KB:
        print(f"WARNING: WebP {webp_kb:.1f} KB > {HARD_WEBP_KB} KB cap!", flush=True)


if __name__ == "__main__":
    main()
