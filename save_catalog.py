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
        f.write('window.GRAVORA_LEGACY_IMAGE_MAP = {\n')
        f.write('  "Aarav Designer Walnut Nameplate.png": "aarav-designer-walnut-nameplate.png",\n')
        f.write('  "Artisanal Laser-Cut Wood Collection-3.png": "artisanal-laser-cut-wood-collection.png",\n')
        f.write('  "Elegant Engraved Wooden Desk Nameplate.png": "elegant-engraved-wooden-desk-nameplate.png",\n')
        f.write('  "Engraved Birchwood Desk Organizer Stand-1.png": "engraved-birchwood-desk-organizer.png",\n')
        f.write('  "Engraved Coasters.png": "engraved-coasters.png",\n')
        f.write('  "Engraved Cricket Legacy Plaque.png": "engraved-cricket-legacy-plaque.png",\n')
        f.write('  "Engraved Cricket Legend Desk Plaque.png": "engraved-cricket-legend-desk-plaque.png",\n')
        f.write('  "Engraved Gravora Black Metal Card.png": "engraved-gravora-black-metal-card.png",\n')
        f.write('  "Engraved Memories Wooden Keepsake Box-6.png": "engraved-memories-wooden-keepsake-box.png",\n')
        f.write('  "Engraved Mountain Landscape Keychain.png": "engraved-mountain-landscape-keychain.png",\n')
        f.write('  "Engraved Walnut Keychain on Linen.png": "engraved-walnut-keychain-on-linen.png",\n')
        f.write('  "Engraved Wooden Coaster Set.png": "engraved-wooden-coaster-set.png",\n')
        f.write('  "Gravora Cork Coaster and Bookmark Set-5.png": "gravora-cork-coaster-bookmark-set.png",\n')
        f.write('  "Gravora Thank You Display Stand-4.png": "gravora-thank-you-display-stand.png",\n')
        f.write('  "Intricate Wooden Mandir with Om Detail-2.png": "intricate-wooden-mandir-om-detail.png",\n')
        f.write('  "Laser-Cut Wooden Decor Collection-2.png": "laser-cut-wooden-decor-collection.png",\n')
        f.write('  "Laser-Cut Wooden Home Organizers-1.png": "laser-cut-wooden-home-organizers.png",\n')
        f.write('  "Laser-Cut Wooden Mountain Clock.png": "laser-cut-wooden-mountain-clock.png",\n')
        f.write('  "Laser-Cut Wooden Temple Model Display-3.png": "laser-cut-wooden-temple-model-display.png",\n')
        f.write('  "Laser-Cut Wooden Temple Model-1.png": "laser-cut-wooden-temple-model.png",\n')
        f.write('  "Layered Wooden Mountain Nameplate.png": "layered-wooden-mountain-nameplate.png",\n')
        f.write('  "Personalized Puppy Keychain with Buddy Tag.png": "personalized-puppy-keychain-buddy-tag.png",\n')
        f.write('  "Romantic Engraved Couple Portrait Plaque.png": "romantic-engraved-couple-portrait-plaque.png",\n')
        f.write('  "Rustic Wooden HOME Key Holder-2.png": "rustic-wooden-home-key-holder.png",\n')
        f.write('  "Walnut Coaster Set with Engraved Branding.png": "walnut-coaster-set-engraved-branding.png",\n')
        f.write('  "Warm Wooden Craft Collection-4.png": "warm-wooden-craft-collection.png",\n')
        f.write('  "ChatGPT Image Nov 25, 2026, 08_20_49 PM-2.png": "wooden-classic-motorcycle.png",\n')
        f.write('  "ChatGPT Image Nov 25, 2026, 08_20_50 PM-3.png": "wooden-dinosaur-skeleton.png",\n')
        f.write('  "ChatGPT Image Nov 25, 2026, 08_20_52 PM-4.png": "wooden-majestic-stag.png",\n')
        f.write('  "ChatGPT Image Nov 25, 2026, 08_20_46 PM-1.png": "wooden-vintage-roadster.png"\n')
        f.write('};\n\n')
        f.write('window.gravoraNormalizeImage = function(url) {\n')
        f.write('  if (!url || typeof url !== "string") return "assets/wooden-vintage-roadster.png";\n')
        f.write('  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) return url;\n')
        f.write('  var clean = url.replace(/^(\\.\\.\\/)+/, "").replace(/^\\.\\//, "").replace(/^\\//, "");\n')
        f.write('  var filename = clean.replace(/^assets\\//, "");\n')
        f.write('  if (window.GRAVORA_LEGACY_IMAGE_MAP && window.GRAVORA_LEGACY_IMAGE_MAP[filename]) {\n')
        f.write('    return "assets/" + window.GRAVORA_LEGACY_IMAGE_MAP[filename];\n')
        f.write('  }\n')
        f.write('  if (clean.includes("2026") || clean.includes("ChatGPT")) {\n')
        f.write('    if (clean.includes("08_20_46")) return "assets/wooden-vintage-roadster.png";\n')
        f.write('    if (clean.includes("08_20_49")) return "assets/wooden-classic-motorcycle.png";\n')
        f.write('    if (clean.includes("08_20_50")) return "assets/wooden-dinosaur-skeleton.png";\n')
        f.write('    if (clean.includes("08_20_52")) return "assets/wooden-majestic-stag.png";\n')
        f.write('  }\n')
        f.write('  return clean.startsWith("assets/") ? clean : "assets/" + clean;\n')
        f.write('};\n\n')
        f.write('// Synchronize with custom catalog in localStorage if present\n')
        f.write('try {\n')
        f.write('  if (typeof window !== "undefined" && window.localStorage) {\n')
        f.write('    var custom = window.localStorage.getItem("gravora_custom_catalog");\n')
        f.write('    if (custom) {\n')
        f.write('      var parsed = JSON.parse(custom);\n')
        f.write('      if (Array.isArray(parsed) && parsed.length > 0) {\n')
        f.write('        parsed.forEach(function(p) {\n')
        f.write('          if (p.images && p.images[0]) p.images[0].url = window.gravoraNormalizeImage(p.images[0].url);\n')
        f.write('        });\n')
        f.write('        window.GRAVORA_PRODUCTS = parsed;\n')
        f.write('      }\n')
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
