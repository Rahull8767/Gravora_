"""
Gravora Image Optimization Pipeline
Converts PNG/JPEG assets to WebP with responsive sizes.
Preserves originals as backups in assets/originals/
"""
import os
import sys
import shutil
import json
from pathlib import Path
from PIL import Image

PROJECT_ROOT = Path(__file__).parent
ASSETS_DIR = PROJECT_ROOT / "assets"
ORIGINALS_DIR = ASSETS_DIR / "originals"
WEBP_DIR = ASSETS_DIR / "webp"

# Sizes to generate (width in px). Full-size for gallery/zoom
RESPONSIVE_SIZES = [320, 480, 768, 1200]

# PNG/JPEG extensions to convert
CONVERT_EXTS = {'.png', '.jpg', '.jpeg'}

# Files/dirs to skip
SKIP_DIRS = {'originals', 'webp', 'uploads', 'products'}
SKIP_FILES = {'gravora-logo.png'}  # keep logo as PNG (transparency needed)

# Quality settings
WEBP_QUALITY_PHOTO = 82    # for photos/complex images
WEBP_QUALITY_LOSSLESS_THRESHOLD = 0  # use lossless only if image has alpha AND small

def has_meaningful_alpha(img):
    """Check if image has non-trivial alpha channel (not all opaque)."""
    if img.mode == 'RGBA':
        alpha = img.split()[3]
        min_alpha = alpha.getextrema()[0]
        return min_alpha < 240  # has actual transparency
    return False

def get_quality(img, orig_size_kb):
    """Determine compression quality based on image characteristics."""
    if has_meaningful_alpha(img):
        return {'lossless': True}
    elif orig_size_kb < 100:
        return {'quality': 88}  # small images need higher quality
    elif orig_size_kb > 1000:
        return {'quality': 78}  # very large originals can be compressed more
    else:
        return {'quality': WEBP_QUALITY_PHOTO}

def optimize_image(src_path: Path, report: list) -> dict:
    """
    Convert a single image to WebP at multiple responsive widths.
    Returns a dict mapping width -> relative webp path.
    """
    fname = src_path.name
    stem = src_path.stem
    orig_size_kb = src_path.stat().st_size / 1024
    
    # Create backup of original
    backup_path = ORIGINALS_DIR / src_path.relative_to(ASSETS_DIR)
    backup_path.parent.mkdir(parents=True, exist_ok=True)
    if not backup_path.exists():
        shutil.copy2(src_path, backup_path)
    
    try:
        img = Image.open(src_path)
        orig_w, orig_h = img.size
        
        # Convert RGBA to RGB if no meaningful alpha (shrinks file)
        needs_alpha = has_meaningful_alpha(img)
        if img.mode == 'RGBA' and not needs_alpha:
            background = Image.new('RGB', img.size, (248, 245, 239))  # ivory-warm
            background.paste(img, mask=img.split()[3])
            img = background
        elif img.mode not in ('RGB', 'RGBA'):
            img = img.convert('RGB')
        
        quality_kwargs = get_quality(img, orig_size_kb)
        
        result_paths = {}
        
        # Generate responsive sizes
        for width in RESPONSIVE_SIZES:
            if width > orig_w:
                # Don't upscale — use original size as the max
                width = orig_w
            
            height = int(orig_h * width / orig_w)
            resized = img.resize((width, height), Image.LANCZOS)
            
            # Save to webp dir mirroring original structure
            rel_path = src_path.relative_to(ASSETS_DIR)
            out_dir = WEBP_DIR / rel_path.parent
            out_dir.mkdir(parents=True, exist_ok=True)
            
            if width == orig_w:
                out_name = f"{stem}.webp"
            else:
                out_name = f"{stem}-{width}w.webp"
            
            out_path = out_dir / out_name
            resized.save(out_path, 'WEBP', **quality_kwargs)
            
            out_size_kb = out_path.stat().st_size / 1024
            result_paths[width] = str(out_path.relative_to(PROJECT_ROOT)).replace('\\', '/')
            
            if width == RESPONSIVE_SIZES[-1] or width == orig_w:
                report.append({
                    'file': fname,
                    'orig_w': orig_w,
                    'orig_size_kb': round(orig_size_kb, 1),
                    'webp_width': width,
                    'webp_size_kb': round(out_size_kb, 1),
                    'reduction_pct': round((1 - out_size_kb / orig_size_kb) * 100, 1)
                })
        
        return result_paths
    
    except Exception as e:
        print(f"  ERROR processing {fname}: {e}")
        return {}

