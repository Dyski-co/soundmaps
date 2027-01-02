"""Make a partner edition's example score from an outreach score in scores/.
Recolours the two places (blue, orange) into the edition's two colours, and replaces the credit line with "Dyski with <partner>".
Usage: python3 _editions/make_score.py scores/<file>.png images/editions/<slug>-score.jpg "<partner>" "#accent" "#second"
Needs: pillow, numpy, fonttools, brotli."""
import sys, io
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont

src, out, partner, acc, sec = sys.argv[1:6]
hexrgb = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], float)
NA, NB = hexrgb(acc), hexrgb(sec)

im = Image.open(src).convert("RGB"); W, H = im.size; k = W / 1200
a = np.array(im).astype(np.float32)
s = a.max(-1) - a.min(-1); r, b = a[..., 0], a[..., 2]
isA, isB = (b - r) > 20, (r - b) > 35
o = a.copy()
for mask, C, N, sat in [(isA, np.array([36, 51, 214.]), NA, 178.), (isB, np.array([232, 101, 10.]), NB, 222.)]:
    al = np.clip(s / sat, 0, 1)[..., None]
    bg = np.where(al < .9, (a - al * C) / np.clip(1 - al, 1e-3, 1), 250).mean(-1, keepdims=True)
    o[mask] = ((1 - al) * np.clip(bg, 0, 255) + al * N)[mask]
im = Image.fromarray(o.astype(np.uint8))

# credit line: bottom left of the side panel
f = TTFont("fonts/u001-reg.woff2"); f.flavor = None; buf = io.BytesIO(); f.save(buf); buf.seek(0)
font = ImageFont.truetype(buf, round(13 * k))
d = ImageDraw.Draw(im)
d.rectangle([round(818 * k), round(739 * k), round(1148 * k), round(757 * k)], fill=(252, 252, 253))
x, y = 824 * k, 751 * k
for t, c in [("Dyski", tuple(NB.astype(int))), (" with ", (118, 118, 118)), (partner, tuple(NA.astype(int)))]:
    d.text((x, y), t, font=font, fill=c, anchor="ls"); x += d.textlength(t, font=font)
if W > 1200: im = im.resize((1200, round(H * 1200 / W)), Image.LANCZOS)
im.save(out, quality=88)
print(out, im.size)
