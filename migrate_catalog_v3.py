import json
import os
import re
import shutil

JSON_PATH = os.path.join(os.path.dirname(__file__), 'data', 'products.json')
BACKUP_PATH = os.path.join(os.path.dirname(__file__), 'data', 'products.v2.backup.json')

FAMILIES = [
    {
        "id": "vehicles",
        "name": "Vehicles",
        "category": "3D Models & DIY Kits",
        "image": "assets/wooden-vintage-roadster.png",
        "description": "Vintage roadsters, classic motorcycles, and mechanical models."
    },
    {
        "id": "animals",
        "name": "Animals",
        "category": "3D Models & DIY Kits",
        "image": "assets/wooden-majestic-stag.png",
        "description": "Layered wildlife sculptures and laser-cut animal kits."
    },
    {
        "id": "dinosaurs",
        "name": "Dinosaurs",
        "category": "3D Models & DIY Kits",
        "image": "assets/wooden-dinosaur-skeleton.png",
        "description": "Interlocking prehistoric dinosaur skeleton kits."
    },
    {
        "id": "architecture",
        "name": "Architecture",
        "category": "3D Models & DIY Kits",
        "image": "assets/intricate-wooden-mandir-om-detail.png",
        "description": "Intricate wooden temples, landmarks, and miniature architecture."
    }
]

FAMILY_MAP = {
    "GRV-001": ("vehicles", "Vintage Roadster"),
    "GRV-002": ("vehicles", "Classic Motorcycle"),
    "GRV-003": ("dinosaurs", "T-Rex Skeleton"),
    "GRV-004": ("animals", "Majestic Stag"),
    "GRV-005": ("architecture", "Miniature Mandir")
}

ASSEMBLY_DEFAULTS = {
    "GRV-001": {
        "enabled": True,
        "enableDiy": True,
        "enableAssembled": True,
        "pricingMode": "fixed_charge",
        "diyPrice": 1200,
        "assembledCharge": 250,
        "assembledPrice": 1450,
        "diyImage": "assets/wooden-vintage-roadster.png",
        "assembledImage": "assets/wooden-vintage-roadster.png",
        "pieces": 48,
        "duration": "30–45 mins",
        "difficulty": "Easy–Medium",
        "glueRequired": False,
        "toolsRequired": "None (Snap-fit)",
        "tutorialUrl": "",
        "extraPrepDays": 1,
        "packagingDimensions": "180 × 180 × 25 mm"
    },
    "GRV-002": {
        "enabled": True,
        "enableDiy": True,
        "enableAssembled": True,
        "pricingMode": "fixed_charge",
        "diyPrice": 500,
        "assembledCharge": 120,
        "assembledPrice": 620,
        "diyImage": "assets/wooden-classic-motorcycle.png",
        "assembledImage": "assets/wooden-classic-motorcycle.png",
        "pieces": 36,
        "duration": "25–40 mins",
        "difficulty": "Easy",
        "glueRequired": False,
        "toolsRequired": "None (Snap-fit)",
        "tutorialUrl": "",
        "extraPrepDays": 1,
        "packagingDimensions": "180 × 180 × 25 mm"
    },
    "GRV-003": {
        "enabled": True,
        "enableDiy": True,
        "enableAssembled": True,
        "pricingMode": "fixed_charge",
        "diyPrice": 499,
        "assembledCharge": 150,
        "assembledPrice": 649,
        "diyImage": "assets/wooden-dinosaur-skeleton.png",
        "assembledImage": "assets/wooden-dinosaur-skeleton.png",
        "pieces": 42,
        "duration": "30–45 mins",
        "difficulty": "Medium",
        "glueRequired": False,
        "toolsRequired": "None (Snap-fit)",
        "tutorialUrl": "",
        "extraPrepDays": 1,
        "packagingDimensions": "180 × 180 × 25 mm"
    },
    "GRV-004": {
        "enabled": True,
        "enableDiy": True,
        "enableAssembled": True,
        "pricingMode": "fixed_charge",
        "diyPrice": 449,
        "assembledCharge": 130,
        "assembledPrice": 579,
        "diyImage": "assets/wooden-majestic-stag.png",
        "assembledImage": "assets/wooden-majestic-stag.png",
        "pieces": 32,
        "duration": "20–35 mins",
        "difficulty": "Easy",
        "glueRequired": False,
        "toolsRequired": "None (Snap-fit)",
        "tutorialUrl": "",
        "extraPrepDays": 1,
        "packagingDimensions": "180 × 180 × 25 mm"
    },
    "GRV-005": {
        "enabled": True,
        "enableDiy": True,
        "enableAssembled": True,
        "pricingMode": "fixed_charge",
        "diyPrice": 899,
        "assembledCharge": 250,
        "assembledPrice": 1149,
        "diyImage": "assets/intricate-wooden-mandir-om-detail.png",
        "assembledImage": "assets/laser-cut-wooden-temple-model.png",
        "pieces": 54,
        "duration": "45–60 mins",
        "difficulty": "Medium",
        "glueRequired": False,
        "toolsRequired": "Optional wood glue",
        "tutorialUrl": "",
        "extraPrepDays": 2,
        "packagingDimensions": "200 × 200 × 35 mm"
    }
}

def migrate():
    if not os.path.exists(BACKUP_PATH):
        shutil.copy2(JSON_PATH, BACKUP_PATH)
        print(f"Backed up original catalog to {BACKUP_PATH}")

    with open(JSON_PATH, 'r', encoding='utf-8') as f:
        db = json.load(f)

    db['families'] = FAMILIES

    cleaned_variants = 0
    for p in db['products']:
        pid = p['id']
        if pid in FAMILY_MAP:
            fam_id, model_name = FAMILY_MAP[pid]
            p['familyId'] = fam_id
            p['modelName'] = model_name
        else:
            p.setdefault('familyId', '')
            p.setdefault('modelName', p['name'])

        if pid in ASSEMBLY_DEFAULTS:
            p['assemblyConfig'] = ASSEMBLY_DEFAULTS[pid]
        else:
            p.setdefault('assemblyConfig', {"enabled": False})

        p.setdefault('optionGroups', [])
        p.setdefault('manufacturingDays', 2 if p.get('isPersonalizable') else 1)

        # Strip hardcoded (+₹...) from variant names to prevent duplicate price labels
        for v in p.get('variants', []):
            new_name = re.sub(r'\s*\(\s*\+?\s*₹\s*\d+\s*\)\s*$', '', v['name']).strip()
            if new_name != v['name']:
                v['name'] = new_name
                cleaned_variants += 1

    with open(JSON_PATH, 'w', encoding='utf-8') as f:
        json.dump(db, f, indent=2, ensure_ascii=False)

    print(f"Migration complete: {len(db['products'])} products, {len(db['families'])} families, {cleaned_variants} variant names cleaned.")

if __name__ == '__main__':
    migrate()
