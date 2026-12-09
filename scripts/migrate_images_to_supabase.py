#!/usr/bin/env python3
"""
GRAVORA — Migrate Product, Variant, Assembly, Family & Category Images to Supabase Storage
Default mode: --dry-run (prints plan, sizes, target paths; makes no remote writes).
Use --apply to encode WebP widths, upload to Supabase Storage (bucket: catalog-images),
generate data/image-map.json, update data/products.json + data/products.js, and update
public.catalog_state (after backing up to backups/catalog_state-<timestamp>.json).

Environment variables (for --apply):
  SUPABASE_URL
  SUPABASE_SERVICE_ROLE_KEY
"""
import argparse
import io
import json
import os
import re
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
import threading

import requests
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
BUCKET = 'catalog-images'
PRODUCT_WIDTHS = [320, 480, 768, 1200]
CATEGORY_WIDTHS = [320, 480, 640]
MAX_FULL_EDGE = 1600
WEBP_QUALITY = 82


def slugify(text: str) -> str:
    return re.sub(r'[^a-z0-9]+', '-', str(text or '').lower()).strip('-') or 'item'


def normalize_rel(raw: str) -> str:
    if not raw or not isinstance(raw, str):
        return ''
    s = raw.strip().split('?')[0].split('#')[0]
    while s.startswith('../') or s.startswith('./'):
        s = s[3:] if s.startswith('../') else s[2:]
    s = s.lstrip('/')
    if s and not s.startswith('assets/') and not s.startswith('http'):
        s = 'assets/' + s
    return s


def resolve_best_source(raw_path: str, webp_map: dict) -> Path | None:
    rel = normalize_rel(raw_path)
    if not rel or rel.startswith('http'):
        return None
    direct = ROOT / rel
    if direct.exists():
        # Prefer original PNG/JPG if rel was a webp, or direct if it's already PNG/JPG
        if direct.suffix.lower() in ('.png', '.jpg', '.jpeg'):
            return direct
    # Check image-webp-map.json reverse/forward
    fname = Path(rel).name
    if fname in webp_map:
        cand = ROOT / 'assets' / fname
        if cand.exists():
            return cand
        full_rel = webp_map[fname].get('full')
        if full_rel and (ROOT / full_rel).exists():
            return ROOT / full_rel
    if direct.exists():
        return direct
    return None


def encode_webp_bytes(src_path: Path, max_edge: int, exact_width: int | None = None) -> bytes:
    with Image.open(src_path) as img:
        img = ImageOps.exif_transpose(img)
        if img.mode not in ('RGB', 'RGBA'):
            img = img.convert('RGBA' if 'A' in img.getbands() else 'RGB')
        w, h = img.size
        if exact_width is not None:
            target_w = min(exact_width, w)
            target_h = max(1, round(h * (target_w / w)))
            resized = img.resize((target_w, target_h), Image.Resampling.LANCZOS)
        else:
            if max(w, h) > max_edge:
                scale = max_edge / max(w, h)
                resized = img.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.Resampling.LANCZOS)
            else:
                resized = img
        buf = io.BytesIO()
        # Save without EXIF/ICC metadata
        resized.save(buf, format='WEBP', quality=WEBP_QUALITY, method=4)
        return buf.getvalue()


def build_migration_tasks(products_data: dict, webp_map: dict) -> list[dict]:
    tasks = []
    seen_targets = set()

    def add_task(old_ref: str, folder_prefix: str, base_name: str, widths: list[int], kind: str, use_w_suffix: bool = True):
        norm = normalize_rel(old_ref)
        if not norm or norm.startswith('http'):
            return
        src = resolve_best_source(norm, webp_map)
        if not src:
            return
        if folder_prefix in seen_targets and any(t['old_ref'] == norm and t['base_folder'] == folder_prefix for t in tasks):
            return
        variants_spec = []
        for w in widths:
            suffix = f'-{w}w.webp' if use_w_suffix else f'-{w}.webp'
            variants_spec.append((str(w), f'{folder_prefix}/{base_name}{suffix}', w))
        full_key = f'{folder_prefix}/{base_name}.webp'
        variants_spec.append(('full', full_key, None))
        tasks.append({
            'kind': kind,
            'old_ref': norm,
            'filename': Path(norm).name,
            'source': src,
            'base_folder': folder_prefix,
            'files': variants_spec,
        })
        seen_targets.add(folder_prefix)

    # 1. Products, variants, assembly images
    for p in products_data.get('products', []):
        cat_slug = slugify(p.get('category') or 'uncategorized')
        prod_slug = p.get('slug') or slugify(p.get('name') or p.get('id'))
        prefix = f'catalog/{cat_slug}/{prod_slug}'

        refs = []
        for img in p.get('images') or []:
            if img.get('url'):
                refs.append(img['url'])
        for v in p.get('variants') or []:
            if v.get('image'):
                refs.append(v['image'])
        ac = p.get('assemblyConfig') or {}
        if ac.get('diyImage'):
            refs.append(ac['diyImage'])
        if ac.get('assembledImage'):
            refs.append(ac['assembledImage'])

        for r in refs:
            norm = normalize_rel(r)
            if not norm or norm.startswith('http'):
                continue
            stem = slugify(Path(norm).stem)
            add_task(norm, prefix, stem, PRODUCT_WIDTHS, 'product', use_w_suffix=True)

    # 2. Families
    for fam in products_data.get('families') or []:
        if fam.get('image'):
            fam_id = slugify(fam.get('id') or fam.get('name'))
            add_task(fam['image'], 'catalog/_families', fam_id, PRODUCT_WIDTHS, 'family', use_w_suffix=True)

    # 3. Categories (from assets/categories/*-480.webp or *-640.webp)
    cat_dir = ROOT / 'assets' / 'categories'
    if cat_dir.exists():
        cat_stems = set()
        for f in cat_dir.glob('*.webp'):
            stem = re.sub(r'-(320|480|640)$', '', f.stem)
            cat_stems.add(stem)
        for stem in sorted(cat_stems):
            best = cat_dir / f'{stem}-640.webp'
            if not best.exists():
                best = next(cat_dir.glob(f'{stem}*.webp'), None)
            if best:
                rel_best = best.relative_to(ROOT).as_posix()
                add_task(rel_best, 'catalog/_categories', stem, CATEGORY_WIDTHS, 'category', use_w_suffix=False)

    return tasks


