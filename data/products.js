// GRAVORA Centralized Product Database

window.GRAVORA_CONFIG = {
  "brandName": "GRAVORA",
  "tagline": "CRAFTED TO LEAVE A MARK.",
  "whatsappNumber": "917447444973",
  "email": "gravora01@gmail.com",
  "currency": "₹",
  "equipment": "Creality Falcon A1C (10W Blue Diode Laser, ~150×150 mm Working Area)",
  "siteUrl": "https://rahull8767.github.io/Gravora_",
  "analyticsId": "",
  "githubRepo": "https://github.com/Rahull8767/Gravora_"
};

window.GRAVORA_CATEGORIES = [
  {
    "id": "all",
    "name": "All Products",
    "count": 24
  },
  {
    "id": "personalized-gifts",
    "name": "Personalised Gifts",
    "description": "Handcrafted keepsakes customized with names, dates & messages.",
    "count": 13
  },
  {
    "id": "keychains-tags",
    "name": "Keychains & Tags",
    "description": "Laser-cut & engraved keychains in wood, leather & metal.",
    "count": 8
  },
  {
    "id": "photo-frames",
    "name": "Photo Frames",
    "description": "High-definition laser photo engravings on timber plaques.",
    "count": 3
  },
  {
    "id": "little-worlds-3d-art",
    "name": "Little Worlds — 3D Art",
    "description": "Intricate multi-layered landscape scenes and spiritual temple models.",
    "count": 0
  },
  {
    "id": "3d-models-diy-kits",
    "name": "3D Models & DIY Kits",
    "description": "Interlocking laser-cut vehicle, animal, and architecture puzzle kits.",
    "count": 5
  },
  {
    "id": "home-decor",
    "name": "Home Decor",
    "description": "Artisanal clocks, wall key holders, jewelry stands and decor accents.",
    "count": 9
  },
  {
    "id": "desk-essentials",
    "name": "Desk Essentials",
    "description": "Executive nameplates, organizers, and phone docks.",
    "count": 6
  },
  {
    "id": "coasters",
    "name": "Coasters",
    "description": "Natural cork and solid walnut drink coaster sets with holders.",
    "count": 2
  },
  {
    "id": "leather-accessories",
    "name": "Leather Accessories",
    "description": "Genuine leather goods customized with laser marking.",
    "count": 1
  },
  {
    "id": "business-corporate-gifts",
    "name": "Corporate Gifting",
    "description": "Café QR stands, metal cards, executive gifts and bulk merchandise.",
    "count": 4
  }
];

window.GRAVORA_FAMILIES = [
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
];

window.GRAVORA_MATERIALS = [
  {
    "id": "all",
    "name": "All Materials"
  },
  {
    "id": "wood",
    "name": "Wood",
    "badge": "Birch / Walnut / Pine",
    "note": "Precision laser-cut & engraved on Falcon A1C 10W."
  },
  {
    "id": "leather",
    "name": "Leather",
    "badge": "Genuine Leather Blanks",
    "note": "Laser-marked leather loops & accessories."
  },
  {
    "id": "stone",
    "name": "Slate / Stone",
    "badge": "Pre-cut Slate",
    "note": "Surface laser-engraved slate coasters."
  },
  {
    "id": "cork",
    "name": "Cork",
    "badge": "Natural High-Density Cork",
    "note": "Eco-friendly cork coaster & bookmark sets."
  },
  {
    "id": "acrylic",
    "name": "Black / Opaque Acrylic",
    "badge": "Compatible Cast Acrylic",
    "note": "Laser surface marked café & display signs."
  },
  {
    "id": "metal",
    "name": "Anodised Aluminium / Coated Metal",
    "badge": "Anodized Aluminium",
    "note": "Surface laser etched (no bare steel deep engraving)."
  }
];

window.GRAVORA_PRESETS = {
  "types": [
    {
      "id": "type_keychain",
      "kind": "type",
      "name": "Keychain (Design)",
      "data": {
        "category": "Keychains & Tags",
        "shortDescription": "A {material} keychain with crisp laser-engraved detailing, {size}, crafted in Nagpur.",
        "description": "Handcrafted {material} keychain featuring precision laser-engraved artwork ({size}). Lightweight, smooth-edged, and finished for everyday carry.",
        "manufacturingDays": 2,
        "tags": [
          "Keychain",
          "Gift"
        ],
        "isPersonalizable": false,
        "personalizationFields": []
      }
    },
    {
      "id": "type_photo_keychain",
      "kind": "type",
      "name": "Photo Keychain (Personalised)",
      "data": {
        "category": "Keychains & Tags",
        "shortDescription": "Personalised {material} photo keychain engraved from your favourite picture ({size}).",
        "description": "Your photo is converted into an engraving-style artwork on {material} ({size}). We share a layout preview on WhatsApp before engraving.",
        "manufacturingDays": 3,
        "tags": [
          "Personalised",
          "Photo Keychain",
          "Gift"
        ],
        "isPersonalizable": true,
        "personalizationFields": [
          {
            "id": "photo_note",
            "label": "Photo Instruction (Send photo on WhatsApp after ordering)",
            "placeholder": "e.g. Will send couple photo on WhatsApp",
            "required": false
          },
          {
            "id": "names",
            "label": "Names to Engrave (max 20 chars)",
            "placeholder": "e.g. Aarav & Diya",
            "required": true,
            "maxLength": 20
          },
          {
            "id": "date",
            "label": "Date (Optional)",
            "placeholder": "e.g. 14 Feb 2025",
            "required": false
          }
        ]
      }
    },
    {
      "id": "type_name_keychain",
      "kind": "type",
      "name": "Name Keychain",
      "data": {
        "category": "Keychains & Tags",
        "shortDescription": "Custom name keychain crafted in {material} ({size}).",
        "description": "Precision laser-cut and engraved name keychain in {material} ({size}), smooth hand-sanded edges.",
        "manufacturingDays": 2,
        "tags": [
          "Personalised",
          "Keychain"
        ],
        "isPersonalizable": true,
        "personalizationFields": [
          {
            "id": "custom_name",
            "label": "Name to Engrave",
            "placeholder": "e.g. Riya",
            "required": true,
            "maxLength": 18
          }
        ]
      }
    },
    {
      "id": "type_nameplate",
      "kind": "type",
      "name": "Desk Nameplate",
      "data": {
        "category": "Desk Essentials",
        "shortDescription": "Executive {material} desk nameplate with custom name & designation ({size}).",
        "description": "Crafted from {material} ({size}), laser-engraved with your name and title for office desks and gifting.",
        "manufacturingDays": 3,
        "tags": [
          "Desk",
          "Personalised",
          "Office"
        ],
        "isPersonalizable": true,
        "personalizationFields": [
          {
            "id": "name_line",
            "label": "Name on Plate",
            "placeholder": "e.g. Dr. Ananya Verma",
            "required": true
          },
          {
            "id": "title_line",
            "label": "Designation / Subtitle (Optional)",
            "placeholder": "e.g. Founder & Architect",
            "required": false
          }
        ]
      }
    },
    {
      "id": "type_coaster_set",
      "kind": "type",
      "name": "Coaster Set (4)",
      "data": {
        "category": "Coasters",
        "shortDescription": "Set of 4 laser-engraved {material} coasters ({size}).",
        "description": "Four matching {material} coasters ({size}) with crisp laser engraving to protect your table in style.",
        "manufacturingDays": 2,
        "tags": [
          "Coasters",
          "Home Decor"
        ],
        "isPersonalizable": false,
        "personalizationFields": []
      }
    },
    {
      "id": "type_photo_plaque",
      "kind": "type",
      "name": "Photo Plaque",
      "data": {
        "category": "Personalised Gifts",
        "shortDescription": "Custom {material} photo & memory plaque ({size}).",
        "description": "Personalised {material} keepsake plaque ({size}) engraved with your photo and message. Preview shared on WhatsApp before production.",
        "manufacturingDays": 3,
        "tags": [
          "Personalised",
          "Photo Plaque",
          "Anniversary"
        ],
        "isPersonalizable": true,
        "personalizationFields": [
          {
            "id": "names",
            "label": "Names / Headline",
            "placeholder": "e.g. Happy Anniversary",
            "required": true
          },
          {
            "id": "message",
            "label": "Custom Message / Date (Optional)",
            "placeholder": "e.g. Forever Together",
            "required": false
          }
        ]
      }
    },
    {
      "id": "type_keepsake_box",
      "kind": "type",
      "name": "Keepsake Box",
      "data": {
        "category": "Personalised Gifts",
        "shortDescription": "Handcrafted {material} memory & keepsake box ({size}).",
        "description": "Laser-engraved {material} keepsake box ({size}) for storing letters, jewellery, and cherished mementos.",
        "manufacturingDays": 4,
        "tags": [
          "Keepsake",
          "Gift"
        ],
        "isPersonalizable": true,
        "personalizationFields": [
          {
            "id": "lid_text",
            "label": "Engraving on Lid",
            "placeholder": "e.g. Our Memories",
            "required": true
          }
        ]
      }
    },
    {
      "id": "type_3d_kit",
      "kind": "type",
      "name": "3D Model Kit",
      "data": {
        "category": "3D Models & DIY Kits",
        "shortDescription": "Interlocking laser-cut {material} 3D model kit ({size}).",
        "description": "Precision laser-cut {material} 3D model ({size}). Available as a Build-It-Yourself DIY kit or Fully Assembled display piece.",
        "manufacturingDays": 3,
        "tags": [
          "3D Model",
          "DIY Kit"
        ],
        "isPersonalizable": false,
        "assemblyConfig": {
          "enabled": true,
          "enableDiy": true,
          "enableAssembled": true,
          "pricingMode": "fixed_charge",
          "assembledCharge": 150,
          "extraPrepDays": 2
        }
      }
    },
    {
      "id": "type_qr_stand",
      "kind": "type",
      "name": "Café QR Stand",
      "data": {
        "category": "Desk Essentials",
        "shortDescription": "Custom {material} QR code & UPI payment stand ({size}).",
        "description": "High-contrast laser-marked {material} tabletop QR stand ({size}) for cafés, boutiques, and reception desks.",
        "manufacturingDays": 2,
        "tags": [
          "QR Stand",
          "Business"
        ],
        "isPersonalizable": true,
        "personalizationFields": [
          {
            "id": "brand_name",
            "label": "Business / Café Name",
            "placeholder": "e.g. Brew & Co.",
            "required": true
          }
        ]
      }
    },
    {
      "id": "type_corporate_bulk",
      "kind": "type",
      "name": "Corporate Bulk Item",
      "data": {
        "category": "Corporate Gifting",
        "shortDescription": "Custom-branded {material} corporate gift ({size}) with logo engraving.",
        "description": "Small-batch corporate gift crafted in {material} ({size}) with crisp vector logo engraving.",
        "manufacturingDays": 4,
        "tags": [
          "Corporate",
          "Bulk"
        ],
        "isPersonalizable": true,
        "personalizationFields": [
          {
            "id": "company_name",
            "label": "Company / Brand Name",
            "placeholder": "e.g. Acme Studio",
            "required": true
          }
        ]
      }
    }
  ],
  "materials": [
    {
      "id": "mat_birch_3mm",
      "kind": "material",
      "name": "3mm Birch Plywood",
      "data": {
        "material": "3mm Natural Birch Plywood",
        "materialCategory": "wood",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "Precision laser cut & engraved on Creality Falcon A1C 10W diode laser."
      }
    },
    {
      "id": "mat_mdf_3mm",
      "kind": "material",
      "name": "3mm MDF",
      "data": {
        "material": "3mm Smooth MDF",
        "materialCategory": "wood",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "Clean laser cut & dark contrast engraving on 3mm MDF."
      }
    },
    {
      "id": "mat_walnut",
      "kind": "material",
      "name": "Walnut",
      "data": {
        "material": "Walnut Finish Timber / Veneer",
        "materialCategory": "wood",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "Warm walnut grain with crisp laser-etched detailing."
      }
    },
    {
      "id": "mat_leather",
      "kind": "material",
      "name": "Genuine Leather",
      "data": {
        "material": "Genuine Leather & Brass Hardware",
        "materialCategory": "leather",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "Deep tonal laser marking on genuine leather."
      }
    },
    {
      "id": "mat_slate",
      "kind": "material",
      "name": "Slate",
      "data": {
        "material": "Natural Black Slate",
        "materialCategory": "slate",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "High-contrast frosted white laser etching on natural slate."
      }
    },
    {
      "id": "mat_cork",
      "kind": "material",
      "name": "Cork",
      "data": {
        "material": "Renewable Natural Cork",
        "materialCategory": "mixed",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "Smooth dark-toned laser engraving on renewable cork."
      }
    },
    {
      "id": "mat_black_acrylic",
      "kind": "material",
      "name": "Black Acrylic",
      "data": {
        "material": "Black / Opaque Acrylic (surface engraved)",
        "materialCategory": "acrylic",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "Crisp surface-engraved contrast marking on opaque acrylic."
      }
    },
    {
      "id": "mat_metal",
      "kind": "material",
      "name": "Anodised Aluminium",
      "data": {
        "material": "Anodised Aluminium / Coated Metal (surface marking)",
        "materialCategory": "metal",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "Permanent high-contrast surface marking on coated metal."
      }
    }
  ],
  "sizes": [
    {
      "id": "size_kc_s",
      "kind": "size",
      "name": "Keychain S (4–5 cm)",
      "data": {
        "dimensions": "[OWNER TO FILL] (approx. 4–5 cm)",
        "areaCm2": 20,
        "laserMinutes": 4
      }
    },
    {
      "id": "size_kc_m",
      "kind": "size",
      "name": "Keychain M (5–8 cm)",
      "data": {
        "dimensions": "[OWNER TO FILL] (approx. 5–8 cm)",
        "areaCm2": 35,
        "laserMinutes": 6
      }
    },
    {
      "id": "size_coaster_9",
      "kind": "size",
      "name": "Coaster 9 cm",
      "data": {
        "dimensions": "90 mm diameter",
        "areaCm2": 64,
        "laserMinutes": 8
      }
    },
    {
      "id": "size_nameplate_20x6",
      "kind": "size",
      "name": "Nameplate 20 × 6 cm",
      "data": {
        "dimensions": "200 × 60 mm (Made in multiple panels if >150 mm)",
        "areaCm2": 120,
        "laserMinutes": 12
      }
    },
    {
      "id": "size_plaque_15x15",
      "kind": "size",
      "name": "Plaque 15 × 15 cm",
      "data": {
        "dimensions": "150 × 150 mm",
        "areaCm2": 225,
        "laserMinutes": 18
      }
    }
  ],
  "hardware": [
    {
      "id": "hw_split_ring",
      "kind": "hardware",
      "name": "Split ring + chain (base)",
      "data": {
        "optionGroup": {
          "id": "hardware",
          "name": "Keyring Hardware",
          "type": "radio",
          "required": true,
          "choices": [
            {
              "id": "split_ring",
              "label": "Split Ring + Chain",
              "priceOffset": 0
            }
          ]
        }
      }
    },
    {
      "id": "hw_lobster_clasp",
      "kind": "hardware",
      "name": "Lobster clasp (+₹30 placeholder)",
      "data": {
        "optionGroup": {
          "id": "hardware",
          "name": "Keyring Hardware",
          "type": "radio",
          "required": true,
          "choices": [
            {
              "id": "split_ring",
              "label": "Split Ring + Chain",
              "priceOffset": 0
            },
            {
              "id": "lobster_clasp",
              "label": "Lobster Clasp",
              "priceOffset": 30
            }
          ]
        }
      }
    },
    {
      "id": "hw_gift_box",
      "kind": "hardware",
      "name": "Gift box add-on (+₹50 placeholder)",
      "data": {
        "optionGroup": {
          "id": "gift_box",
          "name": "Gift Packaging",
          "type": "checkbox",
          "required": false,
          "choices": [
            {
              "id": "gift_box_addon",
              "label": "Handcrafted Gift Box",
              "priceOffset": 50
            }
          ]
        }
      }
    }
  ]
};

