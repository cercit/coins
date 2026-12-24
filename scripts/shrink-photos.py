"""Smaller .webp copies of the history photos of the three coin stories, next to the originals (needs Pillow).

    python scripts/shrink-photos.py

Reads india.html, china.html and timeline.html, finds each photo (whether the page names the .jpg or its copy), and makes a copy
when the original is over 120 KB: 1600 px wide for the first screen, chapter openers and last pages (shown up to 1240 px wide),
1000 px for the photos in the cards (shown up to 628 px).
The wide windows are never higher than wide, so a tall photo used only there is cut to its middle square: the same part shows. Pages then name the copy; originals stay for the next change."""
import pathlib, re
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
WIDE, CARD, OVER, QUALITY = 1600, 1000, 120 * 1024, 76
PHOTO = r"assets/history[a-z-]*/[\w-]+\.(?:jpg|webp)"

pages, need, cards = {}, {}, set()
for name in ('india', 'china', 'timeline'):
    page = ROOT / (name + '.html')
    text = pages[page] = page.read_bytes().decode('utf-8')
    for m in re.finditer(PHOTO, text):
        before = text[:m.start()]
        scene = re.findall(r'<(?:div|section) class="scene ([\w -]+)"', before)
        wide = not scene or 'scene-chapter' in scene[-1] or 'finale' in scene[-1]
        key = m[0].rsplit('.', 1)[0]
        if not wide: cards.add(key)
        need[key] = max(need.get(key, 0), WIDE if wide else CARD)

use, was, now = {}, 0, 0
for key, width in sorted(need.items()):
    jpg, webp = ROOT / (key + '.jpg'), ROOT / (key + '.webp')
    size = jpg.stat().st_size
    if size > OVER:
        im = Image.open(jpg).convert('RGB')
        if key not in cards and im.height > im.width:
            top = (im.height - im.width) // 2
            im = im.crop((0, top, im.width, top + im.width))
        width = min(width, im.width)
        im.resize((width, round(im.height * width / im.width)), Image.LANCZOS).save(webp, 'WEBP', quality=QUALITY, method=6)
    if webp.exists() and webp.stat().st_size < size: use[key] = key + '.webp'
    else: use[key] = key + '.jpg'
    was += size; now += (ROOT / use[key]).stat().st_size
for page, text in pages.items():
    new = re.sub(PHOTO, lambda m: use[m[0].rsplit('.', 1)[0]], text)
    if new != text: page.write_bytes(new.encode('utf-8'))
print(f'{len(need)} photos, {was / 1e6:.1f} MB before, {now / 1e6:.1f} MB now, {sum(v.endswith("webp") for v in use.values())} copies')
