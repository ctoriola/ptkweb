"""Makes the public brochure (primetek-company-brochure.pdf) from the full company profile.

    python3 -I tools/brochure.py "PTK Company Profile.pdf"

The full profile also holds certificates, contract letters and other private papers, so only the
page ranges in KEEP are copied. Check them whenever the profile changes. Images are reduced for
download; text stays as real text. Needs pymupdf and Pillow.
"""
import io
import json
import sys
from pathlib import Path

import pymupdf
from PIL import Image

KEEP = [(1, 34), (64, 64)]  # first and last page of each range, counted from 1
COVER = 2                   # page shown on the site
DPI, QUALITY = 48, 70       # the pages are 3000 pt wide, so 48 dpi is 2000 px across

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "primetek-company-brochure.pdf"

src, doc = pymupdf.open(sys.argv[1]), pymupdf.open()
for first, last in KEEP:
    doc.insert_pdf(src, from_page=first - 1, to_page=last - 1)

widths = {}
for page in doc:
    for info in page.get_image_info(xrefs=True):
        a, b = info["transform"][:2]
        widths[info["xref"]] = max(widths.get(info["xref"], 0), (a * a + b * b) ** 0.5)


def replace(xref, data, size, space, jpeg):
    doc.update_stream(xref, data, compress=not jpeg)
    if jpeg:
        doc.xref_set_key(xref, "Filter", "/DCTDecode")
    for key, value in (("DecodeParms", "null"), ("Decode", "null"), ("Width", str(size[0])),
                       ("Height", str(size[1])), ("ColorSpace", "/" + space), ("BitsPerComponent", "8")):
        doc.xref_set_key(xref, key, value)


def shrink(im, points, dpi):
    w = min(im.width, max(16, round(points / 72 * dpi)))
    return im.resize((w, max(1, round(im.height * w / im.width))), Image.LANCZOS)


for xref, points in widths.items():
    if not xref:
        continue
    kind, mask = doc.xref_get_key(xref, "SMask")
    pix = pymupdf.Pixmap(doc, xref)
    if pix.alpha:
        pix = pymupdf.Pixmap(pix, 0)
    if pix.colorspace is None or pix.colorspace.n not in (1, 3):
        pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
    im = shrink(Image.frombytes("L" if pix.n == 1 else "RGB", (pix.width, pix.height), pix.samples), points, DPI)
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=QUALITY, optimize=True)
    replace(xref, buf.getvalue(), im.size, "DeviceGray" if im.mode == "L" else "DeviceRGB", True)
    if kind == "xref":
        mask = int(mask.split()[0])
        pix = pymupdf.Pixmap(doc, mask)
        im = shrink(Image.frombytes("L", (pix.width, pix.height), pix.samples), points, DPI * 1.6)
        replace(mask, im.tobytes(), im.size, "DeviceGray", False)
        doc.xref_set_key(mask, "Matte", "null")

doc.set_metadata({"title": "PrimeTEK company brochure", "author": "PrimeTEK Safety & Security Consultants Ltd",
                  "subject": "Security and defence consultants, Abuja"})
doc.del_xml_metadata()
doc.set_language("en-NG")
doc.save(OUT, garbage=4, deflate=True, deflate_images=True, deflate_fonts=True, use_objstms=1)

pix = src[COVER - 1].get_pixmap(dpi=36)
cover = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
folder = ROOT / "assets/img/brochure"
folder.mkdir(parents=True, exist_ok=True)
for w in (640, 1200):
    cover.resize((w, round(cover.height * w / cover.width)), Image.LANCZOS).save(folder / f"cover-{w}.webp", quality=78, method=6)
info = ROOT / "content/documents/brochure.json"
data = json.loads(info.read_text())
data["bytes"] = OUT.stat().st_size
info.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
print(f"{OUT.name}: {len(doc)} pages, {OUT.stat().st_size / 1e6:.1f} MB")