window.GRAVORA_PRODUCTS = [
  {
    "id": "GRV-001",
    "name": "3D Wooden Vintage Roadster Car Model Kit",
    "slug": "3d-wooden-vintage-roadster-kit",
    "category": "3D Models & DIY Kits",
    "categories": [
      "3D Models & DIY Kits"
    ],
    "materialCategory": "wood",
    "material": "Precision Laser-Cut Birch Plywood (3mm)",
    "shortDescription": "Interlocking laser-cut wooden roadster car puzzle kit with rotating wheels and vintage convertible contours.",
    "description": "Bring vintage automotive elegance to your desk with this intricate 3D laser-cut roadster convertible. Designed with precision snap-fit joinery, this model requires no glue for assembly. Engineered for our Falcon A1C 10W laser cutter, every contour, spoke wheel, and chassis slat is rendered with clean charred-edge accents that celebrate authentic woodworking.",
    "price": 1200,
    "currency": "INR",
    "dimensions": "Approx. 145 × 62 × 55 mm (Fully Assembled)",
    "laserDetails": "Precision cut on Creality Falcon A1C 10W Diode Laser within 150×150 mm working panels. 3mm premium birch plywood.",
    "status": "Available to Order",
    "statusNote": "Available to Order — Precision laser-cut on Falcon A1C; dispatches in 1–2 business days.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "license_plate",
        "label": "Custom License Plate / Initials",
        "type": "text",
        "maxLength": 10,
        "placeholder": "e.g. MH31-RV",
        "helpText": "Laser-engraved onto the front/rear bumper plate"
      }
    ],
    "variants": [
      {
        "id": "natural_birch",
        "name": "Natural Birch Finish",
        "priceOffset": 0,
        "image": "assets/wooden-vintage-roadster.png"
      },
      {
        "id": "walnut_stain",
        "name": "Walnut Stain Accent",
        "priceOffset": 50,
        "image": "assets/wooden-vintage-roadster.png"
      }
    ],
    "images": [
      {
        "url": "assets/wooden-vintage-roadster.png",
        "caption": "3D Wooden Roadster Car Assembled Model",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "under-499",
    "tags": [
      "3D Model",
      "DIY Kit",
      "Desk Decor",
      "Gifts Under ₹499",
      "Falcon A1C Compatible"
    ],
    "specifications": {
      "Material": "Grade-A Birch Plywood (3mm)",
      "Assembly": "Interlocking friction-fit slots (Glue optional)",
      "Pieces": "48 Precision Laser-Cut Components",
      "Estimated Assembly Time": "30–45 Minutes",
      "Finish": "Natural Sanded Wood with Laser-Charred Accents",
      "Origin": "Handcrafted & Laser-Cut in India by Gravora"
    },
    "deliveryInfo": "Enter PIN code and send order request to confirm preparation timeline and delivery charges.",
    "relatedProductSlugs": [
      "3d-wooden-motorcycle-kit",
      "3d-wooden-dinosaur-kit",
      "3d-wooden-stag-sculpture"
    ],
    "familyId": "vehicles",
    "modelName": "Vintage Roadster",
    "assemblyConfig": {
      "enabled": true,
      "enableDiy": true,
      "enableAssembled": true,
      "pricingMode": "fixed_charge",
      "diyPrice": 1200,
      "assembledCharge": 250,
      "assembledPrice": 1450,
      "diyImage": "assets/wooden-vintage-roadster.png",
      "assembledImage": "assets/wooden-vintage-roadster.png",
      "pieces": 48,
      "duration": "30–45 mins",
      "difficulty": "Easy–Medium",
      "glueRequired": false,
      "toolsRequired": "None (Snap-fit)",
      "tutorialUrl": "",
      "extraPrepDays": 1,
      "packagingDimensions": "180 × 180 × 25 mm"
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-002",
    "name": "3D Wooden Classic Motorcycle Model Kit",
    "slug": "3d-wooden-motorcycle-kit",
    "category": "3D Models & DIY Kits",
    "categories": [
      "3D Models & DIY Kits"
    ],
    "materialCategory": "wood",
    "material": "Precision Laser-Cut Birch Plywood (3mm)",
    "shortDescription": "Interlocking 3D retro roadster motorcycle model with finned cylinder engine, spoked wheels, and kickstand.",
    "description": "A tribute to iconic cafe racers and retro cruisers. This interlocking wooden motorcycle model features an intricately layered cooling fin engine block, curved teardrop fuel tank, spoked tires, and a functioning kickstand. Precision cut with our 10W blue diode laser for clean assembly and timeless shelf presence.",
    "price": 500,
    "currency": "INR",
    "dimensions": "Approx. 140 × 48 × 78 mm (Fully Assembled)",
    "laserDetails": "Precision cut on Creality Falcon A1C 10W Diode Laser within 150×150 mm panels.",
    "status": "Available to Order",
    "statusNote": "Available to Order — Precision laser-cut on Falcon A1C; dispatches in 1–2 business days.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "tank_engraving",
        "label": "Custom Tank Name / Number",
        "type": "text",
        "maxLength": 12,
        "placeholder": "e.g. RAHUL 07",
        "helpText": "Engraved on both sides of the wooden fuel tank"
      }
    ],
    "variants": [
      {
        "id": "natural_birch",
        "name": "Natural Birch Finish",
        "priceOffset": 0,
        "image": "assets/wooden-classic-motorcycle.png"
      }
    ],
    "images": [
      {
        "url": "assets/wooden-classic-motorcycle.png",
        "caption": "3D Classic Wooden Motorcycle Model",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "under-499",
    "tags": [
      "3D Model",
      "DIY Kit",
      "Biker Gift",
      "Gifts Under ₹499",
      "Desk Decor"
    ],
    "specifications": {
      "Material": "Grade-A Birch Plywood (3mm)",
      "Assembly": "Interlocking Laser-Cut Slices",
      "Pieces": "42 Parts",
      "Assembly Level": "Intermediate DIY",
      "Origin": "Crafted in India by Gravora"
    },
    "deliveryInfo": "Enter PIN code and send order request to confirm preparation timeline and delivery charges.",
    "relatedProductSlugs": [
      "3d-wooden-vintage-roadster-kit",
      "3d-wooden-stag-sculpture",
      "custom-wooden-desk-nameplate"
    ],
    "familyId": "vehicles",
    "modelName": "Classic Motorcycle",
    "assemblyConfig": {
      "enabled": true,
      "enableDiy": true,
      "enableAssembled": true,
      "pricingMode": "fixed_charge",
      "diyPrice": 500,
      "assembledCharge": 120,
      "assembledPrice": 620,
      "diyImage": "assets/wooden-classic-motorcycle.png",
      "assembledImage": "assets/wooden-classic-motorcycle.png",
      "pieces": 36,
      "duration": "25–40 mins",
      "difficulty": "Easy",
      "glueRequired": false,
      "toolsRequired": "None (Snap-fit)",
      "tutorialUrl": "",
      "extraPrepDays": 1,
      "packagingDimensions": "180 × 180 × 25 mm"
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-003",
    "name": "3D Wooden T-Rex Dinosaur Skeleton Model Kit",
    "slug": "3d-wooden-dinosaur-kit",
    "category": "3D Models & DIY Kits",
    "categories": [
      "3D Models & DIY Kits",
      "Little Worlds — 3D Art",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "Laser-Cut Birch Plywood (3mm)",
    "shortDescription": "Fierce Tyrannosaurus Rex wooden skeletal sculpture with interlocking rib cage and articulated posture.",
    "description": "A prehistoric marvel captured in natural birchwood. This 3D T-Rex puzzle kit slots together like an anatomical museum exhibit, showing the spinal column, serrated jaw, rib structure, and muscular leg proportions. Delightful to assemble for kids, teens, and collectors alike.",
    "price": 499,
    "currency": "INR",
    "dimensions": "Approx. 150 × 60 × 120 mm",
    "laserDetails": "Crafted with Creality Falcon A1C 10W diode laser. Individual bone segments precision nested within 150×150 mm bounds.",
    "status": "Available to Order",
    "statusNote": "Available to Order — Precision laser-cut on Falcon A1C; dispatches in 1–2 business days.",
    "isConcept": false,
    "isPersonalizable": false,
    "variants": [
      {
        "id": "natural_birch",
        "name": "Natural Pale Birch",
        "priceOffset": 0,
        "image": "assets/wooden-dinosaur-skeleton.png"
      }
    ],
    "images": [
      {
        "url": "assets/wooden-dinosaur-skeleton.png",
        "caption": "3D Wooden T-Rex Dinosaur Skeleton Assembly",
        "isPrimary": true
      }
    ],
    "featured": false,
    "giftSection": "under-499",
    "tags": [
      "3D Model",
      "DIY Puzzle",
      "Dinosaur",
      "Gifts Under ₹499"
    ],
    "specifications": {
      "Material": "3mm Birch Plywood",
      "Assembly": "Friction-fit skeletal ribs & vertebrae",
      "Pieces": "34 Parts",
      "Finish": "Smooth laser cut edges"
    },
    "deliveryInfo": "Enter PIN code to verify courier feasibility.",
    "relatedProductSlugs": [
      "3d-wooden-stag-sculpture",
      "3d-wooden-vintage-roadster-kit"
    ],
    "familyId": "dinosaurs",
    "modelName": "T-Rex Skeleton",
    "assemblyConfig": {
      "enabled": true,
      "enableDiy": true,
      "enableAssembled": true,
      "pricingMode": "fixed_charge",
      "diyPrice": 499,
      "assembledCharge": 150,
      "assembledPrice": 649,
      "diyImage": "assets/wooden-dinosaur-skeleton.png",
      "assembledImage": "assets/wooden-dinosaur-skeleton.png",
      "pieces": 42,
      "duration": "30–45 mins",
      "difficulty": "Medium",
      "glueRequired": false,
      "toolsRequired": "None (Snap-fit)",
      "tutorialUrl": "",
      "extraPrepDays": 1,
      "packagingDimensions": "180 × 180 × 25 mm"
    },
    "optionGroups": [],
    "manufacturingDays": 1,
    "publishStatus": "published"
  },
  {
    "id": "GRV-004",
    "name": "3D Wooden Majestic Stag / Deer Sculpture Kit",
    "slug": "3d-wooden-stag-sculpture",
    "category": "3D Models & DIY Kits",
    "categories": [
      "3D Models & DIY Kits",
      "Home Decor",
      "Little Worlds — 3D Art"
    ],
    "materialCategory": "wood",
    "material": "Natural Birch Plywood (3mm)",
    "shortDescription": "Graceful multi-piece interlocking deer figurine with sweeping branch antlers for modern tabletop decor.",
    "description": "Grace and quiet strength embodied in organic timber. This interlocking stag figurine features multi-tiered branch antlers and contoured rib joints that snap together cleanly. Beautiful as a standalone mantle accent, desk companion, or mindful weekend build project.",
    "price": 449,
    "currency": "INR",
    "dimensions": "Approx. 135 × 55 × 148 mm",
    "laserDetails": "Precision cut on Creality Falcon A1C 10W laser cutter from select birch blanks.",
    "status": "Available to Order",
    "statusNote": "Available to Order — Precision laser-cut on Falcon A1C; dispatches in 1–2 business days.",
    "isConcept": false,
    "isPersonalizable": false,
    "variants": [
      {
        "id": "natural_birch",
        "name": "Natural Birch",
        "priceOffset": 0,
        "image": "assets/wooden-majestic-stag.png"
      }
    ],
    "images": [
      {
        "url": "assets/wooden-majestic-stag.png",
        "caption": "3D Wooden Majestic Stag Standing Figurine",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "under-499",
    "tags": [
      "Home Decor",
      "Wildlife",
      "DIY Kit",
      "Gifts Under ₹499"
    ],
    "specifications": {
      "Material": "Birch Plywood (3mm)",
      "Assembly": "Slot-and-tab interlocking",
      "Finish": "Natural Sanded Birch"
    },
    "deliveryInfo": "Enter PIN code and send order request on WhatsApp.",
    "relatedProductSlugs": [
      "3d-wooden-dinosaur-kit",
      "laser-cut-wooden-mountain-clock"
    ],
    "familyId": "animals",
    "modelName": "Majestic Stag",
    "assemblyConfig": {
      "enabled": true,
      "enableDiy": true,
      "enableAssembled": true,
      "pricingMode": "fixed_charge",
      "diyPrice": 449,
      "assembledCharge": 130,
      "assembledPrice": 579,
      "diyImage": "assets/wooden-majestic-stag.png",
      "assembledImage": "assets/wooden-majestic-stag.png",
      "pieces": 32,
      "duration": "20–35 mins",
      "difficulty": "Easy",
      "glueRequired": false,
      "toolsRequired": "None (Snap-fit)",
      "tutorialUrl": "",
      "extraPrepDays": 1,
      "packagingDimensions": "180 × 180 × 25 mm"
    },
    "optionGroups": [],
    "manufacturingDays": 1,
    "publishStatus": "published"
  },
  {
    "id": "GRV-005",
    "name": "Intricate Miniature Wooden Temple / Mandir Model",
    "slug": "intricate-wooden-mandir-model",
    "category": "Little Worlds — 3D Art",
    "categories": [
      "Little Worlds — 3D Art",
      "3D Models & DIY Kits",
      "Home Decor",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "Multi-Layer Architectural Birch Plywood & MDF",
    "shortDescription": "Masterpiece architectural wooden temple featuring intricate jali carvings, pillars, shikhara spire, and ceremonial flag.",
    "description": "A sacred architectural marvel miniaturized with reverence and laser craftsmanship. Gravora's Miniature Wooden Temple features tiered shikhara roofs, sanctum archways, engraved Om details, and carved balustrades. Available in North Indian Shikhara, Traditional Mandap, and South Indian Gopuram architectural designs.",
    "price": 899,
    "currency": "INR",
    "dimensions": "Approx. 145 × 140 × 150 mm (Compact Falcon A1C envelope)",
    "laserDetails": "Multi-layer modular cut on Falcon A1C 10W laser cutter. Assembled in tiered stages.",
    "status": "Available to Order",
    "statusNote": "Handcrafted and laser-cut upon order confirmation. 3–5 days crafting time.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "family_name",
        "label": "Custom Dedication / Family Name",
        "type": "text",
        "maxLength": 35,
        "placeholder": "e.g. Shanti Niwas Mandir / Sharma Family",
        "helpText": "Engraved cleanly on the entrance plinth or back panel"
      }
    ],
    "variants": [
      {
        "id": "om_shikhara",
        "name": "North Indian Shikhara with Om",
        "priceOffset": 0,
        "image": "assets/intricate-wooden-mandir-om-detail.png"
      },
      {
        "id": "traditional_mandap",
        "name": "Pillared Sanctum Mandap",
        "priceOffset": 100,
        "image": "assets/laser-cut-wooden-temple-model.png"
      },
      {
        "id": "gopuram_temple",
        "name": "South Indian Tiered Gopuram",
        "priceOffset": 600,
        "image": "assets/laser-cut-wooden-temple-model-display.png"
      }
    ],
    "images": [
      {
        "url": "assets/intricate-wooden-mandir-om-detail.png",
        "caption": "North Indian Shikhara Wooden Temple with Om",
        "isPrimary": true
      },
      {
        "url": "assets/laser-cut-wooden-temple-model.png",
        "caption": "Traditional Pillared Mandap Wooden Temple Model",
        "isPrimary": false
      },
      {
        "url": "assets/laser-cut-wooden-temple-model-display.png",
        "caption": "Majestic Gopuram Tiered Architectural Wooden Model",
        "isPrimary": false
      }
    ],
    "featured": true,
    "giftSection": "premium",
    "tags": [
      "Mandir",
      "Spiritual",
      "Architectural Model",
      "Home Decor",
      "Premium Gifts"
    ],
    "specifications": {
      "Material": "Fine Birchwood & High-Density Fiberboard",
      "Architecture": "Traditional Indian Vastu-inspired temple styles",
      "Finish": "Natural Warm Grain with Contrasting Laser Edges",
      "Assembly": "Shipped fully assembled or DIY kit upon request"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery availability.",
    "relatedProductSlugs": [
      "rustic-wooden-home-key-holder",
      "custom-wooden-desk-nameplate"
    ],
    "familyId": "architecture",
    "modelName": "Miniature Mandir",
    "assemblyConfig": {
      "enabled": true,
      "enableDiy": true,
      "enableAssembled": true,
      "pricingMode": "fixed_charge",
      "diyPrice": 899,
      "assembledCharge": 250,
      "assembledPrice": 1149,
      "diyImage": "assets/intricate-wooden-mandir-om-detail.png",
      "assembledImage": "assets/laser-cut-wooden-temple-model.png",
      "pieces": 54,
      "duration": "45–60 mins",
      "difficulty": "Medium",
      "glueRequired": false,
      "toolsRequired": "Optional wood glue",
      "tutorialUrl": "",
      "extraPrepDays": 2,
      "packagingDimensions": "200 × 200 × 35 mm"
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-006",
    "name": "Custom Engraved Wooden Desk Nameplate",
    "slug": "custom-wooden-desk-nameplate",
    "category": "Desk Essentials",
    "categories": [
      "Desk Essentials",
      "Personalized Gifts",
      "Business & Corporate Gifts"
    ],
    "materialCategory": "wood",
    "material": "Premium Walnut Hardwood & Birchwood Veneer",
    "shortDescription": "Executive desktop nameplate personalized with your name, job title, and optional 3D layered mountain scenery.",
    "description": "Elevate your workspace with a customized executive nameplate crafted from genuine walnut and fine birchwood. Choose between our signature 3D Layered Mountain landscape featuring pine trees and wildlife silhouette, or sleek minimalist typographic walnut styles. Deep laser engraved for crisp contrast.",
    "price": 449,
    "currency": "INR",
    "dimensions": "Approx. 210 × 60 × 45 mm (Made in multiple panels)",
    "laserDetails": "Deep engraved and precision cut with Creality Falcon A1C 10W blue diode laser.",
    "status": "Available to Order",
    "statusNote": "Personalized and dispatched within 2–4 working days.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "person_name",
        "label": "Full Name",
        "type": "text",
        "maxLength": 25,
        "placeholder": "e.g. Rahul Tembhare",
        "helpText": "Primary engraved heading"
      },
      {
        "id": "person_title",
        "label": "Title / Designation",
        "type": "text",
        "maxLength": 30,
        "placeholder": "e.g. IoT Engineer / Founder",
        "helpText": "Secondary text under the name"
      }
    ],
    "variants": [
      {
        "id": "mountain_3d",
        "name": "3D Layered Mountain & Deer",
        "priceOffset": 150,
        "image": "assets/layered-wooden-mountain-nameplate.png"
      },
      {
        "id": "walnut_minimal",
        "name": "Solid Walnut Executive",
        "priceOffset": 0,
        "image": "assets/aarav-designer-walnut-nameplate.png"
      },
      {
        "id": "two_tone_beveled",
        "name": "Two-Tone Walnut & Inlaid Birch",
        "priceOffset": 50,
        "image": "assets/elegant-engraved-wooden-desk-nameplate.png"
      }
    ],
    "images": [
      {
        "url": "assets/layered-wooden-mountain-nameplate.png",
        "caption": "3D Layered Mountain & Deer Desk Nameplate",
        "isPrimary": true
      },
      {
        "url": "assets/aarav-designer-walnut-nameplate.png",
        "caption": "Minimalist Solid Walnut Carved Nameplate",
        "isPrimary": false
      },
      {
        "url": "assets/elegant-engraved-wooden-desk-nameplate.png",
        "caption": "Two-Tone Executive Nameplate with Inlaid Birch Face",
        "isPrimary": false
      }
    ],
    "featured": true,
    "giftSection": "personalized",
    "tags": [
      "Desk Nameplate",
      "Office Decor",
      "Corporate Gifting",
      "Gifts Under ₹499",
      "Personalized"
    ],
    "specifications": {
      "Wood Types": "American Walnut & Baltic Birch",
      "Engraving Depth": "0.8mm crisp laser relief",
      "Finish": "Hand-rubbed natural matte wax-oil finish"
    },
    "deliveryInfo": "Enter PIN code to confirm preparation and transit timeline.",
    "relatedProductSlugs": [
      "wooden-desk-organizer-phone-stand",
      "engraved-black-metal-card",
      "laser-cut-wooden-mountain-clock"
    ],
    "familyId": "",
    "modelName": "Custom Engraved Wooden Desk Nameplate",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-007",
    "name": "Laser-Cut Wooden Desk Organizer & Phone Caddy",
    "slug": "wooden-desk-organizer-phone-stand",
    "category": "Desk Essentials",
    "categories": [
      "Desk Essentials",
      "Home Decor",
      "Business & Corporate Gifts"
    ],
    "materialCategory": "wood",
    "material": "Interlocking Baltic Birch Plywood (3mm / 4mm)",
    "shortDescription": "Dual-function workstation caddy combining an ergonomic smartphone stand with a partitioned pen & stationery cup.",
    "description": "Clear desktop clutter with a thoughtfully designed organizer. Featuring a precision angled smartphone dock with charging cable pass-through, paired with an integrated stationery cup that easily holds 8+ pens, markers, and sticky notes. Precision cut with finger-joint reinforcement and your choice of decorative laser-engraved motifs.",
    "price": 599,
    "currency": "INR",
    "dimensions": "Approx. 150 × 100 × 90 mm (Falcon A1C compatible footprint)",
    "laserDetails": "Falcon A1C 10W diode laser cut with finger-joint assembly tabs and decorative surface engraving.",
    "status": "Available to Order",
    "statusNote": "Made to order with personalized engraving if requested.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "custom_brand",
        "label": "Custom Name / Logo on Stand",
        "type": "text",
        "maxLength": 20,
        "placeholder": "e.g. GRAVORA / Your Name",
        "helpText": "Engraved directly on the phone rest"
      }
    ],
    "variants": [
      {
        "id": "mountain_motif",
        "name": "Mountain & Pines Landscape",
        "priceOffset": 0,
        "image": "assets/engraved-birchwood-desk-organizer.png"
      },
      {
        "id": "geometric_lines",
        "name": "Geometric Diamond Lattice",
        "priceOffset": 0,
        "image": "assets/products/crops/phone-stand-geometric.png"
      },
      {
        "id": "honeycomb_grid",
        "name": "Honeycomb Hex Pattern",
        "priceOffset": 0,
        "image": "assets/products/crops/phone-stand-honeycomb.png"
      },
      {
        "id": "mandala_corner",
        "name": "Mandala Floral Corner",
        "priceOffset": 0,
        "image": "assets/products/crops/phone-stand-mandala.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-birchwood-desk-organizer.png",
        "caption": "Desk Caddy with Phone Dock & Sticky Note Tray",
        "isPrimary": true
      },
      {
        "url": "assets/products/crops/phone-stand-geometric.png",
        "caption": "Geometric Diamond Lattice Variant",
        "isPrimary": false
      },
      {
        "url": "assets/products/crops/phone-stand-honeycomb.png",
        "caption": "Honeycomb Hex Grid Variant",
        "isPrimary": false
      },
      {
        "url": "assets/products/crops/phone-stand-mandala.png",
        "caption": "Mandala Floral Corner Variant",
        "isPrimary": false
      }
    ],
    "featured": true,
    "giftSection": "home-desk",
    "tags": [
      "Desk Caddy",
      "Phone Stand",
      "Stationery Organizer",
      "Office Essentials"
    ],
    "specifications": {
      "Material": "Grade-A Birch Plywood",
      "Phone Slot Width": "85mm (Compatible with all modern smartphones & cases)",
      "Cable Port": "Bottom notch for unobstructed charging cable access",
      "Finish": "Natural Smooth Sanded"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery estimate.",
    "relatedProductSlugs": [
      "custom-wooden-desk-nameplate",
      "laser-cut-wooden-mountain-clock"
    ],
    "familyId": "",
    "modelName": "Laser-Cut Wooden Desk Organizer & Phone Caddy",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-008",
    "name": "Custom Acrylic & Wood Café QR Code Menu Stand",
    "slug": "qr-code-display-stand",
    "category": "Business & Corporate Gifts",
    "categories": [
      "Business & Corporate Gifts",
      "Desk Essentials"
    ],
    "materialCategory": "acrylic",
    "material": "Matte Black Acrylic / Birchwood with Wood Base",
    "shortDescription": "Premium QR code table display for cafes, restaurants, boutiques, and contactless menus.",
    "description": "Elevate your counter or dining tables with a bespoke QR code stand. Engineered for commercial durability and scan reliability. Available in our ultra-modern Matte Black Black / Opaque Acrylic (surface engraved) tent stand or organic Birchwood tabletop format with coffee cup motifs. High-contrast laser marking ensures reliable optical camera scanning.",
    "price": 399,
    "currency": "INR",
    "dimensions": "Approx. 120 × 85 mm (Tabletop Display)",
    "laserDetails": "High-resolution vector surface marking on Falcon A1C 10W laser (acrylic surface mark / wood engrave).",
    "status": "Available to Order",
    "statusNote": "Customized with your actual QR code URL or payment/menu link.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "business_name",
        "label": "Business / Café Name",
        "type": "text",
        "maxLength": 30,
        "placeholder": "e.g. Café Gravora",
        "helpText": "Engraved above the QR code"
      },
      {
        "id": "qr_destination",
        "label": "Menu / Instagram / Website URL",
        "type": "text",
        "maxLength": 150,
        "placeholder": "https://yourwebsite.com/menu",
        "helpText": "We generate the scannable vector QR code for you"
      },
      {
        "id": "cta_text",
        "label": "Call to Action Subtitle",
        "type": "text",
        "maxLength": 20,
        "placeholder": "e.g. SCAN MENU / SCAN HERE / PAY HERE"
      }
    ],
    "variants": [
      {
        "id": "black_acrylic",
        "name": "Matte Black Acrylic Tent Stand",
        "priceOffset": 50,
        "image": "assets/gravora-thank-you-display-stand.png"
      },
      {
        "id": "birch_wood_stand",
        "name": "Birchwood Stand with Slot Base",
        "priceOffset": 0,
        "image": "assets/products/crops/qr-stand-birch-1.png"
      }
    ],
    "images": [
      {
        "url": "assets/gravora-thank-you-display-stand.png",
        "caption": "Matte Black Acrylic QR Display Stand",
        "isPrimary": true
      },
      {
        "url": "assets/products/crops/qr-stand-birch-1.png",
        "caption": "Birchwood Tabletop QR Menu Display",
        "isPrimary": false
      }
    ],
    "featured": false,
    "giftSection": "under-499",
    "tags": [
      "QR Stand",
      "Café Decor",
      "Restaurant Menu",
      "Business Branding",
      "Gifts Under ₹499"
    ],
    "specifications": {
      "Material Options": "Cast Matte Black Acrylic (3mm) or Fine Birch Plywood",
      "QR Readability": "Verified with iOS & Android camera scanners",
      "Stability": "Weighted self-standing base"
    },
    "deliveryInfo": "Bulk discounts available for 5+ units. Enquire via WhatsApp.",
    "relatedProductSlugs": [
      "engraved-black-metal-card",
      "artisan-engraved-wooden-coasters"
    ],
    "familyId": "",
    "modelName": "Custom Acrylic & Wood Café QR Code Menu Stand",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-009",
    "name": "Engraved Gravora Black Metal Identification Card",
    "slug": "engraved-black-metal-card",
    "category": "Business & Corporate Gifts",
    "categories": [
      "Business & Corporate Gifts",
      "Keychains & Tags"
    ],
    "materialCategory": "metal",
    "material": "Anodized Matte Black Coated Aluminium Blank",
    "shortDescription": "Laser-marked brushed black metal visiting card or equipment tag with pristine metallic silver contrast.",
    "description": "Leave an unforgettable impression with an ultra-sleek anodized black aluminium card. Our blue diode laser vaporizes the black surface anodization to reveal crisp, shimmering silver substrate typography and logos underneath. Waterproof, unbendable in normal use, and distinctly luxurious.",
    "price": 249,
    "currency": "INR",
    "dimensions": "86 × 54 × 0.45 mm (Standard Credit Card Size)",
    "laserDetails": "Precision surface ablation on Falcon A1C 10W blue diode laser. Does not pierce bare steel.",
    "status": "Available to Order",
    "statusNote": "Crafted on high-purity anodized aluminium blanks.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "card_name",
        "label": "Name & Designation",
        "type": "text",
        "maxLength": 40,
        "placeholder": "e.g. Rahul Tembhare | Founder"
      },
      {
        "id": "contact_details",
        "label": "Contact / Social / URL",
        "type": "text",
        "maxLength": 50,
        "placeholder": "e.g. +91 8767655387 | gravora.in"
      }
    ],
    "variants": [
      {
        "id": "black_anodized",
        "name": "Brushed Matte Black Aluminium",
        "priceOffset": 0,
        "image": "assets/engraved-gravora-black-metal-card.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-gravora-black-metal-card.png",
        "caption": "Engraved Anodized Black Metal Card with Silver Relief",
        "isPrimary": true
      }
    ],
    "featured": false,
    "giftSection": "under-299",
    "tags": [
      "Metal Card",
      "Executive Tag",
      "Business Gifting",
      "Gifts Under ₹299"
    ],
    "specifications": {
      "Material": "Aviation-grade Anodized Aluminium (0.45mm)",
      "Corners": "Smooth rounded safety radii",
      "Weight": "Approx. 8.5 grams"
    },
    "deliveryInfo": "Enter PIN code to check shipping.",
    "relatedProductSlugs": [
      "qr-code-display-stand",
      "mountain-leather-loop-keychain"
    ],
    "familyId": "",
    "modelName": "Engraved Gravora Black Metal Identification Card",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-010",
    "name": "Engraved Mountain Landscape & Leather Loop Keychain",
    "slug": "mountain-leather-loop-keychain",
    "category": "Keychains & Tags",
    "categories": [
      "Keychains & Tags",
      "Leather Accessories",
      "Personalized Gifts"
    ],
    "materialCategory": "leather",
    "material": "Genuine Leather Loop + Natural Hardwood Disc + Brass Stud",
    "shortDescription": "Handcrafted keychain marrying rich full-grain leather with a laser-engraved alpine mountain wooden medallion.",
    "description": "Designed for the wanderer at heart. This tactile keychain pairs a premium supple leather strap folded with a solid antique brass screw rivet, securing a circular hardwood medallion laser-etched with majestic snow-capped peaks, pine forests, soaring birds, and radiant sun.",
    "price": 199,
    "currency": "INR",
    "dimensions": "Approx. 95 × 38 mm total length (Medallion 38mm dia)",
    "laserDetails": "Deep relief engraving on hardwood disc; leather blank laser edge-finished.",
    "status": "Available to Order",
    "statusNote": "Crafted and packaged in Gravora paper sleeve.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "reverse_text",
        "label": "Back Engraving (Name / Phone)",
        "type": "text",
        "maxLength": 15,
        "placeholder": "e.g. Rahul / +91...",
        "helpText": "Engraved on the reverse side of the wooden disc"
      }
    ],
    "variants": [
      {
        "id": "mountain_brass",
        "name": "Alpine Mountain with Brass Ring",
        "priceOffset": 0,
        "image": "assets/engraved-mountain-landscape-keychain.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-mountain-landscape-keychain.png",
        "caption": "Leather Loop & Wood Mountain Landscape Keychain",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "under-299",
    "tags": [
      "Keychain",
      "Leather",
      "Mountain Art",
      "Gifts Under ₹299",
      "Personalized Gifts"
    ],
    "specifications": {
      "Materials": "Top-grain leather strap + Birch/Walnut medallion",
      "Hardware": "Antique brass tone heavy-duty keyring & stud rivet",
      "Durability": "Treated with water-resistant beeswax finish"
    },
    "deliveryInfo": "Enter PIN code for delivery estimate.",
    "relatedProductSlugs": [
      "personalized-walnut-initial-keychain",
      "personalized-pet-keychain-tag"
    ],
    "familyId": "",
    "modelName": "Engraved Mountain Landscape & Leather Loop Keychain",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-011",
    "name": "Personalized Walnut Initial Monogram Keychain",
    "slug": "personalized-walnut-initial-keychain",
    "category": "Keychains & Tags",
    "categories": [
      "Keychains & Tags",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "Solid American Walnut Hardwood & Stainless Steel Ring",
    "shortDescription": "Understated solid walnut rounded rectangular keychain with custom laser-carved serif initials.",
    "description": "A clean, tactile daily companion. Precision milled and hand-beveled from solid walnut timber, each piece reveals rich chocolate grain tones. Customized with your chosen serif initials, wedding monograms, or initials on front with a phone number or date on back.",
    "price": 149,
    "currency": "INR",
    "dimensions": "60 × 26 × 5 mm",
    "laserDetails": "Deep laser relief cut and engraved on Creality Falcon A1C 10W laser.",
    "status": "Available to Order",
    "statusNote": "Personalized and dispatched within 2 working days.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "monogram_initials",
        "label": "Initials / Monogram",
        "type": "text",
        "maxLength": 4,
        "placeholder": "e.g. A.K. / RT",
        "helpText": "Engraved in elegant serif typography"
      },
      {
        "id": "back_message",
        "label": "Back Side Text (Optional)",
        "type": "text",
        "maxLength": 18,
        "placeholder": "e.g. 25.11.2026 / Drive Safe"
      }
    ],
    "variants": [
      {
        "id": "walnut_natural",
        "name": "Rich American Walnut",
        "priceOffset": 0,
        "image": "assets/engraved-walnut-keychain-on-linen.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-walnut-keychain-on-linen.png",
        "caption": "Solid Walnut Initial Monogram Keychain",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "under-299",
    "tags": [
      "Keychain",
      "Walnut Wood",
      "Monogram",
      "Gifts Under ₹299",
      "Personalized"
    ],
    "specifications": {
      "Material": "Solid American Walnut (5mm thickness)",
      "Ring": "Brushed stainless steel split keyring",
      "Edges": "Smooth rounded comfort bevel"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery.",
    "relatedProductSlugs": [
      "mountain-leather-loop-keychain",
      "personalized-pet-keychain-tag"
    ],
    "familyId": "",
    "modelName": "Personalized Walnut Initial Monogram Keychain",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-012",
    "name": "Personalized Puppy Pet Keychain with Buddy Tag",
    "slug": "personalized-pet-keychain-tag",
    "category": "Keychains & Tags",
    "categories": [
      "Keychains & Tags",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "Laser-Cut Hardwood Silhouette + Engraved Wood Tag",
    "shortDescription": "Charming dual-charm keychain featuring a laser-cut happy puppy figure paired with an engraved personalized name tag.",
    "description": "Celebrate your four-legged best friend! This dual-charm wooden keychain combines an adorable laser-profiled puppy silhouette with an independent rectangular wood tag engraved with your pet's name and a heart or paw emblem. A heartfelt gift for dog lovers and pet parents.",
    "price": 179,
    "currency": "INR",
    "dimensions": "Puppy charm: 45 × 38 mm; Name tag: 42 × 16 mm",
    "laserDetails": "Contour cutting and micro-engraving on 10W blue diode laser.",
    "status": "Available to Order",
    "statusNote": "Personalized with your pet's name.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "pet_name",
        "label": "Pet's Name",
        "type": "text",
        "maxLength": 12,
        "placeholder": "e.g. Buddy / Leo / Bella",
        "helpText": "Engraved on the tag with a heart motif"
      },
      {
        "id": "reverse_phone",
        "label": "Phone Number on Reverse (Optional)",
        "type": "text",
        "maxLength": 15,
        "placeholder": "e.g. +91 9876543210"
      }
    ],
    "variants": [
      {
        "id": "dog_puppy",
        "name": "Golden Pup with Buddy Tag",
        "priceOffset": 0,
        "image": "assets/personalized-puppy-keychain-buddy-tag.png"
      }
    ],
    "images": [
      {
        "url": "assets/personalized-puppy-keychain-buddy-tag.png",
        "caption": "Puppy Silhouette Charm with Buddy Tag",
        "isPrimary": true
      }
    ],
    "featured": false,
    "giftSection": "under-299",
    "tags": [
      "Pet Keychain",
      "Dog Lover",
      "Personalized",
      "Gifts Under ₹299"
    ],
    "specifications": {
      "Material": "Laser-cut Birch & Cherry wood",
      "Hardware": "Dual jump rings & sturdy flat keyring",
      "Finish": "Polished wood finish"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery estimate.",
    "relatedProductSlugs": [
      "mountain-leather-loop-keychain",
      "personalized-walnut-initial-keychain"
    ],
    "familyId": "",
    "modelName": "Personalized Puppy Pet Keychain with Buddy Tag",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-013",
    "name": "Premium Gravora Cork Coaster & Bookmark Gift Set",
    "slug": "cork-coaster-bookmark-gift-set",
    "category": "Coasters",
    "categories": [
      "Coasters",
      "Personalized Gifts",
      "Home Decor"
    ],
    "materialCategory": "cork",
    "material": "High-Density Natural Cork with Cotton Tassel & Wood Bead",
    "shortDescription": "Gift-boxed set of 4 round botanical laser-engraved cork coasters paired with a matching tassel bookmark.",
    "description": "Eco-conscious warmth meets laser precision. Crafted from renewable, absorbent fine-grain natural cork, this set includes four circular coasters engraved with delicate olive branch foliage and double borders, paired with a matching cork reading bookmark finished with a braided cream tassel and natural wood bead. Presented in Gravora's signature kraft gift packaging.",
    "price": 399,
    "currency": "INR",
    "dimensions": "Coasters: 95mm dia × 4mm; Bookmark: 140 × 40 × 2mm",
    "laserDetails": "Gentle surface engraving and contour cut on Falcon A1C 10W laser.",
    "status": "Available to Order",
    "statusNote": "Includes Gravora branded gift box.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "custom_initial",
        "label": "Custom Initial on Bookmark (Optional)",
        "type": "text",
        "maxLength": 2,
        "placeholder": "e.g. R",
        "helpText": "Engraved on top of the bookmark"
      }
    ],
    "variants": [
      {
        "id": "botanical_set",
        "name": "Botanical Foliage Set of 4 + Bookmark",
        "priceOffset": 0,
        "image": "assets/gravora-cork-coaster-bookmark-set.png"
      },
      {
        "id": "coasters_only",
        "name": "Set of 4 Coasters Only (-₹50)",
        "priceOffset": -50,
        "image": "assets/gravora-cork-coaster-bookmark-set.png"
      }
    ],
    "images": [
      {
        "url": "assets/gravora-cork-coaster-bookmark-set.png",
        "caption": "Gravora Cork Coasters & Bookmark Set in Gift Box",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "under-499",
    "tags": [
      "Cork Coasters",
      "Bookmark",
      "Eco Friendly",
      "Gift Set",
      "Gifts Under ₹499"
    ],
    "specifications": {
      "Material": "100% Biodegradable Natural High-Density Cork",
      "Set Includes": "4 Round Coasters + 1 Tasselled Bookmark + Gravora Kraft Box",
      "Water Resistance": "Naturally water-repellent & heat insulating"
    },
    "deliveryInfo": "Enter PIN code to confirm preparation and transit.",
    "relatedProductSlugs": [
      "artisan-engraved-wooden-coasters",
      "engraved-memories-wooden-keepsake-box"
    ],
    "familyId": "",
    "modelName": "Premium Gravora Cork Coaster & Bookmark Gift Set",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-014",
    "name": "Artisan Engraved Wooden Coaster Set (Set of 4)",
    "slug": "artisan-engraved-wooden-coasters",
    "category": "Coasters",
    "categories": [
      "Coasters",
      "Home Decor",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "Solid Walnut / Mango Wood with Fitted Caddy",
    "shortDescription": "Set of 4 solid wood drink coasters with custom laser engravings, accompanied by a matching handcrafted wooden stand.",
    "description": "Protect your tabletops in artisanal style. These solid hardwood coasters feature deep, richly detailed laser engravings and come paired with their own dedicated wood holding tray. Select from our Sacred Mandala & Nature collection, Personalized Monogram set, or Minimalist Gravora branding.",
    "price": 499,
    "currency": "INR",
    "dimensions": "Coasters: 90 × 90 × 8 mm; Caddy: 105 × 105 × 40 mm",
    "laserDetails": "Deep relief engraving on Falcon A1C 10W laser cutter with sealed matte finish.",
    "status": "Available to Order",
    "statusNote": "Includes 4 coasters and 1 wooden storage caddy.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "custom_family_name",
        "label": "Custom Monogram Initial & Name",
        "type": "text",
        "maxLength": 20,
        "placeholder": "e.g. R - RAHUL",
        "helpText": "For the Monogram & Botanical variant"
      }
    ],
    "variants": [
      {
        "id": "mandala_nature",
        "name": "Sacred Mandala, Sakura & Mountain Set (Round)",
        "priceOffset": 0,
        "image": "assets/engraved-wooden-coaster-set.png"
      },
      {
        "id": "monogram_walnut",
        "name": "Monogram & Botanical Walnut Set (Square)",
        "priceOffset": 100,
        "image": "assets/engraved-coasters.png"
      },
      {
        "id": "gravora_branded",
        "name": "Gravora Signature Walnut Set (Square)",
        "priceOffset": 100,
        "image": "assets/walnut-coaster-set-engraved-branding.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-wooden-coaster-set.png",
        "caption": "Round Wooden Coasters with Mandala & Nature Engravings",
        "isPrimary": true
      },
      {
        "url": "assets/engraved-coasters.png",
        "caption": "Square Walnut Personalized Monogram Coasters with Caddy",
        "isPrimary": false
      },
      {
        "url": "assets/walnut-coaster-set-engraved-branding.png",
        "caption": "Walnut Coasters with Gravora Signature Laser Brand",
        "isPrimary": false
      }
    ],
    "featured": true,
    "giftSection": "under-499",
    "tags": [
      "Wooden Coasters",
      "Mandala Art",
      "Table Decor",
      "Personalized",
      "Gifts Under ₹499"
    ],
    "specifications": {
      "Material": "Natural Seasoned Hardwood (Walnut / Sheesham / Birch)",
      "Base": "Non-scratch felt bumper pads pre-fitted",
      "Finish": "Water-resistant natural oil seal"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery charges.",
    "relatedProductSlugs": [
      "cork-coaster-bookmark-gift-set",
      "wooden-desk-organizer-phone-stand"
    ],
    "familyId": "",
    "modelName": "Artisan engraved-wooden-coaster-set of 4 with Holder",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-015",
    "name": "Laser-Cut Wooden Mountain & Forest Desk Clock",
    "slug": "laser-cut-wooden-mountain-clock",
    "category": "Home Decor",
    "categories": [
      "Home Decor",
      "Desk Essentials",
      "Little Worlds — 3D Art"
    ],
    "materialCategory": "wood",
    "material": "Layered Birch & Walnut Plywood with Silent Quartz Movement",
    "shortDescription": "Contemporary circular wooden desk clock with multi-layered silhouette of pine forests, mountain ridges, and river.",
    "description": "Keep time with nature's stillness. This desktop clock features a multi-tiered cut-out relief capturing alpine mountains, lakeside waters, and evergreens against a subtle recessed sun aperture. Equipped with a whisper-quiet sweep quartz movement and angled timber stand for tabletop display.",
    "price": 899,
    "currency": "INR",
    "dimensions": "142 mm Diameter × 35 mm Depth (Fits Falcon A1C 150×150 mm bed)",
    "laserDetails": "Layered cutting and index marks on Creality Falcon A1C 10W laser cutter.",
    "status": "Available to Order",
    "statusNote": "Crafted in 2–4 business days with battery-operated quartz movement.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "clock_dedication",
        "label": "Back Engraving / Dedication",
        "type": "text",
        "maxLength": 35,
        "placeholder": "e.g. Time spent with you is a gift",
        "helpText": "Engraved cleanly on the reverse stand"
      }
    ],
    "variants": [
      {
        "id": "mountain_dawn",
        "name": "Alpine Sunrise Natural Wood",
        "priceOffset": 0,
        "image": "assets/laser-cut-wooden-mountain-clock.png"
      }
    ],
    "images": [
      {
        "url": "assets/laser-cut-wooden-mountain-clock.png",
        "caption": "Multi-Layer Wooden Mountain Desk Clock on Stand",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "home-desk",
    "tags": [
      "Desk Clock",
      "Mountain Art",
      "Home Decor",
      "Layered Wood",
      "Handcrafted"
    ],
    "specifications": {
      "Movement": "Silent Sweep Quartz (Requires 1x AA battery, not included due to shipping restrictions)",
      "Materials": "Layered 3mm & 4mm Birch and Walnut Plywood",
      "Diameter": "142 mm",
      "Hands": "Matte black metal hour, minute, and second sweep"
    },
    "deliveryInfo": "Enter PIN code to confirm preparation and delivery.",
    "relatedProductSlugs": [
      "custom-wooden-desk-nameplate",
      "rustic-wooden-home-key-holder"
    ],
    "familyId": "",
    "modelName": "Laser-Cut Wooden Mountain & Forest Desk Clock",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-016",
    "name": "Rustic Wooden HOME Wall Key Holder",
    "slug": "rustic-wooden-home-key-holder",
    "category": "Home Decor",
    "categories": [
      "Home Decor",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "Natural Birch Plywood with Antique Brass Metal Hooks",
    "shortDescription": "Warm house-silhouette wooden wall key rack with botanical leaf engravings and sturdy metal hooks.",
    "description": "Never misplace your keys again. Shaped as a welcoming cottage with chimney silhouette and window cut-out, this wall-mounted organizer is engraved with \"HOME\", delicate olive branches, and fitted with 4 antique brass-plated metal hooks. Pre-slotted on reverse for easy wall hanging.",
    "price": 499,
    "currency": "INR",
    "dimensions": "Approx. 210 × 125 × 25 mm (Made in multiple panels)",
    "laserDetails": "Falcon A1C laser contour cutting and surface engraving.",
    "status": "Available to Order",
    "statusNote": "Complete with mounting hardware.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "custom_family",
        "label": "Custom Family Name (Replaces HOME)",
        "type": "text",
        "maxLength": 18,
        "placeholder": "e.g. THE TEMBHARES / THE SHARMAS",
        "helpText": "Optional custom engraving"
      }
    ],
    "variants": [
      {
        "id": "home_cottage",
        "name": "Sweet Home Cottage (4 Metal Hooks)",
        "priceOffset": 0,
        "image": "assets/rustic-wooden-home-key-holder.png"
      },
      {
        "id": "cabin_pines",
        "name": "Cabin & Mountain Pines (3 Metal Hooks)",
        "priceOffset": 0,
        "image": "assets/products/crops/key-holder-cabin.png"
      },
      {
        "id": "alpine_sunrise",
        "name": "Alpine Sunrise & Cottage (3 Metal Hooks)",
        "priceOffset": 0,
        "image": "assets/products/crops/key-holder-alpine.png"
      }
    ],
    "images": [
      {
        "url": "assets/rustic-wooden-home-key-holder.png",
        "caption": "Sweet Home Cottage Wooden Key Holder with 4 Hooks",
        "isPrimary": true
      },
      {
        "url": "assets/products/crops/key-holder-cabin.png",
        "caption": "Cabin in the Pines Wall Key Holder",
        "isPrimary": false
      },
      {
        "url": "assets/products/crops/key-holder-alpine.png",
        "caption": "Alpine Sunrise Cottage Wall Key Holder",
        "isPrimary": false
      }
    ],
    "featured": true,
    "giftSection": "home-desk",
    "tags": [
      "Key Holder",
      "Wall Decor",
      "Home Accent",
      "Housewarming Gift",
      "Gifts Under ₹499"
    ],
    "specifications": {
      "Material": "6mm Solid Laminated Birchwood Core",
      "Hooks": "4 Heavy-duty zinc alloy hooks in antique brass finish",
      "Mounting": "Keyhole brackets installed on back"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery estimate.",
    "relatedProductSlugs": [
      "engraved-memories-wooden-keepsake-box",
      "laser-cut-wooden-mountain-clock"
    ],
    "familyId": "",
    "modelName": "Rustic Wooden HOME Wall Key Holder",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-017",
    "name": "Tabletop Laser-Cut Wooden Jewelry & Earring Organizer",
    "slug": "wooden-earring-jewelry-organizer",
    "category": "Home Decor",
    "categories": [
      "Home Decor",
      "Desk Essentials",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "Laser-Cut Birch Plywood with Stable Base Stands",
    "shortDescription": "Graceful tabletop jewelry display stand with dedicated earring holes, hanging bar slots, and botanical branch detail.",
    "description": "Keep your favorite earrings, studs, hoops, and dangles beautifully displayed and tangle-free. Crafted with an arched crown engraved with botanical sprigs, this organizer features 40+ precision drilled stud holes and 2 elongated hanging slots for hoops and bracelets. Slots into twin stable base feet in seconds.",
    "price": 349,
    "currency": "INR",
    "dimensions": "Approx. 150 × 130 × 50 mm (Falcon A1C bed optimized)",
    "laserDetails": "Precision array hole cutting and botanical engraving on 10W blue diode laser.",
    "status": "Available to Order",
    "statusNote": "Flat-packs safely for shipping.",
    "isConcept": false,
    "isPersonalizable": false,
    "variants": [
      {
        "id": "arched_botanical",
        "name": "Arched Botanical Crown Stand",
        "priceOffset": 0,
        "image": "assets/products/crops/jewelry-stand-1.png"
      },
      {
        "id": "curved_leaf",
        "name": "Curved Leaf Deluxe Stand",
        "priceOffset": 0,
        "image": "assets/products/crops/jewelry-stand-2.png"
      }
    ],
    "images": [
      {
        "url": "assets/products/crops/jewelry-stand-1.png",
        "caption": "Arched Tabletop Earring Organizer Stand",
        "isPrimary": true
      },
      {
        "url": "assets/products/crops/jewelry-stand-2.png",
        "caption": "Curved Botanical Jewelry Display Stand",
        "isPrimary": false
      }
    ],
    "featured": false,
    "giftSection": "under-499",
    "tags": [
      "Jewelry Stand",
      "Earring Organizer",
      "Dresser Decor",
      "Gifts Under ₹499"
    ],
    "specifications": {
      "Material": "3.2mm Smooth Baltic Birch Plywood",
      "Capacity": "Holds up to 20 pairs of studs and 10+ dangling earrings",
      "Assembly": "Tool-free slot into dual foot supports"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery.",
    "relatedProductSlugs": [
      "engraved-memories-wooden-keepsake-box",
      "rustic-wooden-home-key-holder"
    ],
    "familyId": "",
    "modelName": "Tabletop Laser-Cut Wooden Jewelry & Earring Organizer",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 1,
    "publishStatus": "published"
  },
  {
    "id": "GRV-018",
    "name": "Engraved Memories Wooden Keepsake Box",
    "slug": "engraved-memories-wooden-keepsake-box",
    "category": "Personalized Gifts",
    "categories": [
      "Personalized Gifts",
      "Home Decor",
      "Photo Frames"
    ],
    "materialCategory": "wood",
    "material": "Natural Pine / Birch Timber with Antique Brass Latch & Hinges",
    "shortDescription": "Heirloom wooden treasure box with engraved floral corner flourishes, starbursts, and \"MEMORIES\" lid inscription.",
    "description": "A timeless sanctuary for your most treasured photographs, letters, souvenirs, jewelry, and tokens. Constructed with interlocking box joint corners and fitted with a classic antique brass flip latch. Personalize with couple names, anniversary dates, or custom family crest.",
    "price": 699,
    "currency": "INR",
    "dimensions": "Approx. 150 × 110 × 65 mm (Within Falcon A1C 150×150 mm envelope)",
    "laserDetails": "Detailed vector engraving on solid timber lid with Creality Falcon A1C 10W laser.",
    "status": "Available to Order",
    "statusNote": "Personalized upon request.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "box_lid_text",
        "label": "Custom Lid Engraving (Replaces MEMORIES)",
        "type": "text",
        "maxLength": 25,
        "placeholder": "e.g. Rahul & Priya / Our Story"
      },
      {
        "id": "special_date",
        "label": "Date / Year (Optional)",
        "type": "text",
        "maxLength": 15,
        "placeholder": "e.g. Est. 2024"
      }
    ],
    "variants": [
      {
        "id": "memories_floral",
        "name": "Classic Floral Memories Box",
        "priceOffset": 0,
        "image": "assets/engraved-memories-wooden-keepsake-box.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-memories-wooden-keepsake-box.png",
        "caption": "Engraved Memories Keepsake Box with Brass Clasp",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "personalized",
    "tags": [
      "Keepsake Box",
      "Memory Box",
      "Wedding Gift",
      "Anniversary Gift",
      "Personalized"
    ],
    "specifications": {
      "Material": "Sustainable Pine & Birch Timber",
      "Hardware": "Antique brass swing clasp & hidden back hinges",
      "Joinery": "Finger-jointed reinforced corners"
    },
    "deliveryInfo": "Enter PIN code to confirm preparation and delivery.",
    "relatedProductSlugs": [
      "romantic-engraved-couple-portrait-plaque",
      "cork-coaster-bookmark-gift-set"
    ],
    "familyId": "",
    "modelName": "Engraved Memories Wooden Keepsake Box",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-019",
    "name": "Romantic Engraved Couple Portrait Wood Plaque",
    "slug": "romantic-engraved-couple-portrait-plaque",
    "category": "Photo Frames",
    "categories": [
      "Photo Frames",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "High-Resolution Laser-Etched Birch Plaque on Solid Oak Base",
    "shortDescription": "Turn your favorite couple or family photograph into a timeless, tactile laser-engraved wooden artwork.",
    "description": "Transform your beloved digital memories into a lasting tangible keepsake. Using sophisticated photo-dithering algorithms calibrated for our Creality Falcon A1C 10W diode laser, your photo is etched with nuanced shadows, hair texture, and cloth highlights onto fine-grain birchwood. Mounted securely into a slotted hardwood desk pedestal.",
    "price": 649,
    "currency": "INR",
    "dimensions": "Approx. 150 × 120 × 12 mm (Plaque 145×115 mm on slotted base)",
    "laserDetails": "Atkinson / Jarvis photo dithering etched at 300 DPI on 10W blue diode laser.",
    "status": "Available to Order",
    "statusNote": "Requires customer photo sent via WhatsApp after order request.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "names_inscribed",
        "label": "Names to Inscribe at Bottom",
        "type": "text",
        "maxLength": 30,
        "placeholder": "e.g. Rahul & Priya / Amit & Neha"
      },
      {
        "id": "photo_note",
        "label": "Photo Sending Note",
        "type": "info",
        "placeholder": "Please send your high-resolution photo directly in the WhatsApp chat after submitting your order request!"
      }
    ],
    "variants": [
      {
        "id": "oak_base_mount",
        "name": "Plaque with Solid Wood Pedestal Base",
        "priceOffset": 0,
        "image": "assets/romantic-engraved-couple-portrait-plaque.png"
      }
    ],
    "images": [
      {
        "url": "assets/romantic-engraved-couple-portrait-plaque.png",
        "caption": "Engraved Couple Portrait Wood Plaque on Base",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "personalized",
    "tags": [
      "Photo Engraving",
      "Couple Portrait",
      "Anniversary Gift",
      "Personalized Gifts",
      "Photo Frame"
    ],
    "specifications": {
      "Resolution": "Up to 300 DPI high-definition laser dithering",
      "Wood Base": "Slotted hardwood stand included",
      "Photo Requirements": "Clear, well-lit photo sent on WhatsApp for feasibility review"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery estimate.",
    "relatedProductSlugs": [
      "cricket-legend-engraved-desk-plaque",
      "engraved-memories-wooden-keepsake-box"
    ],
    "familyId": "",
    "modelName": "Romantic Engraved Couple Portrait Wood Plaque",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-020",
    "name": "Engraved Cricket Legend Commemorative Desk Plaque",
    "slug": "cricket-legend-engraved-desk-plaque",
    "category": "Photo Frames",
    "categories": [
      "Photo Frames",
      "Personalized Gifts",
      "Desk Essentials"
    ],
    "materialCategory": "wood",
    "material": "Laser-Engraved Hardwood Plaque with Easel or Solid Block Mount",
    "shortDescription": "Inspirational cricket tribute desk plaque featuring detailed portrait engraving, legacy quote, and mini wicket motif.",
    "description": "For the true cricket devotee. This tribute plaque features high-fidelity portrait etching of legendary Indian cricketers, accompanied by iconic quotes such as \"Discipline Turns Talent into Legacy\", authentic signature engraving, and a laser-profiled cricket wicket and ball motif. Available on an artisan artist easel stand or solid grooved base.",
    "price": 549,
    "currency": "INR",
    "dimensions": "Approx. 135 × 135 × 8 mm",
    "laserDetails": "Precision raster portrait engraving on Falcon A1C 10W blue diode laser.",
    "status": "Available to Order",
    "statusNote": "Choose between mini easel stand or block base.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "custom_player",
        "label": "Player Name or Custom Fan Dedication",
        "type": "text",
        "maxLength": 30,
        "placeholder": "e.g. Virat Kohli / Rohit Sharma / Sachin"
      }
    ],
    "variants": [
      {
        "id": "easel_stand",
        "name": "Artist Mini Easel Stand Display",
        "priceOffset": 0,
        "image": "assets/engraved-cricket-legend-desk-plaque.png"
      },
      {
        "id": "block_base",
        "name": "Solid Wood Block Mount Base",
        "priceOffset": 0,
        "image": "assets/engraved-cricket-legacy-plaque.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-cricket-legend-desk-plaque.png",
        "caption": "Cricket Legend Tribute Plaque on Artist Easel Stand",
        "isPrimary": true
      },
      {
        "url": "assets/engraved-cricket-legacy-plaque.png",
        "caption": "Cricket Plaque on Solid Wooden Block Base",
        "isPrimary": false
      }
    ],
    "featured": true,
    "giftSection": "home-desk",
    "tags": [
      "Cricket Tribute",
      "Inspirational Plaque",
      "Desk Decor",
      "Sports Gift"
    ],
    "specifications": {
      "Material": "Select Birch Hardwood Plaque",
      "Mounting Options": "Mini wooden tripod easel or horizontal slotted block",
      "Detail": "Includes signature, quote, and cricket crest engraving"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery estimate.",
    "relatedProductSlugs": [
      "romantic-engraved-couple-portrait-plaque",
      "custom-wooden-desk-nameplate"
    ],
    "familyId": "",
    "modelName": "Engraved Cricket Legend Commemorative Desk Plaque",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-021",
    "name": "Personalised Couple Photo Keychain",
    "slug": "personalised-couple-photo-keychain",
    "category": "Keychains & Tags",
    "categories": [
      "Keychains & Tags",
      "Personalised Gifts"
    ],
    "materialCategory": "wood",
    "material": "[OWNER TO FILL] (3mm Birch Plywood / 3mm MDF)",
    "shortDescription": "Personalised couple photo keychain engraved from your favourite picture. Preview shared on WhatsApp before engraving.",
    "description": "Your photo is converted into an engraving-style artwork on [OWNER TO FILL] material. We share a layout preview on WhatsApp before engraving.",
    "price": 0,
    "currency": "INR",
    "dimensions": "[OWNER TO FILL]",
    "manufacturingDays": 3,
    "status": "draft",
    "publishStatus": "draft",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "photo_note",
        "label": "Photo Upload Instruction (Send photo on WhatsApp after ordering)",
        "placeholder": "e.g. Sending couple photo on WhatsApp",
        "required": false
      },
      {
        "id": "names",
        "label": "Names to Engrave (max 20 chars)",
        "placeholder": "e.g. Aarav & Diya",
        "required": true,
        "maxLength": 20
      },
      {
        "id": "date",
        "label": "Special Date (Optional)",
        "placeholder": "e.g. 14 Feb 2025",
        "required": false
      }
    ],
    "optionGroups": [
      {
        "id": "back_engraving",
        "name": "Back-Side Engraving",
        "type": "radio",
        "required": true,
        "choices": [
          {
            "id": "none",
            "label": "Plain Back",
            "priceOffset": 0
          },
          {
            "id": "back_text",
            "label": "Add Back-Side Engraving ([OWNER TO FILL])",
            "priceOffset": 40
          }
        ]
      }
    ],
    "variants": [
      {
        "id": "standard",
        "name": "Standard Couple Frame",
        "priceOffset": 0,
        "image": ""
      }
    ],
    "images": [],
    "featured": false,
    "tags": [
      "Personalised",
      "Photo Keychain",
      "Couple Gift"
    ],
    "presetRefs": {
      "type": "type_photo_keychain",
      "material": "",
      "size": "size_kc_m",
      "hardware": "hw_split_ring"
    },
    "fieldSources": {
      "category": "auto",
      "dimensions": "auto",
      "manufacturingDays": "auto"
    }
  },
  {
    "id": "GRV-022",
    "name": "Bal Krishna Flute Keychain",
    "slug": "bal-krishna-flute-keychain",
    "category": "Keychains & Tags",
    "categories": [
      "Keychains & Tags"
    ],
    "materialCategory": "wood",
    "material": "[OWNER TO FILL] (3mm Birch Plywood / 3mm MDF)",
    "shortDescription": "Laser-crafted Bal Krishna flute motif keychain with optional name engraving on the back.",
    "description": "Detailed Bal Krishna & flute design laser-engraved and cut in our Nagpur workshop. Optional name engraving on the back.",
    "price": 0,
    "currency": "INR",
    "dimensions": "[OWNER TO FILL]",
    "manufacturingDays": 2,
    "status": "draft",
    "publishStatus": "draft",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "back_name",
        "label": "Optional Name on Back",
        "placeholder": "Leave blank for plain back",
        "required": false,
        "maxLength": 20
      }
    ],
    "optionGroups": [
      {
        "id": "back_engraving",
        "name": "Back-Side Name Engraving",
        "type": "radio",
        "required": true,
        "choices": [
          {
            "id": "none",
            "label": "Plain Back",
            "priceOffset": 0
          },
          {
            "id": "add_name",
            "label": "Add Name on Back ([OWNER TO FILL])",
            "priceOffset": 30
          }
        ]
      }
    ],
    "variants": [
      {
        "id": "standard",
        "name": "Bal Krishna Flute Design",
        "priceOffset": 0,
        "image": ""
      }
    ],
    "images": [],
    "featured": false,
    "tags": [
      "Keychain",
      "Janmashtami",
      "Krishna"
    ],
    "presetRefs": {
      "type": "type_keychain",
      "material": "",
      "size": "size_kc_m",
      "hardware": "hw_split_ring"
    },
    "fieldSources": {
      "category": "auto",
      "dimensions": "auto",
      "manufacturingDays": "auto"
    }
  },
  {
    "id": "GRV-023",
    "name": "Teddy Bear Face Keychain",
    "slug": "teddy-bear-face-keychain",
    "category": "Keychains & Tags",
    "categories": [
      "Keychains & Tags"
    ],
    "materialCategory": "wood",
    "material": "[OWNER TO FILL] (3mm Birch Plywood / 3mm MDF)",
    "shortDescription": "Cute laser-cut Teddy Bear Face keychain with choice of keyring hardware.",
    "description": "Compact laser-cut Teddy Bear Face keychain, smooth-sanded and finished in Nagpur.",
    "price": 0,
    "currency": "INR",
    "dimensions": "[OWNER TO FILL]",
    "manufacturingDays": 2,
    "status": "draft",
    "publishStatus": "draft",
    "isConcept": false,
    "isPersonalizable": false,
    "personalizationFields": [],
    "optionGroups": [
      {
        "id": "hardware",
        "name": "Keyring Hardware",
        "type": "radio",
        "required": true,
        "choices": [
          {
            "id": "split_ring",
            "label": "Split Ring + Chain",
            "priceOffset": 0
          },
          {
            "id": "lobster_clasp",
            "label": "Lobster Clasp ([OWNER TO FILL])",
            "priceOffset": 30
          }
        ]
      }
    ],
    "variants": [
      {
        "id": "standard",
        "name": "Teddy Bear Face",
        "priceOffset": 0,
        "image": ""
      }
    ],
    "images": [],
    "featured": false,
    "tags": [
      "Keychain",
      "Teddy",
      "Cute Gift"
    ],
    "presetRefs": {
      "type": "type_keychain",
      "material": "",
      "size": "size_kc_s",
      "hardware": "hw_lobster_clasp"
    },
    "fieldSources": {
      "category": "auto",
      "dimensions": "auto",
      "manufacturingDays": "auto"
    }
  },
  {
    "id": "GRV-024",
    "name": "Sitting Teddy Bear with Scarf Keychain",
    "slug": "sitting-teddy-bear-with-scarf-keychain",
    "category": "Keychains & Tags",
    "categories": [
      "Keychains & Tags"
    ],
    "materialCategory": "wood",
    "material": "[OWNER TO FILL] (3mm Birch Plywood / 3mm MDF)",
    "shortDescription": "Adorable Sitting Teddy Bear with Scarf keychain, with hardware choice and optional name on the back.",
    "description": "Precision laser-cut Sitting Teddy Bear with Scarf keychain. Choose split ring or lobster clasp and optionally add a name on the back.",
    "price": 0,
    "currency": "INR",
    "dimensions": "[OWNER TO FILL]",
    "manufacturingDays": 2,
    "status": "draft",
    "publishStatus": "draft",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "back_name",
        "label": "Optional Name on Back",
        "placeholder": "Leave blank for plain back",
        "required": false,
        "maxLength": 20
      }
    ],
    "optionGroups": [
      {
        "id": "hardware",
        "name": "Keyring Hardware",
        "type": "radio",
        "required": true,
        "choices": [
          {
            "id": "split_ring",
            "label": "Split Ring + Chain",
            "priceOffset": 0
          },
          {
            "id": "lobster_clasp",
            "label": "Lobster Clasp ([OWNER TO FILL])",
            "priceOffset": 30
          }
        ]
      }
    ],
    "variants": [
      {
        "id": "standard",
        "name": "Sitting Teddy with Scarf",
        "priceOffset": 0,
        "image": ""
      }
    ],
    "images": [],
    "featured": false,
    "tags": [
      "Keychain",
      "Teddy",
      "Gift"
    ],
    "presetRefs": {
      "type": "type_keychain",
      "material": "",
      "size": "size_kc_m",
      "hardware": "hw_lobster_clasp"
    },
    "fieldSources": {
      "category": "auto",
      "dimensions": "auto",
      "manufacturingDays": "auto"
    }
  }
];

