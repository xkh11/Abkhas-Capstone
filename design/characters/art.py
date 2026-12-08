"""Vintage Saudi print treatment for the ABKHAS falcon photographs (exploration only).
Real photo -> colour grade -> CMYK rosette halftone with misregistration, uneven ink,
paper grain, dust -> iridescent halftone frame -> sky-blue calligraphy panels."""
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage as ndi

RNG = np.random.default_rng(7)

def hexrgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float) / 255

def lowfreq(h, w, sigma, seed=0):
    r = np.random.default_rng(seed).standard_normal((h, w))
    n = ndi.gaussian_filter(r, sigma)
    return (n - n.mean()) / (n.std() + 1e-6)

def fix_corners(im, r=24):
    a = np.asarray(im).astype(float); h, w, _ = a.shape
    dark = a.mean(2) < 70
    zone = np.zeros((h, w), bool)
    for ys in (slice(0, r), slice(h - r, h)):
        for xs in (slice(0, r), slice(w - r, w)):
            zone[ys, xs] = True
    bad = dark & zone
    _, (iy, ix) = ndi.distance_transform_edt(bad, return_indices=True)
    a = a[iy, ix]
    return Image.fromarray(a.clip(0, 255).astype('uint8'))

def load_photo(path, W, H, crop=None):
    im = Image.open(path).convert('RGB')
    im = fix_corners(im)
    if crop: im = im.crop(crop)
    # cover-fit
    s = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = (im.width - W) // 2; y = (im.height - H) // 2
    im = im.crop((x, y, x + W, y + H)).filter(ImageFilter.GaussianBlur(0.8))
    return np.asarray(im).astype(float) / 255

def grade(a, mode):
    L = (a @ [0.299, 0.587, 0.114])[..., None]
    if mode == 'shaheen':
        sh, md, hi = hexrgb('#2a1520'), hexrgb('#7a7064'), hexrgb('#f1dfb8')
        k = 0.42
    else:
        sh, md, hi = hexrgb('#3a1418'), hexrgb('#b0702e'), hexrgb('#f6deae')
        k = 0.66
    t = np.where(L < .5, sh + (md - sh) * (L / .5), md + (hi - md) * ((L - .5) / .5))
    g = a * (1 - k) + t * k
    # split tone: burgundy shadows, amber highlights
    g = g + (hexrgb('#5a1a2c') - .5) * 0.18 * (1 - L) ** 2 + (hexrgb('#e9b55a') - .5) * 0.16 * L ** 2
    if mode == 'shaheen':  # keep the steel-blue plumage and a faded sky-blue air
        blue = np.clip((a[..., 2:3] - a[..., 0:1]) * 3, 0, 1)
        g = g * (1 - .6 * blue) + (a * .5 + hexrgb('#86b9d6') * .5) * .6 * blue
    Lg = (g @ [0.299, 0.587, 0.114])[..., None]
    g = Lg + (g - Lg) * 1.35  # richer, printed-ink saturation
    g = np.clip((g - .5) * 1.22 + .5, 0, 1)
    g = 0.035 + 0.94 * g  # faded blacks / paper whites
    return g

INKS = {'c': hexrgb('#1f8fc0'), 'm': hexrgb('#b8326a'), 'y': hexrgb('#f2c418'), 'k': hexrgb('#24181a')}
ANG = {'c': 15, 'm': 75, 'y': 0, 'k': 45}

def screen(val, ang, pitch, off):
    h, w = val.shape
    y, x = np.mgrid[0:h, 0:w].astype(float)
    x += off[0]; y += off[1]
    th = np.deg2rad(ang)
    u = x * np.cos(th) + y * np.sin(th); v = -x * np.sin(th) + y * np.cos(th)
    spot = (np.cos(2 * np.pi * u / pitch) + np.cos(2 * np.pi * v / pitch)) / 2  # 1 at cell centre
    thr = 1 - 2 * val
    aa = 0.16
    return np.clip((spot - thr) / aa + .5, 0, 1)

