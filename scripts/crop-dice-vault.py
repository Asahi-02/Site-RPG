from pathlib import Path
from PIL import Image, ImageDraw

SRC = Path(__file__).resolve().parent.parent / "public" / "assets" / "dice" / "dice-vault-sheet.jpg"
OUT_DIR = SRC.parent
QA_PATH = Path(
    r"C:\Users\Pedro Heidemann\.gemini\antigravity\brain\dd7b963c-1297-4818-91c6-6c022d92dedd\scratch\dice_crops_qa.png"
)

NAMES_GRID = [
    [
        "obsidiana-classica.webp",
        "aco-forjado.webp",
        "marfim-real.webp",
        "cristal-arcano.webp",
        "osso-antigo.webp",
    ],
    [
        "rubi-draconico.webp",
        "esmeralda-elfica.webp",
        "ouro-celestial.webp",
        "dado-destino-partido.webp",
        "dado-dourado-sorte.webp",
    ],
]

# Per-cell crop centers tuned to the crimson velvet recesses of the 1344x756 collector's box
# (accounts for slight horizontal perspective toward the outer columns).
CROP_BOXES = [
    # Row 1: velvet spans y=98..326 (die tips ~114..312 -> cy=213, size=220)
    [
        (178, 214, 218),  # obsidiana-classica
        (423, 214, 218),  # aco-forjado
        (672, 213, 218),  # marfim-real
        (917, 213, 218),  # cristal-arcano
        (1152, 214, 218),  # osso-antigo
    ],
    # Row 2: velvet spans y=400..634 (die tips ~416..618 -> cy=517, size=224)
    [
        (174, 517, 224),  # rubi-draconico
        (421, 517, 224),  # esmeralda-elfica
        (672, 517, 224),  # ouro-celestial
        (921, 517, 224),  # dado-destino-partido
        (1163, 517, 224),  # dado-dourado-sorte
    ],
]


def apply_subtle_edge_vignette(crop: Image.Image) -> Image.Image:
    """Softens outer 10% border into deep crimson-black so no recess seam shows."""
    w, h = crop.size
    cx, cy = w / 2.0, h / 2.0
    max_r = w * 0.56
    px = crop.load()
    for y in range(h):
        for x in range(w):
            dx = (x - cx) / max_r
            dy = (y - cy) / max_r
            d = (dx * dx + dy * dy) ** 0.5
            if d > 0.78:
                t = min(1.0, (d - 0.78) / 0.34)
                fade = 1.0 - t * t * 0.72
                r, g, b = px[x, y]
                px[x, y] = (int(r * fade), int(g * fade), int(b * fade))
    return crop


def main() -> None:
    im = Image.open(SRC).convert("RGB")
    w, h = im.size
    print(f"Loaded {SRC.name} ({w}x{h})")

    cell_sz = 256
    pad = 12
    qa_w = 5 * cell_sz + 6 * pad
    qa_h = 2 * (cell_sz + 26) + 3 * pad
    qa = Image.new("RGB", (qa_w, qa_h), (20, 13, 8))
    draw = ImageDraw.Draw(qa)

    for r, row_names in enumerate(NAMES_GRID):
        for c, fname in enumerate(row_names):
            cx, cy, size = CROP_BOXES[r][c]
            half = size // 2
            left = max(0, cx - half)
            top = max(0, cy - half)
            right = min(w, left + size)
            bottom = min(h, top + size)
            # Clamp to exact square if hitting image border
            crop = im.crop((left, top, right, bottom)).resize(
                (256, 256), Image.Resampling.LANCZOS
            )
            crop = apply_subtle_edge_vignette(crop)
            out_path = OUT_DIR / fname
            crop.save(out_path, format="WEBP", quality=92, method=6)
            print(f"Saved {fname}: box=({left},{top},{right},{bottom}) size={out_path.stat().st_size}B")

            qx = pad + c * (cell_sz + pad)
            qy = pad + r * (cell_sz + 26 + pad)
            qa.paste(crop, (qx, qy))
            draw.rectangle([qx, qy, qx + cell_sz - 1, qy + cell_sz - 1], outline=(207, 162, 70), width=2)
            draw.text((qx + 6, qy + cell_sz + 5), fname, fill=(242, 201, 107))

    QA_PATH.parent.mkdir(parents=True, exist_ok=True)
    qa.save(QA_PATH)
    print(f"Saved QA contact sheet: {QA_PATH}")


if __name__ == "__main__":
    main()