def build_srcset(result_paths: dict, base_stem: str) -> str:
    """Build HTML srcset attribute string."""
    parts = []
    for width, path in sorted(result_paths.items()):
        # Strip project root prefix for relative paths
        rel = path.replace('assets/webp/', 'assets/webp/')
        parts.append(f"{rel} {width}w")
    return ', '.join(parts)

def main():
    ORIGINALS_DIR.mkdir(parents=True, exist_ok=True)
    WEBP_DIR.mkdir(parents=True, exist_ok=True)
    
    report = []
    image_map = {}  # Maps original filename -> {width: webp_path}
    
    print("🖼️  Gravora Image Optimization Pipeline")
    print("=" * 60)
    
    # Collect all images to process (top-level and crops)
    images_to_process = []
    for img_path in ASSETS_DIR.rglob('*'):
        if img_path.suffix.lower() not in CONVERT_EXTS:
            continue
        # Skip if in excluded dirs
        rel = img_path.relative_to(ASSETS_DIR)
        parts = rel.parts
        if any(p in SKIP_DIRS for p in parts[:-1]):
            continue
        if img_path.name in SKIP_FILES:
            continue
        images_to_process.append(img_path)
    
    total = len(images_to_process)
    print(f"Found {total} images to optimize\n")
    
    for i, img_path in enumerate(images_to_process, 1):
        print(f"[{i}/{total}] Processing: {img_path.name}")
        result = optimize_image(img_path, report)
        if result:
            # Store relative to assets/ for easy lookup
            rel_key = str(img_path.relative_to(ASSETS_DIR)).replace('\\', '/')
            image_map[rel_key] = result
            print(f"  ✓ Generated {len(result)} WebP variants")
        else:
            print(f"  ✗ Skipped")
    
    # Save image map for use by site generator
    map_path = PROJECT_ROOT / "data" / "image-webp-map.json"
    with open(map_path, 'w') as f:
        json.dump(image_map, f, indent=2)
    print(f"\n✅ Saved WebP map to {map_path}")
    
    # Print report
    print("\n" + "=" * 60)
    print("IMAGE OPTIMIZATION REPORT")
    print("=" * 60)
    
    if not report:
        print("No images processed.")
        return
    
    total_orig = sum(r['orig_size_kb'] for r in report)
    total_webp = sum(r['webp_size_kb'] for r in report)
    
    print(f"{'File':<45} {'Orig (KB)':>10} {'WebP (KB)':>10} {'Saved':>8}")
    print("-" * 75)
    for r in sorted(report, key=lambda x: x['orig_size_kb'], reverse=True):
        name = r['file'][:44]
        print(f"{name:<45} {r['orig_size_kb']:>10.1f} {r['webp_size_kb']:>10.1f} {r['reduction_pct']:>7.1f}%")
    
    print("-" * 75)
    reduction = (1 - total_webp / total_orig) * 100 if total_orig > 0 else 0
    print(f"{'TOTAL':<45} {total_orig:>10.1f} {total_webp:>10.1f} {reduction:>7.1f}%")
    print(f"\nTotal storage saved: {(total_orig - total_webp):.1f} KB ({(total_orig - total_webp)/1024:.2f} MB)")
    
    # Save text report
    report_path = PROJECT_ROOT / "image_optimization_report.txt"
    with open(report_path, 'w') as f:
        f.write("GRAVORA IMAGE OPTIMIZATION REPORT\n")
        f.write("=" * 60 + "\n\n")
        f.write(f"{'File':<45} {'Orig (KB)':>10} {'WebP (KB)':>10} {'Saved':>8}\n")
        f.write("-" * 75 + "\n")
        for r in sorted(report, key=lambda x: x['orig_size_kb'], reverse=True):
            name = r['file'][:44]
            f.write(f"{name:<45} {r['orig_size_kb']:>10.1f} {r['webp_size_kb']:>10.1f} {r['reduction_pct']:>7.1f}%\n")
        f.write("-" * 75 + "\n")
        f.write(f"{'TOTAL':<45} {total_orig:>10.1f} {total_webp:>10.1f} {reduction:>7.1f}%\n")
        f.write(f"\nTotal storage saved: {(total_orig - total_webp):.1f} KB ({(total_orig - total_webp)/1024:.2f} MB)\n")
        f.write(f"\nTotal images processed: {len(images_to_process)}\n")
    
    print(f"\nReport saved to: {report_path}")

if __name__ == '__main__':
    main()
