import json
import os
import subprocess

def save_and_rebuild_catalog(products_list):
    """
    Saves products_list to data/products.json and data/products.js,
    then automatically runs generate_site.py to recompile all HTML pages.
    """
    json_path = os.path.join(os.path.dirname(__file__), 'data', 'products.json')
    js_path = os.path.join(os.path.dirname(__file__), 'data', 'products.js')

    with open(json_path, 'r', encoding='utf-8') as f:
        db = json.load(f)

    db['products'] = products_list

    # Update category counts
    cat_counts = {'all': len(products_list)}
    for p in products_list:
        for c in p.get('categories', []):
            cat_id = c.lower().replace(' ', '-').replace('&', '').replace('--', '-').strip('-')
            cat_counts[cat_id] = cat_counts.get(cat_id, 0) + 1
    
    for cat in db.get('categories', []):
        cat['count'] = cat_counts.get(cat['id'], 0)

    # 1. Write data/products.json
    with open(json_path, 'w', encoding='utf-8') as f:
        json.dump(db, f, indent=2, ensure_ascii=False)

    # 2. Write data/products.js
    with open(js_path, 'w', encoding='utf-8') as f:
        f.write('// GRAVORA Centralized Product Database\n\n')
        f.write('window.GRAVORA_CONFIG = {\n')
        f.write('  "brandName": "GRAVORA",\n')
        f.write('  "tagline": "CRAFTED TO LEAVE A MARK.",\n')
        f.write('  "whatsappNumber": "917447444973",\n')
        f.write('  "email": "tembharerahul28@gmail.com",\n')
        f.write('  "founders": ["Rahul", "Mohit"],\n')
        f.write('  "currency": "₹",\n')
        f.write('  "equipment": "Creality Falcon A1C (10W Blue Diode Laser, ~150×150 mm Working Area)",\n')
        f.write('  "githubRepo": "https://github.com/Rahull8767/Gravora_"\n')
        f.write('};\n\n')
        f.write('window.GRAVORA_CATEGORIES = ' + json.dumps(db.get('categories', []), indent=2, ensure_ascii=False) + ';\n\n')
        f.write('window.GRAVORA_MATERIALS = ' + json.dumps(db.get('materials', []), indent=2, ensure_ascii=False) + ';\n\n')
        f.write('window.GRAVORA_PRODUCTS = ' + json.dumps(db['products'], indent=2, ensure_ascii=False) + ';\n\n')
        f.write('// Synchronize with custom catalog in localStorage if present\n')
        f.write('try {\n')
        f.write('  if (typeof window !== "undefined" && window.localStorage) {\n')
        f.write('    var custom = window.localStorage.getItem("gravora_custom_catalog");\n')
        f.write('    if (custom) {\n')
        f.write('      var parsed = JSON.parse(custom);\n')
        f.write('      if (Array.isArray(parsed) && parsed.length > 0) window.GRAVORA_PRODUCTS = parsed;\n')
        f.write('    }\n')
        f.write('  }\n')
        f.write('} catch(e) {}\n')

    print("[Gravora] data/products.json and data/products.js successfully updated.")

    # 3. Regenerate all HTML pages via generate_site.py
    cmd = ['python', 'generate_site.py']
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        print("[Gravora] Site generation warning:", result.stderr)
        return False, result.stderr
    
    print("[Gravora] Site rebuilt cleanly.")
    return True, "Catalog saved and storefront rebuilt cleanly."

if __name__ == '__main__':
    with open('data/products.json', 'r', encoding='utf-8') as f:
        db = json.load(f)
    ok, msg = save_and_rebuild_catalog(db['products'])
    print(ok, msg)
