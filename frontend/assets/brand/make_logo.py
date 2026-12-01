from PIL import Image, ImageDraw

BG = (247, 245, 252)
COLORS = [(118, 37, 164), (23, 99, 61), (166, 83, 21)]
S = 4


def mark(size, scale, bg=None):
    """A target of three rings: one ring per goal, the centre is the focus."""
    W = size * S
    img = Image.new("RGBA", (W, W), bg + (255,) if bg else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c = W / 2
    R = W * scale / 2
    stroke = R * 0.17
    gap = R * 0.13
    r = R
    for col in COLORS[:2]:
        d.ellipse([c - r, c - r, c + r, c + r], outline=col + (255,), width=int(stroke))
        r -= stroke + gap
    d.ellipse([c - r, c - r, c + r, c + r], fill=COLORS[2] + (255,))
    return img.resize((size, size), Image.LANCZOS)


assets = "/app/frontend/assets/images/"
mark(1024, 0.60, BG).convert("RGB").save(assets + "icon.png")
mark(1024, 0.42).save(assets + "adaptive-icon.png")
mark(1024, 0.80).save(assets + "splash-image.png")
mark(196, 0.72, BG).convert("RGB").save(assets + "favicon.png")
print("done")
