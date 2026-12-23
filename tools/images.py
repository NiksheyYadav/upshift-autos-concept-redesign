"""Turn the raw renders into web images. python tools/images.py <render dir>   (needs Pillow and numpy)
Skips anything not rendered yet, so it can run part-way through."""
import json, pathlib, shutil, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

src, root = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent
out = root / 'public/img'
jobs = []
def add(name, dest, q, size=None): jobs.append((src / name, out / dest, q, size))
for l in ('protect', 'restyle', 'newpaint', 'drive'):
    add(f'{l}-l.png', f'{l}-l.avif', 74, None); add(f'{l}-p.png', f'{l}-p.avif', 72, None)
add('macro.png', 'macro.avif', 70, None); add('side.png', 'side.avif', 76)
for k, n in (('l', 63), ('p', 47)):
    for i in range(n): add(f'o{k}-{i:03d}.png', f'orbit-{k}/{i:02d}.avif', 72 if i in (0, n - 1) else 62)
def run(j):
    s, d, q, size = j
    if not s.exists() or (d.exists() and d.stat().st_mtime > s.stat().st_mtime): return
    d.parent.mkdir(parents=True, exist_ok=True); im = Image.open(s)
    if size: im = im.resize(size, Image.LANCZOS)
    im.save(d, quality=q, speed=5)
with ThreadPoolExecutor(2) as ex: list(ex.map(run, jobs))

# Wheels: centre x, centre y, rim radius in side.png pixels (from the orthographic camera).
W = [(299, 336.5, 95), (1195, 336.5, 95)]
if (src / 'side.png').exists():
    im = Image.open(src / 'side.png').convert('RGBA'); R = 95; yy, xx = np.mgrid[-R:R, -R:R] + .5; disc = np.clip(R - np.hypot(xx, yy), 0, 1.5) / 1.5
    for (cx, cy, r), n in zip(W, 'rf'):
        a = im.crop((int(cx - R), int(cy - R), int(cx + R), int(cy + R))).resize((2 * R, 2 * R))
        def save(img, name):
            px = np.array(img).astype(float); px[..., 3] *= disc; Image.fromarray(px.astype('uint8')).resize((260, 260), Image.LANCZOS).save(out / name, quality=66)
        save(a, f'wheel-{n}.avif')
        acc = np.zeros((2 * R, 2 * R, 4)); N = 60
        for t in range(N): acc += np.array(a.rotate(t * 72 / N - 36, Image.BICUBIC)).astype(float)
        acc /= N; acc[..., 3] = 255; save(Image.fromarray(acc.astype('uint8')), f'blur-{n}.avif')
    json.dump([[x / 1600, y / 600, 2 * r / 1600] for x, y, r in W], open(root / 'src/wheels.json', 'w'))
A = {k: json.load(open(src / f'anchors-{k}.json')) for k in 'lp'}
json.dump(A, open(root / 'src/anchors.json', 'w'), indent=1)
tot = sum(f.stat().st_size for f in out.rglob('*.avif'))
print(len(list(out.rglob('*.avif'))), 'images', tot // 1024, 'KB')
