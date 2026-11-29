"""Small-icon thumbnails for character art (used through src/thumbnails.ts).

Each source is downscaled with Lanczos until its shorter side is 400px (smaller
sources keep their size) and saved as lossless WebP with alpha. A 400px short
side still has more pixels than the screen at devicePixelRatio 3 as long as the
rendered image's shorter side stays within 133 CSS px, so thumbnailFor() is
only used where the image box (with any hover or animated scale) fits 128px.

Sources are never modified or moved. Re-run after editing or adding art:

    python3 tools/make_thumbnails.py           # regenerate stale thumbnails
    python3 tools/make_thumbnails.py --check   # exit 1 if any thumbnail is stale
"""
from pathlib import Path
import hashlib
import json
import re
import sys

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'src' / 'assets'
OUT = ASSETS / 'thumbs'
MANIFEST = OUT / 'manifest.json'
SHORT_SIDE = 400
WEBP_OPTIONS = {'lossless': True, 'quality': 100, 'method': 6}
# Recorded per thumbnail; changing any of these makes every thumbnail stale.
SETTINGS = {'short_side': SHORT_SIDE, **WEBP_OPTIONS}

# Single imports that are also shown as small icons (party members, booth
# enemies outside BOOTH_CHARACTERS, past stamps). Keep in sync with the
# SINGLE_SOURCES glob in src/thumbnails.ts.
SINGLE_SOURCES = [
    'ryuryu-hd.png', 'suketto-hd.png', 'ellie-hd.png', 'gakuyukai-oni-hd.png', 'american-boy.png',
    'gyoretsu-dragon.png', 'gyoretsu-dragon-standing.png', 'gakuyukai-tako.png',
    'shisai-committee-button-uniform-v4.png', 'shisai-headquarters-member.png', 'shisai-internal-member.png',
    'shisai-external-member.png', 'shisai-publicity-member.png',
]


def sources():
    # Booth enemies actually used by BOOTH_CHARACTERS; unused art gets no thumbnail.
    booth = (ROOT / 'src' / 'boothCharacters.ts').read_text(encoding='utf-8')
    enemies = sorted(set(re.findall(r'"imageFile":\s*"([^"]+\.png)"', booth)))
    return SINGLE_SOURCES + [f'enemies/{name}' for name in enemies]


def thumb_size(width, height):
    short = min(width, height)
    if short <= SHORT_SIDE:
        return width, height
    scale = SHORT_SIDE / short
    return (SHORT_SIDE, round(height * scale)) if width == short else (round(width * scale), SHORT_SIDE)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    check = '--check' in sys.argv[1:]
    manifest = json.loads(MANIFEST.read_text(encoding='utf-8')) if MANIFEST.exists() else {}
    wanted, stale, fresh = {}, [], {}
    for name in sources():
        source = ASSETS / name
        target = OUT / Path(name).with_suffix('.webp')
        wanted[target] = name
        sha = digest(source)
        entry = manifest.get(name)
        if (entry and entry.get('sha256') == sha and entry.get('settings') == SETTINGS
                and entry.get('thumb') == list(thumb_size(*entry.get('source', (0, 0)))) and target.exists()):
            fresh[name] = entry
            continue
        stale.append(name)
        if check:
            continue
        with Image.open(source) as image:
            image = image.convert('RGBA')
            size = thumb_size(*image.size)
            # Pillow premultiplies alpha while resizing RGBA, so edges keep no dark fringe.
            thumb = image if size == image.size else image.resize(size, Image.Resampling.LANCZOS)
            target.parent.mkdir(parents=True, exist_ok=True)
            thumb.save(target, 'WEBP', **WEBP_OPTIONS)
            fresh[name] = {'sha256': sha, 'source': list(image.size), 'thumb': list(size), 'settings': SETTINGS}
        print(f'{name}: {image.size[0]}x{image.size[1]} -> {size[0]}x{size[1]} ({target.stat().st_size // 1024} KB)')
    orphans = [path for path in OUT.rglob('*.webp') if path not in wanted] if OUT.exists() else []
    if check:
        for name in stale:
            print(f'stale: {name}')
        for path in orphans:
            print(f'orphan: {path.relative_to(ROOT)}')
        sys.exit(1 if stale or orphans else 0)
    for path in orphans:
        path.unlink()
        print(f'removed orphan {path.relative_to(ROOT)}')
    lines = [f' {json.dumps(name)}: {json.dumps(entry)}' for name, entry in sorted(fresh.items())]
    MANIFEST.write_text('{\n' + ',\n'.join(lines) + '\n}\n', encoding='utf-8')
    total = sum(path.stat().st_size for path in wanted)
    print(f'{len(wanted)} thumbnails, {len(stale)} regenerated, {total / 1024 / 1024:.2f} MB total')


if __name__ == '__main__':
    main()
