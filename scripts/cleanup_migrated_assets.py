#!/usr/bin/env python3
"""
GRAVORA — Post-Migration Repo Asset Cleanup
Run ONLY AFTER `python scripts/migrate_images_to_supabase.py --apply` succeeds
and `data/image-map.json` exists with Supabase URLs.
- Moves `assets/originals/` and `assist/` to `../gravora-image-backup/`.
- Removes migrated product/category/family images from `assets/` and `assets/webp/`.
- Preserves site UI assets (logo, favicons, hero-multi-material, wood.jpg, stone.jpg).
"""
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BACKUP_ROOT = ROOT.parent / 'gravora-image-backup'

KEEP_FILES = {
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


def dir_size_mb(path: Path) -> float:
    if not path.exists():
        return 0.0
    total = sum(f.stat().st_size for f in path.rglob('*') if f.is_file())
    return total / (1024 * 1024)


def main():
    imap_path = ROOT / 'data' / 'image-map.json'
    if not imap_path.exists():
        raise SystemExit('ERROR: data/image-map.json not found. Run migrate_images_to_supabase.py --apply first.')

    imap = json.loads(imap_path.read_text(encoding='utf-8'))
    if not any('https://' in str(v.get('full', '')) for v in imap.values() if isinstance(v, dict)):
        raise SystemExit('ERROR: data/image-map.json does not contain Supabase HTTPS URLs.')

    before_mb = dir_size_mb(ROOT / 'assets') + dir_size_mb(ROOT / 'assist')
    BACKUP_ROOT.mkdir(parents=True, exist_ok=True)

    for folder_name in ('assets/originals', 'assist'):
        src = ROOT / folder_name
        if src.exists():
            dst = BACKUP_ROOT / folder_name
            dst.parent.mkdir(parents=True, exist_ok=True)
            if dst.exists():
                shutil.rmtree(dst)
            shutil.move(str(src), str(dst))
            print(f'Moved {folder_name} -> {dst}')

    removed = 0
    for f in list((ROOT / 'assets').rglob('*')):
        if not f.is_file():
            continue
        rel = f.relative_to(ROOT).as_posix()
        if rel in KEEP_FILES:
            continue
        if rel.startswith('assets/webp/') or rel.startswith('assets/categories/') or rel.startswith('assets/products/') or rel in imap:
            f.unlink()
            removed += 1

    after_mb = dir_size_mb(ROOT / 'assets') + dir_size_mb(ROOT / 'assist')
    print(f'Cleanup complete: removed {removed} migrated files. Repo asset size: {before_mb:.2f} MB -> {after_mb:.2f} MB')


if __name__ == '__main__':
    main()