def main():
    parser = argparse.ArgumentParser(description='Migrate Gravora product images to Supabase Storage.')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--dry-run', action='store_true', help='Preview plan without uploading (default)')
    mode.add_argument('--apply', action='store_true', help='Encode, upload, and update catalog files & Supabase')
    args = parser.parse_args()
    is_apply = bool(args.apply)

    supabase_url = os.environ.get('SUPABASE_URL', '').rstrip('/')
    service_key = os.environ.get('SUPABASE_SERVICE_ROLE_KEY', '')

    if is_apply and (not supabase_url or not service_key):
        print('ERROR: --apply requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.', file=sys.stderr)
        sys.exit(1)

    public_base_url = (supabase_url or 'https://ahwksfanhoobmhmxrvqq.supabase.co') + f'/storage/v1/object/public/{BUCKET}'

    pjson_path = ROOT / 'data' / 'products.json'
    pjs_path = ROOT / 'data' / 'products.js'
    wmap_path = ROOT / 'data' / 'image-webp-map.json'

    products_data = json.loads(pjson_path.read_text(encoding='utf-8'))
    webp_map = json.loads(wmap_path.read_text(encoding='utf-8')) if wmap_path.exists() else {}
    tasks = build_migration_tasks(products_data, webp_map)

    session = requests.Session()
    if service_key:
        if service_key.startswith('sb_secret_'):
            session.headers.update({'apikey': service_key})
        else:
            session.headers.update({
                'Authorization': f'Bearer {service_key}',
                'apikey': service_key,
            })

    def get_remote_size(storage_path: str) -> int | None:
        if not is_apply:
            return None
        try:
            h = session.head(f'{public_base_url}/{storage_path}', timeout=10)
            if h.status_code == 200 and h.headers.get('content-length'):
                return int(h.headers['content-length'])
        except Exception:
            return None
        return None

    uploaded = 0
    skipped = 0
    failed = 0
    bytes_uploaded = 0
    planned_bytes = 0
    image_map = {}

    total_files = sum(len(t['files']) for t in tasks)
    flat_jobs = []
    for task in tasks:
        entry = {}
        for label, storage_path, width in task['files']:
            pub_url = f'{public_base_url}/{storage_path}'
            entry[label] = pub_url
            flat_jobs.append((task['source'], storage_path, width))
        image_map[task['old_ref']] = entry
        image_map[task['filename']] = entry

    if not is_apply:
        for src, storage_path, width in flat_jobs:
            webp_bytes = encode_webp_bytes(src, MAX_FULL_EDGE, width)
            planned_bytes += len(webp_bytes)
            print(f'[DRY-RUN] {src.relative_to(ROOT).as_posix()} -> {storage_path} ({len(webp_bytes)/1024:.1f} KB)')
        print(f'\n[DRY-RUN SUMMARY] Tasks: {len(tasks)}, Target WebP files: {total_files}, Estimated total: {planned_bytes / (1024*1024):.2f} MB')
        return

    print(f'Starting upload of {total_files} WebP files across {len(tasks)} image groups...', flush=True)
    lock = threading.Lock()
    done_count = 0

    def process_one(job):
        src, storage_path, width = job
        webp_bytes = encode_webp_bytes(src, MAX_FULL_EDGE, width)
        remote_size = get_remote_size(storage_path)
        if remote_size is not None and int(remote_size) == len(webp_bytes):
            return ('skipped', storage_path, 0, None)
        up_url = f'{supabase_url}/storage/v1/object/{BUCKET}/{storage_path}'
        resp = session.post(
            up_url,
            data=webp_bytes,
            headers={
                'Content-Type': 'image/webp',
                'Cache-Control': '31536000',
                'x-upsert': 'true',
            },
            timeout=25,
        )
        if resp.status_code in (200, 201):
            return ('uploaded', storage_path, len(webp_bytes), None)
        return ('failed', storage_path, 0, f'HTTP {resp.status_code} {resp.text[:200]}')

    with ThreadPoolExecutor(max_workers=6) as pool:
        futures = [pool.submit(process_one, j) for j in flat_jobs]
        for fut in as_completed(futures):
            status, storage_path, nbytes, err_msg = fut.result()
            with lock:
                done_count += 1
                if status == 'uploaded':
                    uploaded += 1
                    bytes_uploaded += nbytes
                    print(f'[{done_count}/{total_files}] Uploaded {storage_path} ({nbytes/1024:.1f} KB)', flush=True)
                elif status == 'skipped':
                    skipped += 1
                    print(f'[{done_count}/{total_files}] Skipped (already exists) {storage_path}', flush=True)
                else:
                    failed += 1
                    print(f'[{done_count}/{total_files}] ERROR {storage_path}: {err_msg}', file=sys.stderr, flush=True)

    if failed > 0:
        print(f'\nABORTED catalog rewrite due to {failed} upload failure(s).', file=sys.stderr)
        sys.exit(1)

    # 1. Write data/image-map.json
    imap_path = ROOT / 'data' / 'image-map.json'
    imap_path.write_text(json.dumps(image_map, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')

    def map_to_full(raw: str) -> str:
        norm = normalize_rel(raw)
        if norm in image_map and image_map[norm].get('full'):
            return image_map[norm]['full']
        fname = Path(norm).name
        if fname in image_map and image_map[fname].get('full'):
            return image_map[fname]['full']
        return raw

    # 2. Rewrite data/products.json & data/products.js
    for p in products_data.get('products', []):
        for img in p.get('images') or []:
            if img.get('url'):
                img['url'] = map_to_full(img['url'])
        for v in p.get('variants') or []:
            if v.get('image'):
                v['image'] = map_to_full(v['image'])
        ac = p.get('assemblyConfig') or {}
        if ac.get('diyImage'):
            ac['diyImage'] = map_to_full(ac['diyImage'])
        if ac.get('assembledImage'):
            ac['assembledImage'] = map_to_full(ac['assembledImage'])
    for fam in products_data.get('families') or []:
        if fam.get('image'):
            fam['image'] = map_to_full(fam['image'])

    pjson_path.write_text(json.dumps(products_data, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')

    pjs_text = pjs_path.read_text(encoding='utf-8')
    s_idx = pjs_text.index('window.GRAVORA_PRODUCTS = ')
    e_idx = pjs_text.index('window.GRAVORA_CATEGORIES = ')
    new_pjs = pjs_text[:s_idx] + 'window.GRAVORA_PRODUCTS = ' + json.dumps(products_data['products'], indent=2, ensure_ascii=False) + ';\n\n' + pjs_text[e_idx:]
    pjs_path.write_text(new_pjs, encoding='utf-8')

    # 3. Backup and update Supabase public.catalog_state (id = 'main')
    backups_dir = ROOT / 'backups'
    backups_dir.mkdir(exist_ok=True)
    ts = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    state_resp = session.get(f'{supabase_url}/rest/v1/catalog_state?id=eq.main&select=*', timeout=20)
    if state_resp.status_code == 200:
        rows = state_resp.json()
        (backups_dir / f'catalog_state-{ts}.json').write_text(json.dumps(rows, indent=2, ensure_ascii=False), encoding='utf-8')
        if rows and isinstance(rows[0].get('products'), list):
            live_products = rows[0]['products']
            for p in live_products:
                for img in p.get('images') or []:
                    if img.get('url'):
                        img['url'] = map_to_full(img['url'])
                for v in p.get('variants') or []:
                    if v.get('image'):
                        v['image'] = map_to_full(v['image'])
                ac = p.get('assemblyConfig') or {}
                if ac.get('diyImage'):
                    ac['diyImage'] = map_to_full(ac['diyImage'])
                if ac.get('assembledImage'):
                    ac['assembledImage'] = map_to_full(ac['assembledImage'])
            patch = session.patch(
                f'{supabase_url}/rest/v1/catalog_state?id=eq.main',
                json={'products': live_products, 'updated_at': datetime.now(timezone.utc).isoformat()},
                headers={'Content-Type': 'application/json', 'Prefer': 'return=minimal'},
                timeout=20,
            )
            if patch.status_code not in (200, 204):
                print(f'WARNING: catalog_state patch returned HTTP {patch.status_code}: {patch.text[:200]}', file=sys.stderr)

    print(f'\n[APPLY REPORT] Uploaded: {uploaded}, Skipped: {skipped}, Failed: {failed}, MB uploaded: {bytes_uploaded / (1024*1024):.2f} MB')


if __name__ == '__main__':
    main()
