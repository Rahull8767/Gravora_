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

print('\n=== 3. CHECKING WHATSAPP PHONE NUMBER ===')
# Must preserve 918767655387 exactly
with open('data/products.js', 'r', encoding='utf-8') as f:
    js_content = f.read()
if '918767655387' not in js_content:
    errors.append('WhatsApp number 918767655387 missing in data/products.js')

with open('js/cart.js', 'r', encoding='utf-8') as f:
    cart_js = f.read()
if '918767655387' not in cart_js:
    errors.append('WhatsApp number 918767655387 missing in js/cart.js')

print('\n=== TEST SUMMARY ===')
if errors:
    print(f'FAILED with {len(errors)} errors:')
    for e in errors:
        print(f' - {e}')
else:
    print('ALL ASSET, LINK, AND METADATA TESTS PASSED CLEANLY!')
