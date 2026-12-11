"""Build the application page at public/portfolio/ from a CV and a portfolio PDF.

Phones do not show a PDF inside a web page (iOS shows only its first page, Android offers
a download), so every PDF page is rendered to a JPEG and the page stacks them: CV first,
then the portfolio. Each PDF is also copied next to them as the download.

Run:  python scripts/build-portfolio.py --cv <cv.pdf> --portfolio <portfolio.pdf>
      (either one alone rebuilds only that section; --width and --quality are optional)
Needs PyMuPDF (pip install pymupdf) or, without it, poppler's pdftoppm on the PATH.
"""
import argparse, glob, os, re, shutil, subprocess, sys, tempfile
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'portfolio')
# section -> (image folder, download name, word used in the alt text)
SECTIONS = {'cv': ('cv', 'Suyang_Meng_CV.pdf', 'CV'),
            'portfolio': ('pages', 'Suyang_Meng_Portfolio.pdf', 'Portfolio')}

ap = argparse.ArgumentParser()
ap.add_argument('--cv')
ap.add_argument('--portfolio')
ap.add_argument('--width', type=int, default=2000, help='pixel width of each landscape page image')
ap.add_argument('--quality', type=int, default=84)
args = ap.parse_args()
if not (args.cv or args.portfolio):
    ap.error('give --cv, --portfolio or both')


def render(pdf, width):
    """Yield one PIL image per PDF page. Portrait pages are rendered at 0.7 x width."""
    try:
        import fitz
    except ImportError:
        fitz = None
    if fitz:
        for page in fitz.open(pdf):
            w = width if page.rect.width >= page.rect.height else round(width * .7)
            z = w / page.rect.width
            pix = page.get_pixmap(matrix=fitz.Matrix(z, z), alpha=False)
            yield Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
        return
    if not shutil.which('pdftoppm'):
        sys.exit('Install PyMuPDF (pip install pymupdf) or poppler (pdftoppm).')
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['pdftoppm', '-png', '-scale-to-x', str(width), '-scale-to-y', '-1',
                        pdf, os.path.join(tmp, 'p')], check=True)
        for f in sorted(glob.glob(os.path.join(tmp, 'p-*.png'))):
            im = Image.open(f).convert('RGB')
            if im.height > im.width:
                im = im.resize((round(width * .7), round(im.height * .7)), Image.LANCZOS)
            yield im


index = os.path.join(ROOT, 'index.html')
html = open(index, encoding='utf-8').read()

for key, pdf in (('cv', args.cv), ('portfolio', args.portfolio)):
    if not pdf:
        continue
    folder, pdf_name, word = SECTIONS[key]
    out = os.path.join(ROOT, folder)
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(out)
    rows = []
    for n, im in enumerate(render(pdf, args.width), 1):
        name = f'{n:02d}.jpg'
        im.save(os.path.join(out, name), 'JPEG', quality=args.quality, optimize=True, progressive=True)
        rows.append((name, im.width, im.height))
    total = len(rows)
    if not total:
        sys.exit('No pages found in ' + pdf)
    shutil.copyfile(pdf, os.path.join(ROOT, pdf_name))

    figs = []
    for n, (name, w, h) in enumerate(rows, 1):
        load = 'eager' if key == 'cv' and n == 1 else 'lazy'
        tall = ' tall' if h > w else ''
        figs.append(f'<figure class="pf-page{tall}"><img src="{folder}/{name}" width="{w}" height="{h}" '
                    f'loading="{load}" decoding="async" alt="{word} page {n} of {total}">'
                    f'<figcaption>{n:02d} / {total:02d}</figcaption></figure>')
    html, found = re.subn(rf'(<!-- {key}:start -->).*?(<!-- {key}:end -->)',
                          lambda m: m.group(1) + '\n' + '\n'.join(figs) + '\n' + m.group(2), html, flags=re.S)
    if not found:
        sys.exit(f'{key}:start / {key}:end markers are missing from public/portfolio/index.html')
    size = sum(os.path.getsize(os.path.join(out, r[0])) for r in rows) / 1e6
    print(f'{key}: {total} pages, {size:.1f} MB of images, PDF copied as {pdf_name}')

open(index, 'w', encoding='utf-8', newline='\n').write(html)
