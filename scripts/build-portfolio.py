"""Turn a portfolio PDF into the scrolling page at public/portfolio/.

Phones do not show a PDF inside a web page (iOS shows only its first page, Android offers
a download), so every PDF page is rendered to a JPEG and the page stacks them. The PDF
itself is copied next to them as the download.

Run:  python scripts/build-portfolio.py <portfolio.pdf> [--width 2000] [--quality 84]
Needs PyMuPDF (pip install pymupdf) or, without it, poppler's pdftoppm on the PATH.
"""
import argparse, glob, os, re, shutil, subprocess, sys, tempfile
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'portfolio')
PDF_NAME = 'Suyang_Meng_Portfolio.pdf'

ap = argparse.ArgumentParser()
ap.add_argument('pdf')
ap.add_argument('--width', type=int, default=2000, help='pixel width of each page image')
ap.add_argument('--quality', type=int, default=84)
args = ap.parse_args()


def render(pdf, width):
    """Yield one PIL image per PDF page, `width` pixels wide."""
    try:
        import fitz
    except ImportError:
        fitz = None
    if fitz:
        for page in fitz.open(pdf):
            z = width / page.rect.width
            pix = page.get_pixmap(matrix=fitz.Matrix(z, z), alpha=False)
            yield Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
        return
    if not shutil.which('pdftoppm'):
        sys.exit('Install PyMuPDF (pip install pymupdf) or poppler (pdftoppm).')
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['pdftoppm', '-png', '-scale-to-x', str(width), '-scale-to-y', '-1',
                        pdf, os.path.join(tmp, 'p')], check=True)
        for f in sorted(glob.glob(os.path.join(tmp, 'p-*.png'))):
            yield Image.open(f).convert('RGB')


pages_dir = os.path.join(ROOT, 'pages')
shutil.rmtree(pages_dir, ignore_errors=True)
os.makedirs(pages_dir)

rows = []
for n, im in enumerate(render(args.pdf, args.width), 1):
    name = f'{n:02d}.jpg'
    im.save(os.path.join(pages_dir, name), 'JPEG', quality=args.quality, optimize=True, progressive=True)
    rows.append((name, im.width, im.height))
total = len(rows)
if not total:
    sys.exit('No pages found in ' + args.pdf)

shutil.copyfile(args.pdf, os.path.join(ROOT, PDF_NAME))

figs = []
for n, (name, w, h) in enumerate(rows, 1):
    load = 'eager' if n <= 2 else 'lazy'
    figs.append(f'<figure class="pf-page" id="p{n}"><img src="pages/{name}" width="{w}" height="{h}" '
                f'loading="{load}" decoding="async" alt="Portfolio page {n} of {total}">'
                f'<figcaption>{n:02d} / {total:02d}</figcaption></figure>')

index = os.path.join(ROOT, 'index.html')
html = open(index, encoding='utf-8').read()
html, found = re.subn(r'(<!-- pages:start -->).*?(<!-- pages:end -->)',
                      lambda m: m.group(1) + '\n' + '\n'.join(figs) + '\n' + m.group(2), html, flags=re.S)
if not found:
    sys.exit('pages:start / pages:end markers are missing from public/portfolio/index.html')
open(index, 'w', encoding='utf-8', newline='\n').write(html)

size = sum(os.path.getsize(os.path.join(pages_dir, r[0])) for r in rows) / 1e6
print(f'{total} pages, {size:.1f} MB of images, PDF copied as {PDF_NAME}')
