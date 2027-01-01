from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

SRC = Path(__file__).resolve().parent.parent / "public" / "assets" / "dice" / "dice-vault-sheet.jpg"
OUT_DIR = SRC.parent
QA_PATH = Path(
    r"C:\Users\Pedro Heidemann\.gemini\antigravity\brain\dd7b963c-1297-4818-91c6-6c022d92dedd\scratch\dice_crops_qa_alpha.png"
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

# Tight square crop boxes + exact hexagonal silhouette vertices (cx, cy, size, rx, ry)
# Each D20 sits vertically-pointed (top vertex at 12 o'clock, bottom at 6 o'clock).
HEX_PARAMS = [
    # Row 1: (cx, cy, box_size, hex_rx, hex_ry)
    [
        (178, 214, 218, 93, 98),   # obsidiana-classica
        (423, 214, 218, 95, 98),   # aco-forjado
        (672, 213, 218, 95, 98),   # marfim-real
        (917, 213, 218, 95, 98),   # cristal-arcano
        (1152, 214, 218, 95, 98),  # osso-antigo
    ],
    # Row 2
    [
        (174, 517, 224, 98, 102),   # rubi-draconico
        (421, 517, 224, 98, 102),   # esmeralda-elfica
        (672, 517, 224, 98, 102),   # ouro-celestial
        (921, 517, 224, 98, 102),   # dado-destino-partido
        (1163, 517, 224, 98, 102),  # dado-dourado-sorte
    ],
]


def make_hex_alpha_mask(out_size: int, box_size: int, rx: float, ry: float) -> Image.Image:
    """Renders an anti-aliased pointy-top hexagon matching the D20 silhouette exactly."""
    scale = 4
    S = out_size * scale
    mask = Image.new("L", (S, S), 0)
    draw = ImageDraw.Draw(mask)
    cx = S / 2.0
    cy = S / 2.0
    sx = (rx / box_size) * S
    sy = (ry / box_size) * S
    # Slight vertical offset (D20 sits cleanly centered in crop)
    # 6 vertices of a pointy-top hexagon (top, upper-right, lower-right, bottom, lower-left, upper-left)
    pts = [
        (cx, cy - sy),
        (cx + sx, cy - sy * 0.48),
        (cx + sx, cy + sy * 0.48),
        (cx, cy + sy),
        (cx - sx, cy + sy * 0.48),
        (cx - sx, cy - sy * 0.48),
    ]
    draw.polygon(pts, fill=255)
    mask = mask.resize((out_size, out_size), Image.Resampling.LANCZOS)
    return mask.filter(ImageFilter.GaussianBlur(radius=0.5))


def main() -> None:
    im = Image.open(SRC).convert("RGB")
    w, h = im.size
    print(f"Loaded {SRC.name} ({w}x{h})")

    cell_sz = 256
    pad = 12
    qa_w = 5 * cell_sz + 6 * pad
    qa_h = 2 * (cell_sz + 26) + 3 * pad
    qa = Image.new("RGB", (qa_w, qa_h), (48, 28, 20))
    draw = ImageDraw.Draw(qa)

    for r, row_names in enumerate(NAMES_GRID):
        for c, fname in enumerate(row_names):
            cx, cy, size, rx, ry = HEX_PARAMS[r][c]
            half = size // 2
            left = max(0, cx - half)
            top = max(0, cy - half)
            right = min(w, left + size)
            bottom = min(h, top + size)
            crop = im.crop((left, top, right, bottom)).resize(
                (256, 256), Image.Resampling.LANCZOS
            )
            mask = make_hex_alpha_mask(256, size, rx, ry)
            rgba = crop.convert("RGBA")
            rgba.putalpha(mask)
            out_path = OUT_DIR / fname
            rgba.save(out_path, format="WEBP", quality=92, method=6)

            apx = rgba.getchannel("A")
            corner_a = [
                apx.getpixel((0, 0)),
                apx.getpixel((255, 0)),
                apx.getpixel((0, 255)),
                apx.getpixel((255, 255)),
            ]
            center_a = apx.getpixel((128, 128))
            print(
                f"Saved {fname}: size={out_path.stat().st_size}B corners_a={corner_a} center_a={center_a}"
            )

            qx = pad + c * (cell_sz + pad)
            qy = pad + r * (cell_sz + 26 + pad)
            draw.rectangle([qx, qy, qx + cell_sz - 1, qy + cell_sz - 1], fill=(64, 34, 24), outline=(207, 162, 70), width=2)
            qa.paste(rgba, (qx, qy), rgba)
            draw.text((qx + 6, qy + cell_sz + 5), fname, fill=(242, 201, 107))

    QA_PATH.parent.mkdir(parents=True, exist_ok=True)
    qa.save(QA_PATH)
    print(f"Saved hexagonal alpha QA contact sheet: {QA_PATH}")


if __name__ == "__main__":
    main()