window.GRAVORA_CATEGORIES = [
  {
    "id": "all",
    "name": "All Products",
    "count": 24
  },
  {
    "id": "personalized-gifts",
    "name": "Personalised Gifts",
    "description": "Handcrafted keepsakes customized with names, dates & messages.",
    "count": 13
  },
  {
    "id": "keychains-tags",
    "name": "Keychains & Tags",
    "description": "Laser-cut & engraved keychains in wood, leather & metal.",
    "count": 8
  },
  {
    "id": "photo-frames",
    "name": "Photo Frames",
    "description": "High-definition laser photo engravings on timber plaques.",
    "count": 3
  },
  {
    "id": "little-worlds-3d-art",
    "name": "Little Worlds — 3D Art",
    "description": "Intricate multi-layered landscape scenes and spiritual temple models.",
    "count": 0
  },
  {
    "id": "3d-models-diy-kits",
    "name": "3D Models & DIY Kits",
    "description": "Interlocking laser-cut vehicle, animal, and architecture puzzle kits.",
    "count": 5
  },
  {
    "id": "home-decor",
    "name": "Home Decor",
    "description": "Artisanal clocks, wall key holders, jewelry stands and decor accents.",
    "count": 9
  },
  {
    "id": "desk-essentials",
    "name": "Desk Essentials",
    "description": "Executive nameplates, organizers, and phone docks.",
    "count": 6
  },
  {
    "id": "coasters",
    "name": "Coasters",
    "description": "Natural cork and solid walnut drink coaster sets with holders.",
    "count": 2
  },
  {
    "id": "leather-accessories",
    "name": "Leather Accessories",
    "description": "Genuine leather goods customized with laser marking.",
    "count": 1
  },
  {
    "id": "business-corporate-gifts",
    "name": "Corporate Gifting",
    "description": "Café QR stands, metal cards, executive gifts and bulk merchandise.",
    "count": 4
  }
];