def halftone(rgb, pitch=5.6, paper='#efe1c2', seed=1, cont=0.16):
    h, w, _ = rgb.shape
    c, m, yy = 1 - rgb[..., 0], 1 - rgb[..., 1], 1 - rgb[..., 2]
    k = np.minimum(np.minimum(c, m), yy) * 0.85
    d = 1 - k + 1e-6
    ch = {'c': (c - k) / d, 'm': (m - k) / d, 'y': (yy - k) / d, 'k': k}
    P = hexrgb(paper)[None, None] * (1 + 0.035 * lowfreq(h, w, 1.2, seed + 9)[..., None]) * (1 + 0.05 * lowfreq(h, w, 60, seed + 3)[..., None])
    out = P.copy()
    offs = {'c': (1.4, -0.8), 'm': (-1.1, 1.2), 'y': (0.6, 0.9), 'k': (0, 0)}
    for i, n in enumerate('ymck'):
        v = np.clip(ch[n] * 0.92, 0, 1)
        v = np.clip(v * (1 + 0.10 * lowfreq(h, w, 40, seed + i)), 0, 1)  # uneven ink
        cov = screen(ndi.gaussian_filter(v, pitch * .35), ANG[n], pitch, offs[n])
        cov = ndi.gaussian_filter(cov, 0.45)  # ink spread
        out = out * (1 - cov[..., None] * (1 - INKS[n]))
    out = out * (1 - cont) + rgb * P * cont * 1.05
    # dust, scratches and worn edges
    rng = np.random.default_rng(seed)
    specks = ndi.gaussian_filter((rng.random((h, w)) > .9993).astype(float), .8) * 6
    out = out * (1 - np.clip(specks, 0, .5)[..., None]) + np.clip(specks, 0, .5)[..., None] * hexrgb(paper)
    yy_, xx_ = np.mgrid[0:h, 0:w]
    edge = np.minimum.reduce([xx_, yy_, w - 1 - xx_, h - 1 - yy_]).astype(float)
    vig = 1 - 0.10 * np.exp(-edge / 60) - 0.06 * ((xx_ / w - .5) ** 2 + (yy_ / h - .5) ** 2)
    return np.clip(out * vig[..., None], 0, 1)

def frame_texture(h, w, seed=4):
    pal = [hexrgb(x) for x in ['#13703a', '#2a6fa8', '#7a1f3d', '#c9962c', '#1f8f6e', '#34559e', '#13703a']]
    n = lowfreq(h, w, 9, seed) * .6 + lowfreq(h, w, 2.5, seed + 1) * .4
    t = (np.tanh(n * .9) + 1) / 2 * (len(pal) - 1)
    i = np.clip(t.astype(int), 0, len(pal) - 2); f = (t - i)[..., None]
    P = np.array(pal)
    return P[i] * (1 - f) + P[i + 1] * f

def rough_alpha(h, w, seed, amp=3.0):
    yy, xx = np.mgrid[0:h, 0:w]
    edge = np.minimum.reduce([xx, yy, w - 1 - xx, h - 1 - yy]).astype(float)
    n = lowfreq(h, w, 3, seed) * amp
    return np.clip((edge + n - 2) / 2, 0, 1)

def panel(mask_path, text_h, pad=(26, 14), ink='#1b2a57', seed=0, bg='#98c6e2'):
    m = Image.open(mask_path).convert('L')
    s = text_h / m.height
    m = m.resize((max(1, round(m.width * s)), text_h), Image.LANCZOS)
    w, h = m.width + 2 * pad[0], m.height + 2 * pad[1]
    base = np.ones((h, w, 3)) * hexrgb(bg)
    mott = lowfreq(h, w, 6, seed + 5)[..., None]
    base = base * (1 - 0.06 * np.clip(mott, 0, 1.5))
    sp = ndi.gaussian_filter(np.random.default_rng(seed).random((h, w)), 1.2); sp = (sp - sp.mean()) / sp.std()
    base = base * (1 - 0.05 * np.clip(sp, 0, 3)[..., None])
    tm = np.zeros((h, w)); tm[pad[1]:pad[1] + m.height, pad[0]:pad[0] + m.width] = np.asarray(m) / 255.
    tm = ndi.gaussian_filter(tm, 0.6)
    rgb = base * (1 - tm[..., None]) + hexrgb(ink) * tm[..., None]
    return rgb, rough_alpha(h, w, seed)

def paste(dst, src, alpha, x, y):
    h, w = alpha.shape
    region = dst[y:y + h, x:x + w]
    a = alpha[..., None]
    dst[y:y + h, x:x + w] = region * (1 - a) + src * a

def poster(photo, mode, panels, W=1200, H=1500, B=46, seed=0):
    """photo: graded HxW array for inner area; panels: list of (rgb, alpha, x, y) in inner coords."""
    canvas = np.zeros((H, W, 3))
    canvas[:] = frame_texture(H, W, seed + 4)
    inner = photo.copy()
    for rgb, al, x, y in panels:
        paste(inner, rgb, al, x, y)
    canvas[B:H - B, B:W - B] = inner
    # thin dark keyline inside the frame
    k = 3
    for (ys, xs) in [(slice(B - k, B), slice(B - k, W - B + k)), (slice(H - B, H - B + k), slice(B - k, W - B + k)),
                     (slice(B - k, H - B + k), slice(B - k, B)), (slice(B - k, H - B + k), slice(W - B, W - B + k))]:
        canvas[ys, xs] = canvas[ys, xs] * .35
    out = halftone(canvas, seed=seed)
    return Image.fromarray((out * 255).astype('uint8'))
