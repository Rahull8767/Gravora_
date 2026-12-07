"""
Simpler WebP swapper - replaces img src with <picture> using webp srcset.
Works by finding img tags that reference known assets and wrapping them.
"""
import re
import json
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent
IMAGE_MAP_FILE = PROJECT_ROOT / 'data' / 'image-map.json'
WEBP_MAP_FILE = PROJECT_ROOT / 'data' / 'image-webp-map.json'

def load_webp_map():
    if IMAGE_MAP_FILE.exists():
        with open(IMAGE_MAP_FILE, encoding='utf-8') as f:
            return json.load(f)
    with open(WEBP_MAP_FILE, encoding='utf-8') as f:
        return json.load(f)

def with_prefix(prefix: str, path_or_url: str) -> str:
    if path_or_url.startswith('http://') or path_or_url.startswith('https://') or path_or_url.startswith('data:'):
        return path_or_url
    return prefix + path_or_url

def get_depth_prefix(html_path: Path) -> str:
    rel = html_path.relative_to(PROJECT_ROOT)
    depth = len(rel.parts) - 1
    return '../' * depth

def swap_images(html_path: Path, webp_map: dict):
    content = html_path.read_text(encoding='utf-8', errors='replace')
    prefix = get_depth_prefix(html_path)
    
    changed = False
    
    # Find all asset references to PNG/JPG/JPEG
    # Pattern: src="anything.png" or src="anything.jpg"
    img_pattern = re.compile(
        r'<img([^>]*?)src="((?:[^"]*?/)?assets/[^"]+?\.(?:png|jpg|jpeg))"([^>]*?)(/?)>',
        re.IGNORECASE | re.DOTALL
    )
    
    def replace_img(m):
        nonlocal changed
        attrs_before = m.group(1)
        src = m.group(2)
        attrs_after = m.group(3)
        self_close = m.group(4)
        
        # Skip logo
        if 'gravora-logo' in src.lower():
            # Just ensure loading attrs
            tag = m.group(0)
            if 'loading=' not in tag:
                tag = tag.replace('<img', '<img loading="lazy" decoding="async"', 1)
            return tag
        
        # Normalize key: extract just the filename part after assets/
        # webp_map keys are like "Filename.png" (no assets/ prefix)
        key_match = re.search(r'assets/(?:(?:products/crops/|webp/|originals/)?(.+))', src)
        if not key_match:
            return m.group(0)
        
        # Try just filename first, then with subdir
        filename_key = key_match.group(1)
        # Also try with subdirectory  
        asset_key = filename_key
        
        if asset_key not in webp_map:
            # Try just the basename
            asset_key = Path(filename_key).name
        
        if asset_key not in webp_map:
            # Still add loading lazy
            tag = m.group(0)
            if 'loading=' not in tag:
                tag = tag.replace('<img', '<img loading="lazy" decoding="async"', 1)
            return tag
        
        sizes_map = webp_map[asset_key]
        
        is_hero = 'hero-main-img' in attrs_before or 'hero-main-img' in attrs_after
        
        # Build srcset
        numeric_widths = [int(w) for w in sizes_map.keys() if w.isdigit()]
        srcset_parts = []
        for width in sorted(numeric_widths):
            webp_path = sizes_map.get(str(width), '')
            if not webp_path:
                continue
            href = with_prefix(prefix, webp_path)
            srcset_parts.append(f'{href} {width}w')
        
        if not srcset_parts:
            return m.group(0)
        
        srcset = ', '.join(srcset_parts)
        
        # Sizes attribute
        if is_hero:
            sizes_attr = '(max-width: 480px) 100vw, (max-width: 768px) 100vw, 50vw'
        else:
            sizes_attr = '(max-width: 480px) 50vw, (max-width: 768px) 50vw, 33vw'
        
        # Fallback src: use 768w webp
        sizes_map_int = {int(k): v for k, v in sizes_map.items() if k.isdigit()}
        fallback_width = 768 if 768 in sizes_map_int else max(sizes_map_int.keys())
        fallback_webp = with_prefix(prefix, sizes_map_int[fallback_width])
        
        # Attributes
        loading = 'eager' if is_hero else 'lazy'
        decoding = 'sync' if is_hero else 'async'
        priority = ' fetchpriority="high"' if is_hero else ''
        
        # Clean duplicate loading/decoding from attrs
        def clean_attrs(a):
            a = re.sub(r'\s*loading="[^"]*"', '', a)
            a = re.sub(r'\s*decoding="[^"]*"', '', a)
            a = re.sub(r'\s*fetchpriority="[^"]*"', '', a)
            return a
        
        attrs_before_c = clean_attrs(attrs_before)
        attrs_after_c = clean_attrs(attrs_after)
        
        changed = True
        
        return (
            f'<picture>'
            f'<source type="image/webp" srcset="{srcset}" sizes="{sizes_attr}">'
            f'<img{attrs_before_c}src="{fallback_webp}"{attrs_after_c}'
            f' loading="{loading}" decoding="{decoding}"{priority}>'
            f'</picture>'
        )
    
    new_content = img_pattern.sub(replace_img, content)
    
    if changed or new_content != content:
        html_path.write_text(new_content, encoding='utf-8')
        print(f'  ✓ Updated images in: {html_path.relative_to(PROJECT_ROOT)}')
        return True
    else:
        print(f'  - No changes: {html_path.relative_to(PROJECT_ROOT)}')
        return False

def main():
    webp_map = load_webp_map()
    print(f'Loaded WebP map: {len(webp_map)} entries\n')
    
    html_files = [f for f in PROJECT_ROOT.rglob('*.html')
                  if 'admin' not in str(f) and '.system_generated' not in str(f)]
    
    updated = 0
    for f in sorted(html_files):
        if swap_images(f, webp_map):
            updated += 1
    
    print(f'\n✅ Done! Updated {updated}/{len(html_files)} files.')

if __name__ == '__main__':
    main()