window.GRAVORA_FAMILIES = [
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
];

window.GRAVORA_MATERIALS = [
  {
    "id": "all",
    "name": "All Materials"
  },
  {
    "id": "wood",
    "name": "Wood",
    "badge": "Birch / Walnut / Pine",
    "note": "Precision laser-cut & engraved on Falcon A1C 10W."
  },
  {
    "id": "leather",
    "name": "Leather",
    "badge": "Genuine Leather Blanks",
    "note": "Laser-marked leather loops & accessories."
  },
  {
    "id": "stone",
    "name": "Slate / Stone",
    "badge": "Pre-cut Slate",
    "note": "Surface laser-engraved slate coasters."
  },
  {
    "id": "cork",
    "name": "Cork",
    "badge": "Natural High-Density Cork",
    "note": "Eco-friendly cork coaster & bookmark sets."
  },
  {
    "id": "acrylic",
    "name": "Black / Opaque Acrylic",
    "badge": "Compatible Cast Acrylic",
    "note": "Laser surface marked café & display signs."
  },
  {
    "id": "metal",
    "name": "Anodised Aluminium / Coated Metal",
    "badge": "Anodized Aluminium",
    "note": "Surface laser etched (no bare steel deep engraving)."
  }
];

window.GRAVORA_PRESETS = {
  "types": [
    {
      "id": "type_keychain",
      "kind": "type",
      "name": "Keychain (Design)",
      "data": {
        "category": "Keychains & Tags",
        "shortDescription": "A {material} keychain with crisp laser-engraved detailing, {size}, crafted in Nagpur.",
        "description": "Handcrafted {material} keychain featuring precision laser-engraved artwork ({size}). Lightweight, smooth-edged, and finished for everyday carry.",
        "manufacturingDays": 2,
        "tags": [
          "Keychain",
          "Gift"
        ],
        "isPersonalizable": false,
        "personalizationFields": []
      }
    },
    {
      "id": "type_photo_keychain",
      "kind": "type",
      "name": "Photo Keychain (Personalised)",
      "data": {
        "category": "Keychains & Tags",
        "shortDescription": "Personalised {material} photo keychain engraved from your favourite picture ({size}).",
        "description": "Your photo is converted into an engraving-style artwork on {material} ({size}). We share a layout preview on WhatsApp before engraving.",
        "manufacturingDays": 3,
        "tags": [
          "Personalised",
          "Photo Keychain",
          "Gift"
        ],
        "isPersonalizable": true,
        "personalizationFields": [
          {
            "id": "photo_note",
            "label": "Photo Instruction (Send photo on WhatsApp after ordering)",
            "placeholder": "e.g. Will send couple photo on WhatsApp",
            "required": false
          },
          {
            "id": "names",
            "label": "Names to Engrave (max 20 chars)",
            "placeholder": "e.g. Aarav & Diya",
            "required": true,
            "maxLength": 20
          },
          {
            "id": "date",
            "label": "Date (Optional)",
            "placeholder": "e.g. 14 Feb 2025",
            "required": false
          }
        ]
      }
    },
    {
      "id": "type_name_keychain",
      "kind": "type",
      "name": "Name Keychain",
      "data": {
        "category": "Keychains & Tags",
        "shortDescription": "Custom name keychain crafted in {material} ({size}).",
        "description": "Precision laser-cut and engraved name keychain in {material} ({size}), smooth hand-sanded edges.",
        "manufacturingDays": 2,
        "tags": [
          "Personalised",
          "Keychain"
        ],
        "isPersonalizable": true,
        "personalizationFields": [
          {
            "id": "custom_name",
            "label": "Name to Engrave",
            "placeholder": "e.g. Riya",
            "required": true,
            "maxLength": 18
          }
        ]
      }
    },
    {
      "id": "type_nameplate",
      "kind": "type",
      "name": "Desk Nameplate",
      "data": {
        "category": "Desk Essentials",
        "shortDescription": "Executive {material} desk nameplate with custom name & designation ({size}).",
        "description": "Crafted from {material} ({size}), laser-engraved with your name and title for office desks and gifting.",
        "manufacturingDays": 3,
        "tags": [
          "Desk",
          "Personalised",
          "Office"
        ],
        "isPersonalizable": true,
        "personalizationFields": [
          {
            "id": "name_line",
            "label": "Name on Plate",
            "placeholder": "e.g. Dr. Ananya Verma",
            "required": true
          },
          {
            "id": "title_line",
            "label": "Designation / Subtitle (Optional)",
            "placeholder": "e.g. Founder & Architect",
            "required": false
          }
        ]
      }
    },
    {
      "id": "type_coaster_set",
      "kind": "type",
      "name": "Coaster Set (4)",
      "data": {
        "category": "Coasters",
        "shortDescription": "Set of 4 laser-engraved {material} coasters ({size}).",
        "description": "Four matching {material} coasters ({size}) with crisp laser engraving to protect your table in style.",
        "manufacturingDays": 2,
        "tags": [
          "Coasters",
          "Home Decor"
        ],
        "isPersonalizable": false,
        "personalizationFields": []
      }
    },
    {
      "id": "type_photo_plaque",
      "kind": "type",
      "name": "Photo Plaque",
      "data": {
        "category": "Personalised Gifts",
        "shortDescription": "Custom {material} photo & memory plaque ({size}).",
        "description": "Personalised {material} keepsake plaque ({size}) engraved with your photo and message. Preview shared on WhatsApp before production.",
        "manufacturingDays": 3,
        "tags": [
          "Personalised",
          "Photo Plaque",
          "Anniversary"
        ],
        "isPersonalizable": true,
        "personalizationFields": [
          {
            "id": "names",
            "label": "Names / Headline",
            "placeholder": "e.g. Happy Anniversary",
            "required": true
          },
          {
            "id": "message",
            "label": "Custom Message / Date (Optional)",
            "placeholder": "e.g. Forever Together",
            "required": false
          }
        ]
      }
    },
    {
      "id": "type_keepsake_box",
      "kind": "type",
      "name": "Keepsake Box",
      "data": {
        "category": "Personalised Gifts",
        "shortDescription": "Handcrafted {material} memory & keepsake box ({size}).",
        "description": "Laser-engraved {material} keepsake box ({size}) for storing letters, jewellery, and cherished mementos.",
        "manufacturingDays": 4,
        "tags": [
          "Keepsake",
          "Gift"
        ],
        "isPersonalizable": true,
        "personalizationFields": [
          {
            "id": "lid_text",
            "label": "Engraving on Lid",
            "placeholder": "e.g. Our Memories",
            "required": true
          }
        ]
      }
    },
    {
      "id": "type_3d_kit",
      "kind": "type",
      "name": "3D Model Kit",
      "data": {
        "category": "3D Models & DIY Kits",
        "shortDescription": "Interlocking laser-cut {material} 3D model kit ({size}).",
        "description": "Precision laser-cut {material} 3D model ({size}). Available as a Build-It-Yourself DIY kit or Fully Assembled display piece.",
        "manufacturingDays": 3,
        "tags": [
          "3D Model",
          "DIY Kit"
        ],
        "isPersonalizable": false,
        "assemblyConfig": {
          "enabled": true,
          "enableDiy": true,
          "enableAssembled": true,
          "pricingMode": "fixed_charge",
          "assembledCharge": 150,
          "extraPrepDays": 2
        }
      }
    },
    {
      "id": "type_qr_stand",
      "kind": "type",
      "name": "Café QR Stand",
      "data": {
        "category": "Desk Essentials",
        "shortDescription": "Custom {material} QR code & UPI payment stand ({size}).",
        "description": "High-contrast laser-marked {material} tabletop QR stand ({size}) for cafés, boutiques, and reception desks.",
        "manufacturingDays": 2,
        "tags": [
          "QR Stand",
          "Business"
        ],
        "isPersonalizable": true,
        "personalizationFields": [
          {
            "id": "brand_name",
            "label": "Business / Café Name",
            "placeholder": "e.g. Brew & Co.",
            "required": true
          }
        ]
      }
    },
    {
      "id": "type_corporate_bulk",
      "kind": "type",
      "name": "Corporate Bulk Item",
      "data": {
        "category": "Corporate Gifting",
        "shortDescription": "Custom-branded {material} corporate gift ({size}) with logo engraving.",
        "description": "Small-batch corporate gift crafted in {material} ({size}) with crisp vector logo engraving.",
        "manufacturingDays": 4,
        "tags": [
          "Corporate",
          "Bulk"
        ],
        "isPersonalizable": true,
        "personalizationFields": [
          {
            "id": "company_name",
            "label": "Company / Brand Name",
            "placeholder": "e.g. Acme Studio",
            "required": true
          }
        ]
      }
    }
  ],
  "materials": [
    {
      "id": "mat_birch_3mm",
      "kind": "material",
      "name": "3mm Birch Plywood",
      "data": {
        "material": "3mm Natural Birch Plywood",
        "materialCategory": "wood",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "Precision laser cut & engraved on Creality Falcon A1C 10W diode laser."
      }
    },
    {
      "id": "mat_mdf_3mm",
      "kind": "material",
      "name": "3mm MDF",
      "data": {
        "material": "3mm Smooth MDF",
        "materialCategory": "wood",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "Clean laser cut & dark contrast engraving on 3mm MDF."
      }
    },
    {
      "id": "mat_walnut",
      "kind": "material",
      "name": "Walnut",
      "data": {
        "material": "Walnut Finish Timber / Veneer",
        "materialCategory": "wood",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "Warm walnut grain with crisp laser-etched detailing."
      }
    },
    {
      "id": "mat_leather",
      "kind": "material",
      "name": "Genuine Leather",
      "data": {
        "material": "Genuine Leather & Brass Hardware",
        "materialCategory": "leather",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "Deep tonal laser marking on genuine leather."
      }
    },
    {
      "id": "mat_slate",
      "kind": "material",
      "name": "Slate",
      "data": {
        "material": "Natural Black Slate",
        "materialCategory": "slate",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "High-contrast frosted white laser etching on natural slate."
      }
    },
    {
      "id": "mat_cork",
      "kind": "material",
      "name": "Cork",
      "data": {
        "material": "Renewable Natural Cork",
        "materialCategory": "mixed",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "Smooth dark-toned laser engraving on renewable cork."
      }
    },
    {
      "id": "mat_black_acrylic",
      "kind": "material",
      "name": "Black Acrylic",
      "data": {
        "material": "Black / Opaque Acrylic (surface engraved)",
        "materialCategory": "acrylic",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "Crisp surface-engraved contrast marking on opaque acrylic."
      }
    },
    {
      "id": "mat_metal",
      "kind": "material",
      "name": "Anodised Aluminium",
      "data": {
        "material": "Anodised Aluminium / Coated Metal (surface marking)",
        "materialCategory": "metal",
        "costPerCm2": 0.0,
        "costNote": "[OWNER TO FILL]",
        "laserDetails": "Permanent high-contrast surface marking on coated metal."
      }
    }
  ],
  "sizes": [
    {
      "id": "size_kc_s",
      "kind": "size",
      "name": "Keychain S (4–5 cm)",
      "data": {
        "dimensions": "[OWNER TO FILL] (approx. 4–5 cm)",
        "areaCm2": 20,
        "laserMinutes": 4
      }
    },
    {
      "id": "size_kc_m",
      "kind": "size",
      "name": "Keychain M (5–8 cm)",
      "data": {
        "dimensions": "[OWNER TO FILL] (approx. 5–8 cm)",
        "areaCm2": 35,
        "laserMinutes": 6
      }
    },
    {
      "id": "size_coaster_9",
      "kind": "size",
      "name": "Coaster 9 cm",
      "data": {
        "dimensions": "90 mm diameter",
        "areaCm2": 64,
        "laserMinutes": 8
      }
    },
    {
      "id": "size_nameplate_20x6",
      "kind": "size",
      "name": "Nameplate 20 × 6 cm",
      "data": {
        "dimensions": "200 × 60 mm (Made in multiple panels if >150 mm)",
        "areaCm2": 120,
        "laserMinutes": 12
      }
    },
    {
      "id": "size_plaque_15x15",
      "kind": "size",
      "name": "Plaque 15 × 15 cm",
      "data": {
        "dimensions": "150 × 150 mm",
        "areaCm2": 225,
        "laserMinutes": 18
      }
    }
  ],
  "hardware": [
    {
      "id": "hw_split_ring",
      "kind": "hardware",
      "name": "Split ring + chain (base)",
      "data": {
        "optionGroup": {
          "id": "hardware",
          "name": "Keyring Hardware",
          "type": "radio",
          "required": true,
          "choices": [
            {
              "id": "split_ring",
              "label": "Split Ring + Chain",
              "priceOffset": 0
            }
          ]
        }
      }
    },
    {
      "id": "hw_lobster_clasp",
      "kind": "hardware",
      "name": "Lobster clasp (+₹30 placeholder)",
      "data": {
        "optionGroup": {
          "id": "hardware",
          "name": "Keyring Hardware",
          "type": "radio",
          "required": true,
          "choices": [
            {
              "id": "split_ring",
              "label": "Split Ring + Chain",
              "priceOffset": 0
            },
            {
              "id": "lobster_clasp",
              "label": "Lobster Clasp",
              "priceOffset": 30
            }
          ]
        }
      }
    },
    {
      "id": "hw_gift_box",
      "kind": "hardware",
      "name": "Gift box add-on (+₹50 placeholder)",
      "data": {
        "optionGroup": {
          "id": "gift_box",
          "name": "Gift Packaging",
          "type": "checkbox",
          "required": false,
          "choices": [
            {
              "id": "gift_box_addon",
              "label": "Handcrafted Gift Box",
              "priceOffset": 50
            }
          ]
        }
      }
    }
  ]
};

