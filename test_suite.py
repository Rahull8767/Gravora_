import os
import re
import json

errors = []
warnings = []

print('=== 1. CHECKING ASSET INTEGRITY ===')
with open('data/products.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

products = data['products']

for p in products:
    for img in p.get('images', []):
        url = img['url']
        if not os.path.exists(url):
            errors.append(f'Product {p["id"]} missing image: {url}')
    for v in p.get('variants', []):
        if v.get('image') and not os.path.exists(v['image']):
            errors.append(f'Product {p["id"]} variant {v["id"]} missing image: {v["image"]}')

print(f'Checked {len(products)} products and all their images.')

print('\n=== 2. CHECKING GENERATED HTML FILES & RELATIVE LINKS ===')
html_files = ['index.html', '404.html', 'products/index.html']
for p in products:
    if p.get('publishStatus') != 'draft' and p.get('status') != 'draft':
        html_files.append(f'products/{p["slug"]}/index.html')

for hf in html_files:
    if not os.path.exists(hf):
        errors.append(f'Expected HTML file does not exist: {hf}')
        continue
    with open(hf, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Check for un-replaced placeholders or broken brackets
    if '{base_path}' in content:
        errors.append(f'Unreplaced template variable in {hf}: {{base_path}}')

    # Check local image src links
    base_dir = os.path.dirname(hf)
    img_srcs = re.findall(r'<img[^>]+src=["\']([^"\']+)["\']', content)
    for src in img_srcs:
        if src.startswith(('http:', 'https:', 'data:')):
            continue
        # Clean query/hash
        src_path = src.split('?')[0].split('#')[0]
        # Resolve relative to file directory
        resolved = os.path.normpath(os.path.join(base_dir, src_path))
        if not os.path.exists(resolved):
            errors.append(f'Broken image src in {hf}: {src} (resolved to {resolved})')

print(f'Checked {len(html_files)} HTML files.')

with open('index.html', 'r', encoding='utf-8') as f:
    homepage = f.read()
category_cards = re.findall(r'<a class="category-card"[^>]*>.*?</a>', homepage, re.DOTALL)
if len(category_cards) != 10:
    errors.append(f'Expected 10 whole-card category photo links, found {len(category_cards)}')
for i, card in enumerate(category_cards, 1):
    if '<img' not in card or '.webp' not in card or 'srcset=' not in card or 'Illustrative category image' not in card:
        errors.append(f'Category card {i} is missing responsive, disclosed WebP photography')
    if 'href="products/?cat=' not in card:
        errors.append(f'Category card {i} is not linked to its product collection')
    srcset_match = re.search(r'srcset="([^"]+)"', card)
    if srcset_match:
        for candidate in srcset_match.group(1).split(','):
            image_path = candidate.strip().split()[0]
            if not os.path.exists(image_path):
                errors.append(f'Category card {i} has a missing responsive image: {image_path}')

with open('css/responsive.css', 'r', encoding='utf-8') as f:
    responsive_css = f.read()
for layout in ['repeat(5, minmax(0, 1fr))', 'repeat(4, minmax(0, 1fr))', 'repeat(3, minmax(0, 1fr))', 'repeat(2, minmax(0, 1fr))']:
    if layout not in responsive_css:
        errors.append(f'Responsive category grid rule missing: {layout}')
print(f'Checked {len(category_cards)} whole-card, responsive category photo links and desktop/tablet/mobile grid rules.')

print('\n=== 3. CHECKING WHATSAPP PHONE NUMBER ===')
# Must preserve 917447444973
with open('data/products.js', 'r', encoding='utf-8') as f:
    js_content = f.read()
if '917447444973' not in js_content:
    errors.append('WhatsApp number 917447444973 missing in data/products.js')

with open('js/cart.js', 'r', encoding='utf-8') as f:
    cart_js = f.read()
if '917447444973' not in cart_js:
    errors.append('WhatsApp number 917447444973 missing in js/cart.js')

print('\n=== TEST SUMMARY ===')
if errors:
    print(f'FAILED with {len(errors)} errors:')
    for e in errors:
        print(f' - {e}')
else:
    print('ALL ASSET, LINK, AND METADATA TESTS PASSED CLEANLY!')
