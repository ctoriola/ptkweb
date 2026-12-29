"""Turns brand/photos/* into the site's monochrome photo set (assets/img/photo).

Every photo gets the same black-and-white treatment so stock and commissioned
pictures sit together. To add one: put the original in brand/photos, add a line
to PHOTOS, then run `python3 tools/images.py` (needs Pillow).
"""
import json
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "brand/photos", ROOT / "assets/img/photo"
WIDTHS = (640, 1024)
BLACK, WHITE = (13, 12, 11), (244, 242, 239)

# output name: (source file, crop as fractions left/top/right/bottom, gamma: >1 darkens)
PHOTOS = {
    "lookout": ("officer-profile", (0.3, 0, 0.82, 0.375), 1.35),
    "briefing": ("officers-briefing", (0.12, 0, 1, 1), 1.35),
    "analyst": ("analyst-desk", (0, 0, 1, 1), 0.72),
    "keyboard": ("hands-keyboard", (0, 0.12, 1, 0.9), 0.95),
    "patrol": ("street-patrol", (0, 0, 1, 1), 1.1),
    "control-room": ("control-room", (0, 0, 1, 1), 0.95),
    "monitors": ("control-room", (0, 0, 0.62, 0.62), 0.95),
    "operator": ("field-operator", (0, 0.08, 1, 1), 1.55),
    "optics": ("field-operator", (0.22, 0.24, 0.86, 0.62), 1.5),
    "silhouettes": ("silhouettes-composite", (0, 0.34, 0.255, 1), 1.25),
}


def tone(im, gamma):
    grey = ImageOps.autocontrast(im.convert("L"), cutoff=(0.5, 0.5))
    lut = []
    for i in range(256):
        x = (i / 255) ** gamma
        x = x + 0.35 * (x * x * (3 - 2 * x) - x)  # gentle S-curve
        lut.append(round(x * 255))
    return ImageOps.colorize(grey.point(lut), BLACK, WHITE)


OUT.mkdir(parents=True, exist_ok=True)
manifest = {}
for name, (src, (l, t, r, b), gamma) in PHOTOS.items():
    im = Image.open(SRC / f"{src}.webp").convert("RGB")
    w, h = im.size
    im = tone(im.crop((int(l * w), int(t * h), int(r * w), int(b * h))), gamma)
    widths = [x for x in WIDTHS if x < im.width] + [im.width]
    manifest[name] = [[x, round(im.height * x / im.width)] for x in widths]
    for width in widths:
        out = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        out.save(OUT / f"{name}-{width}.webp", quality=72, method=6)
    print(name, im.size)

# Transparent subjects (brand/cutouts) keep their own tones and are only resized.
CUT = ROOT / "assets/img/cut"
CUT.mkdir(parents=True, exist_ok=True)
for path in sorted((ROOT / "brand/cutouts").glob("*.webp")):
    im = Image.open(path).convert("RGBA")
    manifest["cut/" + path.stem] = [[x, round(im.height * x / im.width)] for x in (520, 900, 1500)]
    for width, height in manifest["cut/" + path.stem]:
        im.resize((width, height), Image.LANCZOS).save(CUT / f"{path.stem}-{width}.webp", quality=72, alpha_quality=60, method=6)
# One file per photo in content/media, the same as the CMS writes. Photos added in the CMS are left alone.
for name, sizes in manifest.items():
    path = ROOT / f"content/media/{name.replace('/', '--')}.json"
    data = json.loads(path.read_text()) if path.exists() else {"name": name, "title": name.split("/")[-1].replace("-", " ").capitalize(), "tone": "original" if "/" in name else "mono"}
    data["sizes"] = sizes
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