window.GRAVORA_PRODUCTS = [
  {
    "id": "GRV-001",
    "name": "3D Wooden Vintage Roadster Car Model Kit",
    "slug": "3d-wooden-vintage-roadster-kit",
    "category": "3D Models & DIY Kits",
    "categories": [
      "3D Models & DIY Kits"
    ],
    "materialCategory": "wood",
    "material": "Precision Laser-Cut Birch Plywood (3mm)",
    "shortDescription": "Interlocking laser-cut wooden roadster car puzzle kit with rotating wheels and vintage convertible contours.",
    "description": "Bring vintage automotive elegance to your desk with this intricate 3D laser-cut roadster convertible. Designed with precision snap-fit joinery, this model requires no glue for assembly. Engineered for our Falcon A1C 10W laser cutter, every contour, spoke wheel, and chassis slat is rendered with clean charred-edge accents that celebrate authentic woodworking.",
    "price": 1200,
    "currency": "INR",
    "dimensions": "Approx. 145 × 62 × 55 mm (Fully Assembled)",
    "laserDetails": "Precision cut on Creality Falcon A1C 10W Diode Laser within 150×150 mm working panels. 3mm premium birch plywood.",
    "status": "Available to Order",
    "statusNote": "Available to Order — Precision laser-cut on Falcon A1C; dispatches in 1–2 business days.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "license_plate",
        "label": "Custom License Plate / Initials",
        "type": "text",
        "maxLength": 10,
        "placeholder": "e.g. MH31-RV",
        "helpText": "Laser-engraved onto the front/rear bumper plate"
      }
    ],
    "variants": [
      {
        "id": "natural_birch",
        "name": "Natural Birch Finish",
        "priceOffset": 0,
        "image": "assets/wooden-vintage-roadster.png"
      },
      {
        "id": "walnut_stain",
        "name": "Walnut Stain Accent",
        "priceOffset": 50,
        "image": "assets/wooden-vintage-roadster.png"
      }
    ],
    "images": [
      {
        "url": "assets/wooden-vintage-roadster.png",
        "caption": "3D Wooden Roadster Car Assembled Model",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "under-499",
    "tags": [
      "3D Model",
      "DIY Kit",
      "Desk Decor",
      "Gifts Under ₹499",
      "Falcon A1C Compatible"
    ],
    "specifications": {
      "Material": "Grade-A Birch Plywood (3mm)",
      "Assembly": "Interlocking friction-fit slots (Glue optional)",
      "Pieces": "48 Precision Laser-Cut Components",
      "Estimated Assembly Time": "30–45 Minutes",
      "Finish": "Natural Sanded Wood with Laser-Charred Accents",
      "Origin": "Handcrafted & Laser-Cut in India by Gravora"
    },
    "deliveryInfo": "Enter PIN code and send order request to confirm preparation timeline and delivery charges.",
    "relatedProductSlugs": [
      "3d-wooden-motorcycle-kit",
      "3d-wooden-dinosaur-kit",
      "3d-wooden-stag-sculpture"
    ],
    "familyId": "vehicles",
    "modelName": "Vintage Roadster",
    "assemblyConfig": {
      "enabled": true,
      "enableDiy": true,
      "enableAssembled": true,
      "pricingMode": "fixed_charge",
      "diyPrice": 1200,
      "assembledCharge": 250,
      "assembledPrice": 1450,
      "diyImage": "assets/wooden-vintage-roadster.png",
      "assembledImage": "assets/wooden-vintage-roadster.png",
      "pieces": 48,
      "duration": "30–45 mins",
      "difficulty": "Easy–Medium",
      "glueRequired": false,
      "toolsRequired": "None (Snap-fit)",
      "tutorialUrl": "",
      "extraPrepDays": 1,
      "packagingDimensions": "180 × 180 × 25 mm"
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-002",
    "name": "3D Wooden Classic Motorcycle Model Kit",
    "slug": "3d-wooden-motorcycle-kit",
    "category": "3D Models & DIY Kits",
    "categories": [
      "3D Models & DIY Kits"
    ],
    "materialCategory": "wood",
    "material": "Precision Laser-Cut Birch Plywood (3mm)",
    "shortDescription": "Interlocking 3D retro roadster motorcycle model with finned cylinder engine, spoked wheels, and kickstand.",
    "description": "A tribute to iconic cafe racers and retro cruisers. This interlocking wooden motorcycle model features an intricately layered cooling fin engine block, curved teardrop fuel tank, spoked tires, and a functioning kickstand. Precision cut with our 10W blue diode laser for clean assembly and timeless shelf presence.",
    "price": 500,
    "currency": "INR",
    "dimensions": "Approx. 140 × 48 × 78 mm (Fully Assembled)",
    "laserDetails": "Precision cut on Creality Falcon A1C 10W Diode Laser within 150×150 mm panels.",
    "status": "Available to Order",
    "statusNote": "Available to Order — Precision laser-cut on Falcon A1C; dispatches in 1–2 business days.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "tank_engraving",
        "label": "Custom Tank Name / Number",
        "type": "text",
        "maxLength": 12,
        "placeholder": "e.g. RAHUL 07",
        "helpText": "Engraved on both sides of the wooden fuel tank"
      }
    ],
    "variants": [
      {
        "id": "natural_birch",
        "name": "Natural Birch Finish",
        "priceOffset": 0,
        "image": "assets/wooden-classic-motorcycle.png"
      }
    ],
    "images": [
      {
        "url": "assets/wooden-classic-motorcycle.png",
        "caption": "3D Classic Wooden Motorcycle Model",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "under-499",
    "tags": [
      "3D Model",
      "DIY Kit",
      "Biker Gift",
      "Gifts Under ₹499",
      "Desk Decor"
    ],
    "specifications": {
      "Material": "Grade-A Birch Plywood (3mm)",
      "Assembly": "Interlocking Laser-Cut Slices",
      "Pieces": "42 Parts",
      "Assembly Level": "Intermediate DIY",
      "Origin": "Crafted in India by Gravora"
    },
    "deliveryInfo": "Enter PIN code and send order request to confirm preparation timeline and delivery charges.",
    "relatedProductSlugs": [
      "3d-wooden-vintage-roadster-kit",
      "3d-wooden-stag-sculpture",
      "custom-wooden-desk-nameplate"
    ],
    "familyId": "vehicles",
    "modelName": "Classic Motorcycle",
    "assemblyConfig": {
      "enabled": true,
      "enableDiy": true,
      "enableAssembled": true,
      "pricingMode": "fixed_charge",
      "diyPrice": 500,
      "assembledCharge": 120,
      "assembledPrice": 620,
      "diyImage": "assets/wooden-classic-motorcycle.png",
      "assembledImage": "assets/wooden-classic-motorcycle.png",
      "pieces": 36,
      "duration": "25–40 mins",
      "difficulty": "Easy",
      "glueRequired": false,
      "toolsRequired": "None (Snap-fit)",
      "tutorialUrl": "",
      "extraPrepDays": 1,
      "packagingDimensions": "180 × 180 × 25 mm"
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-003",
    "name": "3D Wooden T-Rex Dinosaur Skeleton Model Kit",
    "slug": "3d-wooden-dinosaur-kit",
    "category": "3D Models & DIY Kits",
    "categories": [
      "3D Models & DIY Kits",
      "Little Worlds — 3D Art",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "Laser-Cut Birch Plywood (3mm)",
    "shortDescription": "Fierce Tyrannosaurus Rex wooden skeletal sculpture with interlocking rib cage and articulated posture.",
    "description": "A prehistoric marvel captured in natural birchwood. This 3D T-Rex puzzle kit slots together like an anatomical museum exhibit, showing the spinal column, serrated jaw, rib structure, and muscular leg proportions. Delightful to assemble for kids, teens, and collectors alike.",
    "price": 499,
    "currency": "INR",
    "dimensions": "Approx. 150 × 60 × 120 mm",
    "laserDetails": "Crafted with Creality Falcon A1C 10W diode laser. Individual bone segments precision nested within 150×150 mm bounds.",
    "status": "Available to Order",
    "statusNote": "Available to Order — Precision laser-cut on Falcon A1C; dispatches in 1–2 business days.",
    "isConcept": false,
    "isPersonalizable": false,
    "variants": [
      {
        "id": "natural_birch",
        "name": "Natural Pale Birch",
        "priceOffset": 0,
        "image": "assets/wooden-dinosaur-skeleton.png"
      }
    ],
    "images": [
      {
        "url": "assets/wooden-dinosaur-skeleton.png",
        "caption": "3D Wooden T-Rex Dinosaur Skeleton Assembly",
        "isPrimary": true
      }
    ],
    "featured": false,
    "giftSection": "under-499",
    "tags": [
      "3D Model",
      "DIY Puzzle",
      "Dinosaur",
      "Gifts Under ₹499"
    ],
    "specifications": {
      "Material": "3mm Birch Plywood",
      "Assembly": "Friction-fit skeletal ribs & vertebrae",
      "Pieces": "34 Parts",
      "Finish": "Smooth laser cut edges"
    },
    "deliveryInfo": "Enter PIN code to verify courier feasibility.",
    "relatedProductSlugs": [
      "3d-wooden-stag-sculpture",
      "3d-wooden-vintage-roadster-kit"
    ],
    "familyId": "dinosaurs",
    "modelName": "T-Rex Skeleton",
    "assemblyConfig": {
      "enabled": true,
      "enableDiy": true,
      "enableAssembled": true,
      "pricingMode": "fixed_charge",
      "diyPrice": 499,
      "assembledCharge": 150,
      "assembledPrice": 649,
      "diyImage": "assets/wooden-dinosaur-skeleton.png",
      "assembledImage": "assets/wooden-dinosaur-skeleton.png",
      "pieces": 42,
      "duration": "30–45 mins",
      "difficulty": "Medium",
      "glueRequired": false,
      "toolsRequired": "None (Snap-fit)",
      "tutorialUrl": "",
      "extraPrepDays": 1,
      "packagingDimensions": "180 × 180 × 25 mm"
    },
    "optionGroups": [],
    "manufacturingDays": 1,
    "publishStatus": "published"
  },
  {
    "id": "GRV-004",
    "name": "3D Wooden Majestic Stag / Deer Sculpture Kit",
    "slug": "3d-wooden-stag-sculpture",
    "category": "3D Models & DIY Kits",
    "categories": [
      "3D Models & DIY Kits",
      "Home Decor",
      "Little Worlds — 3D Art"
    ],
    "materialCategory": "wood",
    "material": "Natural Birch Plywood (3mm)",
    "shortDescription": "Graceful multi-piece interlocking deer figurine with sweeping branch antlers for modern tabletop decor.",
    "description": "Grace and quiet strength embodied in organic timber. This interlocking stag figurine features multi-tiered branch antlers and contoured rib joints that snap together cleanly. Beautiful as a standalone mantle accent, desk companion, or mindful weekend build project.",
    "price": 449,
    "currency": "INR",
    "dimensions": "Approx. 135 × 55 × 148 mm",
    "laserDetails": "Precision cut on Creality Falcon A1C 10W laser cutter from select birch blanks.",
    "status": "Available to Order",
    "statusNote": "Available to Order — Precision laser-cut on Falcon A1C; dispatches in 1–2 business days.",
    "isConcept": false,
    "isPersonalizable": false,
    "variants": [
      {
        "id": "natural_birch",
        "name": "Natural Birch",
        "priceOffset": 0,
        "image": "assets/wooden-majestic-stag.png"
      }
    ],
    "images": [
      {
        "url": "assets/wooden-majestic-stag.png",
        "caption": "3D Wooden Majestic Stag Standing Figurine",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "under-499",
    "tags": [
      "Home Decor",
      "Wildlife",
      "DIY Kit",
      "Gifts Under ₹499"
    ],
    "specifications": {
      "Material": "Birch Plywood (3mm)",
      "Assembly": "Slot-and-tab interlocking",
      "Finish": "Natural Sanded Birch"
    },
    "deliveryInfo": "Enter PIN code and send order request on WhatsApp.",
    "relatedProductSlugs": [
      "3d-wooden-dinosaur-kit",
      "laser-cut-wooden-mountain-clock"
    ],
    "familyId": "animals",
    "modelName": "Majestic Stag",
    "assemblyConfig": {
      "enabled": true,
      "enableDiy": true,
      "enableAssembled": true,
      "pricingMode": "fixed_charge",
      "diyPrice": 449,
      "assembledCharge": 130,
      "assembledPrice": 579,
      "diyImage": "assets/wooden-majestic-stag.png",
      "assembledImage": "assets/wooden-majestic-stag.png",
      "pieces": 32,
      "duration": "20–35 mins",
      "difficulty": "Easy",
      "glueRequired": false,
      "toolsRequired": "None (Snap-fit)",
      "tutorialUrl": "",
      "extraPrepDays": 1,
      "packagingDimensions": "180 × 180 × 25 mm"
    },
    "optionGroups": [],
    "manufacturingDays": 1,
    "publishStatus": "published"
  },
  {
    "id": "GRV-005",
    "name": "Intricate Miniature Wooden Temple / Mandir Model",
    "slug": "intricate-wooden-mandir-model",
    "category": "Little Worlds — 3D Art",
    "categories": [
      "Little Worlds — 3D Art",
      "3D Models & DIY Kits",
      "Home Decor",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "Multi-Layer Architectural Birch Plywood & MDF",
    "shortDescription": "Masterpiece architectural wooden temple featuring intricate jali carvings, pillars, shikhara spire, and ceremonial flag.",
    "description": "A sacred architectural marvel miniaturized with reverence and laser craftsmanship. Gravora's Miniature Wooden Temple features tiered shikhara roofs, sanctum archways, engraved Om details, and carved balustrades. Available in North Indian Shikhara, Traditional Mandap, and South Indian Gopuram architectural designs.",
    "price": 899,
    "currency": "INR",
    "dimensions": "Approx. 145 × 140 × 150 mm (Compact Falcon A1C envelope)",
    "laserDetails": "Multi-layer modular cut on Falcon A1C 10W laser cutter. Assembled in tiered stages.",
    "status": "Available to Order",
    "statusNote": "Handcrafted and laser-cut upon order confirmation. 3–5 days crafting time.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "family_name",
        "label": "Custom Dedication / Family Name",
        "type": "text",
        "maxLength": 35,
        "placeholder": "e.g. Shanti Niwas Mandir / Sharma Family",
        "helpText": "Engraved cleanly on the entrance plinth or back panel"
      }
    ],
    "variants": [
      {
        "id": "om_shikhara",
        "name": "North Indian Shikhara with Om",
        "priceOffset": 0,
        "image": "assets/intricate-wooden-mandir-om-detail.png"
      },
      {
        "id": "traditional_mandap",
        "name": "Pillared Sanctum Mandap",
        "priceOffset": 100,
        "image": "assets/laser-cut-wooden-temple-model.png"
      },
      {
        "id": "gopuram_temple",
        "name": "South Indian Tiered Gopuram",
        "priceOffset": 600,
        "image": "assets/laser-cut-wooden-temple-model-display.png"
      }
    ],
    "images": [
      {
        "url": "assets/intricate-wooden-mandir-om-detail.png",
        "caption": "North Indian Shikhara Wooden Temple with Om",
        "isPrimary": true
      },
      {
        "url": "assets/laser-cut-wooden-temple-model.png",
        "caption": "Traditional Pillared Mandap Wooden Temple Model",
        "isPrimary": false
      },
      {
        "url": "assets/laser-cut-wooden-temple-model-display.png",
        "caption": "Majestic Gopuram Tiered Architectural Wooden Model",
        "isPrimary": false
      }
    ],
    "featured": true,
    "giftSection": "premium",
    "tags": [
      "Mandir",
      "Spiritual",
      "Architectural Model",
      "Home Decor",
      "Premium Gifts"
    ],
    "specifications": {
      "Material": "Fine Birchwood & High-Density Fiberboard",
      "Architecture": "Traditional Indian Vastu-inspired temple styles",
      "Finish": "Natural Warm Grain with Contrasting Laser Edges",
      "Assembly": "Shipped fully assembled or DIY kit upon request"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery availability.",
    "relatedProductSlugs": [
      "rustic-wooden-home-key-holder",
      "custom-wooden-desk-nameplate"
    ],
    "familyId": "architecture",
    "modelName": "Miniature Mandir",
    "assemblyConfig": {
      "enabled": true,
      "enableDiy": true,
      "enableAssembled": true,
      "pricingMode": "fixed_charge",
      "diyPrice": 899,
      "assembledCharge": 250,
      "assembledPrice": 1149,
      "diyImage": "assets/intricate-wooden-mandir-om-detail.png",
      "assembledImage": "assets/laser-cut-wooden-temple-model.png",
      "pieces": 54,
      "duration": "45–60 mins",
      "difficulty": "Medium",
      "glueRequired": false,
      "toolsRequired": "Optional wood glue",
      "tutorialUrl": "",
      "extraPrepDays": 2,
      "packagingDimensions": "200 × 200 × 35 mm"
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-006",
    "name": "Custom Engraved Wooden Desk Nameplate",
    "slug": "custom-wooden-desk-nameplate",
    "category": "Desk Essentials",
    "categories": [
      "Desk Essentials",
      "Personalized Gifts",
      "Business & Corporate Gifts"
    ],
    "materialCategory": "wood",
    "material": "Premium Walnut Hardwood & Birchwood Veneer",
    "shortDescription": "Executive desktop nameplate personalized with your name, job title, and optional 3D layered mountain scenery.",
    "description": "Elevate your workspace with a customized executive nameplate crafted from genuine walnut and fine birchwood. Choose between our signature 3D Layered Mountain landscape featuring pine trees and wildlife silhouette, or sleek minimalist typographic walnut styles. Deep laser engraved for crisp contrast.",
    "price": 449,
    "currency": "INR",
    "dimensions": "Approx. 210 × 60 × 45 mm (Made in multiple panels)",
    "laserDetails": "Deep engraved and precision cut with Creality Falcon A1C 10W blue diode laser.",
    "status": "Available to Order",
    "statusNote": "Personalized and dispatched within 2–4 working days.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "person_name",
        "label": "Full Name",
        "type": "text",
        "maxLength": 25,
        "placeholder": "e.g. Rahul Tembhare",
        "helpText": "Primary engraved heading"
      },
      {
        "id": "person_title",
        "label": "Title / Designation",
        "type": "text",
        "maxLength": 30,
        "placeholder": "e.g. IoT Engineer / Founder",
        "helpText": "Secondary text under the name"
      }
    ],
    "variants": [
      {
        "id": "mountain_3d",
        "name": "3D Layered Mountain & Deer",
        "priceOffset": 150,
        "image": "assets/layered-wooden-mountain-nameplate.png"
      },
      {
        "id": "walnut_minimal",
        "name": "Solid Walnut Executive",
        "priceOffset": 0,
        "image": "assets/aarav-designer-walnut-nameplate.png"
      },
      {
        "id": "two_tone_beveled",
        "name": "Two-Tone Walnut & Inlaid Birch",
        "priceOffset": 50,
        "image": "assets/elegant-engraved-wooden-desk-nameplate.png"
      }
    ],
    "images": [
      {
        "url": "assets/layered-wooden-mountain-nameplate.png",
        "caption": "3D Layered Mountain & Deer Desk Nameplate",
        "isPrimary": true
      },
      {
        "url": "assets/aarav-designer-walnut-nameplate.png",
        "caption": "Minimalist Solid Walnut Carved Nameplate",
        "isPrimary": false
      },
      {
        "url": "assets/elegant-engraved-wooden-desk-nameplate.png",
        "caption": "Two-Tone Executive Nameplate with Inlaid Birch Face",
        "isPrimary": false
      }
    ],
    "featured": true,
    "giftSection": "personalized",
    "tags": [
      "Desk Nameplate",
      "Office Decor",
      "Corporate Gifting",
      "Gifts Under ₹499",
      "Personalized"
    ],
    "specifications": {
      "Wood Types": "American Walnut & Baltic Birch",
      "Engraving Depth": "0.8mm crisp laser relief",
      "Finish": "Hand-rubbed natural matte wax-oil finish"
    },
    "deliveryInfo": "Enter PIN code to confirm preparation and transit timeline.",
    "relatedProductSlugs": [
      "wooden-desk-organizer-phone-stand",
      "engraved-black-metal-card",
      "laser-cut-wooden-mountain-clock"
    ],
    "familyId": "",
    "modelName": "Custom Engraved Wooden Desk Nameplate",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-007",
    "name": "Laser-Cut Wooden Desk Organizer & Phone Caddy",
    "slug": "wooden-desk-organizer-phone-stand",
    "category": "Desk Essentials",
    "categories": [
      "Desk Essentials",
      "Home Decor",
      "Business & Corporate Gifts"
    ],
    "materialCategory": "wood",
    "material": "Interlocking Baltic Birch Plywood (3mm / 4mm)",
    "shortDescription": "Dual-function workstation caddy combining an ergonomic smartphone stand with a partitioned pen & stationery cup.",
    "description": "Clear desktop clutter with a thoughtfully designed organizer. Featuring a precision angled smartphone dock with charging cable pass-through, paired with an integrated stationery cup that easily holds 8+ pens, markers, and sticky notes. Precision cut with finger-joint reinforcement and your choice of decorative laser-engraved motifs.",
    "price": 599,
    "currency": "INR",
    "dimensions": "Approx. 150 × 100 × 90 mm (Falcon A1C compatible footprint)",
    "laserDetails": "Falcon A1C 10W diode laser cut with finger-joint assembly tabs and decorative surface engraving.",
    "status": "Available to Order",
    "statusNote": "Made to order with personalized engraving if requested.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "custom_brand",
        "label": "Custom Name / Logo on Stand",
        "type": "text",
        "maxLength": 20,
        "placeholder": "e.g. GRAVORA / Your Name",
        "helpText": "Engraved directly on the phone rest"
      }
    ],
    "variants": [
      {
        "id": "mountain_motif",
        "name": "Mountain & Pines Landscape",
        "priceOffset": 0,
        "image": "assets/engraved-birchwood-desk-organizer.png"
      },
      {
        "id": "geometric_lines",
        "name": "Geometric Diamond Lattice",
        "priceOffset": 0,
        "image": "assets/products/crops/phone-stand-geometric.png"
      },
      {
        "id": "honeycomb_grid",
        "name": "Honeycomb Hex Pattern",
        "priceOffset": 0,
        "image": "assets/products/crops/phone-stand-honeycomb.png"
      },
      {
        "id": "mandala_corner",
        "name": "Mandala Floral Corner",
        "priceOffset": 0,
        "image": "assets/products/crops/phone-stand-mandala.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-birchwood-desk-organizer.png",
        "caption": "Desk Caddy with Phone Dock & Sticky Note Tray",
        "isPrimary": true
      },
      {
        "url": "assets/products/crops/phone-stand-geometric.png",
        "caption": "Geometric Diamond Lattice Variant",
        "isPrimary": false
      },
      {
        "url": "assets/products/crops/phone-stand-honeycomb.png",
        "caption": "Honeycomb Hex Grid Variant",
        "isPrimary": false
      },
      {
        "url": "assets/products/crops/phone-stand-mandala.png",
        "caption": "Mandala Floral Corner Variant",
        "isPrimary": false
      }
    ],
    "featured": true,
    "giftSection": "home-desk",
    "tags": [
      "Desk Caddy",
      "Phone Stand",
      "Stationery Organizer",
      "Office Essentials"
    ],
    "specifications": {
      "Material": "Grade-A Birch Plywood",
      "Phone Slot Width": "85mm (Compatible with all modern smartphones & cases)",
      "Cable Port": "Bottom notch for unobstructed charging cable access",
      "Finish": "Natural Smooth Sanded"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery estimate.",
    "relatedProductSlugs": [
      "custom-wooden-desk-nameplate",
      "laser-cut-wooden-mountain-clock"
    ],
    "familyId": "",
    "modelName": "Laser-Cut Wooden Desk Organizer & Phone Caddy",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-008",
    "name": "Custom Acrylic & Wood Café QR Code Menu Stand",
    "slug": "qr-code-display-stand",
    "category": "Business & Corporate Gifts",
    "categories": [
      "Business & Corporate Gifts",
      "Desk Essentials"
    ],
    "materialCategory": "acrylic",
    "material": "Matte Black Acrylic / Birchwood with Wood Base",
    "shortDescription": "Premium QR code table display for cafes, restaurants, boutiques, and contactless menus.",
    "description": "Elevate your counter or dining tables with a bespoke QR code stand. Engineered for commercial durability and scan reliability. Available in our ultra-modern Matte Black Black / Opaque Acrylic (surface engraved) tent stand or organic Birchwood tabletop format with coffee cup motifs. High-contrast laser marking ensures reliable optical camera scanning.",
    "price": 399,
    "currency": "INR",
    "dimensions": "Approx. 120 × 85 mm (Tabletop Display)",
    "laserDetails": "High-resolution vector surface marking on Falcon A1C 10W laser (acrylic surface mark / wood engrave).",
    "status": "Available to Order",
    "statusNote": "Customized with your actual QR code URL or payment/menu link.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "business_name",
        "label": "Business / Café Name",
        "type": "text",
        "maxLength": 30,
        "placeholder": "e.g. Café Gravora",
        "helpText": "Engraved above the QR code"
      },
      {
        "id": "qr_destination",
        "label": "Menu / Instagram / Website URL",
        "type": "text",
        "maxLength": 150,
        "placeholder": "https://yourwebsite.com/menu",
        "helpText": "We generate the scannable vector QR code for you"
      },
      {
        "id": "cta_text",
        "label": "Call to Action Subtitle",
        "type": "text",
        "maxLength": 20,
        "placeholder": "e.g. SCAN MENU / SCAN HERE / PAY HERE"
      }
    ],
    "variants": [
      {
        "id": "black_acrylic",
        "name": "Matte Black Acrylic Tent Stand",
        "priceOffset": 50,
        "image": "assets/gravora-thank-you-display-stand.png"
      },
      {
        "id": "birch_wood_stand",
        "name": "Birchwood Stand with Slot Base",
        "priceOffset": 0,
        "image": "assets/products/crops/qr-stand-birch-1.png"
      }
    ],
    "images": [
      {
        "url": "assets/gravora-thank-you-display-stand.png",
        "caption": "Matte Black Acrylic QR Display Stand",
        "isPrimary": true
      },
      {
        "url": "assets/products/crops/qr-stand-birch-1.png",
        "caption": "Birchwood Tabletop QR Menu Display",
        "isPrimary": false
      }
    ],
    "featured": false,
    "giftSection": "under-499",
    "tags": [
      "QR Stand",
      "Café Decor",
      "Restaurant Menu",
      "Business Branding",
      "Gifts Under ₹499"
    ],
    "specifications": {
      "Material Options": "Cast Matte Black Acrylic (3mm) or Fine Birch Plywood",
      "QR Readability": "Verified with iOS & Android camera scanners",
      "Stability": "Weighted self-standing base"
    },
    "deliveryInfo": "Bulk discounts available for 5+ units. Enquire via WhatsApp.",
    "relatedProductSlugs": [
      "engraved-black-metal-card",
      "artisan-engraved-wooden-coasters"
    ],
    "familyId": "",
    "modelName": "Custom Acrylic & Wood Café QR Code Menu Stand",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-009",
    "name": "Engraved Gravora Black Metal Identification Card",
    "slug": "engraved-black-metal-card",
    "category": "Business & Corporate Gifts",
    "categories": [
      "Business & Corporate Gifts",
      "Keychains & Tags"
    ],
    "materialCategory": "metal",
    "material": "Anodized Matte Black Coated Aluminium Blank",
    "shortDescription": "Laser-marked brushed black metal visiting card or equipment tag with pristine metallic silver contrast.",
    "description": "Leave an unforgettable impression with an ultra-sleek anodized black aluminium card. Our blue diode laser vaporizes the black surface anodization to reveal crisp, shimmering silver substrate typography and logos underneath. Waterproof, unbendable in normal use, and distinctly luxurious.",
    "price": 249,
    "currency": "INR",
    "dimensions": "86 × 54 × 0.45 mm (Standard Credit Card Size)",
    "laserDetails": "Precision surface ablation on Falcon A1C 10W blue diode laser. Does not pierce bare steel.",
    "status": "Available to Order",
    "statusNote": "Crafted on high-purity anodized aluminium blanks.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "card_name",
        "label": "Name & Designation",
        "type": "text",
        "maxLength": 40,
        "placeholder": "e.g. Rahul Tembhare | Founder"
      },
      {
        "id": "contact_details",
        "label": "Contact / Social / URL",
        "type": "text",
        "maxLength": 50,
        "placeholder": "e.g. +91 8767655387 | gravora.in"
      }
    ],
    "variants": [
      {
        "id": "black_anodized",
        "name": "Brushed Matte Black Aluminium",
        "priceOffset": 0,
        "image": "assets/engraved-gravora-black-metal-card.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-gravora-black-metal-card.png",
        "caption": "Engraved Anodized Black Metal Card with Silver Relief",
        "isPrimary": true
      }
    ],
    "featured": false,
    "giftSection": "under-299",
    "tags": [
      "Metal Card",
      "Executive Tag",
      "Business Gifting",
      "Gifts Under ₹299"
    ],
    "specifications": {
      "Material": "Aviation-grade Anodized Aluminium (0.45mm)",
      "Corners": "Smooth rounded safety radii",
      "Weight": "Approx. 8.5 grams"
    },
    "deliveryInfo": "Enter PIN code to check shipping.",
    "relatedProductSlugs": [
      "qr-code-display-stand",
      "mountain-leather-loop-keychain"
    ],
    "familyId": "",
    "modelName": "Engraved Gravora Black Metal Identification Card",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-010",
    "name": "Engraved Mountain Landscape & Leather Loop Keychain",
    "slug": "mountain-leather-loop-keychain",
    "category": "Keychains & Tags",
    "categories": [
      "Keychains & Tags",
      "Leather Accessories",
      "Personalized Gifts"
    ],
    "materialCategory": "leather",
    "material": "Genuine Leather Loop + Natural Hardwood Disc + Brass Stud",
    "shortDescription": "Handcrafted keychain marrying rich full-grain leather with a laser-engraved alpine mountain wooden medallion.",
    "description": "Designed for the wanderer at heart. This tactile keychain pairs a premium supple leather strap folded with a solid antique brass screw rivet, securing a circular hardwood medallion laser-etched with majestic snow-capped peaks, pine forests, soaring birds, and radiant sun.",
    "price": 199,
    "currency": "INR",
    "dimensions": "Approx. 95 × 38 mm total length (Medallion 38mm dia)",
    "laserDetails": "Deep relief engraving on hardwood disc; leather blank laser edge-finished.",
    "status": "Available to Order",
    "statusNote": "Crafted and packaged in Gravora paper sleeve.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "reverse_text",
        "label": "Back Engraving (Name / Phone)",
        "type": "text",
        "maxLength": 15,
        "placeholder": "e.g. Rahul / +91...",
        "helpText": "Engraved on the reverse side of the wooden disc"
      }
    ],
    "variants": [
      {
        "id": "mountain_brass",
        "name": "Alpine Mountain with Brass Ring",
        "priceOffset": 0,
        "image": "assets/engraved-mountain-landscape-keychain.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-mountain-landscape-keychain.png",
        "caption": "Leather Loop & Wood Mountain Landscape Keychain",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "under-299",
    "tags": [
      "Keychain",
      "Leather",
      "Mountain Art",
      "Gifts Under ₹299",
      "Personalized Gifts"
    ],
    "specifications": {
      "Materials": "Top-grain leather strap + Birch/Walnut medallion",
      "Hardware": "Antique brass tone heavy-duty keyring & stud rivet",
      "Durability": "Treated with water-resistant beeswax finish"
    },
    "deliveryInfo": "Enter PIN code for delivery estimate.",
    "relatedProductSlugs": [
      "personalized-walnut-initial-keychain",
      "personalized-pet-keychain-tag"
    ],
    "familyId": "",
    "modelName": "Engraved Mountain Landscape & Leather Loop Keychain",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-011",
    "name": "Personalized Walnut Initial Monogram Keychain",
    "slug": "personalized-walnut-initial-keychain",
    "category": "Keychains & Tags",
    "categories": [
      "Keychains & Tags",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "Solid American Walnut Hardwood & Stainless Steel Ring",
    "shortDescription": "Understated solid walnut rounded rectangular keychain with custom laser-carved serif initials.",
    "description": "A clean, tactile daily companion. Precision milled and hand-beveled from solid walnut timber, each piece reveals rich chocolate grain tones. Customized with your chosen serif initials, wedding monograms, or initials on front with a phone number or date on back.",
    "price": 149,
    "currency": "INR",
    "dimensions": "60 × 26 × 5 mm",
    "laserDetails": "Deep laser relief cut and engraved on Creality Falcon A1C 10W laser.",
    "status": "Available to Order",
    "statusNote": "Personalized and dispatched within 2 working days.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "monogram_initials",
        "label": "Initials / Monogram",
        "type": "text",
        "maxLength": 4,
        "placeholder": "e.g. A.K. / RT",
        "helpText": "Engraved in elegant serif typography"
      },
      {
        "id": "back_message",
        "label": "Back Side Text (Optional)",
        "type": "text",
        "maxLength": 18,
        "placeholder": "e.g. 25.11.2026 / Drive Safe"
      }
    ],
    "variants": [
      {
        "id": "walnut_natural",
        "name": "Rich American Walnut",
        "priceOffset": 0,
        "image": "assets/engraved-walnut-keychain-on-linen.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-walnut-keychain-on-linen.png",
        "caption": "Solid Walnut Initial Monogram Keychain",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "under-299",
    "tags": [
      "Keychain",
      "Walnut Wood",
      "Monogram",
      "Gifts Under ₹299",
      "Personalized"
    ],
    "specifications": {
      "Material": "Solid American Walnut (5mm thickness)",
      "Ring": "Brushed stainless steel split keyring",
      "Edges": "Smooth rounded comfort bevel"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery.",
    "relatedProductSlugs": [
      "mountain-leather-loop-keychain",
      "personalized-pet-keychain-tag"
    ],
    "familyId": "",
    "modelName": "Personalized Walnut Initial Monogram Keychain",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-012",
    "name": "Personalized Puppy Pet Keychain with Buddy Tag",
    "slug": "personalized-pet-keychain-tag",
    "category": "Keychains & Tags",
    "categories": [
      "Keychains & Tags",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "Laser-Cut Hardwood Silhouette + Engraved Wood Tag",
    "shortDescription": "Charming dual-charm keychain featuring a laser-cut happy puppy figure paired with an engraved personalized name tag.",
    "description": "Celebrate your four-legged best friend! This dual-charm wooden keychain combines an adorable laser-profiled puppy silhouette with an independent rectangular wood tag engraved with your pet's name and a heart or paw emblem. A heartfelt gift for dog lovers and pet parents.",
    "price": 179,
    "currency": "INR",
    "dimensions": "Puppy charm: 45 × 38 mm; Name tag: 42 × 16 mm",
    "laserDetails": "Contour cutting and micro-engraving on 10W blue diode laser.",
    "status": "Available to Order",
    "statusNote": "Personalized with your pet's name.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "pet_name",
        "label": "Pet's Name",
        "type": "text",
        "maxLength": 12,
        "placeholder": "e.g. Buddy / Leo / Bella",
        "helpText": "Engraved on the tag with a heart motif"
      },
      {
        "id": "reverse_phone",
        "label": "Phone Number on Reverse (Optional)",
        "type": "text",
        "maxLength": 15,
        "placeholder": "e.g. +91 9876543210"
      }
    ],
    "variants": [
      {
        "id": "dog_puppy",
        "name": "Golden Pup with Buddy Tag",
        "priceOffset": 0,
        "image": "assets/personalized-puppy-keychain-buddy-tag.png"
      }
    ],
    "images": [
      {
        "url": "assets/personalized-puppy-keychain-buddy-tag.png",
        "caption": "Puppy Silhouette Charm with Buddy Tag",
        "isPrimary": true
      }
    ],
    "featured": false,
    "giftSection": "under-299",
    "tags": [
      "Pet Keychain",
      "Dog Lover",
      "Personalized",
      "Gifts Under ₹299"
    ],
    "specifications": {
      "Material": "Laser-cut Birch & Cherry wood",
      "Hardware": "Dual jump rings & sturdy flat keyring",
      "Finish": "Polished wood finish"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery estimate.",
    "relatedProductSlugs": [
      "mountain-leather-loop-keychain",
      "personalized-walnut-initial-keychain"
    ],
    "familyId": "",
    "modelName": "Personalized Puppy Pet Keychain with Buddy Tag",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-013",
    "name": "Premium Gravora Cork Coaster & Bookmark Gift Set",
    "slug": "cork-coaster-bookmark-gift-set",
    "category": "Coasters",
    "categories": [
      "Coasters",
      "Personalized Gifts",
      "Home Decor"
    ],
    "materialCategory": "cork",
    "material": "High-Density Natural Cork with Cotton Tassel & Wood Bead",
    "shortDescription": "Gift-boxed set of 4 round botanical laser-engraved cork coasters paired with a matching tassel bookmark.",
    "description": "Eco-conscious warmth meets laser precision. Crafted from renewable, absorbent fine-grain natural cork, this set includes four circular coasters engraved with delicate olive branch foliage and double borders, paired with a matching cork reading bookmark finished with a braided cream tassel and natural wood bead. Presented in Gravora's signature kraft gift packaging.",
    "price": 399,
    "currency": "INR",
    "dimensions": "Coasters: 95mm dia × 4mm; Bookmark: 140 × 40 × 2mm",
    "laserDetails": "Gentle surface engraving and contour cut on Falcon A1C 10W laser.",
    "status": "Available to Order",
    "statusNote": "Includes Gravora branded gift box.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "custom_initial",
        "label": "Custom Initial on Bookmark (Optional)",
        "type": "text",
        "maxLength": 2,
        "placeholder": "e.g. R",
        "helpText": "Engraved on top of the bookmark"
      }
    ],
    "variants": [
      {
        "id": "botanical_set",
        "name": "Botanical Foliage Set of 4 + Bookmark",
        "priceOffset": 0,
        "image": "assets/gravora-cork-coaster-bookmark-set.png"
      },
      {
        "id": "coasters_only",
        "name": "Set of 4 Coasters Only (-₹50)",
        "priceOffset": -50,
        "image": "assets/gravora-cork-coaster-bookmark-set.png"
      }
    ],
    "images": [
      {
        "url": "assets/gravora-cork-coaster-bookmark-set.png",
        "caption": "Gravora Cork Coasters & Bookmark Set in Gift Box",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "under-499",
    "tags": [
      "Cork Coasters",
      "Bookmark",
      "Eco Friendly",
      "Gift Set",
      "Gifts Under ₹499"
    ],
    "specifications": {
      "Material": "100% Biodegradable Natural High-Density Cork",
      "Set Includes": "4 Round Coasters + 1 Tasselled Bookmark + Gravora Kraft Box",
      "Water Resistance": "Naturally water-repellent & heat insulating"
    },
    "deliveryInfo": "Enter PIN code to confirm preparation and transit.",
    "relatedProductSlugs": [
      "artisan-engraved-wooden-coasters",
      "engraved-memories-wooden-keepsake-box"
    ],
    "familyId": "",
    "modelName": "Premium Gravora Cork Coaster & Bookmark Gift Set",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-014",
    "name": "Artisan Engraved Wooden Coaster Set (Set of 4)",
    "slug": "artisan-engraved-wooden-coasters",
    "category": "Coasters",
    "categories": [
      "Coasters",
      "Home Decor",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "Solid Walnut / Mango Wood with Fitted Caddy",
    "shortDescription": "Set of 4 solid wood drink coasters with custom laser engravings, accompanied by a matching handcrafted wooden stand.",
    "description": "Protect your tabletops in artisanal style. These solid hardwood coasters feature deep, richly detailed laser engravings and come paired with their own dedicated wood holding tray. Select from our Sacred Mandala & Nature collection, Personalized Monogram set, or Minimalist Gravora branding.",
    "price": 499,
    "currency": "INR",
    "dimensions": "Coasters: 90 × 90 × 8 mm; Caddy: 105 × 105 × 40 mm",
    "laserDetails": "Deep relief engraving on Falcon A1C 10W laser cutter with sealed matte finish.",
    "status": "Available to Order",
    "statusNote": "Includes 4 coasters and 1 wooden storage caddy.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "custom_family_name",
        "label": "Custom Monogram Initial & Name",
        "type": "text",
        "maxLength": 20,
        "placeholder": "e.g. R - RAHUL",
        "helpText": "For the Monogram & Botanical variant"
      }
    ],
    "variants": [
      {
        "id": "mandala_nature",
        "name": "Sacred Mandala, Sakura & Mountain Set (Round)",
        "priceOffset": 0,
        "image": "assets/engraved-wooden-coaster-set.png"
      },
      {
        "id": "monogram_walnut",
        "name": "Monogram & Botanical Walnut Set (Square)",
        "priceOffset": 100,
        "image": "assets/engraved-coasters.png"
      },
      {
        "id": "gravora_branded",
        "name": "Gravora Signature Walnut Set (Square)",
        "priceOffset": 100,
        "image": "assets/walnut-coaster-set-engraved-branding.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-wooden-coaster-set.png",
        "caption": "Round Wooden Coasters with Mandala & Nature Engravings",
        "isPrimary": true
      },
      {
        "url": "assets/engraved-coasters.png",
        "caption": "Square Walnut Personalized Monogram Coasters with Caddy",
        "isPrimary": false
      },
      {
        "url": "assets/walnut-coaster-set-engraved-branding.png",
        "caption": "Walnut Coasters with Gravora Signature Laser Brand",
        "isPrimary": false
      }
    ],
    "featured": true,
    "giftSection": "under-499",
    "tags": [
      "Wooden Coasters",
      "Mandala Art",
      "Table Decor",
      "Personalized",
      "Gifts Under ₹499"
    ],
    "specifications": {
      "Material": "Natural Seasoned Hardwood (Walnut / Sheesham / Birch)",
      "Base": "Non-scratch felt bumper pads pre-fitted",
      "Finish": "Water-resistant natural oil seal"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery charges.",
    "relatedProductSlugs": [
      "cork-coaster-bookmark-gift-set",
      "wooden-desk-organizer-phone-stand"
    ],
    "familyId": "",
    "modelName": "Artisan engraved-wooden-coaster-set of 4 with Holder",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-015",
    "name": "Laser-Cut Wooden Mountain & Forest Desk Clock",
    "slug": "laser-cut-wooden-mountain-clock",
    "category": "Home Decor",
    "categories": [
      "Home Decor",
      "Desk Essentials",
      "Little Worlds — 3D Art"
    ],
    "materialCategory": "wood",
    "material": "Layered Birch & Walnut Plywood with Silent Quartz Movement",
    "shortDescription": "Contemporary circular wooden desk clock with multi-layered silhouette of pine forests, mountain ridges, and river.",
    "description": "Keep time with nature's stillness. This desktop clock features a multi-tiered cut-out relief capturing alpine mountains, lakeside waters, and evergreens against a subtle recessed sun aperture. Equipped with a whisper-quiet sweep quartz movement and angled timber stand for tabletop display.",
    "price": 899,
    "currency": "INR",
    "dimensions": "142 mm Diameter × 35 mm Depth (Fits Falcon A1C 150×150 mm bed)",
    "laserDetails": "Layered cutting and index marks on Creality Falcon A1C 10W laser cutter.",
    "status": "Available to Order",
    "statusNote": "Crafted in 2–4 business days with battery-operated quartz movement.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "clock_dedication",
        "label": "Back Engraving / Dedication",
        "type": "text",
        "maxLength": 35,
        "placeholder": "e.g. Time spent with you is a gift",
        "helpText": "Engraved cleanly on the reverse stand"
      }
    ],
    "variants": [
      {
        "id": "mountain_dawn",
        "name": "Alpine Sunrise Natural Wood",
        "priceOffset": 0,
        "image": "assets/laser-cut-wooden-mountain-clock.png"
      }
    ],
    "images": [
      {
        "url": "assets/laser-cut-wooden-mountain-clock.png",
        "caption": "Multi-Layer Wooden Mountain Desk Clock on Stand",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "home-desk",
    "tags": [
      "Desk Clock",
      "Mountain Art",
      "Home Decor",
      "Layered Wood",
      "Handcrafted"
    ],
    "specifications": {
      "Movement": "Silent Sweep Quartz (Requires 1x AA battery, not included due to shipping restrictions)",
      "Materials": "Layered 3mm & 4mm Birch and Walnut Plywood",
      "Diameter": "142 mm",
      "Hands": "Matte black metal hour, minute, and second sweep"
    },
    "deliveryInfo": "Enter PIN code to confirm preparation and delivery.",
    "relatedProductSlugs": [
      "custom-wooden-desk-nameplate",
      "rustic-wooden-home-key-holder"
    ],
    "familyId": "",
    "modelName": "Laser-Cut Wooden Mountain & Forest Desk Clock",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-016",
    "name": "Rustic Wooden HOME Wall Key Holder",
    "slug": "rustic-wooden-home-key-holder",
    "category": "Home Decor",
    "categories": [
      "Home Decor",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "Natural Birch Plywood with Antique Brass Metal Hooks",
    "shortDescription": "Warm house-silhouette wooden wall key rack with botanical leaf engravings and sturdy metal hooks.",
    "description": "Never misplace your keys again. Shaped as a welcoming cottage with chimney silhouette and window cut-out, this wall-mounted organizer is engraved with \"HOME\", delicate olive branches, and fitted with 4 antique brass-plated metal hooks. Pre-slotted on reverse for easy wall hanging.",
    "price": 499,
    "currency": "INR",
    "dimensions": "Approx. 210 × 125 × 25 mm (Made in multiple panels)",
    "laserDetails": "Falcon A1C laser contour cutting and surface engraving.",
    "status": "Available to Order",
    "statusNote": "Complete with mounting hardware.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "custom_family",
        "label": "Custom Family Name (Replaces HOME)",
        "type": "text",
        "maxLength": 18,
        "placeholder": "e.g. THE TEMBHARES / THE SHARMAS",
        "helpText": "Optional custom engraving"
      }
    ],
    "variants": [
      {
        "id": "home_cottage",
        "name": "Sweet Home Cottage (4 Metal Hooks)",
        "priceOffset": 0,
        "image": "assets/rustic-wooden-home-key-holder.png"
      },
      {
        "id": "cabin_pines",
        "name": "Cabin & Mountain Pines (3 Metal Hooks)",
        "priceOffset": 0,
        "image": "assets/products/crops/key-holder-cabin.png"
      },
      {
        "id": "alpine_sunrise",
        "name": "Alpine Sunrise & Cottage (3 Metal Hooks)",
        "priceOffset": 0,
        "image": "assets/products/crops/key-holder-alpine.png"
      }
    ],
    "images": [
      {
        "url": "assets/rustic-wooden-home-key-holder.png",
        "caption": "Sweet Home Cottage Wooden Key Holder with 4 Hooks",
        "isPrimary": true
      },
      {
        "url": "assets/products/crops/key-holder-cabin.png",
        "caption": "Cabin in the Pines Wall Key Holder",
        "isPrimary": false
      },
      {
        "url": "assets/products/crops/key-holder-alpine.png",
        "caption": "Alpine Sunrise Cottage Wall Key Holder",
        "isPrimary": false
      }
    ],
    "featured": true,
    "giftSection": "home-desk",
    "tags": [
      "Key Holder",
      "Wall Decor",
      "Home Accent",
      "Housewarming Gift",
      "Gifts Under ₹499"
    ],
    "specifications": {
      "Material": "6mm Solid Laminated Birchwood Core",
      "Hooks": "4 Heavy-duty zinc alloy hooks in antique brass finish",
      "Mounting": "Keyhole brackets installed on back"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery estimate.",
    "relatedProductSlugs": [
      "engraved-memories-wooden-keepsake-box",
      "laser-cut-wooden-mountain-clock"
    ],
    "familyId": "",
    "modelName": "Rustic Wooden HOME Wall Key Holder",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-017",
    "name": "Tabletop Laser-Cut Wooden Jewelry & Earring Organizer",
    "slug": "wooden-earring-jewelry-organizer",
    "category": "Home Decor",
    "categories": [
      "Home Decor",
      "Desk Essentials",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "Laser-Cut Birch Plywood with Stable Base Stands",
    "shortDescription": "Graceful tabletop jewelry display stand with dedicated earring holes, hanging bar slots, and botanical branch detail.",
    "description": "Keep your favorite earrings, studs, hoops, and dangles beautifully displayed and tangle-free. Crafted with an arched crown engraved with botanical sprigs, this organizer features 40+ precision drilled stud holes and 2 elongated hanging slots for hoops and bracelets. Slots into twin stable base feet in seconds.",
    "price": 349,
    "currency": "INR",
    "dimensions": "Approx. 150 × 130 × 50 mm (Falcon A1C bed optimized)",
    "laserDetails": "Precision array hole cutting and botanical engraving on 10W blue diode laser.",
    "status": "Available to Order",
    "statusNote": "Flat-packs safely for shipping.",
    "isConcept": false,
    "isPersonalizable": false,
    "variants": [
      {
        "id": "arched_botanical",
        "name": "Arched Botanical Crown Stand",
        "priceOffset": 0,
        "image": "assets/products/crops/jewelry-stand-1.png"
      },
      {
        "id": "curved_leaf",
        "name": "Curved Leaf Deluxe Stand",
        "priceOffset": 0,
        "image": "assets/products/crops/jewelry-stand-2.png"
      }
    ],
    "images": [
      {
        "url": "assets/products/crops/jewelry-stand-1.png",
        "caption": "Arched Tabletop Earring Organizer Stand",
        "isPrimary": true
      },
      {
        "url": "assets/products/crops/jewelry-stand-2.png",
        "caption": "Curved Botanical Jewelry Display Stand",
        "isPrimary": false
      }
    ],
    "featured": false,
    "giftSection": "under-499",
    "tags": [
      "Jewelry Stand",
      "Earring Organizer",
      "Dresser Decor",
      "Gifts Under ₹499"
    ],
    "specifications": {
      "Material": "3.2mm Smooth Baltic Birch Plywood",
      "Capacity": "Holds up to 20 pairs of studs and 10+ dangling earrings",
      "Assembly": "Tool-free slot into dual foot supports"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery.",
    "relatedProductSlugs": [
      "engraved-memories-wooden-keepsake-box",
      "rustic-wooden-home-key-holder"
    ],
    "familyId": "",
    "modelName": "Tabletop Laser-Cut Wooden Jewelry & Earring Organizer",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 1,
    "publishStatus": "published"
  },
  {
    "id": "GRV-018",
    "name": "Engraved Memories Wooden Keepsake Box",
    "slug": "engraved-memories-wooden-keepsake-box",
    "category": "Personalized Gifts",
    "categories": [
      "Personalized Gifts",
      "Home Decor",
      "Photo Frames"
    ],
    "materialCategory": "wood",
    "material": "Natural Pine / Birch Timber with Antique Brass Latch & Hinges",
    "shortDescription": "Heirloom wooden treasure box with engraved floral corner flourishes, starbursts, and \"MEMORIES\" lid inscription.",
    "description": "A timeless sanctuary for your most treasured photographs, letters, souvenirs, jewelry, and tokens. Constructed with interlocking box joint corners and fitted with a classic antique brass flip latch. Personalize with couple names, anniversary dates, or custom family crest.",
    "price": 699,
    "currency": "INR",
    "dimensions": "Approx. 150 × 110 × 65 mm (Within Falcon A1C 150×150 mm envelope)",
    "laserDetails": "Detailed vector engraving on solid timber lid with Creality Falcon A1C 10W laser.",
    "status": "Available to Order",
    "statusNote": "Personalized upon request.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "box_lid_text",
        "label": "Custom Lid Engraving (Replaces MEMORIES)",
        "type": "text",
        "maxLength": 25,
        "placeholder": "e.g. Rahul & Priya / Our Story"
      },
      {
        "id": "special_date",
        "label": "Date / Year (Optional)",
        "type": "text",
        "maxLength": 15,
        "placeholder": "e.g. Est. 2024"
      }
    ],
    "variants": [
      {
        "id": "memories_floral",
        "name": "Classic Floral Memories Box",
        "priceOffset": 0,
        "image": "assets/engraved-memories-wooden-keepsake-box.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-memories-wooden-keepsake-box.png",
        "caption": "Engraved Memories Keepsake Box with Brass Clasp",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "personalized",
    "tags": [
      "Keepsake Box",
      "Memory Box",
      "Wedding Gift",
      "Anniversary Gift",
      "Personalized"
    ],
    "specifications": {
      "Material": "Sustainable Pine & Birch Timber",
      "Hardware": "Antique brass swing clasp & hidden back hinges",
      "Joinery": "Finger-jointed reinforced corners"
    },
    "deliveryInfo": "Enter PIN code to confirm preparation and delivery.",
    "relatedProductSlugs": [
      "romantic-engraved-couple-portrait-plaque",
      "cork-coaster-bookmark-gift-set"
    ],
    "familyId": "",
    "modelName": "Engraved Memories Wooden Keepsake Box",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-019",
    "name": "Romantic Engraved Couple Portrait Wood Plaque",
    "slug": "romantic-engraved-couple-portrait-plaque",
    "category": "Photo Frames",
    "categories": [
      "Photo Frames",
      "Personalized Gifts"
    ],
    "materialCategory": "wood",
    "material": "High-Resolution Laser-Etched Birch Plaque on Solid Oak Base",
    "shortDescription": "Turn your favorite couple or family photograph into a timeless, tactile laser-engraved wooden artwork.",
    "description": "Transform your beloved digital memories into a lasting tangible keepsake. Using sophisticated photo-dithering algorithms calibrated for our Creality Falcon A1C 10W diode laser, your photo is etched with nuanced shadows, hair texture, and cloth highlights onto fine-grain birchwood. Mounted securely into a slotted hardwood desk pedestal.",
    "price": 649,
    "currency": "INR",
    "dimensions": "Approx. 150 × 120 × 12 mm (Plaque 145×115 mm on slotted base)",
    "laserDetails": "Atkinson / Jarvis photo dithering etched at 300 DPI on 10W blue diode laser.",
    "status": "Available to Order",
    "statusNote": "Requires customer photo sent via WhatsApp after order request.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "names_inscribed",
        "label": "Names to Inscribe at Bottom",
        "type": "text",
        "maxLength": 30,
        "placeholder": "e.g. Rahul & Priya / Amit & Neha"
      },
      {
        "id": "photo_note",
        "label": "Photo Sending Note",
        "type": "info",
        "placeholder": "Please send your high-resolution photo directly in the WhatsApp chat after submitting your order request!"
      }
    ],
    "variants": [
      {
        "id": "oak_base_mount",
        "name": "Plaque with Solid Wood Pedestal Base",
        "priceOffset": 0,
        "image": "assets/romantic-engraved-couple-portrait-plaque.png"
      }
    ],
    "images": [
      {
        "url": "assets/romantic-engraved-couple-portrait-plaque.png",
        "caption": "Engraved Couple Portrait Wood Plaque on Base",
        "isPrimary": true
      }
    ],
    "featured": true,
    "giftSection": "personalized",
    "tags": [
      "Photo Engraving",
      "Couple Portrait",
      "Anniversary Gift",
      "Personalized Gifts",
      "Photo Frame"
    ],
    "specifications": {
      "Resolution": "Up to 300 DPI high-definition laser dithering",
      "Wood Base": "Slotted hardwood stand included",
      "Photo Requirements": "Clear, well-lit photo sent on WhatsApp for feasibility review"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery estimate.",
    "relatedProductSlugs": [
      "cricket-legend-engraved-desk-plaque",
      "engraved-memories-wooden-keepsake-box"
    ],
    "familyId": "",
    "modelName": "Romantic Engraved Couple Portrait Wood Plaque",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-020",
    "name": "Engraved Cricket Legend Commemorative Desk Plaque",
    "slug": "cricket-legend-engraved-desk-plaque",
    "category": "Photo Frames",
    "categories": [
      "Photo Frames",
      "Personalized Gifts",
      "Desk Essentials"
    ],
    "materialCategory": "wood",
    "material": "Laser-Engraved Hardwood Plaque with Easel or Solid Block Mount",
    "shortDescription": "Inspirational cricket tribute desk plaque featuring detailed portrait engraving, legacy quote, and mini wicket motif.",
    "description": "For the true cricket devotee. This tribute plaque features high-fidelity portrait etching of legendary Indian cricketers, accompanied by iconic quotes such as \"Discipline Turns Talent into Legacy\", authentic signature engraving, and a laser-profiled cricket wicket and ball motif. Available on an artisan artist easel stand or solid grooved base.",
    "price": 549,
    "currency": "INR",
    "dimensions": "Approx. 135 × 135 × 8 mm",
    "laserDetails": "Precision raster portrait engraving on Falcon A1C 10W blue diode laser.",
    "status": "Available to Order",
    "statusNote": "Choose between mini easel stand or block base.",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "custom_player",
        "label": "Player Name or Custom Fan Dedication",
        "type": "text",
        "maxLength": 30,
        "placeholder": "e.g. Virat Kohli / Rohit Sharma / Sachin"
      }
    ],
    "variants": [
      {
        "id": "easel_stand",
        "name": "Artist Mini Easel Stand Display",
        "priceOffset": 0,
        "image": "assets/engraved-cricket-legend-desk-plaque.png"
      },
      {
        "id": "block_base",
        "name": "Solid Wood Block Mount Base",
        "priceOffset": 0,
        "image": "assets/engraved-cricket-legacy-plaque.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-cricket-legend-desk-plaque.png",
        "caption": "Cricket Legend Tribute Plaque on Artist Easel Stand",
        "isPrimary": true
      },
      {
        "url": "assets/engraved-cricket-legacy-plaque.png",
        "caption": "Cricket Plaque on Solid Wooden Block Base",
        "isPrimary": false
      }
    ],
    "featured": true,
    "giftSection": "home-desk",
    "tags": [
      "Cricket Tribute",
      "Inspirational Plaque",
      "Desk Decor",
      "Sports Gift"
    ],
    "specifications": {
      "Material": "Select Birch Hardwood Plaque",
      "Mounting Options": "Mini wooden tripod easel or horizontal slotted block",
      "Detail": "Includes signature, quote, and cricket crest engraving"
    },
    "deliveryInfo": "Enter PIN code to confirm delivery estimate.",
    "relatedProductSlugs": [
      "romantic-engraved-couple-portrait-plaque",
      "custom-wooden-desk-nameplate"
    ],
    "familyId": "",
    "modelName": "Engraved Cricket Legend Commemorative Desk Plaque",
    "assemblyConfig": {
      "enabled": false
    },
    "optionGroups": [],
    "manufacturingDays": 2,
    "publishStatus": "published"
  },
  {
    "id": "GRV-021",
    "name": "Personalised Couple Photo Keychain",
    "slug": "personalised-couple-photo-keychain",
    "category": "Keychains & Tags",
    "categories": [
      "Keychains & Tags",
      "Personalised Gifts"
    ],
    "materialCategory": "wood",
    "material": "[OWNER TO FILL] (3mm Birch Plywood / 3mm MDF)",
    "shortDescription": "Personalised couple photo keychain engraved from your favourite picture. Preview shared on WhatsApp before engraving.",
    "description": "Your photo is converted into an engraving-style artwork on [OWNER TO FILL] material. We share a layout preview on WhatsApp before engraving.",
    "price": 0,
    "currency": "INR",
    "dimensions": "[OWNER TO FILL]",
    "manufacturingDays": 3,
    "status": "draft",
    "publishStatus": "draft",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "photo_note",
        "label": "Photo Upload Instruction (Send photo on WhatsApp after ordering)",
        "placeholder": "e.g. Sending couple photo on WhatsApp",
        "required": false
      },
      {
        "id": "names",
        "label": "Names to Engrave (max 20 chars)",
        "placeholder": "e.g. Aarav & Diya",
        "required": true,
        "maxLength": 20
      },
      {
        "id": "date",
        "label": "Special Date (Optional)",
        "placeholder": "e.g. 14 Feb 2025",
        "required": false
      }
    ],
    "optionGroups": [
      {
        "id": "back_engraving",
        "name": "Back-Side Engraving",
        "type": "radio",
        "required": true,
        "choices": [
          {
            "id": "none",
            "label": "Plain Back",
            "priceOffset": 0
          },
          {
            "id": "back_text",
            "label": "Add Back-Side Engraving ([OWNER TO FILL])",
            "priceOffset": 40
          }
        ]
      }
    ],
    "variants": [
      {
        "id": "standard",
        "name": "Standard Couple Frame",
        "priceOffset": 0,
        "image": "assets/engraved-walnut-keychain-on-linen.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-walnut-keychain-on-linen.png",
        "caption": "Placeholder render — upload final photo in Admin",
        "isPrimary": true
      }
    ],
    "featured": false,
    "tags": [
      "Personalised",
      "Photo Keychain",
      "Couple Gift"
    ],
    "presetRefs": {
      "type": "type_photo_keychain",
      "material": "",
      "size": "size_kc_m",
      "hardware": "hw_split_ring"
    },
    "fieldSources": {
      "category": "auto",
      "dimensions": "auto",
      "manufacturingDays": "auto"
    }
  },
  {
    "id": "GRV-022",
    "name": "Bal Krishna Flute Keychain",
    "slug": "bal-krishna-flute-keychain",
    "category": "Keychains & Tags",
    "categories": [
      "Keychains & Tags"
    ],
    "materialCategory": "wood",
    "material": "[OWNER TO FILL] (3mm Birch Plywood / 3mm MDF)",
    "shortDescription": "Laser-crafted Bal Krishna flute motif keychain with optional name engraving on the back.",
    "description": "Detailed Bal Krishna & flute design laser-engraved and cut in our Nagpur workshop. Optional name engraving on the back.",
    "price": 0,
    "currency": "INR",
    "dimensions": "[OWNER TO FILL]",
    "manufacturingDays": 2,
    "status": "draft",
    "publishStatus": "draft",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "back_name",
        "label": "Optional Name on Back",
        "placeholder": "Leave blank for plain back",
        "required": false,
        "maxLength": 20
      }
    ],
    "optionGroups": [
      {
        "id": "back_engraving",
        "name": "Back-Side Name Engraving",
        "type": "radio",
        "required": true,
        "choices": [
          {
            "id": "none",
            "label": "Plain Back",
            "priceOffset": 0
          },
          {
            "id": "add_name",
            "label": "Add Name on Back ([OWNER TO FILL])",
            "priceOffset": 30
          }
        ]
      }
    ],
    "variants": [
      {
        "id": "standard",
        "name": "Bal Krishna Flute Design",
        "priceOffset": 0,
        "image": "assets/engraved-walnut-keychain-on-linen.png"
      }
    ],
    "images": [
      {
        "url": "assets/engraved-walnut-keychain-on-linen.png",
        "caption": "Placeholder render — upload final photo in Admin",
        "isPrimary": true
      }
    ],
    "featured": false,
    "tags": [
      "Keychain",
      "Janmashtami",
      "Krishna"
    ],
    "presetRefs": {
      "type": "type_keychain",
      "material": "",
      "size": "size_kc_m",
      "hardware": "hw_split_ring"
    },
    "fieldSources": {
      "category": "auto",
      "dimensions": "auto",
      "manufacturingDays": "auto"
    }
  },
  {
    "id": "GRV-023",
    "name": "Teddy Bear Face Keychain",
    "slug": "teddy-bear-face-keychain",
    "category": "Keychains & Tags",
    "categories": [
      "Keychains & Tags"
    ],
    "materialCategory": "wood",
    "material": "[OWNER TO FILL] (3mm Birch Plywood / 3mm MDF)",
    "shortDescription": "Cute laser-cut Teddy Bear Face keychain with choice of keyring hardware.",
    "description": "Compact laser-cut Teddy Bear Face keychain, smooth-sanded and finished in Nagpur.",
    "price": 0,
    "currency": "INR",
    "dimensions": "[OWNER TO FILL]",
    "manufacturingDays": 2,
    "status": "draft",
    "publishStatus": "draft",
    "isConcept": false,
    "isPersonalizable": false,
    "personalizationFields": [],
    "optionGroups": [
      {
        "id": "hardware",
        "name": "Keyring Hardware",
        "type": "radio",
        "required": true,
        "choices": [
          {
            "id": "split_ring",
            "label": "Split Ring + Chain",
            "priceOffset": 0
          },
          {
            "id": "lobster_clasp",
            "label": "Lobster Clasp ([OWNER TO FILL])",
            "priceOffset": 30
          }
        ]
      }
    ],
    "variants": [
      {
        "id": "standard",
        "name": "Teddy Bear Face",
        "priceOffset": 0,
        "image": "assets/personalized-puppy-keychain-buddy-tag.png"
      }
    ],
    "images": [
      {
        "url": "assets/personalized-puppy-keychain-buddy-tag.png",
        "caption": "Placeholder render — upload final photo in Admin",
        "isPrimary": true
      }
    ],
    "featured": false,
    "tags": [
      "Keychain",
      "Teddy",
      "Cute Gift"
    ],
    "presetRefs": {
      "type": "type_keychain",
      "material": "",
      "size": "size_kc_s",
      "hardware": "hw_lobster_clasp"
    },
    "fieldSources": {
      "category": "auto",
      "dimensions": "auto",
      "manufacturingDays": "auto"
    }
  },
  {
    "id": "GRV-024",
    "name": "Sitting Teddy Bear with Scarf Keychain",
    "slug": "sitting-teddy-bear-with-scarf-keychain",
    "category": "Keychains & Tags",
    "categories": [
      "Keychains & Tags"
    ],
    "materialCategory": "wood",
    "material": "[OWNER TO FILL] (3mm Birch Plywood / 3mm MDF)",
    "shortDescription": "Adorable Sitting Teddy Bear with Scarf keychain, with hardware choice and optional name on the back.",
    "description": "Precision laser-cut Sitting Teddy Bear with Scarf keychain. Choose split ring or lobster clasp and optionally add a name on the back.",
    "price": 0,
    "currency": "INR",
    "dimensions": "[OWNER TO FILL]",
    "manufacturingDays": 2,
    "status": "draft",
    "publishStatus": "draft",
    "isConcept": false,
    "isPersonalizable": true,
    "personalizationFields": [
      {
        "id": "back_name",
        "label": "Optional Name on Back",
        "placeholder": "Leave blank for plain back",
        "required": false,
        "maxLength": 20
      }
    ],
    "optionGroups": [
      {
        "id": "hardware",
        "name": "Keyring Hardware",
        "type": "radio",
        "required": true,
        "choices": [
          {
            "id": "split_ring",
            "label": "Split Ring + Chain",
            "priceOffset": 0
          },
          {
            "id": "lobster_clasp",
            "label": "Lobster Clasp ([OWNER TO FILL])",
            "priceOffset": 30
          }
        ]
      }
    ],
    "variants": [
      {
        "id": "standard",
        "name": "Sitting Teddy with Scarf",
        "priceOffset": 0,
        "image": "assets/personalized-puppy-keychain-buddy-tag.png"
      }
    ],
    "images": [
      {
        "url": "assets/personalized-puppy-keychain-buddy-tag.png",
        "caption": "Placeholder render — upload final photo in Admin",
        "isPrimary": true
      }
    ],
    "featured": false,
    "tags": [
      "Keychain",
      "Teddy",
      "Gift"
    ],
    "presetRefs": {
      "type": "type_keychain",
      "material": "",
      "size": "size_kc_m",
      "hardware": "hw_lobster_clasp"
    },
    "fieldSources": {
      "category": "auto",
      "dimensions": "auto",
      "manufacturingDays": "auto"
    }
  }
];

