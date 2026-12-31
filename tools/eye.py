"""Makes the small pictures behind the eagle's blink, its moving eye and the mouse ring (src/site.js):
  assets/img/cut/eagle-eye.webp   the eagle's iris with the white P lifted off, so the P can move
  assets/img/cut/eagle-lid.webp   the closed eyelid, for the blink
  assets/img/cursor/*.png         the dot, at 1x and 2x
Run it again only if the eagle picture changes: python3 tools/eye.py"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

IMG = Path(__file__).resolve().parent.parent / 'assets/img'
CX, CY, R = 1057, 605, 150          # the iris, in pixels of the 1500 wide picture
BOX = (CX - R, CY - R, CX + R, CY + R)

eagle = np.asarray(Image.open(IMG / 'cut/eagle-1500.webp').convert('RGB')).astype(float)
eye = eagle[BOX[1]:BOX[3], BOX[0]:BOX[2]]
low, high = eye.min(2), eye.max(2)
yy, xx = np.mgrid[:2 * R, :2 * R] - R + .5
rad = np.hypot(xx, yy)

# the P: nearly white, in one or two big pieces inside the iris (the glints are small)
seed = (low > 120) & (rad < 125)
lab, n = nd.label(seed)
size = nd.sum(seed, lab, range(1, n + 1))
far = nd.maximum(rad, lab, range(1, n + 1))
mark = np.isin(lab, [i + 1 for i in range(n) if size[i] > 900 or (size[i] > 40 and far[i] < 98)])   # not the glint low on the iris
hole = nd.binary_dilation(mark, iterations=7)

# fill from the same iris turned about its centre: the fibres run outwards, so they still line up
fill, have = np.zeros_like(eye), np.zeros(hole.shape, bool)
for a in [v for k in range(1, 36) for v in (k * 5, -k * 5)]:
    turn = lambda m, o: nd.rotate(m, a, axes=(1, 0), reshape=False, order=o, mode='nearest')
    ok = (turn(hole.astype(float), 1) < .02) & hole & ~have & (turn((rad < 128).astype(float), 1) > .9)
    fill[ok] = turn(eye, 1)[ok]; have |= ok
    if have[hole & (rad > 20)].all(): break
todo = hole & ~have
if todo.any():
    near = nd.distance_transform_edt(todo, return_distances=False, return_indices=True)
    src = np.where(hole[..., None], fill, eye); fill[todo] = src[tuple(near)][todo]
soft = nd.gaussian_filter(fill, (1.2, 1.2, 0))
base = np.where(hole[..., None], soft, eye)
# carry the light across the hole so it has no visible border
keep = (~hole).astype(float); blur = lambda m: nd.gaussian_filter(m, 16)
light = np.stack([blur(eye[..., c] * keep) / np.maximum(blur(keep), 1e-3) for c in range(3)], 2)
now = np.stack([blur(base[..., c]) for c in range(3)], 2)
base = np.where(hole[..., None], base * np.clip(light / np.maximum(now, 1), .6, 1.6), eye)
mix = nd.gaussian_filter(base, (2.6, 2.6, 0)); rim = (nd.binary_dilation(hole, iterations=2) & ~nd.binary_erosion(hole, iterations=5))[..., None]
base = np.where(rim, mix, base)
pupil = np.clip(1 - rad / 46, 0, 1)[..., None] ** .8          # a soft pupil gives the P something to float over
base *= 1 - .72 * pupil
alpha = np.clip((R - 3 - rad) / 10, 0, 1) * 255
Image.fromarray(np.dstack([base.clip(0, 255), alpha]).astype('uint8'), 'RGBA').save(IMG / 'cut/eagle-eye.webp', quality=86, method=6)
ys, xs = np.nonzero(mark)
print('P in the picture: x', xs.min() + BOX[0], xs.max() + BOX[0], 'y', ys.min() + BOX[1], ys.max() + BOX[1], 'colour', eye[nd.binary_erosion(mark, iterations=3)].mean(0).round(), 'holes left', int(todo.sum()))

(IMG / 'cursor').mkdir(exist_ok=True)
for name, dot, line in (('dot', '#ef5b00', '#0f0e0d'), ('dot-ink', '#0f0e0d', '#ef5b00')):
    big = Image.new('RGBA', (512, 512)); d = ImageDraw.Draw(big)
    d.ellipse([96, 96, 415, 415], fill=line); d.ellipse([128, 128, 383, 383], fill=dot)
    for w, tail in ((16, ''), (32, '@2x')): big.resize((w, w), Image.LANCZOS).save(IMG / f'cursor/{name}{tail}.png', optimize=True)

# the eyelid, closed: skin from beside the eye, bent over the eyeball, cut to the shape of the opening
LX, LY, L = 887, 435, 340
full = eagle[LY:LY + L, LX:LX + L]
gap = nd.binary_opening(full[..., 0] - full[..., 1:].max(2) > 13, iterations=2)
gap[BOX[1] - LY:BOX[3] - LY, BOX[0] - LX:BOX[2] - LX] |= mark
gap = nd.binary_fill_holes(nd.binary_closing(gap, iterations=9)); lab, n = nd.label(gap)
gap = lab == 1 + int(np.argmax(nd.sum(gap, lab, range(1, n + 1))))
gap = nd.gaussian_filter(nd.binary_dilation(gap, iterations=4).astype(float), 3) > .5
skin = np.asarray(Image.open(IMG / 'cut/eagle-1500.webp').convert('L').crop((640, 470, 860, 690))).astype(float)
yy, xx = np.mgrid[:L, :L]; u, v = (xx - (CX - LX)) / 150, (yy - (CY - LY)) / 150
ball = np.clip(1 - u ** 2 * .75 - v ** 2 * .75, 0, 1)
sx = 78 + u * (56 + 14 * u ** 2); sy = 110 + (v - .28 * (1 - u ** 2)) * 78     # rows of scales sag like a lid
lid = nd.map_coordinates(skin, [sy.clip(0, 219), sx.clip(0, 219)], order=3).clip(0, 255)
lid = 14 + (lid / 255) ** .8 * 235 * (.25 + .75 * ball) * np.clip((v + 1.05) / .7, .25, 1)   # shaded by the brow
seam = v - (.34 + .3 * (1 - np.clip(u, -1, 1) ** 2))                            # where the lids meet
lid = lid * (1 - .92 * np.exp(-(seam / .035) ** 2)) + 105 * np.exp(-((seam + .075) / .03) ** 2) * ball
for k in (.62, .95): lid *= 1 - .45 * np.exp(-((seam + k) / .03) ** 2)          # two folds above
a = nd.gaussian_filter(gap.astype(float), 1.6) * 255
Image.fromarray(np.dstack([lid * 1.0, lid * .985, lid * .97, a]).clip(0, 255).astype('uint8'), 'RGBA').save(IMG / 'cut/eagle-lid.webp', quality=84, method=6)
