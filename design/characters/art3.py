from art import *
from art2 import frame_ht

def kuwahara(a, r=6):
    L = a @ [0.299, 0.587, 0.114]
    k = r + 1
    means, vars_ = [], []
    for oy, ox in [(-r//2-0, -r//2), (-r//2, r//2), (r//2, -r//2), (r//2, r//2)]:
        sh = lambda x: ndi.shift(x, (oy, ox) + ((0,) if x.ndim == 3 else ()), order=0, mode='nearest')
        mL = ndi.uniform_filter(L, k); vL = ndi.uniform_filter(L * L, k) - mL ** 2
        mC = np.stack([ndi.uniform_filter(a[..., i], k) for i in range(3)], -1)
        means.append(sh(mC)); vars_.append(sh(vL))
    idx = np.argmin(np.stack(vars_), 0)
    M = np.stack(means)
    return np.take_along_axis(M, idx[None, ..., None].repeat(3, -1), 0)[0]

def paint(a, mode):
    p = kuwahara(ndi.gaussian_filter(a, (1.5, 1.5, 0)), 7); p = kuwahara(p, 4); p = kuwahara(p, 3)
    p = ndi.gaussian_filter(p, (1.6, 1.6, 0))
    L = (p @ [0.299, 0.587, 0.114])[..., None]
    if mode == 'hurr':
        warmc, k = hexrgb('#d9963c'), .28
    else:
        warmc, k = hexrgb('#c9a46a'), .14
    g = p * (1 - k) + (L * 2 * warmc) * k
    g = g + (hexrgb('#5a1a2c') - .5) * 0.10 * (1 - L) ** 2
    Lg = (g @ [0.299, 0.587, 0.114])[..., None]
    g = Lg + (g - Lg) * 1.3
    g = np.clip((g - .5) * 1.12 + .5, 0, 1)
    # brushy paint grain
    h, w, _ = g.shape
    g = g * (1 + 0.035 * lowfreq(h, w, 2.2, 5)[..., None] + 0.04 * lowfreq(h, w, 25, 6)[..., None])
    yy, xx = np.mgrid[0:h, 0:w]
    vig = 1 - 0.28 * (((xx / w - .5) ** 2 + (yy / h - .48) ** 2) * 2.2)
    g = g * 0.93 * vig[..., None]
    return np.clip(g, 0, 1)

def subtle_ht(rgb, pitch=6, alpha=.34, seed=0):
    h, w, _ = rgb.shape
    L = rgb @ [0.299, 0.587, 0.114]
    cov = screen(ndi.gaussian_filter(np.clip(1 - L, 0, 1), pitch * .3), 45, pitch, (0, 0))
    cov = ndi.gaussian_filter(cov, .6)
    ink = rgb * 0.55
    paper = rgb * 0.82 + hexrgb('#f3e6c8') * 0.18
    ht = paper * (1 - cov[..., None]) + ink * cov[..., None]
    return np.clip(rgb * (1 - alpha) + ht * alpha, 0, 1)

def compose3(inner, panels, W, H, B, seed):
    can = frame_ht(H, W, seed)
    for rgb, al, x, y in panels:
        paste(inner, rgb, al, x, y)
    inner = subtle_ht(inner, seed=seed)
    can[B:H - B, B:W - B] = inner
    k = 3
    can[B - k:B, B - k:W - B + k] *= .3; can[H - B:H - B + k, B - k:W - B + k] *= .3
    can[B - k:H - B + k, B - k:B] *= .3; can[B - k:H - B + k, W - B:W - B + k] *= .3
    return Image.fromarray((np.clip(can, 0, 1) * 255).astype('uint8'))