window.GRAVORA_LEGACY_IMAGE_MAP = {
  "Aarav Designer Walnut Nameplate.png": "aarav-designer-walnut-nameplate.png",
  "Artisanal Laser-Cut Wood Collection-3.png": "artisanal-laser-cut-wood-collection.png",
  "Elegant Engraved Wooden Desk Nameplate.png": "elegant-engraved-wooden-desk-nameplate.png",
  "Engraved Birchwood Desk Organizer Stand-1.png": "engraved-birchwood-desk-organizer.png",
  "Engraved Coasters.png": "engraved-coasters.png",
  "Engraved Cricket Legacy Plaque.png": "engraved-cricket-legacy-plaque.png",
  "Engraved Cricket Legend Desk Plaque.png": "engraved-cricket-legend-desk-plaque.png",
  "Engraved Gravora Black Metal Card.png": "engraved-gravora-black-metal-card.png",
  "Engraved Memories Wooden Keepsake Box-6.png": "engraved-memories-wooden-keepsake-box.png",
  "Engraved Mountain Landscape Keychain.png": "engraved-mountain-landscape-keychain.png",
  "Engraved Walnut Keychain on Linen.png": "engraved-walnut-keychain-on-linen.png",
  "Engraved Wooden Coaster Set.png": "engraved-wooden-coaster-set.png",
  "Gravora Cork Coaster and Bookmark Set-5.png": "gravora-cork-coaster-bookmark-set.png",
  "Gravora Thank You Display Stand-4.png": "gravora-thank-you-display-stand.png",
  "Intricate Wooden Mandir with Om Detail-2.png": "intricate-wooden-mandir-om-detail.png",
  "Laser-Cut Wooden Decor Collection-2.png": "laser-cut-wooden-decor-collection.png",
  "Laser-Cut Wooden Home Organizers-1.png": "laser-cut-wooden-home-organizers.png",
  "Laser-Cut Wooden Mountain Clock.png": "laser-cut-wooden-mountain-clock.png",
  "Laser-Cut Wooden Temple Model Display-3.png": "laser-cut-wooden-temple-model-display.png",
  "Laser-Cut Wooden Temple Model-1.png": "laser-cut-wooden-temple-model.png",
  "Layered Wooden Mountain Nameplate.png": "layered-wooden-mountain-nameplate.png",
  "Personalized Puppy Keychain with Buddy Tag.png": "personalized-puppy-keychain-buddy-tag.png",
  "Romantic Engraved Couple Portrait Plaque.png": "romantic-engraved-couple-portrait-plaque.png",
  "Rustic Wooden HOME Key Holder-2.png": "rustic-wooden-home-key-holder.png",
  "Walnut Coaster Set with Engraved Branding.png": "walnut-coaster-set-engraved-branding.png",
  "Warm Wooden Craft Collection-4.png": "warm-wooden-craft-collection.png",
  "ChatGPT Image Nov 25, 2026, 08_20_49 PM-2.png": "wooden-classic-motorcycle.png",
  "ChatGPT Image Nov 25, 2026, 08_20_50 PM-3.png": "wooden-dinosaur-skeleton.png",
  "ChatGPT Image Nov 25, 2026, 08_20_52 PM-4.png": "wooden-majestic-stag.png",
  "ChatGPT Image Nov 25, 2026, 08_20_46 PM-1.png": "wooden-vintage-roadster.png"
};

window.gravoraNormalizeImage = function(url) {
  if (!url || typeof url !== "string") return "assets/wooden-vintage-roadster.png";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) return url;
  var clean = url.replace(/^(\.\.\/)+/, "").replace(/^\.\//, "").replace(/^\//, "");
  var filename = clean.replace(/^assets\//, "");
  if (window.GRAVORA_LEGACY_IMAGE_MAP && window.GRAVORA_LEGACY_IMAGE_MAP[filename]) {
    return "assets/" + window.GRAVORA_LEGACY_IMAGE_MAP[filename];
  }
  if (clean.includes("2026") || clean.includes("ChatGPT")) {
    if (clean.includes("08_20_46")) return "assets/wooden-vintage-roadster.png";
    if (clean.includes("08_20_49")) return "assets/wooden-classic-motorcycle.png";
    if (clean.includes("08_20_50")) return "assets/wooden-dinosaur-skeleton.png";
    if (clean.includes("08_20_52")) return "assets/wooden-majestic-stag.png";
  }
  return clean.startsWith("assets/") ? clean : "assets/" + clean;
};

