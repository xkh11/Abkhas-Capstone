from art import *
from art3 import subtle_ht, compose3
from PIL import ImageDraw

def tone(a, mode):
    L = (a @ [0.299, 0.587, 0.114])[..., None]
    warmc, k = (hexrgb('#d9963c'), .30) if mode == 'hurr' else (hexrgb('#c9a46a'), .14)
    g = a * (1 - k) + (L * 2 * warmc) * k
    g = g + (hexrgb('#5a1a2c') - .5) * 0.12 * (1 - L) ** 2
    Lg = (g @ [0.299, 0.587, 0.114])[..., None]
    g = Lg + (g - Lg) * 1.35
    return np.clip((g - .5) * 1.15 + .5, 0, 1)

def brush_paint(src, radii=(30, 16, 9, 5), seed=0, thresh=(0, .07, .09, .13)):
    rng = np.random.default_rng(seed)
    h, w, _ = src.shape
    canvas = Image.fromarray((ndi.gaussian_filter(src, (30, 30, 0)) * 255).astype('uint8'))
    for li, r in enumerate(radii):
        ref = ndi.gaussian_filter(src, (r * .5, r * .5, 0))
        Lr = ref @ [0.299, 0.587, 0.114]
        gy = ndi.sobel(ndi.gaussian_filter(Lr, r * .4), 0); gx = ndi.sobel(ndi.gaussian_filter(Lr, r * .4), 1)
        cur = np.asarray(canvas).astype(float) / 255
        err = np.sqrt(((cur - ref) ** 2).sum(2))
        pts = []
        for y in range(0, h, r):
            for x in range(0, w, r):
                cell = err[y:y + r, x:x + r]
                if li == 0 or cell.mean() > thresh[li]:
                    iy, ix = np.unravel_index(np.argmax(cell), cell.shape)
                    pts.append((y + iy, x + ix))
        rng.shuffle(pts)
        d = ImageDraw.Draw(canvas, 'RGBA')
        for (y, x) in pts:
            c = ref[y, x] * (1 + rng.normal(0, .05, 3)) + rng.normal(0, .02)
            ang = np.arctan2(gy[y, x], gx[y, x]) + np.pi / 2 + rng.normal(0, .25)
            mag = np.hypot(gy[y, x], gx[y, x])
            L = r * (1.8 + 2.8 * rng.random()) * (0.7 if mag > .4 else 1.3)
            dx, dy = np.cos(ang) * L / 2, np.sin(ang) * L / 2
            col = tuple(int(v) for v in np.clip(c * 255, 0, 255)) + (int(215 + 40 * rng.random()),)
            d.line([(x - dx, y - dy), (x + dx, y + dy)], fill=col, width=max(2, int(r * (0.8 + .4 * rng.random()))), joint='curve')
            rr = r * .45
            d.ellipse([x - dx - rr, y - dy - rr, x - dx + rr, y - dy + rr], fill=col)
            d.ellipse([x + dx - rr, y + dy - rr, x + dx + rr, y + dy + rr], fill=col)
    out = np.asarray(canvas).astype(float) / 255
    # canvas weave + bristle texture
    yy, xx = np.mgrid[0:h, 0:w]
    weave = (np.sin(xx * 1.9) * np.sin(yy * 1.9)) * .018
    out = out * (1 + weave[..., None] + 0.03 * lowfreq(h, w, .8, seed + 3)[..., None])
    vig = 1 - 0.28 * (((xx / w - .5) ** 2 + (yy / h - .48) ** 2) * 2.2)
    return np.clip(out * 0.95 * vig[..., None], 0, 1)
