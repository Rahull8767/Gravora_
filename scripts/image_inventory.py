#!/usr/bin/env python3
"""
GRAVORA — Image Inventory Audit Script
Lists every image path referenced by products.json, products.js, image-webp-map.json,
catalog-related HTML, CSS, and JS, and compares against every file in assets/.
Outputs IMAGE_INVENTORY.md with referenced+present, referenced+missing, and present+unreferenced.
"""
import json
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
IMG_EXT_RE = re.compile(r'((?:\.\./)*assets/[A-Za-z0-9_./\- %]+\.(?:png|jpg|jpeg|webp|svg|ico|gif))', re.IGNORECASE)

SITE_UI_FILES = {
    'assets/gravora-logo.png',
    'assets/gravora-logo.webp',
    'assets/hero-multi-material.jpg',
    'assets/hero-multi-material.webp',
    'assets/wood.jpg',
    'assets/stone.jpg',
    'assets/favicon-16x16.png',
    'assets/favicon-32x32.png',
    'assets/apple-touch-icon.png',
    'assets/android-chrome-192x192.png',
    'assets/android-chrome-512x512.png',
}


def normalize_asset_path(raw: str) -> str:
    if not raw or not isinstance(raw, str):
        return ''
    s = raw.strip().split('?')[0].split('#')[0]
    while s.startswith('../') or s.startswith('./'):
        s = s[3:] if s.startswith('../') else s[2:]
    s = s.lstrip('/')
    if not s.startswith('assets/') and not s.startswith('http'):
        s = 'assets/' + s
    return s


def collect_references():
    refs = {}  # asset_path -> set(sources)

    def add_ref(path_str: str, source: str):
        norm = normalize_asset_path(path_str)
        if not norm or norm.startswith('http'):
            return
        refs.setdefault(norm, set()).add(source)

    # 1. data/products.json
    pjson_path = ROOT / 'data' / 'products.json'
    if pjson_path.exists():
        data = json.loads(pjson_path.read_text(encoding='utf-8'))
        for p in data.get('products', []):
            pid = p.get('id', p.get('slug', 'unknown'))
            for img in p.get('images', []) or []:
                add_ref(img.get('url', ''), f'products.json:{pid}:images')
            for v in p.get('variants', []) or []:
                add_ref(v.get('image', ''), f'products.json:{pid}:variants')
            ac = p.get('assemblyConfig') or {}
            if ac.get('diyImage'):
                add_ref(ac.get('diyImage', ''), f'products.json:{pid}:diyImage')
            if ac.get('assembledImage'):
                add_ref(ac.get('assembledImage', ''), f'products.json:{pid}:assembledImage')
        for fam in data.get('families', []) or []:
            add_ref(fam.get('image', ''), f"products.json:family:{fam.get('id')}")
        for cat in data.get('categories', []) or []:
            add_ref(cat.get('image', ''), f"products.json:category:{cat.get('id')}")

    # 2. data/products.js
    pjs_path = ROOT / 'data' / 'products.js'
    if pjs_path.exists():
        text = pjs_path.read_text(encoding='utf-8')
        for m in IMG_EXT_RE.findall(text):
            add_ref(m, 'data/products.js')

    # 3. data/image-webp-map.json
    wmap_path = ROOT / 'data' / 'image-webp-map.json'
    if wmap_path.exists():
        wmap = json.loads(wmap_path.read_text(encoding='utf-8'))
        for key, entry in wmap.items():
            add_ref(key, 'image-webp-map.json:key')
            if isinstance(entry, dict):
                for k, v in entry.items():
                    if k != 'original_kb' and isinstance(v, str):
                        add_ref(v, f'image-webp-map.json:{k}')

    # 4. HTML, CSS, JS
    scan_dirs = [ROOT, ROOT / 'css', ROOT / 'js', ROOT / 'admin', ROOT / 'products', ROOT / 'policies', ROOT / 'contact', ROOT / 'how-to-order', ROOT / 'custom-orders', ROOT / 'track']
    seen_files = set()
    for d in scan_dirs:
        if not d.exists():
            continue
        files = d.glob('*') if d == ROOT else d.rglob('*')
        for f in files:
            if not f.is_file() or f.suffix.lower() not in ('.html', '.css', '.js'):
                continue
            if f in seen_files:
                continue
            seen_files.add(f)
            rel_f = f.relative_to(ROOT).as_posix()
            text = f.read_text(encoding='utf-8', errors='ignore')
            for m in IMG_EXT_RE.findall(text):
                add_ref(m, rel_f)

    return refs


def collect_present_assets():
    assets_dir = ROOT / 'assets'
    present = {}
    for f in sorted(assets_dir.rglob('*')):
        if f.is_file():
            rel = f.relative_to(ROOT).as_posix()
            present[rel] = f.stat().st_size
    return present


def main():
    refs = collect_references()
    present = collect_present_assets()

    ref_present = sorted([p for p in refs if p in present])
    ref_missing = sorted([p for p in refs if p not in present])
    unreferenced = sorted([p for p in present if p not in refs])

    total_bytes = sum(present.values())
    unref_bytes = sum(present[p] for p in unreferenced)

    lines = [
        '# GRAVORA — Image Inventory Report',
        '',
        f'- **Total files in `assets/`:** {len(present)} ({total_bytes / (1024 * 1024):.2f} MB)',
        f'- **Referenced + Present:** {len(ref_present)}',
        f'- **Referenced + Missing:** {len(ref_missing)}',
        f'- **Present + Unreferenced:** {len(unreferenced)} ({unref_bytes / (1024 * 1024):.2f} MB)',
        '',
        '## 1. Referenced + Missing',
        '',
    ]
    if ref_missing:
        for p in ref_missing:
            srcs = ', '.join(sorted(refs[p])[:5])
            lines.append(f'- `{p}` (referenced in: {srcs})')
    else:
        lines.append('- None')

    lines += ['', '## 2. Referenced + Present', '']
    for p in ref_present:
        kb = present[p] / 1024
        tag = ' [SITE UI]' if p in SITE_UI_FILES else ''
        srcs = ', '.join(sorted(refs[p])[:3])
        lines.append(f'- `{p}` ({kb:.1f} KB){tag} — {srcs}')

    lines += ['', '## 3. Present + Unreferenced', '']
    for p in unreferenced:
        kb = present[p] / 1024
        lines.append(f'- `{p}` ({kb:.1f} KB)')

    out_path = ROOT / 'IMAGE_INVENTORY.md'
    out_path.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(f'Wrote {out_path.name}: {len(ref_present)} present, {len(ref_missing)} missing, {len(unreferenced)} unreferenced ({total_bytes / (1024*1024):.2f} MB total).')


if __name__ == '__main__':
    main()
