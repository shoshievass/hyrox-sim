"""Draw a HYROX-flavoured app icon: a loaded sled being driven forward, with "8×1K" beneath.
Usage: python3 tools/make-icon.py src   (macOS: uses the system DIN Condensed font)
"""
import sys, os
from PIL import Image, ImageDraw, ImageFont

out = sys.argv[1]
S = 1024  # draw large, downsample for smooth edges
BG = (17, 19, 23)
YEL = (255, 210, 0)
RED = (200, 49, 43)
INK = BG

layer = Image.new("RGBA", (S, S), BG + (255,))
d = ImageDraw.Draw(layer)

# speed lines trailing behind the pusher side
for y, x0, x1 in [(330, 70, 230), (410, 40, 215), (490, 90, 230)]:
    d.rounded_rectangle([x0, y - 14, x1, y + 14], radius=14, fill=RED)

# sled runner: long skid with upturned nose at the front (right)
d.rounded_rectangle([270, 630, 800, 680], radius=25, fill=YEL)
d.polygon([(770, 630), (850, 545), (885, 572), (815, 680)], fill=YEL)

# weight plate (side view) loaded on the front post
cx, cy, r = 590, 480, 150
d.rectangle([cx - 20, cy, cx + 20, 635], fill=YEL)
d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=YEL)
d.ellipse([cx - r + 34, cy - r + 34, cx + r - 34, cy + r - 34], fill=BG)
d.ellipse([cx - r + 58, cy - r + 58, cx + r - 58, cy + r - 58], fill=YEL)
d.ellipse([cx - 26, cy - 26, cx + 26, cy + 26], fill=BG)

# push poles at the back, leaning back toward the pusher
d.polygon([(300, 635), (345, 635), (300, 215), (258, 221)], fill=YEL)
d.polygon([(370, 635), (415, 635), (372, 215), (330, 221)], fill=YEL)
d.rounded_rectangle([236, 196, 394, 236], radius=20, fill=YEL)

# label
font = ImageFont.truetype("/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf", 190)
text = "8×1K"
tw = d.textlength(text, font=font)
d.text(((S - tw) / 2, 725), text, font=font, fill=(244, 244, 241))

# shrink artwork toward the centre so it sits inside the maskable safe zone
k = 0.88
small = layer.resize((int(S * k), int(S * k)), Image.LANCZOS)
img = Image.new("RGB", (S, S), BG)
off = (S - small.width) // 2
img.paste(small, (off, off + 10))
for name, size in [("icon-sled-512.png", 512), ("icon-sled-192.png", 192), ("icon-sled-180.png", 180)]:
    img.resize((size, size), Image.LANCZOS).save(os.path.join(out, name), optimize=True)
print("ok")
